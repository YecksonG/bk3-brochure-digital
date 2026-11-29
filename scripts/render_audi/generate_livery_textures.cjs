#!/usr/bin/env node
'use strict';

/**
 * Generates high-resolution UV livery and grille textures for the Audi A3 BK3 & FreshCar
 * Blender render pipeline:
 *   - side_livery_4k.png (4096x2048 RGBA, transparent background)
 *   - windshield_banner_2k.png (2048x1024 RGBA, transparent background)
 *   - honeycomb_grille_2k.png (2048x1024 RGBA, open hex cells + 'quattro' stencil)
 */

const fs = require('node:fs');
const path = require('node:path');
const sharp = require('/home/yg/Downloads/BK3_Pagina_Claude/bk3kit/node_modules/sharp');

const OUTPUT_DIR = '/tmp/bk3_blender_assets/textures';

const COLORS = {
  limeGreen: '#84cc16',
  bk3OrangeRed: '#F14825',
  freshRed: '#EF4444',
  white: '#FFFFFF',
  darkOutline: '#0B0F14',
  grilleDarkTop: '#1B1F26',
  grilleDarkMid: '#101318',
  grilleDarkBot: '#181C22',
  grilleRim: '#323842',
};

function degToRad(deg) {
  return (deg * Math.PI) / 180;
}

function polarPoint(cx, cy, radius, angleDeg) {
  const rad = degToRad(angleDeg);
  return {
    x: cx + radius * Math.cos(rad),
    y: cy + radius * Math.sin(rad),
  };
}

function annularSectorPath(cx, cy, rInner, rOuter, startDeg, endDeg) {
  const p1 = polarPoint(cx, cy, rOuter, startDeg);
  const p2 = polarPoint(cx, cy, rOuter, endDeg);
  const p3 = polarPoint(cx, cy, rInner, endDeg);
  const p4 = polarPoint(cx, cy, rInner, startDeg);
  const largeArc = Math.abs(endDeg - startDeg) > 180 ? 1 : 0;

  return [
    `M ${p1.x.toFixed(2)} ${p1.y.toFixed(2)}`,
    `A ${rOuter} ${rOuter} 0 ${largeArc} 1 ${p2.x.toFixed(2)} ${p2.y.toFixed(2)}`,
    `L ${p3.x.toFixed(2)} ${p3.y.toFixed(2)}`,
    `A ${rInner} ${rInner} 0 ${largeArc} 0 ${p4.x.toFixed(2)} ${p4.y.toFixed(2)}`,
    'Z',
  ].join(' ');
}

