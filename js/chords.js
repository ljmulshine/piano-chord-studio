// ============================================================================
// Piano Chord Theory, 5-Voicing Generator, Fingering & Biomechanics Engine
// ============================================================================

const NOTE_TO_SEMITONE = {
  C: 0, 'B#': 0,
  'C#': 1, Db: 1,
  D: 2,
  'D#': 3, Eb: 3,
  E: 4, Fb: 4,
  F: 5, 'E#': 5,
  'F#': 6, Gb: 6,
  G: 7,
  'G#': 8, Ab: 8,
  A: 9,
  'A#': 10, Bb: 10,
  B: 11, Cb: 11,
};

const SHARP_NAMES = ['C', 'C#', 'D', 'D#', 'E', 'F', 'F#', 'G', 'G#', 'A', 'A#', 'B'];
const FLAT_NAMES  = ['C', 'Db', 'D', 'Eb', 'E', 'F', 'Gb', 'G', 'Ab', 'A', 'Bb', 'B'];
const FLAT_ROOTS  = new Set(['F', 'Bb', 'Eb', 'Ab', 'Db', 'Gb', 'Cb']);

const BLACK_SEMITONES = new Set([1, 3, 6, 8, 10]);

export function isBlackKey(midi) {
  return BLACK_SEMITONES.has(((midi % 12) + 12) % 12);
}

export function midiToNoteName(midi, preferFlats = false) {
  const pc = ((midi % 12) + 12) % 12;
  const octave = Math.floor(midi / 12) - 1;
  const name = preferFlats ? FLAT_NAMES[pc] : SHARP_NAMES[pc];
  return `${name}${octave}`;
}

export function midiToPitchClass(midi, preferFlats = false) {
  const pc = ((midi % 12) + 12) % 12;
  return preferFlats ? FLAT_NAMES[pc] : SHARP_NAMES[pc];
}

