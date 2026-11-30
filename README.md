# DukaanVoice

A mobile-first, voice-first business assistant for small shopkeepers in South India (kirana, tea stalls, provision stores). Supports **Telugu (`te-IN`)**, **Tamil (`ta-IN`)**, **Kannada (`kn-IN`)**, **Malayalam (`ml-IN`)**, and **English (`en-IN`)**, storing all shop data locally on the phone in IndexedDB.

---

## Complete Execution Flow (How the Project Works)

1. **Voice Capture (`public/js/speech.js`)**
   - The shopkeeper taps a language chip (`తెలుగు`, `தமிழ்`, `ಕನ್ನಡ`, `മലയാളം`, or `English`) and taps the `120px` blue mic button.
   - Plays a soft Web Audio beep, displays `Listening` with a pulsing ring, and streams live transcripts into the **You said** box using the browser `SpeechRecognition` API.
   - Automatically stops after `1.5s` of silence after speech (or stops with `"I didn't hear anything, tap and try again."` after `5s` of no speech).
   - If the browser lacks `SpeechRecognition`, microphone permission is denied, or the phone is offline, it shows a clear message and opens the **Tap Keypad**.

2. **Server-Side Natural Language Parsing (`server.js`, `netlify/functions/parse.mjs`, `lib/geminiParser.js`)**
   - The frontend sends `{ transcript, language, items, customers, pendingDraft, missingField }` to `POST /api/parse`.
   - The server reads `GEMINI_API_KEY` exclusively from the environment (`.env` locally via `process.loadEnvFile()`, or Netlify environment variables in production). The API key never reaches frontend code.
   - `lib/geminiParser.js` pre-normalizes number words, units, and credit words in code (`PRE_NORMALIZED_HINT`) and calls the Gemini Interactions API (`@google/genai`) with a strict JSON schema returning only:
     ```json
     {
       "intent": "sale | stock_in | expense | credit_payment | query_earnings | query_low_stock | query_udhaar | undo",
       "items": [{ "name": "sugar", "qty": 2, "unit": "kg", "price": 50 }],
       "customer": "Ramesh",
       "amount_paid": 60
     }
     ```
   - The AI never performs arithmetic; all totals, credit due, stock adjustments, and customer balances are computed in JavaScript code.

3. **Validation, Fuzzy Matching & Number Normalization (`public/js/matching.js`)**
   - Converts spoken number words across English, Telugu, Tamil, Kannada, and Malayalam (`ara`, `half`, `rendu`, `iravai aidu`, `nooru`), units (`kg`, `seru`, `dozen`, `packet`, `L`, `g`), and credit words (`baaki`, `appu`, `kadan`, `saala`, `kadam`).
   - Fuzzy-matches spoken item and customer names against saved records and aliases (stripping regional suffixes like `-ki`, `-ku`, `-ge`).
   - Validates every required field in code: if anything is missing (`item`, `qty`, `price`, or `amount_paid` for a named customer), it does not save and asks **one** targeted question.

4. **Confirm Card & Safety Gates (`public/js/app.js`, `public/js/i18n.js`)**
   - Shows the **Confirm Card** in `>= 20px` high-contrast text (`Item`, `Quantity`, `Total`, `Paid`, `Credit Due`, `Customer`) with green **Save** and red **Change** buttons.
   - Reads the confirmation aloud via `speechSynthesis` if a voice for the chosen language exists on the device; otherwise displays text only.
   - Supports voice `yes` (`yes`, `avunu`, `aama`, `haudu`, `athe`) to save and `no`/`change` (`kaadu`, `illai`, `illa`, `alla`) to ask `"What should I change?"` and patch the draft.
   - Enforces safety gates before saving:
     - **Unknown item/customer:** asks `"New customer <name>. Add?"` (or lets you map to an existing entry and saves the spoken text as a new alias).
     - **Insufficient stock:** asks `"Only X left. Save anyway?"`.
     - **Totals over ₹5,000:** reads back twice and requires an explicit **second tap** (`Confirm (> ₹5,000)` → `Tap Again to Save`).
     - **Duplicate-save guard:** disables **Save** immediately on tap.

