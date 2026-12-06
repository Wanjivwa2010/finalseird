/**
 * Reference campuses and districts with approximate physical footprint area (m²),
 * used to quickly populate campus area inputs in the SEIRD simulator.
 *
 * NOTE: These areas are working estimates for epidemiological modeling purposes.
 */
export const INSTITUTIONS = [
  // Lusaka Province
  { name: 'Munali Boys Secondary School', province: 'Lusaka', areaM2: 70000 },
  { name: 'Munali Girls Secondary School', province: 'Lusaka', areaM2: 65000 },
  { name: 'David Kaunda Technical Secondary School', province: 'Lusaka', areaM2: 68000 },
  { name: 'Kabulonga Boys Secondary School', province: 'Lusaka', areaM2: 62000 },
  { name: 'Kabulonga Girls Secondary School', province: 'Lusaka', areaM2: 59000 },
  { name: 'Chalimbana Secondary School', province: 'Lusaka', areaM2: 90000 },
  { name: 'Matero Boys Secondary School', province: 'Lusaka', areaM2: 28000 },
  { name: 'Libala Secondary School', province: 'Lusaka', areaM2: 25000 },

  // Copperbelt Province
  { name: 'Kitwe Boys Secondary School', province: 'Copperbelt', areaM2: 60000 },
  { name: 'Kitwe Girls Secondary School', province: 'Copperbelt', areaM2: 55000 },
  { name: 'Ndola Girls Technical Secondary School', province: 'Copperbelt', areaM2: 58000 },
  { name: 'Mufulira Secondary School', province: 'Copperbelt', areaM2: 42000 },
  { name: 'Chililabombwe Secondary School', province: 'Copperbelt', areaM2: 36000 },
  { name: 'Kalulushi Day Secondary School', province: 'Copperbelt', areaM2: 21000 },
  { name: 'Luanshya Boys Secondary School', province: 'Copperbelt', areaM2: 44000 },

  // Northern & Muchinga Provinces
  { name: 'Mungwi Day Secondary School', province: 'Northern', areaM2: 22000 },
  { name: 'Mbala Day Secondary School', province: 'Northern', areaM2: 26000 },
  { name: 'Chinsali Boarding Secondary School', province: 'Muchinga', areaM2: 40000 },
  { name: 'Isoka Boys Secondary School', province: 'Muchinga', areaM2: 38000 },
  { name: 'Mpika Day Secondary School', province: 'Muchinga', areaM2: 24000 },

  // Southern Province
  { name: 'Livingstone Secondary School', province: 'Southern', areaM2: 46000 },
  { name: 'Choma Secondary School', province: 'Southern', areaM2: 40000 },
  { name: 'Mazabuka Secondary School', province: 'Southern', areaM2: 38000 },
  { name: 'Monze Boys Secondary School', province: 'Southern', areaM2: 44000 },
  { name: 'Kalomo Secondary School', province: 'Southern', areaM2: 32000 },

  // Central Province
  { name: 'Kabwe Boys Secondary School', province: 'Central', areaM2: 50000 },
  { name: 'Kabwe Girls Secondary School', province: 'Central', areaM2: 47000 },
  { name: 'Mkushi Day Secondary School', province: 'Central', areaM2: 24000 },
  { name: 'Kapiri Mposhi Secondary School', province: 'Central', areaM2: 29000 },

  // Eastern Province
  { name: 'Chipata Secondary School', province: 'Eastern', areaM2: 42000 },
  { name: 'Katete Day Secondary School', province: 'Eastern', areaM2: 23000 },
  { name: 'Petauke Boarding Secondary School', province: 'Eastern', areaM2: 40000 },
  { name: 'Lundazi Secondary School', province: 'Eastern', areaM2: 31000 },

  // Western Province
  { name: 'Mongu Secondary School', province: 'Western', areaM2: 41000 },
  { name: 'Sefula Secondary School', province: 'Western', areaM2: 36000 },
  { name: 'Kaoma Secondary School', province: 'Western', areaM2: 28000 },
  { name: 'Senanga Secondary School', province: 'Western', areaM2: 25000 },

  // North-Western & Luapula Provinces
  { name: 'Solwezi Secondary School', province: 'North-Western', areaM2: 39000 },
  { name: 'Mwinilunga Boarding Secondary School', province: 'North-Western', areaM2: 34000 },
  { name: 'Mansa Secondary School', province: 'Luapula', areaM2: 37000 },
  { name: 'Samfya Secondary School', province: 'Luapula', areaM2: 26000 },

  // Higher education / large campuses
  { name: 'University of Zambia (UNZA), Lusaka', province: 'Lusaka', areaM2: 1700000 },
  { name: 'Copperbelt University, Kitwe', province: 'Copperbelt', areaM2: 900000 },
  { name: 'Mulungushi University, Kabwe', province: 'Central', areaM2: 650000 },
]

/** Case-insensitive substring search across name and province. */
export function searchInstitutions(query) {
  const q = query.trim().toLowerCase()
  if (!q) return INSTITUTIONS
  return INSTITUTIONS.filter(
    (i) => i.name.toLowerCase().includes(q) || i.province.toLowerCase().includes(q)
  )
}
