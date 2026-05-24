// ─────────────────────────────────────────────────────────────
//  Music Theory Engine
// ─────────────────────────────────────────────────────────────

const NOTES = ['C', 'C#', 'D', 'D#', 'E', 'F', 'F#', 'G', 'G#', 'A', 'A#', 'B']

const ENHARMONICS: Record<string, string> = {
  Db: 'C#', Eb: 'D#', Fb: 'E', Gb: 'F#', Ab: 'G#', Bb: 'A#', Cb: 'B',
  'E#': 'F', 'B#': 'C',
}

const SCALE_DEFINITIONS: Record<string, number[]> = {
  // Church modes
  'Ionian (Major)': [0, 2, 4, 5, 7, 9, 11],
  'Dorian': [0, 2, 3, 5, 7, 9, 10],
  'Phrygian': [0, 1, 3, 5, 7, 8, 10],
  'Lydian': [0, 2, 4, 6, 7, 9, 11],
  'Mixolydian': [0, 2, 4, 5, 7, 9, 10],
  'Aeolian (Natural Minor)': [0, 2, 3, 5, 7, 8, 10],
  'Locrian': [0, 1, 3, 5, 6, 8, 10],
  // Harmonic minor modes
  'Harmonic Minor': [0, 2, 3, 5, 7, 8, 11],
  'Locrian ♮6': [0, 1, 3, 5, 6, 9, 10],
  'Ionian ♯5': [0, 2, 4, 5, 8, 9, 11],
  'Dorian ♯4': [0, 2, 3, 6, 7, 9, 10],
  'Phrygian Dominant': [0, 1, 4, 5, 7, 8, 10],
  'Lydian ♯2': [0, 3, 4, 6, 7, 9, 11],
  'Super Locrian ♭♭7': [0, 1, 3, 4, 6, 8, 9],
  // Melodic minor modes
  'Melodic Minor': [0, 2, 3, 5, 7, 9, 11],
  'Dorian ♭2': [0, 1, 3, 5, 7, 9, 10],
  'Lydian Augmented': [0, 2, 4, 6, 8, 9, 11],
  'Lydian Dominant': [0, 2, 4, 6, 7, 9, 10],
  'Mixolydian ♭6': [0, 2, 4, 5, 7, 8, 10],
  'Locrian ♮2': [0, 2, 3, 5, 6, 8, 10],
  'Altered': [0, 1, 3, 4, 6, 8, 10],
}

const SCALE_FAMILIES: Record<string, string> = {
  'Ionian (Major)': 'Church', 'Dorian': 'Church', 'Phrygian': 'Church',
  'Lydian': 'Church', 'Mixolydian': 'Church', 'Aeolian (Natural Minor)': 'Church', 'Locrian': 'Church',
  'Harmonic Minor': 'Harmonic Minor', 'Locrian ♮6': 'Harmonic Minor', 'Ionian ♯5': 'Harmonic Minor',
  'Dorian ♯4': 'Harmonic Minor', 'Phrygian Dominant': 'Harmonic Minor', 'Lydian ♯2': 'Harmonic Minor',
  'Super Locrian ♭♭7': 'Harmonic Minor',
  'Melodic Minor': 'Melodic Minor', 'Dorian ♭2': 'Melodic Minor', 'Lydian Augmented': 'Melodic Minor',
  'Lydian Dominant': 'Melodic Minor', 'Mixolydian ♭6': 'Melodic Minor', 'Locrian ♮2': 'Melodic Minor',
  'Altered': 'Melodic Minor',
}

// Tiebreaker: how likely each mode is to be a functional tonal centre in real music.
// Only applies when two keys have the same weighted score — does not override a better raw score.
const MODE_PREFERENCE: Record<string, number> = {
  'Ionian (Major)': 1.00,
  'Aeolian (Natural Minor)': 0.95,
  'Dorian': 0.85,
  'Mixolydian': 0.85,
  'Phrygian Dominant': 0.78,
  'Harmonic Minor': 0.78,
  'Phrygian': 0.72,
  'Lydian': 0.70,
  'Melodic Minor': 0.68,
  'Lydian Dominant': 0.62,
  'Mixolydian ♭6': 0.58,
  'Dorian ♭2': 0.50,
  'Lydian Augmented': 0.50,
  'Ionian ♯5': 0.48,
  'Dorian ♯4': 0.45,
  'Locrian ♮2': 0.40,
  'Lydian ♯2': 0.38,
  'Locrian ♮6': 0.32,
  'Altered': 0.30,
  'Super Locrian ♭♭7': 0.18,
  'Locrian': 0.05, // Almost never a functional tonal centre; only flag when nothing else fits
}

