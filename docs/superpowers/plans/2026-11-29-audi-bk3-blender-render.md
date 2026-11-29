# Audi Sportback BK3 Studio Render (Ruta A — Blender 4.2 Cycles) Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use `superpowers:subagent-driven-development` to implement this plan task-by-task.

**Goal:** Renderizar en calidad de estudio automotriz (`Cycles` + `OpenImageDenoise` + `HDRI Studio` + `Shadow Catcher`) el carro insignia de BK3 (Audi Sportback 5 puertas negro brillante con rines rojos multiradio, pinzas verdes, parrilla panal sin emblema, cinta de remolque roja y librea oficial `BK3` + `FRESH CAR GARAGE`) e integrarlo en el primer pod de dosificación de `BK3 Racing` (Página 09).

**Architecture:** Pipeline reproducible en Python/Node sobre malla automotriz CAD abierta CC-BY (`audi_sportback_base.glb`, 182k caras con paneles separados) renderizada vía `Blender 4.2.3 LTS` headless:
1. Generador vectorial de alta resolución (`4096×2048`) para las texturas de librea lateral (`BK3`, `+KM +HP -CO`, `CADA GOTA CUENTA`, tacómetro verde lima, `FRESHCAR GARAGE` + 5 franjas inclinadas) y parasol (`FRESHCAR` / `@FRESHCAR2019`).
2. Script `bpy` modular para proporciones compactas Sportback, eliminación de aros frontales, parrilla panal con labio y tow-strap rojo, rines rojos multiradio con calipers verdes, pintura automotriz multicapa (`Coat 1.0`) e iluminación de estudio en ángulo 3/4 delantero derecho equivalente a `racing_raptor_flawless.png` (`1629×966`).
3. Integración en `bk3kit/content/contenido.json`, compilación de páginas WebP y validación E2E.

## Global Constraints

- **Cero mención de plomo, ferroceno ni ésteres** en ningún texto del brochure; octanaje unificado estrictamente a **"A partir de +10 octanos"**.
- **Activos pre-descargados y verificados en `/tmp/bk3_blender_assets/`:**
  - Blender 4.2.3 LTS: `/tmp/bk3_blender_assets/blender-4.2.3-linux-x64/blender`
  - Malla base 5 puertas Sportback/Avant CC-BY (182k caras, paneles separados): `/tmp/bk3_blender_assets/audi_sportback_base.glb`
  - Mapa de entorno estudio CC0 (Poly Haven): `/tmp/bk3_blender_assets/studio_small_09_2k.hdr`
  - Referencias reales del vehículo: `/tmp/audi_frames/frame_015.png` (frontal) y `/home/yg/.gemini/antigravity-cli/brain/df61ad09-e176-4f1a-9c18-b3ffd1d421f1/real_parked_010.png` (lateral).
- **Resolución y encuadre del render final:** PNG RGBA transparente de `1629×966` (misma relación y escala visual que `assets/products/racing_raptor_flawless.png`), perspectiva 3/4 frontal derecha mirando hacia el centro/derecha, con sombra de contacto suave (*Shadow Catcher*) bajo los cuatro neumáticos y cero fondo gris sólido.
- **Fidelidad de la librea:**
  - Lateral derecho: Tacómetro radial verde lima (`#84cc16`) sobre ventana trasera/pilar C con aguja blanca y arco punteado blanco; logo `BK3` (`BK` blanco, `3` naranja/rojo `#F14825`), `+KM +HP -CO` en verde lima, `CADA GOTA CUENTA` en blanco; en puertas inferiores `FRESHCAR` (`FRESH` blanco, `CAR` rojo `#EF4444`) sobre barra roja con `G A R A G E` y 5 barras blancas inclinadas hacia adelante.
  - Parabrisas: Banda superior `FRESHCAR` blanca y sticker `@FRESHCAR2019` en pilar A derecho.
  - Frente y ruedas: Parrilla panal negra sin los 4 aros de Audi, labio inferior rojo fino, cinta de remolque roja en toma derecha, rines multiradio rojo carmesí metálico (`#C8102E`) con mordazas de freno verdes.

---

### Task 1: Generador de Texturas UV de Librea Oficial BK3 & FreshCar (4K)

**Files:**
- Create: `scripts/render_audi/generate_livery_textures.cjs`
- Create: `scripts/render_audi/test_livery_textures.cjs`
- Output (git-ignored build artifacts in `/tmp/bk3_blender_assets/textures/`): `side_livery_4k.png`, `windshield_banner_2k.png`, `honeycomb_grille_2k.png`

**Steps:**
1. **TDD (RED):** Escribir `scripts/render_audi/test_livery_textures.cjs` verificando existencia, dimensiones exactas (`4096×2048` y `2048×1024`), canal alfa transparente y presencia de píxeles no vacíos en las regiones del tacómetro verde, logo `BK3`, `FRESHCAR` y banda de parabrisas. Ejecutar y confirmar fallo inicial.
2. **Implementación (GREEN):** Crear `scripts/render_audi/generate_livery_textures.cjs` renderizando SVG de precisión tipográfica a PNG RGBA vía `sharp` (disponible en `/home/yg/Downloads/BK3_Pagina_Claude/bk3kit/node_modules/sharp`) usando las referencias reales `real_parked_010.png` y el logo oficial BK3.
3. Verificar `node scripts/render_audi/test_livery_textures.cjs` en verde y hacer commit.

---

### Task 2: Escena Automotriz en Blender 4.2 Cycles (Geometría, Rines Rojos, Parrilla y Pintura)

**Files:**
- Create: `scripts/render_audi/build_audi_scene.py`
- Create: `scripts/render_audi/test_audi_scene.cjs`

