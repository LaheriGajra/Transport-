export type AppLang = 'en' | 'hi' | 'gu' | 'mr'

export const LANG_OPTIONS: Array<{ id: AppLang; label: string; native: string }> = [
  { id: 'en', label: 'EN', native: 'English' },
  { id: 'hi', label: 'हिं', native: 'हिंदी' },
  { id: 'gu', label: 'ગુજ', native: 'ગુજરાતી' },
  { id: 'mr', label: 'मरा', native: 'मराठी' }
]

const LANG_KEY = 'transportos-lang'

export function loadLang(): AppLang {
  const v = localStorage.getItem(LANG_KEY)
  return v === 'hi' || v === 'gu' || v === 'mr' ? v : 'en'
}

export function saveLang(lang: AppLang) {
  localStorage.setItem(LANG_KEY, lang)
}

export const GROUP_LABELS: Record<string, Record<AppLang, string>> = {
  WORKSPACE: { en: 'WORKSPACE', hi: 'कार्यक्षेत्र', gu: 'કાર્યક્ષેત્ર', mr: 'कार्यक्षेत्र' },
  DOCUMENTS: { en: 'DOCUMENTS', hi: 'दस्तावेज़', gu: 'દસ્તાવેજો', mr: 'कागदपत्रे' },
  OPERATIONS: { en: 'OPERATIONS', hi: 'संचालन', gu: 'કામગીરી', mr: 'संचालन' },
  NETWORK: { en: 'NETWORK', hi: 'नेटवर्क', gu: 'નેટવર્ક', mr: 'नेटवर्क' },
  FINANCE: { en: 'FINANCE', hi: 'वित्त एवं खाते', gu: 'નાણાં અને ખાતા', mr: 'वित्त व खाती' },
  ADMINISTRATION: { en: 'ADMINISTRATION', hi: 'प्रशासन', gu: 'વહીવટ', mr: 'प्रशासन' }
}

