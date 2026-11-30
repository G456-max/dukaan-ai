import { roundCurrency } from './matching.js';

const DB_NAME = 'dukaanvoice_db';
const DB_VERSION = 1;

export const DEMO_ITEMS = [
  {
    name: 'rice',
    aliases: ['chawal', 'biyyam', 'arisi', 'akki', 'ari', 'బియ్యం', 'அரிசி', 'ಅಕ್ಕಿ', 'അരി'],
    unit: 'kg',
    stock: 25,
    low_threshold: 5,
    price: 60,
  },
  {
    name: 'sugar',
    aliases: ['chakkara', 'panchadara', 'sakkare', 'sakkarai', 'చక్కెర', 'పంచదార', 'சர்க்கரை', 'ಸಕ್ಕರೆ', 'പഞ്ചസാര'],
    unit: 'kg',
    stock: 20,
    low_threshold: 5,
    price: 50,
  },
  {
    name: 'oil',
    aliases: ['nune', 'ennai', 'enne', 'enna', 'నూనె', 'எண்ணெய்', 'ಎಣ್ಣೆ', 'എണ്ണ'],
    unit: 'L',
    stock: 3,
    low_threshold: 5,
    price: 140,
  },
  {
    name: 'tea powder',
    aliases: ['tea', 'chai patti', 'tea podi', 'టీ పొడి', 'தேயிலை தூள்', 'ಟೀ ಪುಡಿ', 'ചായപ്പൊടി'],
    unit: 'packet',
    stock: 12,
    low_threshold: 5,
    price: 120,
  },
];

export const DEMO_CUSTOMERS = [
  { name: 'Ramesh', aliases: ['రమేష్', 'ரமேஷ்', 'ರಮೇಶ್', 'രമേഷ്'], balance: 0 },
  { name: 'Lakshmi', aliases: ['లక్ష్మి', 'லட்சுமி', 'ಲಕ್ಷ್ಮಿ', 'ലക്ഷ്മി'], balance: 0 },
  { name: 'Suresh', aliases: ['సురేష్', 'சுரேஷ்', 'ಸುರೇಶ್', 'സുരേഷ്'], balance: 0 },
];

