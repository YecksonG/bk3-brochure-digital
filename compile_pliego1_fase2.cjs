const fs = require('fs');
const path = require('path');
const { chromium } = require('/home/yg/Downloads/BK3_Pagina_Claude/bk3kit/node_modules/playwright');
const sharp = require('/home/yg/Downloads/BK3_Pagina_Claude/bk3kit/node_modules/sharp');

const projPreviews = '/home/yg/BK3_Brochure_Digital/previews';
const kitAssets = '/home/yg/Downloads/BK3_Pagina_Claude/bk3kit/assets';
const digitalAssets = '/home/yg/BK3_Brochure_Digital/assets/pages_webp';

const baseCss = `
  @import url('https://fonts.googleapis.com/css2?family=Barlow+Condensed:wght@600;700;800;900&family=Montserrat:wght@400;500;600;700;800;900&display=swap');
  * { box-sizing: border-box; margin: 0; padding: 0; }
  body { font-family: 'Montserrat', sans-serif; background: #0b0f19; margin: 0; padding: 0; }
  .spread { width: 3400px; height: 2200px; display: flex; background: #fff; overflow: hidden; position: relative; }
  .page { width: 1700px; height: 2200px; position: relative; overflow: hidden; display: flex; flex-direction: column; }
  .page-divider { position: absolute; left: 1700px; top: 0; bottom: 0; width: 4px; background: rgba(0,0,0,0.35); z-index: 100; box-shadow: 0 0 20px rgba(0,0,0,0.6); }

  /* Cabecera común de asfalto */
  .asphalt-header {
    width: 100%; height: 350px; position: relative;
    background: #14171a url('file://${kitAssets}/asphalt_top_header.png') center top / cover no-repeat;
    border-bottom: 5px solid #f59e0b; box-shadow: 0 8px 24px rgba(0,0,0,0.5);
    padding: 35px 80px 20px 80px; display: flex; flex-direction: column; justify-content: center; gap: 8px;
    flex-shrink: 0;
  }
  .header-badge {
    font-family: 'Barlow Condensed', sans-serif; font-weight: 800; font-size: 28px;
    letter-spacing: 2px; text-transform: uppercase; color: #f59e0b;
    background: rgba(245, 158, 11, 0.15); border: 2px solid #f59e0b;
    padding: 3px 18px; border-radius: 40px; align-self: flex-start;
  }
  .header-title {
    font-family: 'Montserrat', sans-serif; font-weight: 900; font-size: 56px;
    line-height: 1.08; letter-spacing: -0.5px; text-transform: uppercase; color: #fff;
  }
  .accent-gold { color: #f59e0b; }

  /* Pies de página */
  .footer-strip {
    position: absolute; left: 80px; right: 80px; bottom: 35px;
    border-top: 3px solid rgba(255,255,255,0.15); padding-top: 14px;
    display: flex; justify-content: space-between; align-items: center;
    font-family: 'Barlow Condensed', sans-serif; font-weight: 700; font-size: 28px;
    letter-spacing: 1px; text-transform: uppercase; color: #cbd5e1;
  }
  .footer-light { border-top-color: #cbd5e1; color: #475569; }
  .footer-strip .lema { color: #f59e0b; }
  .footer-strip .f-right { color: #f59e0b; }

  /* PÁGINA 2: ÍNDICE OSCURO */
  .page-left {
    background: linear-gradient(180deg, #090d16 0%, #111827 45%, #1e293b 100%);
    color: #fff;
  }
  .index-body {
    padding: 30px 80px 95px 80px; display: flex; flex-direction: column; gap: 18px;
    height: calc(2200px - 350px); justify-content: space-between;
  }
  .dark-prod-card {
    display: flex; align-items: center; background: rgba(255,255,255,0.045); border: 2px solid rgba(255,255,255,0.12);
    border-radius: 16px; padding: 18px 28px; position: relative; overflow: hidden;
    box-shadow: 0 10px 25px rgba(0,0,0,0.4); flex: 1;
  }
  .dark-prod-card::before { content:''; position: absolute; left:0; top:0; bottom:0; width: 8px; }
  .card-moto::before { background: #f14825; box-shadow: 0 0 14px #f14825; }
  .card-clasico::before { background: #16a34a; box-shadow: 0 0 14px #16a34a; }
  .card-racing::before { background: #dc2626; box-shadow: 0 0 14px #dc2626; }
  .card-cetane::before { background: #d97706; box-shadow: 0 0 14px #d97706; }
  .card-marine::before { background: #0284c7; box-shadow: 0 0 14px #0284c7; }

  .dark-thumb { width: 140px; height: 210px; display: flex; align-items: center; justify-content: center; margin-right: 26px; flex-shrink: 0; }
  .dark-thumb img { max-height: 200px; max-width: 135px; object-fit: contain; filter: drop-shadow(0 15px 20px rgba(0,0,0,0.8)); }

  .dark-info { flex: 1; display: flex; flex-direction: column; gap: 10px; }
  .dark-title-row { display: flex; align-items: center; justify-content: space-between; }
  .dark-name { font-family: 'Barlow Condensed', sans-serif; font-weight: 900; font-size: 45px; text-transform: uppercase; color: #fff; letter-spacing: 0.4px; }
  .dark-jump { font-family: 'Barlow Condensed', sans-serif; font-weight: 800; font-size: 30px; background: rgba(245,158,11,0.15); color: #f59e0b; border: 1.5px solid #f59e0b; padding: 4px 20px; border-radius: 30px; letter-spacing: 1px; }

  .dark-tags-row { display: flex; align-items: center; gap: 14px; }
  .dtag-engine { font-family: 'Barlow Condensed', sans-serif; font-weight: 900; font-size: 32px; padding: 4px 16px; border-radius: 6px; color: #ffffff; text-transform: uppercase; }
  .dtag-vol { font-family: 'Barlow Condensed', sans-serif; font-weight: 900; font-size: 32px; padding: 4px 16px; border-radius: 6px; color: #f59e0b; background: rgba(245,158,11,0.12); border: 1.5px solid rgba(245,158,11,0.45); }
  .dark-desc { font-size: 31px; color: #cbd5e1; font-weight: 500; line-height: 1.35; }
  .dark-desc strong { color: #ffffff; font-weight: 700; }

  /* PÁGINA 3: MANIFIESTO SIN GRÁFICA — BASE QUÍMICA Y SEGURIDAD OPERATIVA CENTRALIZADAS */
  .page-right {
    background: #f8fafc;
    color: #1e293b;
  }
  .man-body {
    padding: 30px 80px 100px 80px; display: flex; flex-direction: column; justify-content: space-between;
    height: calc(2200px - 350px); gap: 22px;
  }

  .man-pillars-grid { display: flex; flex-direction: column; gap: 18px; }
  .man-pillar-box {
    background: #fff; border: 2.5px solid #cbd5e1; border-radius: 16px; padding: 24px 34px;
    box-shadow: 0 6px 20px rgba(0,0,0,0.04); display: flex; gap: 28px; align-items: center;
    position: relative; overflow: hidden;
  }
  .man-pillar-box::before { content:''; position: absolute; left:0; top:0; bottom:0; width: 10px; background: #f59e0b; }
  .man-pillar-num { font-family: 'Barlow Condensed', sans-serif; font-weight: 900; font-size: 76px; color: #f59e0b; line-height: 1; flex-shrink: 0; }
  .man-pillar-text { flex: 1; }
  .man-pillar-text h3 { font-family: 'Barlow Condensed', sans-serif; font-weight: 900; font-size: 44px; color: #0f172a; text-transform: uppercase; margin-bottom: 6px; letter-spacing: 0.4px; }
  .man-pillar-text p { font-family: 'Montserrat', sans-serif; font-weight: 500; font-size: 31px; line-height: 1.44; color: #334155; text-align: justify; }
  .man-pillar-text p strong { color: #0f172a; font-weight: 700; }

  /* ESTACIÓN CENTRALIZADA: BASE QUÍMICA + SEGURIDAD OPERATIVA */
  .chem-safety-station {
    background: #ffffff; border: 2.5px solid #cbd5e1; border-radius: 18px; padding: 28px 34px;
    box-shadow: 0 8px 25px rgba(0,0,0,0.04); display: flex; flex-direction: column; gap: 20px;
  }
  .cs-head {
    display: flex; justify-content: space-between; align-items: center; border-bottom: 2.5px solid #e2e8f0; padding-bottom: 14px;
  }
  .cs-title {
    font-family: 'Barlow Condensed', sans-serif; font-weight: 900; font-size: 42px; color: #0f172a; text-transform: uppercase;
  }
  .cs-title span { color: #0E87D2; }
  .cs-badge {
    font-family: 'Barlow Condensed', sans-serif; font-weight: 900; font-size: 28px; color: #ffffff;
    background: #0f172a; border: 2px solid #F14825; padding: 6px 20px; border-radius: 8px; text-transform: uppercase; letter-spacing: 1px;
  }
  .cs-grid {
    display: grid; grid-template-columns: repeat(2, 1fr); gap: 20px;
  }
  .cs-card {
    background: #f8fafc; border: 2px solid #cbd5e1; border-radius: 14px; padding: 24px 28px;
    display: flex; flex-direction: column; gap: 10px; position: relative; overflow: hidden;
  }
  .cs-card.cs-chem { border-left: 10px solid #0E87D2; }
  .cs-card.cs-safe { border-left: 10px solid #F14825; }
  .cs-card-k {
    font-family: 'Barlow Condensed', sans-serif; font-weight: 900; font-size: 36px; color: #0f172a; text-transform: uppercase; letter-spacing: 0.5px;
  }
  .cs-card-k span { color: #0E87D2; }
  .cs-safe .cs-card-k span { color: #F14825; }
  .cs-card-v {
    font-family: 'Montserrat', sans-serif; font-weight: 500; font-size: 30px; line-height: 1.44; color: #334155; text-align: justify;
  }
  .cs-card-v strong { color: #0f172a; font-weight: 700; }

  .cs-kpi-grid {
    display: grid; grid-template-columns: repeat(3, 1fr); gap: 16px;
  }
  .cs-kpi-card {
    background: #0f172a; border: 2px solid #334155; border-radius: 14px; padding: 18px 20px; text-align: center;
  }
  .cs-kpi-num {
    font-family: 'Barlow Condensed', sans-serif; font-weight: 900; font-size: 62px; color: #f59e0b; line-height: 1;
  }
  .cs-kpi-lbl {
    font-family: 'Barlow Condensed', sans-serif; font-weight: 800; font-size: 28px; color: #ffffff; text-transform: uppercase; margin-top: 6px; letter-spacing: 0.5px;
  }

  .man-guarantee-strip {
    background: #0f172a; border: 2.5px solid #0E87D2; border-radius: 16px;
    padding: 18px 34px; display: flex; align-items: center; justify-content: space-between;
    box-shadow: 0 8px 25px rgba(15, 23, 42, 0.25);
  }
  .mg-left { font-family: 'Barlow Condensed', sans-serif; font-weight: 700; font-size: 38px; color: #fff; text-transform: uppercase; letter-spacing: 1px; }
  .mg-left strong { font-weight: 900; color: #f59e0b; }
  .mg-right {
    background: #F14825; color: #ffffff; font-family: 'Barlow Condensed', sans-serif;
    font-weight: 900; font-size: 36px; padding: 8px 24px; border-radius: 8px; letter-spacing: 1.5px; text-transform: uppercase;
  }
`;