function buildTachometerGroup() {
  // Positioned in upper-left rear window / C-pillar region: x 200..1350, y 180..1050
  const cx = 740;
  const cy = 740;
  const rInner = 278;
  const rOuter = 478;

  const parts = [];

  // Dynamic lime-green speed flares on upper-left outer rim (matching official BK3 mark)
  const flareSpecs = [
    { start: -158, tipAngle: -163, rTip: 528, width: 22 },
    { start: -136, tipAngle: -142, rTip: 534, width: 26 },
    { start: -112, tipAngle: -119, rTip: 538, width: 30 },
  ];
  for (const f of flareSpecs) {
    const a0 = polarPoint(cx, cy, rOuter - 10, f.start);
    const a1 = polarPoint(cx, cy, rOuter - 10, f.start + f.width * 0.45);
    const tip = polarPoint(cx, cy, f.rTip, f.tipAngle);
    parts.push(
      `<path d="M ${a0.x.toFixed(1)} ${a0.y.toFixed(1)} L ${tip.x.toFixed(1)} ${tip.y.toFixed(1)} L ${a1.x.toFixed(1)} ${a1.y.toFixed(1)} Z" fill="${COLORS.limeGreen}" stroke="${COLORS.darkOutline}" stroke-width="3"/>`
    );
  }

  // Inner lime-green sweep ring
  const innerRing = annularSectorPath(cx, cy, 246, 266, -165, 16);
  parts.push(
    `<path d="${innerRing}" fill="${COLORS.limeGreen}" stroke="${COLORS.darkOutline}" stroke-width="3"/>`
  );

  // Left-to-top outlined tachometer segments (-162 deg to -76 deg)
  const leftSegments = [
    [-162, -150],
    [-145, -133],
    [-128, -115],
    [-110, -96],
    [-91, -76],
  ];
  for (const [s, e] of leftSegments) {
    const segPath = annularSectorPath(cx, cy, rInner, rOuter - 20, s, e);
    parts.push(
      `<path d="${segPath}" fill="#14181E" fill-opacity="0.72" stroke="${COLORS.white}" stroke-width="7" stroke-linejoin="round"/>`
    );
  }

  // Upper-right solid lime-green radial tachometer wedges (-70 deg to +17 deg)
  const greenWedges = [
    [-70, -51],
    [-46, -26],
    [-21, -2],
    [3, 17],
  ];
  for (const [s, e] of greenWedges) {
    const wedgePath = annularSectorPath(cx, cy, rInner, rOuter, s, e);
    parts.push(
      `<path d="${wedgePath}" fill="${COLORS.limeGreen}" stroke="${COLORS.darkOutline}" stroke-width="6" stroke-linejoin="round"/>`
    );
  }

  // White outer dashed perimeter arc
  const dashStart = polarPoint(cx, cy, rOuter + 18, -162);
  const dashEnd = polarPoint(cx, cy, rOuter + 18, 17);
  parts.push(
    `<path d="M ${dashStart.x.toFixed(2)} ${dashStart.y.toFixed(2)} A ${rOuter + 18} ${rOuter + 18} 0 1 1 ${dashEnd.x.toFixed(2)} ${dashEnd.y.toFixed(2)}" fill="none" stroke="${COLORS.white}" stroke-width="14" stroke-dasharray="38 18" stroke-linecap="butt"/>`
  );

  // Crisp white speedometer needle pointing upper-right (-28 deg)
  const needleAngle = -28;
  const baseLeft = polarPoint(cx, cy, 165, needleAngle - 5.5);
  const baseRight = polarPoint(cx, cy, 165, needleAngle + 5.5);
  const tipRight = polarPoint(cx, cy, rOuter + 24, needleAngle + 0.6);
  const tipLeft = polarPoint(cx, cy, rOuter + 24, needleAngle - 0.6);

  parts.push(
    `<polygon points="${baseLeft.x.toFixed(1)},${baseLeft.y.toFixed(1)} ${tipLeft.x.toFixed(1)},${tipLeft.y.toFixed(1)} ${tipRight.x.toFixed(1)},${tipRight.y.toFixed(1)} ${baseRight.x.toFixed(1)},${baseRight.y.toFixed(1)}" fill="${COLORS.white}" stroke="${COLORS.darkOutline}" stroke-width="5" stroke-linejoin="round"/>`
  );

  return `<g id="tachometer-dial">\n  ${parts.join('\n  ')}\n</g>`;
}

