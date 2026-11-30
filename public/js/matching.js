export const ALLOWED_INTENTS = [
  'sale',
  'stock_in',
  'expense',
  'credit_payment',
  'query_earnings',
  'query_low_stock',
  'query_udhaar',
  'undo',
];

const YES_WORDS = new Set([
  'yes', 'yeah', 'yep', 'ok', 'okay', 'save', 'confirm', 'sure', 'right', 'correct',
  'avunu', 'avnu', 'avunandi', 'అవును', 'అవునండి', 'సేవ్', 'సరే', 'sari',
  'aama', 'aamam', 'ama', 'ஆமா', 'ஆமாம்', 'சரி', 'சேமி',
  'haudu', 'howdu', 'havdu', 'ಹೌದು', 'ಸರಿ', 'ಸೇವ್',
  'athe', 'athey', 'athei', 'അതെ', 'ശരി', 'സേവ്',
]);

const NO_CHANGE_WORDS = new Set([
  'no', 'nope', 'cancel', 'change', 'edit', 'wrong', 'modify',
  'kaadu', 'kadu', 'vaddu', 'marchu', 'maarandi', 'కాదు', 'వద్దు', 'మార్చు',
  'illai', 'illa', 'maathu', 'maaru', 'இல்லை', 'வேண்டாம்', 'மாற்று',
  'illa', 'beda', 'badalisu', 'ಇಲ್ಲ', 'ಬೇಡ', 'ಬದಲಾಯಿಸು',
  'alla', 'venda', 'maattu', 'അല്ല', 'വേണ്ട', 'മാറ്റുക',
]);

const CREDIT_WORDS = [
  'baaki', 'baki', 'appu', 'kadan', 'saala', 'sala', 'kadam', 'udhaar', 'udhar', 'credit', 'due',
  'బాకీ', 'అప్పు', 'கடன்', 'பாக்கி', 'ಸಾಲ', 'ಬಾಕಿ', 'കടം', 'ബാക്കി',
];

const UNIT_MAP = {
  kg: 'kg', kilo: 'kg', kilos: 'kg', kilogram: 'kg', kilograms: 'kg', kgs: 'kg',
  'కిలో': 'kg', 'కిలోలు': 'kg', 'కేజీ': 'kg', 'கிலோ': 'kg', 'ಕೆಜಿ': 'kg', 'ಕಿಲೋ': 'kg', 'കിലോ': 'kg',
  g: 'g', gm: 'g', gms: 'g', gram: 'g', grams: 'g',
  'గ్రాము': 'g', 'గ్రాములు': 'g', 'கிராம்': 'g', 'ಗ್ರಾಂ': 'g', 'ഗ്രാം': 'g',
  l: 'L', ltr: 'L', ltrs: 'L', liter: 'L', liters: 'L', litre: 'L', litres: 'L',
  'లీటర్': 'L', 'లీటర్లు': 'L', 'லிட்டர்': 'L', 'ಲೀಟರ್': 'L', 'ലിറ്റർ': 'L',
  ml: 'ml', milliliter: 'ml', millilitre: 'ml',
  dozen: 'dozen', dozens: 'dozen', doz: 'dozen',
  'డజన్': 'dozen', 'డజను': 'dozen', 'டஜன்': 'dozen', 'ಡಜನ್': 'dozen', 'ഡസൻ': 'dozen',
  packet: 'packet', packets: 'packet', pkt: 'packet', pkts: 'packet', pack: 'packet', packs: 'packet',
  'ప్యాకెట్': 'packet', 'ప్యాకెట్లు': 'packet', 'பாக்கெட்': 'packet', 'ಪ್ಯಾಕೆಟ್': 'packet', 'പാക്കറ്റ്': 'packet',
  seru: 'seru', sairu: 'seru', seer: 'seru',
  'సేరు': 'seru', 'சேர்': 'seru', 'ಸೇರು': 'seru', 'സേർ': 'seru',
  piece: 'piece', pieces: 'piece', pc: 'piece', pcs: 'piece', nos: 'piece', count: 'piece', unit: 'piece',
  bag: 'bag', bags: 'bag',
  bottle: 'bottle', bottles: 'bottle',
  box: 'box', boxes: 'box',
  tin: 'tin', tins: 'tin',
  cup: 'cup', cups: 'cup',
};