const page2IndexHtml = `
  <div class="page page-left">
    <div class="asphalt-header">
      <div class="header-badge">GAMA COMPLETA &amp; APLICACIONES</div>
      <h1 class="header-title">LÍNEA BK3 <span class="accent-gold">OCTANE BOOSTER</span></h1>
    </div>
    <div class="index-body">
      <!-- 1. Moto -->
      <div class="dark-prod-card card-moto">
        <div class="dark-thumb"><img src="file://${kitAssets}/products/spot_moto.png" alt=""></div>
        <div class="dark-info">
          <div class="dark-title-row"><span class="dark-name">BK3 OCTANE BOOSTER MOTO</span><span class="dark-jump">PÁG. 04 →</span></div>
          <div class="dark-tags-row"><span class="dtag-engine" style="background:#f14825;">MOTOS 2T • 110cc - 200cc</span><span class="dtag-vol">250 ML</span></div>
          <div class="dark-desc"><strong>Uso:</strong> Motos 2T de baja compresión (110cc a 200cc), scooters y trabajo diario.</div>
        </div>
      </div>
      <!-- 2. Clásico -->
      <div class="dark-prod-card card-clasico">
        <div class="dark-thumb"><img src="file://${kitAssets}/products/spot_clasico_showcase.png" alt=""></div>
        <div class="dark-info">
          <div class="dark-title-row"><span class="dark-name">BK3 OCTANE BOOSTER CLÁSICO</span><span class="dark-jump">PÁG. 06 →</span></div>
          <div class="dark-tags-row"><span class="dtag-engine" style="background:#16a34a;">GASOLINA • MULTICILÍNDRICOS</span><span class="dtag-vol">500 ML • 1L • 5L</span></div>
          <div class="dark-desc"><strong>Uso:</strong> Elevador de octanaje y optimizador de combustible para autos, SUVs, motos multicilíndricas y flotas.</div>
        </div>
      </div>
      <!-- 3. Racing -->
      <div class="dark-prod-card card-racing">
        <div class="dark-thumb"><img src="file://${kitAssets}/products/spot_racing_showcase.png" alt=""></div>
        <div class="dark-info">
          <div class="dark-title-row"><span class="dark-name">BK3 OCTANE BOOSTER RACING</span><span class="dark-jump">PÁG. 08 →</span></div>
          <div class="dark-tags-row"><span class="dtag-engine" style="background:#dc2626;">A PARTIR DE +10 OCT • TURBO</span><span class="dtag-vol">1 LITRO</span></div>
          <div class="dark-desc"><strong>Uso:</strong> Motores turbo, supercargados, alta compresión, blindados y vehículos de competición.</div>
        </div>
      </div>
      <!-- 4. Cetanium -->
      <div class="dark-prod-card card-cetane">
        <div class="dark-thumb"><img src="file://${kitAssets}/products/spot_cetane_showcase.png" alt=""></div>
        <div class="dark-info">
          <div class="dark-title-row"><span class="dark-name">BK3 CETANIUM BOOSTER</span><span class="dark-jump">PÁG. 10 →</span></div>
          <div class="dark-tags-row"><span class="dtag-engine" style="background:#d97706;">DIÉSEL HD &amp; COMMON RAIL</span><span class="dtag-vol">1 LITRO • 5L</span></div>
          <div class="dark-desc"><strong>Uso:</strong> Pickups, camiones de carga pesada, maquinaria y sistemas diésel de alta presión.</div>
        </div>
      </div>
      <!-- 5. Marine -->
      <div class="dark-prod-card card-marine">
        <div class="dark-thumb"><img src="file://${kitAssets}/products/marine_gallon_flawless.png" alt=""></div>
        <div class="dark-info">
          <div class="dark-title-row"><span class="dark-name">BK3 PERFORMANCE MARINE</span><span class="dark-jump">PÁG. 12 →</span></div>
          <div class="dark-tags-row"><span class="dtag-engine" style="background:#0284c7;">USO NÁUTICO 360°</span><span class="dtag-vol">5 LITROS</span></div>
          <div class="dark-desc"><strong>Uso:</strong> Motores marinos fueraborda e intraborda (sin catalizadores) y embarcaciones de travesía.</div>
        </div>
      </div>
      <div class="footer-strip">
        <span>BK3 SOLUTIONS C.A. • <span class="lema">CADA GOTA CUENTA</span></span>
        <span class="f-right">PÁGINA 02</span>
      </div>
    </div>
  </div>
`;

