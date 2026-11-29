# Auditoría y Rediseño Integral Fase 2.1 (Checklist Completo BK3 Brochure) Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Ejecutar la corrección quirúrgica y verificación exhaustiva de los 33 puntos del checklist de la reunión de Fase 2 en el Brochure Digital Interactivo de BK3 (`BK3_Brochure_Digital` y motor `bk3kit`), eliminando la gráfica del Manifiesto para centralizar allí la Base Química y Seguridad Operativa, limpiando todas las hojas de producto individuales, unificando la métrica de octanaje a *"A partir de +10 octanos"*, expandiendo la Guía de Dosificación de BK3 Clásico (sin puntos 04/05), rediseñando la dosificación de Performance Marine (una sola botella con múltiples usos sin repetir la misma lancha) y aplicando los 7 títulos exactos de los 7 Beneficios Oficiales.

**Architecture:**
1. **Motor de Compilación (`bk3kit`):** Se interviene `content/contenido.json`, `src/layouts.cjs` y `css/page.css` para las páginas 04 a 15 (`moto-1/2`, `clasico-1/2`, `racing-1/2`, `cetane-1/2`, `marine-1/2`, `beneficios-1/2`), validando cada página con `src/qa.cjs` (1700x2200px, cero desbordes, huecos calibrados).
2. **Compilador de Pliego 1 (Páginas 02 y 03 - Índice y Manifiesto):** Se actualiza el generador de Pliego 1 para eliminar la gráfica de telemetría de la Página 03 e insertar la Estación Centralizada de **Base Química Oficial** (*Alcohol Estearílico, alcoholes grasos, n-Propanol y n-Propil acetato*) y **Seguridad Operativa**, además de unificar todos los badges y KPIs a **"+10 OCTANOS (A PARTIR DE +10 PUNTOS)"**.
3. **Flipbook en Producción (`/home/yg/BK3_Brochure_Digital`):** Sincronización de todos los WebP a `assets/pages_webp/`, actualización de cache-busters en `index.html` y ejecución de la suite E2E `verify_full_brochure.cjs` + script de auditoría de texto (`audit_fase2_checklist.cjs`).

**Tech Stack:** Node.js, Playwright (Chromium Headless), Sharp (WebP 90% effort 5), HTML5/CSS3 Grid & Flexbox a escala fija 1700×2200px, StPageFlip.

**Spec:** Notas de reunión Fase 2 (33 ítems del checklist del usuario), transcripciones de notas de voz de WhatsApp (26/11/2026) y correcciones puntuales del 29/11/2026.

## Global Constraints

- **Cero mención de "libre de plomo" o "plomo y ferroceno" en todo el brochure:** Prohibido usar "libre de plomo" o "ferroceno" en cualquier página (incluyendo Manifiesto Pág 03, Showroom Pág 14 y fichas individuales).
- **Cero mención de "ésteres":** Prohibido el término "ésteres" o "ésteres lubricantes" en cualquier página.
- **Métrica única de octanaje (+10):** Prohibido colocar `+9`, `+20`, `+14` o `+28` en el brochure. Toda referencia a elevación de octanaje/cetano debe expresar **"A partir de +10 octanos"** (o **"A partir de +10 puntos"** / **"+10 OCTANOS"** en badges cortos).
- **Hojas individuales sin Base Química ni Seguridad Operativa:** En `moto-1`, `clasico-1`, `racing-1`, `cetane-1` y `marine-1`, el array `hero.specs` debe tener **exactamente 2 celdas** (Compatibilidad/Aplicación de Motor y Sistema de Alimentación/Escape). Prohibido incluir cuadros de "Base Química", "Modo de Uso", "Aplicación Práctica" o "Seguridad Operativa" en `hero.specs`.
- **Manifiesto (Página 03) sin gráfica:** Se elimina por completo el gráfico SVG/osciloscopio de la Página 03 y se reemplaza por los módulos centralizados de **Base Química Activa** (*Alcohol Estearílico, Alcoholes Grasos, n-Propanol y n-Propil Acetato*) y **Seguridad Operativa & Modo de Empleo Universal** (*Aplicación directa antes o después de surtir combustible*).
- **Los 7 Beneficios Oficiales (Títulos Exactos):** En `beneficios-2` (Página 15), los 7 títulos deben ser literalmente:
  1. `Más kilómetros`
  2. `Más HP`
  3. `Menos contaminación`
  4. `Limpiamos todo el sistema de inyección y combustión`
  5. `Disociar la molécula del agua`
  6. `Pulverizar el azufre`
  7. `Lubricar todo el sistema`