function buildBk3EmblemGroup() {
  // Mid-left region: x 180..1550, y 980..1420
  // Angular italic geometric BK3 paths matching BK3_solo_nombre_negativo_transparente.png
  const bPath =
    'M 40,8 L 154,8 L 178,34 L 166,80 L 144,92 L 164,106 L 150,156 L 122,174 L 10,174 L 54,8 Z ' +
    'M 78,36 L 68,74 L 122,74 L 130,44 L 122,36 Z ' +
    'M 60,104 L 48,146 L 108,146 L 118,114 L 108,104 Z';

  const kPath =
    'M 196,8 L 240,8 L 222,78 L 284,8 L 336,8 L 266,86 L 312,174 L 262,174 L 228,106 L 210,126 L 198,174 L 154,174 Z';

  // Signature notched angular italic '3' matching official BK3 mark
  const threePath =
    'M 340,8 L 490,8 L 482,42 L 474,88 L 456,101 L 472,115 L 444,174 L 312,174 L 324,132 L 380,132 L 376,144 L 414,144 L 424,116 L 372,116 L 382,84 L 434,84 L 442,46 L 398,46 L 386,70 L 336,70 L 354,34 Z';

  const emblemScale = 1.16;
  const tx = 205;
  const ty = 1048;

  return `
<g id="bk3-emblem-and-slogan">
  <g transform="translate(${tx}, ${ty}) scale(${emblemScale})">
    <!-- Lime-green 3D drop offset matching official BK3 mark -->
    <g transform="translate(10, 10)" fill="${COLORS.limeGreen}">
      <path d="${bPath}" fill-rule="evenodd"/>
      <path d="${kPath}"/>
      <path d="${threePath}"/>
    </g>
    <!-- BK in crisp white with dark border -->
    <g fill="${COLORS.white}" stroke="${COLORS.darkOutline}" stroke-width="5" stroke-linejoin="round" paint-order="stroke">
      <path d="${bPath}" fill-rule="evenodd"/>
      <path d="${kPath}"/>
    </g>
    <!-- 3 in official BK3 orange-red (#F14825) with crisp white outline -->
    <path d="${threePath}" fill="${COLORS.bk3OrangeRed}" stroke="${COLORS.white}" stroke-width="5" stroke-linejoin="round" paint-order="stroke"/>
  </g>

  <!-- +KM +HP -CO and CADA GOTA CUENTA -->
  <text x="820" y="1172"
        font-family="Nimbus Sans Narrow, Liberation Sans, sans-serif"
        font-weight="700"
        font-size="108"
        letter-spacing="3"
        fill="${COLORS.limeGreen}"
        stroke="${COLORS.darkOutline}"
        stroke-width="5"
        paint-order="stroke">+KM +HP -CO</text>

  <text x="826" y="1248"
        font-family="Nimbus Sans Narrow, Liberation Sans, sans-serif"
        font-weight="700"
        font-size="56"
        letter-spacing="4"
        fill="${COLORS.white}"
        stroke="${COLORS.darkOutline}"
        stroke-width="3"
        paint-order="stroke">CADA GOTA CUENTA</text>
</g>`;
}

function buildFreshCarRockerGroup() {
  // Lower-middle/right region: x 1350..3350, y 1380..1900
  const ticks = [];
  for (let i = 0; i < 15; i++) {
    const xBase = 1405 + i * 35;
    const yTop = 1712;
    const yBot = 1770;
    const slant = 20;
    ticks.push(
      `<polygon points="${xBase + slant},${yTop} ${xBase + slant + 13},${yTop} ${xBase + 13},${yBot} ${xBase},${yBot}" fill="${COLORS.freshRed}"/>`
    );
  }

  // 5 thick white forward-slanted speed bars (|||||) on the right (x: 2645..3251)
  const speedBars = [];
  const barTopY = 1445;
  const barBotY = 1770;
  const barSlant = 76;
  const barWidth = 74;
  const barPitch = 114;
  for (let i = 0; i < 5; i++) {
    const xBot = 2645 + i * barPitch;
    const xTop = xBot + barSlant;
    speedBars.push(
      `<polygon points="${xTop},${barTopY} ${xTop + barWidth},${barTopY} ${xBot + barWidth},${barBotY} ${xBot},${barBotY}" fill="${COLORS.white}" stroke="${COLORS.darkOutline}" stroke-width="4" stroke-linejoin="round"/>`
    );
  }

  return `
<g id="freshcar-garage-rocker">
  <!-- Condensed FRESHCAR motorsport lettering -->
  <g transform="translate(1395, 1692) scale(0.95, 1.08)">
    <text x="0" y="0"
          font-family="Nimbus Sans Narrow, Liberation Sans, sans-serif"
          font-weight="700"
          font-size="238"
          letter-spacing="-4"
          stroke="${COLORS.darkOutline}"
          stroke-width="6"
          paint-order="stroke">
      <tspan fill="${COLORS.white}">FRESH</tspan><tspan fill="${COLORS.freshRed}">CAR</tspan>
    </text>
  </g>

  <!-- Diagonal red ticks under FRESH -->
  ${ticks.join('\n  ')}

  <!-- Red GARAGE bar aligned under CAR -->
  <rect x="1950" y="1712" width="600" height="58" rx="3" fill="${COLORS.freshRed}"/>
  <text x="2250" y="1757"
        text-anchor="middle"
        font-family="Nimbus Sans, Liberation Sans, sans-serif"
        font-weight="700"
        font-size="44"
        letter-spacing="26"
        fill="${COLORS.white}">GARAGE</text>

  <!-- 5 thick forward-slanted speed bars -->
  ${speedBars.join('\n  ')}

  <!-- Subtle crisp red/white lower pinstripe accent -->
  <polygon points="1408,1810 3275,1810 3267,1822 1400,1822" fill="${COLORS.white}"/>
  <polygon points="1398,1828 3265,1828 3255,1842 1388,1842" fill="${COLORS.freshRed}"/>
</g>`;
}

