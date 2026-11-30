import { t } from './i18n.js';
import {
  detectYesNo,
  formatRupees,
  roundCurrency,
  validateParsedPayload,
} from './matching.js';
import {
  getAllShopData,
  getTodayKey,
  saveAlias,
  saveCreditPaymentAtomic,
  saveExpenseAtomic,
  saveSaleAtomic,
  saveStockInAtomic,
  seedDemoData,
  undoLastActionAtomic,
} from './db.js';
import {
  createSpeechController,
  initSpeechVoices,
  isSpeechRecognitionSupported,
  speakText,
  stopSpeaking,
} from './speech.js';
import { createKeypadController } from './keypad.js';

const state = {
  lang: 'te-IN',
  shopData: { items: [], sales: [], customers: [], expenses: [], actions: [] },
  activeDraft: null,
  pendingFollowUp: null,
  failedVoiceAttempts: 0,
  isSaving: false,
  gates: {
    addedNewItem: false,
    addedNewCustomer: false,
    confirmedLowStock: false,
    highAmountStep: 0, // 0 = needs extra tap, 1 = extra tap completed
  },
  lastUnmatchedRaw: { item: null, customer: null },
};

const els = {
  langChips: document.getElementById('lang-chips'),
  emptyDemoBanner: document.getElementById('empty-demo-banner'),
  btnLoadDemo: document.getElementById('btn-load-demo'),
  btnLoadDemoStock: document.getElementById('btn-load-demo-stock'),
  btnLoadDemoUdhaar: document.getElementById('btn-load-demo-udhaar'),
  feedbackBanner: document.getElementById('feedback-banner'),
  feedbackTitle: document.getElementById('feedback-title'),
  feedbackMessage: document.getElementById('feedback-message'),
  feedbackActions: document.getElementById('feedback-actions'),
  transcriptText: document.getElementById('transcript-text'),
  listeningBadge: document.getElementById('listening-badge'),
  confirmCard: document.getElementById('confirm-card'),
  confirmHeading: document.getElementById('confirm-heading'),
  confirmRows: document.getElementById('confirm-rows'),
  confirmWarningBox: document.getElementById('confirm-warning-box'),
  btnSave: document.getElementById('btn-save'),
  btnSaveLabel: document.getElementById('btn-save-label'),
  btnChange: document.getElementById('btn-change'),
  keypadCard: document.getElementById('keypad-card'),
  keypadBody: document.getElementById('keypad-body'),
  btnCloseKeypad: document.getElementById('btn-close-keypad'),
  btnOpenKeypad: document.getElementById('btn-open-keypad'),
  btnUndo: document.getElementById('btn-undo'),
  todaySummaryPill: document.getElementById('today-summary-pill'),
  todayEntriesList: document.getElementById('today-entries-list'),
  stockLowBanner: document.getElementById('stock-low-banner'),
  stockLowSummary: document.getElementById('stock-low-summary'),
  stockList: document.getElementById('stock-list'),
  udhaarTotalAmount: document.getElementById('udhaar-total-amount'),
  udhaarList: document.getElementById('udhaar-list'),
  micDock: document.getElementById('mic-dock'),
  micBtn: document.getElementById('mic-btn'),
  micLabel: document.getElementById('mic-label'),
  navTabs: document.querySelectorAll('.nav-tab'),
  tabPanels: document.querySelectorAll('.tab-panel'),
};

const keypad = createKeypadController({
  container: els.keypadBody,
  onSubmitDraft: async (draft) => {
    const prevChangeDraft = state.pendingFollowUp?.mode === 'change'
      ? state.pendingFollowUp.partialDraft
      : null;
    state.failedVoiceAttempts = 0;
    state.pendingFollowUp = null;
    await saveCorrectionAliases(prevChangeDraft, draft);
    presentConfirmCard(draft);
  },
  onClose: () => {
    els.keypadCard.classList.add('hidden');
  },
});

