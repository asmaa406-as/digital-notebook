import test from 'node:test'
import assert from 'node:assert/strict'
import { JSDOM } from 'jsdom'
import createDOMPurify from 'dompurify'
import { createSanitizer } from '../src/services/sanitize.js'
import { cases, invariants } from './sanitizeCases.mjs'

const { window } = new JSDOM('')
const sanitize = createSanitizer(createDOMPurify(window))

function parse(html) {
  const root = window.document.createElement('div')
  root.innerHTML = html
  return root
}

for (const c of cases) {
  test(`sanitize: ${c.name}`, () => {
    const root = parse(sanitize(c.input))
    assert.equal(invariants(root), '', 'a safety rule was broken')
    assert.equal(c.check(root), '')
  })
}

test('sanitize: anything that is not a string becomes empty', () => {
  assert.equal(sanitize(null), '')
  assert.equal(sanitize(undefined), '')
  assert.equal(sanitize({ html: '<script>x</script>' }), '')
})

test('sanitize: output is stable (sanitizing twice changes nothing)', () => {
  for (const c of cases) {
    const once = sanitize(c.input)
    assert.equal(sanitize(once), once, c.name)
  }
})
