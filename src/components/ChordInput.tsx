'use client'

import { ChordAnalysis } from '@/lib/musicTheory'

interface Props {
  value: string
  onChange: (v: string) => void
  chordAnalysis: ChordAnalysis[] | null
  onAnalyze: () => void
}

function getChordColor(a: ChordAnalysis): string {
  if (a.isDiatonic) return 'bg-emerald-900 text-emerald-300 border-emerald-700'
  if (a.borrowedFrom) return 'bg-amber-900 text-amber-300 border-amber-700'
  if (a.isOutside) return 'bg-red-900 text-red-300 border-red-700'
  return 'bg-gray-800 text-gray-300 border-gray-600'
}

function parseRawChords(raw: string): string[] {
  return raw
    .split(/[\s,\n\r]+/)
    .map(c => c.trim())
    .filter(Boolean)
}

export default function ChordInput({ value, onChange, chordAnalysis, onAnalyze }: Props) {
  const chords = parseRawChords(value)

  return (
    <div className="bg-gray-900 border border-gray-800 rounded-xl p-5 space-y-4">
      <div className="flex items-center justify-between">
        <label className="text-sm font-semibold text-gray-300 uppercase tracking-wider">
          Chord Progression
        </label>
        <span className="text-xs text-gray-500">
          {chords.length} chord{chords.length !== 1 ? 's' : ''}
        </span>
      </div>

      <textarea
        className="w-full bg-gray-950 border border-gray-700 rounded-lg px-4 py-3 text-gray-100 placeholder-gray-600 focus:outline-none focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500 font-mono text-sm resize-none transition-colors"
        rows={3}
        placeholder="e.g. Am F C G   or   Am, F, C, G"
        value={value}
        onChange={e => onChange(e.target.value)}
        spellCheck={false}
      />

      {/* Chord pills */}
      {chords.length > 0 && (
        <div className="flex flex-wrap gap-2 min-h-[2rem]">
          {chords.map((chord, i) => {
            const analysis = chordAnalysis?.[i]
            const colorClass = analysis
              ? getChordColor(analysis)
              : 'bg-gray-800 text-gray-300 border-gray-600'
            return (
              <span
                key={i}
                className={`inline-flex items-center px-3 py-1 rounded-full border text-sm font-medium transition-colors ${colorClass}`}
                title={
                  analysis?.borrowedFrom
                    ? `Borrowed from ${analysis.borrowedFrom}`
                    : analysis?.isOutside
                    ? 'Outside the key'
                    : analysis?.isDiatonic
                    ? 'Diatonic'
                    : ''
                }
              >
                {chord}
              </span>
            )
          })}
        </div>
      )}

      {/* Legend */}
      {chordAnalysis && chordAnalysis.length > 0 && (
        <div className="flex flex-wrap gap-4 text-xs text-gray-400">
          <span className="flex items-center gap-1.5">
            <span className="w-2.5 h-2.5 rounded-full bg-emerald-600 inline-block" />
            Diatonic
          </span>
          <span className="flex items-center gap-1.5">
            <span className="w-2.5 h-2.5 rounded-full bg-amber-600 inline-block" />
            Borrowed
          </span>
          <span className="flex items-center gap-1.5">
            <span className="w-2.5 h-2.5 rounded-full bg-red-700 inline-block" />
            Outside key
          </span>
        </div>
      )}

      <div className="flex items-center gap-3">
        <button
          onClick={onAnalyze}
          disabled={chords.length === 0}
          className="flex-1 bg-indigo-600 hover:bg-indigo-500 disabled:bg-gray-800 disabled:text-gray-600 text-white font-semibold py-2.5 px-6 rounded-lg transition-colors focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:ring-offset-2 focus:ring-offset-gray-900"
        >
          Analyze Key
        </button>
        {value && (
          <button
            onClick={() => onChange('')}
            className="text-gray-500 hover:text-gray-300 text-sm px-3 py-2 rounded-lg hover:bg-gray-800 transition-colors"
          >
            Clear
          </button>
        )}
      </div>
    </div>
  )
}