## Review Focus

1. **Verificación de ausencia total de términos prohibidos en DOM/JSON:** Ningún texto en `contenido.json` ni en el generador de Pliego 1 puede contener `"plomo"`, `"ferroceno"`, `"éster"`, `"ester"`, `"+9"`, `"+20"`, `"+14"` ni `"+28"`.
2. **BK3 Clásico Parte 2 (`clasico-2`) sin puntos 04 ni 05:** `clasico-2.items` debe estar vacío (`[]`); `layouts.cjs` no debe renderizar `.p5-bento-top` vacío (para no romper el cálculo de `maxGapBetween` en `qa.cjs`), y las 3 tarjetas de la Guía de Dosificación (`.pods-3`) deben expandirse verticalmente para ocupar la página con tipografía e imágenes más grandes, incluyendo en la tarjeta de **1 Litro** el texto del antiguo punto 4 (*"...elevando el octanaje a partir de 10 puntos y mejorando de inmediato..."*) y destacando que se aplica **antes o después de surtir gasolina**.
3. **Performance Marine Parte 2 (`marine-2`) sin imagen de lancha duplicada:** La Guía de Dosificación Náutica no puede mostrar dos veces `marine_yacht_flawless.png`. Debe usar un layout de estación única/maestra para el **Galón de 5 Litros** (o imágenes diferenciadas sin duplicación) desglosando las aplicaciones marítimas (Motores Fueraborda 2T/4T, Intraborda y Embarcaciones de Travesía).
4. **Proporción de alturas en Showroom (`beneficios-1`, Página 14):** Ajustar la altura de las botellas en `.showroom-bottles-shelf` en `css/page.css` (especialmente el galón Marine de 750px y las botellas de 1L/250ml) y sincronizar los hotspots en `index.html` para que la escala visual respecto a la cabecera y los 3 pilares inferiores sea armónica.
5. **QA Numérico Estricto (`qa.cjs`):** Las 12 páginas de `bk3kit` deben pasar `node src/build.cjs` con `0 errores` (sin que ningún bloque toque el pie ni exceda `maxGapBetween: 220px` o `maxGapBottom: 220px`).

---

### Task 1: Suite de Auditoría Automatizada del Checklist Fase 2 (TDD Gate)

**Files:**
- Create: `/home/yg/BK3_Brochure_Digital/audit_fase2_checklist.cjs`
- Test: `node /home/yg/BK3_Brochure_Digital/audit_fase2_checklist.cjs`

**Interfaces:**
- Consumes: `/home/yg/Downloads/BK3_Pagina_Claude/bk3kit/content/contenido.json`, `/home/yg/BK3_Brochure_Digital/compile_pliego1_fase2.cjs`, `/home/yg/BK3_Brochure_Digital/index.html`
- Produces: Reporte de validación con código de salida `0` si los 33 puntos del checklist se cumplen, o `1` detallando cada violación.

- [ ] **Step 1: Write the failing test script `audit_fase2_checklist.cjs`**

