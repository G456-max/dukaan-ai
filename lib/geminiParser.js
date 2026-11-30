import { GoogleGenAI } from '@google/genai';
import { ALLOWED_INTENTS, extractNumberFromText, normalizeUnit, standardizeSpokenText } from '../public/js/matching.js';

const DEFAULT_MODEL = process.env.GEMINI_MODEL || 'gemini-3.5-flash-lite';
const FALLBACK_MODEL = 'gemini-4-hydrogen';

const PARSE_RESPONSE_SCHEMA = {
  type: 'object',
  properties: {
    intent: {
      type: 'string',
      enum: ALLOWED_INTENTS,
      description: 'Detected shopkeeper intent.',
    },
    items: {
      type: 'array',
      items: {
        type: 'object',
        properties: {
          name: { type: 'string', description: 'Item name, matched to shop list if possible.' },
          qty: { type: ['number', 'null'], description: 'Numeric quantity, or null if not stated.' },
          unit: { type: ['string', 'null'], description: 'Unit like kg, g, L, ml, dozen, packet, seru, piece.' },
          price: { type: ['number', 'null'], description: 'Extracted spoken price number, or null if not stated.' },
          price_scope: {
            type: 'string',
            enum: ['per_unit', 'total', 'none'],
            description: '"per_unit" if stated as rate per unit (e.g. 50 per kg); "total" if stated as lump price for the item quantity (e.g. 2 kg sugar 100 rupees); "none" if no price stated.',
          },
        },
        required: ['name', 'qty', 'unit', 'price', 'price_scope'],
        additionalProperties: false,
      },
    },
    customer: {
      type: ['string', 'null'],
      description: 'Customer name, matched to shop customer list if possible, or null.',
    },
    amount_paid: {
      type: ['number', 'null'],
      description: 'Cash amount paid/received in rupees, or null if not stated.',
    },
  },
  required: ['intent', 'items', 'customer', 'amount_paid'],
  additionalProperties: false,
};

const SYSTEM_INSTRUCTION = `You are a strict JSON parser for DukaanVoice, a voice assistant for small shopkeepers in South India (Telugu, Tamil, Kannada, Malayalam, and English mixed).
Your ONLY job is to extract structured fields from the user's speech transcript.

CRITICAL RULES:
1. Return ONLY valid JSON matching the schema. Do not include markdown, explanations, or extra keys.
2. NEVER do arithmetic. Do not multiply, divide, add, or subtract numbers.
   - If the user says "2 kg sugar 100 rupees", extract qty=2, unit="kg", price=100, price_scope="total".
   - If the user says "2 kg sugar at 50 per kg", extract qty=2, unit="kg", price=50, price_scope="per_unit".
   - If no price is spoken, extract price=null, price_scope="none".
   - Do not calculate amount_due or totals. Only extract amount_paid if explicitly spoken (e.g., "60 received", "40 paid", "no money paid" -> 0, "full credit" / "baaki" / "appu" / "kadan" / "saala" / "kadam" with no payment -> 0). If payment is not mentioned, set amount_paid=null.
3. Intents:
   - "sale": selling items to a customer or cash sale.
   - "stock_in": new stock arrived / purchased stock for shop.
   - "expense": shop expense (auto fare, electricity, rent, tea milk, transport). Put expense description in items[0].name, qty=1, unit="piece", price=amount, price_scope="total", and amount_paid=amount.
   - "credit_payment": existing customer paying back credit/udhaar (e.g. "Ramesh paid 40", "Lakshmi gave 500 baaki"). Set customer and amount_paid; items=[].
   - "query_earnings": asking today's earnings/sales ("How much did I earn today?").
   - "query_low_stock": asking what stock is low ("What is running low?").
   - "query_udhaar": asking who owes money ("Who owes me money?").
   - "undo": undoing/cancelling last saved entry ("undo", "cancel last entry", "raddu cheyi").
4. Match item and customer names against the provided shop lists whenever close (including Telugu/Tamil/Kannada/Malayalam names or aliases like panchadara/chakkara/sakkare -> sugar, biyyam/arisi/akki/ari -> rice, nune/ennai/enne -> oil). Keep new names if not on the list.
5. Convert spoken number words in Telugu, Tamil, Kannada, Malayalam, and English into numbers (e.g., ara/arai/half=0.5, rendu/eradu/randu=2, etc.).
6. Normalize units: kilo/kilogram -> "kg", liter/litre -> "L", gram -> "g", packet/pkt -> "packet", dozen -> "dozen", seru/sairu -> "seru", piece/nos -> "piece".
7. If CURRENT_DRAFT is provided, the user is correcting a field or answering a single follow-up question. Merge the new info onto CURRENT_DRAFT while keeping all unchanged fields intact. Note: In CURRENT_DRAFT, any existing item.price is already per_unit; if the user does NOT change that item's price, keep that price unchanged and set price_scope="per_unit".`;

