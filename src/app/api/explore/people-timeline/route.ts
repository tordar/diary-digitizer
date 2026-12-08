import { NextRequest, NextResponse } from 'next/server'
import { db, Prisma } from '@/lib/db'

export async function GET(req: NextRequest) {
  const peopleParam = req.nextUrl.searchParams.get('people')
  if (!peopleParam) return NextResponse.json([])

  const people = peopleParam.split(',').map((p) => p.trim()).filter(Boolean).slice(0, 30)
  if (people.length === 0) return NextResponse.json([])

  try {
    const data = await db.$queryRaw<{ person: string; year: number; month: number; count: bigint }[]>(
      Prisma.sql`
        SELECT person, year, month, COUNT(*)::bigint AS count
        FROM (
          SELECT
            unnest(em.people) AS person,
            EXTRACT(YEAR FROM e.date)::int AS year,
            EXTRACT(MONTH FROM e.date)::int AS month
          FROM entry_metadata em
          JOIN entries e ON e.id = em.entry_id
          WHERE e.status = 'approved'
            AND e.date IS NOT NULL
        ) sub
        WHERE person IN (${Prisma.join(people)})
        GROUP BY person, year, month
        ORDER BY person, year, month
      `
    )
    return NextResponse.json(data.map((r) => ({ ...r, count: Number(r.count) })))
  } catch (err) {
    console.error('[people-timeline]', err)
    return NextResponse.json({ error: String(err) }, { status: 500 })
  }
}
