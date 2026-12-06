/**
 * Evidence-informed natural remedies & herbal medicine safety reference.
 * Supports condition lookup, safety warnings, contraindications, and drug interaction screening.
 */

export const COMMON_MEDICATIONS = [
  'Warfarin / Blood thinners',
  'Aspirin / Clopidogrel',
  'Ibuprofen / NSAIDs',
  'Metformin / Insulin (Diabetes)',
  'Amlodipine / Lisinopril (Blood pressure)',
  'Artemether-Lumefantrine (Antimalarial)',
  'Amoxicillin / Antibiotics',
  'Omeprazole / Antacids',
  'SSRIs / Antidepressants',
]

export const NATURAL_REMEDIES = [
  {
    id: 'ginger',
    name: 'Ginger',
    botanicalName: 'Zingiber officinale',
    category: 'Digestive & Anti-nausea',
    evidenceLevel: 'Strong clinical evidence',
    supportedConditions: [
      'Nausea & morning sickness',
      'Motion sickness',
      'Mild indigestion & bloating',
      'Osteoarthritis joint discomfort',
    ],
    activeCompounds: 'Gingerols, shogaols, zingerone',
    preparation:
      'Steep 1–2 g of freshly sliced root (about 1–2 thin coins) in hot water for 10 minutes as tea, or consume standardized root powder capsules (250–1,000 mg/day).',
    safetyWarnings:
      'May cause mild heartburn or stomach upset in high doses. Use caution prior to scheduled surgery due to mild antiplatelet effects.',
    contraindications: [
      'Active bleeding disorders',
      'Gallstone disease (consult clinician first)',
      'Upcoming surgery within 7 days',
    ],
    drugInteractions: [
      {
        medication: 'Warfarin / Blood thinners',
        severity: 'Moderate',
        detail: 'High doses may increase bleeding risk alongside anticoagulants.',
      },
      {
        medication: 'Aspirin / Clopidogrel',
        severity: 'Moderate',
        detail: 'Additive antiplatelet activity; monitor for easy bruising.',
      },
      {
        medication: 'Metformin / Insulin (Diabetes)',
        severity: 'Low',
        detail: 'Concentrated extracts may slightly lower blood glucose.',
      },
    ],
  },
  {
    id: 'ors-home',
    name: 'Oral Rehydration Solution (ORS)',
    botanicalName: 'WHO Glucose–Electrolyte Formula',
    category: 'Hydration & Diarrheal Care',
    evidenceLevel: 'Strong clinical evidence',
    supportedConditions: [
      'Mild to moderate dehydration',
      'Acute watery diarrhea',
      'Heat exhaustion fluid loss',
      'Vomiting recovery',
    ],
    activeCompounds: 'Sodium chloride, glucose (or sucrose), clean potable water',
    preparation:
      'Prefer pharmacy ORS packets mixed in exact clean water volume. Emergency home formula: 1 liter clean boiled/treated water + 6 level teaspoons sugar + 1/2 level teaspoon salt, stirred until dissolved.',
    safetyWarnings:
      'Never exceed 1/2 teaspoon salt per liter—excess salt is dangerous, especially for infants and young children. Seek urgent hospital care if unable to drink, lethargic, or passing bloody stool.',
    contraindications: [
      'Severe dehydration with shock or inability to swallow (requires IV fluids)',
      'Kidney failure requiring strict fluid/sodium restriction',
    ],
    drugInteractions: [],
  },
  {
    id: 'raw-honey',
    name: 'Honey (Soothing Cough & Throat)',
    botanicalName: 'Mel (Natural Apis mellifera honey)',
    category: 'Respiratory & Throat',
    evidenceLevel: 'Strong clinical evidence',
    supportedConditions: [
      'Acute nighttime cough (children > 1 year & adults)',
      'Sore throat irritation',
      'Minor superficial wound dressing (medical-grade)',
    ],
    activeCompounds: 'Fructose/glucose, polyphenols, hydrogen peroxide trace enzymes',
    preparation:
      'Take 1/2 to 1 teaspoon (2.5–5 mL) before bedtime or stirred into warm water or lemon tea for cough soothing.',
    safetyWarnings:
      'STRICTLY FORBIDDEN for infants under 12 months of age due to infant botulism spore risk.',
    contraindications: [
      'Infants under 12 months old (botulism risk)',
      'Uncontrolled diabetes (counts toward carbohydrate intake)',
    ],
    drugInteractions: [
      {
        medication: 'Metformin / Insulin (Diabetes)',
        severity: 'Low',
        detail: 'Natural sugars can raise blood glucose levels; factor into meal dosing.',
      },
    ],
  },
  {
    id: 'turmeric',
    name: 'Turmeric / Curcumin',
    botanicalName: 'Curcuma longa',
    category: 'Anti-inflammatory',
    evidenceLevel: 'Moderate clinical evidence',
    supportedConditions: [
      'Mild joint stiffness & osteoarthritis',
      'General inflammatory discomfort',
      'Digestive support',
    ],
    activeCompounds: 'Curcuminoids (curcumin, demethoxycurcumin)',
    preparation:
      'Culinary use in warm meals (paired with black pepper to improve absorption) or standardized extract 500 mg once or twice daily with food.',
    safetyWarnings:
      'High-dose supplements (distinct from normal food seasoning) may irritate the stomach or worsen acid reflux and gallbladder colic.',
    contraindications: [
      'Bile duct obstruction or gallstones',
      'Pregnancy (high-dose supplements only; culinary spice amounts are safe)',
      'Iron-deficiency anemia (high doses may reduce iron absorption)',
    ],
    drugInteractions: [
      {
        medication: 'Warfarin / Blood thinners',
        severity: 'High',
        detail: 'Curcumin concentrates can potentiate anticoagulation and increase bleeding risk.',
      },
      {
        medication: 'Aspirin / Clopidogrel',
        severity: 'Moderate',
        detail: 'May enhance antiplatelet effects.',
      },
      {
        medication: 'Ibuprofen / NSAIDs',
        severity: 'Moderate',
        detail: 'Combined stomach irritation or bleeding risk with frequent NSAID use.',
      },
    ],
  },
  {
    id: 'peppermint',
    name: 'Peppermint',
    botanicalName: 'Mentha piperita',
    category: 'Digestive & Tension Relief',
    evidenceLevel: 'Strong clinical evidence',
    supportedConditions: [
      'Irritable bowel cramping & abdominal spasms',
      'Tension headaches (diluted topical oil on temples)',
      'Mild nasal stuffiness (steam)',
    ],
    activeCompounds: 'Menthol, menthone, rosmarinic acid',
    preparation:
      'Brew 1–2 teaspoons dried peppermint leaves in hot water for 5–10 minutes; for IBS cramps, enteric-coated peppermint oil capsules are used.',
    safetyWarnings:
      'Peppermint relaxes the lower esophageal sphincter and can worsen acid reflux / GERD. Never apply pure essential oil near infants’ noses or faces (risk of bronchospasm).',
    contraindications: [
      'Severe acid reflux / GERD or hiatal hernia',
      'Infants and toddlers (essential oil inhalation hazard)',
    ],
    drugInteractions: [
      {
        medication: 'Omeprazole / Antacids',
        severity: 'Moderate',
        detail: 'Antacids can prematurely dissolve enteric-coated peppermint capsules, causing heartburn.',
      },
    ],
  },
  {
    id: 'moringa',
    name: 'Moringa Leaf',
    botanicalName: 'Moringa oleifera',
    category: 'Nutritional & Metabolic Support',
    evidenceLevel: 'Moderate clinical evidence',
    supportedConditions: [
      'Dietary micronutrient supplementation (iron, vitamin A, vitamin C)',
      'Post-illness nutritional recovery',
      'Mild dietary glycemic support',
    ],
    activeCompounds: 'Isothiocyanates, quercetin, chlorogenic acid, plant micronutrients',
    preparation:
      'Cook fresh leaves as a vegetable or stir 1 teaspoon (2–4 g) dried leaf powder into porridge, soups, or smoothies. Avoid root/bark extracts.',
    safetyWarnings:
      'Use LEAVES only. Moringa root and root bark contain toxic alkaloids (spirochin) that can cause uterine contractions or neurotoxicity and must be avoided, especially in pregnancy.',
    contraindications: [
      'Pregnancy (avoid root/bark/concentrated extracts completely)',
      'Hypothyroidism on levothyroxine (monitor thyroid levels if taking large extracts)',
    ],
    drugInteractions: [
      {
        medication: 'Metformin / Insulin (Diabetes)',
        severity: 'Moderate',
        detail: 'May additively lower blood sugar; monitor glucose for hypoglycemia.',
      },
      {
        medication: 'Amlodipine / Lisinopril (Blood pressure)',
        severity: 'Low',
        detail: 'Concentrated extracts may have mild blood-pressure lowering effects.',
      },
    ],
  },
  {
    id: 'garlic',
    name: 'Garlic',
    botanicalName: 'Allium sativum',
    category: 'Cardiovascular & Immune',
    evidenceLevel: 'Moderate clinical evidence',
    supportedConditions: [
      'Mild blood pressure & lipid support (adjunct to medical care)',
      'Upper respiratory cold duration support',
    ],
    activeCompounds: 'Allicin, S-allyl cysteine, organosulfur compounds',
    preparation:
      'Crush fresh cloves and let sit 10 minutes before light cooking, or use aged garlic extract supplements per label.',
    safetyWarnings:
      'Raw garlic in excess can irritate the stomach lining and cause reflux. Stop concentrated supplements 7–10 days before surgery.',
    contraindications: ['Pre-operative period (7–10 days before surgery)', 'Active gastric ulcers'],
    drugInteractions: [
      {
        medication: 'Warfarin / Blood thinners',
        severity: 'High',
        detail: 'Garlic supplements significantly increase bleeding risk with anticoagulants.',
      },
      {
        medication: 'Aspirin / Clopidogrel',
        severity: 'Moderate',
        detail: 'Additive platelet inhibition.',
      },
      {
        medication: 'Amlodipine / Lisinopril (Blood pressure)',
        severity: 'Low',
        detail: 'May slightly amplify blood pressure lowering.',
      },
    ],
  },
  {
    id: 'chamomile',
    name: 'Chamomile',
    botanicalName: 'Matricaria chamomilla',
    category: 'Sleep, Stress & Digestive',
    evidenceLevel: 'Moderate clinical evidence',
    supportedConditions: [
      'Mild insomnia & evening wind-down',
      'Mild anxiety & restlessness',
      'Mild stomach cramping',
    ],
    activeCompounds: 'Apigenin, bisabolol, chamazulene',
    preparation:
      'Steep 2–3 g dried flowers in covered hot water for 5–10 minutes 30–45 minutes before sleep.',
    safetyWarnings:
      'Individuals allergic to ragweed, chrysanthemums, marigolds, or daisies may experience allergic reactions.',
    contraindications: ['Known Asteraceae / ragweed family allergy'],
    drugInteractions: [
      {
        medication: 'Warfarin / Blood thinners',
        severity: 'Moderate',
        detail: 'Contains trace coumarin compounds; high intake may interact with warfarin.',
      },
      {
        medication: 'SSRIs / Antidepressants',
        severity: 'Low',
        detail: 'Theoretical additive drowsiness with sedating medications.',
      },
    ],
  },
  {
    id: 'aloe-vera',
    name: 'Aloe Vera (Topical Gel)',
    botanicalName: 'Aloe barbadensis miller',
    category: 'Skin & Minor Burns',
    evidenceLevel: 'Moderate clinical evidence',
    supportedConditions: [
      'Mild first-degree sunburns & minor kitchen burns',
      'Dry or mildly irritated skin',
    ],
    activeCompounds: 'Acemannan polysaccharides, glycoproteins, salicylic compounds',
    preparation:
      'Apply clear inner leaf gel topically to clean, cooled minor burns or intact irritated skin 2–3 times daily. Wash off yellow latex sap completely.',
    safetyWarnings:
      'Distinguish topical clear gel from oral aloe latex! Oral aloe latex is a harsh stimulant laxative linked to electrolyte loss and kidney injury.',
    contraindications: [
      'Oral aloe latex in pregnancy, children, or inflammatory bowel disease',
      'Deep burns, blisters, or infected open wounds (seek medical care)',
    ],
    drugInteractions: [
      {
        medication: 'Metformin / Insulin (Diabetes)',
        severity: 'Moderate',
        detail: 'Oral aloe gel products may lower blood glucose unexpectedly.',
      },
    ],
  },
  {
    id: 'eucalyptus-steam',
    name: 'Eucalyptus Steam Inhalation',
    botanicalName: 'Eucalyptus globulus',
    category: 'Respiratory Congestion',
    evidenceLevel: 'Preliminary / traditional evidence',
    supportedConditions: [
      'Nasal and sinus congestion relief',
      'Mucus loosening during common colds',
    ],
    activeCompounds: '1,8-cineole (eucalyptol)',
    preparation:
      'Use a safe bowl of warm (not boiling) water with 1–2 drops eucalyptus oil or fresh crushed leaves, keeping face at least 30 cm away and eyes closed. Never ingest eucalyptus oil.',
    safetyWarnings:
      'Keep hot water away from children to prevent scald burns. Pure eucalyptus oil is toxic if swallowed and can trigger asthma bronchospasm in sensitive individuals.',
    contraindications: [
      'Asthma (strong vapors may trigger wheezing)',
      'Children under 6 years (scald and airway spasm risk)',
      'Oral ingestion (poisonous)',
    ],
    drugInteractions: [],
  },
  {
    id: 'hibiscus',
    name: 'Hibiscus Tea (Roselle)',
    botanicalName: 'Hibiscus sabdariffa',
    category: 'Cardiovascular Support',
    evidenceLevel: 'Moderate clinical evidence',
    supportedConditions: [
      'Mild blood pressure support alongside lifestyle care',
      'Antioxidant hydration',
    ],
    activeCompounds: 'Anthocyanins, hibiscus acid, polyphenols',
    preparation:
      'Steep 1.5–3 g dried calyces in hot water for 5–10 minutes, up to 1–2 cups daily.',
    safetyWarnings:
      'Monitor blood pressure if already taking antihypertensives. Avoid high doses during pregnancy.',
    contraindications: ['Hypotension (low blood pressure)', 'Pregnancy (high-concentration extracts)'],
    drugInteractions: [
      {
        medication: 'Amlodipine / Lisinopril (Blood pressure)',
        severity: 'Moderate',
        detail: 'May additively lower blood pressure; check readings regularly.',
      },
      {
        medication: 'Artemether-Lumefantrine (Antimalarial)',
        severity: 'Moderate',
        detail: 'High doses may alter liver enzyme clearance or chloroquine-class kinetics; keep separate.',
      },
    ],
  },
  {
    id: 'artemisia-annua',
    name: 'Sweet Wormwood Tea (Artemisia)',
    botanicalName: 'Artemisia annua',
    category: 'Critical Safety Advisory',
    evidenceLevel: 'Caution — medical supervision required',
    supportedConditions: [
      'Historically studied botanical source of artemisinin (NOT a standalone malaria cure)',
    ],
    activeCompounds: 'Artemisinin (highly variable in whole-plant teas), flavonoids',
    preparation:
      'Do NOT use homemade Artemisia tea to treat or prevent malaria. Whole-plant teas deliver sub-therapeutic, inconsistent doses that fail to clear parasites and drive drug resistance.',
    safetyWarnings:
      'CRITICAL WARNING: Confirmed or suspected malaria is life-threatening and MUST be diagnosed with an RDT/microscopy and treated with prescribed Artemisinin-based Combination Therapy (ACT) such as Artemether-Lumefantrine.',
    contraindications: [
      'Self-treatment of suspected malaria (medical emergency risk)',
      'Pregnancy and breastfeeding',
      'Children with fever (requires immediate clinic evaluation)',
    ],
    drugInteractions: [
      {
        medication: 'Artemether-Lumefantrine (Antimalarial)',
        severity: 'High',
        detail: 'Do not substitute or combine unstandardized herbal teas with prescribed ACT regimens without physician oversight.',
      },
      {
        medication: 'Warfarin / Blood thinners',
        severity: 'Moderate',
        detail: 'Potential hepatic enzyme interactions altering blood thinner levels.',
      },
    ],
  },
]

export const REMEDY_CATEGORIES = Array.from(
  new Set(NATURAL_REMEDIES.map((r) => r.category))
).sort()

/**
 * Checks selected remedy against one or more user medications and returns matching warnings.
 */
export function checkRemedyInteractions(remedy, selectedMeds = []) {
  if (!remedy || !selectedMeds.length) return []
  return remedy.drugInteractions.filter((item) =>
    selectedMeds.some(
      (med) =>
        item.medication.toLowerCase() === med.toLowerCase() ||
        item.medication.toLowerCase().includes(med.toLowerCase())
    )
  )
}
