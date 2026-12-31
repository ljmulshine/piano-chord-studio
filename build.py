#!/usr/bin/env python3
"""
Bundles styles.css and js/*.js into a single, zero-dependency, offline-ready
index.html that runs seamlessly on iPhone, iPad, and Mac via file:// or http://.
"""
import os
import re

ROOT = os.path.dirname(os.path.abspath(__file__))

def read(rel_path):
    with open(os.path.join(ROOT, rel_path), 'r', encoding='utf-8') as f:
        return f.read()

def strip_module_syntax(js_code):
    # Remove import statements (single or multi-line)
    js_code = re.sub(r'^\s*import\s+[\s\S]*?from\s+[\'"][^\'"]+[\'"];?\s*$', '', js_code, flags=re.MULTILINE)
    # Remove leading 'export ' keyword on declarations
    js_code = re.sub(r'^(\s*)export\s+(?=(const|let|var|function|class)\b)', r'\1', js_code, flags=re.MULTILINE)
    return js_code.strip()

css = read('styles.css')
js_bundle = '\n\n'.join([
    strip_module_syntax(read('js/chords.js')),
    strip_module_syntax(read('js/audio.js')),
    strip_module_syntax(read('js/keyboard.js')),
    strip_module_syntax(read('js/posture.js')),
    strip_module_syntax(read('js/app.js')),
])

