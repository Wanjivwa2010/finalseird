import zambiaFacilitiesData from '../data/zambiaFacilities.json'

/**
 * Curated major referral, teaching, specialist, and mission hospitals with verified
 * direct telephone lines, emergency hotlines, emails, and clinical departments.
 */
export const CURATED_REFERRAL_HOSPITALS = [
  {
    id: 'uth-lusaka',
    name: 'University Teaching Hospital (UTH)',
    type: 'Hospital',
    subType: 'National Referral Hospital',
    operator: 'Public / MoH',
    city: 'Lusaka',
    district: 'Lusaka',
    province: 'Lusaka',
    address: 'Nationalist Road, Ridgeway, Lusaka',
    lat: -15.4337,
    lng: 28.3134,
    emergency24h: true,
    phone: '+260 211 251 200',
    emergencyPhone: '991 / +260 211 251 451',
    email: 'info@uth.gov.zm',
    hours: '24 hours (Emergency & Inpatient); Clinics 07:30–16:30',
    services: [
      '24/7 Emergency & Trauma',
      'Internal Medicine',
      'Pediatrics',
      'Obstetrics & Maternity',
      'Infectious Disease',
      'Surgery',
      'Laboratory & Radiology',
      'Pharmacy',
    ],
    notes: 'Primary tertiary referral and teaching hospital with specialized outpatient clinics.',
    source: 'Curated Referral Directory',
  },
  {
    id: 'levy-mwanawasa',
    name: 'Levy Mwanawasa University Teaching Hospital',
    type: 'Hospital',
    subType: 'Teaching Hospital',
    operator: 'Public / MoH',
    city: 'Lusaka',
    district: 'Lusaka',
    province: 'Lusaka',
    address: 'Great East Road, Chainama Hills, Lusaka',
    lat: -15.3887,
    lng: 28.3611,
    emergency24h: true,
    phone: '+260 211 283 801',
    emergencyPhone: '+260 211 283 800',
    email: 'contact@lmuth.gov.zm',
    hours: '24 hours (Emergency); Outpatients 08:00–16:30',
    services: [
      '24/7 Emergency & Trauma',
      'Infectious Disease',
      'Maternity',
      'Cardiology & Chronic Care',
      'Dialysis',
      'Laboratory',
      'Pharmacy',
    ],
    notes: 'Major referral center serving eastern Lusaka and surrounding districts.',
    source: 'Curated Referral Directory',
  },
  {
    id: 'coptic-lusaka',
    name: 'Coptic Hospital Lusaka',
    type: 'Hospital',
    subType: 'Specialist Clinic & Hospital',
    operator: 'Mission / FBO',
    city: 'Lusaka',
    district: 'Lusaka',
    province: 'Lusaka',
    address: 'Manchinchi Road, Northmead, Lusaka',
    lat: -15.3982,
    lng: 28.2998,
    emergency24h: true,
    phone: '+260 211 290 212',
    emergencyPhone: '+260 977 770 885',
    email: 'reception@coptichospital.org.zm',
    hours: '24 hours (Emergency & Urgent Care)',
    services: [
      '24/7 Emergency & Trauma',
      'General Medicine',
      'Pediatrics',
      'Dental & Ophthalmology',
      'Laboratory & Ultrasound',
      'Pharmacy',
    ],
    notes: 'Outpatient and inpatient facility with diagnostics and 24-hour urgent care.',
    source: 'Curated Referral Directory',
  },
  {
    id: 'ndola-teaching',
    name: 'Ndola Teaching Hospital',
    type: 'Hospital',
    subType: 'Referral Hospital',
    operator: 'Public / MoH',
    city: 'Ndola',
    district: 'Ndola',
    province: 'Copperbelt',
    address: 'Broadway & Nkana Road, Ndola',
    lat: -12.9685,
    lng: 28.6368,
    emergency24h: true,
    phone: '+260 212 611 585',
    emergencyPhone: '991 / +260 212 611 588',
    email: 'info@ndolateaching.gov.zm',
    hours: '24 hours (Emergency & Inpatient)',
    services: [
      '24/7 Emergency & Trauma',
      'Internal Medicine',
      'Maternity',
      'Surgery',
      'Infectious Disease',
      'Mental Health',
      'Laboratory',
    ],
    notes: 'Regional referral hospital covering the Copperbelt and northern catchment.',
    source: 'Curated Referral Directory',
  },
  {
    id: 'arthur-davison',
    name: "Arthur Davison Children's Hospital",
    type: 'Hospital',
    subType: 'Specialist Pediatric Hospital',
    operator: 'Public / MoH',
    city: 'Ndola',
    district: 'Ndola',
    province: 'Copperbelt',
    address: 'Chiwanangala Road, Ndola',
    lat: -12.9522,
    lng: 28.6226,
    emergency24h: true,
    phone: '+260 212 640 126',
    emergencyPhone: '+260 212 640 128',
    email: 'pediatrics@adch.gov.zm',
    hours: '24 hours (Pediatric Emergency)',
    services: [
      '24/7 Pediatric Emergency',
      'Childhood Immunizations',
      'Neonatal Care',
      'Pediatric Nutrition',
      'Malaria & Acute Care',
      'Pharmacy',
    ],
    notes: 'Dedicated pediatric referral facility for infants, children, and adolescents.',
    source: 'Curated Referral Directory',
  },
  {
    id: 'kitwe-teaching',
    name: 'Kitwe Teaching Hospital',
    type: 'Hospital',
    subType: 'Teaching Hospital',
    operator: 'Public / MoH',
    city: 'Kitwe',
    district: 'Kitwe',
    province: 'Copperbelt',
    address: 'Kuomboka Drive, Parklands, Kitwe',
    lat: -12.8112,
    lng: 28.2041,
    emergency24h: true,
    phone: '+260 212 224 301',
    emergencyPhone: '+260 212 224 310',
    email: 'admin@kitweteaching.gov.zm',
    hours: '24 hours (Emergency & Wards)',
    services: [
      '24/7 Emergency & Trauma',
      'Maternity',
      'Pediatrics',
      'Chronic Care',
      'Ophthalmology',
      'Laboratory & X-Ray',
    ],
    notes: 'Full-service teaching hospital with emergency trauma and chronic care clinics.',
    source: 'Curated Referral Directory',
  },
  {
    id: 'livingstone-teaching',
    name: 'Livingstone University Teaching Hospital',
    type: 'Hospital',
    subType: 'Teaching Hospital',
    operator: 'Public / MoH',
    city: 'Livingstone',
    district: 'Livingstone',
    province: 'Southern',
    address: 'Akapelwa Street, Livingstone',
    lat: -17.8448,
    lng: 25.8549,
    emergency24h: true,
    phone: '+260 213 320 221',
    emergencyPhone: '+260 213 320 225',
    email: 'info@luth.gov.zm',
    hours: '24 hours (Emergency & Inpatient)',
    services: [
      '24/7 Emergency & Trauma',
      'Infectious Disease',
      'Maternity',
      'Pediatrics',
      'Surgery',
      'Travel & Immunization Clinic',
    ],
    notes: 'Tertiary care and emergency hospital serving Southern Province.',
    source: 'Curated Referral Directory',
  },
  {
    id: 'kabwe-central',
    name: 'Kabwe Central Hospital',
    type: 'Hospital',
    subType: 'General Hospital',
    operator: 'Public / MoH',
    city: 'Kabwe',
    district: 'Kabwe',
    province: 'Central',
    address: 'Independence Avenue, Kabwe',
    lat: -14.4426,
    lng: 28.4451,
    emergency24h: true,
    phone: '+260 215 222 301',
    emergencyPhone: '+260 215 222 309',
    email: 'records@kabwehospital.gov.zm',
    hours: '24 hours (Emergency); Outpatients 07:30–16:00',
    services: [
      '24/7 Emergency & Trauma',
      'General Medicine',
      'Maternity',
      'Pediatrics',
      'TB & Respiratory Clinic',
      'Pharmacy',
    ],
    notes: 'Provincial hospital offering acute care, maternity, and outpatient consultations.',
    source: 'Curated Referral Directory',
  },
  {
    id: 'chipata-central',
    name: 'Chipata Central Hospital',
    type: 'Hospital',
    subType: 'General Hospital',
    operator: 'Public / MoH',
    city: 'Chipata',
    district: 'Chipata',
    province: 'Eastern',
    address: 'Umodzi Highway, Chipata',
    lat: -13.6355,
    lng: 32.6462,
    emergency24h: true,
    phone: '+260 216 221 411',
    emergencyPhone: '+260 216 221 415',
    email: 'helpdesk@chipatacentral.gov.zm',
    hours: '24 hours (Emergency & Inpatient)',
    services: [
      '24/7 Emergency & Trauma',
      'Maternity',
      'Pediatrics',
      'Infectious Disease',
      'Laboratory',
      'Pharmacy',
    ],
    notes: 'Provincial referral center for Eastern Province communities.',
    source: 'Curated Referral Directory',
  },
  {
    id: 'mansa-general',
    name: 'Mansa General Hospital',
    type: 'Hospital',
    subType: 'General Hospital',
    operator: 'Public / MoH',
    city: 'Mansa',
    district: 'Mansa',
    province: 'Luapula',
    address: 'Chitimukulu Road, Mansa',
    lat: -11.1998,
    lng: 28.8943,
    emergency24h: true,
    phone: '+260 212 821 633',
    emergencyPhone: '+260 212 821 635',
    email: 'contact@mansahospital.gov.zm',
    hours: '24 hours (Emergency)',
    services: [
      '24/7 Emergency & Trauma',
      'Malaria & Infectious Disease',
      'Maternity',
      'Pediatrics',
      'Pharmacy',
      'Laboratory',
    ],
    notes: 'Regional general hospital supporting maternal, pediatric, and acute care.',
    source: 'Curated Referral Directory',
  },
  {
    id: 'solwezi-general',
    name: 'Solwezi General Hospital',
    type: 'Hospital',
    subType: 'General Hospital',
    operator: 'Public / MoH',
    city: 'Solwezi',
    district: 'Solwezi',
    province: 'North-Western',
    address: 'Hospital Road, Solwezi',
    lat: -12.1723,
    lng: 26.3951,
    emergency24h: true,
    phone: '+260 218 821 012',
    emergencyPhone: '+260 218 821 015',
    email: 'info@solwezihospital.gov.zm',
    hours: '24 hours (Emergency)',
    services: [
      '24/7 Emergency & Trauma',
      'Internal Medicine',
      'Maternity',
      'Surgery',
      'Laboratory',
      'Pharmacy',
    ],
    notes: 'Main public referral facility for North-Western Province.',
    source: 'Curated Referral Directory',
  },
  {
    id: 'lewanika-general',
    name: 'Lewanika General Hospital',
    type: 'Hospital',
    subType: 'General Hospital',
    operator: 'Public / MoH',
    city: 'Mongu',
    district: 'Mongu',
    province: 'Western',
    address: 'Senanga Road, Mongu',
    lat: -15.2764,
    lng: 23.1486,
    emergency24h: true,
    phone: '+260 217 221 011',
    emergencyPhone: '+260 217 221 018',
    email: 'desk@lewanikahospital.gov.zm',
    hours: '24 hours (Emergency & Inpatient)',
    services: [
      '24/7 Emergency & Trauma',
      'Maternity',
      'Pediatrics',
      'Infectious Disease',
      'Pharmacy',
      'Mental Health',
    ],
    notes: 'Primary regional hospital serving Western Province.',
    source: 'Curated Referral Directory',
  },
  {
    id: 'chinsali-general',
    name: 'Chinsali General Hospital',
    type: 'Hospital',
    subType: 'General Hospital',
    operator: 'Public / MoH',
    city: 'Chinsali',
    district: 'Chinsali',
    province: 'Muchinga',
    address: 'Great North Road Spur, Chinsali',
    lat: -10.5453,
    lng: 32.0751,
    emergency24h: true,
    phone: '+260 214 565 112',
    emergencyPhone: '+260 214 565 119',
    email: 'info@chinsalihospital.gov.zm',
    hours: '24 hours (Emergency); Outpatients 08:00–16:00',
    services: [
      '24/7 Emergency & Trauma',
      'Maternity',
      'Pediatrics',
      'General Medicine',
      'Pharmacy',
    ],
    notes: 'Regional general hospital serving Muchinga Province.',
    source: 'Curated Referral Directory',
  },
  {
    id: 'st-francis-katete',
    name: "St. Francis' Hospital Katete",
    type: 'Hospital',
    subType: 'Mission Hospital',
    operator: 'Mission / FBO',
    city: 'Katete',
    district: 'Katete',
    province: 'Eastern',
    address: 'Private Bag 11, Katete',
    lat: -14.0604,
    lng: 32.0544,
    emergency24h: true,
    phone: '+260 216 252 344',
    emergencyPhone: '+260 216 252 345',
    email: 'info@saintfrancishospital.net',
    hours: '24 hours (Emergency & Wards)',
    services: [
      '24/7 Emergency & Trauma',
      'Surgery',
      'Maternity',
      'Pediatrics',
      'Eye Clinic',
      'Laboratory',
    ],
    notes: 'Long-standing mission referral hospital with surgical and maternal care.',
    source: 'Curated Referral Directory',
  },
  {
    id: 'monze-mission',
    name: 'Monze Mission Hospital',
    type: 'Hospital',
    subType: 'Mission Hospital',
    operator: 'Mission / FBO',
    city: 'Monze',
    district: 'Monze',
    province: 'Southern',
    address: 'Great North Road, Monze',
    lat: -16.2833,
    lng: 27.4792,
    emergency24h: true,
    phone: '+260 213 250 171',
    emergencyPhone: '+260 213 250 175',
    email: 'office@monzehospital.org',
    hours: '24 hours (Emergency & Inpatient)',
    services: [
      '24/7 Emergency & Trauma',
      'Maternity',
      'Pediatrics',
      'Chronic Care',
      'Community Health',
      'Pharmacy',
    ],
    notes: 'District referral and nursing training hospital in Southern Province.',
    source: 'Curated Referral Directory',
  },
  {
    id: 'lusaka-trust',
    name: 'Lusaka Trust Hospital',
    type: 'Hospital',
    subType: 'Private Hospital',
    operator: 'Private',
    city: 'Lusaka',
    district: 'Lusaka',
    province: 'Lusaka',
    address: 'Nsumbu Road, Woodlands, Lusaka',
    lat: -15.4257,
    lng: 28.3164,
    emergency24h: true,
    phone: '+260 211 253 481',
    emergencyPhone: '+260 977 770 111',
    email: 'care@lusakatrusthospital.com',
    hours: '24 hours (Emergency & Diagnostics)',
    services: [
      '24/7 Emergency & Trauma',
      'General Medicine',
      'Cardiology & Chronic Care',
      'Surgery',
      'Laboratory & Imaging',
      'Pharmacy',
    ],
    notes: 'Private acute care and outpatient specialist hospital in Woodlands.',
    source: 'Curated Referral Directory',
  },
]

