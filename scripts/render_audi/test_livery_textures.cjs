#!/usr/bin/env node
'use strict';

const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const sharp = require('/home/yg/Downloads/BK3_Pagina_Claude/bk3kit/node_modules/sharp');

const TEXTURES_DIR = '/tmp/bk3_blender_assets/textures';

async function loadRawRgba(filePath) {
  assert.ok(fs.existsSync(filePath), `Missing expected texture file: ${filePath}`);
  const img = sharp(filePath);
  const meta = await img.metadata();
  const { data, info } = await img.ensureAlpha().raw().toBuffer({ resolveWithObject: true });
  return { meta, data, info };
}

function scanRegion(data, width, rect, predicate) {
  let count = 0;
  for (let y = rect.y0; y < rect.y1; y++) {
    const rowOffset = y * width * 4;
    for (let x = rect.x0; x < rect.x1; x++) {
      const i = rowOffset + x * 4;
      if (predicate(data[i], data[i + 1], data[i + 2], data[i + 3])) {
        count++;
      }
    }
  }
  return count;
}

function getPixel(data, width, x, y) {
  const i = (y * width + x) * 4;
  return { r: data[i], g: data[i + 1], b: data[i + 2], a: data[i + 3] };
}

async function testSideLivery() {
  const filePath = path.join(TEXTURES_DIR, 'side_livery_4k.png');
  const { meta, data, info } = await loadRawRgba(filePath);

  assert.equal(meta.width, 4096, 'side_livery_4k.png width must be 4096');
  assert.equal(meta.height, 2048, 'side_livery_4k.png height must be 2048');
  assert.equal(meta.channels, 4, 'side_livery_4k.png must have 4 RGBA channels');
  assert.equal(meta.hasAlpha, true, 'side_livery_4k.png must have alpha channel');

  // Verify transparent background corners
  for (const [x, y] of [
    [20, 20],
    [3950, 80],
    [40, 1980],
    [3950, 1980],
  ]) {
    const px = getPixel(data, info.width, x, y);
    assert.equal(px.a, 0, `Expected transparent background at (${x}, ${y}), got alpha=${px.a}`);
  }

  // 1. Upper-left tachometer region (x: 200..1350, y: 180..1050)
  const tachRegion = { x0: 200, y0: 180, x1: 1350, y1: 1050 };
  const tachLime = scanRegion(
    data,
    info.width,
    tachRegion,
    (r, g, b, a) => a > 200 && g > 150 && g > r && g > b * 2
  );
  const tachWhite = scanRegion(
    data,
    info.width,
    tachRegion,
    (r, g, b, a) => a > 200 && r > 220 && g > 220 && b > 220
  );
  assert.ok(tachLime > 15000, `Expected lime-green tachometer pixels > 15000, got ${tachLime}`);
  assert.ok(tachWhite > 3000, `Expected white tachometer arc/needle pixels > 3000, got ${tachWhite}`);

  // 2. Mid-left BK3 + +KM +HP -CO + CADA GOTA CUENTA region (x: 180..1550, y: 980..1420)
  const bk3Region = { x0: 180, y0: 980, x1: 1550, y1: 1420 };
  const bk3OrangeRed = scanRegion(
    data,
    info.width,
    bk3Region,
    (r, g, b, a) => a > 200 && r > 200 && g >= 40 && g <= 120 && b < 80
  );
  const bk3Lime = scanRegion(
    data,
    info.width,
    bk3Region,
    (r, g, b, a) => a > 200 && g > 150 && g > r && g > b * 2
  );
  const bk3White = scanRegion(
    data,
    info.width,
    bk3Region,
    (r, g, b, a) => a > 200 && r > 220 && g > 220 && b > 220
  );
  assert.ok(bk3OrangeRed > 5000, `Expected BK3 orange-red '3' pixels > 5000, got ${bk3OrangeRed}`);
  assert.ok(bk3Lime > 4000, `Expected '+KM +HP -CO' lime pixels > 4000, got ${bk3Lime}`);
  assert.ok(bk3White > 10000, `Expected 'BK' + slogan white pixels > 10000, got ${bk3White}`);

  // 3. Lower-middle/right FRESHCAR GARAGE + speed bars region (x: 1350..3350, y: 1380..1900)
  const freshRegion = { x0: 1350, y0: 1380, x1: 3350, y1: 1900 };
  const freshWhite = scanRegion(
    data,
    info.width,
    freshRegion,
    (r, g, b, a) => a > 200 && r > 220 && g > 220 && b > 220
  );
  const freshRed = scanRegion(
    data,
    info.width,
    freshRegion,
    (r, g, b, a) => a > 200 && r > 200 && g < 100 && b < 100
  );
  const barsWhite = scanRegion(
    data,
    info.width,
    { x0: 2650, y0: 1380, x1: 3350, y1: 1900 },
    (r, g, b, a) => a > 200 && r > 220 && g > 220 && b > 220
  );
  assert.ok(freshWhite > 40000, `Expected FRESHCAR + bars white pixels > 40000, got ${freshWhite}`);
  assert.ok(freshRed > 30000, `Expected CAR + GARAGE bar red pixels > 30000, got ${freshRed}`);
  assert.ok(barsWhite > 20000, `Expected right-side slanted speed bars white pixels > 20000, got ${barsWhite}`);
}