const FRACTION_PHRASES = [
  ['one and a half', 1.5],
  ['one and half', 1.5],
  ['two and a half', 2.5],
  ['two and half', 2.5],
  ['three and a half', 3.5],
  ['three and half', 3.5],
  ['three quarter', 0.75],
  ['three quarters', 0.75],
];

const NUMBER_WORDS = {
  zero: 0, sunna: 0, poojyam: 0,
  half: 0.5, ara: 0.5, arai: 0.5, ardha: 0.5, artha: 0.5, 'అర': 0.5, 'அரை': 0.5, 'ಅರ್ಧ': 0.5, 'അര': 0.5,
  quarter: 0.25, paavu: 0.25, kaal: 0.25, kaalu: 0.25, pavu: 0.25, 'పావు': 0.25, 'கால்': 0.25, 'ಕಾಲು': 0.25, 'കാൽ': 0.25,
  muppaavu: 0.75, mukkaal: 0.75, mukkaalu: 0.75, 'ముప్పావు': 0.75, 'முக்கால்': 0.75, 'ಮುಕ್ಕಾಲು': 0.75, 'മുക്കാൽ': 0.75,
  okatinnaara: 1.5, ondrarai: 1.5, onnarai: 1.5, onduvare: 1.5, onnara: 1.5, 'ఒకటిన్నర': 1.5, 'ஒன்றரை': 1.5, 'ಒಂದೂವರೆ': 1.5, 'ഒന്നര': 1.5,
  rendunnara: 2.5, eraduvare: 2.5, randara: 2.5, 'రెండున్నర': 2.5, 'இரண்டரை': 2.5, 'ಎರಡೂವರೆ': 2.5, 'രണ്ടര': 2.5,
  one: 1, oka: 1, okati: 1, ondu: 1, onnu: 1, ondru: 1, ek: 1, 'ఒక': 1, 'ఒకటి': 1, 'ஒன்று': 1, 'ಒಂದು': 1, 'ഒന്ന്': 1,
  two: 2, rendu: 2, eradu: 2, randu: 2, irandu: 2, do: 2, 'రెండు': 2, 'இரண்டு': 2, 'ரெண்டு': 2, 'ಎರಡು': 2, 'രണ്ട്': 2,
  three: 3, mudu: 3, moodu: 3, mooru: 3, moondru: 3, moonu: 3, moonnu: 3, teen: 3, 'మూడు': 3, 'மூன்று': 3, 'மூணு': 3, 'ಮೂರು': 3, 'മൂന്ന്': 3,
  four: 4, nalugu: 4, naalu: 4, nalku: 4, naanku: 4, char: 4, 'నాలుగు': 4, 'நான்கு': 4, 'ನಾಲ್ಕು': 4, 'നാല്': 4,
  five: 5, aidu: 5, aindu: 5, anju: 5, paanch: 5, 'ఐదు': 5, 'ஐந்து': 5, 'அஞ்சு': 5, 'ಐದು': 5, 'അഞ്ച്': 5,
  six: 6, aaru: 6, aar: 6, cheh: 6, 'ఆరు': 6, 'ஆறு': 6, 'ಆರು': 6, 'ആറ്': 6,
  seven: 7, edu: 7, yelu: 7, ezhu: 7, saat: 7, 'ఏడు': 7, 'ஏழு': 7, 'ಏಳು': 7, 'ഏഴ്': 7,
  eight: 8, enimidi: 8, ettu: 8, entu: 8, aath: 8, 'ఎనిమిది': 8, 'எட்டு': 8, 'ಎಂಟು': 8, 'എട്ട്': 8,
  nine: 9, tommidi: 9, onbadu: 9, ombattu: 9, onpathu: 9, nau: 9, 'తొమ్మిది': 9, 'ஒன்பது': 9, 'ಒಂಬತ್ತು': 9, 'ഒൻപത്': 9,
  ten: 10, padi: 10, pathu: 10, hattu: 10, patthu: 10, das: 10, 'పది': 10, 'பத்து': 10, 'ಹತ್ತು': 10, 'പത്ത്': 10,
  eleven: 11, twelve: 12, thirteen: 13, fourteen: 14, fifteen: 15,
  sixteen: 16, seventeen: 17, eighteen: 18, nineteen: 19,
  twenty: 20, iravai: 20, irubadu: 20, ippattu: 20, irupathu: 20, bees: 20, 'ఇరవై': 20, 'இருபது': 20, 'ಇಪ್ಪತ್ತು': 20, 'ഇരുപത്': 20,
  thirty: 30, muppai: 30, muppadu: 30, muvattu: 30, muppathu: 30, tees: 30, 'ముప్పై': 30, 'முப்பது': 30, 'ಮೂವತ್ತು': 30, 'മുപ്പത്': 30,
  forty: 40, nalabhai: 40, naarpadu: 40, nalavattu: 40, nalpathu: 40, chalis: 40, 'నలభై': 40, 'நாற்பது': 40, 'ನಲವತ್ತು': 40, 'നൽപത്': 40,
  fifty: 50, yabhai: 50, aimbadu: 50, aivattu: 50, anpathu: 50, pachas: 50, 'యాభై': 50, 'ஐம்பது': 50, 'ಐವತ್ತು': 50, 'അൻപത്': 50,
  sixty: 60, aravai: 60, arubadu: 60, aravattu: 60, arupathu: 60, saath: 60, 'అరవై': 60, 'அறுபது': 60, 'ಅರವತ್ತು': 60, 'അറുപത്': 60,
  seventy: 70, debbai: 70, ezhubadu: 70, eppattu: 70, ezhupathu: 70, 'డెబ్బై': 70, 'எழுபது': 70, 'ಎಪ್ಪತ್ತು': 70, 'എഴുപത്': 70,
  eighty: 80, enabhai: 80, enbadu: 80, embattu: 80, enpathu: 80, 'ఎనభై': 80, 'எண்பது': 80, 'ಎಂಬತ್ತು': 80, 'എൺപത്': 80,
  ninety: 90, tombhai: 90, thonnooru: 90, tombattu: 90, 'తొంబై': 90, 'தொண்ணூறு': 90, 'ತೊಂಬತ್ತು': 90, 'തൊണ്ണൂറ്': 90,
  hundred: 100, vanda: 100, vandalu: 100, nooru: 100, sau: 100, 'నూరు': 100, 'వంద': 100, 'వందలు': 100, 'நூறு': 100, 'ನೂರು': 100, 'നൂറ്': 100,
  thousand: 1000, veyyi: 1000, velu: 1000, aayiram: 1000, saavira: 1000, 'వెయ్యి': 1000, 'ஆயிரம்': 1000, 'ಸಾವಿರ': 1000, 'ആയിരം': 1000,
};

