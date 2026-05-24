import { NextRequest, NextResponse } from 'next/server'
import { scrapeChords } from '@/lib/scraper'

export async function POST(req: NextRequest) {
  const body = await req.json()
  const { song, artist } = body as { song?: string; artist?: string }
  if (!song) return NextResponse.json({ error: 'Song name required' }, { status: 400 })
  const result = await scrapeChords(song, artist || '')
  return NextResponse.json(result)
}
