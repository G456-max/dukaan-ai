export const LANGUAGES = [
  { code: 'te-IN', label: 'తెలుగు', short: 'Telugu' },
  { code: 'ta-IN', label: 'தமிழ்', short: 'Tamil' },
  { code: 'kn-IN', label: 'ಕನ್ನಡ', short: 'Kannada' },
  { code: 'ml-IN', label: 'മലയാളം', short: 'Malayalam' },
  { code: 'en-IN', label: 'English', short: 'English' },
];

const STRINGS = {
  'en-IN': {
    ask_item: 'Which item?',
    ask_qty: (item) => `How much quantity of ${item}?`,
    ask_price: (qty, unit, item) => `What is the price for ${qty} ${unit} ${item}?`,
    ask_paid: 'How much did you receive?',
    ask_customer: 'Which customer is this credit for?',
    ask_expense_desc: 'What was the expense for?',
    ask_expense_amount: 'How much was the expense?',
    ask_change: 'What should I change?',
    no_speech: "I didn't hear anything, tap and try again.",
    repeat: 'Please say that again.',
    service_busy: 'Service is busy, use the keypad.',
    speech_unsupported: 'Voice input is not supported on this browser. Use the keypad.',
    mic_denied: 'Microphone permission was denied. Please allow mic access or use the keypad.',
    no_internet: 'No internet connection. Use the keypad.',
    confirm_sale_credit: (itemsText, customer, total, paid, due) =>
      `${itemsText} to ${customer}, ${total} rupees. ${paid} received, ${due} on credit. Save?`,
    confirm_sale_cash: (itemsText, customer, total, paid) =>
      customer
        ? `${itemsText} to ${customer}, ${total} rupees. ${paid} received. Save?`
        : `${itemsText}, ${total} rupees. ${paid} received. Save?`,
    confirm_stock_in: (itemsText) => `Add stock: ${itemsText}. Save?`,
    confirm_expense: (desc, amount) => `Expense: ${desc}, ${amount} rupees. Save?`,
    confirm_credit_payment: (customer, paid) => `${customer} paid ${paid} rupees. Save?`,
    saved_sale: (item, stock, unit) =>
      item ? `Saved. ${item} stock is ${stock} ${unit}.` : 'Saved.',
    saved_generic: 'Saved.',
    undone_ok: (summary) => `Undid last entry: ${summary}. Stock and balance restored.`,
    nothing_to_undo: 'Nothing to undo.',
    earnings_reply: (total, count) => `Today's sales are ${total} rupees from ${count} sales.`,
    low_stock_reply: (list) => `Low stock: ${list}.`,
    low_stock_none: 'All items have enough stock.',
    udhaar_reply: (list, total) => `${list}. Total ${total} rupees.`,
    udhaar_none: 'Nobody owes you money.',
    high_amount_warn: (total) =>
      `Amount is ${total} rupees (over 5,000). Check carefully and tap Confirm High Amount to save.`,
    new_customer_warn: (name) => `New customer ${name}. Add?`,
    new_item_warn: (name) => `New item ${name}. Add?`,
    low_stock_warn: (stock, unit, name) => `Only ${stock} ${unit} ${name} left. Save anyway?`,
  },
  'te-IN': {
    ask_item: 'ఏ వస్తువు?',
    ask_qty: (item) => `${item} ఎంత పరిమాణం?`,
    ask_price: (qty, unit, item) => `${qty} ${unit} ${item} ధర ఎంత?`,
    ask_paid: 'ఎంత డబ్బు వచ్చింది?',
    ask_customer: 'ఏ కస్టమర్ పేరు మీద బాకీ రాయాలి?',
    ask_expense_desc: 'ఖర్చు దేనికి?',
    ask_expense_amount: 'ఖర్చు ఎంత అయింది?',
    ask_change: 'ఏం మార్చాలి?',
    no_speech: 'ఏమీ వినిపించలేదు, మళ్ళీ నొక్కి మాట్లాడండి.',
    repeat: 'దయచేసి మళ్ళీ చెప్పండి.',
    service_busy: 'సర్వీస్ బిజీగా ఉంది, కీప్యాడ్ వాడండి.',
    speech_unsupported: 'ఈ బ్రౌజర్‌లో వాయిస్ సపోర్ట్ లేదు. కీప్యాడ్ వాడండి.',
    mic_denied: 'మైక్ అనుమతి లేదు. మైక్ అనుమతి ఇవ్వండి లేదా కీప్యాడ్ వాడండి.',
    no_internet: 'ఇంటర్నెట్ లేదు. కీప్యాడ్ వాడండి.',
    confirm_sale_credit: (itemsText, customer, total, paid, due) =>
      `${customer} కు ${itemsText}, ${total} రూపాయలు. ${paid} వచ్చింది, ${due} బాకీ. సేవ్ చేయాలా?`,
    confirm_sale_cash: (itemsText, customer, total, paid) =>
      customer
        ? `${customer} కు ${itemsText}, ${total} రూపాయలు. ${paid} వచ్చింది. సేవ్ చేయాలా?`
        : `${itemsText}, ${total} రూపాయలు. ${paid} వచ్చింది. సేవ్ చేయాలా?`,
    confirm_stock_in: (itemsText) => `స్టాక్ జమ: ${itemsText}. సేవ్ చేయాలా?`,
    confirm_expense: (desc, amount) => `ఖర్చు: ${desc}, ${amount} రూపాయలు. సేవ్ చేయాలా?`,
    confirm_credit_payment: (customer, paid) => `${customer} ${paid} రూపాయలు ఇచ్చారు. సేవ్ చేయాలా?`,
    saved_sale: (item, stock, unit) =>
      item ? `సేవ్ అయింది. ${item} స్టాక్ ${stock} ${unit}.` : 'సేవ్ అయింది.',
    saved_generic: 'సేవ్ అయింది.',
    undone_ok: (summary) => `చివరి ఎంట్రీ రద్దు అయింది: ${summary}.`,
    nothing_to_undo: 'రద్దు చేయడానికి ఏమీ లేదు.',
    earnings_reply: (total, count) => `ఈరోజు ${count} అమ్మకాలలో ${total} రూపాయలు వచ్చాయి.`,
    low_stock_reply: (list) => `తక్కువగా ఉన్నవి: ${list}.`,
    low_stock_none: 'అన్ని వస్తువుల స్టాక్ సరిపడా ఉంది.',
    udhaar_reply: (list, total) => `${list}. మొత్తం ${total} రూపాయలు.`,
    udhaar_none: 'ఎవరూ బాకీ లేరు.',
    high_amount_warn: (total) =>
      `మొత్తం ${total} రూపాయలు (5,000 కంటే ఎక్కువ). సరిచూసి మరోసారి Confirm నొక్కండి.`,
    new_customer_warn: (name) => `కొత్త కస్టమర్ ${name}. జత చేయాలా?`,
    new_item_warn: (name) => `కొత్త వస్తువు ${name}. జత చేయాలా?`,
    low_stock_warn: (stock, unit, name) => `${name} కేవలం ${stock} ${unit} మాత్రమే ఉంది. అయినా సేవ్ చేయాలా?`,
  },
  'ta-IN': {
    ask_item: 'என்ன பொருள்?',
    ask_qty: (item) => `${item} எவ்வளவு அளவு?`,
    ask_price: (qty, unit, item) => `${qty} ${unit} ${item} விலை என்ன?`,
    ask_paid: 'எவ்வளவு பணம் கிடைத்தது?',
    ask_customer: 'எந்த வாடிக்கையாளர் பெயரில் கடன் எழுத வேண்டும்?',
    ask_expense_desc: 'செலவு எதற்காக?',
    ask_expense_amount: 'எவ்வளவு செலவு ஆனது?',
    ask_change: 'எதை மாற்ற வேண்டும்?',
    no_speech: 'ஒன்றும் கேட்கவில்லை, மீண்டும் தட்டி பேசுங்கள்.',
    repeat: 'தயவுசெய்து மீண்டும் சொல்லுங்கள்.',
    service_busy: 'சேவை பிஸியாக உள்ளது, கீபேட் பயன்படுத்தவும்.',
    speech_unsupported: 'இந்த உலாவியில் குரல் உள்ளீடு இல்லை. கீபேட் பயன்படுத்தவும்.',
    mic_denied: 'மைக் அனுமதி மறுக்கப்பட்டது. கீபேட் பயன்படுத்தவும்.',
    no_internet: 'இணையம் இல்லை. கீபேட் பயன்படுத்தவும்.',
    confirm_sale_credit: (itemsText, customer, total, paid, due) =>
      `${customer} க்கு ${itemsText}, ${total} ரூபாய். ${paid} பெற்றது, ${due} கடன். சேமிக்கவா?`,
    confirm_sale_cash: (itemsText, customer, total, paid) =>
      customer
        ? `${customer} க்கு ${itemsText}, ${total} ரூபாய். ${paid} பெற்றது. சேமிக்கவா?`
        : `${itemsText}, ${total} ரூபாய். ${paid} பெற்றது. சேமிக்கவா?`,
    confirm_stock_in: (itemsText) => `புதிய சரக்கு: ${itemsText}. சேமிக்கவா?`,
    confirm_expense: (desc, amount) => `செலவு: ${desc}, ${amount} ரூபாய். சேமிக்கவா?`,
    confirm_credit_payment: (customer, paid) => `${customer} ${paid} ரூபாய் கொடுத்தார். சேமிக்கவா?`,
    saved_sale: (item, stock, unit) =>
      item ? `சேமிக்கப்பட்டது. ${item} இருப்பு ${stock} ${unit}.` : 'சேமிக்கப்பட்டது.',
    saved_generic: 'சேமிக்கப்பட்டது.',
    undone_ok: (summary) => `கடைசி பதிவு ரத்து செய்யப்பட்டது: ${summary}.`,
    nothing_to_undo: 'ரத்து செய்ய எதுவும் இல்லை.',
    earnings_reply: (total, count) => `இன்று ${count} விற்பனையில் ${total} ரூபாய்.`,
    low_stock_reply: (list) => `குறைவான இருப்பு: ${list}.`,
    low_stock_none: 'எல்லா பொருட்களும் போதுமான அளவு உள்ளன.',
    udhaar_reply: (list, total) => `${list}. மொத்தம் ${total} ரூபாய்.`,
    udhaar_none: 'யாரும் கடன் தர வேண்டியதில்லை.',
    high_amount_warn: (total) =>
      `தொகை ${total} ரூபாய் (5,000 க்கு மேல்). சரிபார்த்து மீண்டும் Confirm அழுத்தவும்.`,
    new_customer_warn: (name) => `புதிய வாடிக்கையாளர் ${name}. சேர்க்கவா?`,
    new_item_warn: (name) => `புதிய பொருள் ${name}. சேர்க்கவா?`,
    low_stock_warn: (stock, unit, name) => `${name} ${stock} ${unit} மட்டுமே உள்ளது. ஆனாலும் சேமிக்கவா?`,
  },
  'kn-IN': {
    ask_item: 'ಯಾವ ವಸ್ತು?',
    ask_qty: (item) => `${item} ಎಷ್ಟು ಪ್ರಮಾಣ?`,
    ask_price: (qty, unit, item) => `${qty} ${unit} ${item} ಬೆಲೆ ಎಷ್ಟು?`,
    ask_paid: 'ಎಷ್ಟು ಹಣ ಸಿಕ್ಕಿದೆ?',
    ask_customer: 'ಯಾವ ಗ್ರಾಹಕರ ಹೆಸರಿನಲ್ಲಿ ಬಾಕಿ ಬರೆಯಬೇಕು?',
    ask_expense_desc: 'ಖರ್ಚು ಯಾವುದಕ್ಕೆ?',
    ask_expense_amount: 'ಎಷ್ಟು ಖರ್ಚಾಗಿದೆ?',
    ask_change: 'ಏನು ಬದಲಾಯಿಸಬೇಕು?',
    no_speech: 'ಏನೂ ಕೇಳಿಸಲಿಲ್ಲ, ಮತ್ತೆ ಒತ್ತಿ ಮಾತನಾಡಿ.',
    repeat: 'ದಯವಿಟ್ಟು ಮತ್ತೊಮ್ಮೆ ಹೇಳಿ.',
    service_busy: 'ಸೇವೆ ಬ್ಯುಸಿಯಾಗಿದೆ, ಕೀಪ್ಯಾಡ್ ಬಳಸಿ.',
    speech_unsupported: 'ಈ ಬ್ರೌಸರ್‌ನಲ್ಲಿ ಧ್ವನಿ ಸೌಲಭ್ಯವಿಲ್ಲ. ಕೀಪ್ಯಾಡ್ ಬಳಸಿ.',
    mic_denied: 'ಮೈಕ್ ಅನುಮತಿ ನಿರಾಕರಿಸಲಾಗಿದೆ. ಕೀಪ್ಯಾಡ್ ಬಳಸಿ.',
    no_internet: 'ಇಂಟರ್ನೆಟ್ ಇಲ್ಲ. ಕೀಪ್ಯಾಡ್ ಬಳಸಿ.',
    confirm_sale_credit: (itemsText, customer, total, paid, due) =>
      `${customer} ಗೆ ${itemsText}, ${total} ರೂಪಾಯಿ. ${paid} ಬಂದಿದೆ, ${due} ಸಾಲ. ಸೇವ್ ಮಾಡಲಾ?`,
    confirm_sale_cash: (itemsText, customer, total, paid) =>
      customer
        ? `${customer} ಗೆ ${itemsText}, ${total} ರೂಪಾಯಿ. ${paid} ಬಂದಿದೆ. ಸೇವ್ ಮಾಡಲಾ?`
        : `${itemsText}, ${total} ರೂಪಾಯಿ. ${paid} ಬಂದಿದೆ. ಸೇವ್ ಮಾಡಲಾ?`,
    confirm_stock_in: (itemsText) => `ಸ್ಟಾಕ್ ಸೇರ್ಪಡೆ: ${itemsText}. ಸೇವ್ ಮಾಡಲಾ?`,
    confirm_expense: (desc, amount) => `ಖರ್ಚು: ${desc}, ${amount} ರೂಪಾಯಿ. ಸೇವ್ ಮಾಡಲಾ?`,
    confirm_credit_payment: (customer, paid) => `${customer} ${paid} ರೂಪಾಯಿ ಕೊಟ್ಟರು. ಸೇವ್ ಮಾಡಲಾ?`,
    saved_sale: (item, stock, unit) =>
      item ? `ಸೇವ್ ಆಗಿದೆ. ${item} ಸ್ಟಾಕ್ ${stock} ${unit}.` : 'ಸೇವ್ ಆಗಿದೆ.',
    saved_generic: 'ಸೇವ್ ಆಗಿದೆ.',
    undone_ok: (summary) => `ಕೊನೆಯ ನಮೂದು ರದ್ದಾಗಿದೆ: ${summary}.`,
    nothing_to_undo: 'ರದ್ದು ಮಾಡಲು ಏನೂ ಇಲ್ಲ.',
    earnings_reply: (total, count) => `ಇಂದು ${count} ಮಾರಾಟದಿಂದ ${total} ರೂಪಾಯಿ.`,
    low_stock_reply: (list) => `ಕಡಿಮೆ ಸ್ಟಾಕ್: ${list}.`,
    low_stock_none: 'ಎಲ್ಲಾ ವಸ್ತುಗಳ ಸ್ಟಾಕ್ ಸಾಕಷ್ಟಿದೆ.',
    udhaar_reply: (list, total) => `${list}. ಒಟ್ಟು ${total} ರೂಪಾಯಿ.`,
    udhaar_none: 'ಯಾರೂ ಸಾಲ ಕೊಡಬೇಕಾಗಿಲ್ಲ.',
    high_amount_warn: (total) =>
      `ಮೊತ್ತ ${total} ರೂಪಾಯಿ (5,000 ಕ್ಕಿಂತ ಹೆಚ್ಚು). ಪರಿಶೀಲಿಸಿ ಮತ್ತೊಮ್ಮೆ Confirm ಒತ್ತಿ.`,
    new_customer_warn: (name) => `ಹೊಸ ಗ್ರಾಹಕ ${name}. ಸೇರಿಸಲಾ?`,
    new_item_warn: (name) => `ಹೊಸ ವಸ್ತು ${name}. ಸೇರಿಸಲಾ?`,
    low_stock_warn: (stock, unit, name) => `${name} ಕೇವಲ ${stock} ${unit} ಮಾತ್ರ ಇದೆ. ಆದರೂ ಸೇವ್ ಮಾಡಲಾ?`,
  },
  'ml-IN': {
    ask_item: 'ഏത് സാധനം?',
    ask_qty: (item) => `${item} എത്ര അളവ്?`,
    ask_price: (qty, unit, item) => `${qty} ${unit} ${item} വില എത്ര?`,
    ask_paid: 'എത്ര രൂപ കിട്ടി?',
    ask_customer: 'ഏത് കസ്റ്റമറുടെ പേരിലാണ് കടം?',
    ask_expense_desc: 'ചെലവ് എന്തിനായിരുന്നു?',
    ask_expense_amount: 'എത്ര രൂപ ചെലവായി?',
    ask_change: 'എന്താണ് മാറ്റേണ്ടത്?',
    no_speech: 'ഒന്നും കേട്ടില്ല, വീണ്ടും തൊട്ട് സംസാരിക്കൂ.',
    repeat: 'ദയവായി ഒരിക്കൽ കൂടി പറയൂ.',
    service_busy: 'സേവനം തിരക്കിലാണ്, കീപാഡ് ഉപയോഗിക്കൂ.',
    speech_unsupported: 'ഈ ബ്രൗസറിൽ വോയ്‌സ് പിന്തുണയില്ല. കീപാഡ് ഉപയോഗിക്കൂ.',
    mic_denied: 'മൈക്ക് അനുമതി നിഷേധിച്ചു. കീപാഡ് ഉപയോഗിക്കൂ.',
    no_internet: 'ഇന്റർനെറ്റ് ഇല്ല. കീപാഡ് ഉപയോഗിക്കൂ.',
    confirm_sale_credit: (itemsText, customer, total, paid, due) =>
      `${customer} ക്ക് ${itemsText}, ${total} രൂപ. ${paid} കിട്ടി, ${due} കടം. സേവ് ചെയ്യട്ടെ?`,
    confirm_sale_cash: (itemsText, customer, total, paid) =>
      customer
        ? `${customer} ക്ക് ${itemsText}, ${total} രൂപ. ${paid} കിട്ടി. സേവ് ചെയ്യട്ടെ?`
        : `${itemsText}, ${total} രൂപ. ${paid} കിട്ടി. സേവ് ചെയ്യട്ടെ?`,
    confirm_stock_in: (itemsText) => `സ്റ്റോക്ക് ചേർക്കുക: ${itemsText}. സേവ് ചെയ്യട്ടെ?`,
    confirm_expense: (desc, amount) => `ചെലവ്: ${desc}, ${amount} രൂപ. സേവ് ചെയ്യട്ടെ?`,
    confirm_credit_payment: (customer, paid) => `${customer} ${paid} രൂപ തന്നു. സേവ് ചെയ്യട്ടെ?`,
    saved_sale: (item, stock, unit) =>
      item ? `സേവ് ചെയ്തു. ${item} സ്റ്റോക്ക് ${stock} ${unit}.` : 'സേവ് ചെയ്തു.',
    saved_generic: 'സേവ് ചെയ്തു.',
    undone_ok: (summary) => `അവസാന എൻട്രി റദ്ദാക്കി: ${summary}.`,
    nothing_to_undo: 'റദ്ദാക്കാൻ ഒന്നുമില്ല.',
    earnings_reply: (total, count) => `ഇന്ന് ${count} വിൽപ്പനയിൽ നിന്ന് ${total} രൂപ.`,
    low_stock_reply: (list) => `കുറഞ്ഞ സ്റ്റോക്ക്: ${list}.`,
    low_stock_none: 'എല്ലാ സാധനങ്ങൾക്കും ആവശ്യത്തിന് സ്റ്റോക്ക് ഉണ്ട്.',
    udhaar_reply: (list, total) => `${list}. ആകെ ${total} രൂപ.`,
    udhaar_none: 'ആരും പണം തരാനില്ല.',
    high_amount_warn: (total) =>
      `തുക ${total} രൂപ (5,000-ൽ കൂടുതൽ). പരിശോധിച്ച് വീണ്ടും Confirm അമർത്തുക.`,
    new_customer_warn: (name) => `പുതിയ കസ്റ്റമർ ${name}. ചേർക്കട്ടെ?`,
    new_item_warn: (name) => `പുതിയ സാധനം ${name}. ചേർക്കട്ടെ?`,
    low_stock_warn: (stock, unit, name) => `${name} ${stock} ${unit} മാത്രമേ ഉള്ളൂ. എന്നാലും സേവ് ചെയ്യട്ടെ?`,
  },
};

export function t(lang, key, ...args) {
  const pack = STRINGS[lang] || STRINGS['en-IN'];
  const val = pack[key] ?? STRINGS['en-IN'][key];
  if (typeof val === 'function') {
    return val(...args);
  }
  return val || key;
}
