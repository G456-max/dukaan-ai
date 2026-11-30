import test from 'node:test';
import assert from 'node:assert/strict';
import {
  detectYesNo,
  fuzzyMatchRecord,
  hasCreditWord,
  normalizeNumberWords,
  normalizeUnit,
  roundCurrency,
  standardizeSpokenText,
  validateParsedPayload,
} from '../public/js/matching.js';

const SAMPLE_ITEMS = [
  { id: 1, name: 'rice', aliases: ['biyyam', 'arisi', 'akki'], unit: 'kg', stock: 25, low_threshold: 5, price: 60 },
  { id: 2, name: 'sugar', aliases: ['chakkara', 'panchadara', 'sakkare'], unit: 'kg', stock: 20, low_threshold: 5, price: 50 },
  { id: 3, name: 'oil', aliases: ['nune', 'ennai'], unit: 'L', stock: 3, low_threshold: 5, price: 140 },
];

const SAMPLE_CUSTOMERS = [
  { id: 1, name: 'Ramesh', aliases: ['రమేష్'], balance: 40 },
  { id: 2, name: 'Lakshmi', aliases: ['లక్ష్మి'], balance: 1200 },
];

test('normalizeUnit handles English and South Indian units', () => {
  assert.equal(normalizeUnit('kilo'), 'kg');
  assert.equal(normalizeUnit('కిలో'), 'kg');
  assert.equal(normalizeUnit('litre'), 'L');
  assert.equal(normalizeUnit('pkt'), 'packet');
  assert.equal(normalizeUnit('sairu'), 'seru');
  assert.equal(normalizeUnit('doz'), 'dozen');
});

test('detectYesNo recognizes all 5 languages', () => {
  assert.equal(detectYesNo('yes'), 'yes');
  assert.equal(detectYesNo('avunu'), 'yes');
  assert.equal(detectYesNo('అవును'), 'yes');
  assert.equal(detectYesNo('aama'), 'yes');
  assert.equal(detectYesNo('haudu'), 'yes');
  assert.equal(detectYesNo('athe'), 'yes');

  assert.equal(detectYesNo('kaadu'), 'no');
  assert.equal(detectYesNo('illai'), 'no');
  assert.equal(detectYesNo('illa'), 'no');
  assert.equal(detectYesNo('alla'), 'no');
  assert.equal(detectYesNo('change'), 'no');

  // Longer normal phrases should not falsely trigger yes/no
  assert.equal(detectYesNo('2 kg sugar to Ramesh 100 rupees yes'), null);
});

test('hasCreditWord detects regional credit keywords', () => {
  assert.equal(hasCreditWord('2 kg sugar baaki'), true);
  assert.equal(hasCreditWord('Ramesh appu 100'), true);
  assert.equal(hasCreditWord('kadan'), true);
  assert.equal(hasCreditWord('saala'), true);
  assert.equal(hasCreditWord('kadam'), true);
  assert.equal(hasCreditWord('2 kg sugar cash'), false);
});

test('normalizeNumberWords translates regional number words', () => {
  assert.equal(normalizeNumberWords('rendu kilo'), '2 kilo');
  assert.equal(normalizeNumberWords('ara kilo'), '0.5 kilo');
  assert.equal(normalizeNumberWords('మూడు packet'), '3 packet');
});

test('fuzzyMatchRecord matches aliases, typos, and regional suffixes', () => {
  const m1 = fuzzyMatchRecord('panchadara', SAMPLE_ITEMS);
  assert.equal(m1?.record.name, 'sugar');

  const m2 = fuzzyMatchRecord('suger', SAMPLE_ITEMS);
  assert.equal(m2?.record.name, 'sugar');

  const m3 = fuzzyMatchRecord('Ramesh-ki', SAMPLE_CUSTOMERS);
  assert.equal(m3?.record.name, 'Ramesh');

  const m4 = fuzzyMatchRecord('రమేష్‌కు', SAMPLE_CUSTOMERS);
  assert.equal(m4?.record.name, 'Ramesh');
});

test('validateParsedPayload rejects invalid payloads and asks one question for missing fields', () => {
  assert.equal(validateParsedPayload(null).ok, false);
  assert.equal(validateParsedPayload({ intent: 'unknown' }).ok, false);

  const noItem = validateParsedPayload({ intent: 'sale', items: [], customer: 'Ramesh', amount_paid: null }, SAMPLE_ITEMS, SAMPLE_CUSTOMERS);
  assert.equal(noItem.ok, false);
  assert.equal(noItem.questionKey, 'ask_item');

  const noQty = validateParsedPayload({ intent: 'sale', items: [{ name: 'sugar', qty: null, unit: 'kg', price: 50 }], customer: null, amount_paid: null }, SAMPLE_ITEMS, SAMPLE_CUSTOMERS);
  assert.equal(noQty.ok, false);
  assert.equal(noQty.questionKey, 'ask_qty');

  const unknownNoPrice = validateParsedPayload({ intent: 'sale', items: [{ name: 'biscuit', qty: 2, unit: 'packet', price: null }], customer: null, amount_paid: null }, SAMPLE_ITEMS, SAMPLE_CUSTOMERS);
  assert.equal(unknownNoPrice.ok, false);
  assert.equal(unknownNoPrice.questionKey, 'ask_price');

  // Named customer without payment or explicit credit word asks "How much did you receive?"
  const askPaid = validateParsedPayload(
    { intent: 'sale', items: [{ name: 'sugar', qty: 2, unit: 'kg', price: 50 }], customer: 'Ramesh', amount_paid: null },
    SAMPLE_ITEMS,
    SAMPLE_CUSTOMERS,
    { transcript: '2 kg sugar to Ramesh 100 rupees' }
  );
  assert.equal(askPaid.ok, false);
  assert.equal(askPaid.questionKey, 'ask_paid');
});