const speech = createSpeechController({
  onInterim: (text) => {
    els.transcriptText.textContent = text;
    els.transcriptText.classList.remove('placeholder');
  },
  onFinal: (text) => {
    els.transcriptText.textContent = text;
    els.transcriptText.classList.remove('placeholder');
    handleFinalTranscript(text);
  },
  onListeningChange: (listening) => {
    els.micBtn.classList.toggle('recording', listening);
    els.listeningBadge.classList.toggle('hidden', !listening);
    els.micLabel.textContent = listening ? 'Listening' : 'Speak';
    els.micBtn.setAttribute('aria-label', listening ? 'Listening, tap to stop' : 'Tap to start speaking');
  },
  onNoSpeech: () => {
    handleVoiceFailure(t(state.lang, 'no_speech'), false);
  },
  onError: (code) => {
    if (code === 'unsupported') {
      showFeedback('amber', 'Voice Unavailable', t(state.lang, 'speech_unsupported'));
      openKeypad();
    } else if (code === 'mic_denied') {
      showFeedback('amber', 'Mic Permission Needed', t(state.lang, 'mic_denied'));
      openKeypad();
    } else if (code === 'no_internet' || code === 'network') {
      showFeedback('amber', 'No Internet', t(state.lang, 'no_internet'));
      openKeypad();
    } else {
      handleVoiceFailure(t(state.lang, 'repeat'), true);
    }
  },
});

async function refreshData() {
  state.shopData = await getAllShopData();
  renderAllScreens();
}

function renderAllScreens() {
  const { items, sales, customers, actions } = state.shopData;
  const isEmpty = items.length === 0 && customers.length === 0;

  els.emptyDemoBanner.classList.toggle('hidden', !isEmpty);
  els.btnLoadDemoStock.classList.toggle('hidden', !isEmpty);
  els.btnLoadDemoUdhaar.classList.toggle('hidden', !isEmpty);

  // Undo button availability
  const hasActiveAction = actions.some((a) => !a.undone);
  els.btnUndo.disabled = !hasActiveAction;

  // Today's entries & sales summary
  const todayKey = getTodayKey();
  const todaySales = sales.filter((s) => !s.undone && s.dateKey === todayKey);
  const todayTotal = roundCurrency(todaySales.reduce((sum, s) => sum + (Number(s.total) || 0), 0));
  els.todaySummaryPill.textContent = `₹${formatRupees(todayTotal)}`;

  const todayActions = actions
    .filter((a) => !a.undone && a.dateKey === todayKey)
    .slice()
    .reverse();

  if (todayActions.length === 0) {
    els.todayEntriesList.innerHTML = '<p class="empty-note">No entries today yet.</p>';
  } else {
    els.todayEntriesList.innerHTML = todayActions
      .map((act) => {
        const timeStr = new Date(act.timestamp).toLocaleTimeString([], {
          hour: '2-digit',
          minute: '2-digit',
        });
        const dueNote = act.amount_due > 0 ? ` · Credit ₹${formatRupees(act.amount_due)}` : '';
        return `<div class="list-item">
          <div class="list-item-main">
            <span class="list-item-title">${escapeHtml(act.summary)}</span>
            <span class="list-item-sub">${escapeHtml(timeStr)}${escapeHtml(dueNote)}</span>
          </div>
          <div class="list-item-right">₹${formatRupees(act.amount || 0)}</div>
        </div>`;
      })
      .join('');
  }

  // Stock screen
  const lowItems = items.filter((it) => Number(it.stock) < Number(it.low_threshold ?? 5));
  if (lowItems.length > 0) {
    els.stockLowBanner.classList.remove('hidden');
    els.stockLowSummary.textContent = lowItems
      .map((it) => `${it.name}: ${it.stock} ${it.unit}`)
      .join(', ');
  } else {
    els.stockLowBanner.classList.add('hidden');
  }

  if (items.length === 0) {
    els.stockList.innerHTML = '<p class="empty-note">No items saved yet.</p>';
  } else {
    els.stockList.innerHTML = items
      .map((it) => {
        const isLow = Number(it.stock) < Number(it.low_threshold ?? 5);
        const priceLabel = it.price > 0 ? `₹${formatRupees(it.price)}/${it.unit}` : 'No default price';
        return `<div class="list-item ${isLow ? 'low-stock-item' : ''}">
          <div class="list-item-main">
            <span class="list-item-title">${escapeHtml(it.name)}</span>
            <span class="list-item-sub">${escapeHtml(priceLabel)}</span>
            ${isLow ? `<span class="low-badge">LOW STOCK</span>` : ''}
          </div>
          <div class="list-item-right">${it.stock} ${escapeHtml(it.unit)}</div>
        </div>`;
      })
      .join('');
  }

  // Udhaar screen
  const totalOwed = roundCurrency(
    customers.reduce((sum, c) => sum + Math.max(0, Number(c.balance) || 0), 0)
  );
  els.udhaarTotalAmount.textContent = `₹${formatRupees(totalOwed)}`;

  if (customers.length === 0) {
    els.udhaarList.innerHTML = '<p class="empty-note">No customers saved yet.</p>';
  } else {
    const sorted = [...customers].sort((a, b) => (b.balance || 0) - (a.balance || 0));
    els.udhaarList.innerHTML = sorted
      .map((c) => {
        const bal = roundCurrency(c.balance || 0);
        return `<div class="list-item">
          <div class="list-item-main">
            <span class="list-item-title">${escapeHtml(c.name)}</span>
            <span class="list-item-sub">${bal > 0 ? 'Owes you' : 'Settled'}</span>
          </div>
          <div class="list-item-right" style="color:${bal > 0 ? '#B91C1C' : '#15803D'}">₹${formatRupees(bal)}</div>
        </div>`;
      })
      .join('');
  }
}

