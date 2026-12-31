// ============================================================================
// Interactive SVG Piano Keyboard + Anatomical Top-Down Hand Overlay
// ============================================================================

import { isBlackKey, midiToNoteName, formatPitchPretty } from './chords.js';

const START_MIDI = 36; // C2
const END_MIDI = 84;   // C6 (49 keys: 29 white, 20 black)

const WHITE_W = 40;
const WHITE_H = 204;
const BLACK_W = 24;
const BLACK_H = 124;
const KEY_TOP = 44;
const SVG_H = 394;

// Precompute layout for C2..C6
function buildKeyLayout() {
  const whites = [];
  const blacks = [];
  const byMidi = new Map();

  let whiteIdx = 0;
  for (let midi = START_MIDI; midi <= END_MIDI; midi++) {
    const black = isBlackKey(midi);
    if (!black) {
      const x = whiteIdx * WHITE_W;
      const key = {
        midi,
        isBlack: false,
        x,
        y: KEY_TOP,
        w: WHITE_W,
        h: WHITE_H,
        cx: x + WHITE_W / 2,
        whiteIdx,
      };
      whites.push(key);
      byMidi.set(midi, key);
      whiteIdx++;
    } else {
      // Position black key realistically relative to the preceding white key
      const pc = midi % 12;
      // Subtle acoustic piano offset (C#/F# shifted slightly left, D#/A# slightly right)
      let bias = 0;
      if (pc === 1 || pc === 6) bias = -2.2;
      if (pc === 3 || pc === 10) bias = 2.2;
      const prevWhiteRight = whiteIdx * WHITE_W;
      const x = prevWhiteRight - BLACK_W / 2 + bias;
      const key = {
        midi,
        isBlack: true,
        x,
        y: KEY_TOP,
        w: BLACK_W,
        h: BLACK_H,
        cx: x + BLACK_W / 2,
      };
      blacks.push(key);
      byMidi.set(midi, key);
    }
  }

  return {
    whites,
    blacks,
    byMidi,
    totalWidth: whiteIdx * WHITE_W,
  };
}

const LAYOUT = buildKeyLayout();

const HAND_THEME = {
  left: {
    fill: 'rgba(245, 158, 11, 0.24)',
    fillSoft: 'rgba(245, 158, 11, 0.10)',
    stroke: '#f59e0b',
    strokeBright: '#fbbf24',
    keyWhite: '#f59e0b',
    keyWhiteDark: '#d97706',
    keyBlack: '#f59e0b',
    badgeBg: '#b45309',
    badgeBorder: '#fde68a',
    glow: 'rgba(245, 158, 11, 0.45)',
    label: 'LH',
  },
  right: {
    fill: 'rgba(56, 189, 248, 0.24)',
    fillSoft: 'rgba(56, 189, 248, 0.10)',
    stroke: '#38bdf8',
    strokeBright: '#7dd3fc',
    keyWhite: '#0ea5e9',
    keyWhiteDark: '#0284c7',
    keyBlack: '#38bdf8',
    badgeBg: '#0369a1',
    badgeBorder: '#bae6fd',
    glow: 'rgba(56, 189, 248, 0.45)',
    label: 'RH',
  },
};

function createSvgEl(tag, attrs = {}) {
  const el = document.createElementNS('http://www.w3.org/2000/svg', tag);
  for (const [k, v] of Object.entries(attrs)) {
    el.setAttribute(k, String(v));
  }
  return el;
}

// Compute anatomical finger contact point on a key (kept cleanly clear of note & degree labels)
function getKeyContactPoint(key, finger, depthMode) {
  if (key.isBlack) {
    // Contact near the lower flat crown of the black key (well below note & degree at top)
    const yOff = finger === 1 ? 104 : finger === 5 ? 100 : 94;
    return { x: key.cx, y: KEY_TOP + yOff };
  }
  // White key contact: strictly between degree row (KEY_TOP+135) and note row (KEY_TOP+197)
  const shift = depthMode === 'inward' ? -6 : depthMode === 'balanced' ? -2 : 0;
  let baseOff = 161;
  if (finger === 1) baseOff = 165;
  else if (finger === 5) baseOff = 163;
  else if (finger === 3) baseOff = 156;
  else if (finger === 2 || finger === 4) baseOff = 159;
  return { x: key.cx, y: KEY_TOP + baseOff + shift };
}

