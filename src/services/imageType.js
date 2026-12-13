export const MAX_IMAGE_BYTES = 5 * 1024 * 1024

const JPEG = { mime: 'image/jpeg', ext: 'jpg' }
const PNG = { mime: 'image/png', ext: 'png' }
const WEBP = { mime: 'image/webp', ext: 'webp' }

const ascii = (bytes, from, to) => String.fromCharCode(...bytes.slice(from, to))

// Decide the real type from the file's first bytes, never from its name or declared type.
export async function detectImageType(file) {
  const bytes = new Uint8Array(await file.slice(0, 16).arrayBuffer())
  if (bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff) return JPEG
  if (
    bytes[0] === 0x89 &&
    ascii(bytes, 1, 4) === 'PNG' &&
    bytes[4] === 0x0d &&
    bytes[5] === 0x0a &&
    bytes[6] === 0x1a &&
    bytes[7] === 0x0a
  ) {
    return PNG
  }
  if (ascii(bytes, 0, 4) === 'RIFF' && ascii(bytes, 8, 12) === 'WEBP') return WEBP
  return null
}

export async function validateImageFile(file) {
  if (!file || file.size === 0) return { type: null, error: 'الملف فاضي.' }
  if (file.size > MAX_IMAGE_BYTES) {
    return { type: null, error: 'الصورة أكبر من 5 MB. اختاري صورة أصغر.' }
  }
  const type = await detectImageType(file)
  if (!type) {
    return { type: null, error: 'نوع الملف مش مدعوم. المسموح JPG وPNG وWebP بس.' }
  }
  return { type, error: '' }
}
