// ============================================================================
// Piano Chord Studio — Application State & UI Controller
// ============================================================================

import {
  CHORD_QUALITIES,
  POPULAR_CHORDS,
  ROOTS_LIST,
  parseChordInput,
  generateFiveVoicings,
  formatPitchPretty,
} from './chords.js';
import { renderPianoKeyboard, pulseKeyVisual } from './keyboard.js';
import { renderPostureDiagram } from './posture.js';
import { audioEngine } from './audio.js';

const state = {
  chordInput: 'Cmaj7',
  parsedChord: parseChordInput('Cmaj7'),
  handMode: 'right',      // 'left' | 'right' | 'both'
  voicingIndex: 0,        // 0..4
  voicings: [],
  showHands: true,
  zoomMode: 'auto',       // 'auto' | 'focus' | 'full'
  postureCompare: 'proper', // 'proper' | 'mistake'
  postureHandTab: 'right',  // used when handMode === 'both'
  pickerOpen: false,
};

const els = {};

function cacheElements() {
  els.chordInput = document.getElementById('chordInput');
  els.chordStatus = document.getElementById('chordStatus');
  els.handBtns = document.querySelectorAll('.seg-btn[data-hand]');
  els.pickerToggle = document.getElementById('pickerToggle');
  els.pickerDrawer = document.getElementById('pickerDrawer');
  els.rootPickerRow = document.getElementById('rootPickerRow');
  els.qualityPickerRow = document.getElementById('qualityPickerRow');
  els.quickChordsRow = document.getElementById('quickChordsRow');

  els.prevVoicingBtn = document.getElementById('prevVoicingBtn');
  els.nextVoicingBtn = document.getElementById('nextVoicingBtn');
  els.voicingCounter = document.getElementById('voicingCounter');
  els.voicingPills = document.getElementById('voicingPills');

  els.chordSymbol = document.getElementById('chordSymbol');
  els.voicingBadge = document.getElementById('voicingBadge');
  els.styleBadge = document.getElementById('styleBadge');
  els.voicingDesc = document.getElementById('voicingDesc');

  els.playChordBtn = document.getElementById('playChordBtn');
  els.arpeggiateBtn = document.getElementById('arpeggiateBtn');
  els.toggleHandsBtn = document.getElementById('toggleHandsBtn');
  els.toggleZoomBtn = document.getElementById('toggleZoomBtn');

  els.pianoViewport = document.getElementById('pianoViewport');
  els.fingerBreakdown = document.getElementById('fingerBreakdown');

  els.postureHandTabs = document.getElementById('postureHandTabs');
  els.postureCompareTabs = document.getElementById('postureCompareTabs');
  els.postureDiagram = document.getElementById('postureDiagram');
  els.telemetryGrid = document.getElementById('telemetryGrid');

  els.techniqueHandLabel = document.getElementById('techniqueHandLabel');
  els.cueList = document.getElementById('cueList');
  els.mistakesList = document.getElementById('mistakesList');
}

function recomputeVoicings() {
  if (!state.parsedChord) return;
  state.voicings = generateFiveVoicings(state.parsedChord, state.handMode);
  if (state.voicingIndex >= state.voicings.length) state.voicingIndex = 0;
  if (state.handMode === 'left') state.postureHandTab = 'left';
  else if (state.handMode === 'right') state.postureHandTab = 'right';
}

function getActiveVoicing() {
  return state.voicings[state.voicingIndex] || null;
}

function getActiveTechnique() {
  const v = getActiveVoicing();
  if (!v) return null;
  if (state.handMode === 'both') {
    return state.postureHandTab === 'left' ? v.left.technique : v.right.technique;
  }
  return state.handMode === 'left' ? v.left.technique : v.right.technique;
}

function renderQuickAndPicker() {
  // Popular chord chips
  els.quickChordsRow.innerHTML = `<span class="quick-label">Try:</span>`;
  POPULAR_CHORDS.forEach(ch => {
    const btn = document.createElement('button');
    btn.type = 'button';
    const parsedChip = parseChordInput(ch);
    const isActive = state.parsedChord && parsedChip &&
      parsedChip.displayName === state.parsedChord.displayName;
    btn.className = `chip-btn ${isActive ? 'active' : ''}`;
    btn.textContent = formatPitchPretty(ch);
    btn.addEventListener('click', () => selectChordString(ch, true));
    els.quickChordsRow.appendChild(btn);
  });

  // Root picker
  els.rootPickerRow.innerHTML = `<span class="picker-row-title">Root</span>`;
  ROOTS_LIST.forEach(r => {
    const btn = document.createElement('button');
    btn.type = 'button';
    const isActive = state.parsedChord && state.parsedChord.rootName === r;
    btn.className = `picker-btn ${isActive ? 'active' : ''}`;
    btn.textContent = formatPitchPretty(r);
    btn.addEventListener('click', () => {
      const qualSym = state.parsedChord ? state.parsedChord.quality.symbol : '';
      selectChordString(`${r}${qualSym}`, true);
    });
    els.rootPickerRow.appendChild(btn);
  });

  // Quality picker
  els.qualityPickerRow.innerHTML = `<span class="picker-row-title">Quality</span>`;
  CHORD_QUALITIES.forEach(q => {
    const btn = document.createElement('button');
    btn.type = 'button';
    const isActive = state.parsedChord && state.parsedChord.quality.id === q.id;
    btn.className = `picker-btn ${isActive ? 'active' : ''}`;
    btn.textContent = q.symbol || 'maj';
    btn.title = q.name;
    btn.addEventListener('click', () => {
      const root = state.parsedChord ? state.parsedChord.rootName : 'C';
      selectChordString(`${root}${q.symbol}`, true);
    });
    els.qualityPickerRow.appendChild(btn);
  });
}

