import { db } from '@/lib/db'

export type OrderedEntry = { id: string; bookId: string; bookName: string; date: string | null }

// Canonical reading order: book (by earliest entry date), then date asc nulls last, then createdAt.
export async function getReadingOrder(): Promise<OrderedEntry[]> {
  const rows = await db.$queryRaw<{ id: string; book_id: string; book_name: string; date: Date | null }[]>`
    WITH book_start AS (
      SELECT book_id, MIN(date) AS first_date FROM entries WHERE status = 'approved' GROUP BY book_id
    )
    SELECT e.id, e.book_id, b.name AS book_name, e.date
    FROM entries e
    JOIN books b ON b.id = e.book_id
    JOIN book_start bs ON bs.book_id = e.book_id
    WHERE e.status = 'approved'
    ORDER BY bs.first_date ASC NULLS LAST, b.name ASC, e.date ASC NULLS LAST, e.created_at ASC
  `
  return rows.map((r) => ({
    id: r.id,
    bookId: r.book_id,
    bookName: r.book_name,
    date: r.date ? r.date.toISOString().slice(0, 10) : null,
  }))
}

export function monthKey(date: string | null): string {
  return date ? date.slice(0, 7) : 'none'
}