function showFeedback(tone, title, message, actionButtons = []) {
  els.feedbackBanner.className = `card banner-${tone}`;
  els.feedbackTitle.textContent = title;
  els.feedbackMessage.textContent = message;

  els.feedbackActions.innerHTML = '';
  if (actionButtons.length > 0) {
    els.feedbackActions.classList.remove('hidden');
    for (const act of actionButtons) {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = `btn ${act.className || 'btn-outline'}`;
      btn.textContent = act.label;
      btn.addEventListener('click', act.onClick);
      els.feedbackActions.appendChild(btn);
    }
  } else {
    els.feedbackActions.classList.add('hidden');
  }
}

function hideFeedback() {
  els.feedbackBanner.classList.add('hidden');
}

function openKeypad(prefill = null) {
  els.confirmCard.classList.add('hidden');
  state.activeDraft = null;
  els.keypadCard.classList.remove('hidden');
  keypad.open(state.shopData, prefill);
}

function handleVoiceFailure(message, speakIt = true) {
  state.failedVoiceAttempts += 1;
  showFeedback('amber', 'Try Again', message);
  if (speakIt) {
    speakText(message, state.lang);
  }
  if (state.failedVoiceAttempts >= 2) {
    openKeypad(state.pendingFollowUp?.partialDraft || null);
  }
}

function compactDraftForApi(draft) {
  if (!draft) return null;
  return {
    intent: draft.intent,
    items: (draft.items || []).map((it) => ({
      name: it.name,
      qty: it.qty,
      unit: it.unit,
      price: it.price,
    })),
    customer: draft.customer || null,
    amount_paid: draft.amount_paid ?? null,
  };
}

async function handleFinalTranscript(transcript) {
  hideFeedback();

  // Check if user is answering Yes/No while Confirm Card is visible (and not inside Change mode)
  if (state.activeDraft && !state.pendingFollowUp) {
    const yn = detectYesNo(transcript);
    if (yn === 'yes') {
      if (state.activeDraft.total > 5000 && state.gates.highAmountStep === 0) {
        const msg = t(state.lang, 'high_amount_warn', formatRupees(state.activeDraft.total));
        showFeedback('amber', 'High Amount Check', msg);
        speakText(msg, state.lang);
        return;
      }
      await handleSaveClick();
      return;
    }
    if (yn === 'no') {
      enterChangeMode();
      return;
    }
  }

  if (typeof navigator !== 'undefined' && navigator.onLine === false) {
    showFeedback('amber', 'No Internet', t(state.lang, 'no_internet'));
    openKeypad(state.pendingFollowUp?.partialDraft || null);
    return;
  }

  showFeedback('amber', 'Understanding...', transcript);

  let parsed;
  try {
    const response = await fetch('/api/parse', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        transcript,
        language: state.lang,
        items: state.shopData.items.map((it) => ({ name: it.name, aliases: it.aliases, unit: it.unit })),
        customers: state.shopData.customers.map((c) => ({ name: c.name, aliases: c.aliases })),
        pendingDraft: compactDraftForApi(state.pendingFollowUp?.partialDraft),
        missingField: state.pendingFollowUp?.missingField || null,
      }),
    });

    if (!response.ok) {
      throw new Error(`HTTP ${response.status}`);
    }
    parsed = await response.json();
  } catch {
    showFeedback('amber', 'Service is busy', t(state.lang, 'service_busy'));
    speakText(t(state.lang, 'service_busy'), state.lang);
    openKeypad(state.pendingFollowUp?.partialDraft || null);
    return;
  }

  await processParsedResult(parsed, transcript);
}

