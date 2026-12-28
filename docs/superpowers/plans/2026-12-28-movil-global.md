# Navegador móvil global Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:executing-plans (inline, como los rediseños previos).

**Goal:** Barra inferior + cabecera azul móvil en todas las páginas públicas <768px.

**Architecture:** `BarraInferiorMovil` y la nueva `CabeceraMovilGlobal` se montan en el layout; `HomeMovil` conserva su cabecera propia y deja la barra al layout. El Header global se oculta <768px salvo rutas excluidas.

**Tech Stack:** Next.js 15, Tailwind 3.4, lucide-react.

**Spec:** `docs/superpowers/specs/2026-12-28-movil-global-design.md`

## Global Constraints

- Solo <768px cambia; ≥768px idéntico en todo el sitio. Sin backend/DB/rutas nuevas.
- Backup: `C:\Users\PC\Desktop\backup-movil-global-20261228`. Sin commit/push hasta aprobación de capturas.

## Review Focus

- Duplicados en home: ni barra ni cabecera repetidas (la global excluye `/`).
- Rutas excluidas (panel/admin/login): sin barra, sin cabecera global, Header actual visible en móvil como hoy.
- Anclas de la hoja "Más" desde otras páginas: deben resolver a la home (`/#…`).
- Padding del footer solo donde hay barra inferior presente.

---

### Task 1: Helper de rutas + BarraInferior global

**Files:**
- Create: `src/lib/rutas-publicas.ts` — `RUTAS_SIN_NAVEGADOR_MOVIL`, `rutaSinNavegadorMovil(pathname)`, `rutaEsHome(pathname)`
- Modify: `src/components/home/mobile/BarraInferiorMovil.tsx` — `usePathname`, activo Inicio/Buscar, exclusión, `data-barra-inferior-movil`, anclas `/#…`
- Modify: `src/components/home/mobile/HomeMovil.tsx` — quitar render e import de la barra
- Test: `tests/home-movil-barra.test.ts` (mock `next/navigation` mutable)

- [ ] Tests de activo/exclusión → falla
- [ ] Implementar → pasa

### Task 2: Cabecera global + layout + Header + CSS

**Files:**
- Create: `src/components/layout/CabeceraMovilGlobal.tsx`
- Modify: `src/app/layout.tsx` — montar cabecera (tras Header) y barra (tras Footer)
- Modify: `src/components/layout/Header.tsx` — `max-md:hidden` salvo rutas excluidas
- Modify: `src/app/globals.css` — selector `body:has([data-barra-inferior-movil]) footer`
- Test: `tests/home-movil-global.test.ts`; actualizar `tests/home-movil-regresion.test.ts`

- [ ] Tests de cabecera por ruta (render en `/buscar`, vacío en `/` y `/panel`) → falla
- [ ] Implementar → pasa

### Task 3: Verificación

- [ ] `npm run typecheck` + `npm test` completos en verde
- [ ] Playwright 360px en `/`, `/buscar`, perfil (click), `/tucuman`, `/publica-tu-servicio`; controles 800/1366 sin cambios
- [ ] Capturas para aprobación; recién ahí commit/push
