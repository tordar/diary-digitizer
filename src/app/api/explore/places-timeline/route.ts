import { NextRequest, NextResponse } from 'next/server'
import { db, Prisma } from '@/lib/db'

export async function GET(req: NextRequest) {
  const placesParam = req.nextUrl.searchParams.get('places')
  if (!placesParam) return NextResponse.json([])

  const places = placesParam.split(',').map((p) => p.trim()).filter(Boolean).slice(0, 30)
  if (places.length === 0) return NextResponse.json([])

  try {
    const data = await db.$queryRaw<{ place: string; year: number; month: number; count: bigint }[]>(
      Prisma.sql`
        SELECT place, year, month, COUNT(*)::bigint AS count
        FROM (
          SELECT
            unnest(em.places) AS place,
            EXTRACT(YEAR FROM e.date)::int AS year,
            EXTRACT(MONTH FROM e.date)::int AS month
          FROM entry_metadata em
          JOIN entries e ON e.id = em.entry_id
          WHERE e.status = 'approved'
            AND e.date IS NOT NULL
        ) sub
        WHERE place IN (${Prisma.join(places)})
        GROUP BY place, year, month
        ORDER BY place, year, month
      `
    )
    return NextResponse.json(data.map((r) => ({ ...r, count: Number(r.count) })))
  } catch (err) {
    console.error('[places-timeline]', err)
    return NextResponse.json({ error: String(err) }, { status: 500 })
  }
}