export const NAV_LABELS: Record<string, Record<AppLang, string>> = {
  '/': { en: 'Dashboard', hi: 'डैशबोर्ड', gu: 'ડેશબોર્ડ', mr: 'डॅशबोर्ड' },
  '/live-3d': { en: 'Live 3D Command', hi: 'लाइव 3D कंट्रोल', gu: 'લાઇવ 3D કંટ્રોલ', mr: 'लाइव्ह 3D नियंत्रण' },
  '/quotations': { en: 'Quotations', hi: 'कोटेशन / भाव', gu: 'કોટેશન / ભાવ', mr: 'कोटेशन / दरपत्रक' },
  '/loading': { en: 'Loading Slips', hi: 'लोडिंग स्लिप', gu: 'લોડિંગ સ્લિપ', mr: 'लोडिंग स्लिप' },
  '/bilty': { en: 'Lorry Receipt / Bilty', hi: 'बिल्टी / LR', gu: 'બિલ્ટી / LR', mr: 'बिल्टी / लॉरी पावती' },
  '/hiring': { en: 'Truck Hiring Notes', hi: 'ट्रक हायरिंग नोट', gu: 'ટ્રક હાયરિંગ નોટ', mr: 'ट्रक हायरिंग नोट' },
  '/memo': { en: 'Memo / Transit Pass', hi: 'मेमो / चालान', gu: 'મેમો / ચલણ', mr: 'मेमो / चलन' },
  '/pod': { en: 'Delivery & POD', hi: 'डिलीवरी / POD', gu: 'ડિલિવરી / POD', mr: 'डिलिव्हरी / POD' },
  '/bookings': { en: 'Bookings', hi: 'बुकिंग', gu: 'બુકિંગ', mr: 'बुकिंग' },
  '/trips': { en: 'Trips', hi: 'ट्रिप बोर्ड', gu: 'ટ્રિપ બોર્ડ', mr: 'ट्रिप बोर्ड' },
  '/tracking': { en: 'Live 3D & SIM Track', hi: '3D व SIM ट्रैकिंग', gu: '3D અને SIM ટ્રેકિંગ', mr: '3D व SIM ट्रॅकिंग' },
  '/attendance': { en: 'Driver Attendance', hi: 'ड्राइवर हाजिरी', gu: 'ડ્રાઇવર હાજરી', mr: 'चालक हजेरी' },
  '/parties': { en: 'Parties & Transporters', hi: 'पार्टी एवं ट्रांसपोर्टर', gu: 'પાર્ટી અને ટ્રાન્સપોર્ટર', mr: 'पार्टी व ट्रान्सपोर्टर' },
  '/fleet': { en: 'Fleet & Drivers', hi: 'गाड़ी एवं ड्राइवर', gu: 'ગાડી અને ડ્રાઇવર', mr: 'वाहने व चालक' },
  '/visiting-card': { en: 'Visiting Card', hi: 'विज़िटिंग कार्ड', gu: 'વિઝિટિંગ કાર્ડ', mr: 'व्हिजिटिंग कार्ड' },
  '/billing': { en: 'Invoices & Billing', hi: 'बिल / इनवॉइस', gu: 'બિલ / ઇન્વોઇસ', mr: 'बिल / इनव्हॉइस' },
  '/payment-receipts': { en: 'Payment Receipts', hi: 'पेमेंट रसीद', gu: 'પેમેન્ટ રસીદ', mr: 'पेमेंट पावती' },
  '/paid-advice': { en: 'Paid Advice', hi: 'पेड एडवाइस', gu: 'પેઇડ એડવાઇસ', mr: 'पेड अ‍ॅडव्हाइस' },
  '/credit-notes': { en: 'Credit / Debit Notes', hi: 'क्रेडिट / डेबिट नोट', gu: 'ક્રેડિટ / ડેબિટ નોટ', mr: 'क्रेडिट / डेबिट नोट' },
  '/expenses': { en: 'Expenses & Vouchers', hi: 'खर्च व डीजल वाउचर', gu: 'ખર્ચ અને ડીઝલ વાઉચર', mr: 'खर्च व डिझेल व्हाउचर' },
  '/ledgers': { en: 'Ledgers', hi: 'खाता बही (लेजर)', gu: 'ખાતાવહી (લેજર)', mr: 'खातेवही (लेजर)' },
  '/reports': { en: 'Reports', hi: 'रिपोर्ट एवं लाभ-हानि', gu: 'રિપોર્ટ અને નફો-નુકસાન', mr: 'अहवाल व नफा-तोटा' },
  '/branches': { en: 'Branches', hi: 'ब्रांच ऑफिस', gu: 'બ્રાન્ચ ઓફિસ', mr: 'शाखा कार्यालये' },
  '/users': { en: 'Users & Roles', hi: 'स्टाफ एवं अधिकार', gu: 'સ્ટાફ અને અધિકાર', mr: 'कर्मचारी व अधिकार' },
  '/letterhead': { en: 'Letterhead', hi: 'लेटरहेड', gu: 'લેટરહેડ', mr: 'लेटरहेड' },
  '/settings': { en: 'Settings', hi: 'सेटिंग्स', gu: 'સેટિંગ્સ', mr: 'सेटिंग्ज' }
}

export const UI_TEXT: Record<string, Record<AppLang, string>> = {
  greeting: { en: 'Good morning', hi: 'सुप्रभात', gu: 'સુપ્રભાત', mr: 'सुप्रभात' },
  howItWorks: { en: 'How it works', hi: 'गाइड देखें', gu: 'માર્ગદર્શિકા', mr: 'मार्गदर्शिका' },
  searchPlaceholder: {
    en: 'Jump to page, document, or module…',
    hi: 'बिल्टी, बिल, पार्टी या पेज खोजें…',
    gu: 'બિલ્ટી, બિલ, પાર્ટી અથવા પેજ શોધો…',
    mr: 'बिल्टी, बिल, पार्टी किंवा पान शोधा…'
  },
  ewbWatch: {
    en: 'E-Way Bill Expiry & Anomaly Watch',
    hi: 'ई-वे बिल समय-सीमा एवं अलर्ट',
    gu: 'ઈ-વે બિલ સમયમર્યાદા અને એલર્ટ',
    mr: 'ई-वे बिल मुदत व सूचना'
  }
}
