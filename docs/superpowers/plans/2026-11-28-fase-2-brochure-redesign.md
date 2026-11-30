# Rediseño Editorial y Textual del Brochure BK3 (Fase 2) Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Implementar de forma integral la Fase 2 de actualización textual, técnica y visual en el folleto digital interactivo BK3 (`BK3_Brochure_Digital`), incorporando los acuerdos de la reunión con Safir Méndez y las especificaciones dictadas en las notas de voz.

**Architecture:** Modificación modular de generadores de páginas HTML de alta resolución (1700x2200px) y el contenedor de flipbook `index.html`. Cada producto se ajusta con su tipografía oficial (Barlow Condensed, NeueRegrade, Montserrat), exportando a WebP optimizado y validando la cinemática e interactividad del folleto 3D con scripts de verificación Playwright/Chromium.

**Tech Stack:** HTML5 / CSS3 (Grid/Flexbox/Absolute 1700x2200), JavaScript Vanilla, StPageFlip, Chromium Headless / Playwright (`verify_full_brochure.cjs`), WebP.

**Spec:** Acuerdos de la reunión de Fase 2 y transcripciones directas de notas de voz de WhatsApp del 26/11/2026.

## Global Constraints

- **Cero mención de plomo ni ferroceno:** Eliminar "libre de plomo" y "libre de ferroceno" de todas las fichas de productos individuales.
- **Cero ésteres:** Eliminar por completo el término "ésteres" o "ésteres lubricantes" de todo el brochure.
- **Limpieza de fichas individuales:** Remover bloques repetitivos de "Base química" y "Seguridad operativa" de las hojas individuales de producto; concentrar las bases químicas en el Manifiesto Técnico / Pliego de Garantía.
- **Tono comercial y ameno:** Explicar cómo se usa y qué beneficios tangibles produce (arrastre, pistoneo, dilución de aceite), en vez de jerga química árida en las fichas de venta.
- **Resolución fija de maquetación:** Todos los generadores operan estrictamente a 1700x2200px.

## Review Focus

1. **BK3 Clásico - Título y Octanaje:** El título debe ser exactamente *"Elevador de octanaje y optimizador de combustible"*, elevando a partir de 10 puntos de octanaje.
2. **BK3 Clásico - Guía de Dosificación Ampliada:** Eliminación de puntos 4 y 5 de beneficios genéricos para expandir la guía de dosificación; destacar que puede surtirse *antes o después* de la gasolina.
3. **BK3 Moto - Baja Compresión y Cilindrada:** Reemplazar "alta compresión" y "alto rendimiento" por formulación para baja compresión en cilindradas 110cc - 200cc; eliminar términos exagerados ("máxima estabilidad", "altas revoluciones"). Separar Potencia (Punto 3) y Aceleración (Punto 4).
4. **BK3 Cetanium (Diésel) - Textos Canónicos:** Incorporar la transcripción exacta de notas de voz: sistema diésel de alta presión, disociación de microgotas de agua, pulverización de exceso de azufre, erradicación de hongos y bacterias en tanque, y restauración del patrón de aspersión en inyectores para recuperar fuerza motriz en pendientes y arrastre. Dosis: 80 - 100 litros.
5. **Pliego 7 Beneficios - Títulos y Proporciones:** Rediseñar encabezados de los 7 beneficios para corregir títulos redundantes y nivelar las alturas de las botellas 3D respecto a los textos.

---

### Task 1: Actualización Editorial de BK3 Clásico (Páginas 5 y 6 / generate_clasico)

**Files:**
- Modify: `index.html` (o generador específico de Clásico si existe en templates)
- Test: `verify_full_brochure.cjs`

**Interfaces:**
- Consumes: Contenedores `.page-clasico-01`, `.page-clasico-02`
- Produces: Nueva ficha editorial con título corregido, beneficios separados y tabla de dosificación expandida.

- [ ] **Step 1: Verificar textos actuales de BK3 Clásico en el proyecto**
  Buscar ocurrencias de "libre de plomo", "ésteres", "alta compresión" y títulos de Clásico en `index.html` y templates.

- [ ] **Step 2: Aplicar nuevo título y eliminar términos prohibidos**
  Cambiar título principal a: `ELEVADOR DE OCTANAJE Y OPTIMIZADOR DE COMBUSTIBLE`.
  Eliminar "ésteres lubricantes", "base química" y menciones de "libre de plomo".

- [ ] **Step 3: Reestructurar beneficios 3, 4 y dosificación**
  - Rediseñar Punto 3: Enfoque puro en Potencia y anti-detonación (evita pistoneo y pre-ignición).
  - Rediseñar Punto 4: *"Elevando el octanaje a partir de 10 puntos y mejorando de inmediato la respuesta del motor..."*.
  - Añadir beneficio: *"Evita la dilución de combustible sin quemar hacia el cárter de aceite"*.
  - Aumentar el tamaño visual de la Guía de Dosificación (antes o después de surtir gasolina, compatibilidad con motores multicilíndricos y presentación de 1 Litro).

- [ ] **Step 4: Compilar o previsualizar y verificar layout**
  Comprobar que no hay solapamientos tipográficos ni desbordes a 1700x2200px.

---

### Task 2: Actualización Editorial y Rango Técnico de BK3 Moto (Páginas 3 y 4 / generate_moto_p1.html & p2)

**Files:**
- Modify: `generate_moto_p1.html`
- Modify: `generate_moto_p2.html`
- Test: `node verify_full_brochure.cjs`

**Interfaces:**
- Consumes: Módulos de Moto en HTML
- Produces: WebP regenerado para `page-moto-01.webp` y `page-moto-02.webp`

