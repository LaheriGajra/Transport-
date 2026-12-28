import type { AppLang } from './i18n'

/**
 * Full-Application Live Translation Engine (English <-> हिंदी <-> ગુજરાતી)
 * - Tracks last-written values in WeakMaps so React re-renders never suffer
 *   from stale-cache overwrites AND switching back to EN restores 100% cleanly.
 * - Translates text nodes, <option> labels, input/textarea placeholders,
 *   button/link title tooltips, and aria-label attributes.
 * - Uses MutationObserver so modals, tabs, inline Dashboard sheets & tables
 *   translate automatically as soon as they mount.
 * - Protects vehicle plates, IDs, LR numbers, emails, GSTINs, currency figures
 *   and the language toggle itself.
 */

type Pair = [string, string] // [hi, gu]

const EXACT_PHRASES: Record<string, Pair> = {
  // Greetings, Topbar & Dashboard
  'Good morning': ['सुप्रभात', 'સુપ્રભાત'],
  'Operations overview': ['संचालन अवलोकन', 'કામગીરી ઝાંખી'],
  'Live 3D Operations': ['लाइव 3D संचालन', 'લાઇવ 3D કામગીરી'],
  'How it works': ['गाइड देखें', 'માર્ગદર્શિકા'],
  'Open Full 3D Tower': ['पूरा 3D टावर खोलें', 'સંપૂર્ણ 3D ટાવર ખોલો'],
  'Open full guide & glossary': ['पूरी गाइड एवं शब्दावली खोलें', 'સંપૂર્ણ ગાઇડ અને શબ્દકોશ ખોલો'],
  'Open Bilty Studio': ['बिल्टी स्टूडियो खोलें', 'બિલ્ટી સ્ટુડિયો ખોલો'],
  'Bilty-to-Billing Lifecycle': ['बिल्टी-से-बिलिंग प्रक्रिया', 'બિલ્ટી-થી-બિલિંગ પ્રક્રિયા'],
  'Follow steps 1 → 8 to run every consignment end-to-end': [
    'हर माल की बुकिंग से भुगतान तक चरण 1 → 8 का पालन करें',
    'દરેક માલના બુકિંગથી ચુકવણી સુધી પગલાં 1 → 8 અનુસરો'
  ],
  'Quotation': ['कोटेशन', 'કોટેશન'],
  'Hiring & Memo': ['हायरिंग एवं मेमो', 'હાયરિંગ અને મેમો'],
  'Live 3D Track': ['लाइव 3D ट्रैक', 'લાઇવ 3D ટ્રેક'],
  'Delivery POD': ['डिलीवरी POD', 'ડિલિવરી POD'],
  'GST Invoice': ['GST इनवॉइस', 'GST ઇન્વોઇસ'],
  'Receipt & P&L': ['रसीद एवं P&L', 'રસીદ અને P&L'],
  'Create Lorry Receipt': ['नई बिल्टी / LR बनाएं', 'નવી બિલ્ટી / LR બનાવો'],
  'Start a consignment document': ['नया माल रसीद दस्तावेज़ शुरू करें', 'નવો માલ રસીદ દસ્તાવેજ શરૂ કરો'],
  'Track a shipment': ['शिपमेंट ट्रैक करें', 'શિપમેન્ટ ટ્રેક કરો'],
  'View live route and SIM status': ['लाइव रूट व SIM स्थिति देखें', 'લાઇવ રૂટ અને SIM સ્થિતિ જુઓ'],
  'Prepare invoice': ['बिल / इनवॉइस बनाएं', 'બિલ / ઇન્વોઇસ બનાવો'],
  'Bill completed consignments': ['डिलीवर हुए माल का बिल बनाएं', 'ડિલિવર થયેલા માલનું બિલ બનાવો'],
  'Recent trips': ['हाल की ट्रिप', 'તાજેતરની ટ્રિપ'],
  'Live operational board': ['लाइव संचालन बोर्ड', 'લાઇવ કામગીરી બોર્ડ'],
  'Loading trips…': ['ट्रिप लोड हो रही हैं…', 'ટ્રિપ લોડ થઈ રહી છે…'],
  'Loading…': ['लोड हो रहा है…', 'લોડ થઈ રહ્યું છે…'],
  'All clear — nothing pending.': ['सब कुछ पूरा — कोई काम बाकी नहीं।', 'બધું પૂર્ણ — કોઈ કામ બાકી નથી.'],
  'No trips yet. Create a booking or bilty to get started.': [
    'अभी कोई ट्रिप नहीं। शुरू करने के लिए बुकिंग या बिल्टी बनाएं।',
    'હજી કોઈ ટ્રિપ નથી. શરૂ કરવા બુકિંગ અથવા બિલ્ટી બનાવો.'
  ],
  'Needs attention': ['तत्काल ध्यान दें', 'તાત્કાલિક ધ્યાન આપો'],
  'Items waiting on your desk': ['लंबित महत्वपूर्ण कार्य', 'બાકી રહેલા મહત્વના કાર્યો'],
  'Unbilled Lorry Receipts': ['बिना बिल वाली लॉरी रसीद (LR)', 'બિલ વગરની લોરી રસીદ (LR)'],
  'Payment due': ['बकाया भुगतान', 'બાકી ચુકવણી'],
  'POD verification': ['POD सत्यापन बाकी', 'POD ચકાસણી બાકી'],
  'Transporter balance': ['ट्रांसपोर्टर का बाकी भुगतान', 'ટ્રાન્સપોર્ટરનું બાકી ચુકવણું'],
  'For customer': ['ग्राहक के लिए', 'ગ્રાહક માટે'],
  'Documents and billing you share with consignors': [
    'पार्टी व माल भेजने वालों को दिए जाने वाले दस्तावेज़',
    'પાર્ટી અને માલ મોકલનારને આપવાના દસ્તાવેજો'
  ],
  'For supplier & office': ['सप्लायर एवं ऑफिस के लिए', 'સપ્લાયર અને ઓફિસ માટે'],
  'Hiring, fleet, accounts and administration': [
    'हायरिंग, गाड़ियां, खाते एवं ऑफिस प्रशासन',
    'હાયરિંગ, ગાડીઓ, ખાતા અને ઓફિસ વહીવટ'
  ],
  // Dashboard Tile Subtitles
  'Create & share rates': ['भाव बनाएं व भेजें', 'ભાવ બનાવો અને મોકલો'],
  'Unlimited': ['असीमित बिल्टी', 'અમર્યાદિત બિલ્ટી'],
  'From unbilled LRs': ['बिना बिल वाली LR से', 'બિલ વગરની LR માંથી'],
  'Gate entry': ['गेट एंट्री स्लिप', 'ગેટ એન્ટ્રી સ્લિપ'],
  'POD / proof of delivery': ['POD / डिलीवरी प्रमाण', 'POD / ડિલિવરી પુરાવો'],
  'Share with customer': ['ग्राहक को भेजें', 'ગ્રાહકને મોકલો'],
  'Supplier note': ['सप्लायर हायरिंग नोट', 'સપ્લાયર હાયરિંગ નોટ'],
  'Share with truck supplier': ['गाड़ी मालिक को भेजें', 'ગાડી માલિકને મોકલો'],
  'Supplier payment': ['सप्लायर भुगतान', 'સપ્લાયર ચુકવણી'],
  'Cash / advance': ['नकद / एडवांस खर्च', 'રોકડ / એડવાન્સ ખર્ચ'],
  'Customer & supplier khata': ['ग्राहक व सप्लायर खाता', 'ગ્રાહક અને સપ્લાયર ખાતું'],
  'Fleet & expenses': ['गाड़ियां व खर्च', 'ગાડીઓ અને ખર્ચ'],
  'Track goods by SIM': ['SIM से माल ट्रैक करें', 'SIM થી માલ ટ્રેક કરો'],
  'PDF & Excel': ['PDF एवं Excel रिपोर्ट', 'PDF અને Excel રિપોર્ટ'],
  'Share company contact card': ['कंपनी संपर्क कार्ड भेजें', 'કંપની સંપર્ક કાર્ડ મોકલો'],
  'Document branding': ['दस्तावेज़ ब्रांडिंग', 'દસ્તાવેજ બ્રાન્ડિંગ'],
  'Multi-branch': ['मल्टी-ब्रांच प्रबंधन', 'મલ્ટી-બ્રાન્ચ વ્યવસ્થાપન'],
  'Subuser access': ['स्टाफ अनुमति नियंत्रण', 'સ્ટાફ પરવાનગી નિયંત્રણ'],

  'OPENED INSIDE DASHBOARD · NO NAVIGATION': ['डैशबोर्ड के भीतर खुला · कोई पेज बदलाव नहीं', 'ડેશબોર્ડની અંદર ખુલ્લું · કોઈ પેજ ફેરફાર નહીં'],
  'LIVE TELEMETRY': ['लाइव टेलीमेट्री', 'લાઇવ ટેલિમેટ્રી'],
  'India Fleet Network': ['भारत फ्लीट नेटवर्क', 'ભારત ફ્લીટ નેટવર્ક'],
  'Full 3D Map': ['पूरा 3D मैप', 'સંપૂર્ણ 3D મેપ'],
  '3D Highway': ['3D हाईवे', '3D હાઇવે'],
  '3D Fleet': ['3D फ्लीट', '3D ફ્લીટ'],
  'Speed': ['गति', 'ઝડપ'],
  'ETA': ['पहुंच समय', 'પહોંચવાનો સમય'],
  'Fuel': ['ईंधन', 'ઈંધણ'],
  'Progress': ['प्रगति', 'પ્રગતિ'],
  'POPULAR': ['लोकप्रिय', 'લોકપ્રિય'],
  'LIVE': ['लाइव', 'લાઇવ'],
  'Online': ['ऑनलाइन', 'ઓનલાઇન'],
  'Sign out': ['लॉग आउट', 'લોગ આઉટ'],
  'Back': ['वापस', 'પાછા'],
  'Workspace': ['कार्यक्षेत्र', 'કાર્યક્ષેત્ર'],
  'Back to Dashboard': ['डैशबोर्ड पर वापस', 'ડેશબોર્ડ પર પાછા'],
  'Support & settings': ['सहायता एवं सेटिंग्स', 'સહાય અને સેટિંગ્સ'],
  'Letterhead, users, branches': ['लेटरहेड, स्टाफ, ब्रांच', 'લેટરહેડ, સ્ટાફ, બ્રાન્ચ'],
  'Matching pages': ['मिलते-जुलते पेज', 'મળતા પેજ'],
  'Quick navigation': ['त्वरित नेविगेशन', 'ઝડપી નેવિગેશન'],
  'No matching page found': ['कोई मिलता पेज नहीं मिला', 'કોઈ મળતું પેજ મળ્યું નથી'],
  'Loading live 3D transport workspace…': ['लाइव 3D ट्रांसपोर्ट कार्यक्षेत्र लोड हो रहा है…', 'લાઇવ 3D ટ્રાન્સપોર્ટ કાર્યક્ષેત્ર લોડ થઈ રહ્યું છે…'],
  'TRANSPORT ON THE WEB': ['डिजिटल ट्रांसपोर्ट प्लेटफ़ॉर्म', 'ડિજિટલ ટ્રાન્સપોર્ટ પ્લેટફોર્મ'],

  // Sidebar Items & Page Headings
  'Dashboard': ['डैशबोर्ड', 'ડેશબોર્ડ'],
  'Live 3D Command Tower': ['लाइव 3D कमांड टावर', 'લાઇવ 3D કમાન્ડ ટાવર'],
  'Live 3D Command': ['लाइव 3D कंट्रोल', 'લાઇવ 3D કંટ્રોલ'],
  'Lorry Receipt / Bilty Studio': ['लॉरी रसीद / बिल्टी स्टूडियो', 'લોરી રસીદ / બિલ્ટી સ્ટુડિયો'],
  'Lorry Receipt / Bilty': ['बिल्टी / LR', 'બિલ્ટી / LR'],
  'Freight Quotations': ['भाड़ा कोटेशन', 'ભાડા કોટેશન'],
  'Quotations': ['कोटेशन', 'કોટેશન'],
  'Loading Slips (Gate Entry)': ['लोडिंग स्लिप (गेट एंट्री)', 'લોડિંગ સ્લિપ (ગેટ એન્ટ્રી)'],
  'Loading Slips': ['लोडिंग स्लिप', 'લોડિંગ સ્લિપ'],
  'Loading Slip': ['लोडिंग स्लिप', 'લોડિંગ સ્લિપ'],
  'Truck Hiring Notes (THN)': ['ट्रक हायरिंग नोट (THN)', 'ટ્રક હાયરિંગ નોટ (THN)'],
  'Truck Hiring Notes': ['ट्रक हायरिंग नोट', 'ટ્રક હાયરિંગ નોટ'],
  'Truck Hiring Note': ['ट्रक हायरिंग नोट', 'ટ્રક હાયરિંગ નોટ'],
  'Memo / Transit Pass (Challan)': ['मेमो / ट्रांजिट पास (चालान)', 'મેમો / ટ્રાન્ઝિટ પાસ (ચલણ)'],
  'Memo / Transit Pass': ['मेमो / चालान', 'મેમો / ચલણ'],
  'Transit Pass / Memo': ['मेमो / चालान', 'મેમો / ચલણ'],
  'Delivery & Proof of Delivery (POD)': ['डिलीवरी एवं POD प्रमाणपत्र', 'ડિલિવરી અને POD પ્રમાણપત્ર'],
  'Delivery & POD': ['डिलीवरी / POD', 'ડિલિવરી / POD'],
  'Delivery Slip': ['डिलीवरी स्लिप', 'ડિલિવરી સ્લિપ'],
  'Bookings': ['बुकिंग', 'બુકિંગ'],
  'Trips & Active Runs': ['ट्रिप एवं सक्रिय गाड़ियां', 'ટ્રિપ અને સક્રિય ગાડીઓ'],
  'Trips': ['ट्रिप', 'ટ્રિપ'],
  'Driver Attendance & Settlements': ['ड्राइवर हाजिरी एवं भुगतान', 'ડ્રાઇવર હાજરી અને ચુકવણી'],
  'Driver Attendance': ['ड्राइवर हाजिरी', 'ડ્રાઇવર હાજરી'],
  'Parties & Transporters': ['पार्टी एवं ट्रांसपोर्टर', 'પાર્ટી અને ટ્રાન્સપોર્ટર'],
  'Parties & transporters': ['पार्टी एवं ट्रांसपोर्टर', 'પાર્ટી અને ટ્રાન્સપોર્ટર'],
  'Fleet & 3D Vehicle Studio': ['गाड़ी एवं 3D वाहन स्टूडियो', 'ગાડી અને 3D વાહન સ્ટુડિયો'],
  'Fleet & Drivers': ['गाड़ी एवं ड्राइवर', 'ગાડી અને ડ્રાઇવર'],
  'Manage Truck': ['गाड़ी प्रबंधन', 'ગાડી વ્યવસ્થાપન'],
  'Visiting Card': ['विज़िटिंग कार्ड', 'વિઝિટિંગ કાર્ડ'],
  'Digital visiting card': ['डिजिटल विज़िटिंग कार्ड', 'ડિજિટલ વિઝિટિંગ કાર્ડ'],
  'Visiting card & notes': ['विज़िटिंग कार्ड एवं नोट्स', 'વિઝિટિંગ કાર્ડ અને નોટ્સ'],
  'Billing & Settlements': ['बिलिंग एवं निपटान', 'બિલિંગ અને પતાવટ'],
  'Invoices & Billing': ['बिल / इनवॉइस', 'બિલ / ઇન્વોઇસ'],
  'Invoice from Lorry Receipts': ['LR से इनवॉइस बनाएं', 'LR માંથી ઇન્વોઇસ બનાવો'],
  'Invoice': ['इनवॉइस / बिल', 'ઇન્વોઇસ / બિલ'],
  'Payment Receipt': ['पेमेंट रसीद', 'પેમેન્ટ રસીદ'],
  'Payment Receipts': ['पेमेंट रसीदें', 'પેમેન્ટ રસીદો'],
  'Paid Advice': ['पेड एडवाइस', 'પેઇડ એડવાઇસ'],
  'Credit / Debit Notes': ['क्रेडिट / डेबिट नोट', 'ક્રેડિટ / ડેબિટ નોટ'],
  'Expenses & Vouchers': ['खर्च एवं डीजल वाउचर', 'ખર્ચ અને ડીઝલ વાઉચર'],
  'Expense Voucher': ['खर्च वाउचर', 'ખર્ચ વાઉચર'],
  'Ledgers (Khata)': ['खाता बही (लेजर)', 'ખાતાવહી (લેજર)'],
  'Accounts / Ledger': ['खाता / लेजर', 'ખાતું / લેજર'],
  'Ledgers': ['लेजर', 'લેજર'],
  'Operational Reports & Trip P&L': ['रिपोर्ट एवं ट्रिप लाभ-हानि (P&L)', 'રિપોર્ટ અને ટ્રિપ નફો-નુકસાન (P&L)'],
  'Reports': ['रिपोर्ट', 'રિપોર્ટ'],
  'Branches & Offices': ['ब्रांच एवं ऑफिस', 'બ્રાન્ચ અને ઓફિસ'],
  'Branches': ['ब्रांच', 'બ્રાન્ચ'],
  'Users & Roles': ['स्टाफ एवं अधिकार', 'સ્ટાફ અને અધિકાર'],
  'Office Staff': ['ऑफिस स्टाफ', 'ઓફિસ સ્ટાફ'],
  'Company letterhead': ['कंपनी लेटरहेड', 'કંપની લેટરહેડ'],
  'Letterhead': ['लेटरहेड', 'લેટરહેડ'],
  'Settings': ['सेटिंग्स', 'સેટિંગ્સ'],
  'Company Profile': ['कंपनी प्रोफ़ाइल', 'કંપની પ્રોફાઇલ'],
  'Workspace & Integrations': ['कार्यक्षेत्र एवं इंटीग्रेशन', 'કાર્યક્ષેત્ર અને ઇન્ટિગ્રેશન'],
  'SIM Tracking': ['SIM ट्रैकिंग', 'SIM ટ્રેકિંગ'],
  'Live 3D & SIM Track': ['3D व SIM ट्रैकिंग', '3D અને SIM ટ્રેકિંગ'],

  // Page Subtitles & Descriptions
  'Inspect every truck in interactive 3D, open cargo doors, test headlights, and manage drivers.': [
    'हर गाड़ी को इंटरएक्टिव 3D में देखें, दरवाजे खोलें, हेडलाइट जांचें और ड्राइवर प्रबंधन करें।',
    'દરેક ગાડીને ઇન્ટરેક્ટિવ 3D માં જુઓ, દરવાજા ખોલો, હેડલાઇટ ચકાસો અને ડ્રાઇવર સંભાળો.'
  ],
  'Create invoices from unbilled LRs, party payment receipts and transporter paid advice.': [
    'बिना बिल वाली LR से इनवॉइस, पार्टी पेमेंट रसीद और ट्रांसपोर्टर पेड एडवाइस बनाएं।',
    'બિલ વગરની LR માંથી ઇન્વોઇસ, પાર્ટી પેમેન્ટ રસીદ અને ટ્રાન્સપોર્ટર પેઇડ એડવાઇસ બનાવો.'
  ],
  'Linked directly to LRs — billed LRs cannot be double-billed': [
    'सीधे LR से जुड़े — बिल बन चुकी LR दोबारा बिल नहीं होगी',
    'સીધા LR સાથે જોડાયેલ — બિલ થયેલી LR ફરીથી બિલ નહીં થાય'
  ],
  'Party receipts and transporter paid advice': [
    'पार्टी रसीदें और ट्रांसपोर्टर पेड एडवाइस',
    'પાર્ટી રસીદો અને ટ્રાન્સપોર્ટર પેઇડ એડવાઇસ'
  ],
  'One invoice can include multiple LRs. Already-billed LRs are hidden to stop double billing.': [
    'एक इनवॉइस में कई LR जुड़ सकती हैं। डबल बिलिंग रोकने हेतु बिल हो चुकी LR छुपाई गई हैं।',
    'એક ઇન્વોઇસમાં અનેક LR ઉમેરી શકાય છે. ડબલ બિલિંગ રોકવા બિલ થયેલ LR છુપાવેલ છે.'
  ],
  'Creates a printable payment receipt and ledger credit.': [
    'प्रिंट योग्य पेमेंट रसीद और लेजर में क्रेडिट एंट्री बनती है।',
    'પ્રિન્ટ કરી શકાય તેવી પેમેન્ટ રસીદ અને લેજરમાં ક્રેડિટ એન્ટ્રી બને છે.'
  ],
  'Record payout to truck supplier with printable advice.': [
    'गाड़ी सप्लायर को भुगतान दर्ज करें व प्रिंट योग्य एडवाइस पाएं।',
    'ગાડી સપ્લાયરને ચુકવણી નોંધો અને પ્રિન્ટ કરી શકાય તેવી એડવાઇસ મેળવો.'
  ],
  'Upload your transport company logo and details for Lorry Receipts, invoices and payment documents.': [
    'लॉरी रसीद, इनवॉइस और भुगतान दस्तावेज़ों के लिए अपनी कंपनी का लोगो व विवरण अपलोड करें।',
    'લોરી રસીદ, ઇન્વોઇસ અને ચુકવણી દસ્તાવેજો માટે તમારી કંપનીનો લોગો અને વિગતો અપલોડ કરો.'
  ],
  'Live profit calculation, GST registers, unbilled freight, and one-click CSV exports.': [
    'लाइव लाभ गणना, GST रजिस्टर, बिना बिल का भाड़ा और एक क्लिक में CSV डाउनलोड।',
    'લાઇવ નફાની ગણતરી, GST રજિસ્ટર, બિલ વગરનું ભાડું અને એક ક્લિક CSV ડાઉનલોડ.'
  ],
  'Control who can view freight rates, approve payouts, edit bilties, or log in after office hours.': [
    'तय करें कि कौन भाड़ा देख सकता है, भुगतान मंज़ूर कर सकता है, बिल्टी बदल सकता है या ऑफिस समय बाद लॉगिन कर सकता है।',
    'નક્કી કરો કે કોણ ભાડું જોઈ શકે, ચુકવણી મંજૂર કરી શકે, બિલ્ટી બદલી શકે કે ઓફિસ સમય બાદ લોગિન કરી શકે.'
  ],
  'Share your company card and issue credit / debit notes.': [
    'अपना कंपनी कार्ड भेजें और क्रेडिट / डेबिट नोट जारी करें।',
    'તમારું કંપની કાર્ડ મોકલો અને ક્રેડિટ / ડેબિટ નોટ જારી કરો.'
  ],
  'Share your company card with parties and brokers.': [
    'अपना कंपनी कार्ड पार्टियों और ब्रोकरों को भेजें।',
    'તમારું કંપની કાર્ડ પાર્ટીઓ અને બ્રોકરોને મોકલો.'
  ],
  'Company profile, Razorpay subscription checkout and workspace integrations.': [
    'कंपनी प्रोफ़ाइल, सब्सक्रिप्शन प्लान और कार्यक्षेत्र सेटिंग्स।',
    'કંપની પ્રોફાઇલ, સબ્સ્ક્રિપ્શન પ્લાન અને કાર્યક્ષેત્ર સેટિંગ્સ.'
  ],
  'Business identity used across documents and workspace.': [
    'सभी दस्तावेज़ों और कार्यक्षेत्र में दिखने वाली कंपनी पहचान।',
    'બધા દસ્તાવેજો અને કાર્યક્ષેત્રમાં દેખાતી કંપની ઓળખ.'
  ],
  'Manage importer customers and external transporter partners.': [
    'ग्राहकों और बाहरी ट्रांसपोर्टर पार्टनरों का प्रबंधन करें।',
    'ગ્રાહકો અને બાહ્ય ટ્રાન્સપોર્ટર ભાગીદારોનું સંચાલન કરો.'
  ],
  'Clients who book freight with your company': [
    'आपकी कंपनी में माल बुक करने वाले ग्राहक',
    'તમારી કંપનીમાં માલ બુક કરાવતા ગ્રાહકો'
  ],
  'Third-party fleet suppliers you hire': [
    'वे बाहरी ट्रांसपोर्टर जिनसे आप गाड़ी लेते हैं',
    'તમે જેની પાસેથી ગાડી ભાડે લો છો તે સપ્લાયરો'
  ],
  'Register a freight request before vehicle dispatch.': [
    'गाड़ी रवाना करने से पहले बुकिंग अनुरोध दर्ज करें।',
    'ગાડી રવાના કરતાં પહેલાં બુકિંગ વિનંતી નોંધો.'
  ],
  'Configure branch identity, state GSTIN & LR numbering prefix.': [
    'ब्रांच का नाम, राज्य GSTIN और LR नंबर प्रीफ़िक्स सेट करें।',
    'બ્રાન્ચનું નામ, રાજ્ય GSTIN અને LR નંબર પ્રિફિક્સ સેટ કરો.'
  ],
  'Automatically updates Reports & Trip Profit & Loss.': [
    'रिपोर्ट और ट्रिप लाभ-हानि (P&L) अपने-आप अपडेट होते हैं।',
    'રિપોર્ટ અને ટ્રિપ નફો-નુકસાન (P&L) આપમેળે અપડેટ થાય છે.'
  ],
  'Record manual journal adjustment or opening balance.': [
    'मैनुअल जर्नल समायोजन या शुरुआती शेष (Opening Balance) दर्ज करें।',
    'મેન્યુઅલ જર્નલ ગોઠવણ અથવા શરૂઆતનું બેલેન્સ નોંધો.'
  ],
  'Complete gate arrival, inspection checklist, weighbridge weight & loading advance.': [
    'गेट आगमन, जांच सूची, कांटा वजन और लोडिंग एडवांस पूरा करें।',
    'ગેટ આગમન, તપાસ યાદી, કાંટા વજન અને લોડિંગ એડવાન્સ પૂર્ણ કરો.'
  ],
  'Share with security gate & driver, or convert directly into a Bilty / LR.': [
    'सिक्योरिटी गेट व ड्राइवर को भेजें, या सीधे बिल्टी / LR में बदलें।',
    'સિક્યોરિટી ગેટ અને ડ્રાઇવરને મોકલો, અથવા સીધા બિલ્ટી / LR માં ફેરવો.'
  ],
  'Estimated Cost & Profit Margin are strictly internal — they NEVER print on the customer PDF.': [
    'अनुमानित खर्च और लाभ मार्जिन केवल ऑफिस के लिए हैं — ये ग्राहक PDF पर कभी प्रिंट नहीं होते।',
    'અંદાજિત ખર્ચ અને નફો માર્જિન ફક્ત ઓફિસ માટે છે — તે ગ્રાહક PDF પર ક્યારેય પ્રિન્ટ થતા નથી.'
  ],
  'Estimated cost & profit margin are automatically hidden on this customer offer.': [
    'इस ग्राहक भाव-पत्र में अनुमानित खर्च और मार्जिन अपने-आप छुपाए गए हैं।',
    'આ ગ્રાહક ઓફરમાં અંદાજિત ખર્ચ અને માર્જિન આપમેળે છુપાવેલ છે.'
  ],
  'Select one or more LRs to bundle on a forwarding truck.': [
    'ट्रक में भेजने के लिए एक या अधिक LR चुनें।',
    'ટ્રકમાં મોકલવા માટે એક અથવા વધુ LR પસંદ કરો.'
  ],
  'Customer billing freight is intentionally hidden on this challan.': [
    'इस चालान पर ग्राहक का बिलिंग भाड़ा जानबूझकर छुपाया गया है।',
    'આ ચલણ પર ગ્રાહકનું બિલિંગ ભાડું જાણીજોઈને છુપાવેલ છે.'
  ],
  'Have the consignee sign directly on screen to close delivery instantly.': [
    'डिलीवरी तुरंत पूरी करने हेतु पाने वाले के हस्ताक्षर स्क्रीन पर लें।',
    'ડિલિવરી તરત પૂર્ણ કરવા મેળવનારની સહી સ્ક્રીન પર લો.'
  ],
  'Signed delivery acknowledgment certificate.': [
    'हस्ताक्षरित डिलीवरी पावती प्रमाणपत्र।',
    'સહી કરેલું ડિલિવરી સ્વીકૃતિ પ્રમાણપત્ર.'
  ],
  'Spawns a real moving 3D truck onto the India highway network.': [
    'भारत हाईवे नेटवर्क पर एक लाइव 3D ट्रक तुरंत शुरू करता है।',
    'ભારત હાઇવે નેટવર્ક પર લાઇવ 3D ટ્રક તરત જ શરૂ કરે છે.'
  ],
  'Auto-calculates TDS u/s 194C, commission, advances & exact balance payable.': [
    'TDS धारा 194C, कमीशन, एडवांस और देय शेष की स्वतः गणना करता है।',
    'TDS કલમ 194C, કમિશન, એડવાન્સ અને બાકી રકમની આપમેળે ગણતરી કરે છે.'
  ],
  'Legal supplier commitment sheet with TDS & deductions.': [
    'TDS एवं कटौती सहित वैध सप्लायर भुगतान पत्रक।',
    'TDS અને કપાત સાથેનું કાયદેસર સપ્લાયર ચુકવણી પત્રક.'
  ],
  'Assign role, branch, and optional office-hours access lock.': [
    'भूमिका, ब्रांच और ऑफिस-समय लॉगिन नियंत्रण सेट करें।',
    'ભૂમિકા, બ્રાન્ચ અને ઓફિસ-સમય લોગિન નિયંત્રણ સેટ કરો.'
  ],
  'Switch copies below — Driver copy automatically hides freight amounts.': [
    'नीचे से कॉपी बदलें — ड्राइवर कॉपी में भाड़ा राशि अपने-आप छुपती है।',
    'નીચેથી કોપી બદલો — ડ્રાઇવર કોપીમાં ભાડાની રકમ આપમેળે છુપાય છે.'
  ],
  'Shown right inside Loading Slips — you stay on this page without navigating away.': [
    'लोडिंग स्लिप पेज के भीतर ही दिखता है — पेज बदले बिना।',
    'લોડિંગ સ્લિપ પેજની અંદર જ દેખાય છે — પેજ બદલ્યા વગર.'
  ],
  'Shown right inside Quotations — you stay on this page without navigating away.': [
    'कोटेशन पेज के भीतर ही दिखता है — पेज बदले बिना।',
    'કોટેશન પેજની અંદર જ દેખાય છે — પેજ બદલ્યા વગર.'
  ],
  'Spawn a real-time vehicle onto India highway corridors.': [
    'भारत हाईवे कॉरिडोर पर एक लाइव गाड़ी चलाएं।',
    'ભારત હાઇવે કોરિડોર પર લાઇવ ગાડી ચલાવો.'
  ],

  // Section Headings & Bilty Studio Steps
  '1. Choose Bilty Format & Book Template': ['1. बिल्टी फ़ॉर्मेट व बुक टेम्प्लेट चुनें', '1. બિલ્ટી ફોર્મેટ અને બુક ટેમ્પ્લેટ પસંદ કરો'],
  '2. Parties, Route & E-Way Bill': ['2. पार्टी, रूट एवं ई-वे बिल', '2. પાર્ટી, રૂટ અને ઈ-વે બિલ'],
  '5. Freight Breakdown, Insurance Risk & GST': ['5. भाड़ा विवरण, बीमा जोखिम एवं GST', '5. ભાડાની વિગત, વીમા જોખમ અને GST'],
  'Select unbilled lorry receipts': ['बिना बिल वाली लॉरी रसीद चुनें', 'બિલ વગરની લોરી રસીદ પસંદ કરો'],
  'Receive party payment': ['पार्टी भुगतान प्राप्त करें', 'પાર્ટી ચુકવણી મેળવો'],
  'Paid advice to transporter': ['ट्रांसपोर्टर को पेड एडवाइस', 'ટ્રાન્સપોર્ટરને પેઇડ એડવાઇસ'],
  'New Customer Booking': ['नई ग्राहक बुकिंग', 'નવું ગ્રાહક બુકિંગ'],
  'Assign Truck & Dispatch Live': ['गाड़ी लगाएं व लाइव रवाना करें', 'ગાડી ફાળવો અને લાઇવ રવાના કરો'],
  'Add Branch Office': ['नई ब्रांच जोड़ें', 'નવી બ્રાન્ચ ઉમેરો'],
  'Add Ledger / Opening Balance Entry': ['लेजर / शुरुआती शेष जोड़ें', 'લેજર / શરૂઆતનું બેલેન્સ ઉમેરો'],
  'Create Transit Memo / Challan': ['मेमो / चालान बनाएं', 'મેમો / ચલણ બનાવો'],
  'Record Digital POD & Signature': ['डिजिटल POD व हस्ताक्षर दर्ज करें', 'ડિજિટલ POD અને સહી નોંધો'],
  'Dispatch New Live Trip': ['नई लाइव ट्रिप भेजें', 'નવી લાઇવ ટ્રિપ મોકલો'],
  'New Truck Hiring Note': ['नया ट्रक हायरिंग नोट', 'નવી ટ્રક હાયરિંગ નોટ'],
  'New Company Profile': ['कंपनी प्रोफ़ाइल', 'કંપની પ્રોફાઇલ'],
  'Importer / customer directory': ['ग्राहक सूची', 'ગ્રાહક યાદી'],
  'Transporter partners': ['ट्रांसपोर्टर भागीदार', 'ટ્રાન્સપોર્ટર ભાગીદારો'],

  // Form Labels
  'LR / Bilty Number': ['LR / बिल्टी नंबर', 'LR / બિલ્ટી નંબર'],
  'Issue Date': ['जारी दिनांक', 'જારી તારીખ'],
  'Trip Reference': ['ट्रिप संदर्भ', 'ટ્રિપ સંદર્ભ'],
  'Status': ['स्थिति', 'સ્થિતિ'],
  'E-Way Bill No. (12 digits)': ['ई-वे बिल नंबर (12 अंक)', 'ઈ-વે બિલ નંબર (12 અંક)'],
  'EWB Valid Upto': ['ई-वे बिल वैधता', 'ઈ-વે બિલ માન્યતા'],
  'Consignor (Sender)': ['माल भेजने वाला (Consignor)', 'માલ મોકલનાર (Consignor)'],
  'Consignee (Receiver)': ['माल पाने वाला (Consignee)', 'માલ મેળવનાર (Consignee)'],
  'Consignor GSTIN': ['भेजने वाले का GSTIN', 'મોકલનારનો GSTIN'],
  'Consignee GSTIN': ['पाने वाले का GSTIN', 'મેળવનારનો GSTIN'],
  'Consignor Address': ['भेजने वाले का पता', 'મોકલનારનું સરનામું'],
  'Consignee Address': ['पाने वाले का पता', 'મેળવનારનું સરનામું'],
  'From City': ['कहां से (शहर)', 'ક્યાંથી (શહેર)'],
  'To City': ['कहां तक (शहर)', 'ક્યાં સુધી (શહેર)'],
  'Party Invoice No.': ['पार्टी बिल नंबर', 'પાર્ટી બિલ નંબર'],
  'Goods Value (₹)': ['माल का मूल्य (₹)', 'માલની કિંમત (₹)'],
  'Vehicle Number': ['गाड़ी नंबर', 'ગાડી નંબર'],
  'Vehicle Type': ['गाड़ी प्रकार', 'ગાડી પ્રકાર'],
  'Driver Name': ['ड्राइवर का नाम', 'ડ્રાઇવરનું નામ'],
  'Driver Mobile': ['ड्राइवर मोबाइल', 'ડ્રાઇવર મોબાઇલ'],
  'Target Temp Min (°C)': ['न्यूनतम तापमान (°C)', 'લઘુત્તમ તાપમાન (°C)'],
  'Target Temp Max (°C)': ['अधिकतम तापमान (°C)', 'મહત્તમ તાપમાન (°C)'],
  'Pre-cool Reading (°C)': ['प्री-कूल तापमान (°C)', 'પ્રી-કૂલ તાપમાન (°C)'],
  'Container Seal Number': ['कंटेनर सील नंबर', 'કન્ટેનર સીલ નંબર'],
  'Container Number': ['कंटेનर नंबर', 'કન્ટેનર નંબર'],
  'Container Size': ['कंटेनर साइज', 'કન્ટેનર સાઇઝ'],
  'Shipping Line': ['शिपिंग लाइन', 'શિપિંગ લાઇન'],
  'Vessel / BL No.': ['जहाज / BL नंबर', 'જહાજ / BL નંબર'],
  'Seal Number': ['सील नंबर', 'સીલ નંબર'],
  'Dimensions (L × W × H)': ['आकार (L × W × H)', 'માપ (L × W × H)'],
  'Payment Terms': ['भुगतान शर्तें', 'ચુકવણી શરતો'],
  'GST Payable By': ['GST किसके द्वारा देय', 'GST કોના દ્વારા ચૂકવવાપાત્ર'],
  'Risk / Insurance Type': ['जोखिम / बीमा प्रकार', 'જોખમ / વીમા પ્રકાર'],
  'Insurance Company / Policy No.': ['बीमा कंपनी / पॉलिसी नं.', 'વીમા કંપની / પોલિસી નં.'],
  'Booking No.': ['बुकिंग नंबर', 'બુકિંગ નંબર'],
  'Priority': ['प्राथमिकता', 'પ્રાથમિકતા'],
  'Customer': ['ग्राहक', 'ગ્રાહક'],
  'Customer / party': ['ग्राहक / पार्टी', 'ગ્રાહક / પાર્ટી'],
  'Transporter': ['ट्रांसपोर्टर', 'ટ્રાન્સપોર્ટર'],
  'Amount (₹)': ['राशि (₹)', 'રકમ (₹)'],
  'Mode': ['माध्यम', 'માધ્યમ'],
  'Invoice reference': ['इनवॉइस संदर्भ', 'ઇન્વોઇસ સંદર્ભ'],
  'Trip reference': ['ट्रिप संदर्भ', 'ટ્રિપ સંદર્ભ'],
  'UTR / reference': ['UTR / संदर्भ', 'UTR / સંદર્ભ'],
  'LR number': ['LR नंबर', 'LR નંબર'],
  'Date': ['दिनांक', 'તારીખ'],
  'Vehicle': ['गाड़ी', 'ગાડી'],
  'Daily Wage (₹)': ['दैनिक मजदूरी (₹)', 'દૈનિક મજૂરી (₹)'],
  'Trip Bhatta (₹)': ['ट्रिप भत्ता (₹)', 'ટ્રિપ ભથ્થું (₹)'],
  'Advance Paid (₹)': ['दिया गया एडवांस (₹)', 'આપેલ એડવાન્સ (₹)'],
  'Remarks': ['टिप्पणी', 'નોંધ'],
  'Remarks / Bill Ref': ['टिप्पणी / बिल संदर्भ', 'નોંધ / બિલ સંદર્ભ'],
  'Diesel Litres Filled (L)': ['भरा गया डीजल (लीटर)', 'ભરેલ ડીઝલ (લિટર)'],
  'KM Covered Since Last Fill': ['पिछली भराई के बाद किमी', 'છેલ્લા ભરાણ પછી કિમી'],

  // Buttons & Actions
  'Create New Bilty': ['नई बिल्टी बनाएं', 'નવી બિલ્ટી બનાવો'],
  'Template Designer': ['टेम्प्लेट डिज़ाइनर', 'ટેમ્પ્લેટ ડિઝાઇનર'],
  'Bilty Template Designer': ['बिल्टी टेम्प्लेट डिज़ाइनर', 'બિલ્ટી ટેમ્પ્લેટ ડિઝાઇનર'],
  'New Loading Slip': ['नई लोडिंग स्लिप', 'નવી લોડિંગ સ્લિપ'],
  'New Quotation': ['नया कोटेशन', 'નવું કોટેશન'],
  'New Hiring Note': ['नया हायरिंग नोट', 'નવી હાયરિંગ નોટ'],
  'New Memo / Challan': ['नया मेमो / चालान', 'નવો મેમો / ચલણ'],
  'Record Digital POD': ['डिजिटल POD दर्ज करें', 'ડિજિટલ POD નોંધો'],
  'New Booking': ['नई बुकिंग', 'નવું બુકિંગ'],
  'Dispatch New Trip': ['नई ट्रिप भेजें', 'નવી ટ્રિપ મોકલો'],
  'Dispatch 3D Truck': ['3D ट्रक भेजें', '3D ટ્રક મોકલો'],
  'Open 3D Tower': ['3D टावर खोलें', '3D ટાવર ખોલો'],
  'Add Customer': ['ग्राहक जोड़ें', 'ગ્રાહક ઉમેરો'],
  'Add Transporter': ['ट्रांसपोर्टर जोड़ें', 'ટ્રાન્સપોર્ટર ઉમેરો'],
  'Add Vehicle': ['गाड़ी जोड़ें', 'ગાડી ઉમેરો'],
  'Add Branch': ['ब्रांच जोड़ें', 'બ્રાન્ચ ઉમેરો'],
  'Invite Staff User': ['स्टाफ जोड़ें', 'સ્ટાફ ઉમેરો'],
  'Add Expense Voucher': ['खर्च वाउचर जोड़ें', 'ખર્ચ વાઉચર ઉમેરો'],
  'Add Entry': ['एंट्री जोड़ें', 'એન્ટ્રી ઉમેરો'],
  'Invoice from LRs': ['LR से बिल बनाएं', 'LR થી બિલ બનાવો'],
  'Paid advice': ['पेड एडवाइस', 'પેઇડ એડવાઇસ'],
  'Payment receipt': ['पेमेंट रसीद', 'પેમેન્ટ રસીદ'],
  'Export CSV': ['CSV डाउनलोड', 'CSV ડાઉનલોડ'],
  'Export': ['एक्सपोर्ट', 'એક્સપોર્ટ'],
  'Tally / CA Export': ['टैली / CA एक्सपोर्ट', 'ટેલી / CA એક્સપોર્ટ'],
  'Export Payroll CSV': ['वेतन CSV डाउनलोड', 'પગાર CSV ડાઉનલોડ'],
  'Backup JSON': ['बैकअप JSON', 'બેકઅપ JSON'],
  'Restore JSON': ['रीस्टोर JSON', 'રીસ્ટોર JSON'],
  'Save': ['सहेजें', 'સાચવો'],
  'Cancel': ['रद्द करें', 'રદ કરો'],
  'Close': ['बंद करें', 'બંધ કરો'],
  'View': ['देखें', 'જુઓ'],
  'Edit': ['संपादित करें', 'ફેરફાર'],
  'Print': ['प्रिंट', 'પ્રિન્ટ'],
  'Print / PDF': ['प्रिंट / PDF', 'પ્રિન્ટ / PDF'],
  'Print / Save PDF': ['प्रिंट / PDF सहेजें', 'પ્રિન્ટ / PDF સાચવો'],
  'Print / Save': ['प्रिंट / सहेजें', 'પ્રિન્ટ / સાચવો'],
  'Print Statement': ['स्टेटमेंट प्रिंट', 'સ્ટેટમેન્ટ પ્રિન્ટ'],
  'Share WhatsApp': ['व्हाट्सएप भेजें', 'વોટ્સએપ મોકલો'],
  'WhatsApp': ['व्हाट्सएप', 'વોટ્સએપ'],
  'WhatsApp Offer': ['व्हाट्सएप भाव भेजें', 'વોટ્સએપ ભાવ મોકલો'],
  'WhatsApp Statement': ['व्हाट्सएप स्टेटमेंट', 'વોટ્સએપ સ્ટેટમેન્ટ'],
  'Remind': ['रिमाइंडर', 'રિમાઇન્ડર'],
  'Convert to LR': ['बिल्टी / LR में बदलें', 'બિલ્ટી / LR માં ફેરવો'],
  'View LR': ['LR देखें', 'LR જુઓ'],
  'To LR': ['LR बनाएं', 'LR બનાવો'],
  'Verify': ['सत्यापित करें', 'ચકાસો'],
  'Pay Balance': ['बाकी भुगतान करें', 'બાકી ચુકવણી કરો'],
  'Assign & Dispatch': ['गाड़ी लगाएं व भेजें', 'ગાડી ફાળવો અને મોકલો'],
  'Track 3D': ['3D ट्रैक', '3D ટ્રેક'],
  'Filter': ['फ़िल्टर', 'ફિલ્ટર'],
  'Filter by status': ['स्थिति अनुसार फ़िल्टर', 'સ્થિતિ મુજબ ફિલ્ટર'],
  'All records': ['सभी रिकॉर्ड', 'બધા રેકોર્ડ'],
  'Clear filter': ['फ़िल्टर हटाएं', 'ફિલ્ટર દૂર કરો'],
  'Board': ['बोर्ड', 'બોર્ડ'],
  'Table': ['तालिका', 'ટેબલ'],
  'All': ['सभी', 'બધા'],
  'All Formats': ['सभी फ़ॉर्मेट', 'બધા ફોર્મેટ'],
  'All Categories': ['सभी श्रेणियां', 'બધી શ્રેણીઓ'],
  'Save Entry': ['एंट्री सहेजें', 'એન્ટ્રી સાચવો'],
  'Save Voucher': ['वाउचर सहेजें', 'વાઉચર સાચવો'],
  'Save letterhead': ['लेटरहेड सहेजें', 'લેટરહેડ સાચવો'],
  'Edit company letterhead': ['कंपनी लेटरहेड संपादित करें', 'કંપની લેટરહેડ ફેરફાર'],
  'Mark Today’s Fleet Present': ['आज सभी ड्राइवर हाजिर करें', 'આજે બધા ડ્રાઇવર હાજર કરો'],
  'Fetch': ['लाएं', 'લાવો'],

  // KPI Cards & Stats
  'Active trips': ['सक्रिय ट्रिप', 'સક્રિય ટ્રિપ'],
  'Active Trips': ['सक्रिय ट्रिप', 'સક્રિય ટ્રિપ'],
  'Total freight': ['कुल भाड़ा', 'કુલ ભાડું'],
  'Pending receivables': ['बकाया वसूली', 'બાકી વસૂલાત'],
  'Pending PODs': ['लंबित POD', 'બાકી POD'],
  'Pending POD': ['लंबित POD', 'બાકી POD'],
  'Receivables': ['बकाया वसूली', 'બાકી વસૂલાત'],
  'Total Gate Slips': ['कुल गेट स्लिप', 'કુલ ગેટ સ્લિપ'],
  'Waiting at Gate': ['गेट पर प्रतीक्षारत', 'ગેટ પર રાહ જોતી'],
  'Currently Loading': ['लोडिंग जारी', 'લોડિંગ ચાલુ'],
  'Ready for Bilty': ['बिल्टी के लिए तैयार', 'બિલ્ટી માટે તૈયાર'],
  'Total Quotes': ['कुल कोटेशन', 'કુલ કોટેશન'],
  'Open Pipeline': ['खुली डील', 'ખુલ્લી ડીલ'],
  'Accepted (Won)': ['स्वीकृत (पक्की डील)', 'મંજૂર (પાક્કી ડીલ)'],
  'Avg Margin Check': ['औसत मार्जिन', 'સરેરાશ માર્જિન'],
  'Total Hiring Notes': ['कुल हायरिंग नोट', 'કુલ હાયરિંગ નોટ'],
  'Balance Payable': ['देय शेष राशि', 'ચૂકવવાની બાકી રકમ'],
  'TDS u/s 194C': ['TDS धारा 194C', 'TDS કલમ 194C'],
  'Settled': ['निपटाया गया', 'પતાવટ થયેલ'],
  'Total Deliveries': ['कुल डिलीवरी', 'કુલ ડિલિવરી'],
  'Verified PODs': ['सत्यापित POD', 'ચકાસાયેલ POD'],
  'Pending Review': ['समीक्षा लंबित', 'ચકાસણી બાકી'],
  'Shortage Claims': ['कमी / नुकसान कटौती', 'ઘટ / નુકસાન કપાત'],
  'Total Bookings': ['कुल बुकिंग', 'કુલ બુકિંગ'],
  'Pending Truck': ['गाड़ी लंबित', 'ગાડી બાકી'],
  'Dispatched Live': ['लाइव रवाना', 'લાઇવ રવાના'],
  'Order Value': ['ऑर्डर मूल्य', 'ઓર્ડર મૂલ્ય'],
  'In Transit': ['रास्ते में', 'રસ્તામાં'],
  'Delayed Alerts': ['देरी अलर्ट', 'વિલંબ એલર્ટ'],
  'Active Freight': ['सक्रिय भाड़ा', 'સક્રિય ભાડું'],
  'Active Drivers': ['सक्रिय ड्राइवर', 'સક્રિય ડ્રાઇવર'],
  'Total Bhatta': ['कुल भत्ता', 'કુલ ભથ્થું'],
  'Net Payable': ['शुद्ध देय', 'ચોખ્ખું ચૂકવવાનું'],
  'Customers': ['ग्राहक', 'ગ્રાહકો'],
  'Transporters': ['ट्रांसपोर्टर', 'ટ્રાન્સપોર્ટર'],
  'Receivables (Dr)': ['लेनदार (Dr)', 'લેણું (Dr)'],
  'Payables (Cr)': ['देनदार (Cr)', 'દેવું (Cr)'],
  'Unbilled LRs': ['बिना बिल वाली LR', 'બિલ વગરની LR'],
  'Invoices issued': ['जारी इनवॉइस', 'જારી ઇન્વોઇસ'],
  'Pending collection': ['बकाया वसूली', 'બાકી વસૂલાત'],
  'Payment docs': ['भुगतान दस्तावेज़', 'ચુકવણી દસ્તાવેજો'],
  'Total Expenses': ['कुल खर्च', 'કુલ ખર્ચ'],
  'Diesel / Fuel': ['डीजल / ईंधन', 'ડીઝલ / ઈંધણ'],
  'Toll / FASTag': ['टोल / FASTag', 'ટોલ / FASTag'],
  'Driver Bhatta / Adv': ['ड्राइवर भत्ता / एडवांस', 'ડ્રાઇવર ભથ્થું / એડવાન્સ'],
  'Gross LR Freight': ['कुल LR भाड़ा', 'કુલ LR ભાડું'],
  'Total Trip Costs': ['कुल ट्रिप खर्च', 'કુલ ટ્રિપ ખર્ચ'],
  'Net Profit': ['शुद्ध लाभ', 'ચોખ્ખો નફો'],
  'Collections': ['वसूली', 'વસૂલાત'],
  'Total Branches': ['कुल ब्रांच', 'કુલ બ્રાન્ચ'],
  'Active': ['सक्रिय', 'સક્રિય'],
  'Inactive': ['निष्क्रिय', 'નિષ્ક્રિય'],
  'States Covered': ['राज्य शामिल', 'રાજ્યો આવરી લેવાયા'],
  'Branch Staff': ['ब्रांच स्टाफ', 'બ્રાન્ચ સ્ટાફ'],

  // Table Headers
  'LR NO.': ['LR नंबर', 'LR નંબર'],
  'FORMAT': ['फ़ॉर्मेट', 'ફોર્મેટ'],
  'CONSIGNOR → CONSIGNEE': ['भेजने वाला → पाने वाला', 'મોકલનાર → મેળવનાર'],
  'ROUTE & TRUCK': ['रूट एवं गाड़ी', 'રૂટ અને ગાડી'],
  'NET FREIGHT': ['शुद्ध भाड़ा', 'ચોખ્ખું ભાડું'],
  'TERMS / BALANCE': ['शर्त / बाकी', 'શરત / બાકી'],
  'STATUS': ['स्थिति', 'સ્થિતિ'],
  'ACTIONS': ['कार्य', 'ક્રિયાઓ'],
  'SLIP NO.': ['स्लिप नंबर', 'સ્લિપ નંબર'],
  'PARTY & GATE': ['पार्टी एवं गेट', 'પાર્ટી અને ગેટ'],
  'TRUCK & DRIVER': ['गाड़ी एवं ड्राइवर', 'ગાડી અને ડ્રાઇવર'],
  'QUOTE NO.': ['कोटेशन नं.', 'કોટેશન નં.'],
  'BOOKING': ['बुकिंग', 'બુકિંગ'],
  'CUSTOMER & PRIORITY': ['ग्राहक एवं प्राथमिकता', 'ગ્રાહક અને પ્રાથમિકતા'],
  'ROUTE & PICKUP': ['रूट एवं पिकअप', 'રૂટ અને પિકઅપ'],
  'MATERIAL / TRUCK': ['माल / गाड़ी', 'માલ / ગાડી'],
  'RATE': ['दर', 'દર'],
  'CUSTOMER': ['ग्राहक', 'ગ્રાહક'],
  'PARTY': ['पार्टी', 'પાર્ટી'],
  'DATE': ['दिनांक', 'તારીખ'],
  'DRIVER & TRUCK': ['ड्राइवर एवं गाड़ी', 'ડ્રાઇવર અને ગાડી'],
  'WAGE': ['मजदूरी', 'મજૂરી'],
  'BHATTA': ['भत्ता', 'ભથ્થું'],
  'ADVANCE': ['एडवांस', 'એડવાન્સ'],
  'NET DAY': ['शुद्ध दिन', 'ચોખ્ખો દિવસ'],
  'DAYS': ['दिन', 'દિવસ'],
  'TOTAL WAGES': ['कुल मजदूरी', 'કુલ મજૂરી'],
  'TOTAL BHATTA': ['कुल भत्ता', 'કુલ ભથ્થું'],
  'ADVANCES': ['एडवांस', 'એડવાન્સ'],
  'NET PAYABLE': ['शुद्ध देय', 'ચોખ્ખું ચૂકવવાનું'],
  'DOC NO.': ['दस्तावेज़ नं.', 'દસ્તાવેજ નં.'],
  'LRs': ['LR', 'LR'],
  'GST MODE': ['GST प्रकार', 'GST પ્રકાર'],
  'PARTICULARS': ['विवरण', 'વિગતો'],
  'LINKED LR(s)': ['जुड़ी LR', 'જોડાયેલ LR'],
  'ROUTE': ['रूट', 'રૂટ'],
  'TRUCK': ['गाड़ी', 'ગાડી'],
  'FREIGHT': ['भाड़ा', 'ભાડું'],
  'AMOUNT': ['राशि', 'રકમ'],
  'TAX': ['टैक्स (GST)', 'ટેક્સ (GST)'],
  'TOTAL': ['कुल', 'કુલ'],
  'TYPE': ['प्रकार', 'પ્રકાર'],
  'CATEGORY': ['श्रेणी', 'શ્રેણી'],
  'PAYEE': ['प्राप्तकर्ता', 'મેળવનાર'],
  'MODE': ['माध्यम', 'માધ્યમ'],
  'INVOICE': ['इनवॉइस', 'ઇન્વોઇસ'],
  'DEBIT (DR)': ['डेबिट (Dr)', 'ડેબિટ (Dr)'],
  'CREDIT (CR)': ['क्रेडिट (Cr)', 'ક્રેડિટ (Cr)'],
  'BALANCE': ['शेष राशि', 'બાકી રકમ'],
  'BALANCE / STATUS': ['शेष / स्थिति', 'બાકી / સ્થિતિ'],
  'REFERENCE': ['संदर्भ', 'સંદર્ભ'],
  'USER': ['उपयोगकर्ता', 'વપરાશકર્તા'],
  'ROLE': ['भूमिका', 'ભૂમિકા'],
  'BRANCH': ['ब्रांच', 'બ્રાન્ચ'],
  'DRIVER': ['ड्राइवर', 'ડ્રાઇવર'],
  'VEHICLE': ['गाड़ी', 'ગાડી'],
  'REMARKS': ['टिप्पणी', 'નોંધ'],
  'RECEIVED FROM': ['से प्राप्त', 'તરફથી મળેલ'],
  'PAID TO': ['को भुगतान', 'ને ચૂકવેલ'],

  // Status Pills
  'In transit': ['रास्ते में', 'રસ્તામાં'],
  'Loading': ['लोडिंग जारी', 'લોડિંગ ચાલુ'],
  'Loaded': ['लोडेड', 'લોડેડ'],
  'Delivered': ['डिलीवर', 'ડિલિવર'],
  'Pending': ['लंबित', 'બાકી'],
  'Pending review': ['समीक्षा लंबित', 'ચકાસણી બાકી'],
  'Verified': ['सत्यापित', 'ચકાસાયેલ'],
  'Paid': ['भुगतान हो गया', 'ચૂકવાયેલ'],
  'Unpaid': ['बकाया', 'ચૂકવવાનું બાકી'],
  'Partially Paid': ['आंशिक भुगतान', 'અંશતઃ ચુકવણી'],
  'Draft': ['ड्राफ्ट', 'ડ્રાફ્ટ'],
  'Sent': ['भेजा गया', 'મોકલેલ'],
  'Accepted': ['स्वीकृत', 'મંજૂર'],
  'Rejected': ['अस्वीकृत', 'નામંજૂર'],
  'Expired': ['समाप्त', 'સમાપ્ત'],
  'Delayed': ['देरी', 'વિલંબ'],
  'Available': ['उपलब्ध', 'ઉપલબ્ધ'],
  'Present': ['उपस्थित', 'હાજર'],
  'Absent': ['अनुपस्थित', 'ગેરહાજર'],
  'Half day': ['आधा दिन', 'અડધો દિવસ'],
  'On Trip': ['ट्रिप पर', 'ટ્રિપ પર'],
  'Dispatched': ['रवाना', 'રવાના'],
  'Truck Assigned': ['गाड़ी तय', 'ગાડી ફાળવેલ'],
  'Billed': ['बिल बन गया', 'બિલ બની ગયું'],
  'Unbilled': ['बिल बाकी', 'બિલ બાકી'],
  'Good': ['सही सलामत', 'સારી સ્થિતિ'],
  'Shortage': ['कमी', 'ઘટ'],
  'Damaged': ['क्षतिग्रस्त', 'નુકસાન'],
  'Confirmed': ['पक्का', 'પાક્કું'],
  'LR Created': ['LR बन गई', 'LR બની ગઈ'],
  'Suspended': ['निलंबित', 'સ્થગિત'],
  'Issued': ['जारी', 'જારી'],
  'Created': ['निर्मित', 'બનાવેલ'],

  // Sub-tabs & Reports
  'Profit & Loss': ['लाभ एवं हानि', 'નફો અને નુકસાન'],
  'LR register': ['LR रजिस्टर', 'LR રજિસ્ટર'],
  'Invoices': ['इनवॉइस', 'ઇન્વોઇસ'],
  'Loading slips': ['लोडिंग स्लिप', 'લોડિંગ સ્લિપ'],
  'GST summary': ['GST सारांश', 'GST સારાંશ'],
  'Generated GST Invoices': ['जारी GST इनवॉइस', 'જારી GST ઇન્વોઇસ'],
  'Payment documents': ['भुगतान दस्तावेज़', 'ચુકવણી દસ્તાવેજો'],
  'Spend Breakdown by Category': ['श्रेणी अनुसार खर्च', 'શ્રેણી મુજબ ખર્ચ'],
  'Staff Directory': ['स्टाफ सूची', 'સ્ટાફ યાદી'],
  'Permissions Matrix': ['अधिकार तालिका', 'અધિકાર કોષ્ટક'],
  'No matching records found.': ['कोई मिलता रिकॉर्ड नहीं मिला।', 'કોઈ મળતો રેકોર્ડ મળ્યો નથી.'],
  'No status values in this list': ['इस सूची में कोई स्थिति मान नहीं', 'આ યાદીમાં કોઈ સ્થિતિ મૂલ્ય નથી'],

  // Auth & Public
  'Sign in': ['लॉग इन करें', 'લોગ ઇન કરો'],
  'Create account': ['खाता बनाएं', 'ખાતું બનાવો'],
  'Back to Home': ['होम पर वापस', 'હોમ પર પાછા'],

  // Placeholders & Tooltips
  'Jump to page, document, or module…': ['बिल्टी, बिल, पार्टी या पेज खोजें…', 'બિલ્ટી, બિલ, પાર્ટી અથવા પેજ શોધો…'],
  'Search workspace': ['कार्यक्षेत्र खोजें', 'કાર્યક્ષેત્ર શોધો'],
  'Search truck, route, driver…': ['गाड़ी, रूट या ड्राइवर खोजें…', 'ગાડી, રૂટ અથવા ડ્રાઇવર શોધો…'],
  'Search driver or truck…': ['ड्राइवर या गाड़ी खोजें…', 'ડ્રાઇવર અથવા ગાડી શોધો…'],
  'Switch color theme': ['रंग थीम बदलें', 'રંગ થીમ બદલો'],
  'Transporter Workflow Guide': ['ट्रांसपोर्टर कार्य गाइड', 'ટ્રાન્સપોર્ટર કાર્ય ગાઇડ'],
  'Open menu': ['मेनू खोलें', 'મેનૂ ખોલો'],
  'Close menu': ['मेनू बंद करें', 'મેનૂ બંધ કરો'],
  'Collapse all': ['सभी समूह बंद करें', 'બધા જૂથ બંધ કરો'],
  'Expand all': ['सभी समूह खोलें', 'બધા જૂથ ખોલો'],
  'Filter menu': ['मेनू खोजें', 'મેનૂ શોધો'],
  'Filter menu…': ['मेनू खोजें…', 'મેનૂ શોધો…'],
  'Main navigation': ['मुख्य मेनू', 'મુખ્ય મેનૂ'],
  'e.g. 120': ['जैसे 120', 'દા.ત. 120'],
  'e.g. 460': ['जैसे 460', 'દા.ત. 460']
}