function shortVoicingLabel(name) {
  const n = name.toLowerCase();
  if (n.includes('1st inv')) return '1st Inv';
  if (n.includes('2nd inv')) return '2nd Inv';
  if (n.includes('3rd inv')) return '3rd Inv';
  if (n.includes('type a')) return 'Type A';
  if (n.includes('type b')) return 'Type B';
  if (n.includes('quartal')) return 'Quartal';
  if (n.includes('drop-2')) return 'Drop-2';
  if (n.includes('cluster')) return 'Cluster';
  if (n.includes('shell')) return 'Shell';
  if (n.includes('octave') || n.includes('four-note')) return 'Octave';
  if (n.includes('spread') || n.includes('open fifth')) return 'Spread';
  if (n.includes('rooted compact')) return 'Rooted';
  if (n.includes('guide-tone')) return 'Guide';
  if (n.includes('ballad')) return 'Ballad';
  if (n.includes('pop block')) return 'Pop';
  if (n.includes('upper color')) return 'Upper';
  if (n.includes('root')) return 'Root';
  return name.split(' ')[0];
}

function renderVoicingNav() {
  els.voicingCounter.textContent = `Voicing ${state.voicingIndex + 1} of 5`;
  els.voicingPills.innerHTML = '';

  state.voicings.forEach((v, idx) => {
    const btn = document.createElement('button');
    btn.type = 'button';
    const isActive = idx === state.voicingIndex;
    btn.className = `voicing-pill ${isActive ? 'active' : ''} ${state.handMode === 'left' ? 'hand-left' : ''}`;
    btn.setAttribute('aria-pressed', String(isActive));
    btn.innerHTML = `
      <div class="voicing-pill-head">
        <span class="voicing-num">${idx + 1}</span>
        <span class="voicing-pill-name voicing-name-full">${v.name}</span>
        <span class="voicing-pill-name voicing-name-short">${shortVoicingLabel(v.name)}</span>
      </div>
      <span class="voicing-pill-tag">${v.tag}</span>
    `;
    btn.addEventListener('click', () => {
      state.voicingIndex = idx;
      renderAll();
      playCurrentChord('block');
    });
    els.voicingPills.appendChild(btn);
  });
}

function renderStage() {
  const v = getActiveVoicing();
  if (!v || !state.parsedChord) return;

  els.chordSymbol.textContent = state.parsedChord.displayName;
  els.voicingBadge.textContent = `#${state.voicingIndex + 1} · ${v.name}`;
  els.styleBadge.textContent = v.style;
  els.voicingDesc.textContent = v.description;

  els.toggleHandsBtn.classList.toggle('active', state.showHands);
  els.toggleHandsBtn.textContent = state.showHands ? '✋ Hands: On' : '✋ Hands: Off';

  const zoomLabels = { auto: '🔍 View: Auto', focus: '🔍 View: Zoomed', full: '🔍 View: Full' };
  els.toggleZoomBtn.textContent = zoomLabels[state.zoomMode];
  els.toggleZoomBtn.classList.toggle('active', state.zoomMode !== 'auto');

  renderPianoKeyboard(els.pianoViewport, v, {
    showHands: state.showHands,
    showDegrees: true,
    zoomMode: state.zoomMode,
    onKeyClick: (midi) => {
      audioEngine.playNote(midi, 0, 1.8, 0.78);
      pulseKeyVisual(els.pianoViewport, midi);
    },
  });

  // Finger-by-finger note strip
  els.fingerBreakdown.innerHTML = '';
  const renderHandStrip = (handData, handKey, title) => {
    if (!handData) return;
    const seq = handData.notes.map(n => n.finger).join(' – ');
    const card = document.createElement('div');
    card.className = `hand-notes-group ${handKey}`;
    card.innerHTML = `
      <div class="hand-notes-header ${handKey}">
        <span>${title}</span>
        <span class="fingering-sequence">Fingering: ${seq}</span>
      </div>
      <div class="note-pills-row"></div>
    `;
    const row = card.querySelector('.note-pills-row');
    handData.notes.forEach(n => {
      const pill = document.createElement('button');
      pill.type = 'button';
      pill.className = 'note-finger-pill';
      pill.innerHTML = `
        <span class="finger-circle ${handKey}">${n.finger}</span>
        <span class="note-pill-text">${n.name}</span>
        <span class="note-pill-deg">${n.degree}</span>
      `;
      pill.addEventListener('click', () => {
        audioEngine.playNote(n.midi, 0, 1.7, 0.8);
        pulseKeyVisual(els.pianoViewport, n.midi);
      });
      row.appendChild(pill);
    });
    els.fingerBreakdown.appendChild(card);
  };

  if (v.left) renderHandStrip(v.left, 'lh', 'Left Hand (Bottom → Top)');
  if (v.right) renderHandStrip(v.right, 'rh', 'Right Hand (Bottom → Top)');
}

