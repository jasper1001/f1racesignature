import { test } from 'node:test'
import assert from 'node:assert/strict'
import { LIVERY_FAQ, faqJsonLd } from './liveryFaq.ts'

test('LIVERY_FAQ: six questions with real answers, never claiming to be official', () => {
  assert.equal(LIVERY_FAQ.length, 6)
  for (const { q, a } of LIVERY_FAQ) {
    assert.ok(q.trim().endsWith('?'), q)
    assert.ok(a.trim().length > 40, q)
    assert.doesNotMatch(`${q} ${a}`, /official/i, q)
  }
})

test('faqJsonLd: FAQPage with the same questions in order', () => {
  const ld = faqJsonLd(LIVERY_FAQ) as { '@type': string; mainEntity: { '@type': string; name: string; acceptedAnswer: { '@type': string; text: string } }[] }
  assert.equal(ld['@type'], 'FAQPage')
  assert.deepEqual(ld.mainEntity.map((e) => e.name), LIVERY_FAQ.map((f) => f.q))
  for (const [i, e] of ld.mainEntity.entries()) {
    assert.equal(e['@type'], 'Question')
    assert.equal(e.acceptedAnswer['@type'], 'Answer')
    assert.equal(e.acceptedAnswer.text, LIVERY_FAQ[i].a)
  }
})
