'use client'
import { Suspense, useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react'
import Link from 'next/link'
import { useSearchParams } from 'next/navigation'
import { Contents, type TocBook } from '@/components/Contents'
import { formatDate, monthLabel, reflow } from '@/lib/text-utils'

interface ReadEntry {
  id: string
  index: number
  title: string | null
  date: string | null
  book: { id: string; name: string }
  text: string
  pageCount: number
}

const STORAGE_KEY = 'dagbok:at'
const PAGE = 15

function readStored(): string | null {
  try { return localStorage.getItem(STORAGE_KEY) } catch { return null }
}
function writeStored(id: string) {
  try { localStorage.setItem(STORAGE_KEY, id) } catch { /* ignore */ }
}

function Reader() {
  const searchParams = useSearchParams()
  const [toc, setToc] = useState<TocBook[]>([])
  const [entries, setEntries] = useState<ReadEntry[]>([])
  const [total, setTotal] = useState(0)
  const [activeId, setActiveId] = useState<string | null>(null)
  const [tocOpen, setTocOpen] = useState(false)
  const scrollRef = useRef<HTMLDivElement>(null)
  const loading = useRef(false)
  const pendingScroll = useRef<string | null>(null)
  const prependAnchor = useRef<{ height: number; top: number } | null>(null)

  const load = useCallback(async (query: string) => {
    loading.current = true
    const res = await fetch(`/api/read?${query}&before=3&after=${PAGE}`)
    const data = await res.json()
    pendingScroll.current = data.target ?? null
    setEntries(data.entries)
    setTotal(data.total)
    setActiveId(data.target ?? null)
    loading.current = false
  }, [])

  // Initial position: URL first, then last reading position.
  useEffect(() => {
    fetch('/api/toc').then((r) => r.json()).then((d) => setToc(d.books))
    const at = searchParams.get('at')
    const month = searchParams.get('month')
    const book = searchParams.get('book')
    const stored = readStored()
    if (at) load(`at=${encodeURIComponent(at)}`)
    else if (month) load(`month=${encodeURIComponent(month)}`)
    else if (book) load(`book=${encodeURIComponent(book)}`)
    else if (stored) load(`at=${encodeURIComponent(stored)}`)
    else load('')
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  const loadMore = useCallback(async (dir: 'before' | 'after') => {
    if (loading.current || entries.length === 0) return
    const first = entries[0]
    const last = entries[entries.length - 1]
    if (dir === 'before' && first.index === 0) return
    if (dir === 'after' && last.index >= total - 1) return
    loading.current = true
    const q = dir === 'before' ? `at=${first.id}&before=${PAGE}&after=0` : `at=${last.id}&before=0&after=${PAGE}`
    const data = await (await fetch(`/api/read?${q}`)).json()
    if (dir === 'before') {
      const el = scrollRef.current
      if (el) prependAnchor.current = { height: el.scrollHeight, top: el.scrollTop }
      setEntries((prev) => [...data.entries.filter((e: ReadEntry) => e.index < prev[0].index), ...prev])
    } else {
      setEntries((prev) => [...prev, ...data.entries.filter((e: ReadEntry) => e.index > prev[prev.length - 1].index)])
    }
    loading.current = false
  }, [entries, total])

  const onScroll = useCallback(() => {
    const el = scrollRef.current
    if (!el) return
    if (el.scrollTop < 1200) loadMore('before')
    if (el.scrollHeight - el.scrollTop - el.clientHeight < 2000) loadMore('after')

    const articles = el.querySelectorAll<HTMLElement>('[data-entry]')
    let current: string | null = null
    for (const a of articles) {
      if (a.offsetTop - el.scrollTop <= 120) current = a.dataset.entry ?? null
      else break
    }
    if (current) setActiveId(current)
  }, [loadMore])

  useLayoutEffect(() => {
    const el = scrollRef.current
    if (!el) return
    if (pendingScroll.current) {
      const target = el.querySelector<HTMLElement>(`[data-entry="${pendingScroll.current}"]`)
      el.scrollTop = target ? target.offsetTop - 56 : 0
      pendingScroll.current = null
    } else if (prependAnchor.current) {
      el.scrollTop = prependAnchor.current.top + (el.scrollHeight - prependAnchor.current.height)
      prependAnchor.current = null
    }
    onScroll()
  }, [entries, onScroll])

  useEffect(() => {
    if (!activeId) return
    window.history.replaceState(null, '', `/?at=${activeId}`)
    writeStored(activeId)
  }, [activeId])

  const jump = (id: string) => {
    setTocOpen(false)
    const el = scrollRef.current
    const target = el?.querySelector<HTMLElement>(`[data-entry="${id}"]`)
    if (el && target) {
      el.scrollTop = target.offsetTop - 56
      setActiveId(id)
    } else {
      load(`at=${encodeURIComponent(id)}`)
    }
  }

  const active = entries.find((e) => e.id === activeId) ?? entries[0]
  const activeMonth = active ? (active.date ? active.date.slice(0, 7) : 'none') : null
  const hasBefore = entries.length > 0 && entries[0].index > 0
  const atEnd = entries.length > 0 && entries[entries.length - 1].index >= total - 1

  return (
    <div className="flex h-[calc(100vh-44px)]">
      <aside className="hidden w-64 shrink-0 overflow-y-auto border-r border-line px-3 py-5 md:block">
        <Contents books={toc} activeBookId={active?.book.id ?? null} activeMonthKey={activeMonth} onJump={jump} />
      </aside>

      {tocOpen && (
        <div className="fixed inset-0 top-11 z-10 overflow-y-auto bg-bg px-4 py-5 md:hidden">
          <Contents books={toc} activeBookId={active?.book.id ?? null} activeMonthKey={activeMonth} onJump={jump} />
        </div>
      )}

      <div ref={scrollRef} onScroll={onScroll} className="relative flex-1 overflow-y-auto">
        {active && (
          <div className="sticky top-0 z-[5] flex items-center gap-3 border-b border-line bg-bg/95 px-5 py-2 text-xs text-muted backdrop-blur">
            <button onClick={() => setTocOpen((o) => !o)} className="text-fg md:hidden">
              Innhold
            </button>
            <span className="truncate">{active.book.name} · {monthLabel(activeMonth ?? 'none')}</span>
            <span className="ml-auto tabular-nums">{active.index + 1} / {total}</span>
          </div>
        )}

        <div className="mx-auto max-w-[40rem] px-5 pb-24 pt-8">
          {hasBefore && <p className="mb-10 text-center text-xs text-muted">Laster tidligere …</p>}
          {entries.map((e, i) => (
            <div key={e.id}>
              {(i === 0 || entries[i - 1].book.id !== e.book.id) && (
                <h2 className="mb-8 border-b border-line pb-2 text-xs uppercase tracking-wider text-muted">
                  {e.book.name}
                </h2>
              )}
              <article data-entry={e.id} className="mb-14">
                <header className="mb-3 flex items-baseline justify-between gap-4">
                  <h3 className="text-sm font-medium first-letter:uppercase">{formatDate(e.date)}</h3>
                  <Link href={`/entries/${e.id}`} className="shrink-0 text-xs text-muted hover:text-fg">
                    {e.pageCount > 1 ? `${e.pageCount} sider` : 'Side'} →
                  </Link>
                </header>
                {e.title && <p className="mb-2 font-serif italic text-muted">{e.title}</p>}
                {e.text ? (
                  <div className="whitespace-pre-wrap font-serif text-[17px] leading-[1.75]">{reflow(e.text)}</div>
                ) : (
                  <p className="font-serif italic text-muted">Ingen tekst</p>
                )}
              </article>
            </div>
          ))}
          {atEnd && <p className="text-center text-xs text-muted">Slutt</p>}
        </div>
      </div>
    </div>
  )
}

export default function ReadPage() {
  return (
    <Suspense fallback={<div className="p-8 text-muted">Laster …</div>}>
      <Reader />
    </Suspense>
  )
}