// ─── Exported Types ──────────────────────────────────────────

export interface ChordAnalysis {
  chord: string
  soundingChord: string
  isDiatonic: boolean
  borrowedFrom: string | null
  isOutside: boolean
}

export interface Modulation {
  startIndex: number
  endIndex: number
  newRoot: string
  newMode: string
  newFamily: string
}

export interface KeyAnalysis {
  bestKey: {
    root: string
    mode: string
    family: string
    score: number
    confidence: 'high' | 'medium' | 'low'
  }
  soundingKey: {
    root: string
    mode: string
  }
  chordAnalysis: ChordAnalysis[]
  modulations: Modulation[]
  diatonicChords: string[]
}

// ─── Helpers ─────────────────────────────────────────────────

export function normalizeNote(note: string): string {
  if (ENHARMONICS[note]) return ENHARMONICS[note]
  return note
}

export function noteToIndex(note: string): number {
  const n = normalizeNote(note)
  const idx = NOTES.indexOf(n)
  return idx >= 0 ? idx : 0
}

function indexToNote(idx: number): string {
  return NOTES[((idx % 12) + 12) % 12]
}

// ─── Chord Parsing ───────────────────────────────────────────

type ParsedChord = {
  root: string
  quality: 'major' | 'minor' | 'diminished' | 'augmented' | 'sus2' | 'sus4' | 'unknown'
  bass?: string
  original: string
}

