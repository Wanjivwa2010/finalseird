import React, { createContext, useContext, useState, useEffect } from 'react'

export const LANGUAGES = [
  { code: 'en', label: 'English', native: 'English' },
  { code: 'bem', label: 'Bemba', native: 'Ichibemba' },
  { code: 'nya', label: 'Nyanja', native: 'Chinyanja' },
  { code: 'toi', label: 'Tonga', native: 'Chitonga' },
  { code: 'loz', label: 'Lozi', native: 'Silozi' },
]

const TRANSLATIONS = {
  en: {
    nav_doctor: 'AI Doctor',
    nav_services: 'Health services',
    nav_hospitals: 'Hospitals',
    nav_remedies: 'Remedies',
    nav_simulate: 'Simulator',
    nav_map: 'Spatial map',
    nav_history: 'History',
    hero_title: 'Clear personal E-Health care and institutional outbreak intelligence.',
    hero_subtitle:
      'Consult the local health chatbot offline or online, manage family vitals and Under-5 immunizations, locate 2,843 Zambian hospitals, and screen natural remedies safely.',
    cta_doctor: 'Consult AI Doctor',
    cta_services: 'Open health services',
    cta_hospitals: 'Find hospitals',
    cta_simulator: 'Open SEIRD simulator',
    emergency_banner:
      'Emergency warning: If someone has chest pain, trouble breathing, seizures, heavy bleeding, or unconsciousness, go to the nearest hospital or call 991 / 992 / 112 immediately.',
    ors_title: 'WHO ORS mixing guide',
    ors_note:
      'Dissolve 1 ORS packet in 1 liter of clean boiled or treated water. Give small frequent sips every 2–3 minutes.',
    offline_ready: 'Offline clinic cache ready',
    doctor_subtitle:
      'Ask symptom questions, check blood pressure readings, and screen medications or natural remedies.',
  },
  bem: {
    nav_doctor: 'Dokota wa AI',
    nav_services: 'Imilimo ya Umutende',
    nav_hospitals: 'Ifipatala',
    nav_remedies: 'Umuti wa Fimenwa',
    nav_simulate: 'Ifya Kulinganya',
    nav_map: 'Mapa ya Fipatala',
    nav_history: 'Ilyashi',
    hero_title: 'Ukusunga umutende wa lupwa no kufwailisha kwa malwele mu Zambia.',
    hero_subtitle:
      'Lanshanyeni na Dokota wa pa foni nangu tapali intaneti, sungileni amashiwi ya bumi bwa bana, kabili moneni ifipatala 2,843 mu Zambia.',
    cta_doctor: 'Lanshanyeni na Dokota',
    cta_services: 'Isuleni Umutende',
    cta_hospitals: 'Fwayeni Ifipatala',
    cta_simulator: 'Isuleni SEIRD Simulator',
    emergency_banner:
      'Ukusoka kwa bwangu: Nga pali ukukalipa mu cifuba, ukulema umweo, ukupena, nelyo ukusuma kwa mulopa, yangufyanyeni ku cipatala nelyo tumineni 991 / 992 / 112.',
    ors_title: 'Ukupanga amenshi ya ORS',
    ors_note:
      'Sanganyeni paketi imo iya ORS mu lita imo ya menshi ayapya kabili ayasuma. Peeleni panono panono cila maminiti 2–3.',
    offline_ready: 'Ifipatala fyasungwa pa foni (Offline)',
    doctor_subtitle:
      'Ipusheni pa malwele, pimeniko BP, no kumona nga umuti wa fimenwa uleumfwana ne miti ya ku cipatala.',
  },
  nya: {
    nav_doctor: 'Dokotala wa AI',
    nav_services: 'Zaumoyo',
    nav_hospitals: 'Zipatala',
    nav_remedies: 'Mankhwala Achilengedwe',
    nav_simulate: 'Kuyesa kwa Matenda',
    nav_map: 'Mapu ya Dera',
    nav_history: 'Mbiri',
    hero_title: 'Chisamaliro chaumoyo cha banja ndi kudziwa za matenda m’Zambia.',
    hero_subtitle:
      'Funsani Dokotala wathu pa foni ngakhale popanda intaneti, sungani zolemba za ana ochepera zaka 5, ndi kupeza zipatala 2,843 ku Zambia.',
    cta_doctor: 'Funsani Dokotala',
    cta_services: 'Tsegulani Zaumoyo',
    cta_hospitals: 'Pezani Zipatala',
    cta_simulator: 'Tsegulani SEIRD Simulator',
    emergency_banner:
      'Chenjezo lachangu: Ngati munthu akupweteka pachifuwa, akuvutika kupuma, kukomoka, kapena kutaya magazi kwambiri, pitani kuchipatala msanga kapena imbani 991 / 992 / 112.',
    ors_title: 'Kusakaniza madzi a ORS',
    ors_note:
      'Sakanizani paketi imodzi ya ORS m’lita imodzi ya madzi ophikidwa ndi oyera. Perekani pang’ono pang’ono mphindi 2–3 zilizonse.',
    offline_ready: 'Zipatala zasungidwa pa foni (Offline)',
    doctor_subtitle:
      'Funsani za matenda, onani muyeso wa BP, ndi kuonetsetsa ngati mankhwala achilengedwe alibe vuto ndi mankhwala ena.',
  },
  toi: {
    nav_doctor: 'Musilisi wa AI',
    nav_services: 'Zya Buumi',
    nav_hospitals: 'Zibbadela',
    nav_remedies: 'Misamu ya Cisiko',
    nav_simulate: 'Kulinganya Malwazi',
    nav_map: 'Mmapu',
    nav_history: 'Zyakale',
    hero_title: 'Kulanganya buumi bwamukwasyi akulangilila malwazi mu Zambia.',
    hero_subtitle:
      'Ambaula a Musilisi wa pa fooni nokuba kuti taakwe intaneti, lemba zya bana basyoonto, alimwi ujane zibbadela zili 2,843 mu Zambia.',
    cta_doctor: 'Ambaula a Musilisi',
    cta_services: 'Jula Zya Buumi',
    cta_hospitals: 'Yanda Zibbadela',
    cta_simulator: 'Jula SEIRD Simulator',
    emergency_banner:
      'Cenjezyo lyakufwambaana: Kuti muntu kacisa mucamba, kakatazyigwa kuyooya, naa kazwa bulowa bunji, kamuya kucibbadela cakufwambaana naa mutume 991 / 992 / 112.',
    ors_title: 'Mbotukonzya kupanga ORS',
    ors_note:
      'Sanganya paketi yomwe ya ORS mu lita yomwe ya maanzi aabila aasalala. Amupe kasyoonto-kasyoonto maminiti obilo naa otatwe aali oonse.',
    offline_ready: 'Zibbadela ziliko nokuba kuti taakwe intaneti',
    doctor_subtitle:
      'Buzya zya malwazi, langa BP, alimwi ulange naa misamu ya cisiko ilayendelana amisamu ya kucibbadela.',
  },
  loz: {
    nav_doctor: 'Dokota wa AI',
    nav_services: 'Za Bupilo',
    nav_hospitals: 'Lipatela',
    nav_remedies: 'Milyani ya Sizo',
    nav_simulate: 'Lipatisiso za Matuku',
    nav_map: 'Mapa',
    nav_history: 'Litaba za Kale',
    hero_title: 'Pabalelo ya bupilo bwa lubasi ni kuziba za matuku mwa Zambia.',
    hero_subtitle:
      'Mu ambole ni Dokota wa fa luwaile nihaiba kusina intaneti, mu buluke litaba za bana, ni kufumana lipatela ze 2,843 mwa Zambia.',
    cta_doctor: 'Mu ambole ni Dokota',
    cta_services: 'Mu kwalule Za Bupilo',
    cta_hospitals: 'Mu bate Lipatela',
    cta_simulator: 'Mu kwalule SEIRD Simulator',
    emergency_banner:
      'Temuso ya kapili: Haiba mutu unani butuku mwa sifuba, kupalelwa kuhoha moya, kamba kuloba mali a mañata, muye kwa sipatela kapili kamba mu lize 991 / 992 / 112.',
    ors_title: 'Mo i zwakanyezwa ORS',
    ors_note:
      'Mu zwakanye paketi i liñwi ya ORS mwa lita i liñwi ya mezi a bilisizwe ni a kenile. Mu fe hanyinyani-hanyinyani mwa mizuzu ye 2–3.',
    offline_ready: 'Lipatela li bulukilwe fa luwaile (Offline)',
    doctor_subtitle:
      'Mu buze za matuku, mu tatube BP, ni kubona haiba milyani ya sizo i lumelelana ni milyani ya kwa sipatela.',
  },
}

const LanguageContext = createContext(null)
const STORAGE_KEY = 'sentinel_language_v1'

export function LanguageProvider({ children }) {
  const [lang, setLangState] = useState(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEY)
      if (saved && TRANSLATIONS[saved]) return saved
    } catch {
      // ignore storage errors
    }
    return 'en'
  })

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, lang)
      document.documentElement.lang = lang === 'en' ? 'en' : lang
    } catch {
      // ignore storage errors
    }
  }, [lang])

  const setLang = (code) => {
    if (TRANSLATIONS[code]) setLangState(code)
  }

  const t = (key) => TRANSLATIONS[lang]?.[key] ?? TRANSLATIONS.en[key] ?? key

  return (
    <LanguageContext.Provider value={{ lang, setLang, t, languages: LANGUAGES }}>
      {children}
    </LanguageContext.Provider>
  )
}

export function useLanguage() {
  const ctx = useContext(LanguageContext)
  if (!ctx) throw new Error('useLanguage must be used within a LanguageProvider')
  return ctx
}
