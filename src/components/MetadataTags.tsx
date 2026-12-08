'use client'
import { useState, forwardRef, useImperativeHandle } from 'react'
import Link from 'next/link'

interface MetadataTagsProps {
  entryId: string
  mood: string[]
  topics: string[]
  people: string[]
  places: string[]
  themes: string[]
  editing?: boolean
}

export interface MetadataTagsHandle {
  getData: () => { mood: string[]; topics: string[]; people: string[]; places: string[]; themes: string[] }
}

const MOODS = [
  'glad', 'lettet', 'takknemlig', 'spent', 'optimistisk', 'stolt', 'energisk', 'inspirert',
  'rolig', 'nostalgisk', 'trist', 'ensom', 'frustrert', 'sint', 'engstelig', 'utmattet',
  'overveldet', 'nedfor', 'skuffet', 'urolig', 'selvkritisk', 'reflektert', 'ambivalent',
  'søkende', 'usikker', 'melankolsk', 'sårbar', 'lengtende', 'bekymret', 'håpefull',
  'nøytral', 'observerende',
]
export const MetadataTags = forwardRef<MetadataTagsHandle, MetadataTagsProps>(
  function MetadataTags({ entryId: _entryId, mood, topics, people, places, themes, editing = true }, ref) {
    const [localMood, setLocalMood] = useState<string[]>(mood)
    const [localTopics, setLocalTopics] = useState(topics.join(', '))
    const [localPeople, setLocalPeople] = useState(people.join(', '))
    const [localPlaces, setLocalPlaces] = useState(places.join(', '))
    const [localThemes, setLocalThemes] = useState(themes.join(', '))

    const parseTags = (s: string) => s.split(',').map((t) => t.trim()).filter(Boolean)

    useImperativeHandle(ref, () => ({
      getData: () => ({
        mood: localMood,
        topics: parseTags(localTopics),
        people: parseTags(localPeople),
        places: parseTags(localPlaces),
        themes: parseTags(localThemes),
      }),
    }), [localMood, localTopics, localPeople, localPlaces, localThemes])

    if (!editing) {
      const hasAnyMeta = mood.length > 0 || people.length > 0 || places.length > 0 || topics.length > 0 || themes.length > 0
      if (!hasAnyMeta) return null

      return (
        <dl className="grid grid-cols-[6rem_1fr] gap-x-4 gap-y-1.5 border-t border-line px-6 py-4 text-sm">
          {[
            { label: 'Stemning', items: mood, param: 'mood' },
            { label: 'Personer', items: people, param: 'person' },
            { label: 'Steder', items: places, param: 'place' },
            { label: 'Temaer', items: topics, param: 'topic' },
            { label: 'Overordnet', items: themes, param: null },
          ].filter(({ items }) => items.length > 0).map(({ label, items, param }) => (
            <div key={label} className="contents">
              <dt className="text-muted">{label}</dt>
              <dd>
                {items.map((item, i) => (
                  <span key={item}>
                    {i > 0 && ', '}
                    {param ? (
                      <Link href={`/search?${param}=${encodeURIComponent(item)}`} className="hover:text-accent hover:underline">
                        {item}
                      </Link>
                    ) : item}
                  </span>
                ))}
              </dd>
            </div>
          ))}
        </dl>
      )
    }

    return (
      <div className="flex flex-col gap-3 border-t border-line p-4">
        <span className="text-xs text-muted">Metadata</span>
        <div className="flex flex-col gap-1">
          <span className="text-xs text-muted">Stemning</span>
          <div className="flex flex-wrap gap-1.5">
            {MOODS.map((m) => (
              <button
                key={m}
                onClick={() => setLocalMood((prev) => prev.includes(m) ? prev.filter((x) => x !== m) : [...prev, m])}
                className={`rounded border px-2 py-0.5 text-xs ${
                  localMood.includes(m) ? 'border-accent text-fg' : 'border-line text-muted hover:text-fg'
                }`}
              >
                {m}
              </button>
            ))}
          </div>
        </div>
        {[
          { label: 'Temaer', value: localTopics, set: setLocalTopics },
          { label: 'Personer', value: localPeople, set: setLocalPeople },
          { label: 'Steder', value: localPlaces, set: setLocalPlaces },
          { label: 'Temaer (overordnet)', value: localThemes, set: setLocalThemes },
        ].map(({ label, value, set }) => (
          <div key={label} className="flex flex-col gap-1">
            <span className="text-xs text-muted">{label}</span>
            <input
              value={value}
              onChange={(e) => set(e.target.value)}
              placeholder="Kommaseparert liste"
              className="rounded border border-line bg-bg px-2 py-1 text-sm text-fg focus:border-accent focus:outline-none"
            />
          </div>
        ))}
      </div>
    )
  }
)