async function saveCorrectionAliases(prevChangeDraft, nextDraft) {
  if (!prevChangeDraft || !nextDraft) return;
  let changed = false;
  const oldItem = prevChangeDraft.items?.[0];
  const newItem = nextDraft.items?.[0];
  if (oldItem?.rawName && newItem?.matchedItem && oldItem.rawName.toLowerCase() !== newItem.name.toLowerCase()) {
    await saveAlias('items', newItem.matchedItem.id, oldItem.rawName);
    changed = true;
  }
  if (
    prevChangeDraft.rawCustomer &&
    nextDraft.customerMatch?.record &&
    prevChangeDraft.rawCustomer.toLowerCase() !== nextDraft.customer.toLowerCase()
  ) {
    await saveAlias('customers', nextDraft.customerMatch.record.id, prevChangeDraft.rawCustomer);
    changed = true;
  }
  if (changed) {
    await refreshData();
  }
}

async function processParsedResult(parsed, transcript) {
  const prevChangeDraft = state.pendingFollowUp?.mode === 'change'
    ? state.pendingFollowUp.partialDraft
    : null;

  const validation = validateParsedPayload(parsed, state.shopData.items, state.shopData.customers, {
    transcript,
  });

  if (!validation.ok) {
    state.failedVoiceAttempts += 1;
    const questionText = t(
      state.lang,
      validation.questionKey,
      ...(validation.questionArgs || [])
    );
    if (validation.partialDraft && validation.missingField) {
      state.pendingFollowUp = {
        partialDraft: validation.partialDraft,
        missingField: validation.missingField,
        mode: 'missing_field',
      };
    }

    showFeedback('amber', 'Need One Detail', questionText);
    await speakText(questionText, state.lang);

    if (state.failedVoiceAttempts >= 2) {
      openKeypad(validation.partialDraft || null);
    }
    return;
  }

  state.failedVoiceAttempts = 0;
  state.pendingFollowUp = null;

  // Handle queries & undo
  if (validation.intent === 'query_earnings') {
    await answerEarningsQuery();
    return;
  }
  if (validation.intent === 'query_low_stock') {
    await answerLowStockQuery();
    return;
  }
  if (validation.intent === 'query_udhaar') {
    await answerUdhaarQuery();
    return;
  }
  if (validation.intent === 'undo') {
    await performUndo();
    return;
  }

  // If the user just corrected an item or customer name during Change mode, save the old spoken token as an alias
  await saveCorrectionAliases(prevChangeDraft, validation);

  presentConfirmCard(validation);
}

function presentConfirmCard(draft) {
  els.keypadCard.classList.add('hidden');
  hideFeedback();
  state.activeDraft = draft;
  state.isSaving = false;
  state.gates = {
    addedNewItem: false,
    addedNewCustomer: false,
    confirmedLowStock: false,
    highAmountStep: 0,
  };

  renderConfirmCard();

  const speechText = buildConfirmSpeechText(draft);
  const readTimes = draft.total > 5000 ? 2 : 1;
  speakText(speechText, state.lang, readTimes);
}

function buildConfirmSpeechText(draft) {
  if (draft.intent === 'sale') {
    const itemsText = draft.items.map((i) => `${i.qty} ${i.unit} ${i.name}`).join(', ');
    if (draft.amount_due > 0) {
      return t(
        state.lang,
        'confirm_sale_credit',
        itemsText,
        draft.customer,
        formatRupees(draft.total),
        formatRupees(draft.amount_paid),
        formatRupees(draft.amount_due)
      );
    }
    return t(
      state.lang,
      'confirm_sale_cash',
      itemsText,
      draft.customer,
      formatRupees(draft.total),
      formatRupees(draft.amount_paid)
    );
  }
  if (draft.intent === 'stock_in') {
    const itemsText = draft.items.map((i) => `${i.qty} ${i.unit} ${i.name}`).join(', ');
    return t(state.lang, 'confirm_stock_in', itemsText);
  }
  if (draft.intent === 'expense') {
    return t(state.lang, 'confirm_expense', draft.items[0]?.name || 'Expense', formatRupees(draft.total));
  }
  if (draft.intent === 'credit_payment') {
    return t(state.lang, 'confirm_credit_payment', draft.customer, formatRupees(draft.amount_paid));
  }
  return '';
}