async function testWindshieldBanner() {
  const filePath = path.join(TEXTURES_DIR, 'windshield_banner_2k.png');
  const { meta, data, info } = await loadRawRgba(filePath);

  assert.equal(meta.width, 2048, 'windshield_banner_2k.png width must be 2048');
  assert.equal(meta.height, 1024, 'windshield_banner_2k.png height must be 1024');
  assert.equal(meta.channels, 4, 'windshield_banner_2k.png must have 4 RGBA channels');
  assert.equal(meta.hasAlpha, true, 'windshield_banner_2k.png must have alpha channel');

  // Verify transparent background in open glass area
  for (const [x, y] of [
    [1024, 512],
    [1950, 950],
    [1500, 700],
  ]) {
    const px = getPixel(data, info.width, x, y);
    assert.equal(px.a, 0, `Expected transparent glass at (${x}, ${y}), got alpha=${px.a}`);
  }

  // Top centered sunstrip FRESHCAR (y: 60..240)
  const sunstripWhite = scanRegion(
    data,
    info.width,
    { x0: 350, y0: 60, x1: 1700, y1: 240 },
    (r, g, b, a) => a > 200 && r > 220 && g > 220 && b > 220
  );
  assert.ok(sunstripWhite > 15000, `Expected FRESHCAR sunstrip white pixels > 15000, got ${sunstripWhite}`);

  // Left A-pillar @FRESHCAR2019
  const pillarWhite = scanRegion(
    data,
    info.width,
    { x0: 40, y0: 260, x1: 420, y1: 960 },
    (r, g, b, a) => a > 200 && r > 220 && g > 220 && b > 220
  );
  assert.ok(pillarWhite > 3000, `Expected @FRESHCAR2019 left-side white pixels > 3000, got ${pillarWhite}`);

  // Verify '/' top-to-bottom A-pillar slope (Instagram icon at top-right, text tail down-left)
  const regionCentroidX = (y0, y1) => {
    let sumX = 0;
    let count = 0;
    for (let y = y0; y < y1; y++) {
      const rowOffset = y * info.width * 4;
      for (let x = 40; x < 420; x++) {
        const i = rowOffset + x * 4;
        if (data[i + 3] > 200 && data[i] > 220 && data[i + 1] > 220 && data[i + 2] > 220) {
          sumX += x;
          count++;
        }
      }
    }
    return { count, meanX: count > 0 ? sumX / count : null };
  };
  const topCluster = regionCentroidX(260, 420);
  const botCluster = regionCentroidX(650, 900);
  assert.ok(topCluster.count > 800, `Expected top A-pillar icon cluster > 800 px, got ${topCluster.count}`);
  assert.ok(botCluster.count > 1000, `Expected bottom A-pillar text cluster > 1000 px, got ${botCluster.count}`);
  assert.ok(
    topCluster.meanX > botCluster.meanX + 35,
    `Expected '/' A-pillar slope (top meanX ${topCluster.meanX.toFixed(1)} > bottom meanX ${botCluster.meanX.toFixed(1)} + 35)`
  );
}

async function testHoneycombGrille() {
  const filePath = path.join(TEXTURES_DIR, 'honeycomb_grille_2k.png');
  const { meta, data, info } = await loadRawRgba(filePath);

  assert.equal(meta.width, 2048, 'honeycomb_grille_2k.png width must be 2048');
  assert.equal(meta.height, 1024, 'honeycomb_grille_2k.png height must be 1024');
  assert.equal(meta.channels, 4, 'honeycomb_grille_2k.png must have 4 RGBA channels');
  assert.equal(meta.hasAlpha, true, 'honeycomb_grille_2k.png must have alpha channel');

  const fullRect = { x0: 0, y0: 0, x1: info.width, y1: info.height };
  const totalPixels = info.width * info.height;

  const transparentCells = scanRegion(data, info.width, fullRect, (_r, _g, _b, a) => a === 0);
  const opaqueMesh = scanRegion(
    data,
    info.width,
    fullRect,
    (r, g, b, a) => a > 230 && r < 70 && g < 70 && b < 75
  );

  assert.ok(
    transparentCells > totalPixels * 0.25,
    `Expected transparent hex cell holes > 25% of grille, got ${((transparentCells / totalPixels) * 100).toFixed(1)}%`
  );
  assert.ok(
    opaqueMesh > totalPixels * 0.15,
    `Expected dark metallic/matte honeycomb mesh > 15%, got ${((opaqueMesh / totalPixels) * 100).toFixed(1)}%`
  );

  // Subtle white stenciled 'quattro' near bottom center
  const quattroWhite = scanRegion(
    data,
    info.width,
    { x0: 650, y0: 740, x1: 1400, y1: 960 },
    (r, g, b, a) => a > 200 && r > 180 && g > 180 && b > 180
  );
  assert.ok(quattroWhite > 2000, `Expected 'quattro' stencil pixels > 2000, got ${quattroWhite}`);
}

async function main() {
  await testSideLivery();
  await testWindshieldBanner();
  await testHoneycombGrille();
  console.log('PASS: All BK3 & FreshCar 4K/2K livery texture assertions passed.');
}

main().catch((err) => {
  console.error('FAIL:', err.message);
  process.exit(1);
});