// Render an anatomical top-down hand silhouette anchored to active notes
function buildHandOverlay(handData) {
  const { notes, technique } = handData;
  const hand = technique.hand; // 'left' | 'right'
  const theme = HAND_THEME[hand];
  const g = createSvgEl('g', { class: `hand-overlay hand-${hand}` });

  // Map finger number -> target key contact point
  const activeFingers = new Map();
  let sumX = 0;
  let minX = Infinity;
  let maxX = -Infinity;

  notes.forEach(n => {
    const key = LAYOUT.byMidi.get(n.midi);
    if (!key) return;
    const pt = getKeyContactPoint(key, n.finger, technique.depthMode);
    activeFingers.set(n.finger, { ...pt, note: n, key });
    sumX += pt.x;
    if (pt.x < minX) minX = pt.x;
    if (pt.x > maxX) maxX = pt.x;
  });

  if (activeFingers.size === 0) return g;

  const spanPx = Math.max(40, maxX - minX);
  const centerX = (minX + maxX) / 2;

  // Determine vertical placement of palm/knuckle bridge & wrist based on keybed depth
  const depthShiftY = technique.depthMode === 'inward' ? -26 : technique.depthMode === 'balanced' ? -8 : 0;
  const knuckleY = KEY_TOP + WHITE_H + 22 + depthShiftY;
  const wristY = KEY_TOP + WHITE_H + 86 + depthShiftY;
  const forearmBottomY = SVG_H + 8;

  // Direction sign: for right hand, thumb (1) is on the LEFT (-x) and pinky (5) on the RIGHT (+x)
  // For left hand, pinky (5) is on the LEFT (-x) and thumb (1) on the RIGHT (+x)
  const dir = hand === 'right' ? 1 : -1;

  // Compute MCP knuckle positions for fingers 1..5
  const palmHalfW = Math.min(Math.max(spanPx * 0.42, 40), 76);
  const knuckles = {
    1: { x: centerX - dir * (palmHalfW * 0.96), y: knuckleY + 26 },
    2: { x: centerX - dir * (palmHalfW * 0.62), y: knuckleY - 4 },
    3: { x: centerX - dir * (palmHalfW * 0.14), y: knuckleY - 10 },
    4: { x: centerX + dir * (palmHalfW * 0.34), y: knuckleY - 5 },
    5: { x: centerX + dir * (palmHalfW * 0.78), y: knuckleY + 5 },
  };

  // Wrist edges
  const wristHalfW = 30;
  const wristX = centerX + dir * (technique.wristAlignment === 'support-5' ? 10 : 0);

  // 1. Forearm + Wrist silhouette
  const forearmPath = [
    `M ${wristX - wristHalfW - 8} ${forearmBottomY}`,
    `L ${wristX - wristHalfW} ${wristY}`,
    `Q ${wristX - wristHalfW * 0.9} ${wristY - 22} ${hand === 'right' ? knuckles[1].x - 6 : knuckles[5].x - 8} ${hand === 'right' ? knuckles[1].y + 8 : knuckles[5].y + 10}`,
    `L ${hand === 'right' ? knuckles[2].x - 6 : knuckles[4].x - 4} ${knuckleY - 6}`,
    `Q ${centerX} ${knuckleY - 16} ${hand === 'right' ? knuckles[5].x + 8 : knuckles[1].x + 6} ${hand === 'right' ? knuckles[5].y + 4 : knuckles[1].y + 8}`,
    `Q ${wristX + wristHalfW * 0.9} ${wristY - 22} ${wristX + wristHalfW} ${wristY}`,
    `L ${wristX + wristHalfW + 8} ${forearmBottomY}`,
    'Z',
  ].join(' ');

  g.appendChild(createSvgEl('path', {
    d: forearmPath,
    fill: theme.fill,
    stroke: theme.stroke,
    'stroke-width': 1.8,
    'stroke-linejoin': 'round',
  }));

  // 2. Neutral Wrist Alignment Axis (dashed guide through forearm -> wrist -> 3rd knuckle)
  g.appendChild(createSvgEl('line', {
    x1: wristX,
    y1: forearmBottomY - 10,
    x2: knuckles[3].x,
    y2: knuckles[3].y,
    stroke: theme.strokeBright,
    'stroke-width': 1.4,
    'stroke-dasharray': '4 4',
    opacity: 0.75,
  }));

  // Wrist pivot indicator ring
  g.appendChild(createSvgEl('ellipse', {
    cx: wristX,
    cy: wristY,
    rx: wristHalfW - 4,
    ry: 8,
    fill: 'none',
    stroke: theme.strokeBright,
    'stroke-width': 1.2,
    'stroke-dasharray': '3 3',
    opacity: 0.7,
  }));

  // Hand label pill on back of palm
  const pillY = (knuckleY + wristY) / 2 + 2;
  g.appendChild(createSvgEl('rect', {
    x: wristX - 24,
    y: pillY - 10,
    width: 48,
    height: 20,
    rx: 10,
    fill: theme.badgeBg,
    stroke: theme.strokeBright,
    'stroke-width': 1,
    opacity: 0.92,
  }));
  const handTxt = createSvgEl('text', {
    x: wristX,
    y: pillY + 4,
    'text-anchor': 'middle',
    fill: '#ffffff',
    'font-size': 10.5,
    'font-weight': 700,
    'letter-spacing': '0.06em',
  });
  handTxt.textContent = hand === 'right' ? 'RIGHT' : 'LEFT';
  g.appendChild(handTxt);

  // Inward-shift vector arrow if depthMode === 'inward'
  if (technique.depthMode === 'inward') {
    const arrowX = wristX + dir * (wristHalfW + 22);
    const arrowGroup = createSvgEl('g', { opacity: 0.9 });
    arrowGroup.appendChild(createSvgEl('line', {
      x1: arrowX,
      y1: wristY + 12,
      x2: arrowX,
      y2: wristY - 22,
      stroke: theme.strokeBright,
      'stroke-width': 2,
    }));
    arrowGroup.appendChild(createSvgEl('polygon', {
      points: `${arrowX},${wristY - 28} ${arrowX - 5},${wristY - 19} ${arrowX + 5},${wristY - 19}`,
      fill: theme.strokeBright,
    }));
    const shiftLbl = createSvgEl('text', {
      x: arrowX + (dir > 0 ? 8 : -8),
      y: wristY - 3,
      'text-anchor': dir > 0 ? 'start' : 'end',
      fill: theme.strokeBright,
      'font-size': 9.5,
      'font-weight': 600,
    });
    shiftLbl.textContent = 'Shift in';
    arrowGroup.appendChild(shiftLbl);
    g.appendChild(arrowGroup);
  }

  // Rotational roll arc if reachCategory === 'extended'
  if (technique.reachCategory === 'extended') {
    const arcY = wristY + 24;
    const x1 = wristX - 28;
    const x2 = wristX + 28;
    g.appendChild(createSvgEl('path', {
      d: `M ${x1} ${arcY} Q ${wristX} ${arcY - 14} ${x2} ${arcY}`,
      fill: 'none',
      stroke: theme.strokeBright,
      'stroke-width': 2,
      'stroke-dasharray': '3 2',
    }));
    g.appendChild(createSvgEl('polygon', {
      points: `${x2 + 4},${arcY + 1} ${x2 - 4},${arcY - 4} ${x2 - 3},${arcY + 4}`,
      fill: theme.strokeBright,
    }));
    const rollLbl = createSvgEl('text', {
      x: wristX,
      y: arcY + 14,
      'text-anchor': 'middle',
      fill: theme.strokeBright,
      'font-size': 9.5,
      'font-weight': 600,
    });
    rollLbl.textContent = 'Roll wrist smoothly';
    g.appendChild(rollLbl);
  }

  // 3. Render all 5 fingers (inactive resting fingers first, then active pressed fingers on top)
  const fingerOrder = [1, 2, 3, 4, 5];

  // Resting fingers (subtle curled shadows so anatomy reads naturally)
  fingerOrder.forEach(f => {
    if (activeFingers.has(f)) return;
    const kn = knuckles[f];
    const restLen = f === 1 ? 26 : f === 5 ? 34 : f === 3 ? 48 : 42;
    const tipX = kn.x + (f === 1 ? -dir * 10 : 0);
    const tipY = kn.y - restLen;
    const fWidth = f === 1 ? 13 : f === 5 ? 9.5 : 11;

    g.appendChild(createSvgEl('line', {
      x1: kn.x,
      y1: kn.y,
      x2: tipX,
      y2: tipY,
      stroke: theme.fillSoft,
      'stroke-width': fWidth,
      'stroke-linecap': 'round',
    }));
    g.appendChild(createSvgEl('line', {
      x1: kn.x,
      y1: kn.y,
      x2: tipX,
      y2: tipY,
      stroke: theme.stroke,
      'stroke-width': 1,
      'stroke-dasharray': '2 3',
      'stroke-linecap': 'round',
      opacity: 0.38,
    }));
  });

  // Active pressed fingers
  fingerOrder.forEach(f => {
    const target = activeFingers.get(f);
    if (!target) return;
    const kn = knuckles[f];
    const fWidth = f === 1 ? 14 : f === 5 ? 10.5 : 12;

    // Slight gentle curve from knuckle to fingertip
    const midX = (kn.x + target.x) / 2 + (f === 1 ? -dir * 6 : 0);
    const midY = (kn.y + target.y) / 2;

    // Outer finger body
    g.appendChild(createSvgEl('path', {
      d: `M ${kn.x} ${kn.y} Q ${midX} ${midY} ${target.x} ${target.y}`,
      fill: 'none',
      stroke: theme.fill,
      'stroke-width': fWidth + 3,
      'stroke-linecap': 'round',
    }));
    // Crisp finger outline/bone guide
    g.appendChild(createSvgEl('path', {
      d: `M ${kn.x} ${kn.y} Q ${midX} ${midY} ${target.x} ${target.y}`,
      fill: 'none',
      stroke: theme.strokeBright,
      'stroke-width': 2.2,
      'stroke-linecap': 'round',
      opacity: 0.9,
    }));

    // Knuckle (MCP) joint dot
    g.appendChild(createSvgEl('circle', {
      cx: kn.x,
      cy: kn.y,
      r: 3.5,
      fill: theme.strokeBright,
      opacity: 0.85,
    }));

    // Fingertip contact badge with finger number (1-5)
    g.appendChild(createSvgEl('circle', {
      cx: target.x,
      cy: target.y,
      r: target.key.isBlack ? 10 : 11.2,
      fill: theme.badgeBg,
      stroke: theme.badgeBorder,
      'stroke-width': 2,
      filter: 'url(#keyBadgeShadow)',
    }));
    const numTxt = createSvgEl('text', {
      x: target.x,
      y: target.y + 4,
      'text-anchor': 'middle',
      fill: '#ffffff',
      'font-size': target.key.isBlack ? 11 : 12,
      'font-weight': 800,
    });
    numTxt.textContent = String(f);
    g.appendChild(numTxt);
  });

  // Span bracket above the keyboard keys (Track 1: leaves Track 2 clear for Middle C badge)
  if (notes.length > 1) {
    const bracketY = 14;
    g.appendChild(createSvgEl('path', {
      d: `M ${minX} ${bracketY + 5} L ${minX} ${bracketY} L ${maxX} ${bracketY} L ${maxX} ${bracketY + 5}`,
      fill: 'none',
      stroke: theme.strokeBright,
      'stroke-width': 1.5,
      opacity: 0.85,
    }));
    const spanTxt = createSvgEl('text', {
      x: centerX,
      y: bracketY - 3,
      'text-anchor': 'middle',
      fill: theme.strokeBright,
      'font-size': 10.5,
      'font-weight': 700,
    });
    spanTxt.textContent = `${theme.label} · ${technique.spanLabel}`;
    g.appendChild(spanTxt);
  }

  return g;
}