function getConfirmGates(draft) {
  const unknownItem = (draft.intent === 'sale' || draft.intent === 'stock_in')
    ? draft.items.find((i) => !i.matchedItem)
    : null;
  const unknownCustomer = (draft.intent === 'sale' || draft.intent === 'credit_payment') && draft.customer && !draft.customerMatch
    ? draft.customer
    : null;
  const lowStockItem = draft.intent === 'sale'
    ? draft.items.find((i) => i.matchedItem && Number(i.matchedItem.stock) < i.qty)
    : null;
  const isHighAmount = Number(draft.total) > 5000;
  return { unknownItem, unknownCustomer, lowStockItem, isHighAmount };
}

function renderConfirmCard() {
  const draft = state.activeDraft;
  if (!draft) {
    els.confirmCard.classList.add('hidden');
    return;
  }

  els.confirmCard.classList.remove('hidden');

  const headings = {
    sale: 'Confirm Sale',
    stock_in: 'Confirm Stock In',
    expense: 'Confirm Expense',
    credit_payment: 'Confirm Credit Payment',
  };
  els.confirmHeading.textContent = headings[draft.intent] || 'Confirm Entry';

  const rows = [];
  if (draft.intent === 'sale' || draft.intent === 'stock_in') {
    const itemNames = draft.items.map((i) => i.name).join(', ');
    const qtyText = draft.items.map((i) => `${i.qty} ${i.unit}`).join(', ');
    rows.push({ label: 'Item', value: itemNames });
    rows.push({ label: 'Quantity', value: qtyText });
    if (draft.total > 0) {
      rows.push({ label: 'Total', value: `₹${formatRupees(draft.total)}` });
    }
    if (draft.intent === 'sale') {
      rows.push({ label: 'Paid', value: `₹${formatRupees(draft.amount_paid)}` });
      rows.push({
        label: 'Credit Due',
        value: `₹${formatRupees(draft.amount_due)}`,
        isCredit: draft.amount_due > 0,
      });
    }
    if (draft.customer) {
      rows.push({ label: 'Customer', value: draft.customer });
    }
  } else if (draft.intent === 'expense') {
    rows.push({ label: 'Expense', value: draft.items[0]?.name || 'Expense' });
    rows.push({ label: 'Total', value: `₹${formatRupees(draft.total)}` });
  } else if (draft.intent === 'credit_payment') {
    rows.push({ label: 'Customer', value: draft.customer });
    rows.push({ label: 'Paid', value: `₹${formatRupees(draft.amount_paid)}` });
    if (draft.customerMatch?.record) {
      const currentBal = roundCurrency(draft.customerMatch.record.balance || 0);
      const nextBal = roundCurrency(Math.max(0, currentBal - draft.amount_paid));
      rows.push({ label: 'Balance After', value: `₹${formatRupees(nextBal)}` });
    }
  }

  els.confirmRows.innerHTML = rows
    .map(
      (r) => `<div class="confirm-row ${r.isCredit ? 'highlight-credit' : ''}">
      <span>${escapeHtml(r.label)}</span>
      <strong>${escapeHtml(r.value)}</strong>
    </div>`
    )
    .join('');

  // Render inline warning / confirmation gates
  const { unknownItem, unknownCustomer, lowStockItem, isHighAmount } = getConfirmGates(draft);
  const warnBox = els.confirmWarningBox;
  warnBox.innerHTML = '';
  let hasBlockingGate = false;

  if (unknownItem && !state.gates.addedNewItem) {
    hasBlockingGate = true;
    const p = document.createElement('p');
    p.style.margin = '0 0 10px';
    p.textContent = t(state.lang, 'new_item_warn', unknownItem.name);
    warnBox.appendChild(p);

    const actions = document.createElement('div');
    actions.className = 'action-row';

    const addBtn = document.createElement('button');
    addBtn.type = 'button';
    addBtn.className = 'btn btn-save';
    addBtn.textContent = `Yes, Add "${unknownItem.name}"`;
    addBtn.addEventListener('click', () => {
      state.gates.addedNewItem = true;
      renderConfirmCard();
    });
    actions.appendChild(addBtn);

    // Let shopkeeper pick an existing item & automatically save spoken name as alias!
    for (const existing of state.shopData.items) {
      const mapBtn = document.createElement('button');
      mapBtn.type = 'button';
      mapBtn.className = 'btn btn-outline';
      mapBtn.textContent = `Use ${existing.name}`;
      mapBtn.addEventListener('click', async () => {
        await saveAlias('items', existing.id, unknownItem.name);
        await refreshData();
        const refreshed = state.shopData.items.find((i) => i.id === existing.id) || existing;
        unknownItem.name = refreshed.name;
        unknownItem.matchedItem = refreshed;
        unknownItem.matchType = 'exact';
        if ((!unknownItem.price || unknownItem.price <= 0) && refreshed.price > 0) {
          unknownItem.price = refreshed.price;
          unknownItem.lineTotal = roundCurrency(unknownItem.qty * refreshed.price);
          draft.total = roundCurrency(draft.items.reduce((s, it) => s + it.lineTotal, 0));
          draft.amount_due = roundCurrency(Math.max(0, draft.total - draft.amount_paid));
        }
        renderConfirmCard();
      });
      actions.appendChild(mapBtn);
    }
    warnBox.appendChild(actions);
  } else if (unknownCustomer && !state.gates.addedNewCustomer) {
    hasBlockingGate = true;
    const p = document.createElement('p');
    p.style.margin = '0 0 10px';
    p.textContent = t(state.lang, 'new_customer_warn', unknownCustomer);
    warnBox.appendChild(p);

    const actions = document.createElement('div');
    actions.className = 'action-row';

    const addBtn = document.createElement('button');
    addBtn.type = 'button';
    addBtn.className = 'btn btn-save';
    addBtn.textContent = `Yes, Add "${unknownCustomer}"`;
    addBtn.addEventListener('click', () => {
      state.gates.addedNewCustomer = true;
      renderConfirmCard();
    });
    actions.appendChild(addBtn);

    for (const cust of state.shopData.customers) {
      const mapBtn = document.createElement('button');
      mapBtn.type = 'button';
      mapBtn.className = 'btn btn-outline';
      mapBtn.textContent = `Use ${cust.name}`;
      mapBtn.addEventListener('click', async () => {
        await saveAlias('customers', cust.id, unknownCustomer);
        await refreshData();
        const refreshed = state.shopData.customers.find((c) => c.id === cust.id) || cust;
        draft.customer = refreshed.name;
        draft.customerMatch = { record: refreshed, matchType: 'exact', score: 1 };
        renderConfirmCard();
      });
      actions.appendChild(mapBtn);
    }
    warnBox.appendChild(actions);
  } else if (lowStockItem && !state.gates.confirmedLowStock) {
    hasBlockingGate = true;
    const p = document.createElement('p');
    p.style.margin = '0 0 10px';
    p.textContent = t(
      state.lang,
      'low_stock_warn',
      lowStockItem.matchedItem.stock,
      lowStockItem.matchedItem.unit,
      lowStockItem.name
    );
    warnBox.appendChild(p);

    const okBtn = document.createElement('button');
    okBtn.type = 'button';
    okBtn.className = 'btn btn-amber';
    okBtn.textContent = 'Save anyway';
    okBtn.addEventListener('click', () => {
      state.gates.confirmedLowStock = true;
      renderConfirmCard();
    });
    warnBox.appendChild(okBtn);
  } else if (isHighAmount && state.gates.highAmountStep === 0) {
    const p = document.createElement('p');
    p.style.margin = '0';
    p.textContent = t(state.lang, 'high_amount_warn', formatRupees(draft.total));
    warnBox.appendChild(p);
  } else if (isHighAmount && state.gates.highAmountStep === 1) {
    const p = document.createElement('p');
    p.style.margin = '0';
    p.textContent = `Step 2 of 2: Tap "Tap Again to Save" below to confirm ₹${formatRupees(draft.total)}.`;
    warnBox.appendChild(p);
  }

  // Show fuzzy-match hint when a spoken name was matched imperfectly
  const fuzzyItems = (draft.items || []).filter((i) => i.matchType === 'fuzzy' && i.rawName);
  const fuzzyCust = draft.customerMatch?.matchType === 'fuzzy' && draft.rawCustomer;
  if (fuzzyItems.length > 0 || fuzzyCust) {
    const hints = [];
    for (const fi of fuzzyItems) {
      hints.push(`Matched "${fi.rawName}" → "${fi.name}"`);
    }
    if (fuzzyCust) {
      hints.push(`Matched "${draft.rawCustomer}" → "${draft.customer}"`);
    }
    const p = document.createElement('p');
    p.style.margin = warnBox.children.length ? '8px 0 0' : '0';
    p.textContent = `${hints.join('. ')}. Tap Change if wrong.`;
    warnBox.appendChild(p);
  }

  warnBox.classList.toggle('hidden', warnBox.children.length === 0);

  els.btnSave.disabled = state.isSaving || hasBlockingGate;
  if (isHighAmount && state.gates.highAmountStep === 0) {
    els.btnSaveLabel.textContent = 'Confirm (> ₹5,000)';
  } else if (isHighAmount && state.gates.highAmountStep === 1) {
    els.btnSaveLabel.textContent = 'Tap Again to Save';
  } else {
    els.btnSaveLabel.textContent = 'Save';
  }
}

