# Home escritorio ≥1024px + globales de PC Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:executing-plans to implement this plan task-by-task in this session (inline, como el rediseño móvil).

**Goal:** Capa home PC ≥1024px estilo marketplace + cabecera/pie/favoritos/vistos globales solo en PC, sin tocar <1024px.

**Architecture:** `HomeDesktop` (`hidden lg:block`) espejo de `HomeMovil`, alimentada por los datos que `page.tsx` ya busca; árbol actual con `lg:hidden`. Header/Footer globales restyleados con variantes `lg:`; favoritos/vistos en `localStorage` vía `src/lib/personal.ts`.

**Tech Stack:** Next.js 15 App Router RSC/client, Tailwind 3.4, lucide-react, Prisma (solo lectura en footer).

**Spec:** `docs/superpowers/specs/2026-12-28-home-escritorio-global-design.md`

## Global Constraints

- Solo ≥1024px cambia; móvil `<768px` y tablet `768–1023px` sin cambios visuales ni de comportamiento en todo el sitio.
- Sin backend/DB/rutas nuevas; sin datos inventados; promo fundador vencida no se muestra.
- Backup previo: `C:\Users\PC\Desktop\backup-home-escritorio-20261228`. Sin commit/push hasta aprobación de capturas (reemplaza los pasos de commit por tarea).

## Review Focus

- Storage corrupto/vacío (`localStorage` inválido): listas → `[]`, secciones personales ocultas, nunca crash.
- Slug favorito/visto fuera del pool de 12: se renderiza desde snapshot, sin romper.
- DB caída al cargar el footer: try/catch, columna "Servicios más buscados" oculta, resto del footer normal.
- Hydration: componentes de storage renderizan `null`/estado inicial en SSR y leen en `useEffect`.
- `home-movil-regresion.test.ts` aserta `className="hidden md:block"`: actualizar la aserción a la cadena con `lg:hidden` sin debilitar el resto.

---

### Task 1: Tokens + storage personal

**Files:**
- Modify: `tailwind.config.ts` (agregar `noa.brand: '#0159DE'`)
- Create: `src/lib/personal.ts` — `PerfilPersonal`, `CLAVES`, `parsearLista`, `alternarFavorito`, `registrarVisto`, `leerFavoritos`, `leerVistos`, `guardarFavoritos/Vistos` (cap 12, dedupe por slug)
- Create: `src/components/favoritos/BotonFavorito.tsx` (cliente; `hidden lg:inline-flex`; Heart fill según estado; `aria-pressed`)
- Create: `src/components/perfil/RegistrarVisto.tsx` (cliente; registra snapshot en mount; `null`)
- Test: `tests/home-escritorio-personal.test.ts`

- [ ] Test de funciones puras (alternar agrega/quita, registrar dedupe+cap+orden, parse inválido → `[]`, SSR de `BotonFavorito` sin estado guardado) → falla
- [ ] Implementar mínimo → test pasa
- [ ] `ProfessionalCard`: prop opcional `mostrarFavorito` + `BotonFavorito` con snapshot (`image?.url ?? avatarUrl ?? logoUrl`); `ResultadosBusqueda` pasa `mostrarFavorito`
- [ ] Montar `RegistrarVisto` en `src/app/p/[slug]/page.tsx` (`images[0]?.url ?? avatarUrl ?? logoUrl`, rubro `rubroPrincipal(perfil)?.name`)

### Task 2: Cabecera y pie globales PC

**Files:**
- Modify: `src/components/layout/Header.tsx` — variantes `lg:`: fondo `noa-brand`, buscador ancho `GET /buscar?q=`, enlaces Categorías/Publicar/Ayuda/Ingresar, ocultar ícono lupa en ≥lg; <lg intacto (incl. `max-md:hidden` en home)
- Modify: `src/components/layout/Footer.tsx` — `async`, query top 6 rubros reales con try/catch, columna "Servicios más buscados" (`hidden lg:block` cuando hay datos), grilla `lg:grid-cols-5`; <lg intacto
- Test: `tests/home-escritorio-regresion.test.ts` (aserciones de fuente para header/footer)

- [ ] Escribir test de regresión/fuente → falla
- [ ] Implementar → test pasa; `home-movil-regresion` sigue verde

### Task 3: HomeDesktop (secciones 1–12)

**Files:**
- Create: `src/components/home/desktop/HomeDesktop.tsx` (server; composición + indicadores + `AccesosPorProvincia` + `InstalarApp` + `BloqueAnuncio`)
- Create: `.../desktop/BannerDesktop.tsx` (cliente; autoplay 6s con pausa hover/foco y reduced-motion; `sr-only` H1; flechas/puntos)
- Create: `.../desktop/TarjetasPersonales.tsx` (cliente; lee storage; sin favorito/visto → `null`)
- Create: `.../desktop/InspiradoDesktop.tsx` (cliente; mismo `primaryCategory` del último visto; sin match → `null`)
- Create: `.../desktop/CategoriasDesktop.tsx` (cliente; 12 tiles + Mostrar todas)
- Create: `.../desktop/TarjetaDestacadoDesktop.tsx` (badge azul, favorito, WhatsApp `/api/contacto/{slug}`)
- Modify: `src/app/page.tsx` — render `<HomeDesktop …/>` tras `HomeMovil`; wrappers viejos `hidden md:block lg:hidden`; secciones compartidas envueltas en `lg:hidden`; actualizar aserción en `tests/home-movil-regresion.test.ts`
- Modify: `src/components/home/mobile/HomeMovil.tsx` — solo `export` en `repartirRubrosPorGrupo` (sin cambio de comportamiento)
- Test: `tests/home-escritorio-contenido.test.ts`

- [ ] Test de contenido (renderToString con datos fake: banner H1, accesos, promos con `$15.000`, urgencias "Próximamente", categorías 6/fila + "Mostrar todas", destacados WhatsApp sin amarillo, beneficios, cómo funciona) → falla
- [ ] Implementar mínimo → test pasa

### Task 4: Verificación

- [ ] `npm run typecheck` y `npm test` completos en verde
- [ ] Dev server (`npm run dev -- -H 0.0.0.0`, puerto libre, un solo proceso) + Playwright/Chrome del sistema: capturas 1024/1366/1920 (home + `/buscar` para header/footer global), storage sembrado para favorito/visto/inspirado, control 390 y 800 sin cambios
- [ ] Listar archivos modificados y pedir aprobación de capturas; recién ahí commit/push
