import { jsPDF } from 'jspdf'

export function exportSitRepPdf({
  simulation = null,
  fieldReports = [],
  districtComparisons = [],
  author = 'Public Health Officer',
}) {
  const doc = new jsPDF({ unit: 'pt', format: 'a4' })
  let y = 48
  const pageWidth = doc.internal.pageSize.getWidth()
  const margin = 44
  const maxWidth = pageWidth - margin * 2

  const addLine = (text, opts = {}) => {
    const { size = 10, bold = false, color = [15, 23, 20], gap = 6 } = opts
    doc.setFont('helvetica', bold ? 'bold' : 'normal')
    doc.setFontSize(size)
    doc.setTextColor(...color)
    const lines = doc.splitTextToSize(String(text), maxWidth)
    lines.forEach((line) => {
      if (y > 780) {
        doc.addPage()
        y = 48
      }
      doc.text(line, margin, y)
      y += size * 1.35
    })
    y += gap
  }

  // Header
  addLine('SENTINEL — PUBLIC HEALTH SITUATION REPORT (SITREP)', {
    size: 14,
    bold: true,
    color: [4, 120, 87],
    gap: 2,
  })
  addLine(
    `Generated: ${new Date().toLocaleString()} · Prepared by: ${author}`,
    { size: 9, color: [74, 88, 82], gap: 12 }
  )

  // Simulation Section
  if (simulation) {
    addLine('1. Active Outbreak Forecast Projection', { size: 12, bold: true, gap: 4 })
    addLine(
      `Location: ${simulation.location} | Disease: ${simulation.disease} | Population N: ${Number(
        simulation.population
      ).toLocaleString()}`,
      { size: 10, gap: 2 }
    )
    addLine(
      `Basic R0: ${Number(simulation.r0).toFixed(2)} | Peak Day: Day ${
        simulation.peak_day
      } | Peak Active Infected: ${Number(
        simulation.peak_infected
      ).toLocaleString()} | Total Infected: ${Number(
        simulation.total_infected
      ).toLocaleString()} | Estimated Fatalities: ${Number(
        simulation.total_deaths
      ).toLocaleString()}`,
      { size: 10, gap: 10 }
    )
  }

  // Multi-District Comparison Section
  if (districtComparisons.length > 0) {
    addLine('2. Multi-District Comparison & Demand Estimate', {
      size: 12,
      bold: true,
      gap: 4,
    })
    districtComparisons.forEach((d) => {
      addLine(
        `• ${d.district} (${d.province}): Pop ${d.population.toLocaleString()} · Peak Active ${d.peakInfected.toLocaleString()} (Day ${
          d.peakDay
        }) · Est. Bed Demand ${d.bedDemand.toLocaleString()} · Mapped Facilities ${
          d.facilityCount
        }`,
        { size: 9.5, gap: 3 }
      )
    })
    y += 8
  }

  // Field Outbreak Incident Reports
  addLine('3. District Field Incident Log', { size: 12, bold: true, gap: 4 })
  if (fieldReports.length === 0) {
    addLine('No active district field incident reports recorded in this session.', {
      size: 9.5,
      color: [74, 88, 82],
    })
  } else {
    fieldReports.slice(0, 15).forEach((rep) => {
      addLine(
        `• ${rep.district} (${rep.province}) — ${rep.disease} [${rep.severity}] at ${rep.facilityName}`,
        { size: 10, bold: true, gap: 1 }
      )
      addLine(
        `  Suspected: ${rep.suspectedCases} | Hospitalized: ${rep.hospitalized} | Deaths: ${
          rep.deaths
        } | Reported: ${new Date(rep.reportedAt).toLocaleDateString()}`,
        { size: 9, color: [74, 88, 82], gap: 1 }
      )
      if (rep.notes) {
        addLine(`  Notes: ${rep.notes}`, { size: 9, gap: 5 })
      }
    })
  }

  doc.save(`Sentinel_SitRep_${new Date().toISOString().slice(0, 10)}.pdf`)
}

