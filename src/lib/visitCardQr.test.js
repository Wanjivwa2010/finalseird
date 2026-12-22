import test from 'node:test'
import assert from 'node:assert/strict'
import {
  buildCompactVisitCardPayload,
  buildVisitCardWebUrl,
  decodeVisitCardFromUrl,
  encodeBase64UrlUtf8,
  formatVisitCardPlainText,
  resolveQrPayload,
} from './visitCardQr.js'

test('round-trips compact clinic visit card cleanly via URL fragment', () => {
  const payload = buildCompactVisitCardPayload({
    member: {
      name: 'Bwalya Banda',
      relation: 'Child (Under-5)',
      ageGroup: 'Infant / Toddler (0–4 yrs)',
      bloodGroup: 'O+',
      allergies: 'Penicillin',
      under5Vaccines: ['bcg', 'opv1', 'penta1'],
    },
    vitals: [{ title: 'BP 112/72', summary: 'Normal pulse 88 bpm', created_at: '2026-04-01' }],
    meds: [{ title: 'Coartem', summary: 'Twice daily after meals' }],
    triage: [{ title: 'Mild Fever', summary: 'Monitor hydration', created_at: '2026-04-01' }],
    vaultCount: 2,
    epiTotal: 14,
    preparedDate: '2026-04-02',
  })

  const url = buildVisitCardWebUrl(payload, 'https://sentinel.example')
  assert.ok(url.startsWith('https://sentinel.example/visit-card#d='))
  const hash = url.slice(url.indexOf('#'))

  const decoded = decodeVisitCardFromUrl({ hash })
  assert.equal(decoded.status, 'ok')
  assert.equal(decoded.data.n, 'Bwalya Banda')
  assert.equal(decoded.data.b, 'O+')
  assert.equal(decoded.data.al, 'Penicillin')
  assert.equal(decoded.data.vc, 3)
  assert.equal(decoded.data.vi.length, 1)
  assert.equal(decoded.data.md[0].t, 'Coartem')
})

test('strips XSS/script injection and prototype keys when decoding untrusted URL hash', () => {
  const malicious = {
    n: '<script>alert(1)</script>Chanda Mulenga',
    r: 'Self',
    b: 'A+',
    al: '<img src=x onerror=alert(2)>Sulfa allergy',
    __proto__: { polluted: true },
    constructor: { hacked: true },
    vi: [{ t: '<svg onload=alert(3)>BP', s: 'javascript:alert(4) 120/80' }],
  }
  const token = encodeBase64UrlUtf8(JSON.stringify(malicious))
  const decoded = decodeVisitCardFromUrl({ hash: `#d=${token}` })

  assert.equal(decoded.status, 'ok')
  assert.equal(decoded.data.n, 'Chanda Mulenga')
  assert.ok(!decoded.data.al.includes('<img'))
  assert.ok(!decoded.data.al.includes('onerror'))
  assert.equal(Object.prototype.hasOwnProperty.call(decoded.data, '__proto__'), false)
  assert.equal({}.polluted, undefined)
  assert.ok(!decoded.data.vi[0].s.toLowerCase().includes('javascript:'))
})

test('resolveQrPayload directs to webpage when online and falls back to plain text when offline', () => {
  const payload = buildCompactVisitCardPayload({
    member: { name: 'Mwansa Phiri', bloodGroup: 'B+' },
    preparedDate: '2026-04-02',
  })

  const onlineRes = resolveQrPayload({
    payload,
    isOnline: true,
    modePreference: 'auto',
    origin: 'https://sentinel.health',
  })
  assert.equal(onlineRes.effectiveMode, 'url')
  assert.ok(onlineRes.qrValue.startsWith('https://sentinel.health/visit-card#d='))

  const offlineRes = resolveQrPayload({
    payload,
    isOnline: false,
    modePreference: 'auto',
    origin: 'https://sentinel.health',
  })
  assert.equal(offlineRes.effectiveMode, 'text')
  assert.ok(offlineRes.qrValue.startsWith('SENTINEL CLINIC CARD\n'))
  assert.ok(offlineRes.qrValue.includes('Name: Mwansa Phiri (Self)'))

  // Manual override works even while online
  const forcedOffline = resolveQrPayload({
    payload,
    isOnline: true,
    modePreference: 'text',
    origin: 'https://sentinel.health',
  })
  assert.equal(forcedOffline.effectiveMode, 'text')
  assert.equal(forcedOffline.qrValue, formatVisitCardPlainText(payload))
})

test('decodeVisitCardFromUrl handles empty and malformed payloads safely', () => {
  assert.equal(decodeVisitCardFromUrl({ hash: '' }).status, 'empty')
  const invalid = decodeVisitCardFromUrl({ hash: '#d=!!!not-valid-base64!!!' })
  assert.equal(invalid.status, 'invalid')
  assert.equal(invalid.data, null)
})
