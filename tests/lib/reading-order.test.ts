import { describe, it, expect } from 'vitest'
import { sliceWindow, highlightParts } from '@/lib/text-utils'

describe('sliceWindow', () => {
  const list = [0, 1, 2, 3, 4, 5, 6, 7, 8, 9]

  it('returns items around the index', () => {
    expect(sliceWindow(list, 5, 2, 2)).toEqual({ items: [3, 4, 5, 6, 7], start: 3 })
  })

  it('clamps at the start', () => {
    expect(sliceWindow(list, 1, 5, 1)).toEqual({ items: [0, 1, 2], start: 0 })
  })

  it('clamps at the end', () => {
    expect(sliceWindow(list, 9, 1, 5)).toEqual({ items: [8, 9], start: 8 })
  })
})

describe('highlightParts', () => {
  it('splits case-insensitively', () => {
    expect(highlightParts('Hei og hei', 'hei')).toEqual([
      { text: 'Hei', match: true },
      { text: ' og ', match: false },
      { text: 'hei', match: true },
    ])
  })

  it('returns the whole text when query is empty', () => {
    expect(highlightParts('abc', '')).toEqual([{ text: 'abc', match: false }])
  })

  it('does not throw on regex characters', () => {
    expect(highlightParts('a (b) c', '(b')).toEqual([
      { text: 'a ', match: false },
      { text: '(b', match: true },
      { text: ') c', match: false },
    ])
  })

  it('matches any word of a multi-word query', () => {
    const parts = highlightParts('Tur til Oslo med Jonas', 'oslo jonas')
    expect(parts.filter((p) => p.match).map((p) => p.text)).toEqual(['Oslo', 'Jonas'])
  })
})