export function exportVisitSummaryPdf({
  member,
  vitals = [],
  triage = [],
  meds = [],
  vaultCount = 0,
  qrDataUrl = null,
  qrMode = 'url',
}) {
  const doc = new jsPDF({ unit: 'pt', format: 'a4' })
  let y = 48
  const pageWidth = doc.internal.pageSize.getWidth()
  const margin = 44
  const maxWidth = pageWidth - margin * 2

  const addLine = (text, opts = {}) => {
    const { size = 10, bold = false, color = [15, 23, 20], gap = 6 } = opts
    doc.setFont('helvetica', bold ? 'bold' : 'normal')
    doc.setFontSize(size)
    doc.setTextColor(...color)
    const lines = doc.splitTextToSize(String(text), maxWidth)
    lines.forEach((line) => {
      if (y > 780) {
        doc.addPage()
        y = 48
      }
      doc.text(line, margin, y)
      y += size * 1.35
    })
    y += gap
  }

  addLine('SENTINEL — PATIENT CLINIC VISIT SUMMARY', {
    size: 14,
    bold: true,
    color: [31, 61, 43],
    gap: 2,
  })
  addLine(`Printed: ${new Date().toLocaleString()}`, {
    size: 9,
    color: [74, 88, 82],
    gap: 10,
  })

  addLine('Patient Profile', { size: 12, bold: true, gap: 3 })
  addLine(
    `Name: ${member?.name || 'Primary Member'} (${member?.relation || 'Self'}) · Age Group: ${
      member?.ageGroup || 'Adult'
    } · Blood Group: ${member?.bloodGroup || 'Unknown'} · Allergies: ${
      member?.allergies || 'None recorded'
    }`,
    { size: 10, gap: 10 }
  )

  addLine('Recent Vital Signs', { size: 12, bold: true, gap: 3 })
  if (vitals.length === 0) {
    addLine('No vital logs saved yet.', { size: 9.5, color: [74, 88, 82] })
  } else {
    vitals.slice(0, 5).forEach((v) => {
      addLine(`• ${v.title} — ${v.summary} (${new Date(v.created_at).toLocaleDateString()})`, {
        size: 9.5,
        gap: 3,
      })
    })
  }
  y += 6

  addLine('Active Medications & Immunizations', { size: 12, bold: true, gap: 3 })
  if (meds.length === 0) {
    addLine('No medications or vaccines listed.', { size: 9.5, color: [74, 88, 82] })
  } else {
    meds.slice(0, 8).forEach((m) => {
      addLine(`• ${m.title} (${m.summary})`, { size: 9.5, gap: 3 })
    })
  }
  y += 6

  addLine('Recent Symptom Triage Checks', { size: 12, bold: true, gap: 3 })
  if (triage.length === 0) {
    addLine('No recent triage entries.', { size: 9.5, color: [74, 88, 82] })
  } else {
    triage.slice(0, 4).forEach((tr) => {
      addLine(`• ${tr.title} — ${tr.summary}`, { size: 9.5, gap: 3 })
    })
  }

  addLine(`Attached Prescription / Lab Vault Records on Device: ${vaultCount}`, {
    size: 9,
    color: [74, 88, 82],
    gap: 10,
  })

  if (qrDataUrl) {
    if (y > 650) {
      doc.addPage()
      y = 48
    }
    try {
      doc.setDrawColor(220, 227, 223)
      doc.roundedRect(margin, y, maxWidth, 108, 6, 6)
      doc.addImage(qrDataUrl, 'PNG', margin + 12, y + 10, 88, 88)
      doc.setFont('helvetica', 'bold')
      doc.setFontSize(10)
      doc.setTextColor(31, 61, 43)
      doc.text(
        qrMode === 'url' ? 'Clinic Scan Webpage Link (QR)' : 'Offline Clinic Scan Summary (QR)',
        margin + 114,
        y + 32
      )
      doc.setFont('helvetica', 'normal')
      doc.setFontSize(8.5)
      doc.setTextColor(74, 88, 82)
      const qrNote = doc.splitTextToSize(
        qrMode === 'url'
          ? 'Scanning online opens the Sentinel clinic summary webpage with vitals, allergies, and active medications.'
          : 'Contains concise offline patient name, blood group, allergies, latest blood pressure reading, and active medications as plain text.',
        maxWidth - 130
      )
      doc.text(qrNote, margin + 114, y + 48)
    } catch {
      // ignore QR draw failure if malformed image
    }
  }

  doc.save(`Sentinel_Visit_Summary_${(member?.name || 'Patient').replace(/\s+/g, '_')}.pdf`)
}

