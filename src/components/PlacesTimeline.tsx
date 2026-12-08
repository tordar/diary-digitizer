'use client'

import { useState, useEffect, useRef, Fragment } from 'react'

const COUNT_OPTIONS = [5, 10, 20, 30]
const MONTH_LABELS = ['Jan', 'Feb', 'Mar', 'Apr', 'Mai', 'Jun', 'Jul', 'Aug', 'Sep', 'Okt', 'Nov', 'Des']

interface TimelinePoint { place: string; year: number; month: number; count: number }
interface HoveredCell { place: string; label: string; count: number; x: number; y: number }

function getTimeBuckets(allMonths: { year: number; month: number }[], mode: 'month' | 'year') {
  if (mode === 'year') {
    return [...new Set(allMonths.map((m) => m.year))].sort().map((y) => ({
      key: String(y),
      label: String(y),
    }))
  }
  return allMonths.map(({ year, month }) => ({
    key: `${year}-${String(month).padStart(2, '0')}`,
    label: month === 1 ? String(year) : '',
  }))
}

function cellStyle(count: number, max: number): React.CSSProperties {
  if (count === 0 || max === 0) return { backgroundColor: 'rgba(30, 41, 59, 0.6)' }
  const t = Math.sqrt(count / max)
  const r = Math.round(15 + t * (56 - 15))
  const g = Math.round(23 + t * (189 - 23))
  const b = Math.round(42 + t * (248 - 42))
  return { backgroundColor: `rgb(${r}, ${g}, ${b})` }
}

export function PlacesTimeline({
  topPlaces,
  entriesByYearMonth,
}: {
  topPlaces: { place: string; count: number }[]
  entriesByYearMonth: { year: number; month: number; count: number }[]
}) {
  const [n, setN] = useState(5)
  const [mode, setMode] = useState<'month' | 'year'>('month')
  const [data, setData] = useState<TimelinePoint[]>([])
  const [hovered, setHovered] = useState<HoveredCell | null>(null)
  const containerRef = useRef<HTMLDivElement>(null)

  const selected = topPlaces.slice(0, n).map((p) => p.place)

  useEffect(() => {
    if (selected.length === 0) { setData([]); return }
    fetch(`/api/explore/places-timeline?places=${selected.map(encodeURIComponent).join(',')}`)
      .then((r) => r.json())
      .then((json) => { if (Array.isArray(json)) setData(json) })
      .catch(console.error)
  }, [n]) // eslint-disable-line react-hooks/exhaustive-deps

  const buckets = getTimeBuckets(entriesByYearMonth, mode)

  const lookup = new Map<string, Map<string, number>>()
  for (const place of selected) lookup.set(place, new Map())
  for (const row of data) {
    const key = mode === 'month'
      ? `${row.year}-${String(row.month).padStart(2, '0')}`
      : String(row.year)
    const placeMap = lookup.get(row.place)
    if (placeMap) placeMap.set(key, (placeMap.get(key) ?? 0) + row.count)
  }

  const maxCount = Math.max(...data.map((d) => d.count), 1)

  function handleMouseEnter(e: React.MouseEvent, place: string, bucket: { key: string; label: string }) {
    const count = lookup.get(place)?.get(bucket.key) ?? 0
    const rect = containerRef.current?.getBoundingClientRect()
    if (!rect) return
    setHovered({
      place,
      label: bucket.label || bucket.key,
      count,
      x: e.clientX - rect.left,
      y: e.clientY - rect.top,
    })
  }

  function handleMouseMove(e: React.MouseEvent, place: string, bucket: { key: string; label: string }) {
    const count = lookup.get(place)?.get(bucket.key) ?? 0
    const rect = containerRef.current?.getBoundingClientRect()
    if (!rect) return
    setHovered({
      place,
      label: bucket.label || bucket.key,
      count,
      x: e.clientX - rect.left,
      y: e.clientY - rect.top,
    })
  }

  return (
    <div className="rounded-lg border border-slate-800 bg-slate-900 p-4">
      <div className="mb-4 flex items-center justify-between gap-4">
        <p className="text-xs font-semibold uppercase tracking-widest text-slate-500">Steder over tid</p>
        <div className="flex items-center gap-2">
          <div className="flex overflow-hidden rounded-md border border-slate-700 text-xs">
            {COUNT_OPTIONS.map((opt) => (
              <button
                key={opt}
                onClick={() => setN(opt)}
                className={`px-3 py-1 transition-colors ${n === opt ? 'bg-slate-700 text-slate-100' : 'text-slate-500 hover:text-slate-300'}`}
              >
                {opt}
              </button>
            ))}
          </div>
          <div className="flex overflow-hidden rounded-md border border-slate-700 text-xs">
            {(['month', 'year'] as const).map((m) => (
              <button
                key={m}
                onClick={() => setMode(m)}
                className={`px-3 py-1 transition-colors ${mode === m ? 'bg-slate-700 text-slate-100' : 'text-slate-500 hover:text-slate-300'}`}
              >
                {m === 'month' ? 'Måned' : 'År'}
              </button>
            ))}
          </div>
        </div>
      </div>

      <div ref={containerRef} className="relative overflow-x-auto" onMouseLeave={() => setHovered(null)}>
        <div
          style={{
            display: 'grid',
            gridTemplateColumns: `88px repeat(${buckets.length}, minmax(0, 1fr))`,
            rowGap: 3,
            columnGap: 2,
          }}
        >
          {/* Header row */}
          <div />
          {buckets.map((b) => (
            <div key={b.key} className="text-[9px] text-slate-600 text-center select-none">
              {b.label}
            </div>
          ))}

          {/* Data rows */}
          {selected.map((place) => (
            <Fragment key={place}>
              <div className="flex items-center pr-2 text-xs text-slate-400 truncate select-none">
                {place}
              </div>
              {buckets.map((b) => {
                const count = lookup.get(place)?.get(b.key) ?? 0
                return (
                  <div
                    key={b.key}
                    className="rounded-sm cursor-default"
                    style={{ ...cellStyle(count, maxCount), height: 22 }}
                    onMouseEnter={(e) => handleMouseEnter(e, place, b)}
                    onMouseMove={(e) => handleMouseMove(e, place, b)}
                  />
                )
              })}
            </Fragment>
          ))}
        </div>

        {/* Floating tooltip */}
        {hovered && (
          <div
            className="pointer-events-none absolute z-10 rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-xs shadow-lg"
            style={{
              left: hovered.x + 12,
              top: hovered.y - 36,
              transform: hovered.x > (containerRef.current?.offsetWidth ?? 0) - 160 ? 'translateX(-110%)' : undefined,
            }}
          >
            <p className="text-slate-400 mb-0.5">{hovered.label}</p>
            <p className="text-slate-100 font-medium">
              {hovered.place}
              <span className="ml-2 font-normal text-slate-400">
                {hovered.count === 0 ? 'ingen omtaler' : `${hovered.count} omtal${hovered.count === 1 ? 'e' : 'er'}`}
              </span>
            </p>
          </div>
        )}
      </div>
    </div>
  )
}