export function sanitizeStrictParseResult(raw) {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) {
    throw new Error('Invalid model JSON object');
  }
  const intent = typeof raw.intent === 'string' ? raw.intent.trim() : '';
  if (!ALLOWED_INTENTS.includes(intent)) {
    throw new Error('Unsupported intent in model JSON');
  }

  const rawItems = Array.isArray(raw.items) ? raw.items : [];
  const items = rawItems
    .filter((it) => it && typeof it === 'object')
    .map((it) => {
      const name = typeof it.name === 'string' ? it.name.trim() : '';
      const qty = it.qty !== '' && it.qty != null ? extractNumberFromText(it.qty) : null;
      const unit = it.unit ? normalizeUnit(String(it.unit)) : null;
      let price = it.price !== '' && it.price != null ? extractNumberFromText(it.price) : null;

      // Server JS code (never AI!) converts lump-sum item price to per-unit price
      if (price != null && it.price_scope === 'total' && qty != null && qty > 0) {
        price = price / qty;
      }

      return { name, qty, unit, price };
    });

  const customer = typeof raw.customer === 'string' && raw.customer.trim() ? raw.customer.trim() : null;
  const amount_paid =
    raw.amount_paid !== '' && raw.amount_paid != null
      ? extractNumberFromText(raw.amount_paid)
      : null;

  return { intent, items, customer, amount_paid };
}

export function buildParsePrompt({ transcript, language, items = [], customers = [], pendingDraft = null, missingField = null }) {
  const itemSummary = items.map((it) => ({
    name: it.name,
    aliases: it.aliases || [],
    unit: it.unit || 'piece',
  }));
  const customerSummary = customers.map((c) => ({
    name: c.name,
    aliases: c.aliases || [],
  }));

  const parts = [
    `SPEAKER_LANGUAGE: ${language || 'te-IN'}`,
    `SHOP_ITEMS: ${JSON.stringify(itemSummary)}`,
    `SHOP_CUSTOMERS: ${JSON.stringify(customerSummary)}`,
  ];

  if (pendingDraft) {
    parts.push(`CURRENT_DRAFT: ${JSON.stringify(pendingDraft)}`);
    if (missingField) {
      parts.push(`TARGET_FIELD: ${missingField}`);
    }
  }

  const standardized = standardizeSpokenText(transcript);
  parts.push(`TRANSCRIPT: ${JSON.stringify(transcript)}`);
  if (standardized.normalizedText && standardized.normalizedText !== transcript) {
    parts.push(`PRE_NORMALIZED_HINT: ${JSON.stringify(standardized.normalizedText)}`);
  }
  return parts.join('\n');
}

export async function parseTranscriptWithGemini(payload, deps = {}) {
  const transcript = typeof payload?.transcript === 'string' ? payload.transcript.trim() : '';
  if (!transcript) {
    const err = new Error('Transcript is required');
    err.code = 'BAD_REQUEST';
    throw err;
  }

  const apiKey = deps.apiKey ?? process.env.GEMINI_API_KEY;
  if (!apiKey) {
    const err = new Error('GEMINI_API_KEY is not configured');
    err.code = 'MISSING_API_KEY';
    throw err;
  }

  const client = deps.client ?? new GoogleGenAI({ apiKey });
  const prompt = buildParsePrompt({
    transcript,
    language: payload.language,
    items: Array.isArray(payload.items) ? payload.items : [],
    customers: Array.isArray(payload.customers) ? payload.customers : [],
    pendingDraft: payload.pendingDraft || null,
    missingField: payload.missingField || null,
  });

  const primaryModel = deps.model || DEFAULT_MODEL;
  const modelsToTry = deps.model
    ? [primaryModel]
    : [primaryModel, primaryModel === FALLBACK_MODEL ? 'gemini-3.5-flash-lite' : FALLBACK_MODEL];

  let interaction = null;
  let lastErr = null;
  for (let i = 0; i < modelsToTry.length; i++) {
    const model = modelsToTry[i];
    const thinkingLevel = model.includes('flash-lite') ? 'minimal' : 'low';
    try {
      interaction = await client.interactions.create({
        model,
        system_instruction: SYSTEM_INSTRUCTION,
        input: prompt,
        store: false,
        generation_config: {
          thinking_level: thinkingLevel,
          max_output_tokens: 1024,
        },
        response_format: {
          type: 'text',
          mime_type: 'application/json',
          schema: PARSE_RESPONSE_SCHEMA,
        },
      });
      break;
    } catch (err) {
      lastErr = err;
      const isTransient = err?.status === 503 || err?.status === 429;
      if (!isTransient || i === modelsToTry.length - 1) {
        throw err;
      }
    }
  }
  if (!interaction && lastErr) throw lastErr;

  const outputText = interaction?.output_text;
  if (!outputText || typeof outputText !== 'string') {
    throw new Error('Empty response from Gemini');
  }

  const parsedJson = JSON.parse(outputText);
  return sanitizeStrictParseResult(parsedJson);
}