async function handleSaveClick() {
  const draft = state.activeDraft;
  if (!draft || state.isSaving) return;

  const { unknownItem, unknownCustomer, lowStockItem, isHighAmount } = getConfirmGates(draft);
  if (
    (unknownItem && !state.gates.addedNewItem) ||
    (unknownCustomer && !state.gates.addedNewCustomer) ||
    (lowStockItem && !state.gates.confirmedLowStock)
  ) {
    renderConfirmCard();
    return;
  }

  // Require an explicit extra confirmation tap for totals above 5,000 rupees
  if (isHighAmount && state.gates.highAmountStep === 0) {
    state.gates.highAmountStep = 1;
    renderConfirmCard();
    return;
  }

  state.isSaving = true;
  els.btnSave.disabled = true;

  try {
    let savedMsg = t(state.lang, 'saved_generic');
    if (draft.intent === 'sale') {
      const { updatedItems } = await saveSaleAtomic(draft);
      const first = updatedItems[0];
      if (first) {
        savedMsg = t(state.lang, 'saved_sale', first.name, first.stock, first.unit);
      }
    } else if (draft.intent === 'stock_in') {
      const { updatedItems } = await saveStockInAtomic(draft);
      const first = updatedItems[0];
      if (first) {
        savedMsg = t(state.lang, 'saved_sale', first.name, first.stock, first.unit);
      }
    } else if (draft.intent === 'expense') {
      await saveExpenseAtomic(draft);
    } else if (draft.intent === 'credit_payment') {
      await saveCreditPaymentAtomic(draft);
    }

    state.activeDraft = null;
    state.pendingFollowUp = null;
    els.confirmCard.classList.add('hidden');
    await refreshData();
    showFeedback('green', 'Saved', savedMsg);
    speakText(savedMsg, state.lang);
  } catch (err) {
    console.error('Save error:', err);
    showFeedback('red', 'Could not save', 'Please try again.');
    state.isSaving = false;
    renderConfirmCard();
  } finally {
    state.isSaving = false;
  }
}

