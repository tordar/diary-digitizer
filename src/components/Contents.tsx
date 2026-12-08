'use client'
import { useEffect, useRef, useState } from 'react'
import { monthLabel } from '@/lib/text-utils'

export interface TocMonth { key: string; count: number; firstId: string }
export interface TocBook { id: string; name: string; count: number; firstId: string; months: TocMonth[] }

interface ContentsProps {
  books: TocBook[]
  activeBookId: string | null
  activeMonthKey: string | null
  onJump: (entryId: string) => void
}

export function Contents({ books, activeBookId, activeMonthKey, onJump }: ContentsProps) {
  // Explicit user toggles; books without one are open only while active.
  const [toggled, setToggled] = useState<Map<string, boolean>>(new Map())
  const activeRef = useRef<HTMLButtonElement>(null)

  useEffect(() => {
    activeRef.current?.scrollIntoView({ block: 'nearest' })
  }, [activeMonthKey, activeBookId])

  const isOpenFor = (id: string) => toggled.get(id) ?? id === activeBookId
  const toggle = (id: string) => setToggled((prev) => new Map(prev).set(id, !isOpenFor(id)))

  return (
    <nav className="text-sm">
      {books.map((book) => {
        const isOpen = isOpenFor(book.id)
        const isActiveBook = book.id === activeBookId
        return (
          <div key={book.id} className="mb-1">
            <div className="flex items-baseline">
              <button
                onClick={() => toggle(book.id)}
                className="w-5 shrink-0 text-left text-muted"
                aria-label={isOpen ? 'Lukk' : 'Åpne'}
              >
                {isOpen ? '▾' : '▸'}
              </button>
              <button
                onClick={() => onJump(book.firstId)}
                className={`flex-1 text-left ${isActiveBook ? 'font-medium text-fg' : 'text-muted hover:text-fg'}`}
              >
                {book.name}
              </button>
              <span className="tabular-nums text-xs text-muted">{book.count}</span>
            </div>
            {isOpen && (
              <ul className="ml-5 mt-0.5 mb-2 border-l border-line">
                {book.months.map((m) => {
                  const active = isActiveBook && m.key === activeMonthKey
                  return (
                    <li key={m.key}>
                      <button
                        ref={active ? activeRef : undefined}
                        onClick={() => onJump(m.firstId)}
                        className={`-ml-px flex w-full items-baseline border-l py-0.5 pl-3 text-left ${
                          active ? 'border-accent text-fg' : 'border-transparent text-muted hover:text-fg'
                        }`}
                      >
                        <span className="flex-1">{monthLabel(m.key)}</span>
                        <span className="tabular-nums text-xs">{m.count}</span>
                      </button>
                    </li>
                  )
                })}
              </ul>
            )}
          </div>
        )
      })}
    </nav>
  )
}