**Steps:**
1. **TDD (RED):** Crear `scripts/render_audi/test_audi_scene.cjs` que invoque Blender en modo headless (`--background --python`) en modo validación rápida y verifique que el archivo `/tmp/bk3_blender_assets/audi_bk3_studio.blend` se genera con: (a) malla compactada a proporción Sportback hatchback, (b) 0 emblemas de 4 aros visibles en el frente, (c) 4 rines multiradio rojos + 4 calipers verdes + alerón trasero RS + cinta de remolque roja, (d) cámara 3/4 frontal derecha (`50mm`), HDRI + 3 luces de estudio y piso `is_shadow_catcher = True`.
2. **Implementación (GREEN):** Desarrollar `scripts/render_audi/build_audi_scene.py` importando `audi_sportback_base.glb`, aplicando deformación suave del voladizo trasero a proporción Sportback 8PA, reemplazando/estilizando la parrilla panal sin emblema con labio rojo, generando los rines deportivos de 16 radios dobles en rojo anodizado metálico con neumáticos de perfil bajo y mordazas verdes, y configurando el shader negro automotriz multicapa (`Principled BSDF` con `Coat Weight = 1.0`, `Coat Roughness = 0.025`).
3. Ejecutar test en verde y hacer commit.

---

### Task 3: Proyección de Librea, Render Final Cycles + OIDN y Auditoría Visual

**Files:**
- Create: `scripts/render_audi/render_audi_final.py`
- Create: `scripts/render_audi/test_render_output.cjs`
- Create: `assets/products/racing_audi_bk3_flawless.png`

**Steps:**
1. **TDD (RED):** Crear `scripts/render_audi/test_render_output.cjs` comprobando que `assets/products/racing_audi_bk3_flawless.png` existe, mide `1629×966`, tiene bordes 100% transparentes (`alpha === 0` en las 4 esquinas), ocupa entre el `45%` y `75%` del área útil con recorte limpio + sombra suave inferior, y contiene los tonos característicos de carrocería negra con reflejos especulares, rines rojos y tacómetro verde.
2. **Implementación (GREEN):** Desarrollar `scripts/render_audi/render_audi_final.py` proyectando planarmente con coordenadas UV exactas `side_livery_4k.png` sobre el lateral derecho (puertas, guardabarros trasero y cristal lateral trasero) y `windshield_banner_2k.png` sobre el parabrisas, renderizando en `CYCLES` (`128 samples` + `OPENIMAGEDENOISE`, `film_transparent = True`, color management `AgX High Contrast`) a `1629×966` y exportando `assets/products/racing_audi_bk3_flawless.png` (sincronizando copia en `/tmp/bk3_blender_assets/bk3kit_worktree/assets/products/racing_audi_bk3_flawless.png`).
3. Ejecutar test en verde, verificar visualmente el PNG renderizado contra `racing_raptor_flawless.png` y `real_parked_010.png`, refinar iluminación/ángulos si hay cualquier imperfección y hacer commit.

---

### Task 4: Integración en BK3 Racing (Pág 09), Compilación WebP y Verificación E2E

**Files:**
- Modify: `/tmp/bk3_blender_assets/bk3kit_worktree/content/contenido.json` (`racing-2.dosificacion.pods[0]`)
- Modify: `assets/pages_webp/page-racing-2.webp`
- Modify: `index.html` (cache-buster)
- Modify: `audit_fase2_checklist.cjs` (usar `__dirname` para `PLIEGO1_PATH`/`INDEX_PATH`, `process.env.BK3_CONTENT_PATH || '/tmp/bk3_blender_assets/bk3kit_worktree/content/contenido.json'`, y añadir check `RAC-01` para verificar vehículo insignia `racing_audi_bk3_flawless.png` en `pods[0]` y Raptor `racing_raptor_flawless.png` en `pods[1]` de `racing-2`)
- Modify: `verify_full_brochure.cjs` (usar `path.join(__dirname, 'previews/final_audit')` y `process.env.BROCHURE_URL || 'http://localhost:3000/'`)
- Create: `content/contenido_racing2_patch.json` (copia versionada en git del bloque `racing-2` actualizado para sincronizar con `bk3kit` al fusionar la rama)

**Steps:**
1. **TDD (RED):** Actualizar rutas relativas en `audit_fase2_checklist.cjs` y añadir aserción `RAC-01` exigiendo `racing_audi_bk3_flawless.png` en `pods[0]` y `racing_raptor_flawless.png` en `pods[1]` de `racing-2`. Ejecutar `BK3_CONTENT_PATH=/tmp/bk3_blender_assets/bk3kit_worktree/content/contenido.json node audit_fase2_checklist.cjs` y verificar fallo inicial (`1 FAILED`).
2. **Implementación (GREEN):** Actualizar `racing-2` en `/tmp/bk3_blender_assets/bk3kit_worktree/content/contenido.json` (y guardar respaldo versionado en `content/contenido_racing2_patch.json`), compilar con `cd /tmp/bk3_blender_assets/bk3kit_worktree && node src/build.cjs` verificando `QA OK`, copiar `/tmp/bk3_blender_assets/bk3kit_worktree/out/pages_webp/page-racing-2.webp` a `assets/pages_webp/page-racing-2.webp` y actualizar cache-busters en `index.html`.
3. Levantar servidor local aislado en puerto efímero (`npx serve -l 3145 .`), ejecutar `BK3_CONTENT_PATH=/tmp/bk3_blender_assets/bk3kit_worktree/content/contenido.json node audit_fase2_checklist.cjs` (`30/30 PASSED`) y `BROCHURE_URL=http://localhost:3145/ node verify_full_brochure.cjs` (`23/23 PASSED`), cerrar el servidor efímero y hacer commit.
