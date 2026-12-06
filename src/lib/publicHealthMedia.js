import outreachImg from '../assets/images/zambia_community_outreach_1796428101998.jpg'
import labImg from '../assets/images/znphi_lab_preparedness_1796428100587.jpg'
import hospitalImg from '../assets/images/zambia_district_hospital_1796428100901.jpg'
import posterImg from '../assets/images/iec_health_poster_1796428101227.jpg'
import consultationImg from '../assets/images/clinician_patient_care_1796428102801.jpg'
import remediesImg from '../assets/images/botanical_remedy_prep_1796428101552.jpg'

export const HEALTH_MEDIA_ASSETS = {
  outreach: {
    id: 'outreach',
    src: outreachImg,
    alt: 'Community immunization and outreach clinic station in Zambia with clinicians speaking with families',
    category: 'Outreach & Campaigns',
    figureNumber: 'Fig. 1',
    title: 'Child Health Week & community immunization outreach',
    caption:
      'Community outreach clinic team administering routine immunizations and maternal-child guidance.',
    sourceNote:
      'Editorial illustration · Official field photography & campaign flyers: Ministry of Health Zambia (Facebook Photos & X) and Alamy Zambia Health Archive.',
    aspectClass: 'aspect-video',
  },
  facility: {
    id: 'facility',
    src: hospitalImg,
    alt: 'Modern community mini-hospital and outpatient clinic building with shaded veranda and courtyard in Zambia',
    category: 'Labs & Facilities',
    figureNumber: 'Fig. 2',
    title: 'Community mini-hospital & district outpatient care',
    caption:
      'Single-story community mini-hospital architecture designed for primary care, maternity, and outpatient triage.',
    sourceNote:
      'Editorial illustration · Facility galleries: Built To Care Zambia (Northern Province Mini-Hospitals) & Anthu Omwe Health Center Gallery.',
    aspectClass: 'aspect-[4/3]',
  },
  laboratory: {
    id: 'laboratory',
    src: labImg,
    alt: 'Public health microbiology and diagnostic laboratory team examining samples at stainless steel benches',
    category: 'Labs & Facilities',
    figureNumber: 'Fig. 3',
    title: 'Disease preparedness & diagnostic laboratory teams',
    caption:
      'Public health laboratory scientists performing diagnostic surveillance, pathogen screening, and outbreak readiness.',
    sourceNote:
      'Editorial illustration · Lab & surveillance albums: Zambia National Public Health Institute (ZNPHI) Facebook Photo Albums & Zambart Research Posters Archive.',
    aspectClass: 'aspect-[4/3]',
  },
  iecPosters: {
    id: 'iec-posters',
    src: posterImg,
    alt: 'Printed maternal health, nutrition, breastfeeding, and immunization educational posters and flipcharts on a clinic desk',
    category: 'IEC Posters & Guides',
    figureNumber: 'Fig. 4',
    title: 'IEC posters, flipcharts & community health brochures',
    caption:
      'Printed social and behavior change (SBC) flipcharts and immunization schedules used in clinic counseling.',
    sourceNote:
      'Editorial illustration · Official materials: The Compass for SBC (Child Health Interactive Poster), Zambart, & District Health Offices (Bemba, Nyanja, Tonga IEC materials).',
    aspectClass: 'aspect-[3/4]',
  },
  consultation: {
    id: 'consultation',
    src: consultationImg,
    alt: 'Physician with stethoscope consulting an adult patient with blood pressure monitor in an outpatient clinic room',
    category: 'Clinical & Remedies',
    figureNumber: 'Fig. 5',
    title: 'Outpatient clinical consultation & blood pressure screening',
    caption:
      'Primary care physician reviewing vital signs, chronic care readings, and preventive checkups with a patient.',
    sourceNote:
      'Editorial illustration · Clinical stock & hospital photography: Getty Images (Zambia Hospital Collection) & iStock (Zambia Hospital Collection).',
    aspectClass: 'aspect-[4/3]',
  },
  remedies: {
    id: 'remedies',
    src: remediesImg,
    alt: 'Dried moringa leaves, sliced ginger root, dried hibiscus flowers, ceramic mortar and pestle, and amber apothecary bottles',
    category: 'Clinical & Remedies',
    figureNumber: 'Fig. 6',
    title: 'Botanical preparation & herb-drug safety screening',
    caption:
      'Common regional botanicals (moringa, ginger, hibiscus) evaluated against clinical evidence and medication interactions.',
    sourceNote:
      'Editorial visual · Botanical reference aligned with Sentinel Clinical Herbal Safety Screening & WHO Traditional Medicine monographs.',
    aspectClass: 'aspect-[4/3]',
  },
}