Crear `/home/yg/BK3_Brochure_Digital/audit_fase2_checklist.cjs` que inspeccione `contenido.json` y el script de Pliego 1 verificando:
1. Ausencia absoluta (case-insensitive) de `"plomo"`, `"ferroceno"`, `"éster"`, `"ester"`, `"+9"`, `"+20"`, `"+14"`, `"+28"` en todos los textos de `contenido.json` y Pliego 1.
2. En `moto-1`, `clasico-1`, `racing-1`, `cetane-1`, `marine-1`: `hero.specs.length === 2` y ninguna clave `k` contiene `"BASE"`, `"QUÍMICA"`, `"SEGURIDAD"`, `"MODO"` ni `"PRÁCTICA"`.
3. En `moto-1`: contiene `"BAJA COMPRESIÓN"` y `"110cc A 200cc"`, no contiene `"alta compresión"`, `"alto rendimiento"`, `"altas revoluciones"`, `"máxima estabilidad"` ni `"multicilíndrico"`. Punto 03 enfocado en Potencia y Punto 04 (`moto-2`) en Aceleración.
4. En `clasico-1` y `clasico-2`: título `"ELEVADOR DE OCTANAJE Y"` / `"OPTIMIZADOR DE COMBUSTIBLE"`, menciona `"multicilíndrico"`, evita que la gasolina sin quemar vaya al aceite/cárter, `clasico-2.items.length === 0` (eliminados puntos 4 y 5), y el pod de `1 LITRO` contiene `"elevando el octanaje a partir de 10 puntos y mejorando de inmediato"` y énfasis en `"antes o después de surtir gasolina"`.
5. En `cetane-1` y `cetane-2`: pulveriza exceso de azufre, erradica crecimiento microbiano (hongo), restaura patrón de aspersión en inyectores para pendientes y arrastre, y dosis recomendada de `"80 a 100 litros"`.
6. En `marine-1` y `marine-2`: menciona que los motores marinos no tienen catalizadores, menciona metanol y etanol, y en `marine-2` no se repite la misma imagen `marine_yacht_flawless.png` dos veces en `dosificacion.pods`.
7. En `beneficios-2`: los 7 títulos de `items` coinciden exactamente con los 7 nombres requeridos por el cliente.

- [ ] **Step 2: Run test to verify it fails on current state**

Run: `node /home/yg/BK3_Brochure_Digital/audit_fase2_checklist.cjs`
Expected: FAIL listando las violaciones actuales (presencia de `+28`, `SEGURIDAD OPERATIVA` en specs individuales, `clasico-2.items` con 2 elementos, títulos antiguos en `beneficios-2`, imagen duplicada en `marine-2`).

---

### Task 2: Reestructuración del Pliego 1 (Índice Pág 02 y Manifiesto Pág 03 sin Gráfica)

**Files:**
- Create: `/home/yg/BK3_Brochure_Digital/compile_pliego1_fase2.cjs`
- Modify: `/home/yg/BK3_Brochure_Digital/assets/pages_webp/page-catalogo.webp`
- Modify: `/home/yg/BK3_Brochure_Digital/assets/pages_webp/page-manifiesto.webp`
- Test: `node /home/yg/BK3_Brochure_Digital/compile_pliego1_fase2.cjs`

**Interfaces:**
- Consumes: Assets en `/home/yg/Downloads/BK3_Pagina_Claude/bk3kit/assets`
- Produces: `page-catalogo.webp` (Pág 02) y `page-manifiesto.webp` (Pág 03) a 1700×2200px.

