/**
 * Utility to generate and trigger download of CSV data in browser
 */
export function downloadCsvFile(content: string, filename: string): void {
  const blob = new Blob([content], { type: 'text/csv;charset=utf-8;' })
  const url = URL.createObjectURL(blob)
  const link = document.createElement('a')
  link.setAttribute('href', url)
  link.setAttribute('download', filename)
  link.style.visibility = 'hidden'
  document.body.appendChild(link)
  link.click()
  document.body.removeChild(link)
  URL.revokeObjectURL(url)
}

export function generateSeirdCsv(
  simulation: any,
  meta?: { location?: string; modelName?: string }
): string {
  if (!simulation) return ''

  const headers = [
    'Day',
    'Susceptible',
    'Exposed',
    'Infectious',
    'Recovered',
    'Deceased',
    'Effective_R',
    'Effective_Beta',
    'New_Infections',
    'New_Deaths',
  ]

  const metadata = [
    `# Sentinel Outbreak Forecast Simulation Export`,
    `# Location: ${meta?.location || 'District Outbreak'}`,
    `# Model: ${meta?.modelName || 'Adaptive Predictive Epidemiological Model'}`,
    `# Basic R0: ${simulation.basicR0 ? simulation.basicR0.toFixed(3) : 'N/A'}`,
    `# Peak Day: Day ${simulation.peakDay || 0}`,
    `# Peak Active Infections: ${Math.round(simulation.peakInfected || 0)}`,
    `# Total Outbreak Deaths: ${Math.round(simulation.totalDeaths || 0)}`,
    `# Case Fatality Rate: ${(simulation.caseFatalityRatePercent || 0).toFixed(2)}%`,
    `# Export Date: ${new Date().toISOString()}`,
    '',
  ]

  const rows = (simulation.dailyStates || simulation.timeline || []).map((step: any) => [
    step.day ?? step.t,
    Math.round(step.S ?? 0),
    Math.round(step.E ?? 0),
    Math.round(step.I ?? 0),
    Math.round(step.R ?? 0),
    Math.round(step.D ?? 0),
    step.rEffective != null ? Number(step.rEffective).toFixed(3) : 'N/A',
    step.betaEffective != null ? Number(step.betaEffective).toFixed(4) : 'N/A',
    step.newInfections != null ? Math.round(step.newInfections) : 0,
    step.newDeaths != null ? Math.round(step.newDeaths) : 0,
  ])

  return metadata.join('\n') + headers.join(',') + '\n' + rows.map((r: any) => r.join(',')).join('\n')
}

export function formatSimulationToCsv(result: any): string {
  return generateSeirdCsv(result)
}
