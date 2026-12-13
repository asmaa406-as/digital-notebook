import test from 'node:test'
import assert from 'node:assert/strict'
import { MAX_IMAGE_BYTES, detectImageType, validateImageFile } from '../src/services/imageType.js'

const file = (bytes, name = 'x.png', type = 'image/png') =>
  new File([new Uint8Array(bytes)], name, { type })
const pad = (arr) => [...arr, ...new Array(16).fill(0)]

test('detects JPG, PNG and WebP from the file content', async () => {
  assert.equal((await detectImageType(file(pad([0xff, 0xd8, 0xff, 0xe0]), 'a.jpg')))?.ext, 'jpg')
  assert.equal(
    (await detectImageType(file(pad([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]))))?.ext,
    'png',
  )
  const webp = pad([0x52, 0x49, 0x46, 0x46, 0, 0, 0, 0, 0x57, 0x45, 0x42, 0x50])
  assert.equal((await detectImageType(file(webp, 'a.webp')))?.ext, 'webp')
})

test('rejects files that only pretend to be images', async () => {
  assert.equal(await detectImageType(file(pad([0x4d, 0x5a, 0x90, 0x00]), 'evil.png')), null)
  assert.equal(await detectImageType(file(pad([0x47, 0x49, 0x46, 0x38, 0x39, 0x61]), 'a.png')), null)
  const svg = [...new TextEncoder().encode('<svg xmlns="http://www.w3.org/2000/svg"></svg>')]
  assert.equal(await detectImageType(file(svg, 'a.png')), null)
})

test('rejects empty and oversized files', async () => {
  assert.notEqual((await validateImageFile(file([]))).error, '')
  const big = new File([new Uint8Array(MAX_IMAGE_BYTES + 1)], 'big.png', { type: 'image/png' })
  assert.notEqual((await validateImageFile(big)).error, '')
})