- [ ] **Step 1: Crear `compile_pliego1_fase2.cjs` con las correcciones de Página 02 y Página 03**
  - **En Página 02 (Índice):**
    * Tarjeta 1 (BK3 Moto): Cambiar tag/descripción a `MOTOS 2T & 4T • 110cc - 200cc`, *"Motos 2T y 4T de baja compresión (110cc a 200cc), scooters y trabajo diario"* (quitar "alta cilindrada").
    * Tarjeta 2 (BK3 Clásico): Subtítulo/uso: *"Elevador de octanaje y optimizador de combustible para motores monocilíndricos, multicilíndricos y flotas"*.
    * Tarjeta 3 (BK3 Racing): Cambiar badge de `+28 OCTANOS • TURBO` a `A PARTIR DE +10 OCT • TURBO`.
  - **En Página 03 (Manifiesto Tecnológico):**
    * **Pilar 01 (`Fórmula Pura de Combustión Limpia`):** Eliminar las palabras "plomo y ferroceno". Redactar: *"Composición orgánica activa libre de metanol, thinner y solventes corrosivos. Cero residuos gomosos ni lacas que obstruyan inyectores o afecten sensores de oxígeno y catalizadores."*
    * **Pilar 02 (`Elevación Real a partir de +10 Octanos`):** Reemplazar `+9 a +20 RON` por: *"Incremento garantizado **a partir de +10 puntos de octanaje/cetano** sobre el combustible base. Suprime de inmediato el pistoneo, el cascabeleo y la pre-ignición, evitando que el combustible sin quemar pase al aceite del cárter."*
    * **Pilar 03 (`Blindaje Térmico, Azufre y Control de Humedad`):** *"Disocia las microgotas de agua en el tanque, erradica la formación de hongos y pulveriza el exceso de azufre, creando una película lubricante que protege bombas e inyectores."*
    * **Eliminar la gráfica/osciloscopio** y reemplazar ese contenedor inferior por la **Estación Central de Ingeniería Química & Seguridad Operativa** con dos paneles destacados y 3 KPIs inferiores:
      - **Panel A — Base Química Activa Oficial:** *Alcohol Estearílico, Alcoholes Grasos, n-Propanol y n-Propil Acetato*. Compuestos oxigenados y tensoactivos de alta pureza que homogenizan el combustible sin alterar su densidad.
      - **Panel B — Seguridad Operativa & Aplicación Flexible:** *100% Seguro para empaques, mangueras, bombas de alta presión, sensores y catalizadores*. **Modo de uso universal:** Puede aplicarse directamente al tanque **antes o después de surtir combustible** (mezcla molecular instantánea).
      - **3 Tarjetas KPI Inferiores:**
        1. `+10 OCT` | `ELEVACIÓN MÍNIMA GARANTIZADA` (*A partir de +10 puntos reales de octanaje / cetano*)
        2. `100%` | `COMBUSTIÓN COMPLETA EN CÁMARA` (*Evita dilución de gasolina cruda hacia el aceite*)
        3. `360°` | `SEGURIDAD & LIMPIEZA INTEGRAL` (*Disocia agua, pulveriza azufre y erradica hongos*)

- [ ] **Step 2: Ejecutar compilación de Pliego 1 y exportar WebP**

Run: `node /home/yg/BK3_Brochure_Digital/compile_pliego1_fase2.cjs`
Expected: Genera `assets/pages_webp/page-catalogo.webp`, `assets/pages_webp/page-manifiesto.webp` y preview `previews/screen_spread1_fase2_verified.png` sin errores.

---

### Task 3: Limpieza de Specs Individuales (2 Celdas) y Expansión de Dosificación en BK3 Clásico, Moto, Racing y Cetanium

**Files:**
- Modify: `/home/yg/Downloads/BK3_Pagina_Claude/bk3kit/src/layouts.cjs`
- Modify: `/home/yg/Downloads/BK3_Pagina_Claude/bk3kit/css/page.css`
- Modify: `/home/yg/Downloads/BK3_Pagina_Claude/bk3kit/content/contenido.json`
- Test: `cd /home/yg/Downloads/BK3_Pagina_Claude/bk3kit && node src/build.cjs`

**Interfaces:**
- Consumes: `bento-producto-1` y `bento-producto-2` en `layouts.cjs` y `page.css`
- Produces: Layouts con mayor tamaño tipográfico en Hero/Pilares (gracias a pasar de 4 a 2 celdas de specs) y layout expandido de Guía de Dosificación cuando `p.items` está vacío (`clasico-2`).