export const HEALTH_GALLERY_ITEMS = [
  HEALTH_MEDIA_ASSETS.outreach,
  HEALTH_MEDIA_ASSETS.facility,
  HEALTH_MEDIA_ASSETS.laboratory,
  HEALTH_MEDIA_ASSETS.consultation,
  HEALTH_MEDIA_ASSETS.iecPosters,
  HEALTH_MEDIA_ASSETS.remedies,
]

export const GALLERY_CATEGORIES = [
  'All media',
  'Outreach & Campaigns',
  'Labs & Facilities',
  'IEC Posters & Guides',
  'Clinical & Remedies',
]

export const PUBLIC_HEALTH_SOURCE_GROUPS = [
  {
    groupTitle: 'Government & Public Health Channels',
    groupSummary:
      'Official national ministries, public health institutes, and community clinic construction galleries documenting frontline health delivery across Zambia.',
    sources: [
      {
        name: 'Ministry of Health Zambia (Facebook Photos & X)',
        coverage: 'Outreach, Vaccination Drives & Campaign Flyers',
        description:
          'Regularly posts high-resolution photography of community outreach, vaccination drives, hospital equipment handovers, and official health campaign flyers including Child Health Week and cholera prevention.',
        url: 'https://www.moh.gov.zm',
        urlLabel: 'moh.gov.zm',
      },
      {
        name: 'Zambia National Public Health Institute (ZNPHI)',
        coverage: 'Facebook Photo Albums · Preparedness & Labs',
        description:
          'Shares photo albums covering disease preparedness training, emergency operations centers, diagnostic laboratory teams, and national public health conferences.',
        url: 'https://www.znphi.co.zm',
        urlLabel: 'znphi.co.zm',
      },
      {
        name: 'Health Facility & Project Galleries',
        coverage: 'Built To Care Zambia & Anthu Omwe Health Center',
        description:
          'Organization project archives documenting local clinic infrastructure, including the Built To Care Zambia Northern Province Gallery (mini-hospitals) and the Anthu Omwe Health Center Gallery.',
        url: null,
        urlLabel: 'Built To Care Zambia / Anthu Omwe Galleries',
      },
    ],
  },
  {
    groupTitle: 'Educational Posters & Research Graphics',
    groupSummary:
      'Downloadable social and behavior change posters, scientific research infographics, and multilingual print IEC materials distributed to clinics.',
    sources: [
      {
        name: 'The Compass for SBC',
        coverage: 'Child Health Interactive Poster & SBC Toolkits',
        description:
          'Hosts downloadable social and behavior change materials developed with the Ministry of Health for community health workers and primary care clinics.',
        url: 'https://thecompassforsbc.org',
        urlLabel: 'thecompassforsbc.org',
      },
      {
        name: 'Zambart Research Posters Archive',
        coverage: 'TB Detection & Reproductive Health Infographics',
        description:
          'Offers downloadable public health infographics, community trial visuals, and scientific conference graphics covering tuberculosis detection and reproductive health.',
        url: 'https://www.zambart.org.zm',
        urlLabel: 'zambart.org.zm',
      },
      {
        name: 'Local Clinics & District Health Offices (DHO)',
        coverage: 'Bemba, Nyanja & Tonga Printed MoH IEC Materials',
        description:
          'Distribute official Ministry of Health Information, Education, and Communication (IEC) print posters on malaria prevention, child nutrition, and safe maternal care in local languages.',
        url: null,
        urlLabel: 'Available via District Health Offices & Rural Health Centers',
      },
    ],
  },
  {
    groupTitle: 'Editorial & Commercial Stock Photography',
    groupSummary:
      'Licensed editorial and commercial photo collections covering Zambian hospital care, community health workers, and clinical hygiene.',
    sources: [
      {
        name: 'Getty Images — Zambia Hospital Stock Photo Collection',
        coverage: 'Editorial Hospital, Clinician & Patient Care',
        description:
          'Editorial photojournalism depicting Zambian hospitals, ward clinicians, diagnostic equipment, and inpatient/outpatient care.',
        url: 'https://www.gettyimages.com/photos/zambia-hospital',
        urlLabel: 'gettyimages.com',
      },
      {
        name: 'Alamy — Zambia Health Archive',
        coverage: 'Royalty-Free & Rights-Managed Clinic Imagery',
        description:
          'Broad photography archive covering community clinics, vaccination outreach, health education, and rural health initiatives across Zambia.',
        url: 'https://www.alamy.com/stock-photo/zambia-health.html',
        urlLabel: 'alamy.com',
      },
      {
        name: 'iStock — Zambia Hospital Collection',
        coverage: 'Commercial Medical & Hygiene Photography',
        description:
          'Commercial stock images of clinical consultations, laboratory settings, maternal health checkups, and infection-prevention hygiene practices.',
        url: 'https://www.istockphoto.com/photos/zambia-hospital',
        urlLabel: 'istockphoto.com',
      },
    ],
  },
]
