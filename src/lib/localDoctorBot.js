import { NATURAL_REMEDIES, checkRemedyInteractions } from './naturalRemedies.js'
import { HOSPITALS_DIRECTORY } from './hospitalsDirectory.js'

const EMERGENCY_KEYWORDS = [
  'chest pain',
  'pressure in chest',
  'difficulty breathing',
  'trouble breathing',
  'shortness of breath',
  "can't breathe",
  'cannot breathe',
  'bluish lips',
  'seizure',
  'convulsion',
  'unconscious',
  'unresponsive',
  'heavy bleeding',
  'severe bleeding',
  'coughing blood',
  'vomiting blood',
  'stiff neck',
  'suicid',
  'self-harm',
  'sunken eyes',
  'not waking',
]

function findMatchingRemedies(text) {
  const q = text.toLowerCase()
  return NATURAL_REMEDIES.filter((r) => {
    const shortName = r.name.split('(')[0].trim().toLowerCase()
    const keywords = [
      r.id.replace('-', ' '),
      shortName,
      r.botanicalName.toLowerCase(),
      ...(r.id === 'ors-home' ? ['ors', 'oral rehydration', 'rehydration'] : []),
      ...(r.id === 'raw-honey' ? ['honey'] : []),
      ...(r.id === 'black-seed' ? ['nigella', 'black seed'] : []),
      ...(r.id === 'lemon-water' ? ['lemon'] : []),
    ]
    return keywords.some((k) => k && q.includes(k))
  })
}

function findMentionedMeds(text, profileMeds) {
  const combined = `${text} ${profileMeds || ''}`.toLowerCase()
  const medMatchers = [
    { label: 'Warfarin / Blood thinners', keys: ['warfarin', 'blood thinner', 'anticoagulant', 'heparin', 'rivaroxaban'] },
    { label: 'Aspirin / Clopidogrel', keys: ['aspirin', 'clopidogrel', 'antiplatelet'] },
    { label: 'Ibuprofen / NSAIDs', keys: ['ibuprofen', 'nsaid', 'diclofenac', 'naproxen', 'brufen'] },
    { label: 'Metformin / Insulin (Diabetes)', keys: ['metformin', 'insulin', 'glibenclamide', 'diabetes'] },
    { label: 'Amlodipine / Lisinopril (Blood pressure)', keys: ['amlodipine', 'lisinopril', 'nifedipine', 'losartan', 'blood pressure', 'hypertension'] },
    { label: 'Artemether-Lumefantrine (Antimalarial)', keys: ['coartem', 'artemether', 'lumefantrine', 'antimalarial', 'malaria'] },
    { label: 'Amoxicillin / Antibiotics', keys: ['amoxicillin', 'antibiotic', 'ciprofloxacin', 'azithromycin', 'doxycycline'] },
    { label: 'Omeprazole / Antacids', keys: ['omeprazole', 'antacid', 'pantoprazole'] },
    { label: 'SSRIs / Antidepressants', keys: ['ssri', 'antidepressant', 'fluoxetine', 'sertraline'] },
  ]
  return medMatchers.filter((m) => m.keys.some((k) => combined.includes(k))).map((m) => m.label)
}