const TENS_VALUES = new Set([20, 30, 40, 50, 60, 70, 80, 90]);
const ONES_VALUES = new Set([1, 2, 3, 4, 5, 6, 7, 8, 9]);

export function roundCurrency(value) {
  const num = Number(value);
  if (!Number.isFinite(num)) return 0;
  return Math.round(num * 100) / 100;
}

export function formatRupees(value) {
  const rounded = roundCurrency(value);
  if (Number.isInteger(rounded)) {
    return rounded.toLocaleString('en-IN');
  }
  return rounded.toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
}

export function normalizeUnit(rawUnit) {
  if (!rawUnit || typeof rawUnit !== 'string') return 'piece';
  const cleaned = rawUnit.trim().toLowerCase().replace(/[.\s]+/g, '');
  return UNIT_MAP[cleaned] || UNIT_MAP[rawUnit.trim().toLowerCase()] || rawUnit.trim();
}

export function normalizeNumberWords(text) {
  if (!text || typeof text !== 'string') return '';
  let working = text.trim();
  for (const [phrase, val] of FRACTION_PHRASES) {
    const escaped = phrase.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    working = working.replace(new RegExp(`\\b${escaped}\\b`, 'gi'), String(val));
  }

  const rawTokens = working.split(/\s+/);
  const out = [];

  const getWordVal = (token) => {
    const clean = token.toLowerCase().replace(/[.,!?]/g, '');
    if (clean in NUMBER_WORDS) return { val: NUMBER_WORDS[clean], suffix: token.slice(clean.length) };
    return null;
  };

  let i = 0;
  while (i < rawTokens.length) {
    const first = getWordVal(rawTokens[i]);
    if (!first) {
      out.push(rawTokens[i]);
      i += 1;
      continue;
    }

    let acc = first.val;
    let j = i + 1;
    let lastSuffix = first.suffix;

    // Combine number-word runs like "two hundred fifty", "rendu vanda", "iravai aidu"
    while (j < rawTokens.length) {
      const nextRaw = rawTokens[j];
      const cleanNext = nextRaw.toLowerCase().replace(/[.,!?]/g, '');
      if (cleanNext === 'and' && j + 1 < rawTokens.length && getWordVal(rawTokens[j + 1])) {
        j += 1;
        continue;
      }
      const next = getWordVal(nextRaw);
      if (!next) break;

      if (next.val === 100 || next.val === 1000) {
        acc = (acc === 0 ? 1 : acc) * next.val;
        lastSuffix = next.suffix;
        j += 1;
      } else if (acc >= 100 && next.val < 100) {
        acc += next.val;
        lastSuffix = next.suffix;
        j += 1;
      } else if (TENS_VALUES.has(acc) && ONES_VALUES.has(next.val)) {
        acc += next.val;
        lastSuffix = next.suffix;
        j += 1;
      } else {
        break;
      }
    }

    out.push(`${acc}${lastSuffix}`);
    i = j;
  }

  return out.join(' ');
}

