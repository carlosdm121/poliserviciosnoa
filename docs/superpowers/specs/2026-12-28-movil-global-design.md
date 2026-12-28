# Navegador móvil global (<768px) — Diseño

**Fecha:** 2026-12-28 · **Estado:** aprobada por el usuario (Fase 1) · **Sin commit/push hasta aprobación de capturas**

## Objetivo

Extender el lenguaje de app móvil ya aprobado en la home (cabecera azul + barra inferior fija) a todas las páginas públicas del sitio en `<768px`, sin tocar el contenido de cada página ni nada ≥768px.

## Alcance

- Solo `<768px` (`md:hidden`). Desktop y tablet quedan idénticos en todo el sitio.
- La barra inferior pasa de `HomeMovil` al `layout.tsx`; la home conserva su `CabeceraMovil` propia (con categorías) y no duplica barra ni cabecera.
- Rutas excluidas del navegador app (mantienen Header global actual en móvil): `/panel`, `/admin`, `/login`, `/registro`, `/verificar-whatsapp`, `/invitacion`, `/no-autorizado`, `/dev-card-preview` (`src/lib/rutas-publicas.ts`).
- Sin backend/DB/rutas nuevas; sin página nueva de favoritos (la pestaña sigue con aviso "Próximamente", como en la home).

## Componentes

### `BarraInferiorMovil` (global)
- Se monta una sola vez en el layout; `HomeMovil` deja de renderizarla.
- Estado activo según `usePathname()`: Inicio solo en `/`, Buscar en `/buscar…`; `aria-current` solo en el activo.
- En la hoja "Más", los enlaces de ancla pasan a `/#titulo-como-funciona` y `/#titulo-rubros` (en otras páginas resuelven a la home).
- En rutas excluidas retorna `null`. Lleva `data-barra-inferior-movil` para la reserva de padding del footer.

### `CabeceraMovilGlobal` (nueva, cliente)
- Cabecera azul `#0159DE` fija arriba (`sticky top-0 z-40`, `md:hidden`): botón atrás (`router.back()`), logo escudo → `/`, buscador (`GET /buscar?q=`), `CampanaMovil`, y `UbicacionMovil` debajo.
- No se muestra en `/` (la home usa `CabeceraMovil`) ni en rutas excluidas.

### Header global y footer
- `Header`: se oculta `<768px` en todas las páginas **excepto** las excluidas (donde sigue como hoy). ≥768px sin cambios.
- `globals.css`: la reserva inferior del footer pasa de `body:has([data-home-movil])` a `body:has([data-barra-inferior-movil])` (aplica en toda página pública móvil; en excluidas no hay barra y no se aplica).

## Verificación

- Tests: `home-movil-global` (helper de rutas + cabecera global por ruta), `home-movil-barra` (activo/exclusión con `usePathname` mockeado), regresión actualizada (regla del Header y selector CSS).
- Suite completa + typecheck en verde.
- Playwright 360px: `/`, `/buscar`, perfil público (click desde buscar), `/tucuman`, `/publica-tu-servicio`; controles 800px y 1366px sin cambios.
- Backup previo: `C:\Users\PC\Desktop\backup-movil-global-20261228`. Sin commit/push hasta aprobación de capturas.
