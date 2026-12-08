export function sliceWindow<T>(list: T[], index: number, before: number, after: number): { items: T[]; start: number } {
  const start = Math.max(0, index - before)
  const end = Math.min(list.length, index + after + 1)
  return { items: list.slice(start, end), start }
}

export function highlightParts(text: string, q: string): { text: string; match: boolean }[] {
  const words = q.trim().split(/\s+/).filter(Boolean)
  if (words.length === 0) return [{ text, match: false }]
  const escaped = words.map((w) => w.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'))
  const re = new RegExp(`(${escaped.join('|')})`, 'gi')
  return text
    .split(re)
    .filter((part) => part !== '')
    .map((part) => ({ text: part, match: words.some((w) => w.toLowerCase() === part.toLowerCase()) }))
}

const MONTHS = ['januar', 'februar', 'mars', 'april', 'mai', 'juni', 'juli', 'august', 'september', 'oktober', 'november', 'desember']

export function monthLabel(key: string): string {
  if (key === 'none') return 'Uten dato'
  const [y, m] = key.split('-').map(Number)
  return `${MONTHS[m - 1]} ${y}`
}

export function formatDate(date: string | null): string {
  if (!date) return 'Uten dato'
  return new Intl.DateTimeFormat('nb-NO', { dateStyle: 'full', timeZone: 'UTC' }).format(new Date(date))
}
