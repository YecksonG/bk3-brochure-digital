# Guía Rápida de Edición y Compilación — BK3 Brochure Digital

Esta guía resume en 1 minuto cómo cambiar textos y recompilar el folleto digital sin complicaciones técnicas.

---

## 1. Dónde cambiar los textos (Fuente Única)

Todo el contenido del folleto está unificado en un solo archivo en la raíz del proyecto:

📄 **`contenido.json`** (o `/home/yg/BK3_Brochure_Digital/contenido.json`)

Dentro de este archivo JSON encontrarás:
- **Página 02 (Índice):** Clave `"catalogo"` (títulos, descripciones de uso, etiquetas de cada producto).
- **Página 03 (Manifiesto):** Clave `"manifiesto"` (los 3 pilares, base química activa, seguridad operativa y KPIs).
- **Páginas 04 a 15 (Fichas de Productos):** Claves `"moto-1"`, `"moto-2"`, `"clasico-1"`, `"clasico-2"`, `"racing-1"`, `"racing-2"`, `"cetane-1"`, `"cetane-2"`, `"marine-1"`, `"marine-2"`, `"beneficios-1"`, `"beneficios-2"`.

---

## 2. Cómo compilar y aplicar los cambios

Abre tu terminal en la carpeta `/home/yg/BK3_Brochure_Digital`:

### Opción A: Compilar TODO de una sola vez (Recomendado)
```bash
npm run build
```
*(Compila el Índice, el Manifiesto, todas las fichas de productos, sincroniza las imágenes WebP en alta definición y refresca la caché automáticamente).*

### Opción B: Compilar solo el Índice y Manifiesto (Págs 02 y 03)
```bash
npm run build:pliego1
```

### Opción C: Compilar solo fichas de productos (Págs 04 a 15)
```bash
npm run build:products && npm run build:sync
```

---

## 3. Cómo visualizar en el navegador

1. Iniciar servidor local si no está activo:
   ```bash
   npm run dev
   ```
2. Abrir en tu navegador:
   👉 **http://localhost:3000**
3. Si hiciste un cambio de texto, presiona **`Ctrl + F5`** (o `Shift + F5`) para recargar sin caché.

---

## 4. Estructura de Carpetas

- `index.html` → Visor web interactivo (Flipbook 3D).
- `contenido.json` → **Base de datos de textos del folleto.**
- `assets/pages_webp/` → Páginas renderizadas finales en ultra-resolución.
- `_archive/` → Archivo de scripts y pruebas históricas (no tocar, solo respaldo).