- [ ] **Step 1: Actualizar `layouts.cjs` y `css/page.css` para soportar `items` vacío en `bento-producto-2` y agrandar tarjetas**
  - En `src/layouts.cjs` (`bento-producto-2`):
    * Si `!p.items || p.items.length === 0`, omitir por completo el bloque `<div class="p5-bento-top" data-block>...</div>` y agregar la clase `dosage-full-page` a `.bento-dosage-station`.
  - En `css/page.css`:
    * Para `bento-producto-1`: Al quedar sólo 2 celdas en `.bento-specs-grid` (1 fila de 2 columnas), aumentar el padding y tamaño de fuente de `.bs-desc` (de `35px` a `37px`), `.bs-cell` (padding `18px 24px`, `.bs-cell-k` a `30px`, `.bs-cell-v` a `34px`) y `.bento-card` (padding `34px 40px`, `.bc-content h3` a `48px`, `.bp-desc` a `38px`) para aprovechar el espacio liberado y mantener el `huecoMaxEntreBloques` dentro del límite QA (`< 220px`).
    * Para `.bento-dosage-station.dosage-full-page` (usado en `clasico-2`):
      - Expandir `.bento-dosage-station` con `padding: 38px 44px; gap: 26px;` y añadir una barra destacada de instrucción general (`dos.subBanner`) que enfatice: **"MODO DE EMPLEO FLEXIBLE: APLICAR DIRECTAMENTE AL TANQUE ANTES O DESPUÉS DE SURTIR GASOLINA"**.
      - En `.dosage-full-page .bento-pods-container.pods-3`: aumentar `.bpc-card` a `padding: 28px 34px; gap: 30px; grid-template-columns: 380px 135px 1fr;`, `.bpc-veh-img` a `width: 380px; height: 210px;`, `.bpc-bot-img` a `height: 205px; max-width: 135px;`, `.bpc-badge-dose` a `font-size: 34px; padding: 7px 22px;`, `.bpc-tank-meta` a `font-size: 34px;`, y `.bpc-desc` a `font-size: 36px; line-height: 1.45;`.

