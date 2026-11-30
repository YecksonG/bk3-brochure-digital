# 🚀 HANDOFF & CONTEXTO DE SESIÓN — BK3 BROCHURE DIGITAL
**Fecha de actualización:** 2026-11-30  
**Rama:** `master` (al día con `origin/master`)  
**Último commit:** `5d56e33` (`feat(editorial): calibración de octanaje (+14) en Racing/Marine, blindaje contra metanol/etanol y contraexplosiones`)  
**Producción Oficial Vercel:** [https://bk3-brochure-digital.vercel.app](https://bk3-brochure-digital.vercel.app)  
**Repositorio GitHub:** [https://github.com/YecksonG/bk3-brochure-digital](https://github.com/YecksonG/bk3-brochure-digital)

---

## 📌 1. Resumen Ejecutivo del Estado del Proyecto

El catálogo digital interactivo de **BK3 Solutions, C.A.** se encuentra en estado **100% funcional, compilado y desplegado en producción en Vercel**.

Durante las últimas sesiones se completó:
1. **Rediseño Editorial Fase 2 completo:** Arquitectura de **16 páginas (8 pliegos)** sincronizadas.
2. **Optimización extrema de activos:** Reducción del peso total de imágenes de **23 MB a 7.7 MB**, eliminando archivos redundantes y huérfanos.
3. **Auditoría de tono y simplificación:** Redacción comercial fluida tipo brochure (no ficha técnica densa), corrigiendo términos como "chispa" en diésel por "encendido por compresión", unificando el verbo "surtir", y **protegiendo estrictamente** los títulos aprobados por el cliente ("Los 7 Beneficios", "Tecnología Certificada", "Turbo • Competición", "Motos 2T • 110cc a 200cc").
4. **Vehículos 3D y Renders Cycles:** Integración de render 3D Cycles en Blender para el Audi Sportback de competición en BK3 Racing, junto a la Ford Raptor y la lancha deportiva náutica.
5. **Firma y Créditos de Autoría Editorial:** Integrada en la Contraportada (Página 16):
   `DESARROLLO DIGITAL: SYNTRA • YECKSON GONZÁLEZ • CONTACTO ↗` (con link directo al WhatsApp de Yeckson González con mensaje predefinido y espaciado vertical calibrado).
6. **Ajustes de UI de Alta Fidelidad (Último Commit):**
   - Hero en Beneficio 07 con títulos ampliados en toda la matriz de beneficios.
   - Textos más grandes en el Showroom Panorámico (Pág 14).
   - Guía de dosificación de Marine P2 compactada, con descripciones justificadas (`text-align: justify`) y mayor tamaño de fuentes.
   - Subtítulos de dosificación (`.bpc-tank-meta`) ordenados uniformemente en columna en Clásico.
   - Ampliación de la escala visual del pliego en pantallas Desktop (`1458x944px` en monitores 1080p, manteniendo márgenes de respiro superior e inferior).

---

## 🏗️ 2. Arquitectura Canónica de Páginas (16 Páginas / 8 Pliegos)

| Pág | Archivo WebP | Pliego | Contenido |
|:---:|:---|:---:|:---|
| **01** | `page-01.webp` | Portada | Portada interactiva BK3 Octane Booster con tacómetro y CTA *"ABRIR REVISTA"*. |
| **02** | `page-catalogo.webp` | Pliego 1 | Índice general de productos: 5 tarjetas satín con badges y accesos directos. |
| **03** | `page-manifiesto.webp` | Pliego 1 | Manifiesto tecnológico: 3 pilares, base química activa, seguridad y KPIs. |
| **04** | `page-moto-01.webp` | Pliego 2 | **BK3 Moto (P1):** Potenciador 2T / 110cc a 200cc, botella 250ml y beneficios. |
| **05** | `page-moto-02.webp` | Pliego 2 | **BK3 Moto (P2):** Respuesta dinámica y Guía de dosificación (10-15L y <10L). |
| **06** | `page-clasico-01.webp` | Pliego 3 | **BK3 Clásico (P1):** Gasolina 4T, uso diario y alta cilindrada. |
| **07** | `page-clasico-02.webp` | Pliego 3 | **BK3 Clásico (P2):** Guía de dosificación tri-pod (500ml, 1L, 5L) con subtítulos uniformes. |
| **08** | `page-racing-01.webp` | Pliego 4 | **BK3 Racing (P1):** Turbo y blindados, máxima exigencia de octanaje. |
| **09** | `page-racing-02.webp` | Pliego 4 | **BK3 Racing (P2):** Guía de dosificación con Raptor y Audi Sportback Blender Cycles. |
| **10** | `page-cetane-01.webp` | Pliego 5 | **BK3 Cetanium (P1):** Booster diésel, control de azufre y erradicación de hongos. |
| **11** | `page-cetane-02.webp` | Pliego 5 | **BK3 Cetanium (P2):** Guía de dosificación utilitarios y camiones de carga pesada. |
| **12** | `page-marine-01.webp` | Pliego 6 | **BK3 Performance Marine (P1):** Línea náutica, tolerancia a alcohol/metanol y escape libre. |
| **13** | `page-marine-02.webp` | Pliego 6 | **BK3 Performance Marine (P2):** Estación de dosificación con lancha rápida y textos justificados. |
| **14** | `page-beneficios-01.webp` | Pliego 7 | **Los 7 Beneficios (P1):** Showroom panorámico 5 botellas escala real + 3 pilares. |
| **15** | `page-beneficios-02.webp` | Pliego 7 | **Los 7 Beneficios (P2):** Matriz 2x2+1 con Hero en Beneficio 7 y garantía oficial. |
| **16** | `page-10.webp` | Contraportada | Información fiscal oficial, botón pulsante de WhatsApp BK3 y firma de autoría SYNTRA. |

---

## 🛠️ 3. Comandos de Trabajo Rápido

El proyecto cuenta con scripts configurados en `package.json`:

```bash
cd /home/yg/BK3_Brochure_Digital

# 1. Iniciar servidor de desarrollo local
npm run dev                  # Corre en http://localhost:3000

# 2. Compilar TODO (Índice, Manifiesto, Fichas de Producto y Sincronizar WebPs con cache-buster)
npm run build

# 3. Compilar solo Pliego 1 (Índice y Manifiesto)
npm run build:pliego1

# 4. Compilar solo Fichas de Producto (Págs 04 a 15 vía bk3kit)
npm run build:products && npm run build:sync

# 5. Desplegar a Vercel Producción
CI=1 NO_UPDATE_NOTIFIER=1 mise x node@26.2.0 -- vercel --prod --yes
```

---

## 🔒 4. Restricciones y Reglas Inquebrantables

1. **Datos Canónicos BK3 (Cero Alucinación):**
   - Empresa: **BK3 SOLUTIONS, C.A.**
   - RIF: **J-50640685-3**
   - Ciudad: **Valencia, Venezuela**
   - Cliente / Representante: **Safir Méndez Villasmil**
2. **Textos y Títulos Protegidos por Aprobación del Cliente:**
   - NO modificar los títulos de **Los 7 Beneficios** en la página 15.
   - Mantener el cintillo **"TECNOLOGÍA CERTIFICADA"**.
   - Mantener **"TURBO • COMPETICIÓN"** en Racing.
   - Mantener **"MOTOS 2T • 110cc A 200cc"** en BK3 Moto.
3. **Firma Editorial:**
   - Nombre del desarrollador: **Yeckson González** (NUNCA Guzmán).
   - Agencia / Firma: **SYNTRA**.
   - Teléfono / WhatsApp: `+584244325183`.

---

## 🚀 5. Próximo Paso Previsto

- **Revisión final de lectura por parte del cliente / Yeckson:** Lectura íntegra del folleto en vivo para detectar cualquier errata tipográfica menor.
- Si se aprueba sin observaciones, el folleto queda formalmente finalizado y entregado.
