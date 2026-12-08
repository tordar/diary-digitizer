import { describe, it, expect } from 'vitest'
import { sliceWindow, highlightParts, reflow } from '@/lib/text-utils'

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

describe('reflow', () => {
  it('joins a line onto the previous when it starts lowercase', () => {
    expect(reflow('Jeg har vært på en liten Shins nostalgi\nbølge den siste uka.')).toBe(
      'Jeg har vært på en liten Shins nostalgi bølge den siste uka.'
    )
  })

  it('keeps short heading lines', () => {
    expect(reflow('Shins\nJeg har vært på en liten tur')).toBe('Shins\nJeg har vært på en liten tur')
  })

  it('keeps blank-line paragraph breaks', () => {
    expect(reflow('18. Februar\n\nShins')).toBe('18. Februar\n\nShins')
  })

  it('joins long lines without end punctuation even before a capital', () => {
    expect(reflow('Vi dro sammen med mamma og pappa til\nOslo i går.')).toBe(
      'Vi dro sammen med mamma og pappa til Oslo i går.'
    )
  })

  it('keeps a break after a sentence-ending long line before a capital', () => {
    expect(reflow('lockdown og curfew kl. 21 hvor Lund.\nNeste dag var fin.')).toBe(
      'lockdown og curfew kl. 21 hvor Lund.\nNeste dag var fin.'
    )
  })
})

describe('reflow keeps structural lines', () => {
  it('does not join date lines or list items', () => {
    expect(reflow('Jeste dag med jobb før Roskilde.\n29. Juni\n- handle mat')).toBe(
      'Jeste dag med jobb før Roskilde.\n29. Juni\n- handle mat'
    )
  })

  it('does not join a date line onto a long unpunctuated line', () => {
    expect(reflow('Jeste dag med jobb før Roskilde og alt det\n29. Juni')).toBe(
      'Jeste dag med jobb før Roskilde og alt det\n29. Juni'
    )
  })

  it('joins across abbreviations like kl.', () => {
    expect(reflow('det lockdown og curfew kl.\n21 hvor Lund.')).toBe('det lockdown og curfew kl. 21 hvor Lund.')
  })

  it('joins medium-length lines before a capital', () => {
    expect(reflow('episode til og så jeg er\nFF er igjen.')).toBe('episode til og så jeg er FF er igjen.')
  })

  it('keeps all-caps headings', () => {
    expect(reflow('FØRSTE ORDENTLIGE DAG\nVi våkner opp i sola')).toBe('FØRSTE ORDENTLIGE DAG\nVi våkner opp i sola')
  })
})