function buildSideLiverySvg() {
  return `<?xml version="1.0" encoding="UTF-8"?>
<svg xmlns="http://www.w3.org/2000/svg" width="4096" height="2048" viewBox="0 0 4096 2048">
  ${buildTachometerGroup()}
  ${buildBk3EmblemGroup()}
  ${buildFreshCarRockerGroup()}
</svg>`;
}

function buildWindshieldBannerSvg() {
  // 2048x1024 RGBA, transparent background
  // Top centered sunstrip FRESHCAR (y: 60..240)
  // Left side @FRESHCAR2019 along right A-pillar when viewed from front
  const sunstripTicks = [];
  for (let i = 0; i < 16; i++) {
    const x = 640 + i * 24;
    sunstripTicks.push(
      `<polygon points="${x + 10},196 ${x + 18},196 ${x + 8},224 ${x},224" fill="${COLORS.white}"/>`
    );
  }

  return `<?xml version="1.0" encoding="UTF-8"?>
<svg xmlns="http://www.w3.org/2000/svg" width="2048" height="1024" viewBox="0 0 2048 1024">
  <!-- Top centered sunstrip FRESHCAR -->
  <g id="windshield-sunstrip">
    <g transform="translate(1024, 184) scale(1.18, 0.92)">
      <text x="0" y="0"
            text-anchor="middle"
            font-family="Nimbus Sans Narrow, Liberation Sans, sans-serif"
            font-weight="700"
            font-size="136"
            letter-spacing="6"
            fill="${COLORS.white}">FRESHCAR</text>
    </g>
    ${sunstripTicks.join('\n    ')}
    <rect x="1038" y="196" width="372" height="28" rx="3" fill="${COLORS.white}"/>
  </g>

  <!-- Right A-pillar (left side when viewed from front) @FRESHCAR2019:
       Reads top-to-bottom down the '/' A-pillar slope with icon at top and letter tops inward -->
  <g id="windshield-apillar-handle" transform="translate(220, 610) rotate(102)">
    <!-- Minimalist Instagram rounded-square glyph -->
    <g transform="translate(-286, -24)">
      <rect x="0" y="0" width="44" height="44" rx="11" fill="none" stroke="${COLORS.white}" stroke-width="5"/>
      <circle cx="22" cy="22" r="10.5" fill="none" stroke="${COLORS.white}" stroke-width="5"/>
      <circle cx="33" cy="11" r="3" fill="${COLORS.white}"/>
    </g>
    <text x="-218" y="14"
          font-family="Nimbus Sans Narrow, Liberation Sans, sans-serif"
          font-weight="700"
          font-size="52"
          letter-spacing="3"
          fill="${COLORS.white}">@FRESHCAR2019</text>
  </g>
</svg>`;
}