export function renderPianoKeyboard(container, voicing, options = {}) {
  const {
    showHands = true,
    showDegrees = true,
    zoomMode = 'auto', // 'auto' | 'focus' | 'full'
    onKeyClick = null,
  } = options;

  container.innerHTML = '';

  // Compute responsive viewBox: on narrow screens (iPhone) or 'focus' mode,
  // frame tightly around the active voicing with generous margin so keys & finger numbers stay large & legible.
  const containerW = container.clientWidth || window.innerWidth || 1000;
  const shouldFocus = zoomMode === 'focus' || (zoomMode === 'auto' && containerW < 760);

  let vbX = 0;
  let vbW = LAYOUT.totalWidth;

  if (shouldFocus && voicing && voicing.allNotes && voicing.allNotes.length > 0) {
    let minKeyX = Infinity;
    let maxKeyX = -Infinity;
    voicing.allNotes.forEach(n => {
      const k = LAYOUT.byMidi.get(n.midi);
      if (!k) return;
      if (k.x < minKeyX) minKeyX = k.x;
      if (k.x + k.w > maxKeyX) maxKeyX = k.x + k.w;
    });
    if (minKeyX < Infinity) {
      const activeW = maxKeyX - minKeyX;
      // Show at least ~14 white keys (560px) on single-hand phone view, or wider for two-hand voicings
      const minWindow = containerW < 500 ? 520 : 660;
      const pad = containerW < 500 ? 96 : 120;
      vbW = Math.min(LAYOUT.totalWidth, Math.max(minWindow, activeW + pad * 2));
      const midX = (minKeyX + maxKeyX) / 2;
      vbX = Math.max(0, Math.min(LAYOUT.totalWidth - vbW, midX - vbW / 2));
    }
  }

  const svg = createSvgEl('svg', {
    viewBox: `${vbX.toFixed(1)} 0 ${vbW.toFixed(1)} ${SVG_H}`,
    width: vbW.toFixed(1),
    height: SVG_H,
    class: 'piano-svg',
    style: `aspect-ratio: ${vbW.toFixed(1)} / ${SVG_H};`,
    role: 'img',
    'aria-label': 'Interactive piano keyboard with fingerings and hand positioning',
  });

  // Defs for realistic gradients & drop shadows
  const defs = createSvgEl('defs');
  defs.innerHTML = `
    <linearGradient id="whiteKeyGrad" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0%" stop-color="#f7f5f0"/>
      <stop offset="82%" stop-color="#ffffff"/>
      <stop offset="100%" stop-color="#e5e0d5"/>
    </linearGradient>
    <linearGradient id="blackKeyGrad" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0%" stop-color="#2c2e33"/>
      <stop offset="75%" stop-color="#141518"/>
      <stop offset="100%" stop-color="#090a0c"/>
    </linearGradient>
    <linearGradient id="rhWhiteActive" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0%" stop-color="#38bdf8"/>
      <stop offset="100%" stop-color="#0284c7"/>
    </linearGradient>
    <linearGradient id="lhWhiteActive" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0%" stop-color="#fbbf24"/>
      <stop offset="100%" stop-color="#d97706"/>
    </linearGradient>
    <linearGradient id="rhBlackActive" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0%" stop-color="#7dd3fc"/>
      <stop offset="100%" stop-color="#0369a1"/>
    </linearGradient>
    <linearGradient id="lhBlackActive" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0%" stop-color="#fde68a"/>
      <stop offset="100%" stop-color="#b45309"/>
    </linearGradient>
    <filter id="keyBadgeShadow" x="-30%" y="-30%" width="160%" height="160%">
      <feDropShadow dx="0" dy="2" stdDeviation="2.5" flood-color="#000000" flood-opacity="0.45"/>
    </filter>
  `;
  svg.appendChild(defs);

  // Subtle piano fallboard / felt strip behind keys
  svg.appendChild(createSvgEl('rect', {
    x: 0,
    y: KEY_TOP - 5,
    width: LAYOUT.totalWidth,
    height: 7,
    fill: '#7f1d1d',
    opacity: 0.85,
  }));

  // Map active notes by MIDI
  const activeByMidi = new Map();
  if (voicing && voicing.allNotes) {
    voicing.allNotes.forEach(n => activeByMidi.set(n.midi, n));
  }

  // 1. Render White Keys
  const whiteGroup = createSvgEl('g', { class: 'keys-white' });
  LAYOUT.whites.forEach(k => {
    const active = activeByMidi.get(k.midi);
    const keyG = createSvgEl('g', {
      class: `piano-key white-key ${active ? 'is-active hand-' + active.hand : ''}`,
      'data-midi': k.midi,
    });

    const fill = active
      ? active.hand === 'right' ? 'url(#rhWhiteActive)' : 'url(#lhWhiteActive)'
      : 'url(#whiteKeyGrad)';

    keyG.appendChild(createSvgEl('rect', {
      x: k.x + 0.75,
      y: k.y,
      width: k.w - 1.5,
      height: k.h,
      rx: 4,
      ry: 4,
      fill,
      stroke: active ? (active.hand === 'right' ? '#7dd3fc' : '#fde68a') : '#b8b2a6',
      'stroke-width': active ? 1.5 : 1,
    }));

    // Middle C subtle bottom diamond & crisp C4 badge when inactive (plus keyhole accent when active)
    if (k.midi === 60) {
      if (!active) {
        keyG.appendChild(createSvgEl('rect', {
          x: k.x + 1.5,
          y: k.y + 1,
          width: k.w - 3,
          height: 5,
          rx: 1,
          fill: '#f43f5e',
          opacity: 0.85,
        }));
        keyG.appendChild(createSvgEl('polygon', {
          points: `${k.cx},${k.y + k.h - 14} ${k.cx + 4.5},${k.y + k.h - 9.5} ${k.cx},${k.y + k.h - 5} ${k.cx - 4.5},${k.y + k.h - 9.5}`,
          fill: '#e11d48',
        }));
      } else {
        keyG.appendChild(createSvgEl('rect', {
          x: k.x + 2,
          y: k.y + 1,
          width: k.w - 4,
          height: 5,
          rx: 1,
          fill: '#fda4af',
        }));
      }
    }

    // Octave C labels
    if (k.midi % 12 === 0 && !active) {
      const isMidC = k.midi === 60;
      const cLbl = createSvgEl('text', {
        x: k.cx,
        y: isMidC ? k.y + k.h - 20 : k.y + k.h - 16,
        'text-anchor': 'middle',
        fill: isMidC ? '#be123c' : '#78716c',
        'font-size': isMidC ? 10.5 : 10,
        'font-weight': isMidC ? 800 : 600,
      });
      cLbl.textContent = `C${Math.floor(k.midi / 12) - 1}`;
      keyG.appendChild(cLbl);
    }

    // Active note label + degree (placed neatly near top of lower white area or bottom)
    if (active) {
      const noteTxt = createSvgEl('text', {
        x: k.cx,
        y: showHands ? k.y + k.h - 7 : k.y + k.h - 28,
        'text-anchor': 'middle',
        fill: '#ffffff',
        'font-size': 11,
        'font-weight': 700,
      });
      noteTxt.textContent = active.pitchClass;
      keyG.appendChild(noteTxt);

      if (showDegrees && active.degree) {
        const degTxt = createSvgEl('text', {
          x: k.cx,
          y: k.y + BLACK_H + 12,
          'text-anchor': 'middle',
          fill: 'rgba(255,255,255,0.92)',
          'font-size': 9.5,
          'font-weight': 700,
        });
        degTxt.textContent = active.degree;
        keyG.appendChild(degTxt);
      }

      // If hands overlay is hidden, show finger badge directly on the key
      if (!showHands) {
        const theme = HAND_THEME[active.hand];
        keyG.appendChild(createSvgEl('circle', {
          cx: k.cx,
          cy: k.y + k.h - 52,
          r: 12,
          fill: theme.badgeBg,
          stroke: theme.badgeBorder,
          'stroke-width': 2,
        }));
        const fTxt = createSvgEl('text', {
          x: k.cx,
          y: k.y + k.h - 48,
          'text-anchor': 'middle',
          fill: '#ffffff',
          'font-size': 12,
          'font-weight': 800,
        });
        fTxt.textContent = String(active.finger);
        keyG.appendChild(fTxt);
      }
    }

    if (onKeyClick) {
      keyG.style.cursor = 'pointer';
      keyG.addEventListener('click', () => onKeyClick(k.midi, keyG));
    }

    whiteGroup.appendChild(keyG);
  });
  svg.appendChild(whiteGroup);

  // 2. Render Black Keys
  const blackGroup = createSvgEl('g', { class: 'keys-black' });
  LAYOUT.blacks.forEach(k => {
    const active = activeByMidi.get(k.midi);
    const keyG = createSvgEl('g', {
      class: `piano-key black-key ${active ? 'is-active hand-' + active.hand : ''}`,
      'data-midi': k.midi,
    });

    const fill = active
      ? active.hand === 'right' ? 'url(#rhBlackActive)' : 'url(#lhBlackActive)'
      : 'url(#blackKeyGrad)';

    keyG.appendChild(createSvgEl('rect', {
      x: k.x,
      y: k.y,
      width: k.w,
      height: k.h,
      rx: 3,
      ry: 3,
      fill,
      stroke: active ? (active.hand === 'right' ? '#bae6fd' : '#fde68a') : '#000000',
      'stroke-width': active ? 1.5 : 1,
    }));

    // Subtle specular highlight strip on top of black key
    keyG.appendChild(createSvgEl('rect', {
      x: k.x + 3,
      y: k.y + 4,
      width: k.w - 6,
      height: k.h - 18,
      rx: 2,
      fill: 'rgba(255,255,255,0.06)',
      'pointer-events': 'none',
    }));

    if (active) {
      const noteTxt = createSvgEl('text', {
        x: k.cx,
        y: k.y + 24,
        'text-anchor': 'middle',
        fill: '#ffffff',
        'font-size': 9.5,
        'font-weight': 700,
      });
      noteTxt.textContent = active.pitchClass;
      keyG.appendChild(noteTxt);

      if (showDegrees && active.degree) {
        const degTxt = createSvgEl('text', {
          x: k.cx,
          y: k.y + 40,
          'text-anchor': 'middle',
          fill: 'rgba(255,255,255,0.9)',
          'font-size': 9,
          'font-weight': 700,
        });
        degTxt.textContent = active.degree;
        keyG.appendChild(degTxt);
      }

      if (!showHands) {
        const theme = HAND_THEME[active.hand];
        keyG.appendChild(createSvgEl('circle', {
          cx: k.cx,
          cy: k.y + k.h - 20,
          r: 10,
          fill: theme.badgeBg,
          stroke: theme.badgeBorder,
          'stroke-width': 1.8,
        }));
        const fTxt = createSvgEl('text', {
          x: k.cx,
          y: k.y + k.h - 16,
          'text-anchor': 'middle',
          fill: '#ffffff',
          'font-size': 11,
          'font-weight': 800,
        });
        fTxt.textContent = String(active.finger);
        keyG.appendChild(fTxt);
      }
    }

    if (onKeyClick) {
      keyG.style.cursor = 'pointer';
      keyG.addEventListener('click', () => onKeyClick(k.midi, keyG));
    }

    blackGroup.appendChild(keyG);
  });
  svg.appendChild(blackGroup);

  // 3. Middle C (C4) Marker Pill above the fallboard (or directional edge pill if zoomed away)
  const midCKey = LAYOUT.byMidi.get(60);
  if (midCKey) {
    const midGroup = createSvgEl('g', {
      class: 'middle-c-marker',
      'pointer-events': 'none',
    });
    const pillY = 21;
    const pillH = 16;

    if (midCKey.cx >= vbX + 26 && midCKey.cx <= vbX + vbW - 26) {
      const pillW = 68;
      const px = Math.max(vbX + 4, Math.min(vbX + vbW - pillW - 4, midCKey.cx - pillW / 2));
      midGroup.appendChild(createSvgEl('rect', {
        x: px,
        y: pillY,
        width: pillW,
        height: pillH,
        rx: 8,
        fill: '#1e1b2e',
        stroke: '#fb7185',
        'stroke-width': 1.3,
      }));
      // Pointer triangle down to C4 key
      midGroup.appendChild(createSvgEl('polygon', {
        points: `${midCKey.cx},${KEY_TOP - 1} ${midCKey.cx - 4.5},${pillY + pillH} ${midCKey.cx + 4.5},${pillY + pillH}`,
        fill: '#fb7185',
      }));
      const txt = createSvgEl('text', {
        x: px + pillW / 2,
        y: pillY + 11.5,
        'text-anchor': 'middle',
        fill: '#ffe4e6',
        'font-size': 9.2,
        'font-weight': 800,
        'letter-spacing': '0.04em',
      });
      txt.textContent = '◆ MID C';
      midGroup.appendChild(txt);
    } else {
      // Off-screen directional badge when zoomed onto another register
      const isLeft = midCKey.cx < vbX + 26;
      const pillW = 76;
      const px = isLeft ? vbX + 6 : vbX + vbW - pillW - 6;
      midGroup.appendChild(createSvgEl('rect', {
        x: px,
        y: pillY,
        width: pillW,
        height: pillH,
        rx: 8,
        fill: 'rgba(30, 27, 46, 0.92)',
        stroke: '#fb7185',
        'stroke-width': 1.2,
      }));
      const txt = createSvgEl('text', {
        x: px + pillW / 2,
        y: pillY + 11.5,
        'text-anchor': 'middle',
        fill: '#ffe4e6',
        'font-size': 9,
        'font-weight': 750,
      });
      txt.textContent = isLeft ? '◀ MID C (C4)' : 'MID C (C4) ▶';
      midGroup.appendChild(txt);
    }
    svg.appendChild(midGroup);
  }

  // 4. Render Anatomical Top-Down Hand Overlays
  if (showHands && voicing) {
    const overlayGroup = createSvgEl('g', {
      class: 'hands-layer',
      'pointer-events': 'none',
    });
    if (voicing.left) overlayGroup.appendChild(buildHandOverlay(voicing.left));
    if (voicing.right) overlayGroup.appendChild(buildHandOverlay(voicing.right));
    svg.appendChild(overlayGroup);
  }

  container.appendChild(svg);
}

export function pulseKeyVisual(container, midi) {
  const el = container.querySelector(`.piano-key[data-midi="${midi}"]`);
  if (!el) return;
  el.classList.remove('is-pulsing');
  // Force reflow
  void el.getBoundingClientRect();
  el.classList.add('is-pulsing');
  setTimeout(() => el.classList.remove('is-pulsing'), 340);
}