export function standardizeSpokenText(text) {
  if (!text || typeof text !== 'string') {
    return { normalizedText: '', numbers: [], units: [], isCredit: false, creditTerms: [] };
  }

  const withNumbers = normalizeNumberWords(text);
  const tokens = withNumbers.split(/\s+/).filter(Boolean);
  const units = [];
  const creditTerms = [];
  const normalizedTokens = [];

  for (const tok of tokens) {
    const clean = tok.toLowerCase().replace(/[.,!?]/g, '');
    const punct = tok.slice(clean.length);

    if (UNIT_MAP[clean]) {
      const stdUnit = UNIT_MAP[clean];
      units.push(stdUnit);
      normalizedTokens.push(`${stdUnit}${punct}`);
    } else if (CREDIT_WORDS.some((cw) => clean === cw.toLowerCase())) {
      creditTerms.push(clean);
      normalizedTokens.push(`credit${punct}`);
    } else {
      normalizedTokens.push(tok);
    }
  }

  const normalizedText = normalizedTokens.join(' ');
  const numbers = (normalizedText.match(/\d+(?:\.\d+)?/g) || []).map(Number);

  return {
    normalizedText,
    numbers,
    units,
    isCredit: creditTerms.length > 0 || hasCreditWord(text),
    creditTerms,
  };
}

export function extractNumberFromText(text) {
  if (typeof text === 'number' && Number.isFinite(text)) return text;
  if (!text || typeof text !== 'string') return null;
  const normalized = normalizeNumberWords(text);
  const match = normalized.match(/\d+(?:\.\d+)?/);
  if (!match) return null;
  const num = Number(match[0]);
  return Number.isFinite(num) ? num : null;
}

export function hasCreditWord(text) {
  if (!text || typeof text !== 'string') return false;
  const lower = text.toLowerCase();
  return CREDIT_WORDS.some((w) => lower.includes(w.toLowerCase()));
}