const originalTextMap = new WeakMap<Text, string>()
const lastWrittenTextMap = new WeakMap<Text, string>()
const originalPlaceholderMap = new WeakMap<HTMLInputElement | HTMLTextAreaElement, string>()
const lastPlaceholderMap = new WeakMap<HTMLInputElement | HTMLTextAreaElement, string>()
const originalTitleMap = new WeakMap<HTMLElement, string>()
const lastTitleMap = new WeakMap<HTMLElement, string>()
const originalAriaMap = new WeakMap<HTMLElement, string>()
const lastAriaMap = new WeakMap<HTMLElement, string>()

function shouldSkip(node: Node): boolean {
  const el = node.parentElement
  if (!el) return true
  if (el.closest('script, style, code, .tw-lang-switch, .blt-lr-no, .id-cell, .tw3d-labels, canvas')) {
    return true
  }
  return false
}

function translateString(raw: string, lang: AppLang): string {
  if (lang === 'en') return raw
  const trimmed = raw.trim()
  if (!trimmed) return raw

  // Skip pure numbers, currency, dates, plates, phone numbers
  if (/^[\d\s₹.,:/\-+%°()→]+$/.test(trimmed)) return raw
  if (/^[A-Z]{2}-\d{2}-[A-Z]{1,2}-\d{4}$/.test(trimmed)) return raw

  const leading = raw.match(/^\s*/)?.[0] ?? ''
  const trailing = raw.match(/\s*$/)?.[0] ?? ''

  // Direct exact match
  const direct = EXACT_PHRASES[trimmed]
  if (direct) {
    return `${leading}${lang === 'hi' ? direct[0] : direct[1]}${trailing}`
  }

  // Handle trailing required asterisk ("Customer *", "LR / Bilty Number *")
  if (trimmed.endsWith(' *')) {
    const baseKey = trimmed.slice(0, -2).trim()
    const base = EXACT_PHRASES[baseKey]
    if (base) {
      return `${leading}${lang === 'hi' ? base[0] : base[1]} *${trailing}`
    }
  }

  // Handle leading "+ " on buttons ("+ New Booking")
  if (trimmed.startsWith('+ ')) {
    const baseKey = trimmed.slice(2).trim()
    const base = EXACT_PHRASES[baseKey]
    if (base) {
      return `${leading}+ ${lang === 'hi' ? base[0] : base[1]}${trailing}`
    }
  }

  // Dynamic patterns
  const greetingMatch = trimmed.match(/^Good morning,\s*(.+)$/)
  if (greetingMatch) {
    return `${leading}${lang === 'hi' ? `सुप्रभात, ${greetingMatch[1]}` : `સુપ્રભાત, ${greetingMatch[1]}`}${trailing}`
  }

  const liveOpsMatch = trimmed.match(/^Live 3D Operations\s*·\s*(.+)$/)
  if (liveOpsMatch) {
    return `${leading}${lang === 'hi' ? `लाइव 3D संचालन · ${liveOpsMatch[1]}` : `લાઇવ 3D કામગીરી · ${liveOpsMatch[1]}`}${trailing}`
  }

  const fyMatch = trimmed.match(/^FY\s+([\d-]+)\s*·\s*Settings$/)
  if (fyMatch) {
    return `${leading}${lang === 'hi' ? `वित्तीय वर्ष ${fyMatch[1]} · सेटिंग्स` : `નાણાકીય વર્ષ ${fyMatch[1]} · સેટિંગ્સ`}${trailing}`
  }

  const driverMeta = trimmed.match(/^Driver:\s*(.+?)\s*·\s*(.+?)\s*·\s*near\s*(.+)$/)
  if (driverMeta) {
    return `${leading}${
      lang === 'hi'
        ? `ड्राइवर: ${driverMeta[1]} · ${driverMeta[2]} · ${driverMeta[3]} के पास`
        : `ડ્રાઇવર: ${driverMeta[1]} · ${driverMeta[2]} · ${driverMeta[3]} પાસે`
    }${trailing}`
  }

  const ewbBanner = trimmed.match(/^⏱\s*E-Way Bill Expiry Watch\s*\((\d+)\s*approaching deadline/)
  if (ewbBanner) {
    return `${leading}${
      lang === 'hi'
        ? `⏱ ई-वे बिल समय-सीमा अलर्ट (${ewbBanner[1]} की अवधि निकट — RTO जुर्माने से बचने हेतु Part-B बढ़ाएं)`
        : `⏱ ઈ-વે બિલ સમયમર્યાદા એલર્ટ (${ewbBanner[1]} ની અવધિ નજીક — RTO દંડથી બચવા Part-B લંબાવો)`
    }${trailing}`
  }

  const expAgo = trimmed.match(/^Expired\s+(\d+)h\s+ago$/)
  if (expAgo) {
    return `${leading}${lang === 'hi' ? `${expAgo[1]} घंटे पहले समाप्त` : `${expAgo[1]} કલાક પહેલા સમાપ્ત`}${trailing}`
  }

  const hrsLeft = trimmed.match(/^(\d+)h\s+left$/)
  if (hrsLeft) {
    return `${leading}${lang === 'hi' ? `${hrsLeft[1]} घंटे शेष` : `${hrsLeft[1]} કલાક બાકી`}${trailing}`
  }

  const unbilledReady = trimmed.match(/^(\d+)\s+LRs ready to convert into GST invoice$/)
  if (unbilledReady) {
    return `${leading}${
      lang === 'hi'
        ? `${unbilledReady[1]} LR GST इनवॉइस बनने के लिए तैयार`
        : `${unbilledReady[1]} LR GST ઇન્વોઇસ બનવા માટે તૈયાર`
    }${trailing}`
  }

  const payPending = trimmed.match(/^₹([\d,]+)\s+pending across invoices$/)
  if (payPending) {
    return `${leading}${
      lang === 'hi'
        ? `इनवॉइस में ₹${payPending[1]} बकाया`
        : `ઇન્વોઇસમાં ₹${payPending[1]} બાકી`
    }${trailing}`
  }

  const podWait = trimmed.match(/^(\d+)\s+delivery slips awaiting stamp$/)
  if (podWait) {
    return `${leading}${
      lang === 'hi'
        ? `${podWait[1]} डिलीवरी स्लिप मुहर/सत्यापन की प्रतीक्षा में`
        : `${podWait[1]} ડિલિવરી સ્લિપ સહી/ચકાસણીની રાહમાં`
    }${trailing}`
  }

  const thnPay = trimmed.match(/^₹([\d,]+)\s+payable on hiring notes$/)
  if (thnPay) {
    return `${leading}${
      lang === 'hi'
        ? `हायरिंग नोट पर ₹${thnPay[1]} देय`
        : `હાયરિંગ નોટ પર ₹${thnPay[1]} ચૂકવવાપાત્ર`
    }${trailing}`
  }

  const showingRec = trimmed.match(/^Showing\s+(\d+)\s+of\s+(\d+)\s+records$/)
  if (showingRec) {
    return `${leading}${
      lang === 'hi'
        ? `${showingRec[2]} में से ${showingRec[1]} रिकॉर्ड दिख रहे हैं`
        : `${showingRec[2]} માંથી ${showingRec[1]} રેકોર્ડ દેખાય છે`
    }${trailing}`
  }

  const ofRec = trimmed.match(/^(\d+)\s+of\s+(\d+)\s+records$/)
  if (ofRec) {
    return `${leading}${
      lang === 'hi'
        ? `${ofRec[2]} में से ${ofRec[1]} रिकॉर्ड`
        : `${ofRec[2]} માંથી ${ofRec[1]} રેકોર્ડ`
    }${trailing}`
  }

  const signedAs = trimmed.match(/^Signed in as\s+(.+)$/)
  if (signedAs) {
    return `${leading}${lang === 'hi' ? `${signedAs[1]} के रूप में लॉग इन` : `${signedAs[1]} તરીકે લોગ ઇન`}${trailing}`
  }

  const searchDynamic = trimmed.match(/^Search\s+(.+?)\.\.\.$/)
  if (searchDynamic) {
    const key = searchDynamic[1]
    const cap = key.charAt(0).toUpperCase() + key.slice(1)
    const match = EXACT_PHRASES[cap] ?? EXACT_PHRASES[key]
    if (match) {
      return `${leading}${lang === 'hi' ? `${match[0]} खोजें...` : `${match[1]} શોધો...`}${trailing}`
    }
    return `${leading}${lang === 'hi' ? `${key} खोजें...` : `${key} શોધો...`}${trailing}`
  }

  const countSuffix = trimmed.match(
    /^(All|All Bilties|Staff Directory|Daily Log|Payroll Settlement Summary|Customers|Transporters|Saved Templates|All Parties)\s*\((\d+)\)$/
  )
  if (countSuffix) {
    const base = EXACT_PHRASES[countSuffix[1]]
    if (base) {
      return `${leading}${lang === 'hi' ? base[0] : base[1]} (${countSuffix[2]})${trailing}`
    }
  }

  return raw
}

function processTextNode(node: Text, lang: AppLang) {
  if (shouldSkip(node)) return
  const current = node.nodeValue ?? ''
  const lastWritten = lastWrittenTextMap.get(node)

  // If React updated this text node to fresh content, refresh our original EN snapshot.
  if (lastWritten === undefined || current !== lastWritten) {
    originalTextMap.set(node, current)
  }

  const orig = originalTextMap.get(node) ?? current
  const next = lang === 'en' ? orig : translateString(orig, lang)
  if (current !== next) {
    node.nodeValue = next
    lastWrittenTextMap.set(node, next)
  }
}

function processAttributes(root: ParentNode, lang: AppLang) {
  const inputs = root.querySelectorAll<HTMLInputElement | HTMLTextAreaElement>('input[placeholder], textarea[placeholder]')
  inputs.forEach((el) => {
    const current = el.placeholder
    const last = lastPlaceholderMap.get(el)
    if (last === undefined || current !== last) {
      originalPlaceholderMap.set(el, current)
    }
    const orig = originalPlaceholderMap.get(el) ?? current
    const next = lang === 'en' ? orig : translateString(orig, lang)
    if (current !== next) {
      el.placeholder = next
      lastPlaceholderMap.set(el, next)
    }
  })

  const titled = root.querySelectorAll<HTMLElement>('[title]')
  titled.forEach((el) => {
    if (el.closest('.tw-lang-switch')) return
    const current = el.getAttribute('title') ?? ''
    if (!current) return
    const last = lastTitleMap.get(el)
    if (last === undefined || current !== last) {
      originalTitleMap.set(el, current)
    }
    const orig = originalTitleMap.get(el) ?? current
    const next = lang === 'en' ? orig : translateString(orig, lang)
    if (current !== next) {
      el.setAttribute('title', next)
      lastTitleMap.set(el, next)
    }
  })

  const labelled = root.querySelectorAll<HTMLElement>('[aria-label]')
  labelled.forEach((el) => {
    if (el.closest('.tw-lang-switch')) return
    const current = el.getAttribute('aria-label') ?? ''
    if (!current) return
    const last = lastAriaMap.get(el)
    if (last === undefined || current !== last) {
      originalAriaMap.set(el, current)
    }
    const orig = originalAriaMap.get(el) ?? current
    const next = lang === 'en' ? orig : translateString(orig, lang)
    if (current !== next) {
      el.setAttribute('aria-label', next)
      lastAriaMap.set(el, next)
    }
  })
}

export function applyFullAppTranslation(lang: AppLang) {
  if (typeof document === 'undefined' || !document.body) return
  document.documentElement.lang = lang

  const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT)
  let current = walker.nextNode()
  while (current) {
    processTextNode(current as Text, lang)
    current = walker.nextNode()
  }
  processAttributes(document.body, lang)
}

export function startTranslationObserver(getLang: () => AppLang): () => void {
  let scheduled = false
  const run = () => {
    scheduled = false
    const lang = getLang()
    if (lang === 'en') return
    applyFullAppTranslation(lang)
  }

  const observer = new MutationObserver(() => {
    if (scheduled || getLang() === 'en') return
    scheduled = true
    window.requestAnimationFrame(run)
  })

  observer.observe(document.body, {
    childList: true,
    subtree: true
  })

  return () => observer.disconnect()
}