- [ ] **Step 1: Ajustar especificaciones de motor en generate_moto_p1.html**
  - Cambiar "alta compresión" por "baja compresión".
  - Reemplazar "alto rendimiento" por compatibilidad específica: **110cc – 200cc**.
  - Eliminar adjetivos hiperbólicos ("altas revoluciones", "máxima estabilidad", "más").
  - Eliminar bloque de "Base química" de la página para ganar aire y legibilidad.

- [ ] **Step 2: Separar Potencia y Aceleración en generate_moto_p2.html**
  - Punto 3: **Potencia sostenida** (empuje uniforme y combustión completa en trayectos diarios).
  - Punto 4: **Aceleración y respuesta inmediata** (reacción ágil al acelerador sin ahogos).
  - Remover "alta cilindrada" de la dosificación (los multicilíndricos van a BK3 Clásico).

- [ ] **Step 3: Renderizar y generar nuevos WebP de Moto**
  Ejecutar Chromium headless para volcar `generate_moto_p1.html` -> `page-moto-01.webp` y `generate_moto_p2.html` -> `page-moto-02.webp`.

---

### Task 3: Implementación Textual y Dosificación Canónica de BK3 Cetanium (generate_cetane_p2.html / Pág 9)

**Files:**
- Modify: `generate_cetane_p2.html`
- Modify: Ficha técnica de Cetanium (Página 9)
- Test: `node verify_full_brochure.cjs`

**Interfaces:**
- Consumes: Transcripciones exactas de las notas de voz del 26/11/2026.
- Produces: Nueva ficha de Cetanium con dosificación de 80-100L y protección contra azufre/hongos.

- [ ] **Step 1: Incorporar descripción canónica de las notas de voz**
  Insertar texto validado:
  *"Fórmula especializada para el sistema diésel de alta presión que eleva el número de cetano, disocia microgotas de agua, aumenta la chispa de encendido, pulveriza el azufre y erradica radicalmente el hongo y bacterias producidas por la humedad en el tanque."*

- [ ] **Step 2: Incorporar beneficio en inyección y arrastre**
  Insertar texto validado:
  *"Restaura el patrón de aspersión en los inyectores, eliminando barnices y pulverizando el exceso de azufre para recuperar la fuerza motriz en pendientes y arrastre pesado."*

- [ ] **Step 3: Actualizar dosificación y modo de empleo**
  Fijar dosis recomendada de **80 a 100 litros** por envase. Destacar aplicación antes o después de surtir.

- [ ] **Step 4: Renderizar WebP y validar visualmente**
  Regenerar el asset de Cetanium y verificar contraste con fondo asfalto/satín.

---

### Task 4: Ajuste Técnico de BK3 Performance Marine (Páginas 10 y 11)

**Files:**
- Modify: `generate_marine_benefits_v4.html`
- Test: `node verify_full_brochure.cjs`

**Interfaces:**
- Consumes: Especificaciones náuticas de Fase 2
- Produces: WebP actualizado para Performance Marine

- [ ] **Step 1: Ajustar especificaciones náuticas**
  - Aclarar que los motores marinos operan sin convertidores catalíticos (escape directo al agua).
  - Explicar tolerancia y estabilización frente a combustibles con metanol y etanol en entornos salinos y húmedos.
  - Eliminar "libre de plomo" y "ésteres".

- [ ] **Step 2: Renderizar y comprobar pliego marino**
  Verificar tablas de mezcla náutica y legibilidad a escala.

---

### Task 5: Rediseño Editorial de los "7 Beneficios" y Armonización Visual (Páginas 12 y 13)

**Files:**
- Modify: `generate_7_beneficios_p1.html`
- Modify: `generate_7_beneficios_p2.html`
- Test: `node verify_full_brochure.cjs`

**Interfaces:**
- Consumes: Matriz de 7 beneficios y vitrina de botellas 3D.
- Produces: Páginas 12 y 13 con títulos directos y botellas escaladas armónicamente.

- [ ] **Step 1: Reescribir los 7 títulos de beneficios**
  Eliminar títulos redundantes o confusos ("la cagaste con los títulos"). Diseñar encabezados limpios, ejecutivos y memorables:
  1. *Elevación Real de Octanaje (+10 puntos)*
  2. *Anti-Detonación & Cero Pistoneo*
  3. *Optimización y Ahorro de Combustible*
  4. *Limpieza Profunda del Sistema de Inyección*
  5. *Protección contra Dilución de Aceite en Cárter*
  6. *Dispersión de Agua & Control de Azufre*
  7. *Respuesta Dinámica & Potencia Inmediata*

- [ ] **Step 2: Nivelar proporciones de botellas vs columnas**
  Ajustar en CSS las alturas relativas de los renders 3D para que no compitan ni aplasten los bloques de texto.

- [ ] **Step 3: Compilar WebP de Pliego 7 y validar**

---

### Task 6: Integración Global en index.html, Verificación E2E y Despliegue

**Files:**
- Modify: `index.html`
- Modify: `CHANGELOG.md`
- Test: `node verify_full_brochure.cjs`, `node test_telemetry_e2e.cjs`

- [ ] **Step 1: Actualizar referencias WebP y DOM en index.html**
  Asegurar que todas las páginas nuevas se carguen fluidamente en el flipbook.

- [ ] **Step 2: Ejecutar suite de verificación visual y de interacción**
  Ejecutar `verify_full_brochure.cjs` para validar que el giro de página 3D, responsive móvil y hotspots funcionen al 100%.

- [ ] **Step 3: Registrar cambios en CHANGELOG y preparar commit**
