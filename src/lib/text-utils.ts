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

// Transcriptions keep the notebook's physical line breaks. Join lines that are
// clearly one sentence wrapping onto the next; keep headings and paragraphs.
export function reflow(text: string): string {
  return text
    .split(/\n[ \t]*\n/)
    .map((para) => {
      const lines = para.split('\n')
      let out = lines[0] ?? ''
      for (let i = 1; i < lines.length; i++) {
        const prev = lines[i - 1].trimEnd()
        const next = lines[i].trimStart()
        const abbrev = /\b(kl|ca|f\.eks|bl\.a|osv|dvs|nr|ift)\.$/i.test(prev)
        const heading = prev === prev.toUpperCase() && /[A-ZÆØÅ]/.test(prev)
        const structural = /^[\d•*–-]/.test(next) && !abbrev
        const ended = /[.!?:]["»”)]?$/.test(prev) && !abbrev
        const continues =
          !structural && !heading && (/^[a-zæøå(,;]/.test(next) || abbrev || (prev.length >= 20 && !ended))
        out = continues ? `${out.trimEnd()} ${next}` : `${out}\n${lines[i]}`
      }
      return out
    })
    .join('\n\n')
}
