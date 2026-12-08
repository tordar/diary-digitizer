'use client'
import { use, useCallback, useEffect, useRef, useState } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { ImageViewer } from '@/components/ImageViewer'
import { MetadataTags, type MetadataTagsHandle } from '@/components/MetadataTags'
import { formatDate, monthLabel, reflow } from '@/lib/text-utils'

interface EntryData {
  id: string
  title: string | null
  date: string | null
  status: string
  confidenceScore: number
  book: { name: string }
  pages: { id: string; filePath: string; pageOrder: number }[]
  transcription: { rawText: string; correctedText: string | null } | null
  metadata: { mood: string[]; topics: string[]; people: string[]; places: string[]; themes: string[] } | null
}

interface Position {
  prev: string | null
  next: string | null
  indexInBook: number
  bookCount: number
  bookName: string
}

export default function EntryPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params)
  const router = useRouter()
  const [entry, setEntry] = useState<EntryData | null>(null)
  const [pos, setPos] = useState<Position | null>(null)
  const [editing, setEditing] = useState(false)
  const [correctedText, setCorrectedText] = useState('')
  const [editTitle, setEditTitle] = useState('')
  const [editDate, setEditDate] = useState('')
  const [busy, setBusy] = useState(false)
  const metadataRef = useRef<MetadataTagsHandle>(null)

  const load = useCallback(() => {
    fetch(`/api/entries/${id}`)
      .then((r) => r.json())
      .then((data: EntryData) => {
        setEntry(data)
        setCorrectedText(data.transcription?.correctedText ?? data.transcription?.rawText ?? '')
        setEditTitle(data.title ?? '')
        setEditDate(data.date ? data.date.slice(0, 10) : '')
      })
    fetch(`/api/entries/${id}/position`).then((r) => (r.ok ? r.json() : null)).then(setPos)
  }, [id])

  useEffect(() => {
    load()
  }, [load])

  useEffect(() => {
    if (editing) return
    const onKey = (e: KeyboardEvent) => {
      const t = e.target as HTMLElement
      if (t.tagName === 'INPUT' || t.tagName === 'TEXTAREA' || t.tagName === 'SELECT') return
      if (e.key === 'ArrowLeft' && pos?.prev) router.push(`/entries/${pos.prev}`)
      if (e.key === 'ArrowRight' && pos?.next) router.push(`/entries/${pos.next}`)
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [editing, pos, router])

  const saveAll = async () => {
    setBusy(true)
    const metadata = metadataRef.current?.getData()
    await fetch(`/api/entries/${id}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ title: editTitle || null, date: editDate || null, correctedText, ...(metadata ? { metadata } : {}) }),
    })
    setBusy(false)
    setEditing(false)
    load()
  }

  const mergeWithNext = async () => {
    if (!pos?.next) return
    if (!confirm('Slå sammen denne oppføringen med neste? Teksten og sidene blir samlet i én oppføring.')) return
    setBusy(true)
    const res = await fetch('/api/entries/merge', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ ids: [id, pos.next] }),
    })
    const { id: mergedId } = await res.json()
    setBusy(false)
    setEditing(false)
    if (mergedId === id) load()
    else router.push(`/entries/${mergedId}`)
  }

  if (!entry) return <div className="p-8 text-muted">Laster …</div>

  const text = entry.transcription?.correctedText ?? entry.transcription?.rawText
  const monthKey = entry.date ? entry.date.slice(0, 7) : 'none'
  const navBtn = 'rounded px-2 py-1 text-muted hover:bg-surface hover:text-fg disabled:opacity-30 disabled:hover:bg-transparent'

  return (
    <div className="flex h-[calc(100vh-44px)] flex-col">
      <div className="flex flex-wrap items-center gap-x-4 gap-y-2 border-b border-line px-4 py-2 text-sm">
        <Link href={`/?at=${id}`} className="text-muted hover:text-fg">← Til lesing</Link>
        <span className="text-muted">
          {entry.book.name} · {monthLabel(monthKey)}
          {pos && <> · {pos.indexInBook} av {pos.bookCount}</>}
        </span>
        <div className="ml-auto flex items-center gap-1">
          {editing ? (
            <>
              {pos?.next && (
                <button onClick={mergeWithNext} disabled={busy} className={navBtn}>Slå sammen med neste</button>
              )}
              <button onClick={() => setEditing(false)} className={navBtn}>Avbryt</button>
              <button onClick={saveAll} disabled={busy} className="rounded bg-accent px-3 py-1 text-bg disabled:opacity-50">
                Lagre
              </button>
            </>
          ) : (
            <>
              <button onClick={() => pos?.prev && router.push(`/entries/${pos.prev}`)} disabled={!pos?.prev} className={navBtn} title="Forrige (←)">
                ← Forrige
              </button>
              <button onClick={() => pos?.next && router.push(`/entries/${pos.next}`)} disabled={!pos?.next} className={navBtn} title="Neste (→)">
                Neste →
              </button>
              <button onClick={() => setEditing(true)} className={`${navBtn} ml-2 border border-line`}>Rediger</button>
            </>
          )}
        </div>
      </div>

      <div className="flex min-h-0 flex-1 flex-col md:flex-row">
        <div className="min-w-0 flex-1 overflow-y-auto">
          <div className="mx-auto max-w-[40rem] px-6 py-8">
            {editing ? (
              <div className="mb-4 flex flex-wrap gap-2">
                <input
                  value={editTitle}
                  onChange={(e) => setEditTitle(e.target.value)}
                  placeholder="Tittel (valgfritt)"
                  className="flex-1 rounded border border-line bg-bg px-2 py-1 text-sm focus:border-accent focus:outline-none"
                />
                <input
                  type="date"
                  value={editDate}
                  onChange={(e) => setEditDate(e.target.value)}
                  className="rounded border border-line bg-bg px-2 py-1 text-sm focus:border-accent focus:outline-none"
                />
              </div>
            ) : (
              <header className="mb-5">
                <h1 className="text-base font-medium first-letter:uppercase">{formatDate(entry.date)}</h1>
                {entry.title && <p className="mt-0.5 font-serif italic text-muted">{entry.title}</p>}
                {entry.status !== 'approved' && <p className="mt-1 text-xs text-muted">Til gjennomgang</p>}
              </header>
            )}

            {editing ? (
              <textarea
                value={correctedText}
                onChange={(e) => setCorrectedText(e.target.value)}
                className="min-h-[50vh] w-full rounded border border-line bg-bg p-3 font-serif text-[16px] leading-relaxed focus:border-accent focus:outline-none"
              />
            ) : text ? (
              <div className="whitespace-pre-wrap font-serif text-[17px] leading-[1.75]">{reflow(text)}</div>
            ) : (
              <p className="font-serif italic text-muted">Ingen tekst</p>
            )}
          </div>

          {entry.metadata && (
            <div className="mx-auto max-w-[40rem]">
              <MetadataTags
                ref={metadataRef}
                key={`${entry.id}-${editing}`}
                entryId={entry.id}
                mood={entry.metadata.mood}
                topics={entry.metadata.topics}
                people={entry.metadata.people}
                places={entry.metadata.places}
                themes={entry.metadata.themes}
                editing={editing}
              />
            </div>
          )}
          {editing && (
            <p className="mx-auto max-w-[40rem] px-6 pb-6 text-xs text-muted">
              Transkripsjonssikkerhet: {Math.round(entry.confidenceScore * 100)} %
            </p>
          )}
        </div>

        <div className="flex shrink-0 flex-col overflow-y-auto border-t border-line md:w-[42%] md:border-l md:border-t-0">
          <ImageViewer key={entry.id} pages={entry.pages} />
        </div>
      </div>
    </div>
  )
}