function enterChangeMode() {
  if (!state.activeDraft) return;
  state.pendingFollowUp = {
    partialDraft: state.activeDraft,
    missingField: 'user_correction',
    mode: 'change',
  };
  const prompt = t(state.lang, 'ask_change');
  showFeedback('amber', 'Change', prompt, [
    {
      label: 'Use Keypad',
      className: 'btn-neutral',
      onClick: () => openKeypad(state.activeDraft),
    },
  ]);
  speakText(prompt, state.lang).then(() => {
    if (isSpeechRecognitionSupported() && navigator.onLine !== false) {
      speech.start(state.lang);
    }
  });
}

async function answerEarningsQuery() {
  const todayKey = getTodayKey();
  const todaySales = state.shopData.sales.filter((s) => !s.undone && s.dateKey === todayKey);
  const total = roundCurrency(todaySales.reduce((sum, s) => sum + (Number(s.total) || 0), 0));
  const msg = t(state.lang, 'earnings_reply', formatRupees(total), todaySales.length);
  showFeedback('green', "Today's Earnings", msg);
  await speakText(msg, state.lang);
}

async function answerLowStockQuery() {
  const lowItems = state.shopData.items.filter(
    (it) => Number(it.stock) < Number(it.low_threshold ?? 5)
  );
  const msg =
    lowItems.length === 0
      ? t(state.lang, 'low_stock_none')
      : t(
          state.lang,
          'low_stock_reply',
          lowItems.map((it) => `${it.name} ${it.stock} ${it.unit}`).join(', ')
        );
  showFeedback(lowItems.length > 0 ? 'red' : 'green', 'Stock Status', msg);
  await speakText(msg, state.lang);
}

