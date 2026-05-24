'use client'

import { KeyAnalysis } from '@/lib/musicTheory'

interface Props {
  analysis: KeyAnalysis | null
  capo: number
  totalChords: number
}

function ConfidenceBar({ score }: { score: number }) {
  const pct = Math.round(score * 100)
  const color =
    score >= 0.85 ? 'bg-emerald-500' : score >= 0.65 ? 'bg-amber-500' : 'bg-red-500'
  const label =
    score >= 0.85 ? 'High confidence' : score >= 0.65 ? 'Medium confidence' : 'Low confidence'

  return (
    <div className="space-y-1.5">
      <div className="flex items-center justify-between text-xs">
        <span className="text-gray-500">{label}</span>
        <span className="text-gray-400 font-mono">{pct}% diatonic</span>
      </div>
      <div className="h-2 bg-gray-800 rounded-full overflow-hidden">
        <div
          className={`h-full rounded-full transition-all duration-500 ${color}`}
          style={{ width: `${pct}%` }}
        />
      </div>
    </div>
  )
}

function FamilyBadge({ family }: { family: string }) {
  const colors: Record<string, string> = {
    'Church': 'bg-blue-900/60 text-blue-300 border-blue-700',
    'Harmonic Minor': 'bg-purple-900/60 text-purple-300 border-purple-700',
    'Melodic Minor': 'bg-pink-900/60 text-pink-300 border-pink-700',
  }
  const cls = colors[family] ?? 'bg-gray-800 text-gray-300 border-gray-600'
  return (
    <span className={`text-xs font-semibold px-2.5 py-1 rounded-full border ${cls}`}>
      {family}
    </span>
  )
}

