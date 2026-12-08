'use client'
import { useEffect, useState } from 'react'
import Link from 'next/link'
import { monthLabel } from '@/lib/text-utils'
import type { TocBook } from '@/components/Contents'

interface ExploreData {
  entriesByYearMonth: { year: number; month: number; count: number }[]
  allPeople: { person: string; count: number }[]
  topPlaces: { place: string; count: number }[]
  topTopics: { topic: string; count: number }[]
  noDateCount: number
}

const MONTHS = ['jan', 'feb', 'mar', 'apr', 'mai', 'jun', 'jul', 'aug', 'sep', 'okt', 'nov', 'des']
const LIST_SIZE = 15

function RankedList({ title, items, param }: { title: string; items: { value: string; count: number }[]; param: string }) {
  const [all, setAll] = useState(false)
  const shown = all ? items : items.slice(0, LIST_SIZE)
  return (
    <section>
      <h2 className="mb-2 text-xs uppercase tracking-wider text-muted">{title} <span className="normal-case tracking-normal">({items.length})</span></h2>
      <ul className="text-sm">
        {shown.map(({ value, count }) => (
          <li key={value}>
            <Link href={`/search?${param}=${encodeURIComponent(value)}`} className="flex items-baseline gap-2 py-0.5 hover:text-accent">
              <span className="flex-1 truncate">{value}</span>
              <span className="tabular-nums text-xs text-muted">{count}</span>
            </Link>
          </li>
        ))}
      </ul>
      {items.length > LIST_SIZE && (
        <button onClick={() => setAll((a) => !a)} className="mt-1 text-xs text-muted hover:text-fg">
          {all ? 'Vis færre' : `Vis alle ${items.length}`}
        </button>
      )}
    </section>
  )
}

export default function ExplorePage() {
  const [data, setData] = useState<ExploreData | null>(null)
  const [books, setBooks] = useState<TocBook[]>([])

  useEffect(() => {
    fetch('/api/explore').then((r) => r.json()).then(setData)
    fetch('/api/toc').then((r) => r.json()).then((d) => setBooks(d.books))
  }, [])

  if (!data) return <div className="p-8 text-muted">Laster …</div>

  const years = [...new Set(data.entriesByYearMonth.map((d) => d.year))].sort()
  const counts = new Map(data.entriesByYearMonth.map((d) => [`${d.year}-${d.month}`, d.count]))
  const max = Math.max(1, ...data.entriesByYearMonth.map((d) => d.count))

  return (
    <div className="mx-auto max-w-5xl px-5 py-8">
      <section className="mb-12">
        <h2 className="mb-3 text-xs uppercase tracking-wider text-muted">Oppføringer per måned</h2>
        <div className="overflow-x-auto">
          <table className="w-full min-w-[36rem] border-collapse text-sm tabular-nums">
            <thead>
              <tr className="text-xs text-muted">
                <th className="w-14 py-1 text-left font-normal" />
                {MONTHS.map((m) => <th key={m} className="py-1 font-normal">{m}</th>)}
                <th className="py-1 text-right font-normal">Sum</th>
              </tr>
            </thead>
            <tbody>
              {years.map((y) => {
                let sum = 0
                return (
                  <tr key={y} className="border-t border-line">
                    <td className="py-1 text-muted">{y}</td>
                    {MONTHS.map((_, i) => {
                      const c = counts.get(`${y}-${i + 1}`) ?? 0
                      sum += c
                      const key = `${y}-${String(i + 1).padStart(2, '0')}`
                      return (
                        <td key={i} className="p-0.5 text-center">
                          {c > 0 ? (
                            <Link
                              href={`/?month=${key}`}
                              title={monthLabel(key)}
                              className="block rounded py-1 hover:outline hover:outline-1 hover:outline-accent"
                              style={{ background: `color-mix(in srgb, var(--accent) ${Math.round((c / max) * 35)}%, transparent)` }}
                            >
                              {c}
                            </Link>
                          ) : (
                            <span className="block py-1 text-line">·</span>
                          )}
                        </td>
                      )
                    })}
                    <td className="py-1 text-right text-muted">{sum}</td>
                  </tr>
                )
              })}
            </tbody>
          </table>
        </div>
        {data.noDateCount > 0 && (
          <p className="mt-2 text-xs text-muted">{data.noDateCount} oppføringer uten dato ligger sist i hver bok.</p>
        )}
      </section>

      <section className="mb-12">
        <h2 className="mb-2 text-xs uppercase tracking-wider text-muted">Bøker</h2>
        <ul className="divide-y divide-line text-sm">
          {books.map((b) => {
            const dated = b.months.filter((m) => m.key !== 'none')
            const range = dated.length ? `${monthLabel(dated[0].key)} – ${monthLabel(dated[dated.length - 1].key)}` : ''
            return (
              <li key={b.id}>
                <Link href={`/?book=${b.id}`} className="flex items-baseline gap-4 py-2 hover:text-accent">
                  <span className="flex-1">{b.name}</span>
                  <span className="text-xs text-muted">{range}</span>
                  <span className="w-10 text-right tabular-nums text-xs text-muted">{b.count}</span>
                </Link>
              </li>
            )
          })}
        </ul>
      </section>

      <div className="grid gap-10 sm:grid-cols-3">
        <RankedList title="Personer" param="person" items={data.allPeople.map((p) => ({ value: p.person, count: p.count }))} />
        <RankedList title="Steder" param="place" items={data.topPlaces.map((p) => ({ value: p.place, count: p.count }))} />
        <RankedList title="Temaer" param="topic" items={data.topTopics.map((t) => ({ value: t.topic, count: t.count }))} />
      </div>
    </div>
  )
}