- [ ] **Step 2: Actualizar `moto-1`, `moto-2`, `clasico-1`, `clasico-2`, `racing-1`, `racing-2`, `cetane-1`, `cetane-2` en `contenido.json`**
  - **En los 5 productos (`*-1`):** Reducir `hero.specs` a sólo 2 celdas (`COMPATIBILIDAD / APLICACIÓN MOTOR` y `SISTEMA DE ALIMENTACIÓN / INYECCIÓN`), eliminando `BASE QUÍMICA`, `MODO DE USO`, `APLICACIÓN PRÁCTICA` y `SEGURIDAD OPERATIVA`.
  - **En `clasico-1`:**
    * `titulo1`: `"ELEVADOR DE OCTANAJE Y"`, `titulo2`: `"OPTIMIZADOR DE COMBUSTIBLE"`.
    * `meta`: `"USO DIARIO • **A PARTIR DE +10 OCTANOS**"`.
    * `hero.desc`: *"Diseñado para dar a conocer una experiencia de manejo superior en motores monocilíndricos y multicilíndricos. Eleva el octanaje **a partir de +10 puntos**, evita la detonación y disocia el agua para una combustión limpia y eficiente."*
    * `items[0]`: `"Elevación Real a partir de +10 Octanos"` — *"Aumenta el octanaje del combustible a partir de 10 puntos, eliminando de raíz el pistoneo, el cascabeleo y la pérdida de fuerza en subidas."*
    * `items[1]`: `"Lubricación y Limpieza de Inyectores"` — *"Limpia y lubrica la bomba de gasolina, mangueras y toberas de inyección, manteniendo la presión estable y alargando la vida útil del motor."*
    * `items[2]`: `"Evita Paso de Gasolina Cruda al Aceite"` — *"Garantiza que el motor queme el 100% del combustible en la cámara, evitando que la gasolina sin quemar baje al cárter y diluya el aceite lubricante."*
  - **En `clasico-2`:**
    * `items`: `[]` (Se eliminan por completo los puntos 04 y 05).
    * `dosificacion.tituloPre`: `"GUÍA DE DOSIFICACIÓN AMPLIADA •"`, `dosificacion.tituloAccent`: `"ANTES O DESPUÉS DE SURTIR GASOLINA"`.
    * `dosificacion.subBanner`: `"APLICACIÓN FLEXIBLE: VIERTA BK3 DIRECTAMENTE EN EL TANQUE ANTES O DESPUÉS DE SURTIR GASOLINA. MEZCLA HOMOGÉNEA INSTANTÁNEA SIN AGITAR."`
    * `dosificacion.pods[0]` (**DOSIS 500 ML — TANQUES COMPACTOS HASTA 20 L**): *"Presentación de **500 ml** ideal para vehículos compactos y motores pequeños. Aplicar antes o después de surtir gasolina para proteger inyectores, evitar la detonación y optimizar el consumo urbano."*
    * `dosificacion.pods[1]` (**DOSIS 1 LITRO — SEDANES, SUVs Y MULTICILÍNDRICOS (40 L)**): *"Proporción estándar al **2.5% (1 litro por cada 40 litros)**, **elevando el octanaje a partir de 10 puntos y mejorando de inmediato** la suavidad de marcha, la respuesta al acelerador y la potencia. Aplicar antes o después de surtir gasolina."* (Para máxima exigencia o carga, usar al 5%: 1L en 20L).
    * `dosificacion.pods[2]` (**DOSIS 5 LITROS — CAMIONETAS, CARGA PESADA Y FLOTAS**): *"Galón de **5 litros** diseñado para camionetas, vehículos de trabajo y flotas comerciales. Rinde hasta 200 litros de gasolina aplicando antes o después de repostar, evitando que el combustible sin quemar pase al aceite."*
  - **En `racing-1` y `racing-2`:**
    * Cambiar `+14 A +28 OCTANOS`, `+14 octanos` y `+28 octanos` por **"A PARTIR DE +10 OCTANOS"** (ej. `meta`: `"ALTO RENDIMIENTO • **A PARTIR DE +10 OCTANOS**"`, y en puntos 04 y 05 de `racing-2`: *"elevando el octanaje a partir de +10 puntos..."*).

---

### Task 4: Rediseño de Dosificación en Performance Marine (`marine-1` y `marine-2`)

**Files:**
- Modify: `/home/yg/Downloads/BK3_Pagina_Claude/bk3kit/src/layouts.cjs`
- Modify: `/home/yg/Downloads/BK3_Pagina_Claude/bk3kit/css/page.css`
- Modify: `/home/yg/Downloads/BK3_Pagina_Claude/bk3kit/content/contenido.json`

**Interfaces:**
- Consumes: `marine_gallon_flawless.png` y `marine_yacht_flawless.png`
- Produces: Estación de dosificación náutica de **un solo envase maestro (Galón 5 Litros)** desglosado en **3 modalidades de uso marítimo** sin repetir la misma imagen de lancha dos veces.

- [ ] **Step 1: Implementar soporte de Estación Maestro Multi-Uso (`dos.masterStation`) en `bento-producto-2` (`layouts.cjs` y `page.css`)**
  - Cuando `dos.masterStation` esté definido en `marine-2`:
    * En lugar de 2 filas idénticas con la misma foto de lancha repetida, renderizar una **Tarjeta Maestra Panorámica** que muestre a la izquierda la composición visual única (la embarcación `marine_yacht_flawless.png` junto al galón `marine_gallon_flawless.png` de 5 Litros) y a la derecha una **Matriz de 3 Aplicaciones Náuticas por Tipo de Embarcación y Motor**:
      1. **MOTORES FUERABORDA (2T Y 4T) — DOSIS 2.5% (1L CADA 40L):** Lanchas rápidas, pesca deportiva y botes costeros. Aplicación directa antes o después de repostar.
      2. **MOTORES INTRABORDA & YATES DE TRAVESÍA — GALÓN 5L (CADA 200L):** Cruceros y embarcaciones de gran autonomía con escape directo sin catalizador.
      3. **ESTABILIZACIÓN EN COMBUSTIBLES CON METANOL / ETANOL — PROTECCIÓN 360°:** Neutraliza la absorción de humedad ambiental y salina en tanques marinos.

