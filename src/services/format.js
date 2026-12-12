export const UNTITLED_PAGE = 'صفحة بدون عنوان'

export function pageCountLabel(n) {
  if (n === 0) return 'فاضي'
  if (n === 1) return 'صفحة واحدة'
  if (n === 2) return 'صفحتين'
  if (n <= 10) return `${n} صفحات`
  return `${n} صفحة`
}

export function formatDate(iso) {
  try {
    return new Date(iso).toLocaleDateString('ar-EG', {
      day: 'numeric',
      month: 'long',
      year: 'numeric',
    })
  } catch {
    return ''
  }
}
