// ============================================================================
// Side-Profile Wrist, Knuckle Arch & Forearm Posture Visualizer
// ============================================================================

export function renderPostureDiagram(container, technique, compareMode = 'proper') {
  if (!technique) {
    container.innerHTML = '';
    return;
  }

  const isProper = compareMode === 'proper';
  const isRight = technique.hand === 'right';
  const accent = isProper
    ? (isRight ? '#38bdf8' : '#f59e0b')
    : '#f43f5e';
  const accentSoft = isProper
    ? (isRight ? 'rgba(56, 189, 248, 0.18)' : 'rgba(245, 158, 11, 0.18)')
    : 'rgba(244, 63, 94, 0.18)';
  const statusColor = isProper ? '#34d399' : '#fb7185';

  // Side-profile geometry (Piano keys on LEFT, Pianist's forearm extending to RIGHT)
  // Keybed top surface at y = 174
  const keySurfaceY = 174;

  // Compute dynamic horizontal shift (leftward = deeper toward fallboard)
  const shiftX = isProper
    ? (technique.depthMode === 'inward' ? -36 : technique.depthMode === 'balanced' ? -14 : 0)
    : 14; // Mistake: staying too far back on the edge of keys!

  // Key contact point
  const playBlack = technique.depthMode === 'inward' || technique.depthMode === 'balanced';
  const tipX = isProper
    ? (playBlack ? 156 : 196)
    : (playBlack ? 168 : 206);
  const tipY = playBlack ? 150 : 172;

  // Knuckle bridge (MCP) & Wrist coordinates
  let dipX, dipY, pipX, pipY, mcpX, mcpY, wristX, wristY, forearmX, forearmY;

  if (isProper) {
    const isWide = technique.reachCategory === 'wide' || technique.reachCategory === 'extended';
    dipX = tipX + 12;
    dipY = tipY - (isWide ? 18 : 24);
    pipX = tipX + (isWide ? 42 : 34);
    pipY = tipY - (isWide ? 42 : 52);
    mcpX = 282 + shiftX;
    mcpY = isWide ? 112 : 104;
    wristX = 368 + shiftX;
    wristY = technique.wristHeight === 'buoyant' ? 124 : 132;
    forearmX = 528;
    forearmY = wristY + 6;
  } else {
    // Mistake: collapsed wrist below keybed + buckled fingertip or flat knuckle bridge
    dipX = tipX + 20;
    dipY = tipY - 6; // collapsed/buckled nail joint!
    pipX = tipX + 52;
    pipY = tipY - 22;
    mcpX = 304;
    mcpY = 136; // flat collapsed knuckle bridge!
    wristX = 382;
    wristY = 186; // dropped wrist BELOW keybed!
    forearmX = 528;
    forearmY = 166;
  }

  // Build fleshy upper and lower contour of forearm -> hand -> finger
  const topContour = `
    M ${forearmX} ${forearmY - 24}
    C 455 ${forearmY - 22}, ${wristX + 32} ${wristY - 18}, ${wristX} ${wristY - 16}
    C ${wristX - 30} ${wristY - 16}, ${mcpX + 28} ${mcpY - 16}, ${mcpX} ${mcpY - 10}
    C ${mcpX - 24} ${mcpY - 6}, ${pipX + 10} ${pipY - 10}, ${pipX} ${pipY - 7}
    C ${pipX - 14} ${pipY - 2}, ${dipX + 4} ${dipY - 6}, ${dipX} ${dipY - 4}
    C ${dipX - 8} ${dipY + 4}, ${tipX - 6} ${tipY - 10}, ${tipX} ${tipY}
  `;

  const bottomContour = `
    C ${tipX + 10} ${tipY + 2}, ${dipX + 10} ${dipY + 12}, ${pipX + 6} ${pipY + 12}
    C ${pipX + 22} ${pipY + 14}, ${mcpX - 16} ${mcpY + 24}, ${mcpX + 8} ${mcpY + 26}
    C ${mcpX + 36} ${mcpY + 28}, ${wristX - 24} ${wristY + 18}, ${wristX} ${wristY + 16}
    C ${wristX + 34} ${wristY + 16}, 455 ${forearmY + 22}, ${forearmX} ${forearmY + 24}
  `;

  // Secondary thumb silhouette (curved gently beneath/alongside)
  const thumbTipX = isProper ? (technique.thumbOnBlack ? 168 : 226 + shiftX * 0.4) : 244;
  const thumbTipY = isProper ? (technique.thumbOnBlack ? 152 : 172) : 186;
  const thumbPath = `M ${wristX - 26} ${wristY + 12} Q ${mcpX - 6} ${mcpY + 38} ${thumbTipX} ${thumbTipY}`;

  const mistakeHeadline = technique.thumbOnBlack || technique.pinkyOnBlack
    ? 'Dropped Wrist & Reaching Back'
    : technique.reachCategory === 'wide' || technique.reachCategory === 'extended'
      ? 'Locked Arch & Sunken Wrist'
      : 'Collapsed Wrist & Buckled Joint';

  const properHeadline = technique.depthMode === 'inward'
    ? 'Inward Shift · Level Buoyant Wrist'
    : technique.depthMode === 'balanced'
      ? 'Natural Topography · Domed Bridge'
      : 'Neutral Wrist · Firm C-Curve Arch';

  container.innerHTML = `
    <svg viewBox="0 0 540 242" width="540" height="242" style="aspect-ratio: 540 / 242;" class="posture-svg" role="img" aria-label="Side profile wrist and hand posture diagram">
      <defs>
        <linearGradient id="armGrad-${compareMode}" x1="0" y1="0" x2="1" y2="0">
          <stop offset="0%" stop-color="${accent}" stop-opacity="0.34"/>
          <stop offset="100%" stop-color="${accent}" stop-opacity="0.10"/>
        </linearGradient>
        <marker id="arrow-${compareMode}" viewBox="0 0 10 10" refX="7" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse">
          <path d="M 0 1 L 8 5 L 0 9 z" fill="${statusColor}"/>
        </marker>
      </defs>

      <!-- Subtle grid backdrop -->
      <rect x="0" y="0" width="540" height="242" rx="12" fill="rgba(15, 23, 42, 0.55)"/>

      <!-- Piano Case / Fallboard (left side) -->
      <rect x="18" y="64" width="38" height="148" rx="4" fill="#1e222b" stroke="#334155" stroke-width="1.2"/>
      <text x="37" y="142" text-anchor="middle" fill="#64748b" font-size="9" font-weight="700" transform="rotate(-90 37 142)" letter-spacing="1.2">FALLBOARD</text>

      <!-- Piano Keybed Base -->
      <rect x="56" y="196" width="214" height="16" rx="3" fill="#1e222b" stroke="#334155" stroke-width="1"/>

      <!-- White Key Cross-Section -->
      <rect x="56" y="${keySurfaceY}" width="194" height="22" rx="3" fill="#f1eee8" stroke="#cbd5e1" stroke-width="1"/>
      <!-- Black Key Cross-Section -->
      <path d="M 56 150 L 174 150 L 180 174 L 56 174 Z" fill="#17191f" stroke="#475569" stroke-width="1"/>
      <text x="112" y="165" text-anchor="middle" fill="#94a3b8" font-size="9" font-weight="600">BLACK KEY</text>
      <text x="214" y="188" text-anchor="middle" fill="#475569" font-size="9" font-weight="700">WHITE KEY</text>

      <!-- Neutral Wrist Reference Plane -->
      <line x1="56" y1="132" x2="520" y2="132" stroke="#64748b" stroke-width="1" stroke-dasharray="5 5" opacity="0.55"/>
      <text x="516" y="126" text-anchor="end" fill="#64748b" font-size="9" font-weight="600">NEUTRAL WRIST AXIS</text>

      <!-- Keybed Floor Reference Line -->
      <line x1="252" y1="${keySurfaceY}" x2="520" y2="${keySurfaceY}" stroke="#475569" stroke-width="1" stroke-dasharray="3 4" opacity="0.45"/>

      <!-- Thumb / Outer finger secondary hint -->
      <path d="${thumbPath}" fill="none" stroke="${accent}" stroke-width="7" stroke-linecap="round" opacity="0.22"/>
      <path d="${thumbPath}" fill="none" stroke="${accent}" stroke-width="1.4" stroke-dasharray="3 3" opacity="0.65"/>

      <!-- Forearm + Hand + Finger Side Profile Silhouette -->
      <path d="${topContour} ${bottomContour} Z" fill="url(#armGrad-${compareMode})" stroke="${accent}" stroke-width="2.2" stroke-linejoin="round"/>

      <!-- Skeletal Biomechanical Axis Overlay (Forearm -> Wrist -> MCP -> PIP -> DIP -> Tip) -->
      <polyline
        points="${forearmX - 18},${forearmY} ${wristX},${wristY} ${mcpX},${mcpY} ${pipX},${pipY} ${dipX},${dipY} ${tipX},${tipY}"
        fill="none"
        stroke="${statusColor}"
        stroke-width="2"
        stroke-dasharray="${isProper ? 'none' : '4 3'}"
        opacity="0.92"
      />

      <!-- Joint Nodes -->
      <circle cx="${wristX}" cy="${wristY}" r="5.5" fill="#0f172a" stroke="${statusColor}" stroke-width="2.2"/>
      <circle cx="${mcpX}" cy="${mcpY}" r="5" fill="#0f172a" stroke="${statusColor}" stroke-width="2.2"/>
      <circle cx="${pipX}" cy="${pipY}" r="3.5" fill="${statusColor}"/>
      <circle cx="${dipX}" cy="${dipY}" r="3.5" fill="${statusColor}"/>
      <circle cx="${tipX}" cy="${tipY}" r="4.5" fill="${statusColor}"/>

      <!-- Arm Weight Transfer Arrow (Proper) OR Strain Warning Indicator (Mistake) -->
      ${isProper ? `
        <line x1="${mcpX}" y1="${mcpY - 38}" x2="${mcpX}" y2="${mcpY - 14}" stroke="${statusColor}" stroke-width="2" marker-end="url(#arrow-proper)"/>
        <text x="${mcpX}" y="${mcpY - 44}" text-anchor="middle" fill="${statusColor}" font-size="9.5" font-weight="700">ARM WEIGHT</text>

        ${technique.depthMode === 'inward' ? `
          <line x1="${wristX + 26}" y1="${wristY - 34}" x2="${wristX - 14}" y2="${wristY - 34}" stroke="${accent}" stroke-width="2" marker-end="url(#arrow-proper)"/>
          <text x="${wristX + 6}" y="${wristY - 41}" text-anchor="middle" fill="${accent}" font-size="9" font-weight="700">SHIFT IN ~2.5cm</text>
        ` : ''}
      ` : `
        <circle cx="${wristX}" cy="${wristY}" r="14" fill="rgba(244, 63, 94, 0.22)" stroke="#fb7185" stroke-width="1.5" stroke-dasharray="3 2"/>
        <text x="${wristX}" y="${wristY + 26}" text-anchor="middle" fill="#fb7185" font-size="9.5" font-weight="700">DROPPED WRIST (STRAIN)</text>
        <line x1="${dipX}" y1="${dipY - 28}" x2="${dipX}" y2="${dipY - 6}" stroke="#fb7185" stroke-width="1.2" stroke-dasharray="2 2"/>
        <text x="${dipX}" y="${dipY - 33}" text-anchor="middle" fill="#fb7185" font-size="9" font-weight="700">BUCKLED JOINT</text>
      `}

      <!-- Joint Callout Labels -->
      <text x="${mcpX}" y="${mcpY + 20}" text-anchor="middle" fill="#e2e8f0" font-size="9" font-weight="700">MCP Bridge</text>
      ${isProper ? `<text x="${wristX}" y="${wristY + 27}" text-anchor="middle" fill="#e2e8f0" font-size="9" font-weight="700">Supple Wrist</text>` : ''}

      <!-- Status Banner Pill (Top Left) -->
      <rect x="66" y="14" width="248" height="26" rx="13" fill="${accentSoft}" stroke="${statusColor}" stroke-width="1"/>
      <circle cx="81" cy="27" r="4" fill="${statusColor}"/>
      <text x="92" y="30.5" fill="#f8fafc" font-size="10.5" font-weight="700">${isProper ? properHeadline : mistakeHeadline}</text>
    </svg>
  `;
}
