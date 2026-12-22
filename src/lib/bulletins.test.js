import test from 'node:test'
import assert from 'node:assert/strict'
import {
  buildBulletinDocument,
  buildBulletinUpdateFields,
  filterBulletins,
} from './bulletins.js'

test('builds a valid outbreak announcement matching Firestore blueprint constraints', () => {
  const doc = buildBulletinDocument(
    {
      post_type: 'outbreak_announcement',
      title: 'Lusaka Cholera Rapid Treatment Update',
      summary: 'Expanded ORS stations and safe water distribution across Kanyama and Chawama.',
      body: 'District health teams have opened five additional Oral Rehydration Points open 24 hours daily. Boil or chlorinate all drinking water.',
      category: 'Cholera',
      severity: 'urgent',
      province: 'Lusaka',
      district: 'Lusaka District',
      action_guidance: 'Boil water before drinking and seek ORS immediately at the nearest clinic if watery diarrhea starts.',
      organization_name: 'Lusaka Provincial Health Office',
    },
    {
      uid: 'inst_uid_123',
      name: 'Dr. Mwape',
      role: 'health_official',
    }
  )

  assert.equal(doc.post_type, 'outbreak_announcement')
  assert.equal(doc.severity, 'urgent')
  assert.equal(doc.status, 'published')
  assert.equal(doc.author_uid, 'inst_uid_123')
  assert.equal(Object.keys(doc).length, 16)
})

test('blocks script injection in announcement or article fields', () => {
  assert.throws(
    () =>
      buildBulletinDocument(
        {
          post_type: 'health_article',
          title: '<script>alert(1)</script>Malaria guide',
          summary: 'Valid summary text here.',
          body: 'Detailed guidance text of at least ten characters.',
          organization_name: 'ZNPHI',
        },
        { uid: 'u1', name: 'Admin', role: 'admin' }
      ),
    /Blocked unsafe script/
  )
})

test('enforces allowed update keys and length checks', () => {
  const updates = buildBulletinUpdateFields({
    status: 'archived',
    title: 'Updated Seasonal Malaria Article',
  })
  assert.equal(updates.status, 'archived')
  assert.equal(updates.title, 'Updated Seasonal Malaria Article')
  assert.ok(updates.updated_at)
})

test('filters published bulletins by type, province, and search query while hiding archived items', () => {
  const list = [
    {
      id: '1',
      post_type: 'outbreak_announcement',
      title: 'Cholera Advisory in Lusaka',
      summary: 'ORS stations active',
      category: 'Cholera',
      province: 'Lusaka',
      organization_name: 'LPHO',
      status: 'published',
      created_at: '2026-04-02T10:00:00.000Z',
    },
    {
      id: '2',
      post_type: 'health_article',
      title: 'Malaria Net Usage Guide',
      summary: 'Sleep under treated mosquito nets',
      category: 'Malaria & Vector Control',
      province: 'All Provinces',
      organization_name: 'ZNPHI',
      status: 'published',
      created_at: '2026-04-03T10:00:00.000Z',
    },
    {
      id: '3',
      post_type: 'outbreak_announcement',
      title: 'Archived Notice',
      summary: 'Old notice',
      category: 'Measles',
      province: 'Copperbelt',
      organization_name: 'MoH',
      status: 'archived',
      created_at: '2026-04-04T10:00:00.000Z',
    },
  ]

  const allActive = filterBulletins(list, { type: 'all', province: 'All Provinces' })
  assert.equal(allActive.length, 2)
  assert.equal(allActive[0].id, '2') // newest first

  const lusakaAlerts = filterBulletins(list, {
    type: 'outbreak_announcement',
    province: 'Lusaka',
    search: 'ors',
  })
  assert.equal(lusakaAlerts.length, 1)
  assert.equal(lusakaAlerts[0].id, '1')

  const copperbeltAll = filterBulletins(list, { type: 'all', province: 'Copperbelt' })
  assert.equal(copperbeltAll.length, 1) // keeps All Provinces national articles, excludes archived
  assert.equal(copperbeltAll[0].id, '2')
})