5. **Atomic IndexedDB Storage, Queries & Undo (`public/js/db.js`)**
   - Uses browser IndexedDB (`dukaanvoice_db`) with stores `items`, `sales`, `customers`, `expenses`, and `actions`.
   - Starts completely empty on a fresh browser; tap **Load demo data** to seed `rice`, `sugar`, `oil`, `tea powder` and `Ramesh`, `Lakshmi`, `Suresh`.
   - Every save executes inside a single IndexedDB `readwrite` transaction (recording the sale, reducing stock, and updating the customer's credit balance atomically; credit payments never drop balance below `0`).
   - **Questions** (`query_earnings`, `query_low_stock`, `query_udhaar`) compute answers directly from IndexedDB records.
   - **Undo** (voice or button) atomically reverses the last saved entry (restoring stock, customer balance, and deleting the sales/expense record).

6. **Tap Keypad Fallback (`public/js/keypad.js`)**
   - Opens automatically after two consecutive failed voice attempts, microphone/speech errors, offline status, or `/api/parse` failure, and feeds into the same Confirm Card.

---

## Project Structure

- `server.js` — Local Express server serving `public/` and `POST /api/parse`
- `lib/geminiParser.js` — Gemini API structured-output parser (`@google/genai`)
- `netlify/functions/parse.mjs` & `netlify.toml` — Netlify serverless `/api/parse` handler & config
- `public/index.html`, `public/styles.css`, `public/manifest.webmanifest`, `public/icon.svg` — Mobile-first PWA UI (`Sales`, `Stock`, `Udhaar` tabs)
- `public/js/` — `app.js`, `speech.js`, `db.js`, `matching.js`, `keypad.js`, `i18n.js`
- `tests/` — `matching.test.js`, `server.test.js`

---

## Running Locally

### 1. Prerequisites
- Node.js `>= 22` (tested on `v24.17.0`)
- A Google Gemini API key

### 2. Install Dependencies
```bash
npm install
```

### 3. Configure `GEMINI_API_KEY` (Local Only)
Create a `.env` file in the project root (`.env` is in `.gitignore` and must never be committed):

```env
GEMINI_API_KEY=YOUR_GEMINI_API_KEY
```

*(Never place `GEMINI_API_KEY` in `public/`, `README.md`, or `netlify.toml`.)*

### 4. Start the App
```bash
npm start
```
The server starts on `http://localhost:3000`.
*(If your corporate/local Windows proxy injects a system root certificate, run `node --use-system-ca server.js`.)*

### 5. Run Automated Tests
```bash
npm test
```

---

## Deploying to Netlify

[![Deploy to Netlify](https://www.netlify.com/img/deploy/button.svg)](https://app.netlify.com/start/deploy?repository=https://github.com/G456-max/dukaan-ai#GEMINI_API_KEY=)

Or deploy from the Netlify dashboard:
1. **Add new site → Import an existing project** → choose `G456-max/dukaan-ai` (`main` branch).
2. Netlify reads `netlify.toml` automatically (`publish = "public"`, `functions = "netlify/functions"`).
3. Go to **Site configuration → Environment variables**, add **`GEMINI_API_KEY`** with **Functions** scope (mark as secret).
4. Trigger a deploy so the live HTTPS site and `/api/parse` function run with your key.

---

## Testing on an Android Phone (Chrome)

1. Open your deployed `https://...netlify.app` URL (or forward `http://localhost:3000` over USB via `chrome://inspect/#devices`).
2. Tap **Load demo data** on the **Sales** screen.
3. Choose a language chip, tap the blue mic button, allow microphone permission, and speak:
   - Credit sale: `"2 kg sugar to Ramesh, 100 rupees, 60 received"` → confirm → check **Stock** (`sugar: 18 kg`, red `LOW STOCK` on `oil: 3 L`) and **Udhaar** (`Ramesh: ₹40`).
   - Questions: `"How much did I earn today?"`, `"What is running low?"`, `"Who owes me money?"`.
   - Undo: tap **Undo** or say `"Undo"` → verify `sugar` returns to `20 kg` and `Ramesh` returns to `₹0`.
   - Offline fallback: turn on **Airplane mode** and tap the mic → verify nothing saves and the **Tap Keypad** opens.