export function parseChord(chord: string): ParsedChord | null {
  if (!chord || typeof chord !== 'string') return null
  const raw = chord.trim()
  if (!raw) return null

  // Match root note (A–G with optional # or b)
  const rootMatch = raw.match(/^([A-G][#b]?)/)
  if (!rootMatch) return null
  const rawRoot = rootMatch[1]
  const root = normalizeNote(rawRoot)

  // Remainder after root
  let rest = raw.slice(rawRoot.length)

  // Extract slash chord bass
  let bass: string | undefined
  const slashIdx = rest.lastIndexOf('/')
  if (slashIdx >= 0) {
    const bassRaw = rest.slice(slashIdx + 1)
    if (/^[A-G][#b]?$/.test(bassRaw)) {
      bass = normalizeNote(bassRaw)
    }
    rest = rest.slice(0, slashIdx)
  }

  // Determine quality
  let quality: ParsedChord['quality'] = 'major'

  // Diminished variants: dim, °, ø, o, m7b5, min7b5, ø7
  if (/^(dim|°|o(?!\w))/.test(rest) || /^(m7b5|min7b5|ø|Ø)/.test(rest)) {
    quality = 'diminished'
  }
  // Augmented: aug, +
  else if (/^(aug|\+)/.test(rest)) {
    quality = 'augmented'
  }
  // sus2 / C2
  else if (/^(sus2|2(?!\d))/.test(rest)) {
    quality = 'sus2'
  }
  // sus4 / sus
  else if (/^(sus4|sus(?!2))/.test(rest)) {
    quality = 'sus4'
  }
  // minor: m, min (but not maj)
  else if (/^(min|m(?!aj))/.test(rest)) {
    quality = 'minor'
  }
  // major: maj, M, Δ
  else if (/^(maj|M(?!\d)|Δ)/.test(rest)) {
    quality = 'major'
  }

  return { root, quality, bass, original: raw }
}

// ─── Diatonic Chords ─────────────────────────────────────────

function buildDiatonicChords(rootIndex: number, intervals: number[]): Array<{ root: number; quality: string }> {
  const chords: Array<{ root: number; quality: string }> = []
  for (let i = 0; i < intervals.length; i++) {
    const degreeRoot = (rootIndex + intervals[i]) % 12
    const third = (intervals[(i + 2) % 7] - intervals[i] + 12) % 12
    const fifth = (intervals[(i + 4) % 7] - intervals[i] + 12) % 12
    let quality: string
    if (third === 4 && fifth === 7) quality = 'major'
    else if (third === 3 && fifth === 7) quality = 'minor'
    else if (third === 3 && fifth === 6) quality = 'diminished'
    else if (third === 4 && fifth === 8) quality = 'augmented'
    else if (third === 2) quality = 'sus2'
    else if (third === 5) quality = 'sus4'
    else quality = 'major' // fallback
    chords.push({ root: degreeRoot, quality })
  }
  return chords
}

function diatonicChordsDisplay(rootIndex: number, intervals: number[]): string[] {
  const diatonic = buildDiatonicChords(rootIndex, intervals)
  return diatonic.map(({ root, quality }) => {
    const noteName = indexToNote(root)
    if (quality === 'major') return noteName
    if (quality === 'minor') return noteName + 'm'
    if (quality === 'diminished') return noteName + 'dim'
    if (quality === 'augmented') return noteName + 'aug'
    if (quality === 'sus2') return noteName + 'sus2'
    if (quality === 'sus4') return noteName + 'sus4'
    return noteName
  })
}

// ─── Chord Transposition ─────────────────────────────────────

export function transposeChord(chord: string, semitones: number): string {
  const parsed = parseChord(chord)
  if (!parsed) return chord
  const newRootIdx = (noteToIndex(parsed.root) + semitones + 12) % 12
  const newRoot = indexToNote(newRootIdx)
  // Reconstruct chord: strip original root, prefix new root
  const rawRoot = chord.match(/^([A-G][#b]?)/)?.[1] ?? ''
  const rest = chord.slice(rawRoot.length)
  // Handle slash chord bass transposition
  const slashIdx = rest.lastIndexOf('/')
  if (slashIdx >= 0) {
    const bassRaw = rest.slice(slashIdx + 1)
    if (/^[A-G][#b]?$/.test(bassRaw)) {
      const newBassIdx = (noteToIndex(normalizeNote(bassRaw)) + semitones + 12) % 12
      return newRoot + rest.slice(0, slashIdx) + '/' + indexToNote(newBassIdx)
    }
  }
  return newRoot + rest
}

export function transposeChords(chords: string[], semitones: number): string[] {
  return chords.map(c => transposeChord(c, semitones))
}

// ─── Key Scoring ─────────────────────────────────────────────

interface ScoreResult {
  score: number         // raw diatonic fraction (for internal use)
  weightedScore: number // diatonic=1.0, borrowed=0.5, outside=0 (for ranking)
  diatonic: boolean[]
  borrowedFrom: (string | null)[]
}

function checkBorrowedSource(
  parsed: ParsedChord,
  rootIndex: number,
): string | null {
  // Check parallel major/minor (Ionian + Aeolian)
  const parallelSources: Array<[string, number[]]> = [
    ['parallel major', SCALE_DEFINITIONS['Ionian (Major)']],
    ['parallel minor', SCALE_DEFINITIONS['Aeolian (Natural Minor)']],
    ['Dorian mode', SCALE_DEFINITIONS['Dorian']],
    ['Phrygian mode', SCALE_DEFINITIONS['Phrygian']],
    ['Lydian mode', SCALE_DEFINITIONS['Lydian']],
    ['Mixolydian mode', SCALE_DEFINITIONS['Mixolydian']],
    ['Harmonic Minor', SCALE_DEFINITIONS['Harmonic Minor']],
    ['Phrygian Dominant', SCALE_DEFINITIONS['Phrygian Dominant']],
    ['Melodic Minor', SCALE_DEFINITIONS['Melodic Minor']],
  ]

  const chordRootIdx = noteToIndex(parsed.root)

  for (const [sourceName, intervals] of parallelSources) {
    const diatonic = buildDiatonicChords(rootIndex, intervals)
    for (const d of diatonic) {
      if (d.root === chordRootIdx && d.quality === parsed.quality) {
        return sourceName
      }
    }
  }

  // Secondary dominant: V (major) of any diatonic degree (in the global key C major for example)
  // A secondary dominant is a major chord whose root is a perfect 5th above a diatonic chord
  const globalIntervals = SCALE_DEFINITIONS['Ionian (Major)']
  const diatonicOfKey = buildDiatonicChords(rootIndex, globalIntervals)
  for (const dChord of diatonicOfKey) {
    // V of X: major chord a P5 above dChord
    const fifthAbove = (dChord.root + 7) % 12
    if (fifthAbove === chordRootIdx && parsed.quality === 'major') {
      return `secondary dominant (V/${indexToNote(dChord.root)})`
    }
  }

  // Neapolitan: bII major
  const neapolitanRoot = (rootIndex + 1) % 12
  if (chordRootIdx === neapolitanRoot && parsed.quality === 'major') {
    return 'Neapolitan (♭II)'
  }

  // Relative major/minor
  const relativeMajorRoot = (rootIndex + 3) % 12
  const relativeMinorRoot = (rootIndex - 3 + 12) % 12
  const relMajDiatonic = buildDiatonicChords(relativeMajorRoot, SCALE_DEFINITIONS['Ionian (Major)'])
  const relMinDiatonic = buildDiatonicChords(relativeMinorRoot, SCALE_DEFINITIONS['Aeolian (Natural Minor)'])
  for (const d of relMajDiatonic) {
    if (d.root === chordRootIdx && d.quality === parsed.quality) return 'relative major'
  }
  for (const d of relMinDiatonic) {
    if (d.root === chordRootIdx && d.quality === parsed.quality) return 'relative minor'
  }

  return null
}

export function scoreKey(
  parsedChords: Array<ParsedChord | null>,
  rootIndex: number,
  scaleName: string,
): ScoreResult {
  const intervals = SCALE_DEFINITIONS[scaleName]
  if (!intervals) return { score: 0, weightedScore: 0, diatonic: [], borrowedFrom: [] }

  const diatonic = buildDiatonicChords(rootIndex, intervals)
  const validChords = parsedChords.filter(Boolean) as ParsedChord[]

  if (validChords.length === 0) return { score: 0, weightedScore: 0, diatonic: [], borrowedFrom: [] }

  const isDiatonic: boolean[] = []
  const borrowedFrom: (string | null)[] = []

  for (const parsed of validChords) {
    const chordRootIdx = noteToIndex(parsed.root)
    let found = false
    for (const d of diatonic) {
      if (d.root === chordRootIdx && d.quality === parsed.quality) {
        found = true
        break
      }
      // sus chords can match major/minor diatonic chords loosely
      if (
        d.root === chordRootIdx &&
        (parsed.quality === 'sus2' || parsed.quality === 'sus4') &&
        (d.quality === 'major' || d.quality === 'minor')
      ) {
        found = true
        break
      }
    }
    isDiatonic.push(found)
    if (found) {
      borrowedFrom.push(null)
    } else {
      const borrowed = checkBorrowedSource(parsed, rootIndex)
      borrowedFrom.push(borrowed)
    }
  }

  const diatonicCount = isDiatonic.filter(Boolean).length
  const borrowedCount = borrowedFrom.filter(b => b !== null).length
  const score = diatonicCount / validChords.length
  // Weighted: diatonic full credit, borrowed half credit, truly outside = 0
  const weightedScore = (diatonicCount + 0.5 * borrowedCount) / validChords.length

  return { score, weightedScore, diatonic: isDiatonic, borrowedFrom }
}

// ─── Best Key ────────────────────────────────────────────────

interface BestKeyCandidate {
  root: string
  rootIndex: number
  mode: string
  family: string
  score: number
  diatonic: boolean[]
  borrowedFrom: (string | null)[]
  diatonicChords: string[]
}

/**
 * Tiebreaker bonus: rewards keys where the first or last chord is the tonic,
 * or the most-repeated root is the tonic.
 * Only meaningful when two keys score identically — kept tiny so it never
 * overrides a genuinely better raw score.
 */
function computeTonicBonus(
  parsedChords: Array<ParsedChord | null>,
  rootIndex: number,
  intervals: number[],
): number {
  const diatonic = buildDiatonicChords(rootIndex, intervals)
  const tonic = diatonic[0]
  const valid = parsedChords.filter(Boolean) as ParsedChord[]
  if (valid.length === 0) return 0

  let bonus = 0

  // First chord is the tonic
  if (noteToIndex(valid[0].root) === tonic.root && valid[0].quality === tonic.quality) bonus += 0.15
  // Last chord is the tonic
  const last = valid[valid.length - 1]
  if (noteToIndex(last.root) === tonic.root && last.quality === tonic.quality) bonus += 0.10
  // Most-frequent root is the tonic
  const freq: Record<number, number> = {}
  valid.forEach(c => { const i = noteToIndex(c.root); freq[i] = (freq[i] ?? 0) + 1 })
  const topRoot = Number(Object.entries(freq).sort((a, b) => b[1] - a[1])[0]?.[0] ?? -1)
  if (topRoot === tonic.root) bonus += 0.05

  return bonus
}

/**
 * Find the best key for a set of chords.
 * @param useTonicBonus  When true (default) rewards keys whose I chord matches
 *   the first/last chord — great for the full song.  Set false for modulation
 *   windows where the first chord is not necessarily the new tonic.
 */
function findBestKey(
  parsedChords: Array<ParsedChord | null>,
  { useTonicBonus = true }: { useTonicBonus?: boolean } = {},
): BestKeyCandidate {
  let best: BestKeyCandidate | null = null
  let bestEffective = -1

  for (let r = 0; r < 12; r++) {
    for (const [scaleName, intervals] of Object.entries(SCALE_DEFINITIONS)) {
      const result = scoreKey(parsedChords, r, scaleName)
      const modePref = MODE_PREFERENCE[scaleName] ?? 0.5
      const tonicBonus = useTonicBonus ? computeTonicBonus(parsedChords, r, intervals) : 0
      // Primary ranking: weighted score
      // Tiebreaker 1 (optional): tonic context — weight kept small so it never overrides a better score
      // Tiebreaker 2: mode commonality — tiny, just breaks pure ties
      const effective = result.weightedScore + tonicBonus * 0.10 + modePref * 0.001

      if (effective > bestEffective) {
        bestEffective = effective
        best = {
          root: indexToNote(r),
          rootIndex: r,
          mode: scaleName,
          family: SCALE_FAMILIES[scaleName] ?? 'Church',
          score: result.weightedScore,
          diatonic: result.diatonic,
          borrowedFrom: result.borrowedFrom,
          diatonicChords: diatonicChordsDisplay(r, intervals),
        }
      }
    }
  }

  return best ?? {
    root: 'C',
    rootIndex: 0,
    mode: 'Ionian (Major)',
    family: 'Church',
    score: 0,
    diatonic: [],
    borrowedFrom: [],
    diatonicChords: diatonicChordsDisplay(0, SCALE_DEFINITIONS['Ionian (Major)']),
  }
}

// ─── Modulation Detection ────────────────────────────────────

export function detectModulations(chords: string[]): Modulation[] {
  if (chords.length <= 4) return []

  const parsedChords = chords.map(parseChord)
  const WINDOW = 4

  // Home key: first window, WITH tonic bonus (first chord often is the tonic).
  // Using all chords risks picking a "compromise" key that weakly spans both halves.
  const homeKey = findBestKey(parsedChords.slice(0, Math.min(WINDOW, parsedChords.length)), { useTonicBonus: true })

  const modulations: Modulation[] = []

  let currentKey = { root: homeKey.root, mode: homeKey.mode, family: homeKey.family }
  let pendingModulation: { start: number; root: string; mode: string; family: string; count: number } | null = null

  for (let i = 0; i <= chords.length - WINDOW; i++) {
    const windowParsed = parsedChords.slice(i, i + WINDOW)
    // No tonic bonus for windows — the first chord of a window is not necessarily the new tonic
    const windowBest = findBestKey(windowParsed, { useTonicBonus: false })

    const keyChanged = windowBest.root !== currentKey.root || windowBest.mode !== currentKey.mode

    // Check for tonal motion in the new key (I+V present, or cadential motion)
    const windowIntervals = SCALE_DEFINITIONS[windowBest.mode]
    const hasTonalMotion = windowIntervals
      ? checkTonalMotion(windowParsed, windowBest.rootIndex, windowIntervals)
      : false

    // If the home key still explains this window well (≥ 0.70 weighted), it's just
    // borrowing / modal mixture — not a genuine key centre change.
    const homeKeyOnWindow = scoreKey(windowParsed, homeKey.rootIndex, homeKey.mode)
    const homeStillFits = homeKeyOnWindow.weightedScore >= 0.70

    if (keyChanged && hasTonalMotion && !homeStillFits) {
      if (
        pendingModulation &&
        pendingModulation.root === windowBest.root &&
        pendingModulation.mode === windowBest.mode
      ) {
        pendingModulation.count++
        if (pendingModulation.count >= 2) {
          // Confirmed: two consecutive windows agree on the new key
          modulations.push({
            startIndex: pendingModulation.start,
            endIndex: Math.min(i + WINDOW - 1, chords.length - 1),
            newRoot: pendingModulation.root,
            newMode: pendingModulation.mode,
            newFamily: pendingModulation.family,
          })
          currentKey = { root: pendingModulation.root, mode: pendingModulation.mode, family: pendingModulation.family }
          pendingModulation = null
        }
      } else {
        pendingModulation = {
          start: i,
          root: windowBest.root,
          mode: windowBest.mode,
          family: windowBest.family,
          count: 1,
        }
      }
    } else if (!keyChanged) {
      // Window matches current key → cancel any pending modulation
      pendingModulation = null
    }
    // If keyChanged but no tonal motion: could be a borrowed chord or tonicisation; ignore.
  }

  return modulations
}

function checkTonalMotion(
  windowParsed: Array<ParsedChord | null>,
  rootIndex: number,
  intervals: number[],
): boolean {
  const diatonic = buildDiatonicChords(rootIndex, intervals)
  const tonic = diatonic[0]
  const supertonic = diatonic[1]
  const dominant = diatonic[4]
  const subdominant = diatonic[3]

  const valid = windowParsed.filter(Boolean) as ParsedChord[]
  const rootsInWindow = new Set(valid.map(c => noteToIndex(c.root)))

  // Strong tonal motion: I is present alongside V or IV.
  // This catches I-V-vi-IV, I-IV-V-I, vi-IV-I-V etc.
  const hasI = rootsInWindow.has(tonic.root)
  const hasV = rootsInWindow.has(dominant.root)
  const hasIV = subdominant && rootsInWindow.has(subdominant.root)
  if (hasI && (hasV || hasIV)) return true

  // Sequential cadential motion
  for (let i = 0; i < valid.length - 1; i++) {
    const cur = noteToIndex(valid[i].root)
    const next = noteToIndex(valid[i + 1].root)
    if (cur === dominant.root && next === tonic.root) return true   // V → I
    if (cur === supertonic.root && next === dominant.root) return true // ii → V
    if (subdominant && cur === subdominant.root && next === tonic.root) return true // IV → I
  }
  return false
}

// ─── Main detectKey ───────────────────────────────────────────

export function detectKey(rawChords: string[], capoFret: number): KeyAnalysis {
  // Chords as played (shapes)
  const playedChords = rawChords.filter(c => c.trim())

  // Sounding chords (after capo shifts pitch up)
  const soundingChords = transposeChords(playedChords, capoFret)

  const parsedSounding = soundingChords.map(parseChord)
  const best = findBestKey(parsedSounding)

  // Build chord analysis
  const chordAnalysis: ChordAnalysis[] = playedChords.map((chord, i) => {
    const sounding = soundingChords[i]
    const parsed = parsedSounding[i]
    const isDiatonic = parsed ? best.diatonic[i] ?? false : false
    const borrowedFrom = parsed ? (best.borrowedFrom[i] ?? null) : null
    const isOutside = !isDiatonic && borrowedFrom === null && parsed !== null

    return {
      chord,
      soundingChord: sounding,
      isDiatonic,
      borrowedFrom,
      isOutside,
    }
  })

  // The sounding chords are already transposed by capoFret.
  // best.root IS the sounding root.
  // The played key root (chord shapes on fretboard) is capoFret semitones lower.
  const playedRootIdx = (best.rootIndex - capoFret + 12 * 10) % 12

  const soundingKey = { root: best.root, mode: best.mode }
  const playedKeyRoot = indexToNote(playedRootIdx)

  // Confidence based on weighted score: diatonic=1.0, borrowed=0.5 → thresholds shift up slightly
  const confidence: 'high' | 'medium' | 'low' =
    best.score >= 0.90 ? 'high' : best.score >= 0.72 ? 'medium' : 'low'

  // Detect modulations on sounding chords
  const modulations = detectModulations(soundingChords)

  return {
    bestKey: {
      root: playedKeyRoot,
      mode: best.mode,
      family: best.family,
      score: best.score,
      confidence,
    },
    soundingKey,
    chordAnalysis,
    modulations,
    diatonicChords: best.diatonicChords,
  }
}
