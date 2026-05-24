'use client'

import { useState } from 'react'

interface Props {
  onChordsFound: (chords: string, source: string) => void
}

export default function SongSearch({ onChordsFound }: Props) {
  const [song, setSong] = useState('')
  const [artist, setArtist] = useState('')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [source, setSource] = useState<string | null>(null)

  async function handleSearch() {
    if (!song.trim()) return
    setLoading(true)
    setError(null)
    setSource(null)

    try {
      const resp = await fetch('/api/scrape', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ song: song.trim(), artist: artist.trim() }),
      })
      const data = await resp.json()

      if (data.error && !data.chords?.length) {
        setError(data.error)
      } else if (data.chords && data.chords.length > 0) {
        setSource(data.source)
        onChordsFound(data.chords.join(' '), data.source)
      } else {
        setError('No chords found. Try adding the artist name or type chords manually.')
      }
    } catch {
      setError('Network error. Please try again.')
    } finally {
      setLoading(false)
    }
  }

  function handleKeyDown(e: React.KeyboardEvent) {
    if (e.key === 'Enter') handleSearch()
  }

  return (
    <div className="bg-gray-900 border border-gray-800 rounded-xl p-5 space-y-4">
      <div className="flex items-center justify-between">
        <h2 className="text-sm font-semibold text-gray-300 uppercase tracking-wider">
          Find Song Chords
        </h2>
        <span className="text-xs text-gray-600">Searches the web automatically</span>
      </div>

      <div className="flex flex-col sm:flex-row gap-3">
        <div className="flex-1">
          <label className="block text-xs text-gray-500 mb-1">Song name</label>
          <input
            type="text"
            value={song}
            onChange={e => setSong(e.target.value)}
            onKeyDown={handleKeyDown}
            placeholder="e.g. Wonderwall"
            className="w-full bg-gray-950 border border-gray-700 rounded-lg px-4 py-2.5 text-gray-100 placeholder-gray-600 focus:outline-none focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500 text-sm transition-colors"
          />
        </div>
        <div className="flex-1">
          <label className="block text-xs text-gray-500 mb-1">Artist (optional)</label>
          <input
            type="text"
            value={artist}
            onChange={e => setArtist(e.target.value)}
            onKeyDown={handleKeyDown}
            placeholder="e.g. Oasis"
            className="w-full bg-gray-950 border border-gray-700 rounded-lg px-4 py-2.5 text-gray-100 placeholder-gray-600 focus:outline-none focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500 text-sm transition-colors"
          />
        </div>
      </div>

      <button
        onClick={handleSearch}
        disabled={!song.trim() || loading}
        className="w-full bg-gray-800 hover:bg-gray-700 disabled:bg-gray-850 disabled:text-gray-600 text-gray-200 font-semibold py-2.5 px-6 rounded-lg transition-colors flex items-center justify-center gap-2 focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:ring-offset-2 focus:ring-offset-gray-900 border border-gray-700"
      >
        {loading ? (
          <>
            <span className="animate-spin w-4 h-4 border-2 border-indigo-400 border-t-transparent rounded-full inline-block" />
            Searching for chords…
          </>
        ) : (
          <>
            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
            </svg>
            Find Chords
          </>
        )}
      </button>

      {error && (
        <div className="flex items-start gap-2 text-sm text-red-400 bg-red-950/50 border border-red-900 rounded-lg px-3 py-2.5">
          <svg className="w-4 h-4 mt-0.5 flex-shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4m0 4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
          </svg>
          {error}
        </div>
      )}

      {source && !error && (
        <div className="text-xs text-gray-500 truncate">
          Source:{' '}
          <a href={source} target="_blank" rel="noopener noreferrer" className="text-indigo-400 hover:underline">
            {source}
          </a>
        </div>
      )}
    </div>
  )
}
