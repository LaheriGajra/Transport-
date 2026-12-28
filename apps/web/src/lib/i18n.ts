export type AppLang = 'en' | 'hi' | 'gu'

export const LANG_OPTIONS: Array<{ id: AppLang; label: string; native: string }> = [
  { id: 'en', label: 'EN', native: 'English' },
  { id: 'hi', label: 'हिं', native: 'हिंदी' },
  { id: 'gu', label: 'ગુજ', native: 'ગુજરાતી' }
]

const LANG_KEY = 'transportos-lang'

export function loadLang(): AppLang {
  const v = localStorage.getItem(LANG_KEY)
  return v === 'hi' || v === 'gu' ? v : 'en'
}

export function saveLang(lang: AppLang) {
  localStorage.setItem(LANG_KEY, lang)
}

export const GROUP_LABELS: Record<string, Record<AppLang, string>> = {
  WORKSPACE: { en: 'WORKSPACE', hi: 'कार्यक्षेत्र', gu: 'કાર્યક્ષેત્ર' },
  DOCUMENTS: { en: 'DOCUMENTS', hi: 'दस्तावेज़', gu: 'દસ્તાવેજો' },
  OPERATIONS: { en: 'OPERATIONS', hi: 'संचालन', gu: 'કામગીરી' },
  NETWORK: { en: 'NETWORK', hi: 'नेटवर्क', gu: 'નેટવર્ક' },
  FINANCE: { en: 'FINANCE', hi: 'वित्त एवं खाते', gu: 'નાણાં અને ખાતા' },
  ADMINISTRATION: { en: 'ADMINISTRATION', hi: 'प्रशासन', gu: 'વહીવટ' }
}

export const NAV_LABELS: Record<string, Record<AppLang, string>> = {
  '/': { en: 'Dashboard', hi: 'डैशबोर्ड', gu: 'ડેશબોર્ડ' },
  '/live-3d': { en: 'Live 3D Command', hi: 'लाइव 3D कंट्रोल', gu: 'લાઇવ 3D કંટ્રોલ' },
  '/quotations': { en: 'Quotations', hi: 'कोटेशन / भाव', gu: 'કોટેશન / ભાવ' },
  '/loading': { en: 'Loading Slips', hi: 'लोडिंग स्लिप', gu: 'લોડિંગ સ્લિપ' },
  '/bilty': { en: 'Lorry Receipt / Bilty', hi: 'बिल्टी / LR', gu: 'બિલ્ટી / LR' },
  '/hiring': { en: 'Truck Hiring Notes', hi: 'ट्रक हायरिंग नोट', gu: 'ટ્રક હાયરિંગ નોટ' },
  '/memo': { en: 'Memo / Transit Pass', hi: 'मेमो / चालान', gu: 'મેમો / ચલણ' },
  '/pod': { en: 'Delivery & POD', hi: 'डिलीवरी / POD', gu: 'ડિલિવરી / POD' },
  '/bookings': { en: 'Bookings', hi: 'बुकिंग', gu: 'બુકિંગ' },
  '/trips': { en: 'Trips', hi: 'ट्रिप बोर्ड', gu: 'ટ્રિપ બોર્ડ' },
  '/tracking': { en: 'Live 3D & SIM Track', hi: '3D व SIM ट्रैकिंग', gu: '3D અને SIM ટ્રેકિંગ' },
  '/attendance': { en: 'Driver Attendance', hi: 'ड्राइवर हाजिरी', gu: 'ડ્રાઇવર હાજરી' },
  '/parties': { en: 'Parties & Transporters', hi: 'पार्टी एवं ट्रांसपोर्टर', gu: 'પાર્ટી અને ટ્રાન્સપોર્ટર' },
  '/fleet': { en: 'Fleet & Drivers', hi: 'गाड़ी एवं ड्राइवर', gu: 'ગાડી અને ડ્રાઇવર' },
  '/visiting-card': { en: 'Visiting Card', hi: 'विज़िटिंग कार्ड', gu: 'વિઝિટિંગ કાર્ડ' },
  '/billing': { en: 'Invoices & Billing', hi: 'बिल / इनवॉइस', gu: 'બિલ / ઇન્વોઇસ' },
  '/payment-receipts': { en: 'Payment Receipts', hi: 'पेमेंट रसीद', gu: 'પેમેન્ટ રસીદ' },
  '/paid-advice': { en: 'Paid Advice', hi: 'पेड एडवाइस', gu: 'પેઇડ એડવાઇસ' },
  '/credit-notes': { en: 'Credit / Debit Notes', hi: 'क्रेडिट / डेबिट नोट', gu: 'ક્રેડિટ / ડેબિટ નોટ' },
  '/expenses': { en: 'Expenses & Vouchers', hi: 'खर्च व डीजल वाउचर', gu: 'ખર્ચ અને ડીઝલ વાઉચર' },
  '/ledgers': { en: 'Ledgers', hi: 'खाता बही (लेजर)', gu: 'ખાતાવહી (લેજર)' },
  '/reports': { en: 'Reports', hi: 'रिपोर्ट एवं लाभ-हानि', gu: 'રિપોર્ટ અને નફો-નુકસાન' },
  '/branches': { en: 'Branches', hi: 'ब्रांच ऑफिस', gu: 'બ્રાન્ચ ઓફિસ' },
  '/users': { en: 'Users & Roles', hi: 'स्टाफ एवं अधिकार', gu: 'સ્ટાફ અને અધિકાર' },
  '/letterhead': { en: 'Letterhead', hi: 'लेटरहेड', gu: 'લેટરહેડ' },
  '/settings': { en: 'Settings', hi: 'सेटिंग्स', gu: 'સેટિંગ્સ' }
}

export const UI_TEXT: Record<string, Record<AppLang, string>> = {
  greeting: { en: 'Good morning', hi: 'सुप्रभात', gu: 'સુપ્રભાત' },
  howItWorks: { en: 'How it works', hi: 'गाइड देखें', gu: 'માર્ગદર્શિકા' },
  searchPlaceholder: {
    en: 'Jump to page, document, or module…',
    hi: 'बिल्टी, बिल, पार्टी या पेज खोजें…',
    gu: 'બિલ્ટી, બિલ, પાર્ટી અથવા પેજ શોધો…'
  },
  ewbWatch: {
    en: 'E-Way Bill Expiry & Anomaly Watch',
    hi: 'ई-वे बिल समय-सीमा एवं अलर्ट',
    gu: 'ઈ-વે બિલ સમયમર્યાદા અને એલર્ટ'
  }
}
