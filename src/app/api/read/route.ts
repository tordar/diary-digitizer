import { NextRequest, NextResponse } from 'next/server'
import { db } from '@/lib/db'
import { getReadingOrder, monthKey } from '@/lib/reading-order'
import { sliceWindow } from '@/lib/text-utils'

export async function GET(req: NextRequest) {
  const sp = req.nextUrl.searchParams
  const before = Math.min(50, Math.max(0, Number(sp.get('before') ?? 0) || 0))
  const after = Math.min(50, Math.max(0, Number(sp.get('after') ?? 15) || 0))

  const order = await getReadingOrder()
  if (order.length === 0) return NextResponse.json({ entries: [], start: 0, total: 0 })

  let index = -1
  const at = sp.get('at')
  const month = sp.get('month')
  const book = sp.get('book')
  if (at) index = order.findIndex((e) => e.id === at)
  else if (month) index = order.findIndex((e) => monthKey(e.date) === month)
  else if (book) index = order.findIndex((e) => e.bookId === book)
  if (index < 0) index = 0

  const { items, start } = sliceWindow(order, index, before, after)
  const rows = await db.entry.findMany({
    where: { id: { in: items.map((i) => i.id) } },
    select: {
      id: true,
      title: true,
      date: true,
      transcription: { select: { correctedText: true, rawText: true } },
      _count: { select: { pages: true } },
    },
  })
  const byId = new Map(rows.map((r) => [r.id, r]))

  const entries = items.map((item, i) => {
    const r = byId.get(item.id)
    return {
      id: item.id,
      index: start + i,
      title: r?.title ?? null,
      date: item.date,
      book: { id: item.bookId, name: item.bookName },
      text: r?.transcription?.correctedText ?? r?.transcription?.rawText ?? '',
      pageCount: r?._count.pages ?? 0,
    }
  })

  return NextResponse.json({ entries, start, total: order.length, target: order[index].id })
}