export function detectYesNo(text) {
  if (!text || typeof text !== 'string') return null;
  const cleaned = text.trim().toLowerCase().replace(/[.,!?"'`]/g, ' ');
  const tokens = cleaned.split(/\s+/).filter(Boolean);
  if (tokens.length === 0 || tokens.length > 4) return null;

  let sawYes = false;
  let sawNo = false;
  for (const tok of tokens) {
    if (YES_WORDS.has(tok)) sawYes = true;
    if (NO_CHANGE_WORDS.has(tok)) sawNo = true;
  }
  if (sawNo && !sawYes) return 'no';
  if (sawYes && !sawNo) return 'yes';
  return null;
}

export function stripRegionalSuffix(text) {
  if (!text || typeof text !== 'string') return '';
  let s = text.trim().toLowerCase();
  s = s.replace(/[\u200c\u200d]/g, '');
  s = s.replace(/[-']?(kku|ku|ki|ge|nu|ni|lo|oda|la)$/i, '');
  s = s.replace(/(కి|కు|ని|ను|లో|తో)$/i, '');
  s = s.replace(/(க்கு|கு|ன்|உடன்)$/i, '');
  s = s.replace(/(ಗೆ|ಕ್ಕೆ|ನ್ನು|ನ)$/i, '');
  s = s.replace(/(ക്ക്|ന്|നെ|യുടെ)$/i, '');
  return s.trim();
}

function normalizeName(str) {
  return String(str || '')
    .trim()
    .toLowerCase()
    .replace(/[\u200c\u200d]/g, '')
    .replace(/\s+/g, ' ');
}

export function levenshtein(a, b) {
  const s = normalizeName(a);
  const t = normalizeName(b);
  if (s === t) return 0;
  if (!s.length) return t.length;
  if (!t.length) return s.length;

  const prev = Array.from({ length: t.length + 1 }, (_, i) => i);
  const curr = new Array(t.length + 1);
  for (let i = 1; i <= s.length; i++) {
    curr[0] = i;
    for (let j = 1; j <= t.length; j++) {
      const cost = s[i - 1] === t[j - 1] ? 0 : 1;
      curr[j] = Math.min(curr[j - 1] + 1, prev[j] + 1, prev[j - 1] + cost);
    }
    for (let j = 0; j <= t.length; j++) prev[j] = curr[j];
  }
  return prev[t.length];
}

export function similarityScore(a, b) {
  const na = normalizeName(a);
  const nb = normalizeName(b);
  if (!na || !nb) return 0;
  if (na === nb) return 1;

  const sa = stripRegionalSuffix(na);
  const sb = stripRegionalSuffix(nb);
  if (sa && sb && sa === sb) return 0.98;

  if (na.length >= 3 && nb.length >= 3) {
    if (nb.includes(na) || na.includes(nb)) {
      const shorter = Math.min(na.length, nb.length);
      const longer = Math.max(na.length, nb.length);
      return 0.78 + 0.17 * (shorter / longer);
    }
  }

  const dist = levenshtein(sa || na, sb || nb);
  const maxLen = Math.max((sa || na).length, (sb || nb).length);
  return maxLen === 0 ? 0 : Math.max(0, 1 - dist / maxLen);
}

export function fuzzyMatchRecord(query, records, threshold = 0.60) {
  if (!query || !Array.isArray(records) || records.length === 0) return null;
  const qNorm = normalizeName(query);
  if (!qNorm) return null;

  let best = null;
  for (const record of records) {
    const terms = [record.name, ...(Array.isArray(record.aliases) ? record.aliases : [])].filter(Boolean);
    for (const term of terms) {
      const score = similarityScore(qNorm, term);
      if (score >= threshold && (!best || score > best.score)) {
        best = {
          record,
          score,
          matchedTerm: term,
          matchType: score >= 0.97 ? 'exact' : 'fuzzy',
        };
      }
    }
  }
  return best;
}

export function validateParsedPayload(parsed, existingItems = [], existingCustomers = [], options = {}) {
  if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
    return { ok: false, errorType: 'invalid_json', questionKey: 'repeat' };
  }

  const intent = typeof parsed.intent === 'string' ? parsed.intent.trim() : '';
  if (!ALLOWED_INTENTS.includes(intent)) {
    return { ok: false, errorType: 'invalid_intent', questionKey: 'repeat' };
  }

  if (
    intent === 'query_earnings' ||
    intent === 'query_low_stock' ||
    intent === 'query_udhaar' ||
    intent === 'undo'
  ) {
    return { ok: true, intent, items: [], customer: null, amount_paid: null };
  }

  const rawItems = Array.isArray(parsed.items) ? parsed.items : [];
  const rawCustomer = typeof parsed.customer === 'string' && parsed.customer.trim()
    ? parsed.customer.trim()
    : null;

  const customerMatch = rawCustomer ? fuzzyMatchRecord(rawCustomer, existingCustomers) : null;
  const resolvedCustomer = customerMatch ? customerMatch.record.name : rawCustomer;

  if (intent === 'credit_payment') {
    const paid = extractNumberFromText(parsed.amount_paid);
    if (!resolvedCustomer) {
      return {
        ok: false,
        errorType: 'missing_field',
        missingField: 'customer',
        questionKey: 'ask_customer',
        partialDraft: { intent, items: [], customer: null, amount_paid: paid },
      };
    }
    if (paid == null || !Number.isFinite(paid) || paid <= 0) {
      return {
        ok: false,
        errorType: 'missing_field',
        missingField: 'amount_paid',
        questionKey: 'ask_paid',
        partialDraft: { intent, items: [], customer: resolvedCustomer, rawCustomer, amount_paid: null },
      };
    }
    return {
      ok: true,
      intent,
      items: [],
      customer: resolvedCustomer,
      rawCustomer,
      customerMatch,
      amount_paid: roundCurrency(paid),
      total: roundCurrency(paid),
      amount_due: 0,
    };
  }

  if (intent === 'expense') {
    const first = rawItems[0] || {};
    const desc = (typeof first.name === 'string' && first.name.trim()) || resolvedCustomer || '';
    const firstPrice = extractNumberFromText(first.price);
    const firstQty = extractNumberFromText(first.qty);
    const itemAmt = firstPrice != null && Number.isFinite(firstPrice)
      ? roundCurrency((firstQty && firstQty > 0 ? firstQty : 1) * firstPrice)
      : null;
    const paidNum = extractNumberFromText(parsed.amount_paid);
    const amount = paidNum != null && Number.isFinite(paidNum) && paidNum > 0
      ? roundCurrency(paidNum)
      : itemAmt;

    if (!desc) {
      return {
        ok: false,
        errorType: 'missing_field',
        missingField: 'item_name',
        questionKey: 'ask_expense_desc',
        partialDraft: { intent, items: [{ name: '', qty: 1, unit: 'piece', price: amount }], customer: null, amount_paid: amount },
      };
    }
    if (amount == null || !Number.isFinite(amount) || amount <= 0) {
      return {
        ok: false,
        errorType: 'missing_field',
        missingField: 'amount_paid',
        questionKey: 'ask_expense_amount',
        partialDraft: { intent, items: [{ name: desc, qty: 1, unit: 'piece', price: null }], customer: null, amount_paid: null },
      };
    }
    return {
      ok: true,
      intent,
      items: [{ name: desc, rawName: desc, qty: 1, unit: 'piece', price: amount, lineTotal: amount, matchedItem: null }],
      customer: null,
      amount_paid: amount,
      total: amount,
      amount_due: 0,
    };
  }

  // sale or stock_in
  if (rawItems.length === 0) {
    return {
      ok: false,
      errorType: 'missing_field',
      missingField: 'item_name',
      questionKey: 'ask_item',
      partialDraft: { intent, items: [], customer: resolvedCustomer, amount_paid: parsed.amount_paid ?? null },
    };
  }

  const normalizedItems = [];
  for (let i = 0; i < rawItems.length; i++) {
    const raw = rawItems[i] || {};
    const rawName = typeof raw.name === 'string' ? raw.name.trim() : '';
    if (!rawName) {
      return {
        ok: false,
        errorType: 'missing_field',
        missingField: 'item_name',
        questionKey: 'ask_item',
        partialDraft: { intent, items: rawItems, customer: resolvedCustomer, amount_paid: parsed.amount_paid ?? null },
      };
    }

    const itemMatch = fuzzyMatchRecord(rawName, existingItems);
    const resolvedName = itemMatch ? itemMatch.record.name : rawName;
    const qty = extractNumberFromText(raw.qty);
    const unit = raw.unit ? normalizeUnit(raw.unit) : (itemMatch?.record?.unit || 'piece');

    if (qty == null || !Number.isFinite(qty) || qty <= 0) {
      return {
        ok: false,
        errorType: 'missing_field',
        missingField: 'qty',
        questionKey: 'ask_qty',
        questionArgs: [resolvedName],
        partialDraft: {
          intent,
          items: [{ name: resolvedName, rawName, qty: null, unit, price: raw.price ?? null }, ...rawItems.slice(i + 1)],
          customer: resolvedCustomer,
          amount_paid: parsed.amount_paid ?? null,
        },
      };
    }

    let unitPrice = extractNumberFromText(raw.price);
    if ((unitPrice == null || !Number.isFinite(unitPrice)) && intent === 'sale' && itemMatch?.record?.price > 0) {
      unitPrice = Number(itemMatch.record.price);
    }

    if (intent === 'sale' && (unitPrice == null || !Number.isFinite(unitPrice) || unitPrice < 0)) {
      return {
        ok: false,
        errorType: 'missing_field',
        missingField: 'price',
        questionKey: 'ask_price',
        questionArgs: [qty, unit, resolvedName],
        partialDraft: {
          intent,
          items: [
            ...normalizedItems,
            { name: resolvedName, rawName, qty, unit, price: null },
            ...rawItems.slice(i + 1),
          ],
          customer: resolvedCustomer,
          amount_paid: parsed.amount_paid ?? null,
        },
      };
    }

    const safePrice = unitPrice != null && Number.isFinite(unitPrice) && unitPrice >= 0 ? unitPrice : 0;
    const lineTotal = roundCurrency(qty * safePrice);
    normalizedItems.push({
      name: resolvedName,
      rawName,
      qty,
      unit,
      price: safePrice,
      lineTotal,
      matchedItem: itemMatch ? itemMatch.record : null,
      matchType: itemMatch ? itemMatch.matchType : 'new',
    });
  }

  const total = roundCurrency(normalizedItems.reduce((sum, it) => sum + it.lineTotal, 0));

  if (intent === 'stock_in') {
    return {
      ok: true,
      intent,
      items: normalizedItems,
      customer: resolvedCustomer,
      rawCustomer,
      customerMatch,
      amount_paid: total,
      total,
      amount_due: 0,
    };
  }

  // sale
  if (total <= 0) {
    const firstItem = normalizedItems[0];
    return {
      ok: false,
      errorType: 'missing_field',
      missingField: 'price',
      questionKey: 'ask_price',
      questionArgs: [firstItem.qty, firstItem.unit, firstItem.name],
      partialDraft: {
        intent,
        items: normalizedItems.map((it) => ({ ...it, price: null })),
        customer: resolvedCustomer,
        amount_paid: parsed.amount_paid ?? null,
      },
    };
  }

  let amountPaid = null;
  const parsedPaid = extractNumberFromText(parsed.amount_paid);
  if (parsedPaid != null && Number.isFinite(parsedPaid)) {
    amountPaid = roundCurrency(Math.max(0, parsedPaid));
  } else if (resolvedCustomer) {
    if (hasCreditWord(options.transcript || '')) {
      amountPaid = 0;
    } else {
      return {
        ok: false,
        errorType: 'missing_field',
        missingField: 'amount_paid',
        questionKey: 'ask_paid',
        partialDraft: {
          intent,
          items: normalizedItems,
          customer: resolvedCustomer,
          rawCustomer,
          amount_paid: null,
        },
      };
    }
  } else {
    amountPaid = total;
  }

  const amountDue = roundCurrency(Math.max(0, total - amountPaid));
  if (amountDue > 0 && !resolvedCustomer) {
    return {
      ok: false,
      errorType: 'missing_field',
      missingField: 'customer',
      questionKey: 'ask_customer',
      partialDraft: {
        intent,
        items: normalizedItems,
        customer: null,
        amount_paid: amountPaid,
      },
    };
  }

  return {
    ok: true,
    intent,
    items: normalizedItems,
    customer: resolvedCustomer,
    rawCustomer,
    customerMatch,
    amount_paid: amountPaid,
    total,
    amount_due: amountDue,
  };
}