const page3ManifestoHtml = `
  <div class="page page-right">
    <div class="asphalt-header">
      <div class="header-badge">MANIFIESTO TECNOLÓGICO</div>
      <h1 class="header-title">NO ES QUÍMICA SIMPLE, ES <span class="accent-gold">TECNOLOGÍA QUÍMICA DE VANGUARDIA</span></h1>
    </div>
    <div class="man-body">
      <div class="man-pillars-grid">
        <div class="man-pillar-box">
          <div class="man-pillar-num">01</div>
          <div class="man-pillar-text">
            <h3>Fórmula Orgánica de Combustión Limpia</h3>
            <p>Formulaciones <strong>100% libres de metanol, thinner y solventes corrosivos</strong>. Cero residuos gomosos ni lacas abrasivas que obstruyan toberas o envenenen sensores de oxígeno y convertidores catalíticos.</p>
          </div>
        </div>
        <div class="man-pillar-box">
          <div class="man-pillar-num">02</div>
          <div class="man-pillar-text">
            <h3>Elevación Garantizada a partir de +10 Octanos</h3>
            <p>Incremento comprobado <strong>a partir de +10 puntos de octanaje / cetano</strong> sobre el combustible base. Suprime de inmediato el pistoneo, el cascabeleo y la detonación, evitando que la gasolina sin quemar baje al aceite del cárter.</p>
          </div>
        </div>
        <div class="man-pillar-box">
          <div class="man-pillar-num">03</div>
          <div class="man-pillar-text">
            <h3>Control de Humedad, Azufre y Lubricación</h3>
            <p>Disocia microgotas de agua en el tanque, <strong>erradica el crecimiento microbiano (hongos)</strong> y pulveriza el exceso de azufre, lubricando bombas e inyectores de alta presión.</p>
          </div>
        </div>
      </div>

      <!-- ESTACIÓN CENTRALIZADA DE BASE QUÍMICA Y SEGURIDAD OPERATIVA -->
      <div class="chem-safety-station">
        <div class="cs-head">
          <div class="cs-title">ESTÁNDAR GLOBAL: <span>BASE QUÍMICA &amp; SEGURIDAD OPERATIVA</span></div>
          <span class="cs-badge">TODA LA LÍNEA BK3</span>
        </div>

        <div class="cs-grid">
          <div class="cs-card cs-chem">
            <div class="cs-card-k">BASE QUÍMICA <span>ACTIVA</span></div>
            <div class="cs-card-v">
              Formulado con <strong>Alcohol Estearílico, Alcoholes Grasos, n-Propanol y n-Propil Acetato</strong>. Sinergia molecular de alta pureza que homogeniza la mezcla, limpia inyectores y potencia la energía térmica sin dejar cenizas.
            </div>
          </div>
          <div class="cs-card cs-safe">
            <div class="cs-card-k">SEGURIDAD OPERATIVA &amp; <span>MODO DE USO</span></div>
            <div class="cs-card-v">
              <strong>100% inofensivo</strong> para empacaduras, mangueras, bombas, sensores O2 y catalizadores. <strong>Aplicación flexible:</strong> vierta directo al tanque <strong>antes o después de surtir combustible</strong>; mezcla instantánea.
            </div>
          </div>
        </div>

        <div class="cs-kpi-grid">
          <div class="cs-kpi-card">
            <div class="cs-kpi-num">+10 OCT</div>
            <div class="cs-kpi-lbl">A PARTIR DE +10 PUNTOS</div>
          </div>
          <div class="cs-kpi-card">
            <div class="cs-kpi-num">100%</div>
            <div class="cs-kpi-lbl">CERO DILUCIÓN EN ACEITE</div>
          </div>
          <div class="cs-kpi-card">
            <div class="cs-kpi-num">-40%</div>
            <div class="cs-kpi-lbl">MENOS CONTAMINACIÓN</div>
          </div>
        </div>
      </div>

      <div class="man-guarantee-strip">
        <div class="mg-left">COMPROMISO BK3: <strong>FÓRMULAS EXACTAS, POTENCIA REAL</strong></div>
        <div class="mg-right">TECNOLOGÍA CERTIFICADA</div>
      </div>

      <div class="footer-strip footer-light">
        <span>BK3 SOLUTIONS C.A. • <span class="lema">CADA GOTA CUENTA</span></span>
        <span class="f-right">PÁGINA 03</span>
      </div>
    </div>
  </div>
`;

