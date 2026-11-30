const fs = require('fs');
const path = require('path');

const ROOT = path.resolve(__dirname, '..');
const KIT_OUT = '/home/yg/Downloads/BK3_Pagina_Claude/bk3kit/out/pages_webp';
const TARGET = path.join(ROOT, 'assets/pages_webp');

if (!fs.existsSync(KIT_OUT)) {
  console.error('No se encontró el directorio de salida de bk3kit:', KIT_OUT);
  process.exit(1);
}

const files = fs.readdirSync(KIT_OUT);
let synced = 0;

for (const file of files) {
  // NUNCA sobreescribir Pliego 1 desde bk3kit
  if (file === 'page-catalogo.webp' || file === 'page-manifiesto.webp') {
    continue;
  }
  if (!file.endsWith('.webp')) continue;

  const src = path.join(KIT_OUT, file);
  const match = file.match(/^page-(.+)-([12])\.webp$/);
  const destName = match ? `page-${match[1]}-0${match[2]}.webp` : file;
  fs.copyFileSync(src, path.join(TARGET, destName));
  synced++;
}

// Actualizar cache-buster en index.html
const indexHtmlPath = path.join(ROOT, 'index.html');
if (fs.existsSync(indexHtmlPath)) {
  let html = fs.readFileSync(indexHtmlPath, 'utf8');
  const t = Date.now();
  html = html.replace(/page-(.+?)\.webp\?v=[^"'\s>]+/g, (match, p1) => `page-${p1}.webp?v=${t}`);
  fs.writeFileSync(indexHtmlPath, html);
  console.log(`✓ Cache-buster actualizado en index.html (v=${t})`);
}

console.log(`✓ Sincronizados con éxito ${synced} archivos de páginas hacia assets/pages_webp/`);
