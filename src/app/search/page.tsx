'use client'
import { Suspense, useEffect, useState } from 'react'
import Link from 'next/link'
import { useRouter, useSearchParams } from 'next/navigation'
import { formatDate, highlightParts } from '@/lib/text-utils'

interface Result {
  id: string
  title: string | null
  date: string | null
  book: { name: string }
  transcription: { correctedText: string | null; rawText: string } | null
}

interface Options {
  books: { id: string; name: string }[]
  years: number[]
  people: string[]
  places: string[]
  topics: string[]
  moods: string[]
}

const FILTERS = [
  { key: 'bookId', label: 'Bok' },
  { key: 'year', label: 'År' },
  { key: 'person', label: 'Person' },
  { key: 'place', label: 'Sted' },
  { key: 'topic', label: 'Tema' },
  { key: 'mood', label: 'Stemning' },
] as const

const LIMIT = 50

function snippet(text: string, q: string): string {
  const flat = text.replace(/\s+/g, ' ').trim()
  const words = q.trim().toLowerCase().split(/\s+/).filter(Boolean)
  const lower = flat.toLowerCase()
  const hit = words.map((w) => lower.indexOf(w)).filter((i) => i >= 0).sort((a, b) => a - b)[0]
  if (hit === undefined || hit < 80) return flat.slice(0, 260) + (flat.length > 260 ? ' …' : '')
  const start = flat.lastIndexOf(' ', hit - 80) + 1
  return '… ' + flat.slice(start, start + 260) + (start + 260 < flat.length ? ' …' : '')
}

function SearchContent() {
  const searchParams = useSearchParams()
  const router = useRouter()
  const [q, setQ] = useState(searchParams.get('q') ?? '')
  const [options, setOptions] = useState<Options | null>(null)
  const [results, setResults] = useState<Result[]>([])
  const [total, setTotal] = useState(0)
  const [page, setPage] = useState(1)
  const [loading, setLoading] = useState(false)

  const filters = Object.fromEntries(FILTERS.map((f) => [f.key, searchParams.get(f.key) ?? ''])) as Record<string, string>
  const activeQ = searchParams.get('q') ?? ''
  const hasQuery = activeQ !== '' || Object.values(filters).some(Boolean)

  const setParam = (key: string, value: string) => {
    const params = new URLSearchParams(searchParams.toString())
    if (value) params.set(key, value)
    else params.delete(key)
    router.replace(`/search?${params}`)
  }

  useEffect(() => {
    Promise.all([fetch('/api/explore').then((r) => r.json()), fetch('/api/books').then((r) => r.json())]).then(
      ([ex, books]) =>
        setOptions({
          books: books.map((b: { id: string; name: string }) => ({ id: b.id, name: b.name })),
          years: ex.entriesByYear.map((y: { year: number }) => y.year),
          people: ex.allPeople.map((p: { person: string }) => p.person),
          places: ex.topPlaces.map((p: { place: string }) => p.place),
          topics: ex.topTopics.map((t: { topic: string }) => t.topic),
          moods: [...new Set<string>(ex.moodByYear.map((m: { mood: string }) => m.mood))].sort(),
        })
    )
  }, [])

  // Debounce typing into the URL
  useEffect(() => {
    if (q === activeQ) return
    const t = setTimeout(() => setParam('q', q.trim()), 300)
    return () => clearTimeout(t)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [q])

  useEffect(() => setPage(1), [searchParams])

  useEffect(() => {
    if (!hasQuery) {
      setResults([])
      setTotal(0)
      return
    }
    const params = new URLSearchParams({ sort: 'asc', limit: String(LIMIT), page: String(page) })
    if (activeQ) params.set('q', activeQ)
    for (const [k, v] of Object.entries(filters)) {
      if (!v) continue
      if (k === 'year') {
        params.set('dateFrom', `${v}-01-01`)
        params.set('dateTo', `${v}-12-31`)
      } else params.set(k, v)
    }
    setLoading(true)
    fetch(`/api/entries?${params}`)
      .then((r) => r.json())
      .then(({ entries, total: t }) => {
        setResults((prev) => (page === 1 ? entries : [...prev, ...entries]))
        setTotal(t)
        setLoading(false)
      })
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [searchParams, page])

  const optionsFor = (key: string): { value: string; label: string }[] => {
    if (!options) return []
    switch (key) {
      case 'bookId': return options.books.map((b) => ({ value: b.id, label: b.name }))
      case 'year': return options.years.map((y) => ({ value: String(y), label: String(y) }))
      case 'person': return options.people.map((v) => ({ value: v, label: v }))
      case 'place': return options.places.map((v) => ({ value: v, label: v }))
      case 'topic': return options.topics.map((v) => ({ value: v, label: v }))
      case 'mood': return options.moods.map((v) => ({ value: v, label: v }))
      default: return []
    }
  }

  return (
    <div className="mx-auto max-w-[44rem] px-5 py-8">
      <input
        autoFocus
        value={q}
        onChange={(e) => setQ(e.target.value)}
        placeholder="Søk i dagboka"
        className="w-full rounded border border-line bg-bg px-3 py-2.5 text-base outline-none focus:border-accent"
      />

      <div className="mt-3 flex flex-wrap gap-2 text-sm">
        {FILTERS.map(({ key, label }) => (
          <select
            key={key}
            value={filters[key]}
            onChange={(e) => setParam(key, e.target.value)}
            className={`max-w-[11rem] rounded border bg-bg px-2 py-1 ${filters[key] ? 'border-accent text-fg' : 'border-line text-muted'}`}
          >
            <option value="">{label}</option>
            {optionsFor(key).map((o) => (
              <option key={o.value} value={o.value}>{o.label}</option>
            ))}
          </select>
        ))}
        {hasQuery && (
          <button onClick={() => { setQ(''); router.replace('/search') }} className="px-1 text-muted hover:text-fg">
            Nullstill
          </button>
        )}
      </div>

      {!hasQuery ? (
        <p className="mt-12 text-sm text-muted">Skriv et søkeord eller velg et filter.</p>
      ) : (
        <>
          <p className="mt-6 mb-2 text-xs text-muted">{loading && page === 1 ? 'Søker …' : `${total} treff`}</p>
          <ul className="divide-y divide-line">
            {results.map((r) => {
              const text = r.transcription?.correctedText ?? r.transcription?.rawText ?? ''
              return (
                <li key={r.id}>
                  <Link href={`/?at=${r.id}`} className="block py-4 hover:bg-surface -mx-3 px-3 rounded">
                    <div className="flex items-baseline justify-between gap-4 text-sm">
                      <span className="font-medium first-letter:uppercase">{formatDate(r.date)}</span>
                      <span className="shrink-0 text-xs text-muted">{r.book.name}</span>
                    </div>
                    {r.title && <p className="mt-0.5 font-serif text-sm italic text-muted">{r.title}</p>}
                    <p className="mt-1.5 font-serif text-[15px] leading-relaxed text-fg/85">
                      {highlightParts(snippet(text, activeQ), activeQ).map((p, i) =>
                        p.match ? <mark key={i}>{p.text}</mark> : <span key={i}>{p.text}</span>
                      )}
                    </p>
                  </Link>
                </li>
              )
            })}
          </ul>
          {results.length < total && (
            <button onClick={() => setPage((p) => p + 1)} className="mt-4 text-sm text-muted hover:text-fg">
              Vis flere ({results.length} av {total})
            </button>
          )}
        </>
      )}
    </div>
  )
}

export default function SearchPage() {
  return (
    <Suspense fallback={<div className="p-8 text-muted">Laster …</div>}>
      <SearchContent />
    </Suspense>
  )
}