export function exportScenarioComparisonPdf({
  baseline,
  intervention,
  author = 'Public Health Officer',
  baselineLabel = 'Baseline (No added intervention)',
  interventionLabel = 'Intervention Scenario',
}) {
  if (!baseline || !intervention) return
  const doc = new jsPDF({ unit: 'pt', format: 'a4' })
  let y = 48
  const pageWidth = doc.internal.pageSize.getWidth()
  const margin = 44
  const maxWidth = pageWidth - margin * 2

  const addLine = (text, opts = {}) => {
    const { size = 10, bold = false, color = [15, 23, 20], gap = 6 } = opts
    doc.setFont('helvetica', bold ? 'bold' : 'normal')
    doc.setFontSize(size)
    doc.setTextColor(...color)
    const lines = doc.splitTextToSize(String(text), maxWidth)
    lines.forEach((line) => {
      if (y > 780) {
        doc.addPage()
        y = 48
      }
      doc.text(line, margin, y)
      y += size * 1.35
    })
    y += gap
  }

  addLine('SENTINEL — OUTBREAK SCENARIO COMPARISON BRIEF', {
    size: 14,
    bold: true,
    color: [4, 120, 87],
    gap: 2,
  })
  addLine(`Generated: ${new Date().toLocaleString()} · Prepared by: ${author}`, {
    size: 9,
    color: [74, 88, 82],
    gap: 12,
  })

  addLine(`Location: ${baseline.location} | Disease: ${baseline.disease} | Population: ${Number(baseline.population).toLocaleString()}`, {
    size: 10,
    bold: true,
    gap: 10,
  })

  const peakDiff = Math.round(baseline.peak_infected - intervention.peak_infected)
  const peakPct = baseline.peak_infected > 0 ? ((peakDiff / baseline.peak_infected) * 100).toFixed(1) : '0.0'
  const deathDiff = Math.round(baseline.total_deaths - intervention.total_deaths)
  const bedA = Math.round(baseline.peak_infected * 0.08)
  const bedB = Math.round(intervention.peak_infected * 0.08)

  addLine('1. Side-by-Side Projection Summary', { size: 12, bold: true, gap: 4 })
  addLine(`• ${baselineLabel}`, { size: 10, bold: true, gap: 1 })
  addLine(
    `  R0: ${Number(baseline.r0).toFixed(2)} | Peak Active: ${Math.round(baseline.peak_infected).toLocaleString()} (Day ${baseline.peak_day}) | Est. Acute Beds: ${bedA.toLocaleString()} | Total Infected: ${Math.round(baseline.total_infected).toLocaleString()} | Fatalities: ${Math.round(baseline.total_deaths).toLocaleString()}`,
    { size: 9.5, gap: 6 }
  )

  addLine(`• ${interventionLabel}`, { size: 10, bold: true, gap: 1 })
  addLine(
    `  R0: ${Number(intervention.r0).toFixed(2)} | Peak Active: ${Math.round(intervention.peak_infected).toLocaleString()} (Day ${intervention.peak_day}) | Est. Acute Beds: ${bedB.toLocaleString()} | Total Infected: ${Math.round(intervention.total_infected).toLocaleString()} | Fatalities: ${Math.round(intervention.total_deaths).toLocaleString()}`,
    { size: 9.5, gap: 10 }
  )

  addLine('2. Projected Impact Delta (Baseline vs Intervention)', { size: 12, bold: true, gap: 4 })
  addLine(`• Peak active case reduction: ${peakDiff.toLocaleString()} cases (${peakPct}%)`, { size: 10, gap: 2 })
  addLine(`• Estimated acute bed demand reduction (8% assumption): ${(bedA - bedB).toLocaleString()} beds`, { size: 10, gap: 2 })
  addLine(`• Projected lives saved / fatalities averted: ${deathDiff.toLocaleString()}`, { size: 10, gap: 10 })

  addLine('Note: Projections are produced by Sentinel\'s adaptive predictive epidemiological model for planning and readiness comparisons. Pair estimates with verified district surveillance data.', {
    size: 8.5,
    color: [74, 88, 82],
    gap: 4,
  })

  doc.save(`Sentinel_Scenario_Brief_${new Date().toISOString().slice(0, 10)}.pdf`)
}