export default function KeyDisplay({ analysis, capo, totalChords }: Props) {
  if (!analysis) {
    return (
      <div className="bg-gray-900 border border-gray-800 rounded-xl p-8 text-center text-gray-600">
        <div className="text-5xl mb-4">♩</div>
        <p className="text-lg font-medium">Enter chords above to detect the key</p>
        <p className="text-sm mt-2">Supports 21 scales across church, harmonic, and melodic minor families</p>
      </div>
    )
  }

  const { bestKey, soundingKey, chordAnalysis, modulations, diatonicChords } = analysis
  const hasCapo = capo > 0

  return (
    <div className="bg-gray-900 border border-gray-800 rounded-xl overflow-hidden">
      {/* Main key banner */}
      <div className="bg-gradient-to-br from-indigo-950 to-gray-900 border-b border-gray-800 px-6 py-6">
        <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-4">
          <div>
            <p className="text-xs font-semibold text-indigo-400 uppercase tracking-wider mb-1">
              {hasCapo ? 'Played Key (chord shapes)' : 'Key'}
            </p>
            <h2 className="text-4xl font-bold text-white">
              {bestKey.root}{' '}
              <span className="text-indigo-300">{bestKey.mode}</span>
            </h2>
            {hasCapo && (
              <p className="text-sm text-gray-400 mt-2">
                Sounds as{' '}
                <span className="text-indigo-300 font-semibold">
                  {soundingKey.root} {soundingKey.mode}
                </span>
              </p>
            )}
          </div>
          <div className="flex flex-col items-end gap-2">
            <FamilyBadge family={bestKey.family} />
            <span className={`text-xs px-2.5 py-1 rounded-full border font-medium ${
              bestKey.confidence === 'high'
                ? 'bg-emerald-900/60 text-emerald-300 border-emerald-700'
                : bestKey.confidence === 'medium'
                ? 'bg-amber-900/60 text-amber-300 border-amber-700'
                : 'bg-red-900/60 text-red-300 border-red-700'
            }`}>
              {bestKey.confidence.charAt(0).toUpperCase() + bestKey.confidence.slice(1)} confidence
            </span>
          </div>
        </div>

        <div className="mt-5">
          <ConfidenceBar score={bestKey.score} />
        </div>
      </div>

      {/* Diatonic chords */}
      <div className="px-6 py-4 border-b border-gray-800">
        <p className="text-xs font-semibold text-gray-500 uppercase tracking-wider mb-3">
          Diatonic Chords (I–VII)
        </p>
        <div className="flex flex-wrap gap-2">
          {diatonicChords.map((chord, i) => (
            <span
              key={i}
              className="bg-emerald-900/50 text-emerald-300 border border-emerald-800 rounded-full px-3 py-1 text-sm font-medium"
            >
              {chord}
            </span>
          ))}
        </div>
      </div>

      {/* Chord-by-chord analysis */}
      {chordAnalysis.length > 0 && (
        <div className="px-6 py-4 border-b border-gray-800">
          <p className="text-xs font-semibold text-gray-500 uppercase tracking-wider mb-3">
            Chord Analysis
          </p>
          <div className="space-y-2">
            {chordAnalysis.map((ca, i) => {
              const statusColor = ca.isDiatonic
                ? 'text-emerald-400'
                : ca.borrowedFrom
                ? 'text-amber-400'
                : ca.isOutside
                ? 'text-red-400'
                : 'text-gray-500'

              return (
                <div
                  key={i}
                  className="flex items-center gap-3 text-sm"
                >
                  <span className="font-mono font-bold text-gray-200 w-12">{ca.chord}</span>
                  {hasCapo && ca.soundingChord !== ca.chord && (
                    <span className="text-gray-600 text-xs">→ {ca.soundingChord}</span>
                  )}
                  <span className={`text-xs ${statusColor} flex-1`}>
                    {ca.isDiatonic
                      ? 'diatonic'
                      : ca.borrowedFrom
                      ? `borrowed (${ca.borrowedFrom})`
                      : ca.isOutside
                      ? 'outside key'
                      : ''}
                  </span>
                </div>
              )
            })}
          </div>
        </div>
      )}

      {/* Modulation timeline */}
      {modulations.length > 0 && (
        <div className="px-6 py-4">
          <p className="text-xs font-semibold text-gray-500 uppercase tracking-wider mb-3">
            Key Modulations Detected
          </p>
          <div className="space-y-3">
            {/* Timeline bar */}
            <div className="flex h-8 rounded-lg overflow-hidden border border-gray-800">
              {/* Global key section */}
              <div
                className="flex items-center justify-center bg-indigo-900/60 text-xs text-indigo-300 font-medium border-r border-indigo-800 px-2"
                style={{
                  flex: modulations[0].startIndex,
                  minWidth: '3rem',
                }}
              >
                {bestKey.root}
              </div>
              {modulations.map((mod, i) => {
                const nextStart = modulations[i + 1]?.startIndex ?? totalChords
                return (
                  <div
                    key={i}
                    className="flex items-center justify-center text-xs font-medium border-r border-gray-700 px-2"
                    style={{
                      flex: nextStart - mod.startIndex,
                      minWidth: '3rem',
                      background: `hsl(${(i * 60 + 200) % 360}, 30%, 20%)`,
                      color: `hsl(${(i * 60 + 200) % 360}, 70%, 70%)`,
                    }}
                  >
                    {mod.newRoot}
                  </div>
                )
              })}
            </div>

            {/* Modulation details */}
            {modulations.map((mod, i) => (
              <div key={i} className="flex items-start gap-3 text-sm">
                <span className="text-gray-500 text-xs font-mono pt-0.5">
                  #{mod.startIndex + 1}–{mod.endIndex + 1}
                </span>
                <div>
                  <span className="text-gray-200 font-semibold">
                    → {mod.newRoot} {mod.newMode}
                  </span>
                  <span className="text-gray-500 text-xs ml-2">{mod.newFamily}</span>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {totalChords > 0 && modulations.length === 0 && (
        <div className="px-6 py-3 text-xs text-gray-600">
          No key modulations detected — progression stays in one key.
        </div>
      )}
    </div>
  )
}