function buildHoneycombGrilleSvg() {
  // 2048x1024 RGBA: dark metallic/matte black hex mesh with alpha=0 inside hex holes
  // and subtle white/silver stenciled 'quattro' near bottom center.
  const W = 2048;
  const H = 1024;

  const hexRadius = 46;
  const holeRadius = 36.5;
  const dx = Math.sqrt(3) * hexRadius;
  const dy = 1.5 * hexRadius;

  const holePaths = [];
  const rimPaths = [];

  const cols = Math.ceil(W / dx) + 2;
  const rows = Math.ceil(H / dy) + 2;

  for (let row = -1; row < rows; row++) {
    const cy = row * dy;
    const xOffset = (row & 1) !== 0 ? dx * 0.5 : 0;

    for (let col = -1; col < cols; col++) {
      const cx = col * dx + xOffset;
      const pts = [];
      for (let k = 0; k < 6; k++) {
        const angle = degToRad(60 * k - 30);
        const px = cx + holeRadius * Math.cos(angle);
        const py = cy + holeRadius * Math.sin(angle);
        pts.push(`${px.toFixed(1)},${py.toFixed(1)}`);
      }
      holePaths.push(`M ${pts.join(' L ')} Z`);
      rimPaths.push(`<polygon points="${pts.join(' ')}" fill="none" stroke="${COLORS.grilleRim}" stroke-width="2.5"/>`);
    }
  }

  const meshPathData = `M 0,0 H ${W} V ${H} H 0 Z ${holePaths.join(' ')}`;

  return `<?xml version="1.0" encoding="UTF-8"?>
<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}">
  <defs>
    <linearGradient id="grilleMetal" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0%" stop-color="${COLORS.grilleDarkTop}"/>
      <stop offset="50%" stop-color="${COLORS.grilleDarkMid}"/>
      <stop offset="100%" stop-color="${COLORS.grilleDarkBot}"/>
    </linearGradient>
    <linearGradient id="quattroSheen" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0%" stop-color="#F3F4F6"/>
      <stop offset="55%" stop-color="#D1D5DB"/>
      <stop offset="100%" stop-color="#9CA3AF"/>
    </linearGradient>
  </defs>

  <!-- Hexagonal mesh body with transparent alpha=0 cell openings -->
  <path d="${meshPathData}" fill="url(#grilleMetal)" fill-rule="evenodd"/>

  <!-- Subtle beveled rim around each hex cell -->
  <g opacity="0.65">
    ${rimPaths.join('\n    ')}
  </g>

  <!-- Sleek lower grille reinforcement bar & stenciled 'quattro' lettering (Audi RS style) -->
  <g id="quattro-stencil">
    <polygon points="690,788 1358,788 1340,886 708,886" fill="#101216" stroke="#2C323B" stroke-width="3"/>
    <text x="1024" y="861"
          text-anchor="middle"
          font-family="Liberation Sans, Nimbus Sans, sans-serif"
          font-weight="700"
          font-size="90"
          letter-spacing="12"
          fill="url(#quattroSheen)">quattro</text>
  </g>
</svg>`;
}

async function renderSvgToPng(svgString, outPath, expectedWidth, expectedHeight) {
  await sharp(Buffer.from(svgString, 'utf8'), { density: 72 })
    .resize(expectedWidth, expectedHeight, { fit: 'fill' })
    .ensureAlpha()
    .png({ compressionLevel: 6 })
    .toFile(outPath);
}

async function generateAllTextures(outputDir = OUTPUT_DIR) {
  fs.mkdirSync(outputDir, { recursive: true });

  const targets = [
    {
      name: 'side_livery_4k.png',
      width: 4096,
      height: 2048,
      svg: buildSideLiverySvg(),
    },
    {
      name: 'windshield_banner_2k.png',
      width: 2048,
      height: 1024,
      svg: buildWindshieldBannerSvg(),
    },
    {
      name: 'honeycomb_grille_2k.png',
      width: 2048,
      height: 1024,
      svg: buildHoneycombGrilleSvg(),
    },
  ];

  for (const target of targets) {
    const outPath = path.join(outputDir, target.name);
    await renderSvgToPng(target.svg, outPath, target.width, target.height);
    console.log(`Generated ${outPath} (${target.width}x${target.height})`);
  }
}

if (require.main === module) {
  generateAllTextures().catch((err) => {
    console.error('Failed to generate livery textures:', err);
    process.exit(1);
  });
}

module.exports = {
  OUTPUT_DIR,
  generateAllTextures,
  buildSideLiverySvg,
  buildWindshieldBannerSvg,
  buildHoneycombGrilleSvg,
};