export function getTodayKey(date = new Date()) {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

function reqToPromise(req) {
  return new Promise((resolve, reject) => {
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
}

function txDone(tx) {
  return new Promise((resolve, reject) => {
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error || new Error('IndexedDB transaction failed'));
    tx.onabort = () => reject(tx.error || new Error('IndexedDB transaction aborted'));
  });
}

let cachedDbPromise = null;

export function openDatabase() {
  if (cachedDbPromise) return cachedDbPromise;
  cachedDbPromise = new Promise((resolve, reject) => {
    const req = indexedDB.open(DB_NAME, DB_VERSION);
    req.onupgradeneeded = (event) => {
      const db = event.target.result;
      if (!db.objectStoreNames.contains('items')) {
        const itemsStore = db.createObjectStore('items', { keyPath: 'id', autoIncrement: true });
        itemsStore.createIndex('name', 'name', { unique: false });
      }
      if (!db.objectStoreNames.contains('sales')) {
        const salesStore = db.createObjectStore('sales', { keyPath: 'id', autoIncrement: true });
        salesStore.createIndex('dateKey', 'dateKey', { unique: false });
      }
      if (!db.objectStoreNames.contains('customers')) {
        const custStore = db.createObjectStore('customers', { keyPath: 'id', autoIncrement: true });
        custStore.createIndex('name', 'name', { unique: false });
      }
      if (!db.objectStoreNames.contains('expenses')) {
        const expStore = db.createObjectStore('expenses', { keyPath: 'id', autoIncrement: true });
        expStore.createIndex('dateKey', 'dateKey', { unique: false });
      }
      if (!db.objectStoreNames.contains('actions')) {
        const actStore = db.createObjectStore('actions', { keyPath: 'id', autoIncrement: true });
        actStore.createIndex('dateKey', 'dateKey', { unique: false });
      }
    };
    req.onsuccess = () => {
      const db = req.result;
      db.onversionchange = () => {
        db.close();
        cachedDbPromise = null;
      };
      db.onclose = () => {
        cachedDbPromise = null;
      };
      resolve(db);
    };
    req.onerror = () => {
      cachedDbPromise = null;
      reject(req.error);
    };
  });
  return cachedDbPromise;
}

export async function getAllShopData() {
  const db = await openDatabase();
  const tx = db.transaction(['items', 'sales', 'customers', 'expenses', 'actions'], 'readonly');
  const [items, sales, customers, expenses, actions] = await Promise.all([
    reqToPromise(tx.objectStore('items').getAll()),
    reqToPromise(tx.objectStore('sales').getAll()),
    reqToPromise(tx.objectStore('customers').getAll()),
    reqToPromise(tx.objectStore('expenses').getAll()),
    reqToPromise(tx.objectStore('actions').getAll()),
  ]);
  await txDone(tx);
  return { items, sales, customers, expenses, actions };
}

export async function seedDemoData() {
  const db = await openDatabase();
  const tx = db.transaction(['items', 'customers'], 'readwrite');
  const itemStore = tx.objectStore('items');
  const custStore = tx.objectStore('customers');

  const existingItems = await reqToPromise(itemStore.getAll());
  const existingCustomers = await reqToPromise(custStore.getAll());

  const existingItemNames = new Set(existingItems.map((i) => i.name.toLowerCase()));
  for (const item of DEMO_ITEMS) {
    if (!existingItemNames.has(item.name.toLowerCase())) {
      itemStore.add({ ...item, aliases: [...item.aliases] });
    }
  }

  const existingCustNames = new Set(existingCustomers.map((c) => c.name.toLowerCase()));
  for (const cust of DEMO_CUSTOMERS) {
    if (!existingCustNames.has(cust.name.toLowerCase())) {
      custStore.add({ ...cust, aliases: [...cust.aliases] });
    }
  }

  await txDone(tx);
}

export async function saveAlias(storeName, recordId, aliasText) {
  if (!aliasText || !recordId) return;
  const cleanAlias = aliasText.trim();
  if (!cleanAlias) return;

  const db = await openDatabase();
  const tx = db.transaction([storeName], 'readwrite');
  const store = tx.objectStore(storeName);
  const allRecords = await reqToPromise(store.getAll());
  const lowerAlias = cleanAlias.toLowerCase();

  // Remove this alias from any other record so corrected mappings take priority
  for (const rec of allRecords) {
    if (rec.id !== recordId && Array.isArray(rec.aliases)) {
      const filtered = rec.aliases.filter((a) => String(a).toLowerCase() !== lowerAlias);
      if (filtered.length !== rec.aliases.length) {
        rec.aliases = filtered;
        store.put(rec);
      }
    }
  }

  const record = allRecords.find((r) => r.id === recordId);
  if (record) {
    const aliases = Array.isArray(record.aliases) ? [...record.aliases] : [];
    const exists =
      record.name.toLowerCase() === lowerAlias ||
      aliases.some((a) => String(a).toLowerCase() === lowerAlias);
    if (!exists) {
      aliases.push(cleanAlias);
      record.aliases = aliases;
      store.put(record);
    }
  }
  await txDone(tx);
}

export async function saveSaleAtomic(draft) {
  const db = await openDatabase();
  const tx = db.transaction(['items', 'sales', 'customers', 'actions'], 'readwrite');
  const itemsStore = tx.objectStore('items');
  const salesStore = tx.objectStore('sales');
  const custStore = tx.objectStore('customers');
  const actionsStore = tx.objectStore('actions');

  const allItems = await reqToPromise(itemsStore.getAll());
  const allCustomers = await reqToPromise(custStore.getAll());

  const now = Date.now();
  const dateKey = getTodayKey(new Date(now));
  const itemSnapshots = [];
  const updatedItems = [];

  for (const draftItem of draft.items) {
    let record = draftItem.matchedItem?.id
      ? allItems.find((it) => it.id === draftItem.matchedItem.id)
      : allItems.find((it) => it.name.toLowerCase() === draftItem.name.toLowerCase());

    if (!record) {
      const newRecord = {
        name: draftItem.name,
        aliases: [],
        unit: draftItem.unit || 'piece',
        stock: 0,
        low_threshold: 5,
        price: draftItem.price || 0,
      };
      const newId = await reqToPromise(itemsStore.add(newRecord));
      record = { ...newRecord, id: newId };
      allItems.push(record);
      itemSnapshots.push({ id: newId, created: true, stockBefore: 0, stockAfter: 0 });
    } else {
      const stockBefore = Number(record.stock) || 0;
      const stockAfter = roundCurrency(Math.max(0, stockBefore - draftItem.qty));
      record.stock = stockAfter;
      if ((!record.price || record.price <= 0) && draftItem.price > 0) {
        record.price = draftItem.price;
      }
      itemsStore.put(record);
      itemSnapshots.push({ id: record.id, created: false, stockBefore, stockAfter });
    }
    updatedItems.push({ ...record });
  }

  let customerSnapshot = null;
  if (draft.customer) {
    let custRecord = draft.customerMatch?.record?.id
      ? allCustomers.find((c) => c.id === draft.customerMatch.record.id)
      : allCustomers.find((c) => c.name.toLowerCase() === draft.customer.toLowerCase());

    if (!custRecord) {
      const newCust = {
        name: draft.customer,
        aliases: [],
        balance: roundCurrency(draft.amount_due || 0),
      };
      const newCustId = await reqToPromise(custStore.add(newCust));
      custRecord = { ...newCust, id: newCustId };
      customerSnapshot = {
        id: newCustId,
        created: true,
        balanceBefore: 0,
        balanceAfter: newCust.balance,
      };
    } else {
      const balanceBefore = roundCurrency(custRecord.balance || 0);
      const balanceAfter = roundCurrency(balanceBefore + (draft.amount_due || 0));
      custRecord.balance = balanceAfter;
      custStore.put(custRecord);
      customerSnapshot = {
        id: custRecord.id,
        created: false,
        balanceBefore,
        balanceAfter,
      };
    }
  }

  const saleRecord = {
    timestamp: now,
    dateKey,
    items: draft.items.map((it) => ({
      name: it.name,
      qty: it.qty,
      unit: it.unit,
      price: it.price,
      lineTotal: it.lineTotal,
    })),
    total: roundCurrency(draft.total),
    amount_paid: roundCurrency(draft.amount_paid),
    amount_due: roundCurrency(draft.amount_due),
    customer: draft.customer || null,
    undone: false,
  };

  const saleId = await reqToPromise(salesStore.add(saleRecord));
  const summaryItems = saleRecord.items.map((i) => `${i.qty} ${i.unit} ${i.name}`).join(', ');
  const summary = saleRecord.customer
    ? `${summaryItems} to ${saleRecord.customer}`
    : summaryItems;

  await reqToPromise(
    actionsStore.add({
      timestamp: now,
      dateKey,
      type: 'sale',
      summary,
      amount: saleRecord.total,
      amount_paid: saleRecord.amount_paid,
      amount_due: saleRecord.amount_due,
      customer: saleRecord.customer,
      undone: false,
      undoData: {
        saleId,
        itemSnapshots,
        customerSnapshot,
      },
    })
  );

  await txDone(tx);
  return { saleId, updatedItems };
}

export async function saveStockInAtomic(draft) {
  const db = await openDatabase();
  const tx = db.transaction(['items', 'actions'], 'readwrite');
  const itemsStore = tx.objectStore('items');
  const actionsStore = tx.objectStore('actions');

  const allItems = await reqToPromise(itemsStore.getAll());
  const now = Date.now();
  const dateKey = getTodayKey(new Date(now));
  const itemSnapshots = [];
  const updatedItems = [];

  for (const draftItem of draft.items) {
    let record = draftItem.matchedItem?.id
      ? allItems.find((it) => it.id === draftItem.matchedItem.id)
      : allItems.find((it) => it.name.toLowerCase() === draftItem.name.toLowerCase());

    if (!record) {
      const newRecord = {
        name: draftItem.name,
        aliases: [],
        unit: draftItem.unit || 'piece',
        stock: roundCurrency(draftItem.qty),
        low_threshold: 5,
        price: draftItem.price || 0,
      };
      const newId = await reqToPromise(itemsStore.add(newRecord));
      record = { ...newRecord, id: newId };
      allItems.push(record);
      itemSnapshots.push({ id: newId, created: true, stockBefore: 0, stockAfter: record.stock });
    } else {
      const stockBefore = Number(record.stock) || 0;
      const stockAfter = roundCurrency(stockBefore + draftItem.qty);
      record.stock = stockAfter;
      itemsStore.put(record);
      itemSnapshots.push({ id: record.id, created: false, stockBefore, stockAfter });
    }
    updatedItems.push({ ...record });
  }

  const summary = `Stock in: ${draft.items.map((i) => `${i.qty} ${i.unit} ${i.name}`).join(', ')}`;
  await reqToPromise(
    actionsStore.add({
      timestamp: now,
      dateKey,
      type: 'stock_in',
      summary,
      amount: roundCurrency(draft.total || 0),
      undone: false,
      undoData: { itemSnapshots },
    })
  );

  await txDone(tx);
  return { updatedItems };
}

export async function saveExpenseAtomic(draft) {
  const db = await openDatabase();
  const tx = db.transaction(['expenses', 'actions'], 'readwrite');
  const expStore = tx.objectStore('expenses');
  const actionsStore = tx.objectStore('actions');

  const now = Date.now();
  const dateKey = getTodayKey(new Date(now));
  const desc = draft.items?.[0]?.name || 'Expense';
  const amount = roundCurrency(draft.total || draft.amount_paid || 0);

  const expenseId = await reqToPromise(
    expStore.add({
      timestamp: now,
      dateKey,
      description: desc,
      amount,
      undone: false,
    })
  );

  await reqToPromise(
    actionsStore.add({
      timestamp: now,
      dateKey,
      type: 'expense',
      summary: `Expense: ${desc}`,
      amount,
      undone: false,
      undoData: { expenseId },
    })
  );

  await txDone(tx);
  return { expenseId };
}

export async function saveCreditPaymentAtomic(draft) {
  const db = await openDatabase();
  const tx = db.transaction(['customers', 'actions'], 'readwrite');
  const custStore = tx.objectStore('customers');
  const actionsStore = tx.objectStore('actions');

  const allCustomers = await reqToPromise(custStore.getAll());
  const now = Date.now();
  const dateKey = getTodayKey(new Date(now));
  const paid = roundCurrency(draft.amount_paid);

  let custRecord = draft.customerMatch?.record?.id
    ? allCustomers.find((c) => c.id === draft.customerMatch.record.id)
    : allCustomers.find((c) => c.name.toLowerCase() === draft.customer.toLowerCase());

  let customerSnapshot;
  if (!custRecord) {
    const newCust = { name: draft.customer, aliases: [], balance: 0 };
    const newId = await reqToPromise(custStore.add(newCust));
    custRecord = { ...newCust, id: newId };
    customerSnapshot = { id: newId, created: true, balanceBefore: 0, balanceAfter: 0 };
  } else {
    const balanceBefore = roundCurrency(custRecord.balance || 0);
    const balanceAfter = roundCurrency(Math.max(0, balanceBefore - paid));
    custRecord.balance = balanceAfter;
    custStore.put(custRecord);
    customerSnapshot = { id: custRecord.id, created: false, balanceBefore, balanceAfter };
  }

  await reqToPromise(
    actionsStore.add({
      timestamp: now,
      dateKey,
      type: 'credit_payment',
      summary: `${custRecord.name} paid udhaar`,
      amount: paid,
      customer: custRecord.name,
      undone: false,
      undoData: { customerSnapshot },
    })
  );

  await txDone(tx);
  return { customer: custRecord };
}

export async function undoLastActionAtomic() {
  const db = await openDatabase();
  const tx = db.transaction(['items', 'sales', 'customers', 'expenses', 'actions'], 'readwrite');
  const itemsStore = tx.objectStore('items');
  const salesStore = tx.objectStore('sales');
  const custStore = tx.objectStore('customers');
  const expStore = tx.objectStore('expenses');
  const actionsStore = tx.objectStore('actions');

  const allActions = await reqToPromise(actionsStore.getAll());
  const activeActions = allActions.filter((a) => !a.undone);
  if (activeActions.length === 0) {
    await txDone(tx);
    return null;
  }

  const lastAction = activeActions[activeActions.length - 1];
  const undoData = lastAction.undoData || {};

  if (Array.isArray(undoData.itemSnapshots)) {
    for (const snap of [...undoData.itemSnapshots].reverse()) {
      if (snap.created) {
        itemsStore.delete(snap.id);
      } else {
        const item = await reqToPromise(itemsStore.get(snap.id));
        if (item) {
          item.stock = snap.stockBefore;
          itemsStore.put(item);
        }
      }
    }
  }

  if (undoData.customerSnapshot) {
    const snap = undoData.customerSnapshot;
    if (snap.created) {
      custStore.delete(snap.id);
    } else {
      const cust = await reqToPromise(custStore.get(snap.id));
      if (cust) {
        cust.balance = snap.balanceBefore;
        custStore.put(cust);
      }
    }
  }

  if (undoData.saleId) {
    salesStore.delete(undoData.saleId);
  }
  if (undoData.expenseId) {
    expStore.delete(undoData.expenseId);
  }

  lastAction.undone = true;
  actionsStore.put(lastAction);

  await txDone(tx);
  return lastAction;
}