function parseBloodPressure(text) {
  const match = text.match(/\b(\d{2,3})\s*\/\s*(\d{2,3})\b/)
  if (!match) return null
  const sys = Number(match[1])
  const dia = Number(match[2])
  if (sys < 60 || sys > 280 || dia < 30 || dia > 180) return null

  let category = 'Normal'
  let urgency = 'Continue routine preventive habits and periodic checks.'
  if (sys >= 180 || dia >= 120) {
    category = 'Hypertensive Crisis (Urgent)'
    urgency = 'Seek immediate same-day hospital or emergency evaluation, especially if you have headache, chest pain, vision changes, or shortness of breath.'
  } else if (sys >= 140 || dia >= 90) {
    category = 'High Blood Pressure (Stage 2 Hypertension range)'
    urgency = 'Rest quietly for 5 minutes and repeat the reading. Book a prompt clinic visit within 1–3 days to review readings and treatment options.'
  } else if (sys >= 130 || dia >= 80) {
    category = 'Elevated / Stage 1 Hypertension range'
    urgency = 'Keep a 7-day morning/evening blood pressure log and discuss it at your next clinic visit.'
  } else if (sys >= 120 && dia < 80) {
    category = 'Elevated'
    urgency = 'Reduce excess dietary salt, stay physically active, and re-check in 1–2 weeks.'
  } else if (sys < 90 || dia < 60) {
    category = 'Low Blood Pressure (Hypotension range)'
    urgency = 'Sit or lie down if dizzy, hydrate steadily, and seek care if fainting, weak, or feverish.'
  }
  return { sys, dia, category, urgency }
}

function findMatchingFacilities(text) {
  const q = text.toLowerCase()
  const locations = [
    'lusaka',
    'ndola',
    'kitwe',
    'livingstone',
    'chipata',
    'kabwe',
    'kasama',
    'solwezi',
    'mansa',
    'mongu',
    'chinsali',
    'mbala',
    'mazabuka',
    'choma',
    'monze',
    'copperbelt',
    'southern',
    'northern',
    'eastern',
    'western',
    'luapula',
    'muchinga',
    'north-western',
    'central',
  ]
  const matchedPlace = locations.find((loc) => q.includes(loc))
  const asksHospital =
    q.includes('hospital') ||
    q.includes('clinic') ||
    q.includes('health center') ||
    q.includes('nearest') ||
    q.includes('where can i go') ||
    Boolean(matchedPlace)

  if (!asksHospital) return []

  let matches = HOSPITALS_DIRECTORY.filter((h) => {
    if (!matchedPlace) return h.emergency24h && h.phone
    return (
      (h.city || '').toLowerCase().includes(matchedPlace) ||
      (h.district || '').toLowerCase().includes(matchedPlace) ||
      (h.province || '').toLowerCase().includes(matchedPlace) ||
      h.name.toLowerCase().includes(matchedPlace)
    )
  })

  // Prioritize curated/direct-phone hospitals
  matches.sort((a, b) => {
    const aScore = (a.phone ? 2 : 0) + (a.type === 'Hospital' ? 1 : 0)
    const bScore = (b.phone ? 2 : 0) + (b.type === 'Hospital' ? 1 : 0)
    return bScore - aScore
  })

  return matches.slice(0, 4)
}

const LOCALIZED_CLOSING = {
  bem: 'Amashiwi mu Chibemba: Nga pali ukukalipa mu cifuba nelyo ukulema umweo, yangufyanyeni ku cipatala (991 / 992 / 112). Pa menshi ya ORS, sanganyeni paketi imo mu lita imo ya menshi ayasuma.',
  nya: 'Chidule m’Chinyanja: Ngati pali kupweteka pachifuwa kapena kuvutika kupuma, pitani kuchipatala msanga (991 / 992 / 112). Kuti mupange ORS, sakanizani paketi imodzi m’lita imodzi ya madzi oyera.',
  toi: 'Mumwaambo wa Chitonga: Kuti muntu kacisa mucamba naa kakatazyigwa kuyooya, kamuya kucibbadela cakufwambaana (991 / 992 / 112). Kuti mupange ORS, sanganya paketi yomwe mu lita yomwe ya maanzi aasalala.',
  loz: 'Mwa Silozi: Haiba mutu unani butuku mwa sifuba kamba kupalelwa kuhoha moya, muye kwa sipatela kapili (991 / 992 / 112). Kwa ORS, mu zwakanye paketi i liñwi mwa lita i liñwi ya mezi a kenile.',
}

