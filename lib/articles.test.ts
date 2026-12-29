import { test } from 'node:test'
import assert from 'node:assert/strict'
import { ARTICLES, getArticle } from './articles.ts'

test('article slugs are unique', () => {
  const slugs = ARTICLES.map((a) => a.slug)
  assert.equal(new Set(slugs).size, slugs.length)
})

test('the 2026 season review exists and is the newest article', () => {
  const review = getArticle('f1-2026-season-review')
  assert.ok(review, 'review article missing')
  const newest = [...ARTICLES].sort((a, b) => b.date.localeCompare(a.date))[0]
  assert.equal(newest.slug, 'f1-2026-season-review')
})

test('the 2026 season review never calls anything "official"', () => {
  const review = getArticle('f1-2026-season-review')!
  const text = [review.title, review.description, review.intro, ...review.sections.flatMap((s) => [s.heading ?? '', ...s.paragraphs])].join(' ')
  assert.doesNotMatch(text, /official/i)
})