html = f"""<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0, viewport-fit=cover" />
  <meta name="apple-mobile-web-app-capable" content="yes" />
  <meta name="apple-mobile-web-app-status-bar-style" content="black-translucent" />
  <meta name="apple-mobile-web-app-title" content="Piano Chords" />
  <meta name="theme-color" content="#0b0e14" />
  <link rel="manifest" href="./manifest.webmanifest" />
  <link rel="apple-touch-icon" sizes="180x180" href="./icon-180.png" />
  <link rel="icon" type="image/png" sizes="192x192" href="./icon-192.png" />
  <title>Piano Chord Studio — Voicings, Fingering &amp; Wrist Technique</title>
  <style>
{css}
  </style>
</head>
<body>
  <main class="app-shell">
    <!-- Header -->
    <header class="app-header">
      <div class="brand">
        <div class="brand-icon" aria-hidden="true">
          <svg width="24" height="24" viewBox="0 0 24 24" fill="none">
            <rect x="2" y="4" width="20" height="16" rx="3" stroke="#e2e8f0" stroke-width="1.6"/>
            <line x1="7" y1="4" x2="7" y2="20" stroke="#64748b" stroke-width="1.2"/>
            <line x1="12" y1="4" x2="12" y2="20" stroke="#64748b" stroke-width="1.2"/>
            <line x1="17" y1="4" x2="17" y2="20" stroke="#64748b" stroke-width="1.2"/>
            <rect x="5.4" y="4" width="3.2" height="9" rx="1" fill="#38bdf8"/>
            <rect x="10.4" y="4" width="3.2" height="9" rx="1" fill="#f59e0b"/>
            <rect x="15.4" y="4" width="3.2" height="9" rx="1" fill="#e2e8f0"/>
          </svg>
        </div>
        <div>
          <h1>Piano Chord Studio</h1>
          <p>Voicings, anatomical fingering &amp; wrist ergonomics</p>
        </div>
      </div>

      <div class="header-legend">
        <span class="legend-pill"><span class="legend-dot lh"></span>Left Hand</span>
        <span class="legend-pill"><span class="legend-dot rh"></span>Right Hand</span>
      </div>
    </header>

    <!-- Chord Input & Hand Controls -->
    <section class="controls-card" aria-label="Chord and hand selector">
      <div class="controls-top">
        <div class="field-group">
          <label class="field-label" for="chordInput">
            <span>Chord Name</span>
            <span>e.g. Cmaj7, Dm7, Bb, F#m9, C/E</span>
          </label>
          <div class="chord-input-wrap">
            <input
              id="chordInput"
              class="chord-input"
              type="text"
              autocomplete="off"
              autocorrect="off"
              autocapitalize="off"
              spellcheck="false"
              placeholder="Type a chord (e.g. Cmaj7)..."
            />
            <span id="chordStatus" class="chord-input-badge">C Major 7th</span>
          </div>
        </div>

        <div class="field-group hand-field">
          <span class="field-label">Hand Selection</span>
          <div class="segmented" role="group" aria-label="Select hand">
            <button type="button" class="seg-btn" data-hand="left">Left</button>
            <button type="button" class="seg-btn active" data-hand="right">Right</button>
            <button type="button" class="seg-btn" data-hand="both">Both Hands</button>
          </div>
        </div>

        <button type="button" id="pickerToggle" class="picker-toggle-btn">
          <span>🎹</span> Chord Builder
        </button>
      </div>

      <div id="quickChordsRow" class="quick-row" aria-label="Popular chords"></div>

      <div id="pickerDrawer" class="chord-picker-drawer" aria-label="Tap chord builder">
        <div id="rootPickerRow" class="picker-row"></div>
        <div id="qualityPickerRow" class="picker-row"></div>
      </div>
    </section>

    <!-- 5 Most Common Voicings Navigator -->
    <section class="voicing-nav-card" aria-label="5 most common voicings">
      <div class="voicing-nav-top">
        <div class="voicing-nav-title">
          <span>5 Most Common Voicings</span>
          <span id="voicingCounter" style="color:#f8fafc;">Voicing 1 of 5</span>
        </div>
        <div class="voicing-step-controls">
          <button type="button" id="prevVoicingBtn" class="step-btn" aria-label="Previous voicing">← Prev</button>
          <button type="button" id="nextVoicingBtn" class="step-btn" aria-label="Next voicing">Next →</button>
        </div>
      </div>
      <div id="voicingPills" class="voicing-pills"></div>
    </section>

    <!-- Interactive Piano Keyboard + Hand Overlay Stage -->
    <section class="stage-card" aria-label="Interactive piano visualization">
      <div class="stage-header">
        <div class="chord-headline">
          <div class="chord-title-row">
            <span id="chordSymbol" class="chord-symbol">Cmaj7</span>
            <span id="voicingBadge" class="voicing-badge">#1 · Root Position</span>
            <span id="styleBadge" class="style-badge">Fundamental Harmony</span>
          </div>
          <p id="voicingDesc" class="voicing-desc"></p>
        </div>

        <div class="stage-actions">
          <button type="button" id="playChordBtn" class="play-btn">▶ Play Chord</button>
          <button type="button" id="arpeggiateBtn" class="secondary-btn">♫ Arpeggiate</button>
          <button type="button" id="toggleHandsBtn" class="secondary-btn active">✋ Hands: On</button>
          <button type="button" id="toggleZoomBtn" class="secondary-btn">🔍 View: Auto</button>
        </div>
      </div>

      <div id="pianoViewport" class="piano-viewport">
        <div style="padding:20px 14px; text-align:center; color:#fcd34d; font-size:0.86rem; line-height:1.5;">
          <strong>Interactive piano did not load — JavaScript is blocked by this viewer.</strong><br/>
          <span style="color:#cbd5e1;">iPhone's built-in <strong>Files (Quick Look)</strong> preview disables JavaScript on local HTML files. Open this app in <strong>Safari</strong> (via a local Wi-Fi link, Netlify Drop / GitHub Pages, or an HTML viewer app) to see the live piano keyboard, hand overlays, wrist diagrams, and audio.</span>
        </div>
      </div>

      <div id="fingerBreakdown" class="finger-breakdown"></div>
    </section>

    <!-- Wrist Positioning & Technique Guidance -->
    <section class="ergonomics-grid" aria-label="Wrist positioning and piano technique">
      <!-- Side-Profile Wrist & Knuckle Arch Diagram -->
      <article class="panel-card">
        <div class="panel-header">
          <div>
            <h2 class="panel-title">Wrist &amp; Knuckle Posture</h2>
            <p class="panel-subtitle">Side-profile biomechanics adapted to this voicing</p>
          </div>
          <div style="display:flex; gap:8px; flex-wrap:wrap; align-items:center;">
            <div id="postureHandTabs" class="mini-tabs" style="display:none;"></div>
            <div id="postureCompareTabs" class="mini-tabs" role="group" aria-label="Compare posture">
              <button type="button" class="mini-tab active-good" data-compare="proper">✓ Proper Form</button>
              <button type="button" class="mini-tab" data-compare="mistake">✕ Common Mistake</button>
            </div>
          </div>
        </div>

        <div id="postureDiagram"></div>

        <div id="telemetryGrid" class="telemetry-grid"></div>
      </article>

      <!-- Technique Coaching & Mistakes to Avoid -->
      <article class="panel-card">
        <div class="panel-header">
          <div>
            <h2 class="panel-title">Technique Coaching</h2>
            <p id="techniqueHandLabel" class="panel-subtitle">Right Hand Ergonomics &amp; Forearm Mechanics</p>
          </div>
        </div>

        <div id="cueList" class="cue-list"></div>

        <div class="mistakes-box">
          <h3 class="mistakes-title">⚠ Watch Out For</h3>
          <ul id="mistakesList" class="mistakes-list"></ul>
        </div>

        <div class="finger-legend" aria-label="Piano finger numbering legend">
          <span><strong>1</strong> Thumb</span>
          <span><strong>2</strong> Index</span>
          <span><strong>3</strong> Middle</span>
          <span><strong>4</strong> Ring</span>
          <span><strong>5</strong> Pinky</span>
        </div>
      </article>
    </section>

    <footer class="app-footer">
      Tap any piano key or note pill to hear it individually.
      <span class="desktop-only">
        Shortcuts: <span class="kbd">1</span>–<span class="kbd">5</span> Voicings ·
        <span class="kbd">←</span><span class="kbd">→</span> Step ·
        <span class="kbd">Space</span> Play
      </span>
    </footer>
  </main>

  <script>
(function() {{
'use strict';

{js_bundle}

if ('serviceWorker' in navigator && (location.protocol === 'https:' || location.hostname === 'localhost')) {{
  window.addEventListener('load', function() {{
    navigator.serviceWorker.register('./sw.js').catch(function() {{}});
  }});
}}

}})();
  </script>
</body>
</html>
"""

out_index = os.path.join(ROOT, 'index.html')
with open(out_index, 'w', encoding='utf-8') as f:
    f.write(html)

print(f"Built standalone single-file HTML: {out_index} ({len(html):,} bytes)")