export function generateLocalDoctorReply({
  messages = [],
  specialty = 'general_medicine',
  patientProfile = {},
  language = 'en',
}) {
  const lastUserMsg =
    [...messages].reverse().find((m) => m.role === 'user')?.content?.trim() || ''
  const q = lastUserMsg.toLowerCase()
  const ageGroup = patientProfile.ageGroup || 'Adult (18–64)'
  const conditions = patientProfile.knownConditionsOrAllergies || ''
  const profileMeds = patientProfile.currentMedicationsOrRemedies || ''

  const isInfant = ageGroup.toLowerCase().includes('infant')
  const isPregnant = ageGroup.toLowerCase().includes('pregnant')

  const matchedEmergency = EMERGENCY_KEYWORDS.filter((kw) => q.includes(kw))
  const matchedRemedies = findMatchingRemedies(lastUserMsg)
  const mentionedMeds = findMentionedMeds(lastUserMsg, profileMeds)
  const bpReading = parseBloodPressure(lastUserMsg)
  const facilities = findMatchingFacilities(lastUserMsg)

  const sections = []

  // 1. Immediate Emergency Red-Flag Warning
  if (matchedEmergency.length > 0) {
    sections.push(
      `EMERGENCY WARNING — SEEK URGENT CARE NOW\nYour message mentions potential warning sign(s) (${matchedEmergency.join(
        ', '
      )}). Please go to the nearest 24/7 hospital emergency department immediately or call emergency services (991 / 992 / 112). Do not drive yourself if feeling faint or short of breath.`
    )
  }

  // 2. Greeting / Empty general input
  if (!lastUserMsg || /^(hi|hello|hey|good morning|good afternoon|good evening|muli bwanji|mulishani|mwabuka buti|mwaola)\b[!.\s]*$/i.test(lastUserMsg)) {
    const out = [
      `Hello! I am the Sentinel Local Health Chatbot (${ageGroup}). You can ask me about:`,
      `• Symptoms (fever, malaria warning signs, cough, diarrhea, headache, stomach discomfort)\n• Blood pressure readings (e.g., "My BP is 146/92") or ORS hydration mixing\n• Natural remedies & drug interactions (e.g., ginger, moringa, honey, turmeric with blood thinners)\n• Nearby hospitals and clinics across Zambia (e.g., "Hospitals in Ndola or Lusaka")`,
      `To get started, what symptoms or health question can I help organize today?`,
      `Note: This local chatbot provides educational health guidance and does not replace an in-person clinician or emergency care.`,
    ]
    if (LOCALIZED_CLOSING[language]) out.push(LOCALIZED_CLOSING[language])
    return out.join('\n\n')
  }

  // 3. Natural remedies & medication interaction analysis
  if (matchedRemedies.length > 0 || specialty === 'herbal_safety') {
    if (matchedRemedies.length > 0) {
      matchedRemedies.forEach((remedy) => {
        const interactions = checkRemedyInteractions(remedy, mentionedMeds)
        let block = `Natural Remedy Review: ${remedy.name} (${remedy.botanicalName})\n• Evidence level: ${remedy.evidenceLevel}\n• Safe preparation: ${remedy.preparation}\n• Safety & contraindications: ${remedy.safetyWarnings}`
        if (isInfant && remedy.id === 'raw-honey') {
          block += `\n• AGE ALERT (${ageGroup}): Strictly avoid giving honey to any child under 12 months due to infant botulism risk.`
        }
        if (isPregnant) {
          block += `\n• Pregnancy note: Confirm all concentrated herbal extracts with your antenatal clinician before use.`
        }
        if (interactions.length > 0) {
          block += `\n• FLAGGED MEDICATION INTERACTIONS:\n${interactions
            .map((i) => `  - ${i.medication} (${i.severity} risk): ${i.detail}`)
            .join('\n')}`
        } else if (remedy.drugInteractions.length > 0) {
          block += `\n• Watch out if taking: ${remedy.drugInteractions
            .map((i) => `${i.medication} (${i.severity})`)
            .join(', ')}.`
        }
        sections.push(block)
      })
    } else {
      sections.push(
        `Natural Remedy Safety Screening\nShare the specific herb or supplement name (such as ginger, turmeric, moringa, garlic, honey, or ORS) along with any prescription medicines you take. You can also open the Natural Remedies Checker page to screen interactions side-by-side.`
      )
    }
  }

  // 4. Blood pressure reading analysis
  if (bpReading || q.includes('blood pressure') || q.includes('hypertension') || specialty === 'chronic_care') {
    if (bpReading) {
      sections.push(
        `Blood Pressure Reading (${bpReading.sys}/${bpReading.dia} mmHg)\n• Classification: ${bpReading.category}\n• Recommended next step: ${bpReading.urgency}\n• Home check tips: Sit calmly with feet flat and arm supported at heart level for 5 minutes, take 2 readings 1 minute apart, and avoid caffeine/smoking 30 minutes prior.`
      )
    } else if (q.includes('blood pressure') || q.includes('hypertension')) {
      sections.push(
        `Blood Pressure Guidance\n• Share your exact systolic/diastolic reading (e.g., 138/86 mmHg) so I can classify it.\n• Seek urgent hospital care if blood pressure reaches >= 180/120 mmHg or comes with chest pain, severe headache, vision blurring, or weakness.`
      )
    }
  }

  // 5. Fever / Malaria / Infection
  if (q.includes('fever') || q.includes('malaria') || q.includes('chills') || q.includes('temperature') || specialty === 'infectious_disease') {
    sections.push(
      `Fever & Infection Assessment\n• Possible common causes: Viral respiratory infections, malaria (especially with chills, body aches, or headache), typhoid, or urinary/ear infections.\n• Essential next step: Get a malaria Rapid Diagnostic Test (RDT) or clinic check within 24 hours—especially for children, pregnant individuals, or fevers lasting > 2 days.\n• Supportive self-care: Keep well hydrated with clean water or ORS, wear light clothing, and avoid unproven herbal substitutes for antimalarials.\n• Urgent danger signs: Repeated vomiting, inability to drink, severe drowsiness/confusion, yellowing eyes, dark urine, or convulsions.`
    )
    if (isInfant) {
      sections.push(
        `Infant Fever Caution (${ageGroup}): Any fever >= 38.0°C in an infant under 3 months requires immediate same-day hospital evaluation.`
      )
    }
  }

  // 6. Diarrhea / Vomiting / ORS
  if (q.includes('diarrhea') || q.includes('diarrhoea') || q.includes('vomit') || q.includes('dehydrat') || q.includes('ors')) {
    sections.push(
      `Hydration & Diarrhea Care (WHO ORS Protocol)\n• Safe mixing: Dissolve 1 pharmacy ORS packet in the exact clean water volume printed on the sachet (usually 1 liter). In an emergency when packets are unavailable, mix 1 liter of boiled/treated water + 6 level teaspoons sugar + 1/2 level teaspoon salt (never more salt).\n• Dosing rule of thumb: Give small, frequent sips every 2–3 minutes (~75 mL/kg over the first 4 hours for mild–moderate dehydration, plus replacement sips after each loose stool).\n• Clinic warning signs: Blood in stool, high fever, sunken eyes, dry mouth/no tears, persistent vomiting, or extreme lethargy.`
    )
  }

  // 7. Respiratory / Cough / Sore Throat
  if (q.includes('cough') || q.includes('throat') || q.includes('cold') || q.includes('flu') || q.includes('wheez') || q.includes('asthma')) {
    sections.push(
      `Respiratory & Cough Guidance\n• Common causes: Acute viral upper respiratory infection, bronchitis, allergies, asthma flare, or bacterial/TB infection if persistent.\n• Supportive care: Rest, warm fluids (broth, warm water; 1/2–1 tsp honey before sleep only if age > 12 months), and avoid smoke/dust exposure.\n• When to visit a clinic: Shortness of breath, chest pain, high fever, wheezing, or any cough lasting longer than 14 days (prompt TB/chest screening recommended).`
    )
  }

  // 8. Maternal / Antenatal / Pregnancy
  if (q.includes('pregnan') || q.includes('antenatal') || q.includes('baby') || q.includes('postpartum') || isPregnant || specialty === 'maternal_health') {
    sections.push(
      `Maternal & Antenatal Guidance\n• Keep scheduled antenatal clinic visits for blood pressure, hemoglobin, urine protein, and malaria prevention checks.\n• Urgent pregnancy warning signs (go to hospital immediately): Vaginal bleeding, severe persistent headache, blurred vision, sudden face/hand swelling, severe abdominal pain, high fever, or noticeably reduced fetal movements.`
    )
  }

  // 9. Headache / Pain / Stomach / Diabetes / Wellness
  if (q.includes('headache') && !q.includes('fever') && !q.includes('pregnan')) {
    sections.push(
      `Headache Guidance\n• Common causes: Tension, dehydration, eye strain, sinus pressure, blood pressure elevation, or early febrile illness.\n• Supportive care: Hydrate with clean water, rest in a quiet dim room, and check your temperature and blood pressure.\n• Urgent signs: Sudden "thunderclap" severe headache, stiff neck, fever, confusion, weakness, or vision changes.`
    )
  }

  if ((q.includes('stomach') || q.includes('abdom') || q.includes('nausea') || q.includes('ulcer') || q.includes('heartburn')) && !q.includes('diarrhea')) {
    sections.push(
      `Digestive & Abdominal Care\n• Supportive steps: Eat small bland meals, sip fluids steadily, and avoid NSAID painkillers (like ibuprofen/aspirin) on an empty stomach if ulcer/gastritis is suspected.\n• Visit a clinic promptly if pain is severe, localized to the lower right abdomen, persists > 24–48 hours, or is accompanied by fever or persistent vomiting.`
    )
  }

  if (q.includes('diabetes') || q.includes('glucose') || q.includes('sugar')) {
    sections.push(
      `Blood Glucose & Diabetes Care\n• Monitor fasting and post-meal readings alongside hydration and prescribed medications.\n• Seek urgent medical help for very high readings with deep rapid breathing, sweet/fruity breath, or persistent vomiting—or for low blood sugar (< 3.9 mmol/L / 70 mg/dL) with shakiness, sweating, or confusion.`
    )
  }

  // 10. Hospital / Clinic Finder Integration
  if (facilities.length > 0) {
    sections.push(
      `Matching Health Facilities\n${facilities
        .map(
          (f) =>
            `• ${f.name} (${f.type} · ${f.district ? `${f.district}, ` : ''}${f.province} Province)${
              f.phone ? ` — Tel: ${f.phone}` : ''
            }`
        )
        .join('\n')}\nOpen the Hospitals Directory page for GPS pins and full filters across all 2,843 facilities.`
    )
  }

  // 11. General fallback if none of the specific clinical domains fired
  if (sections.length === 0) {
    sections.push(
      `Clinical Symptom Overview\nThank you for sharing: "${lastUserMsg}".\n• To organize clearer guidance locally, let me know:\n  1. How many days this has lasted and whether severity is mild, moderate, or severe\n  2. Whether you have a fever (>= 38.0°C), pain location, cough, or stomach symptoms\n  3. Any current medications, allergies, or nearby district/town if you need hospital contacts\n• For rapid self-checks, you can also open Symptom Triage or Vitals & BMI Tracker inside Health Services.`
    )
  }

  // Add brief patient context acknowledgment if provided
  if (conditions && conditions.toLowerCase() !== 'none reported') {
    sections.push(
      `Patient Context Noted: Age group "${ageGroup}", reported conditions/allergies "${conditions}". Verify new treatments with a pharmacist or clinician.`
    )
  }

  sections.push(
    `Educational guidance only (Local Health Chatbot). Always seek an in-person licensed clinician for diagnosis or call 991 / 992 / 112 in an emergency.`
  )

  if (LOCALIZED_CLOSING[language]) {
    sections.push(LOCALIZED_CLOSING[language])
  }

  return sections.join('\n\n')
}