async function answerUdhaarQuery() {
  const owing = state.shopData.customers.filter((c) => Number(c.balance) > 0);
  if (owing.length === 0) {
    const msg = t(state.lang, 'udhaar_none');
    showFeedback('green', 'Udhaar', msg);
    await speakText(msg, state.lang);
    return;
  }
  const total = roundCurrency(owing.reduce((sum, c) => sum + Number(c.balance), 0));
  const listStr = owing
    .slice(0, 5)
    .map((c) => `${c.name} ${formatRupees(c.balance)}`)
    .join(', ');
  const msg = t(state.lang, 'udhaar_reply', listStr, formatRupees(total));
  showFeedback('amber', 'Who Owes You', msg);
  await speakText(msg, state.lang);
}

async function performUndo() {
  const undone = await undoLastActionAtomic();
  if (!undone) {
    const msg = t(state.lang, 'nothing_to_undo');
    showFeedback('amber', 'Undo', msg);
    await speakText(msg, state.lang);
    return;
  }
  state.activeDraft = null;
  state.pendingFollowUp = null;
  els.confirmCard.classList.add('hidden');
  await refreshData();
  const msg = t(state.lang, 'undone_ok', undone.summary);
  showFeedback('amber', 'Undone', msg);
  await speakText(msg, state.lang);
}

async function handleLoadDemo() {
  await seedDemoData();
  await refreshData();
  showFeedback('green', 'Demo Data Loaded', 'Added rice, sugar, oil, tea powder and Ramesh, Lakshmi, Suresh.');
}

function switchTab(tabId) {
  els.navTabs.forEach((btn) => {
    btn.classList.toggle('active', btn.dataset.tab === tabId);
  });
  els.tabPanels.forEach((panel) => {
    panel.classList.toggle('active', panel.id === tabId);
  });
  els.micDock.classList.toggle('hidden', tabId !== 'tab-sales');
}

function bindUI() {
  els.langChips.querySelectorAll('.chip').forEach((chip) => {
    chip.addEventListener('click', () => {
      stopSpeaking();
      state.lang = chip.dataset.lang;
      els.langChips.querySelectorAll('.chip').forEach((c) => c.classList.remove('active'));
      chip.classList.add('active');
    });
  });

  els.micBtn.addEventListener('click', () => {
    speech.toggle(state.lang);
  });

  els.btnSave.addEventListener('click', handleSaveClick);
  els.btnChange.addEventListener('click', enterChangeMode);
  els.btnUndo.addEventListener('click', performUndo);
  els.btnOpenKeypad.addEventListener('click', () => {
    state.pendingFollowUp = null;
    openKeypad(null);
  });
  els.btnCloseKeypad.addEventListener('click', () => els.keypadCard.classList.add('hidden'));

  els.btnLoadDemo.addEventListener('click', handleLoadDemo);
  els.btnLoadDemoStock.addEventListener('click', handleLoadDemo);
  els.btnLoadDemoUdhaar.addEventListener('click', handleLoadDemo);

  els.navTabs.forEach((tab) => {
    tab.addEventListener('click', () => switchTab(tab.dataset.tab));
  });
}

async function init() {
  initSpeechVoices();
  bindUI();
  await refreshData();

  if (!isSpeechRecognitionSupported()) {
    showFeedback('amber', 'Voice Unavailable', t(state.lang, 'speech_unsupported'));
    openKeypad();
  }
}

init().catch((err) => {
  console.error('Init failed:', err);
  showFeedback('red', 'Startup Error', 'Could not open local phone storage.');
});

function escapeHtml(str) {
  return String(str ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}