function renderErgonomics() {
  const tech = getActiveTechnique();
  if (!tech) return;

  // Hand tab switcher (visible only when Both Hands is selected)
  if (state.handMode === 'both') {
    els.postureHandTabs.style.display = 'inline-flex';
    els.postureHandTabs.innerHTML = `
      <button type="button" class="mini-tab ${state.postureHandTab === 'left' ? 'active-lh' : ''}" data-ptab="left">Left Hand</button>
      <button type="button" class="mini-tab ${state.postureHandTab === 'right' ? 'active-rh' : ''}" data-ptab="right">Right Hand</button>
    `;
    els.postureHandTabs.querySelectorAll('button').forEach(btn => {
      btn.addEventListener('click', () => {
        state.postureHandTab = btn.dataset.ptab;
        renderErgonomics();
      });
    });
  } else {
    els.postureHandTabs.style.display = 'none';
  }

  // Proper vs Mistake toggle buttons
  els.postureCompareTabs.querySelectorAll('button').forEach(btn => {
    const mode = btn.dataset.compare;
    btn.classList.remove('active-good', 'active-bad');
    if (mode === state.postureCompare) {
      btn.classList.add(mode === 'proper' ? 'active-good' : 'active-bad');
    }
  });

  // Side-profile SVG diagram
  renderPostureDiagram(els.postureDiagram, tech, state.postureCompare);

  // Telemetry grid
  els.telemetryGrid.innerHTML = `
    <div class="telemetry-box">
      <span class="telemetry-label">Hand Span</span>
      <span class="telemetry-value">${tech.spanLabel}</span>
      <span class="telemetry-sub">${tech.reachLabel}</span>
    </div>
    <div class="telemetry-box">
      <span class="telemetry-label">Keybed Depth</span>
      <span class="telemetry-value">${tech.depthLabel}</span>
      <span class="telemetry-sub">${tech.blackCount} black · ${tech.whiteCount} white</span>
    </div>
    <div class="telemetry-box">
      <span class="telemetry-label">Wrist Posture</span>
      <span class="telemetry-value">${tech.wristHeightLabel}</span>
      <span class="telemetry-sub">${tech.wristAlignmentLabel}</span>
    </div>
    <div class="telemetry-box">
      <span class="telemetry-label">Knuckle Bridge</span>
      <span class="telemetry-value">${tech.knuckleLabel}</span>
      <span class="telemetry-sub">${tech.comfortLevel}</span>
    </div>
  `;

  // Coaching cues & mistakes
  const handName = tech.hand === 'right' ? 'Right Hand' : 'Left Hand';
  els.techniqueHandLabel.textContent = `${handName} Ergonomics & Forearm Mechanics`;

  els.cueList.innerHTML = tech.cues.map(c => `
    <div class="cue-item">
      <div class="cue-item-title">${c.title}</div>
      <p class="cue-item-text">${c.text}</p>
    </div>
  `).join('') + `
    <div class="cue-item">
      <div class="cue-item-title">Forearm Rotation & Balance</div>
      <p class="cue-item-text">${tech.rotationCue} ${tech.knuckleDetail}</p>
    </div>
  `;

  els.mistakesList.innerHTML = tech.mistakes.map(m => `<li>${m}</li>`).join('');
}

function renderAll() {
  // Update hand buttons
  els.handBtns.forEach(btn => {
    btn.classList.toggle('active', btn.dataset.hand === state.handMode);
  });
  els.pickerToggle.classList.toggle('active', state.pickerOpen);
  els.pickerDrawer.classList.toggle('open', state.pickerOpen);

  renderQuickAndPicker();
  renderVoicingNav();
  renderStage();
  renderErgonomics();
}

