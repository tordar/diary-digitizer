import { NextRequest, NextResponse } from 'next/server'
import { getReadingOrder } from '@/lib/reading-order'

export async function GET(_req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params
  const order = await getReadingOrder()
  const index = order.findIndex((e) => e.id === id)
  if (index < 0) return NextResponse.json({ error: 'Not found' }, { status: 404 })

  const current = order[index]
  const inBook = order.filter((e) => e.bookId === current.bookId)

  return NextResponse.json({
    prev: order[index - 1]?.id ?? null,
    next: order[index + 1]?.id ?? null,
    indexInBook: inBook.findIndex((e) => e.id === id) + 1,
    bookCount: inBook.length,
    bookName: current.bookName,
  })
}