export function formatPitchPretty(name) {
  return name.replace(/#/g, '♯').replace(/b/g, '♭');
}

// Interval degree labels by semitone distance from root
const INTERVAL_NAMES = {
  0: 'R',
  1: '♭9',
  2: '9',
  3: '♭3',
  4: '3',
  5: '11',
  6: '♭5',
  7: '5',
  8: '♯5',
  9: '6',
  10: '♭7',
  11: '7',
};

const SPAN_NAMES = {
  0: 'Unison',
  1: 'Minor 2nd',
  2: 'Major 2nd',
  3: 'Minor 3rd',
  4: 'Major 3rd',
  5: 'Perfect 4th',
  6: 'Tritone',
  7: 'Perfect 5th',
  8: 'Minor 6th',
  9: 'Major 6th',
  10: 'Minor 7th',
  11: 'Major 7th',
  12: 'Octave',
  13: 'Minor 9th',
  14: 'Major 9th',
  15: 'Minor 10th',
  16: 'Major 10th',
  17: '11th',
  18: 'Aug 11th',
  19: '12th',
};

export function getSpanName(semitones) {
  return SPAN_NAMES[semitones] || `${semitones} semitones`;
}

// Chord quality catalog
export const CHORD_QUALITIES = [
  { id: 'maj',    symbol: '',       name: 'Major',            category: 'triad',    intervals: [0, 4, 7],             degrees: ['R', '3', '5'] },
  { id: 'min',    symbol: 'm',      name: 'Minor',            category: 'triad',    intervals: [0, 3, 7],             degrees: ['R', '♭3', '5'] },
  { id: '7',      symbol: '7',      name: 'Dominant 7th',     category: 'seventh',  intervals: [0, 4, 7, 10],         degrees: ['R', '3', '5', '♭7'] },
  { id: 'maj7',   symbol: 'maj7',   name: 'Major 7th',        category: 'seventh',  intervals: [0, 4, 7, 11],         degrees: ['R', '3', '5', '7'] },
  { id: 'm7',     symbol: 'm7',     name: 'Minor 7th',        category: 'seventh',  intervals: [0, 3, 7, 10],         degrees: ['R', '♭3', '5', '♭7'] },
  { id: 'dim',    symbol: 'dim',    name: 'Diminished',       category: 'triad',    intervals: [0, 3, 6],             degrees: ['R', '♭3', '♭5'] },
  { id: 'dim7',   symbol: 'dim7',   name: 'Diminished 7th',   category: 'seventh',  intervals: [0, 3, 6, 9],          degrees: ['R', '♭3', '♭5', '𝄫7'] },
  { id: 'm7b5',   symbol: 'm7b5',   name: 'Half-Diminished',  category: 'seventh',  intervals: [0, 3, 6, 10],         degrees: ['R', '♭3', '♭5', '♭7'] },
  { id: 'aug',    symbol: 'aug',    name: 'Augmented',        category: 'triad',    intervals: [0, 4, 8],             degrees: ['R', '3', '♯5'] },
  { id: 'sus2',   symbol: 'sus2',   name: 'Suspended 2nd',    category: 'triad',    intervals: [0, 2, 7],             degrees: ['R', '2', '5'] },
  { id: 'sus4',   symbol: 'sus4',   name: 'Suspended 4th',    category: 'triad',    intervals: [0, 5, 7],             degrees: ['R', '4', '5'] },
  { id: '6',      symbol: '6',      name: 'Major 6th',        category: 'seventh',  intervals: [0, 4, 7, 9],          degrees: ['R', '3', '5', '6'] },
  { id: 'm6',     symbol: 'm6',     name: 'Minor 6th',        category: 'seventh',  intervals: [0, 3, 7, 9],          degrees: ['R', '♭3', '5', '6'] },
  { id: 'mMaj7',  symbol: 'mMaj7',  name: 'Minor Major 7th',  category: 'seventh',  intervals: [0, 3, 7, 11],         degrees: ['R', '♭3', '5', '7'] },
  { id: 'add9',   symbol: 'add9',   name: 'Add 9',            category: 'add9',     intervals: [0, 4, 7, 14],         degrees: ['R', '3', '5', '9'] },
  { id: 'madd9',  symbol: 'madd9',  name: 'Minor Add 9',      category: 'add9',     intervals: [0, 3, 7, 14],         degrees: ['R', '♭3', '5', '9'] },
  { id: '9',      symbol: '9',      name: 'Dominant 9th',     category: 'extended', intervals: [0, 4, 7, 10, 14],     degrees: ['R', '3', '5', '♭7', '9'] },
  { id: 'maj9',   symbol: 'maj9',   name: 'Major 9th',        category: 'extended', intervals: [0, 4, 7, 11, 14],     degrees: ['R', '3', '5', '7', '9'] },
  { id: 'm9',     symbol: 'm9',     name: 'Minor 9th',        category: 'extended', intervals: [0, 3, 7, 10, 14],     degrees: ['R', '♭3', '5', '♭7', '9'] },
  { id: '7sus4',  symbol: '7sus4',  name: 'Dominant 7 sus4',  category: 'seventh',  intervals: [0, 5, 7, 10],         degrees: ['R', '4', '5', '♭7'] },
  { id: '13',     symbol: '13',     name: 'Dominant 13th',    category: 'extended13', intervals: [0, 4, 7, 10, 14, 21], degrees: ['R', '3', '5', '♭7', '9', '13'] },
  { id: '7b9',    symbol: '7b9',    name: 'Dominant 7♭9',     category: 'extended', intervals: [0, 4, 7, 10, 13],     degrees: ['R', '3', '5', '♭7', '♭9'] },
  { id: '7#9',    symbol: '7#9',    name: 'Dominant 7♯9',     category: 'extended', intervals: [0, 4, 7, 10, 15],     degrees: ['R', '3', '5', '♭7', '♯9'] },
];

const QUALITY_MAP = new Map(CHORD_QUALITIES.map(q => [q.id, q]));

const QUALITY_ALIASES = {
  '': 'maj',
  'maj': 'maj',
  'major': 'maj',
  'M': 'maj',
  'm': 'min',
  'min': 'min',
  'minor': 'min',
  '-': 'min',
  '7': '7',
  'dom7': '7',
  'maj7': 'maj7',
  'M7': 'maj7',
  'Δ': 'maj7',
  'Δ7': 'maj7',
  'ma7': 'maj7',
  'm7': 'm7',
  'min7': 'm7',
  '-7': 'm7',
  'dim': 'dim',
  '°': 'dim',
  'o': 'dim',
  'dim7': 'dim7',
  '°7': 'dim7',
  'o7': 'dim7',
  'm7b5': 'm7b5',
  'min7b5': 'm7b5',
  '-7b5': 'm7b5',
  'ø': 'm7b5',
  'ø7': 'm7b5',
  'aug': 'aug',
  '+': 'aug',
  'sus2': 'sus2',
  '2': 'sus2',
  'sus4': 'sus4',
  'sus': 'sus4',
  '4': 'sus4',
  '6': '6',
  'maj6': '6',
  'm6': 'm6',
  'min6': 'm6',
  '-6': 'm6',
  'mMaj7': 'mMaj7',
  'mM7': 'mMaj7',
  'minMaj7': 'mMaj7',
  '-Δ7': 'mMaj7',
  'add9': 'add9',
  'add2': 'add9',
  'madd9': 'madd9',
  'madd2': 'madd9',
  '9': '9',
  'dom9': '9',
  'maj9': 'maj9',
  'M9': 'maj9',
  'Δ9': 'maj9',
  'm9': 'm9',
  'min9': 'm9',
  '-9': 'm9',
  '7sus4': '7sus4',
  '7sus': '7sus4',
  '9sus4': '7sus4',
  '13': '13',
  '7b9': '7b9',
  '7#9': '7#9',
};

export function parseChordInput(raw) {
  if (!raw || typeof raw !== 'string') return null;
  let str = raw.trim()
    .replace(/♯/g, '#')
    .replace(/♭/g, 'b')
    .replace(/\s+/g, '');
  if (!str) return null;

  // Optional slash bass note
  let slashBass = null;
  const slashIdx = str.indexOf('/');
  if (slashIdx > 0) {
    const bassPart = str.slice(slashIdx + 1);
    const bassMatch = bassPart.match(/^([A-Ga-g])([#b]?)$/);
    if (!bassMatch) return null;
    const bassName = bassMatch[1].toUpperCase() + bassMatch[2];
    if (NOTE_TO_SEMITONE[bassName] === undefined) return null;
    slashBass = { name: bassName, pc: NOTE_TO_SEMITONE[bassName] };
    str = str.slice(0, slashIdx);
  }

  const match = str.match(/^([A-Ga-g])([#b]?)(.*)$/);
  if (!match) return null;

  const rootName = match[1].toUpperCase() + match[2];
  const rootPc = NOTE_TO_SEMITONE[rootName];
  if (rootPc === undefined) return null;

  const qualStr = match[3];
  let qualId = QUALITY_ALIASES[qualStr];
  if (!qualId) {
    // Try case-insensitive fallback for words like "Maj7", "Min9", "Dim"
    const lower = qualStr.toLowerCase();
    for (const [k, v] of Object.entries(QUALITY_ALIASES)) {
      if (k.toLowerCase() === lower && k !== 'M' && k !== 'M7' && k !== 'M9') {
        qualId = v;
        break;
      }
    }
  }
  if (!qualId) return null;

  const quality = QUALITY_MAP.get(qualId);
  const preferFlats =
    rootName.includes('b') ||
    FLAT_ROOTS.has(rootName) ||
    (['min', 'm7', 'm9', 'dim', 'dim7', 'm7b5', 'm6', '7b9'].includes(qualId) &&
      ['C', 'D', 'G', 'F'].includes(rootName));

  return {
    rootName,
    rootPc,
    quality,
    slashBass,
    preferFlats,
    displayName: `${formatPitchPretty(rootName)}${quality.symbol}${slashBass ? '/' + formatPitchPretty(slashBass.name) : ''}`,
    fullName: `${formatPitchPretty(rootName)} ${quality.name}${slashBass ? ' over ' + formatPitchPretty(slashBass.name) : ''}`,
  };
}

// Center a pitch array around a target MIDI center while preserving voicing order
function fitRegister(intervals, rootPc, targetCenter, minMidi = 36, maxMidi = 84) {
  let best = null;
  let bestDist = Infinity;

  for (let oct = 1; oct <= 6; oct++) {
    const base = (oct + 1) * 12 + rootPc;
    const notes = intervals.map(iv => base + iv);
    const low = notes[0];
    const high = notes[notes.length - 1];
    if (low < minMidi || high > maxMidi) continue;
    const mid = (low + high) / 2;
    const dist = Math.abs(mid - targetCenter);
    if (dist < bestDist) {
      bestDist = dist;
      best = notes;
    }
  }
  if (!best) {
    const base = 4 * 12 + rootPc;
    best = intervals.map(iv => base + iv);
  }
  return best;
}

// Invert an array of semitone offsets k times
function invertIntervals(intervals, times) {
  const arr = [...intervals];
  for (let i = 0; i < times; i++) {
    const first = arr.shift();
    arr.push(first + 12);
  }
  return arr;
}

// Determine interval degree label for a MIDI note relative to chord root & quality
function getDegreeForMidi(midi, chord) {
  const rel = ((midi - chord.rootPc) % 12 + 12) % 12;
  for (let i = 0; i < chord.quality.intervals.length; i++) {
    if (chord.quality.intervals[i] % 12 === rel) {
      return chord.quality.degrees[i];
    }
  }
  return INTERVAL_NAMES[rel] || '';
}

// ============================================================================
// Pedagogically Accurate Piano Fingering Solver (Right Hand & Left Hand)
// ============================================================================

export function assignFingering(notes, hand, voicingMeta = {}) {
  const sorted = [...notes].sort((a, b) => a - b);
  const n = sorted.length;
  if (n === 0) return [];
  if (n === 1) return [hand === 'right' ? 1 : 5];

  const gaps = [];
  for (let i = 0; i < n - 1; i++) gaps.push(sorted[i + 1] - sorted[i]);
  const span = sorted[n - 1] - sorted[0];

  if (hand === 'right') {
    if (n === 2) {
      if (span <= 2) return [1, 2];
      if (span <= 4) return [1, 3];
      if (span <= 7) return [1, 4];
      return [1, 5];
    }
    if (n === 3) {
      const [g1, g2] = gaps;
      // Wide open 10th or rolled spread
      if (span >= 13) return [1, 2, 5];
      // Sus4 close (e.g. C-F-G: 5, 2)
      if (g1 >= 5 && g2 <= 2) return [1, 4, 5];
      // Sus2 close (e.g. C-D-G: 2, 5)
      if (g1 <= 2 && g2 >= 5) return [1, 2, 5];
      // 1st inversion triad (gap 3-4 then 5-6) or Shell R-3-7 (gap 3-4 then 6-7)
      if (g2 >= 5 && g1 <= 4) return [1, 2, 5];
      // 2nd inversion triad (gap 5 then 3-4)
      if (g1 >= 5 && g2 >= 3) return [1, 3, 5];
      // Root position close triad (3-4, 3-4)
      return [1, 3, 5];
    }
    if (n === 4) {
      const [g1, g2, g3] = gaps;
      // Close top 2nd (e.g., 1st inv maj7 E-G-B-C, or C6 C-E-G-A)
      if (g3 <= 2 && g1 >= 3 && g2 >= 3) return [1, 2, 4, 5];
      // Close bottom 2nd (e.g., 3rd inv maj7 B-C-E-G or add9 C-D-E-G)
      if (g1 <= 2 && g3 >= 3) return [1, 2, 3, 5];
      // Close middle 2nd (e.g., 2nd inv maj7 G-B-C-E)
      if (g2 <= 2) return [1, 2, 3, 5];
      // Wide bottom gap (e.g., R-5-7-9 or 5-R-3-5)
      if (g1 >= 5 && g2 <= 3 && g3 <= 3) return [1, 3, 4, 5];
      // Standard close 7th / octave triad
      return [1, 2, 3, 5];
    }
    if (n >= 5) {
      return [1, 2, 3, 4, 5].slice(0, n);
    }
  } else {
    // LEFT HAND (bottom = 5, top = 1; largest natural web is between 2 and 1 at the top)
    if (n === 2) {
      if (span <= 2) return [2, 1];
      if (span <= 4) return [3, 1];
      if (span <= 6) return [4, 1];
      return [5, 1];
    }
    if (n === 3) {
      const [g1, g2] = gaps;
      // Wide open 10th or octave+5th (C-G-C or C-G-E)
      if (span >= 12) return [5, 2, 1];
      // 2nd inversion triad (G-C-E: 5, 3-4) or sus4 (5, 2): big gap at bottom -> 5-2-1
      if (g1 >= 5 && g2 <= 4) return [5, 2, 1];
      // Sus2 (C-D-G: 2, 5): small gap at bottom, big gap at top -> 5-4-1
      if (g1 <= 2 && g2 >= 5) return [5, 4, 1];
      // Root position (4, 3), 1st inversion (3, 5), Shell R-3-7 (4, 6-7) -> 5-3-1
      return [5, 3, 1];
    }
    if (n === 4) {
      const [g1, g2, g3] = gaps;
      // Close bottom 2nd (e.g., 3rd inv maj7 B-C-E-G: 1, 4, 3) -> 5-4-2-1
      if (g1 <= 2 && g2 >= 3) return [5, 4, 2, 1];
      // Wide top gap (e.g., 1st inv or octave triad C-E-G-C) -> 5-3-2-1
      if (g3 >= 4) return [5, 3, 2, 1];
      // Close bottom cluster (add9 C-D-E-G: 2, 2, 3) -> 5-4-3-1
      if (g1 <= 2 && g2 <= 2) return [5, 4, 3, 1];
      // Standard close 7th -> 5-3-2-1
      return [5, 3, 2, 1];
    }
    if (n >= 5) {
      return [5, 4, 3, 2, 1].slice(0, n);
    }
  }
  return sorted.map((_, i) => i + 1);
}

// ============================================================================
// Biomechanical Wrist, Forearm & Posture Analyzer
// ============================================================================

export function analyzeHandTechnique(notes, fingers, hand, voicingMeta = {}) {
  const sorted = [...notes].sort((a, b) => a - b);
  const n = sorted.length;
  const span = n > 1 ? sorted[n - 1] - sorted[0] : 0;
  const spanLabel = `${getSpanName(span)} (${span} st)`;

  const blackFlags = sorted.map(isBlackKey);
  const blackCount = blackFlags.filter(Boolean).length;
  const whiteCount = n - blackCount;

  // Check if short fingers (1 or 5) are on black keys
  let thumbOnBlack = false;
  let pinkyOnBlack = false;
  let innerOnBlack = false;
  sorted.forEach((midi, idx) => {
    const f = fingers[idx];
    const blk = isBlackKey(midi);
    if (blk && f === 1) thumbOnBlack = true;
    if (blk && f === 5) pinkyOnBlack = true;
    if (blk && (f === 2 || f === 3 || f === 4)) innerOnBlack = true;
  });

  // Reach category
  let reachCategory = 'compact';
  let reachLabel = 'Compact & Relaxed';
  if (span > 12) {
    reachCategory = 'extended';
    reachLabel = 'Wide Spread (Roll / Rotate)';
  } else if (span >= 11) {
    reachCategory = 'wide';
    reachLabel = 'Full Octave Frame';
  } else if (span >= 8) {
    reachCategory = 'standard';
    reachLabel = 'Medium Span';
  }

  // Keybed depth (in-and-out alignment along the keys)
  let depthMode = 'front'; // 'front' | 'balanced' | 'inward'
  let depthLabel = 'Standard Keybed Depth';
  let depthDetail = 'Play on the front two-thirds of the white keys with fingers gently curved into a natural dome.';

  if (thumbOnBlack || pinkyOnBlack || blackCount === n) {
    depthMode = 'inward';
    depthLabel = 'Inward Shift (~2.5 cm)';
    depthDetail = blackCount === n
      ? 'All chord tones are on black keys. Slide the entire forearm forward toward the fallboard so fingers contact the flat crown of the black keys with high stability.'
      : `Because ${thumbOnBlack && pinkyOnBlack ? 'fingers 1 and 5 rest' : thumbOnBlack ? 'the thumb (1) rests' : 'the pinky (5) rests'} on a black key, move the whole forearm forward into the keybed instead of twisting the wrist sideways.`;
  } else if (innerOnBlack && whiteCount > 0) {
    depthMode = 'balanced';
    depthLabel = 'Natural Chopin Topography';
    depthDetail = 'Your longer inner fingers rest naturally on the raised black keys while shorter outer fingers stay on white keys — one of the most ergonomic hand shapes on the piano.';
  }

  // Wrist height & alignment
  let wristHeight = 'neutral'; // 'neutral' | 'buoyant' | 'high-release'
  let wristHeightLabel = 'Level & Supple (Neutral 0°)';
  let wristAngleDeg = 0; // side-profile visual angle

  if (reachCategory === 'extended') {
    wristHeight = 'buoyant';
    wristHeightLabel = 'Buoyant with Lateral Sweep';
    wristAngleDeg = -8;
  } else if (depthMode === 'inward') {
    wristHeight = 'buoyant';
    wristHeightLabel = 'Slightly Elevated (+5°)';
    wristAngleDeg = -6;
  } else if (reachCategory === 'wide') {
    wristHeight = 'neutral';
    wristHeightLabel = 'Level & Open-Palm';
    wristAngleDeg = -3;
  }

  // Forearm rotation & alignment
  let wristAlignment = 'straight';
  let wristAlignmentLabel = 'Straight Forearm Axis';
  let wristAlignmentDetail = 'Keep the forearm, wrist, and 3rd metacarpal aligned in one straight line behind the hand center.';
  let rotationCue = 'Balanced weight centered through the middle of the arch.';

  if (reachCategory === 'extended') {
    wristAlignment = 'sweep';
    wristAlignmentLabel = 'Forearm Roll & Sweep';
    wristAlignmentDetail = hand === 'left'
      ? 'Start with weight over finger 5, then smoothly roll the forearm rightward (pronation) through finger 2 into thumb 1 — never strain to hold all three rigidly.'
      : 'Start with weight on thumb 1, then glide the forearm rightward (supination) through finger 2 to pinky 5 so the wrist stays completely tension-free.';
    rotationCue = hand === 'left' ? 'Smooth clockwise pronation roll (5 → 2 → 1)' : 'Smooth clockwise supination roll (1 → 2 → 5)';
  } else if (thumbOnBlack) {
    wristAlignment = 'inward-aligned';
    wristAlignmentLabel = 'Forward Arm Alignment (No Twist)';
    wristAlignmentDetail = 'Avoid radial deviation (bending the wrist toward the thumb). Let the elbow drift slightly forward so the thumb stays straight and relaxed.';
    rotationCue = 'Keep the thumb joint open — avoid tucking it underneath the palm.';
  } else if (pinkyOnBlack) {
    wristAlignment = 'support-5';
    wristAlignmentLabel = 'Aligned Behind Finger 5';
    wristAlignmentDetail = 'Bring the forearm slightly behind the outer edge of the hand so finger 5 stands tall on its firm outer pad rather than collapsing sideways.';
    rotationCue = 'Gentle outer-hand support via subtle forearm balance.';
  }

  // Knuckle bridge & finger curvature
  const knuckleMode = reachCategory === 'extended' || reachCategory === 'wide' ? 'open-arch' : 'rounded-bridge';
  const knuckleLabel = knuckleMode === 'open-arch'
    ? 'Wide Supported Arch (Open Palm)'
    : 'Firm Knuckle Bridge (C-Curve)';
  const knuckleDetail = knuckleMode === 'open-arch'
    ? 'Allow fingers to uncurl slightly to span the interval while keeping the main knuckle bridge (MCP joints) elevated and springy.'
    : 'Maintain a rounded, dome-like hand bridge as if holding a small orange; play on the fleshy pads near the fingertips and the outer side-tip of the thumb.';

  // Dynamic technique checklist & common mistakes to avoid
  const cues = [
    {
      title: 'Arm Weight & Release',
      text: 'Drop the chord smoothly into the bottom of the keybed using relaxed forearm gravity, then release gripping tension immediately while holding the keys down.',
    },
    {
      title: 'Wrist Alignment',
      text: wristAlignmentDetail,
    },
    {
      title: 'Keybed Positioning',
      text: depthDetail,
    },
  ];

  const mistakes = [];
  if (thumbOnBlack) {
    mistakes.push('Twisting the wrist sideways to reach the black key with finger 1 (causes tendon strain — slide forward instead).');
  }
  if (pinkyOnBlack) {
    mistakes.push('Letting finger 5 collapse flat or buckle outward on the black key — keep the pinky gently curved and backed by arm weight.');
  }
  if (reachCategory === 'extended') {
    mistakes.push('Locking the hand in a stiff stretch to strike all notes simultaneously — roll fluidly with a supple wrist instead.');
  } else if (reachCategory === 'wide') {
    mistakes.push('Dropping the wrist below the keybed during an octave reach, which compresses the carpal tunnel and weakens finger 5.');
  }
  if (mistakes.length < 2) {
    mistakes.push('Dropping the wrist below the keyboard level or hiking the shoulders up while pressing the chord.');
  }
  if (mistakes.length < 3) {
    mistakes.push('Collapsing the last finger joint (nail joint) inward — keep the fingertip firm and arch supported.');
  }

  // Ergonomic difficulty score (1 = effortless, 2 = moderate, 3 = stretch/attentive)
  let comfortLevel = 'Effortless';
  let comfortScore = 1;
  if (reachCategory === 'extended' || (reachCategory === 'wide' && (thumbOnBlack || pinkyOnBlack))) {
    comfortLevel = 'Stretch / Roll';
    comfortScore = 3;
  } else if (reachCategory === 'wide' || thumbOnBlack || pinkyOnBlack) {
    comfortLevel = 'Attentive Alignment';
    comfortScore = 2;
  }

  return {
    hand,
    span,
    spanLabel,
    reachCategory,
    reachLabel,
    depthMode,
    depthLabel,
    depthDetail,
    wristHeight,
    wristHeightLabel,
    wristAngleDeg,
    wristAlignment,
    wristAlignmentLabel,
    wristAlignmentDetail,
    rotationCue,
    knuckleMode,
    knuckleLabel,
    knuckleDetail,
    thumbOnBlack,
    pinkyOnBlack,
    blackCount,
    whiteCount,
    comfortLevel,
    comfortScore,
    cues,
    mistakes: mistakes.slice(0, 3),
  };
}

// ============================================================================
// 5 Most Common Voicings Generator (Single Hand & Both Hands)
// ============================================================================

function buildHandVoicing(intervals, chord, hand, targetCenter, minMidi, maxMidi) {
  const notes = fitRegister(intervals, chord.rootPc, targetCenter, minMidi, maxMidi);
  const fingers = assignFingering(notes, hand);
  const technique = analyzeHandTechnique(notes, fingers, hand);
  return {
    notes: notes.map((midi, idx) => ({
      midi,
      name: formatPitchPretty(midiToNoteName(midi, chord.preferFlats)),
      pitchClass: formatPitchPretty(midiToPitchClass(midi, chord.preferFlats)),
      degree: getDegreeForMidi(midi, chord),
      finger: fingers[idx],
      isBlack: isBlackKey(midi),
      hand,
    })),
    technique,
  };
}

export function generateFiveVoicings(chord, handMode = 'right') {
  const { category, intervals } = chord.quality;
  const isRH = handMode === 'right';
  const isLH = handMode === 'left';
  const isBoth = handMode === 'both';

  // Target MIDI centers: RH around F4 (65), LH around F3 (53)
  const rhCenter = 66;
  const lhCenter = 53;
  const rhMin = 55, rhMax = 84;
  const lhMin = 36, lhMax = 65;

  // Helper for slash chord bass override in Both Hands mode
  const bassPcOffset = chord.slashBass
    ? ((chord.slashBass.pc - chord.rootPc) % 12 + 12) % 12
    : 0;

  let specs = [];

  if (category === 'triad') {
    const [r, t, f] = intervals; // e.g., [0, 4, 7]
    const inv1 = invertIntervals(intervals, 1); // [t, f, r+12]
    const inv2 = invertIntervals(intervals, 2); // [f, r+12, t+12]
    const octaveFull = [r, t, f, r + 12];
    const openSpread = [r, f, t + 12]; // Root - 5th - 10th

    if (!isBoth) {
      specs = [
        {
          id: 1,
          name: 'Root Position',
          tag: 'Close Triad',
          style: 'Classical / Pop Foundation',
          description: 'The most grounded and recognizable form of the chord, stacked in consecutive thirds from the root upward.',
          intervals: intervals,
          centerShift: 0,
        },
        {
          id: 2,
          name: '1st Inversion',
          tag: '3rd on Bottom',
          style: 'Smooth Voice Leading',
          description: 'Places the 3rd at the bottom and the root on top, creating a brighter, more lyrical sound with minimal hand movement between chords.',
          intervals: inv1,
          centerShift: 0,
        },
        {
          id: 3,
          name: '2nd Inversion',
          tag: '5th on Bottom',
          style: 'Pop & Cadential',
          description: 'Centers the root in the middle of the hand. Extremely common in pop accompaniment and classical cadences for its resonant, open ring.',
          intervals: inv2,
          centerShift: -2,
        },
        {
          id: 4,
          name: 'Full Octave Triad',
          tag: '4-Note Rich',
          style: 'Ballad & Orchestral',
          description: 'Doubles the root an octave above for a bold, full-bodied texture. Builds a strong octave hand frame while keeping inner fingers relaxed.',
          intervals: octaveFull,
          centerShift: 1,
        },
        {
          id: 5,
          name: 'Open Spread (10th)',
          tag: 'Wide Ballad',
          style: 'Modern / Cinematic',
          description: 'Moves the 3rd up an octave (a 10th above the root) for lush, cinematic warmth. Roll smoothly with a gentle forearm sweep if a 10th exceeds your reach.',
          intervals: openSpread,
          centerShift: isLH ? -3 : 0,
        },
      ];
    } else {
      specs = [
        {
          id: 1,
          name: 'Classic Pop Block',
          tag: 'Root Bass + Close RH',
          style: 'Pop / Rock / Singer-Songwriter',
          description: 'Left hand anchors a sturdy root-octave shell while the right hand plays a crisp root-position triad above Middle C.',
          lh: [bassPcOffset, bassPcOffset + 12],
          rh: intervals,
          lhCenter: 46, rhCenter: 65,
        },
        {
          id: 2,
          name: 'Smooth 1st Inversion',
          tag: 'Open 5th LH + 1st Inv RH',
          style: 'Voice-Led Accompaniment',
          description: 'Left hand plays a warm open fifth (no muddy low thirds) while the right hand takes 1st inversion for effortless chord transitions.',
          lh: [bassPcOffset, bassPcOffset + 7],
          rh: inv1,
          lhCenter: 48, rhCenter: 66,
        },
        {
          id: 3,
          name: 'Resonant 2nd Inversion',
          tag: '1-5-8 LH + 2nd Inv RH',
          style: 'Worship / Pop Ballad',
          description: 'A wide, shimmering ballad texture: left hand holds a 1-5-8 octave frame while the right hand sits comfortably in 2nd inversion.',
          lh: [bassPcOffset, bassPcOffset + 7, bassPcOffset + 12],
          rh: inv2,
          lhCenter: 48, rhCenter: 64,
        },
        {
          id: 4,
          name: 'Full Four-Note Right Hand',
          tag: 'Octave Bass + Doubled RH',
          style: 'Rich Piano Solo',
          description: 'Concert-style fullness with doubled root octaves in both hands. Keep both wrists buoyant to absorb the combined arm weight.',
          lh: [bassPcOffset, bassPcOffset + 12],
          rh: octaveFull,
          lhCenter: 45, rhCenter: 67,
        },
        {
          id: 5,
          name: 'Open Modern Spread',
          tag: 'Wide Shell + Open Upper',
          style: 'Cinematic / Film Score',
          description: 'Distributes the chord across two octaves with generous air between notes so every overtone rings clearly without muddiness.',
          lh: [bassPcOffset, bassPcOffset + 7],
          rh: [t, r + 12, f + 12],
          lhCenter: 46, rhCenter: 69,
        },
      ];
    }
  } else if (category === 'seventh') {
    const [r, t, f, s] = intervals; // e.g., [0, 4, 7, 11]
    const inv1 = invertIntervals(intervals, 1);
    const inv2 = invertIntervals(intervals, 2);
    const inv3 = invertIntervals(intervals, 3);
    const shell = [r, t, s]; // Classic R-3-7 shell

    if (!isBoth) {
      specs = [
        {
          id: 1,
          name: 'Root Position',
          tag: 'Close 7th',
          style: 'Fundamental Harmony',
          description: 'All four chord tones stacked closely from the root. Essential for learning the chord’s complete harmonic color.',
          intervals: intervals,
          centerShift: 0,
        },
        {
          id: 2,
          name: '1st Inversion',
          tag: '3rd on Bottom',
          style: 'Jazz & Pop Comping',
          description: 'Places the 3rd on the bottom and creates a tight expressive rub between the 7th and root near the top of the hand.',
          intervals: inv1,
          centerShift: 0,
        },
        {
          id: 3,
          name: '2nd Inversion',
          tag: '5th on Bottom',
          style: 'Smooth Comping',
          description: 'Tucks the rich 7th-to-root tension right inside the center of the voicing — one of the sweetest, most balanced close 7th shapes.',
          intervals: inv2,
          centerShift: -2,
        },
        {
          id: 4,
          name: '3rd Inversion',
          tag: '7th on Bottom',
          style: 'Passing & Contemporary',
          description: 'Leads with the 7th on the bottom, giving the chord instant forward momentum and a sparkling, modern top register.',
          intervals: inv3,
          centerShift: -3,
        },
        {
          id: 5,
          name: 'Jazz Shell (R–3–7)',
          tag: '3-Note Essential',
          style: 'Jazz / Neo-Soul / R&B',
          description: 'Omits the 5th to spotlight the root and the two guide tones (3rd & 7th). Effortless to play cleanly and leaves wide room for melody.',
          intervals: shell,
          centerShift: isLH ? -1 : 0,
        },
      ];
    } else {
      specs = [
        {
          id: 1,
          name: 'Root & 5th + Close 7th',
          tag: 'Standard Two-Hand',
          style: 'Pop / Soul / Standards',
          description: 'Left hand lays down a clean Root-5th foundation while the right hand articulates the complete 4-note 7th chord clearly.',
          lh: [bassPcOffset, bassPcOffset + 7],
          rh: intervals,
          lhCenter: 47, rhCenter: 66,
        },
        {
          id: 2,
          name: 'Shell Bass + Upper Triad',
          tag: 'R–7 LH + 3–5–R RH',
          style: 'Jazz & Neo-Soul Standard',
          description: 'Classic pianist’s split: left hand holds the warm Root + 7th shell while the right hand floats the upper chord tones cleanly above.',
          lh: [bassPcOffset, s],
          rh: [t, f, r + 12],
          lhCenter: 49, rhCenter: 67,
        },
        {
          id: 3,
          name: 'Drop-2 Spread',
          tag: 'Split 2 + 2',
          style: 'Cocktail / Jazz Ballad',
          description: 'Splits the four tones evenly (Root + 5th in LH, 7th + 3rd in RH) for an ultra-transparent, harp-like concert grand resonance.',
          lh: [bassPcOffset, f],
          rh: [s, t + 12, f + 12],
          lhCenter: 47, rhCenter: 68,
        },
        {
          id: 4,
          name: 'Guide-Tone Comping',
          tag: 'Root Bass + 2nd Inv RH',
          style: 'Smooth Voice Leading',
          description: 'Anchors the octave bass while the right hand settles into 2nd inversion right around Middle C–G4 for lush, velvety warmth.',
          lh: [bassPcOffset, bassPcOffset + 12],
          rh: inv2,
          lhCenter: 44, rhCenter: 65,
        },
        {
          id: 5,
          name: 'Open 3-7 Shell Spread',
          tag: 'R–5–7 LH + 3–5–7 RH',
          style: 'Gospel / Modern R&B',
          description: 'A lush contemporary spread voicing with rich midrange warmth and zero hand collision.',
          lh: [bassPcOffset, f, s],
          rh: [t, f, r + 12],
          lhCenter: 49, rhCenter: 69,
        },
      ];
    }
  } else if (category === 'add9') {
    const [r, t, f, n9] = intervals; // [0, 4, 7, 14]
    const closeCluster = [r, n9 - 12, t, f]; // C-D-E-G (iconic pop cluster!)
    const spreadAdd9 = [r, f, n9, t + 12]; // rolled open or [r, f, n9]
    const inv1Add9 = [t, f, r + 12, n9]; // E-G-C-D
    const inv2Add9 = [f, r + 12, n9, t + 12]; // G-C-D-E
    const open3Note = [r, f, n9]; // C-G-D (open pop 9th)

    if (!isBoth) {
      specs = [
        {
          id: 1,
          name: 'Close Cluster (R–2–3–5)',
          tag: 'Signature Pop',
          style: 'Pop / Acoustic Ballad',
          description: 'Tucks the 9th down as a 2nd right between the root and 3rd. Produces that shimmering, intimate piano ballad sparkle in a compact 5th span.',
          intervals: closeCluster,
          centerShift: 0,
        },
        {
          id: 2,
          name: '1st Inversion (3–5–R–9)',
          tag: '3rd on Bottom',
          style: 'Contemporary / Film',
          description: 'Places the shimmery root–9th rub at the very top of the voicing for bell-like clarity.',
          intervals: inv1Add9,
          centerShift: 0,
        },
        {
          id: 3,
          name: '2nd Inversion (5–R–2–3)',
          tag: '5th on Bottom',
          style: 'Smooth Pop Comping',
          description: 'Wraps the warm 2nd–3rd cluster at the top of a resonant 5th foundation. Effortless for rapid chord changes.',
          intervals: inv2Add9,
          centerShift: -2,
        },
        {
          id: 4,
          name: 'Open Fifth + 9th (R–5–9)',
          tag: 'Airy 3-Note',
          style: 'Ambient / Left-Hand Pattern',
          description: 'A wide, floating 3-note spread (Root–5th–9th). Roll smoothly with a gentle wrist sweep for expansive arpeggiated accompaniment.',
          intervals: open3Note,
          centerShift: isLH ? -2 : -1,
        },
        {
          id: 5,
          name: 'Root + 3rd + 5th + High 9th',
          tag: 'Wide Extended',
          style: 'Solo Piano / Jazz Pop',
          description: 'Puts the 9th on top in its true upper-extension register. Keep the palm open and wrist buoyant across the wide 9th span.',
          intervals: [r, t, f, n9],
          centerShift: -1,
        },
      ];
    } else {
      specs = [
        {
          id: 1,
          name: 'Pop Ballad Classic',
          tag: '1–5–8 LH + Cluster RH',
          style: 'Pop / Adele / Coldplay',
          description: 'The quintessential modern ballad voicing: open left-hand octave/5th supporting the glistening R–2–3–5 cluster in the right hand.',
          lh: [bassPcOffset, bassPcOffset + 7, bassPcOffset + 12],
          rh: closeCluster,
          lhCenter: 47, rhCenter: 66,
        },
        {
          id: 2,
          name: 'Open 1–5–9 + Upper Triad',
          tag: 'Airy Spread',
          style: 'Cinematic / Neo-Classical',
          description: 'Left hand sweeps Root–5th–9th while the right hand rings out a clean triad above for expansive concert hall depth.',
          lh: [bassPcOffset, f, n9],
          rh: [t, f, r + 12],
          lhCenter: 49, rhCenter: 70,
        },
        {
          id: 3,
          name: '1st Inversion Shimmer',
          tag: 'Root–5th LH + 3–5–R–9 RH',
          style: 'Acoustic / Folk Piano',
          description: 'Places the 9th right on top of the right hand like a crystalline melody note.',
          lh: [bassPcOffset, bassPcOffset + 7],
          rh: inv1Add9,
          lhCenter: 47, rhCenter: 67,
        },
        {
          id: 4,
          name: '2nd Inversion Cushion',
          tag: 'Octave Bass + 5–R–2–3 RH',
          style: 'Worship / Pop',
          description: 'Warm mid-register chord cushion that stays out of the vocalist’s way while sounding rich and full.',
          lh: [bassPcOffset, bassPcOffset + 12],
          rh: inv2Add9,
          lhCenter: 44, rhCenter: 65,
        },
        {
          id: 5,
          name: 'Wide Two-Hand Spread',
          tag: 'R–5 LH + 9–3–5–R RH',
          style: 'Modern Solo Piano',
          description: 'Spreads every chord tone evenly across two and a half octaves for maximum clarity and warmth.',
          lh: [bassPcOffset, f],
          rh: [n9 - 12, t, f, r + 12],
          lhCenter: 46, rhCenter: 68,
        },
      ];
    }
  } else {
    // Extended chords (9, maj9, m9, 13, 7b9, 7#9)
    const r = intervals[0];
    const t = intervals[1];
    const f = intervals[2];
    const s = intervals[3];
    const n9 = intervals[4];
    const has13 = intervals.length > 5;
    const n13 = has13 ? intervals[5] : null;

    // Normalize 9th into close register above 7th or 3rd
    const rootlessA = has13
      ? [t, n13 - 12, s, n9] // 3 - 6(13) - 7 - 9? Actually standard Bill Evans 13th A: 3 - 13 - b7 - 9? Better: [t, f, s, n9] or [t, n13-12, s, n9] -> let's sort cleanly!
      : [t, f, s, n9]; // 3 - 5 - 7 - 9 (span 10-11 st!)
    const rootlessA13 = has13 ? [t, n13 - 12, s, n9].sort((a, b) => a - b) : rootlessA;
    // Wait: for C13: t=4(E), s=10(Bb), n9=14(D), n13=21(A). Standard Rootless A for C13 is E-A-Bb-D? No, E-G-A-Bb-D or E-A-D (quartal) or [4, 9, 10, 14] = E-A-Bb-D? Wait: A is 13, Bb is b7 -> A below Bb is a minor 2nd clash! Standard jazz Bill Evans 13th Type A is [3, 13? No: 3 - 5? No: 3 - b7 - 9 - 13 = E - Bb - D - A -> E4(4), A4(9) is below Bb4(10)! Actually Type A for C13 is [t, s, n9, n13]? That's E-Bb-D-A (17 semitones, too wide for 1 hand). Playable 1-hand Type A for C13 is [t, n9-12? No: b7 - 9 - 3 - 13 = Bb - D - E - A (11 semitones!)] YES!!
    // Let's verify:
    // C13 Type B (7-9-3-13): Bb3(10) - D4(14) - E4(16) - A4(21) -> span = 11 semitones! Pure jazz gold!
    // C13 Type A (3-13-b7-9? No, 3-5-b7-9 -> or 3-b7-9-13 is split, or 3-6-b7-9? Better: Type A = [3, 13-12? no, 3(4) - 5(7) - b7(10) - 9(14) is C9; for C13: Type A = E-G-A-D (3-5-13-9)? Or [4, 10, 14, 21] split across hands! For 1-hand C13: [10, 14, 16, 21] (Bb-D-E-A, span 11!), [4, 9, 10, 14]? No, avoid 13 below b7; [4, 7, 10, 14] (E-G-Bb-D), [10, 12, 16, 21] (Bb-C-E-A = 11 st!), [0, 4, 10, 14] (C-E-Bb-D rolled), [4, 10, 14] (3-b7-9 shell!).
    const typeA = has13 ? [s, n9, t + 12, n13] : [t, f, s, n9]; // for 13: b7-9-3-13 (span 11!); for 9: 3-5-7-9 (span 10-11!)
    const typeB = has13 ? [t, f, s, n9] : [s, n9, t + 12, f + 12]; // for 9: 7-9-3-5 (span 8-9 st!)
    const compactColor = [r, n9 - 12, t, s]; // R - 2 - 3 - 7 (for Cmaj9: C-D-E-B, 11 st; Cm9: C-D-Eb-Bb, 10 st!)
    const shellColor = has13 ? [t, s, n13 - 12 + 12] : [r, t, s, n9]; // Wait: for 13: [r, t, s] or [s, t+12, n13] -> [s, t+12, n13] = Bb-E-A (11 st, iconic Kenny Barron/Bill Evans 3-note 13th!)
    const invTop9 = has13 ? [r, s, n9, t + 12] : [f, s, n9, t + 12]; // 5-7-9-3 (span 9 st!)

    if (!isBoth) {
      specs = [
        {
          id: 1,
          name: has13 ? 'Rootless Type B (♭7–9–3–13)' : 'Rootless Type A (3–5–7–9)',
          tag: 'Jazz Standard #1',
          style: 'Bill Evans / Modern Jazz',
          description: has13
            ? 'The quintessential 1-hand jazz 13th voicing: guide tones (♭7 & 3) frame the lush 9th and 13th within a single compact major 7th span.'
            : 'The #1 piano voicing for 9th chords. Drops the root (often played by bass or LH) so all four color tones sit comfortably under one hand.',
          intervals: typeA,
          centerShift: has13 ? -4 : -1,
        },
        {
          id: 2,
          name: has13 ? 'Rootless 9th (3–5–♭7–9)' : 'Rootless Type B (7–9–3–5)',
          tag: 'Jazz Standard #2',
          style: 'Smooth Comping',
          description: has13
            ? 'Focuses on the warm 3–5–♭7–9 upper structure with effortless fingering and clean voice leading.'
            : 'Inverts Type A so the 7th sits on the bottom and the 9th creates a crisp, soulful rub against the 3rd in the center of the hand.',
          intervals: typeB,
          centerShift: -3,
        },
        {
          id: 3,
          name: 'Rooted Compact (R–2–3–7)',
          tag: 'Self-Contained',
          style: 'Solo Piano / Neo-Soul',
          description: 'Includes the root right inside a single hand by tucking the 9th next to the 3rd, creating warm, velvety solo harmony.',
          intervals: compactColor,
          centerShift: 0,
        },
        {
          id: 4,
          name: has13 ? 'Quartal 13th Shell (♭7–3–13)' : 'Upper Color (5–7–9–3)',
          tag: has13 ? 'Modern Quartal' : 'Inverted Color',
          style: 'Neo-Soul / Fusion',
          description: has13
            ? 'A sleek, open 3-note quartal shell (tritone + 4th) beloved by modern jazz and gospel pianists for its effortless clarity.'
            : 'Places the 3rd on top for a singing melody tone while keeping the warm 7–9 cluster tucked cleanly underneath.',
          intervals: has13 ? [s, t + 12, n13] : invTop9,
          centerShift: -4,
        },
        {
          id: 5,
          name: 'Rooted Open Spread',
          tag: 'Wide Ballad Roll',
          style: 'Ballad / R&B Solo',
          description: 'Spans from the root up to the 9th/3rd for a full, self-accompanied ballad sound. Roll smoothly with a relaxed wrist sweep.',
          intervals: has13 ? [r, s, n9, t + 12] : [r, t, s, n9],
          centerShift: isLH ? -4 : -2,
        },
      ];
    } else {
      specs = [
        {
          id: 1,
          name: 'Bass + Rootless Type A',
          tag: 'Jazz Trio Standard',
          style: 'Jazz / R&B / Neo-Soul',
          description: 'Left hand grounds the root & 5th while the right hand floats the iconic Type A color voicing cleanly in the middle register.',
          lh: [bassPcOffset, bassPcOffset + 7],
          rh: typeA,
          lhCenter: 45, rhCenter: 67,
        },
        {
          id: 2,
          name: 'Shell LH + Upper Color RH',
          tag: 'R–7 LH + 3–5–9 RH',
          style: 'Modern Ballad / Gospel',
          description: 'Left hand holds the defining Root + 7th shell while the right hand delivers a crystal-clear upper triad with the 9th on top.',
          lh: [bassPcOffset, s],
          rh: has13 ? [t, n13 - 12, n9] : [t, f, n9],
          lhCenter: 47, rhCenter: 68,
        },
        {
          id: 3,
          name: 'Bass + Rootless Type B',
          tag: 'Warm Midrange',
          style: 'Bill Evans / Smooth Jazz',
          description: 'A slightly darker, velvety distribution with the 7th–9th warmth right above the left-hand root.',
          lh: [bassPcOffset, bassPcOffset + 12],
          rh: typeB,
          lhCenter: 43, rhCenter: 65,
        },
        {
          id: 4,
          name: 'Two-Hand Open Spread',
          tag: 'R–5–9 LH + 3–7–R RH',
          style: 'Contemporary Solo Piano',
          description: 'Spreads the lush 9th into the left hand’s top voice while the right hand crowns the harmony with guide tones and chord color.',
          lh: [bassPcOffset, f, n9],
          rh: has13 ? [s, t + 12, n13] : [t, f, s, n9],
          lhCenter: 48, rhCenter: 69,
        },
        {
          id: 5,
          name: 'Quartal Neo-Soul Voicing',
          tag: 'Modern Open',
          style: 'Robert Glasper / Neo-Soul',
          description: 'Stacks fourth-rich intervals across both hands for a spacious, shimmering contemporary studio sound.',
          lh: [bassPcOffset, s],
          rh: has13 ? [n9 - 12, t, n13 - 12, r + 12] : [n9 - 12, f, s, t + 12],
          lhCenter: 47, rhCenter: 67,
        },
      ];
    }
  }

  return specs.map(spec => {
    if (isBoth) {
      const lhData = buildHandVoicing(spec.lh, chord, 'left', spec.lhCenter || 47, 36, 62);
      // Ensure RH lowest note is strictly above LH highest note (no hand collision!)
      const lhTop = lhData.notes[lhData.notes.length - 1].midi;
      let rhData = buildHandVoicing(spec.rh, chord, 'right', Math.max(spec.rhCenter || 66, lhTop + 6), Math.max(54, lhTop + 2), 84);
      // If still overlapping, bump RH up an octave
      if (rhData.notes[0].midi <= lhTop) {
        rhData = buildHandVoicing(spec.rh.map(x => x + 12), chord, 'right', lhTop + 10, lhTop + 2, 84);
      }
      return {
        id: spec.id,
        name: spec.name,
        tag: spec.tag,
        style: spec.style,
        description: spec.description,
        handMode: 'both',
        left: lhData,
        right: rhData,
        allNotes: [...lhData.notes, ...rhData.notes].sort((a, b) => a.midi - b.midi),
      };
    } else {
      const hand = isRH ? 'right' : 'left';
      const baseCenter = isRH ? rhCenter : lhCenter;
      const minM = isRH ? rhMin : lhMin;
      const maxM = isRH ? rhMax : lhMax;
      const handData = buildHandVoicing(spec.intervals, chord, hand, baseCenter + (spec.centerShift || 0), minM, maxM);
      return {
        id: spec.id,
        name: spec.name,
        tag: spec.tag,
        style: spec.style,
        description: spec.description,
        handMode: hand,
        left: isLH ? handData : null,
        right: isRH ? handData : null,
        allNotes: handData.notes,
      };
    }
  });
}

export const POPULAR_CHORDS = [
  'Cmaj7', 'Dm7', 'G7', 'Am9', 'Fmaj7',
  'Bb', 'Ebadd9', 'F#m7', 'C13', 'Bm7b5',
  'D', 'Abmaj7', 'E7#9', 'Gsus4', 'C',
];

export const ROOTS_LIST = ['C', 'Db', 'D', 'Eb', 'E', 'F', 'F#', 'G', 'Ab', 'A', 'Bb', 'B'];