function selectChordString(str, playAudio = false) {
  state.chordInput = str;
  els.chordInput.value = str;
  const parsed = parseChordInput(str);
  if (parsed) {
    state.parsedChord = parsed;
    state.voicingIndex = 0;
    els.chordInput.classList.remove('is-invalid');
    els.chordStatus.classList.remove('error');
    els.chordStatus.textContent = parsed.fullName;
    recomputeVoicings();
    renderAll();
    if (playAudio) playCurrentChord('block');
  } else {
    els.chordInput.classList.add('is-invalid');
    els.chordStatus.classList.add('error');
    els.chordStatus.textContent = 'Try Cmaj7, Dm7, G7…';
  }
}

function playCurrentChord(mode = 'block') {
  const v = getActiveVoicing();
  if (!v) return;
  const tech = getActiveTechnique();
  const actualMode = mode === 'block' && tech && tech.reachCategory === 'extended' ? 'roll' : mode;
  audioEngine.playChord(v.allNotes, actualMode, (midi) => {
    pulseKeyVisual(els.pianoViewport, midi);
  });
}

function stepVoicing(delta) {
  state.voicingIndex = (state.voicingIndex + delta + 5) % 5;
  renderAll();
  playCurrentChord('block');
}

function bindEvents() {
  // Live chord input parsing
  els.chordInput.addEventListener('input', (e) => {
    const val = e.target.value;
    state.chordInput = val;
    const parsed = parseChordInput(val);
    if (parsed) {
      state.parsedChord = parsed;
      state.voicingIndex = 0;
      els.chordInput.classList.remove('is-invalid');
      els.chordStatus.classList.remove('error');
      els.chordStatus.textContent = parsed.fullName;
      recomputeVoicings();
      renderAll();
    } else {
      els.chordInput.classList.add('is-invalid');
      els.chordStatus.classList.add('error');
      els.chordStatus.textContent = 'Unknown chord';
    }
  });

  els.chordInput.addEventListener('keydown', (e) => {
    if (e.key === 'Enter') {
      e.preventDefault();
      els.chordInput.blur();
      playCurrentChord('block');
    }
  });

  // Hand selector
  els.handBtns.forEach(btn => {
    btn.addEventListener('click', () => {
      state.handMode = btn.dataset.hand;
      recomputeVoicings();
      renderAll();
      playCurrentChord('block');
    });
  });

  // Touch chord picker drawer
  els.pickerToggle.addEventListener('click', () => {
    state.pickerOpen = !state.pickerOpen;
    els.pickerToggle.classList.toggle('active', state.pickerOpen);
    els.pickerDrawer.classList.toggle('open', state.pickerOpen);
  });

  // Voicing Prev/Next
  els.prevVoicingBtn.addEventListener('click', () => stepVoicing(-1));
  els.nextVoicingBtn.addEventListener('click', () => stepVoicing(1));

  // Audio controls
  els.playChordBtn.addEventListener('click', () => playCurrentChord('block'));
  els.arpeggiateBtn.addEventListener('click', () => playCurrentChord('arpeggio'));

  // View toggles
  els.toggleHandsBtn.addEventListener('click', () => {
    state.showHands = !state.showHands;
    renderStage();
  });

  els.toggleZoomBtn.addEventListener('click', () => {
    const order = ['auto', 'focus', 'full'];
    state.zoomMode = order[(order.indexOf(state.zoomMode) + 1) % order.length];
    renderStage();
  });

  // Posture Proper vs Mistake
  els.postureCompareTabs.querySelectorAll('button').forEach(btn => {
    btn.addEventListener('click', () => {
      state.postureCompare = btn.dataset.compare;
      renderErgonomics();
    });
  });

  // Keyboard shortcuts (Mac / iPad with external keyboard)
  window.addEventListener('keydown', (e) => {
    if (document.activeElement === els.chordInput) return;
    if (e.key >= '1' && e.key <= '5') {
      state.voicingIndex = Number(e.key) - 1;
      renderAll();
      playCurrentChord('block');
    } else if (e.key === 'ArrowRight') {
      e.preventDefault();
      stepVoicing(1);
    } else if (e.key === 'ArrowLeft') {
      e.preventDefault();
      stepVoicing(-1);
    } else if (e.code === 'Space') {
      e.preventDefault();
      playCurrentChord('block');
    }
  });

  // Re-evaluate auto-zoom viewBox cleanly on resize / iPhone rotation
  let resizeTimer = null;
  window.addEventListener('resize', () => {
    clearTimeout(resizeTimer);
    resizeTimer = setTimeout(() => renderStage(), 120);
  });
}

function init() {
  cacheElements();
  els.chordInput.value = state.chordInput;
  els.chordStatus.textContent = state.parsedChord.fullName;
  recomputeVoicings();
  bindEvents();
  renderAll();
}

if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', init);
} else {
  init();
}