(async () => {
  console.log('Compilando Pliego 1 (Fase 2.1: Índice + Manifiesto sin gráfica)...');
  const browser = await chromium.launch();
  const ctxSingle = await browser.newContext({ viewport: { width: 1700, height: 2200 }, deviceScaleFactor: 1 });

  // Página 02 -> page-catalogo.webp
  const p2Html = `<!DOCTYPE html><html lang="es"><head><meta charset="utf-8"><style>${baseCss}</style></head>
  <body style="width:1700px;height:2200px;overflow:hidden;">${page2IndexHtml}</body></html>`;
  fs.writeFileSync('/tmp/p2_fase2.html', p2Html);
  const page2 = await ctxSingle.newPage();
  await page2.goto('file:///tmp/p2_fase2.html');
  await page2.evaluate(() => document.fonts.ready);
  await page2.waitForTimeout(300);
  await page2.screenshot({ path: '/tmp/p2_fase2.png' });
  await sharp('/tmp/p2_fase2.png').webp({ quality: 90, effort: 5 }).toFile(path.join(digitalAssets, 'page-catalogo.webp'));
  await page2.close();
  console.log('✓ page-catalogo.webp generado');

  // Página 03 -> page-manifiesto.webp
  const p3Html = `<!DOCTYPE html><html lang="es"><head><meta charset="utf-8"><style>${baseCss}</style></head>
  <body style="width:1700px;height:2200px;overflow:hidden;">${page3ManifestoHtml}</body></html>`;
  fs.writeFileSync('/tmp/p3_fase2.html', p3Html);
  const page3 = await ctxSingle.newPage();
  await page3.goto('file:///tmp/p3_fase2.html');
  await page3.evaluate(() => document.fonts.ready);
  await page3.waitForTimeout(300);
  await page3.screenshot({ path: '/tmp/p3_fase2.png' });
  await sharp('/tmp/p3_fase2.png').webp({ quality: 90, effort: 5 }).toFile(path.join(digitalAssets, 'page-manifiesto.webp'));
  await page3.close();
  console.log('✓ page-manifiesto.webp generado');

  // Spread Preview
  const ctxSpread = await browser.newContext({ viewport: { width: 3400, height: 2200 }, deviceScaleFactor: 1 });
  const spreadHtml = `<!DOCTYPE html><html lang="es"><head><meta charset="utf-8"><style>${baseCss}</style></head>
  <body><div class="spread">${page2IndexHtml}<div class="page-divider"></div>${page3ManifestoHtml}</div></body></html>`;
  fs.writeFileSync('/tmp/spread1_fase2.html', spreadHtml);
  const pageSpread = await ctxSpread.newPage();
  await pageSpread.goto('file:///tmp/spread1_fase2.html');
  await pageSpread.evaluate(() => document.fonts.ready);
  await pageSpread.waitForTimeout(300);
  await pageSpread.screenshot({ path: path.join(projPreviews, 'screen_spread1_fase2_verified.png') });
  await pageSpread.close();

  await browser.close();
  console.log('✓ Pliego 1 compilado y sincronizado con éxito.');
})();