test('validateParsedPayload calculates sale totals and credit due in code', () => {
  const valid = validateParsedPayload(
    { intent: 'sale', items: [{ name: 'sugar', qty: 2, unit: 'kg', price: 50 }], customer: 'Ramesh', amount_paid: 60 },
    SAMPLE_ITEMS,
    SAMPLE_CUSTOMERS,
    { transcript: '2 kg sugar to Ramesh, 100 rupees, 60 received' }
  );
  assert.equal(valid.ok, true);
  assert.equal(valid.total, 100);
  assert.equal(valid.amount_paid, 60);
  assert.equal(valid.amount_due, 40);

  // Uses item's saved unit price if omitted
  const savedPrice = validateParsedPayload(
    { intent: 'sale', items: [{ name: 'sugar', qty: 2, unit: 'kg', price: null }], customer: 'Ramesh', amount_paid: 0 },
    SAMPLE_ITEMS,
    SAMPLE_CUSTOMERS,
    { transcript: '2 kg sugar to Ramesh baaki' }
  );
  assert.equal(savedPrice.ok, true);
  assert.equal(savedPrice.total, 100);
  assert.equal(savedPrice.amount_due, 100);

  // Explicit credit word with null amount_paid defaults to 0 paid
  const explicitCredit = validateParsedPayload(
    { intent: 'sale', items: [{ name: 'sugar', qty: 2, unit: 'kg', price: 50 }], customer: 'Ramesh', amount_paid: null },
    SAMPLE_ITEMS,
    SAMPLE_CUSTOMERS,
    { transcript: '2 kg sugar to Ramesh baaki' }
  );
  assert.equal(explicitCredit.ok, true);
  assert.equal(explicitCredit.amount_paid, 0);
  assert.equal(explicitCredit.amount_due, 100);

  // Handles repeating decimal from lump-sum division accurately
  assert.equal(roundCurrency(3 * (100 / 3)), 100);
});

test('validateParsedPayload validates stock_in, expense, credit_payment, queries, and undo', () => {
  const stockIn = validateParsedPayload(
    { intent: 'stock_in', items: [{ name: 'rice', qty: 50, unit: 'kg', price: null }], customer: null, amount_paid: null },
    SAMPLE_ITEMS,
    SAMPLE_CUSTOMERS
  );
  assert.equal(stockIn.ok, true);
  assert.equal(stockIn.items[0].qty, 50);

  const expense = validateParsedPayload(
    { intent: 'expense', items: [{ name: 'Auto fare', qty: 1, unit: 'piece', price: 120 }], customer: null, amount_paid: 120 },
    SAMPLE_ITEMS,
    SAMPLE_CUSTOMERS
  );
  assert.equal(expense.ok, true);
  assert.equal(expense.total, 120);

  const creditPay = validateParsedPayload(
    { intent: 'credit_payment', items: [], customer: 'Ramesh', amount_paid: 40 },
    SAMPLE_ITEMS,
    SAMPLE_CUSTOMERS
  );
  assert.equal(creditPay.ok, true);
  assert.equal(creditPay.customer, 'Ramesh');
  assert.equal(creditPay.amount_paid, 40);

  for (const intent of ['query_earnings', 'query_low_stock', 'query_udhaar', 'undo']) {
    const q = validateParsedPayload({ intent, items: [], customer: null, amount_paid: null }, SAMPLE_ITEMS, SAMPLE_CUSTOMERS);
    assert.equal(q.ok, true);
    assert.equal(q.intent, intent);
  }
});

test('C3: standardizeSpokenText converts 10 multilingual number, unit, and credit examples in code', () => {
  const cases = [
    { input: 'two kilo sugar', expectedText: '2 kg sugar', numbers: [2], units: ['kg'], isCredit: false },
    { input: 'rendu seru biyyam baaki', expectedText: '2 seru biyyam credit', numbers: [2], units: ['seru'], isCredit: true },
    { input: 'half litre oil appu', expectedText: '0.5 L oil credit', numbers: [0.5], units: ['L'], isCredit: true },
    { input: 'three dozen eggs', expectedText: '3 dozen eggs', numbers: [3], units: ['dozen'], isCredit: false },
    { input: 'aidu packet tea podi', expectedText: '5 packet tea podi', numbers: [5], units: ['packet'], isCredit: false },
    { input: 'two hundred fifty rupees kadan', expectedText: '250 rupees credit', numbers: [250], units: [], isCredit: true },
    { input: 'ara kilo panchadara saala', expectedText: '0.5 kg panchadara credit', numbers: [0.5], units: ['kg'], isCredit: true },
    { input: 'one and a half kg rice kadam', expectedText: '1.5 kg rice credit', numbers: [1.5], units: ['kg'], isCredit: true },
    { input: 'iravai aidu kg rice', expectedText: '25 kg rice', numbers: [25], units: ['kg'], isCredit: false },
    { input: 'మూడు కిలో చక్కెర బాకీ', expectedText: '3 kg చక్కెర credit', numbers: [3], units: ['kg'], isCredit: true },
  ];

  for (const c of cases) {
    const out = standardizeSpokenText(c.input);
    assert.equal(out.normalizedText, c.expectedText);
    assert.deepEqual(out.numbers, c.numbers);
    assert.deepEqual(out.units, c.units);
    assert.equal(out.isCredit, c.isCredit);
  }
});