function normalizeName(s) {
  return String(s || '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, ' ')
    .trim()
}

function defaultServicesForType(type, speciality) {
  const base = []
  if (speciality) base.push(speciality)
  if (type === 'Hospital') {
    return [...base, 'Inpatient & Acute Care', 'Maternity', 'General Medicine', 'Pharmacy']
  }
  if (type === 'Clinic / Health Centre') {
    return [...base, 'Primary Outpatient Care', 'Maternal & Child Health', 'Malaria Testing']
  }
  if (type === 'Health Post') {
    return [...base, 'Community Primary Care', 'Immunizations', 'First Aid']
  }
  if (type === 'Pharmacy') {
    return [...base, 'Dispensing Pharmacy', 'ORS & Essential Medicines']
  }
  return [...base, 'Specialist Care']
}

const curatedNames = new Set(CURATED_REFERRAL_HOSPITALS.map((h) => normalizeName(h.name)))

const importedFacilities = zambiaFacilitiesData
  .filter((item) => {
    const n = normalizeName(item.name)
    if (curatedNames.has(n)) return false
    // Avoid overlapping curated hospitals within ~500m with shared prefix
    for (const c of CURATED_REFERRAL_HOSPITALS) {
      if (
        Math.abs(c.lat - item.lat) < 0.005 &&
        Math.abs(c.lng - item.lng) < 0.005 &&
        (n.includes(normalizeName(c.name).split(' ')[0]) ||
          normalizeName(c.name).includes(n.split(' ')[0]))
      ) {
        return false
      }
    }
    return true
  })
  .map((item) => ({
    ...item,
    subType: item.speciality || item.type,
    city: item.city || item.district || item.province,
    address: item.address || `${item.district ? `${item.district}, ` : ''}${item.province} Province`,
    emergency24h: Boolean(item.emergency24h),
    emergencyPhone: '991 / 992 / 112 (National Emergency)',
    hours: item.hours || (item.emergency24h ? '24 hours (Reported emergency access)' : 'Standard clinic hours'),
    services: defaultServicesForType(item.type, item.speciality),
    notes: `${item.type} mapped via ${item.source}.${
      item.beds ? ` Beds: ${item.beds}.` : ''
    }${item.electricity ? ` Electricity: ${item.electricity}.` : ''}${
      item.water ? ` Water: ${item.water}.` : ''
    }`,
  }))

export const HOSPITALS_DIRECTORY = [...CURATED_REFERRAL_HOSPITALS, ...importedFacilities]

export const HOSPITAL_PROVINCES = Array.from(
  new Set(HOSPITALS_DIRECTORY.map((h) => h.province))
).sort()

export const FACILITY_TYPES = [
  'Hospital',
  'Clinic / Health Centre',
  'Health Post',
  'Pharmacy',
  'Specialist / Lab',
]

export const OPERATOR_TYPES = ['Public / MoH', 'Mission / FBO', 'Private']

export const DATASET_SOURCES = [
  {
    name: 'Zambia Healthsites (HDX)',
    url: 'https://data.humdata.org/dataset/zambia-healthsites',
    description:
      'Operating hospitals, clinics, and health posts with GPS coordinates, operator attributes, beds, electricity, water, and emergency status.',
  },
  {
    name: 'Health Facilities of Zambia — HOTOSM (HDX)',
    url: 'https://data.humdata.org/dataset/hotosm_zmb_health_facilities',
    description:
      '1,825+ OpenStreetMap-derived health facilities across all 10 provinces with district boundaries and facility classifications.',
  },
  {
    name: 'WHO Sub-Saharan Africa Master Health Facility List',
    url: 'https://data.humdata.org/dataset/health-facilities-in-sub-saharan-africa',
    description:
      'Official government-sourced geocoded public & mission facilities across 50 countries filtered for Zambia.',
  },
  {
    name: 'Ministry of Health — Zambia 360 Data Access Portal',
    url: 'https://z360dasp.moh.gov.zm',
    description:
      'Official Ministry of Health data warehouse connected to SmartCare Pro and the Zambia Master Facility List CodeSystem.',
  },
]