- [ ] **Step 2: Actualizar `marine-1` y `marine-2` en `contenido.json`**
  - En `marine-1`:
    * `meta`: `"BLINDAJE NÁUTICO • **A PARTIR DE +10 OCTANOS**"`.
    * `hero.specs`: Sólo 2 celdas (`APLICACIÓN MOTOR: FUERA DE BORDA & INTRABORDA (2T Y 4T)` y `DISEÑO DE ESCAPE: ESCAPE DIRECTO MARINO (SIN CATALIZADORES)`).
    * En descripción e ítems: enfatizar que los motores marinos **no tienen catalizadores**, que protege frente a combustibles con **metanol y etanol** en ambiente acuático, y que eleva el octanaje **a partir de +10 puntos**.

---

### Task 5: Los 7 Beneficios Oficiales (Títulos Exactos y Altura de Botellas en Showroom)

**Files:**
- Modify: `/home/yg/Downloads/BK3_Pagina_Claude/bk3kit/content/contenido.json`
- Modify: `/home/yg/Downloads/BK3_Pagina_Claude/bk3kit/css/page.css`
- Modify: `/home/yg/BK3_Brochure_Digital/index.html`

**Interfaces:**
- Consumes: Lista canónica de 7 títulos del cliente y alturas de `.showroom-bottle-slot`
- Produces: `page-beneficios-01.webp` (Showroom con alturas armónicas y sin mención de plomo ni +28) y `page-beneficios-02.webp` (Matriz con los 7 títulos oficiales exactos).

- [ ] **Step 1: Actualizar `beneficios-1` (Showroom Página 14) en `contenido.json` y `css/page.css`**
  - En `beneficios-1`:
    * Cambiar el segmento de `BK3 RACING` de `"+28 OCTANOS"` a `"TURBO & RACING"`.
    * Cambiar el volumen de `BK3 MOTO` a `"250 ML"`.
    * En `pilares`:
      - Pilar 1: `val: "100%"`, `lbl: "COMBUSTIÓN LIMPIA SIN CENIZAS"` (quitamos `"LIBRE DE PLOMO"`).
      - Pilar 2: `val: "+10 OCT"`, `lbl: "ELEVACIÓN A PARTIR DE +10 PUNTOS"` (quitamos `"+28 PTS"`).
      - Pilar 3: `val: "360°"`, `lbl: "LUBRICACIÓN Y BLINDAJE INTEGRAL"`.
  - En `css/page.css` (Showroom alturas de botellas):
    * Ajustar la proporción de alturas en `.showroom-bottles-shelf` para que la escalera visual sea armónica con las tarjetas de beneficios y el podio:
      - `.bottle-moto .showroom-img`: `height: 390px;`
      - `.bottle-clasico .showroom-img`: `height: 540px;`
      - `.bottle-racing .showroom-img`: `height: 540px;`
      - `.bottle-cetane .showroom-img`: `height: 540px;`
      - `.bottle-marine .showroom-img`: `height: 650px;` (antes 750px, que desbalanceaba la altura respecto a las botellas de 1L).
    * Sincronizar las coordenadas `top` y `height` de `.benefit-product-spot` en `index.html`.

