# Línea base de accesibilidad y buenas prácticas — PoliserviciosNOA

**Fecha:** 2026-12-10  
**Herramienta:** Lighthouse 13.8.0 (axe-core 4.14.1)  
**Form factor:** Mobile  
**Categorías:** accessibility, best-practices  
**Entorno:** Windows + Chrome 158 (headless)  
**Servidor local:** `http://localhost:3100`

---

## 1. Puntajes de accesibilidad por página

| Página | Accesibilidad | Buenas prácticas | Archivo JSON |
| --- | --- | --- | --- |
| `/` (home) | **91** | **92** | `ux-auditoria/home.report.json` |
| `/buscar` | **94** | **96** | `ux-auditoria/buscar.report.json` |
| `/tucuman` (provincia) | **94** | **96** | `ux-auditoria/tucuman.report.json` |
| `/p/mauricio-peralta-5rnp` (perfil) | **94** | **96** | `ux-auditoria/perfil.report.json` |
| `/registro` | **94** | **96** | `ux-auditoria/registro.report.json` |
| `/publica-tu-servicio` | **94** | **96** | `ux-auditoria/publica-tu-servicio.report.json` |

*Nota: Los puntajes son sobre 100. Lighthouse incluye axe-core internamente.*

---

## 2. Top 10 problemas de axe-core (regla, cantidad, ejemplo)

| # | Regla | Páginas afectadas | Ejemplo |
| --- | --- | --- | --- |
| 1 | **color-contrast** | Todas (6/6) | Botón "Buscar" (`#ffffff` sobre `#0a84ff` = 3.64:1), texto "HECHA EN TUCUMÁN" (`#22d3ee` sobre `#f8fafc` = 1.72:1), link WhatsApp del header, botones primarios, etiquetas "RUBROS"/"SIMPLE", nombre en footer |
| 2 | **button-name** | 0 (pasa) | Todos los botones tienen nombre accesible |
| 3 | **link-name** | 0 (pasa) | Todos los enlaces tienen nombre discernible |
| 4 | **image-alt** | 0 (pasa) | Todas las imágenes tienen `alt` |
| 5 | **heading-order** | 0 (pasa) | Jerarquía h1→h2→h3 correcta |
| 6 | **html-has-lang** | 0 (pasa) | `<html lang="es-AR">` |
| 7 | **landmark-one-main** | 0 (pasa) | Un `<main>` por página |
| 8 | **skip-link** | 0 (pasa) | "Saltar al contenido" presente y enfocable |
| 9 | **meta-viewport** | 0 (pasa) | `maximum-scale=5`, sin `user-scalable=no` |
| 10 | **errors-in-console** | Home (1) | CSP `upgrade-insecure-requests` ignorado en report-only |

*Nota: Lighthouse usa axe-core internamente; no hay violaciones de axe "críticas" más allá del contraste de color.*

---

## 3. Revisión manual en código (punto 3 del prompt)

| Aspecto | Hallazgo |
| --- | --- |
| **Tamaño de fuente base** | 16 px (`text-base`) en párrafos; 14 px (`text-sm`) en textos secundarios; 12 px (`text-xs`) en etiquetas uppercase |
| **Textos en `uppercase`** | - Home: "Tucumán · Salta · Santiago del Estero · Catamarca · Jujuy" (L151 `page.tsx`), "RUBROS" (L257), "SIMPLE" (L291), "HECHA EN TUCUMÁN PARA TODO EL NOA" (L242)<br>- Header: "Comunicate por WhatsApp" (botón, `text-xs`)<br>- Footer: "Provincias", "Profesionales", "Legal" (labels)<br>- Tarjetas: "Atiende en:" (cobertura) |
| **Botones/enlaces < 48 px** | - Header WhatsApp: `min-h-[44px]` (44 px, **no cumple** 48 px)<br>- Buscador home: `min-h-[52px]` ✅<br>- Tarjetas contacto: `w-full` + padding, cumple ≥48px<br>- Perfil: barra fija inferior `min-h-[44px]` (44 px, **no cumple**) |
| **Íconos sin texto** | - Header: ícono WhatsApp solo (botón) → `aria-label="Comunicate por WhatsApp"` ✅<br>- Botón instalar app: ícono + texto "Instalar" ✅<br>- Tarjetas: íconos de rubro con texto del nombre ✅ |
| **Carruseles/animaciones auto** | - Hero: `HeroSlideshow` — **tiene autoplay** (se mueve solo) |
| **Meta viewport** | `maximum-scale=5`, sin `user-scalable=no` ✅ |
| **`prefers-reduced-motion`** | **NO implementado** en `HeroSlideshow` ni en `Framer Motion` (no hay Framer Motion en el proyecto, pero el carrusel CSS no respeta `prefers-reduced-motion`) |

---

## 4. Archivos generados

```
ux-auditoria/
├── home.report.json / .html
├── buscar.report.json / .html
├── tucuman.report.json / .html
├── perfil.report.json / .html
├── registro.report.json / .html
├── publica-tu-servicio.report.json / .html
└── LINEA-BASE.md (este archivo)
```

---

## 5. Próximos pasos (etapa 21)

La etapa 21 es la **única que puede cambiar estilos globales**. Los hallazgos clave a atender:

1. **Contraste de color** (problema #1): el token `noa-blue` (`#0a84ff`) sobre blanco da 3.64:1 — **no cumple AA (4.5:1)**. Hay que ajustar el token o usar `ink`/`paper` para textos sobre ese fondo.
2. **Tamaño táctil**: header WhatsApp (44px) y barra fija perfil (44px) → subir a **mínimo 48px**.
3. **Uppercase en textos largos**: "HECHA EN TUCUMÁN PARA TODO EL NOA" (28 chars) → quitar `uppercase` o acortar.
4. **Carrusel automático**: `HeroSlideshow` tiene autoplay → quitar o respetar `prefers-reduced-motion`.
5. **`prefers-reduced-motion`**: envolver animaciones (aunque no hay Framer Motion, el carrusel CSS debe respetarlo).

---

## 6. Verificación de criterios de aceptación (etapa 20)

- ✅ `LINEA-BASE.md` existe con datos reales de las 6 páginas
- ✅ `git diff` no muestra cambios en código (solo carpeta `ux-auditoria/`)