import { formatRupees, normalizeUnit, roundCurrency, validateParsedPayload } from './matching.js';

export function createKeypadController({ container, onSubmitDraft, onClose }) {
  let state = createInitialState();

  function createInitialState(prefill = null) {
    const first = prefill?.items?.[0] || {};
    return {
      intent: prefill?.intent || 'sale',
      itemName: first.name || '',
      isCustomItem: false,
      qty: first.qty != null ? String(first.qty) : '1',
      unit: first.unit || 'kg',
      price: first.price != null ? String(first.price) : '',
      customer: prefill?.customer || '',
      isCustomCustomer: false,
      paidMode: 'full',
      amountPaid: prefill?.amount_paid != null ? String(prefill.amount_paid) : '',
    };
  }

  function open(shopData, prefill = null) {
    state = createInitialState(prefill);
    if (state.itemName && !(shopData.items || []).some((i) => i.name.toLowerCase() === state.itemName.toLowerCase())) {
      state.isCustomItem = true;
    }
    if (state.customer && !(shopData.customers || []).some((c) => c.name.toLowerCase() === state.customer.toLowerCase())) {
      state.isCustomCustomer = true;
    }
    if (!state.itemName && state.intent === 'sale' && shopData.items.length > 0) {
      const first = shopData.items[0];
      state.itemName = first.name;
      state.unit = first.unit || 'kg';
      if (first.price > 0 && !state.price) {
        state.price = String(first.price);
      }
    }
    render(shopData);
  }

  function render(shopData) {
    const items = shopData.items || [];
    const customers = shopData.customers || [];
    const qtyNum = Number(state.qty) || 0;
    const priceNum = Number(state.price) || 0;
    const computedTotal = state.intent === 'expense'
      ? roundCurrency(priceNum)
      : state.intent === 'credit_payment'
        ? roundCurrency(Number(state.amountPaid) || 0)
        : roundCurrency(qtyNum * priceNum);

    const paidDisplay =
      state.intent === 'sale'
        ? state.paidMode === 'full'
          ? computedTotal
          : state.paidMode === 'zero'
            ? 0
            : roundCurrency(Number(state.amountPaid) || 0)
        : computedTotal;

    const itemButtonsHtml = items
      .map((it) => {
        const active = !state.isCustomItem && state.itemName.toLowerCase() === it.name.toLowerCase();
        return `<button type="button" class="btn btn-outline ${active ? 'selected' : ''}" data-kp-item="${escapeAttr(it.name)}">
          <span>${escapeHtml(it.name)} (${escapeHtml(it.unit)})</span>
        </button>`;
      })
      .join('');

    const customerButtonsHtml = customers
      .map((c) => {
        const active = !state.isCustomCustomer && state.customer.toLowerCase() === c.name.toLowerCase();
        return `<button type="button" class="btn btn-outline ${active ? 'selected' : ''}" data-kp-cust="${escapeAttr(c.name)}">
          <span>${escapeHtml(c.name)}</span>
        </button>`;
      })
      .join('');

    container.innerHTML = `
      <div class="keypad-section">
        <span class="keypad-label">1. Entry Type</span>
        <div class="keypad-grid">
          ${renderChoiceBtn('kp-intent', 'sale', 'Sale', state.intent === 'sale')}
          ${renderChoiceBtn('kp-intent', 'stock_in', 'Stock In', state.intent === 'stock_in')}
          ${renderChoiceBtn('kp-intent', 'credit_payment', 'Udhaar Paid', state.intent === 'credit_payment')}
          ${renderChoiceBtn('kp-intent', 'expense', 'Expense', state.intent === 'expense')}
        </div>
      </div>

      ${state.intent === 'sale' || state.intent === 'stock_in' ? `
      <div class="keypad-section">
        <span class="keypad-label">2. Item</span>
        <div class="keypad-grid">
          ${itemButtonsHtml}
          <button type="button" class="btn btn-outline ${state.isCustomItem ? 'selected' : ''}" data-kp-custom-item="1">
            <span>+ Other item</span>
          </button>
        </div>
        ${state.isCustomItem || items.length === 0 ? `
          <input id="kp-item-input" class="keypad-input" style="margin-top:10px" type="text" placeholder="Item name (e.g. milk)" value="${escapeAttr(state.itemName)}" />
        ` : ''}
      </div>

      <div class="keypad-section">
        <span class="keypad-label">3. Quantity & Unit</span>
        <div class="keypad-grid-3">
          ${['0.5', '1', '2', '3', '5', '10'].map((q) => renderChoiceBtn('kp-qty', q, q, state.qty === q)).join('')}
        </div>
        <div style="display:grid;grid-template-columns:1fr 1fr;gap:10px;margin-top:10px;">
          <input id="kp-qty-input" class="keypad-input" type="number" step="0.25" min="0" inputmode="decimal" placeholder="Qty" value="${escapeAttr(state.qty)}" />
          <select id="kp-unit-select" class="keypad-input">
            ${['kg', 'g', 'L', 'ml', 'packet', 'dozen', 'seru', 'piece'].map((u) =>
              `<option value="${u}" ${state.unit === u ? 'selected' : ''}>${u}</option>`
            ).join('')}
          </select>
        </div>
      </div>

      <div class="keypad-section">
        <span class="keypad-label">4. Price per ${escapeHtml(state.unit)} (₹)</span>
        <div class="keypad-grid-3">
          ${['20', '40', '50', '60', '100', '150'].map((p) => renderChoiceBtn('kp-price', p, '₹' + p, state.price === p)).join('')}
        </div>
        <input id="kp-price-input" class="keypad-input" style="margin-top:10px" type="number" step="1" min="0" inputmode="decimal" placeholder="Price per ${escapeAttr(state.unit)}" value="${escapeAttr(state.price)}" />
      </div>
      ` : ''}

      ${state.intent === 'expense' ? `
      <div class="keypad-section">
        <span class="keypad-label">2. Expense For</span>
        <div class="keypad-grid">
          ${['Auto / Transport', 'Electricity', 'Tea / Milk', 'Shop Rent'].map((exp) =>
            renderChoiceBtn('kp-exp-desc', exp, exp, state.itemName === exp)
          ).join('')}
        </div>
        <input id="kp-item-input" class="keypad-input" style="margin-top:10px" type="text" placeholder="Expense reason" value="${escapeAttr(state.itemName)}" />
      </div>
      <div class="keypad-section">
        <span class="keypad-label">3. Amount (₹)</span>
        <div class="keypad-grid-3">
          ${['50', '100', '200', '500', '1000', '2000'].map((p) => renderChoiceBtn('kp-price', p, '₹' + p, state.price === p)).join('')}
        </div>
        <input id="kp-price-input" class="keypad-input" style="margin-top:10px" type="number" step="1" min="0" inputmode="decimal" placeholder="Amount in rupees" value="${escapeAttr(state.price)}" />
      </div>
      ` : ''}

      ${state.intent === 'sale' || state.intent === 'credit_payment' ? `
      <div class="keypad-section">
        <span class="keypad-label">${state.intent === 'sale' ? '5. Customer (for credit or name)' : '2. Customer'}</span>
        <div class="keypad-grid">
          ${state.intent === 'sale' ? `
            <button type="button" class="btn btn-outline ${!state.isCustomCustomer && !state.customer ? 'selected' : ''}" data-kp-cust="">
              <span>Cash (No name)</span>
            </button>
          ` : ''}
          ${customerButtonsHtml}
          <button type="button" class="btn btn-outline ${state.isCustomCustomer ? 'selected' : ''}" data-kp-custom-cust="1">
            <span>+ New customer</span>
          </button>
        </div>
        ${state.isCustomCustomer || (state.intent === 'credit_payment' && customers.length === 0) ? `
          <input id="kp-cust-input" class="keypad-input" style="margin-top:10px" type="text" placeholder="Customer name" value="${escapeAttr(state.customer)}" />
        ` : ''}
      </div>

      <div class="keypad-section">
        <span class="keypad-label" id="kp-paid-label">${state.intent === 'sale' ? `6. Amount Paid (Total: ₹${formatRupees(computedTotal)})` : '3. Amount Received (₹)'}</span>
        ${state.intent === 'sale' ? `
        <div class="keypad-grid">
          <button type="button" class="btn btn-outline ${state.paidMode === 'full' ? 'selected' : ''}" data-kp-paid-mode="full">
            <span id="kp-full-label">Full ₹${formatRupees(computedTotal)}</span>
          </button>
          <button type="button" class="btn btn-outline ${state.paidMode === 'zero' ? 'selected' : ''}" data-kp-paid-mode="zero">
            <span>₹0 (All Credit)</span>
          </button>
        </div>
        ` : `
        <div class="keypad-grid-3">
          ${['40', '100', '200', '500', '1000', '2000'].map((p) => renderChoiceBtn('kp-paid-amt', p, '₹' + p, state.amountPaid === p)).join('')}
        </div>
        `}
        <input id="kp-paid-input" class="keypad-input" style="margin-top:10px" type="number" step="1" min="0" inputmode="decimal" placeholder="Amount received (₹)" value="${escapeAttr(state.intent === 'sale' && state.paidMode !== 'custom' ? String(paidDisplay) : state.amountPaid)}" />
      </div>
      ` : ''}

      <div id="kp-error" class="warning-inline hidden"></div>

      <button type="button" id="kp-submit" class="btn btn-save" style="width:100%;">
        <svg class="icon" viewBox="0 0 24 24" aria-hidden="true"><path d="M9 16.2L4.8 12l-1.4 1.4L9 19 21 7l-1.4-1.4L9 16.2z" fill="currentColor"/></svg>
        <span>Review & Confirm</span>
      </button>
    `;

    bindEvents(shopData);
  }

  function bindEvents(shopData) {
    container.querySelectorAll('[data-kp-intent]').forEach((btn) => {
      btn.addEventListener('click', () => {
        state.intent = btn.dataset.kpIntent;
        render(shopData);
      });
    });

    container.querySelectorAll('[data-kp-item]').forEach((btn) => {
      btn.addEventListener('click', () => {
        state.isCustomItem = false;
        state.itemName = btn.dataset.kpItem;
        const found = (shopData.items || []).find((i) => i.name.toLowerCase() === state.itemName.toLowerCase());
        if (found) {
          state.unit = found.unit || 'kg';
          if (found.price > 0) state.price = String(found.price);
        }
        render(shopData);
      });
    });

    container.querySelector('[data-kp-custom-item]')?.addEventListener('click', () => {
      state.isCustomItem = true;
      state.itemName = '';
      render(shopData);
    });

    container.querySelectorAll('[data-kp-exp-desc]').forEach((btn) => {
      btn.addEventListener('click', () => {
        state.itemName = btn.dataset.kpExpDesc;
        render(shopData);
      });
    });

    container.querySelectorAll('[data-kp-qty]').forEach((btn) => {
      btn.addEventListener('click', () => {
        state.qty = btn.dataset.kpQty;
        render(shopData);
      });
    });

    container.querySelectorAll('[data-kp-price]').forEach((btn) => {
      btn.addEventListener('click', () => {
        state.price = btn.dataset.kpPrice;
        render(shopData);
      });
    });

    container.querySelectorAll('[data-kp-cust]').forEach((btn) => {
      btn.addEventListener('click', () => {
        state.isCustomCustomer = false;
        state.customer = btn.dataset.kpCust;
        render(shopData);
      });
    });

    container.querySelector('[data-kp-custom-cust]')?.addEventListener('click', () => {
      state.isCustomCustomer = true;
      state.customer = '';
      render(shopData);
    });

    container.querySelectorAll('[data-kp-paid-mode]').forEach((btn) => {
      btn.addEventListener('click', () => {
        state.paidMode = btn.dataset.kpPaidMode;
        if (state.paidMode === 'zero') state.amountPaid = '0';
        render(shopData);
      });
    });

    container.querySelectorAll('[data-kp-paid-amt]').forEach((btn) => {
      btn.addEventListener('click', () => {
        state.paidMode = 'custom';
        state.amountPaid = btn.dataset.kpPaidAmt;
        render(shopData);
      });
    });

    const syncTotalUI = () => {
      if (state.intent !== 'sale') return;
      const q = Number(state.qty) || 0;
      const p = Number(state.price) || 0;
      const total = roundCurrency(q * p);
      const paidLabel = container.querySelector('#kp-paid-label');
      const fullLabel = container.querySelector('#kp-full-label');
      const paidInput = container.querySelector('#kp-paid-input');
      if (paidLabel) paidLabel.textContent = `6. Amount Paid (Total: ₹${formatRupees(total)})`;
      if (fullLabel) fullLabel.textContent = `Full ₹${formatRupees(total)}`;
      if (paidInput && state.paidMode === 'full') paidInput.value = String(total);
    };

    container.querySelector('#kp-item-input')?.addEventListener('input', (e) => {
      state.itemName = e.target.value;
    });
    container.querySelector('#kp-qty-input')?.addEventListener('input', (e) => {
      state.qty = e.target.value;
      syncTotalUI();
    });
    container.querySelector('#kp-unit-select')?.addEventListener('change', (e) => {
      state.unit = normalizeUnit(e.target.value);
      render(shopData);
    });
    container.querySelector('#kp-price-input')?.addEventListener('input', (e) => {
      state.price = e.target.value;
      syncTotalUI();
    });
    container.querySelector('#kp-cust-input')?.addEventListener('input', (e) => {
      state.customer = e.target.value;
    });
    container.querySelector('#kp-paid-input')?.addEventListener('input', (e) => {
      state.paidMode = 'custom';
      state.amountPaid = e.target.value;
    });

    container.querySelector('#kp-submit')?.addEventListener('click', () => {
      const errorBox = container.querySelector('#kp-error');
      const qtyNum = Number(state.qty);
      const priceNum = state.price !== '' ? Number(state.price) : null;
      const total = roundCurrency((Number.isFinite(qtyNum) ? qtyNum : 0) * (priceNum || 0));

      let amountPaid = null;
      if (state.intent === 'sale') {
        if (state.paidMode === 'full') amountPaid = total;
        else if (state.paidMode === 'zero') amountPaid = 0;
        else amountPaid = state.amountPaid !== '' ? Number(state.amountPaid) : null;
      } else if (state.intent === 'credit_payment') {
        amountPaid = state.amountPaid !== '' ? Number(state.amountPaid) : null;
      } else if (state.intent === 'expense') {
        amountPaid = priceNum;
      }

      const payload = {
        intent: state.intent,
        items:
          state.intent === 'credit_payment'
            ? []
            : [
                {
                  name: state.itemName.trim(),
                  qty: state.intent === 'expense' ? 1 : qtyNum,
                  unit: state.intent === 'expense' ? 'piece' : state.unit,
                  price: priceNum,
                },
              ],
        customer: state.customer.trim() || null,
        amount_paid: amountPaid,
      };

      const validation = validateParsedPayload(payload, shopData.items, shopData.customers, {
        transcript: '',
      });

      if (!validation.ok) {
        errorBox.textContent = 'Please fill all required fields (item, quantity, price, and customer if on credit).';
        errorBox.classList.remove('hidden');
        return;
      }

      errorBox.classList.add('hidden');
      onClose?.();
      onSubmitDraft?.(validation);
    });
  }

  return { open };
}

function renderChoiceBtn(attrName, value, label, active) {
  return `<button type="button" class="btn btn-outline ${active ? 'selected' : ''}" data-${attrName}="${escapeAttr(value)}">
    <span>${escapeHtml(label)}</span>
  </button>`;
}

function escapeHtml(str) {
  return String(str ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function escapeAttr(str) {
  return escapeHtml(str).replace(/'/g, '&#39;');
}