- [ ] **Step 2: Actualizar `beneficios-2` (Página 15) con los 7 títulos exactos y textos corroborados**
  - En `contenido.json` (`beneficios-2.items`):
    1. **`01` — Título:** `"Más kilómetros"` | **Tag:** `"AUTONOMÍA"` | **Texto:** *"Optimiza la eficiencia térmica y aprovecha cada gota de combustible, logrando **mayor kilometraje y ahorro real** por cada tanque en ciudad y carretera."*
    2. **`02` — Título:** `"Más HP"` | **Tag:** `"POTENCIA"` | **Texto:** *"Eleva el octanaje y cetano **a partir de +10 puntos**, eliminando la detonación y entregando **más caballos de fuerza**, torque y aceleración inmediata."*
    3. **`03` — Título:** `"Menos contaminación"` | **Tag:** `"ECO-CLEAN"` | **Texto:** *"Garantiza una quema homogénea y completa que reduce hasta un **40% las emisiones de gases contaminantes**, el humo negro y el hollín en el escape."*
    4. **`04` — Título:** `"Limpiamos todo el sistema de inyección y combustión"` | **Tag:** `"LIMPIEZA"` | **Texto:** *"Disuelve barnices, gomas y carbón en **inyectores, carburadores, válvulas y cámara de combustión**, restaurando el patrón de aspersión original."*
    5. **`05` — Título:** `"Disociar la molécula del agua"` | **Tag:** `"ANTI-HUMEDAD"` | **Texto:** *"Encapsula y **disocia las microgotas de agua** por condensación en el tanque, erradicando de raíz el crecimiento microbiano (hongos) y la corrosión."*
    6. **`06` — Título:** `"Pulverizar el azufre"` | **Tag:** `"ANTI-AZUFRE"` | **Texto:** *"Neutraliza y **pulveriza los excesos de azufre** del combustible, impidiendo la formación de sedimentos ácidos y abrasivos que traban la inyección."*
    7. **`07` — Título:** `"Lubricar todo el sistema"` | **Tag:** `"LUBRICACIÓN 360°"` | **Texto:** *"Crea un escudo lubricante en bombas de gasolina/diésel, mangueras y toberas, y **evita que el combustible sin quemar pase al aceite del cárter**."*

---

### Task 6: Compilación General `bk3kit`, Sincronización de WebP y Verificación E2E + Checklist

**Files:**
- Modify: `/home/yg/BK3_Brochure_Digital/assets/pages_webp/*.webp`
- Modify: `/home/yg/BK3_Brochure_Digital/index.html`
- Test: `node /home/yg/BK3_Brochure_Digital/audit_fase2_checklist.cjs` y `node /home/yg/BK3_Brochure_Digital/verify_full_brochure.cjs`

- [ ] **Step 1: Compilar todas las páginas en `bk3kit` y verificar `QA OK`**

Run: `cd /home/yg/Downloads/BK3_Pagina_Claude/bk3kit && node src/build.cjs`
Expected: `QA OK` en las 12 páginas (`moto-1/2`, `cetane-1/2`, `clasico-1/2`, `racing-1/2`, `marine-1/2`, `beneficios-1/2`).

- [ ] **Step 2: Copiar todos los WebP compilados a `/home/yg/BK3_Brochure_Digital/assets/pages_webp/` y actualizar cache-busters en `index.html`**

 Copiar `page-moto-1/2.webp`, `page-clasico-1/2.webp`, `page-racing-1/2.webp`, `page-cetane-1/2.webp`, `page-marine-1/2.webp`, `page-beneficios-1/2.webp` a sus nombres correspondientes (`-01.webp` / `-02.webp`) en `/home/yg/BK3_Brochure_Digital/assets/pages_webp/`.

- [ ] **Step 3: Ejecutar `audit_fase2_checklist.cjs` y `verify_full_brochure.cjs`**

Run: `node /home/yg/BK3_Brochure_Digital/audit_fase2_checklist.cjs && node /home/yg/BK3_Brochure_Digital/verify_full_brochure.cjs`
Expected: `33/33 CHECKLIST ITEMS PASSED` y `23/23 E2E PLAYWRIGHT TESTS PASSED`.

- [ ] **Step 4: Commit y generación de tabla resumen de auditoría para el usuario**
