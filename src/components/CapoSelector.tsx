'use client'

const NOTE_OFFSET_NAMES: Record<number, string> = {
  0: '',
  1: '+1 semitone',
  2: '+2 semitones (whole step)',
  3: '+3 semitones (minor 3rd)',
  4: '+4 semitones (major 3rd)',
  5: '+5 semitones (perfect 4th)',
  6: '+6 semitones (tritone)',
  7: '+7 semitones (perfect 5th)',
  8: '+8 semitones',
  9: '+9 semitones (major 6th)',
  10: '+10 semitones',
  11: '+11 semitones',
  12: '+12 semitones (octave)',
}

interface Props {
  value: number
  onChange: (fret: number) => void
}

export default function CapoSelector({ value, onChange }: Props) {
  return (
    <div className="bg-gray-900 border border-gray-800 rounded-xl p-5 space-y-4">
      <div className="flex items-center justify-between">
        <h2 className="text-sm font-semibold text-gray-300 uppercase tracking-wider">
          Capo Position
        </h2>
        {value > 0 && (
          <span className="text-xs text-indigo-400 font-medium">
            Capo {value} → sounds {NOTE_OFFSET_NAMES[value]} higher
          </span>
        )}
      </div>

      {/* Fretboard-style buttons */}
      <div className="flex gap-1.5 flex-wrap">
        {Array.from({ length: 13 }, (_, i) => i).map(fret => (
          <button
            key={fret}
            onClick={() => onChange(fret)}
            className={`
              relative w-10 h-10 rounded-lg text-sm font-bold transition-all focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:ring-offset-1 focus:ring-offset-gray-900
              ${value === fret
                ? 'bg-indigo-600 text-white shadow-lg shadow-indigo-900/50 scale-110 border border-indigo-400'
                : 'bg-gray-800 text-gray-400 border border-gray-700 hover:bg-gray-700 hover:text-gray-200 hover:border-gray-500'
              }
            `}
            title={fret === 0 ? 'No capo' : `Capo fret ${fret}`}
          >
            {fret}
            {fret > 0 && value === fret && (
              <span className="absolute -top-1 -right-1 w-2 h-2 rounded-full bg-indigo-300" />
            )}
          </button>
        ))}
      </div>

      {/* Visual fretboard hint */}
      <div className="flex items-center gap-2 text-xs text-gray-600">
        <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
        </svg>
        <span>
          {value === 0
            ? 'No capo — chord shapes sound as written'
            : `Capo on fret ${value}: chord shapes transpose up ${value} semitone${value !== 1 ? 's'  : ''}`}
        </span>
      </div>
    </div>
  )
}
