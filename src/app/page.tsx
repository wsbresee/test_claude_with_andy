'use client'

import { useState, useEffect, useRef } from 'react'
import { detectKey, KeyAnalysis } from '@/lib/musicTheory'
import ChordInput from '@/components/ChordInput'
import SongSearch from '@/components/SongSearch'
import CapoSelector from '@/components/CapoSelector'
import KeyDisplay from '@/components/KeyDisplay'

function parseRawChords(raw: string): string[] {
  return raw
    .split(/[\s,\n\r]+/)
    .map(c => c.trim())
    .filter(Boolean)
}

export default function HomePage() {
  const [chordString, setChordString] = useState('')
  const [capoFret, setCapoFret] = useState(0)
  const [analysis, setAnalysis] = useState<KeyAnalysis | null>(null)
  const [isAnalyzing, setIsAnalyzing] = useState(false)
  const [scrapeSource, setScrapeSource] = useState('')
  const debounceRef = useRef<ReturnType<typeof setTimeout> | null>(null)

  function runAnalysis(chords: string[], capo: number) {
    if (chords.length === 0) {
      setAnalysis(null)
      return
    }
    setIsAnalyzing(true)
    try {
      const result = detectKey(chords, capo)
      setAnalysis(result)
    } catch (err) {
      console.error('Analysis error:', err)
      setAnalysis(null)
    } finally {
      setIsAnalyzing(false)
    }
  }

  // Auto-analyze on chord or capo change (500ms debounce)
  useEffect(() => {
    if (debounceRef.current) clearTimeout(debounceRef.current)
    const chords = parseRawChords(chordString)
    if (chords.length === 0) {
      setAnalysis(null)
      return
    }
    debounceRef.current = setTimeout(() => {
      runAnalysis(chords, capoFret)
    }, 500)
    return () => {
      if (debounceRef.current) clearTimeout(debounceRef.current)
    }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [chordString, capoFret])

  function handleAnalyzeClick() {
    const chords = parseRawChords(chordString)
    runAnalysis(chords, capoFret)
  }

  function handleChordsFound(chords: string, source: string) {
    setChordString(chords)
    setScrapeSource(source)
  }

  const chords = parseRawChords(chordString)

  return (
    <div className="min-h-screen bg-gray-950 text-gray-100">
      {/* Header */}
      <header className="border-b border-gray-800 bg-gray-950/80 backdrop-blur-sm sticky top-0 z-10">
        <div className="max-w-3xl mx-auto px-4 sm:px-6 py-4 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <span className="text-2xl" aria-hidden>🎸</span>
            <div>
              <h1 className="text-xl font-bold text-white tracking-tight">ChordKey</h1>
              <p className="text-xs text-gray-500">Identify the musical key of any song</p>
            </div>
          </div>
          {isAnalyzing && (
            <span className="text-xs text-indigo-400 animate-pulse">Analyzing…</span>
          )}
        </div>
      </header>

      {/* Main content */}
      <main className="max-w-3xl mx-auto px-4 sm:px-6 py-8 space-y-6">
        {/* Song Search */}
        <SongSearch onChordsFound={handleChordsFound} />

        {scrapeSource && (
          <div className="text-xs text-gray-600 -mt-2 px-1">
            Chords loaded from:{' '}
            <a href={scrapeSource} target="_blank" rel="noopener noreferrer" className="text-indigo-500 hover:underline truncate">
              {scrapeSource}
            </a>
          </div>
        )}

        {/* Chord Input */}
        <ChordInput
          value={chordString}
          onChange={setChordString}
          chordAnalysis={analysis?.chordAnalysis ?? null}
          onAnalyze={handleAnalyzeClick}
        />

        {/* Capo Selector */}
        <CapoSelector value={capoFret} onChange={setCapoFret} />

        {/* Key Analysis Display */}
        <KeyDisplay
          analysis={analysis}
          capo={capoFret}
          totalChords={chords.length}
        />
      </main>

      {/* Footer */}
      <footer className="border-t border-gray-800 mt-12 py-6 text-center text-xs text-gray-600">
        ChordKey — 21 scales including church modes, harmonic minor, and melodic minor
      </footer>
    </div>
  )
}
