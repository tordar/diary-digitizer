import { NextResponse } from 'next/server'
import { getReadingOrder, monthKey } from '@/lib/reading-order'

interface TocMonth { key: string; count: number; firstId: string }
interface TocBook { id: string; name: string; count: number; firstId: string; months: TocMonth[] }

export async function GET() {
  const order = await getReadingOrder()
  const books: TocBook[] = []

  for (const e of order) {
    let book = books[books.length - 1]
    if (!book || book.id !== e.bookId) {
      book = { id: e.bookId, name: e.bookName, count: 0, firstId: e.id, months: [] }
      books.push(book)
    }
    book.count++
    const key = monthKey(e.date)
    let month = book.months[book.months.length - 1]
    if (!month || month.key !== key) {
      month = { key, count: 0, firstId: e.id }
      book.months.push(month)
    }
    month.count++
  }

  return NextResponse.json({ books, total: order.length })
}
