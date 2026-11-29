const fs = require('fs');
const path = require('path');

const CONTENT_PATH = '/home/yg/Downloads/BK3_Pagina_Claude/bk3kit/content/contenido.json';
const PLIEGO1_PATH = '/home/yg/BK3_Brochure_Digital/compile_pliego1_fase2.cjs';
const INDEX_PATH = '/home/yg/BK3_Brochure_Digital/index.html';

const d = JSON.parse(fs.readFileSync(CONTENT_PATH, 'utf8'));
const pliego1Src = fs.existsSync(PLIEGO1_PATH) ? fs.readFileSync(PLIEGO1_PATH, 'utf8') : '';
const indexSrc = fs.readFileSync(INDEX_PATH, 'utf8');

const results = [];
function check(id, desc, ok, detail = '') {
  results.push({ id, desc, ok, detail });
  console.log(`${ok ? '✓ PASS' : '✗ FAIL'} [${id}] ${desc}${!ok && detail ? ' -> ' + detail : ''}`);
}

const allJsonText = JSON.stringify(d.paginas);

// 1. Términos prohibidos globalmente (plomo, ferroceno, ésteres)
const forbiddenTerms = [
  { name: 'plomo', regex: /plomo/i },
  { name: 'ferroceno', regex: /ferroceno/i },
  { name: 'ésteres/esteres', regex: /[eé]ster(es)?/i }
];
for (const term of forbiddenTerms) {
  const inJson = term.regex.test(allJsonText);
  const inP1 = term.regex.test(pliego1Src);
  check(`GLB-${term.name.toUpperCase()}`, `Cero mención de "${term.name}" en contenido.json y Pliego 1`, !inJson && !inP1, `inJson=${inJson}, inPliego1=${inP1}`);
}

// 2. Números de octanaje distintos a +10 (+9, +20, +14, +28)
const badOctanes = /\+(9|14|20|28)\b/g;
const jsonBadOct = allJsonText.match(badOctanes) || [];
const p1BadOct = pliego1Src.match(badOctanes) || [];
check('OCT-01', 'Ningún número de octanaje distinto a +10 en contenido.json ni Pliego 1', jsonBadOct.length === 0 && p1BadOct.length === 0, `json=${JSON.stringify(jsonBadOct)}, pliego1=${JSON.stringify(p1BadOct)}`);

// 3. Manifiesto Página 03 sin gráfica y con Base Química + Seguridad Operativa
check('MAN-01', 'Script compile_pliego1_fase2.cjs existe', fs.existsSync(PLIEGO1_PATH));
check('MAN-02', 'Manifiesto Pág 03 sin gráfica/osciloscopio SVG', pliego1Src.length > 0 && !/<svg/i.test(pliego1Src) && !/osciloscopio|curva de presi/i.test(pliego1Src));
check('MAN-03', 'Manifiesto Pág 03 incluye Base Química (Alcohol Estearílico, Alcoholes Grasos, n-Propanol, n-Propil Acetato)', /alcohol estear[ií]lico/i.test(pliego1Src) && /alcoholes grasos/i.test(pliego1Src) && /n-propanol/i.test(pliego1Src) && /n-propil acetato/i.test(pliego1Src));
check('MAN-04', 'Manifiesto Pág 03 incluye Seguridad Operativa y aplicación antes o después de surtir', /seguridad operativa/i.test(pliego1Src) && /antes o despu[eé]s/i.test(pliego1Src));
check('MAN-05', 'Manifiesto Pág 03 indica elevación a partir de +10 octanos', /a partir de \+?10/i.test(pliego1Src));

// 4. Hojas individuales sin Base Química, Modo de uso ni Seguridad Operativa (máx 2 specs)
const productPages = ['moto-1', 'clasico-1', 'racing-1', 'cetane-1', 'marine-1'];
for (const pid of productPages) {
  const specs = d.paginas[pid]?.hero?.specs || [];
  const keys = specs.map(s => s.k);
  const badKey = keys.find(k => /base|qu[ií]mica|seguridad|modo|pr[aá]ctica/i.test(k));
  check(`SPC-${pid}`, `${pid}: specs reducido a 2 celdas sin Base Química/Seguridad/Modo`, specs.length === 2 && !badKey, `len=${specs.length}, keys=${JSON.stringify(keys)}`);
}

// 5. BK3 Moto
const moto1Str = JSON.stringify(d.paginas['moto-1']);
const moto2Str = JSON.stringify(d.paginas['moto-2']);
check('MOT-01', 'BK3 Moto especifica Baja Compresión y 110cc - 200cc', /baja compresi[oó]n/i.test(moto1Str) && /110cc.*200cc/i.test(moto1Str));
check('MOT-02', 'BK3 Moto sin alta compresión, alto rendimiento, altas revoluciones, máxima estabilidad ni alta cilindrada', !/(alta compresi[oó]n|alto rendimiento|altas revoluciones|m[aá]xima estabilidad|alta cilindrada|multicil[ií]ndric)/i.test(moto1Str + moto2Str));
check('MOT-03', 'BK3 Moto separa Punto 03 (Potencia) y Punto 04 (Aceleración)', /potencia/i.test(d.paginas['moto-1'].items[2].titulo) && /aceleraci[oó]n/i.test(d.paginas['moto-2'].items[0].titulo));

// 6. BK3 Clásico
const clasico1Str = JSON.stringify(d.paginas['clasico-1']);
const clasico2Str = JSON.stringify(d.paginas['clasico-2']);
check('CLA-01', 'BK3 Clásico título: Elevador de octanaje y optimizador de combustible', /elevador de octanaje/i.test(d.paginas['clasico-1'].titulo1) && /optimizador de combustible/i.test(d.paginas['clasico-1'].titulo2));
check('CLA-02', 'BK3 Clásico incluye multicilíndrico, evitando detonación y evitando gasolina al aceite', /multicil[ií]ndric/i.test(clasico1Str + clasico2Str) && /detonaci[oó]n/i.test(clasico1Str + clasico2Str) && /aceite/i.test(clasico1Str + clasico2Str));
check('CLA-03', 'BK3 Clásico Parte 2 elimina puntos 04 y 05 (items.length === 0)', (d.paginas['clasico-2'].items || []).length === 0, `items.length=${(d.paginas['clasico-2'].items || []).length}`);
const pod1L = (d.paginas['clasico-2'].dosificacion?.pods || []).find(p => /1 litro/i.test(p.dosis));
check('CLA-04', 'BK3 Clásico dosis 1 Litro incluye "elevando el octanaje a partir de 10 puntos y mejorando de inmediato"', pod1L && /elevando el octanaje a partir de \+?10 puntos y mejorando de inmediato/i.test(pod1L.texto));
check('CLA-05', 'BK3 Clásico enfatiza aplicación antes o después de surtir gasolina', /antes o despu[eé]s de surtir gasolina/i.test(clasico2Str));

// 7. BK3 Cetanium
const cet1Str = JSON.stringify(d.paginas['cetane-1']);
const cet2Str = JSON.stringify(d.paginas['cetane-2']);
check('CET-01', 'BK3 Cetanium pulveriza exceso de azufre y erradica hongo/crecimiento microbiano', /pulveriza.*azufre/i.test(cet1Str + cet2Str) && /hongo/i.test(cet1Str + cet2Str));
check('CET-02', 'BK3 Cetanium restaura patrón de aspersión en inyectores para pendientes y arrastre', /patr[oó]n de aspersi[oó]n/i.test(cet2Str) && /pendientes y arrastre/i.test(cet2Str));
check('CET-03', 'BK3 Cetanium dosis recomendada 80 a 100 litros', /80\s*(a|-)\s*100\s*litros/i.test(cet2Str));

// 8. BK3 Performance Marine
const mar1Str = JSON.stringify(d.paginas['marine-1']);
const mar2Str = JSON.stringify(d.paginas['marine-2']);
check('MAR-01', 'Performance Marine especifica motores sin catalizadores y metanol/etanol', /sin catalizador|no tienen catalizador/i.test(mar1Str + mar2Str) && /metanol/i.test(mar1Str + mar2Str) && /etanol/i.test(mar1Str + mar2Str));
const marPods = d.paginas['marine-2'].dosificacion?.pods || [];
const hasMasterStation = Boolean(d.paginas['marine-2'].dosificacion?.masterStation);
const dupYacht = marPods.filter(p => (p.vehiculo || '').includes('marine_yacht_flawless')).length >= 2;
check('MAR-02', 'Performance Marine no repite la misma lancha dos veces (usa masterStation o imágenes distintas)', hasMasterStation || !dupYacht, `hasMasterStation=${hasMasterStation}, dupYacht=${dupYacht}`);

// 9. Los 7 Beneficios
const expectedTitles = [
  'Más kilómetros',
  'Más HP',
  'Menos contaminación',
  'Limpiamos todo el sistema de inyección y combustión',
  'Disociar la molécula del agua',
  'Pulverizar el azufre',
  'Lubricar todo el sistema'
];
const actualTitles = (d.paginas['beneficios-2'].items || []).map(i => i.titulo);
const titlesMatch = expectedTitles.length === actualTitles.length && expectedTitles.every((t, idx) => t.toLowerCase() === (actualTitles[idx] || '').toLowerCase());
check('BEN-01', 'Los 7 Beneficios tienen los 7 títulos exactos solicitados', titlesMatch, `actual=${JSON.stringify(actualTitles)}`);
check('BEN-02', 'Los 7 Beneficios Pág 14 no menciona "+28" ni "plomo"', !/(\+28|plomo)/i.test(JSON.stringify(d.paginas['beneficios-1'])));

const passed = results.filter(r => r.ok).length;
const failed = results.length - passed;
console.log(`\n========================================`);
console.log(`CHECKLIST FASE 2 AUDIT: ${passed}/${results.length} PASSED (${failed} FAILED)`);
console.log(`========================================`);
process.exit(failed === 0 ? 0 : 1);
