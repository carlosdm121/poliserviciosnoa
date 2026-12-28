# Home móvil estilo Mercado Libre — plan de implementación

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Rehacer solo la home móvil (`<768px`) con estructura tipo app de Mercado Libre, conservando todas las secciones del home, el Asistente IA y la vista escritorio sin cambios.

**Architecture:** Capa móvil dedicada `md:hidden` con componentes de servidor y pequeñas islas cliente; el árbol actual de escritorio se conserva con envoltorios `hidden md:block`. Los datos salen de las consultas existentes de la home y se combinan con un helper puro testeable.

**Tech Stack:** Next.js 15 App Router, React 18, TypeScript, Tailwind CSS, lucide-react, Vitest (`react-dom/server`), Playwright para verificación visual.

**Spec:** `docs/superpowers/specs/2026-12-28-home-movil-estilo-mercado-libre-design.md`

**Backup:** `C:\Users\PC\Desktop\backup-home-movil-20261228-142306` (creado antes de editar).

## Global Constraints

- Solo cambia la home pública `/` por debajo de `768px`; escritorio y demás rutas no cambian visualmente.
- No se inventan profesionales, precios, promociones ni valoraciones. Campana, Favoritos y Urgencias usan “Próximamente”.
- Máximo 12 tarjetas de profesionales en móvil: Destacados primero, luego no destacados del pool de “Los mejor valorados”, sin repetir IDs; se completan bloques impares con tarjetas CTA reales.
- Sin scroll horizontal de página a 360px. Sin nuevas dependencias ni cambios de base de datos.
- “Publicá tu servicio” usa `BotonPublicarServicio`; WhatsApp usa `/api/contacto/[slug]`; Asistente IA se conserva.
- No hacer commit ni push hasta mostrar la captura responsive y obtener aprobación del usuario.

## Review Focus

- Perfil destacado con `id` repetido en el pool de búsqueda: debe aparecer una sola vez, en Destacados.
- Pool con menos de 12 perfiles o cantidad impar: no debe quedar una columna vacía; se agrega CTA real.
- Nombre, oficio o zona muy largos a 360px: deben truncarse sin ensanchar la página.
- Perfil sin imagen ni logo: debe mostrar inicial sobre fondo de marca, sin `<img>` roto.
- Home móvil con barra fija: el footer y el aviso `InstalarApp` no deben quedar tapados.

---

### Task 1: Lógica pura de selección y normalización móvil

**Files:**
- Create: `src/components/home/mobile/seleccion.ts`
- Test: `tests/home-movil-seleccion.test.ts`

**Interfaces:**
- Consumes: tipos existentes `PerfilDestacado` (`@/services/destacados`) y `PerfilResultadoBusqueda` (`@/server/search`), `PROVINCIAS` (`@/lib/constantes`). Solo `import type` para los tipos de servidor.
- Produces:
  - `MAX_PROFESIONALES_MOVIL = 12`
  - `seleccionarProfesionalesMovil<D extends { id: string }, N extends { id: string; heartsCount: number }>(destacados: readonly D[], pool: readonly N[], maximo = MAX_PROFESIONALES_MOVIL): { destacados: D[]; noDestacados: N[] }`
  - `TarjetaProfesionalMovilData = { id: string; slug: string; nombre: string; oficio: string; imagenUrl: string | null; inicial: string; ubicacion: string | null; destacado: boolean; corazones: number }`
  - `normalizarDestacado(p: PerfilDestacado): TarjetaProfesionalMovilData`
  - `normalizarPerfil(p: PerfilResultadoBusqueda): TarjetaProfesionalMovilData`

- [ ] **Step 1: Write failing tests** en `tests/home-movil-seleccion.test.ts`: orden y tope de 12; deduplicación por `id`; filtro `heartsCount > 0`; pool corto devuelve solo reales; `normalizarDestacado` y `normalizarPerfil` (empresa usa `tradeName`, persona usa `name`, fallback de oficio “Profesional”, inicial, ubicación con nombre legible de provincia, `imagenUrl` nula si no hay imagen).
- [ ] **Step 2: Run test to verify it fails**

Run: `npm test -- tests/home-movil-seleccion.test.ts`
Expected: FAIL (módulo inexistente).

- [ ] **Step 3: Implement `src/components/home/mobile/seleccion.ts`**

Reglas de `seleccionarProfesionalesMovil`: recortar `destacados` a `maximo`; excluir sus IDs del pool; del pool conservar `heartsCount > 0` en orden original; recortar a `maximo - destacadosMostrados.length`. `normalizarPerfil`: para `COMPANY` usar `tradeName ?? name`, si no `name`; `ubicacion` = ciudad + provincia legible (o `null`); `corazones = heartsCount`.

- [ ] **Step 4: Run test to verify it passes**

Run: `npm test -- tests/home-movil-seleccion.test.ts`
Expected: PASS.

---

### Task 2: Tarjeta móvil de profesional

**Files:**
- Create: `src/components/home/mobile/TarjetaProfesionalMovil.tsx`
- Test: `tests/home-movil-tarjeta.test.ts`

**Interfaces:**
- Consumes: `TarjetaProfesionalMovilData` de Task 1.
- Produces: `TarjetaProfesionalMovil({ perfil }: { perfil: TarjetaProfesionalMovilData }): React.ReactElement`.

- [ ] **Step 1: Write failing test** con `renderToStaticMarkup`, mocks de `next/image` y `next/link`: muestra nombre, oficio, ubicación, badge “Destacado” solo si `destacado`, enlace `/${slug}`, enlace `/api/contacto/${slug}`, imagen con `alt`, fallback con inicial si `imagenUrl` es null, clases `line-clamp-2`/`min-w-0`/`break-inside-avoid`.
- [ ] **Step 2: Run test to verify it fails**

Run: `npm test -- tests/home-movil-tarjeta.test.ts`
Expected: FAIL (módulo inexistente).

- [ ] **Step 3: Implement `TarjetaProfesionalMovil`**

Server component. `article` con `aria-labelledby={`perfil-movil-${slug}`}`, `mb-3 break-inside-avoid overflow-hidden rounded-2xl border border-line-card bg-paper shadow-card`. Imagen `next/image` con `fill`, `sizes="(max-width: 767px) 45vw, 0px"`, contenedor `relative aspect-[4/3] bg-[#EAF2FF]` y `object-cover`; sin imagen, bloque `bg-gradient-to-br from-noa-blue to-noa-deep` con inicial. Nombre `line-clamp-2 break-words`, oficio y ubicación `line-clamp-1 min-w-0`, corazón real solo si `corazones > 0`, botón WhatsApp `<a href={`/api/contacto/${slug}`} target="_blank" rel="noopener noreferrer">` con `min-h-[44px]`, icono `MessageCircle` y texto “WhatsApp”. El bloque superior (imagen + textos) enlaza al perfil; el botón WhatsApp es un enlace separado (sin anidar anchors).

- [ ] **Step 4: Run test to verify it passes**

Run: `npm test -- tests/home-movil-tarjeta.test.ts`
Expected: PASS.

---

### Task 3: Cabecera móvil con buscador, campana y ubicación

**Files:**
- Create: `src/components/home/mobile/CabeceraMovil.tsx` (server)
- Create: `src/components/home/mobile/CampanaMovil.tsx` (client)
- Create: `src/components/home/mobile/UbicacionMovil.tsx` (client)
- Test: `tests/home-movil-cabecera.test.ts`

**Interfaces:**
- Consumes: `PROVINCIAS_UI`, `leerProvincia`, `guardarProvincia` de `@/lib/provincia`; `next/image`, `next/link`; iconos `Search`, `Bell`, `MapPin`, `ChevronDown`, `X`.
- Produces:
  - `CabeceraMovil({ categorias }: { categorias: readonly { id: string; name: string; slug: string }[] })`
  - `CampanaMovil()` y `UbicacionMovil()` sin props.

- [ ] **Step 1: Write failing test** que mockea `next/image`, `next/link`, `CampanaMovil` y `UbicacionMovil`, renderiza `CabeceraMovil` y verifica: `<form action="/buscar" method="get">`, input `name="q"` con placeholder “Buscar servicios”, enlace “Todo” activo/subrayado, enlaces `/buscar?rubro=<slug>` de las categorías recibidas, y presencia de los componentes de campana y ubicación.
- [ ] **Step 2: Run test to verify it fails**

Run: `npm test -- tests/home-movil-cabecera.test.ts`
Expected: FAIL (módulo inexistente).

- [ ] **Step 3: Implement client pieces and header**

`UbicacionMovil`: `'use client'`; estado inicial `'tucuman'`, `useEffect` con `leerProvincia()`; `select` accesible `aria-label="Elegir provincia"` con `PROVINCIAS_UI`; al cambiar `guardarProvincia(slug)` y `window.location.href = `/${slug}`` (mismo comportamiento que `Header`). `CampanaMovil`: `'use client'`; botón `aria-label="Notificaciones (próximamente)"` con `aria-expanded`; popover `role="status"` con texto “Notificaciones” y “Próximamente: pronto vas a poder recibir avisos.”; cierra con Escape, clic fuera y botón Cerrar. `CabeceraMovil`: `header` solo móvil (sin `md:hidden` dentro; el padre lo oculta) con degradado `bg-[linear-gradient(180deg,#0159de_0%,#0159de_62%,#ffffff_100%)]`, logo circular `/logo-escudo-noa.webp` en `Link href="/"`, formulario de búsqueda GET, `CampanaMovil`, `UbicacionMovil` y fila de categorías `overflow-x-auto` con “Todo” subrayado en `text-noa-navy underline decoration-2 underline-offset-8` y el resto de rubros enlazados a `/buscar?rubro=<slug>`. Todos los botones/controles con foco visible y `min-h-[44px]`.

- [ ] **Step 4: Run test to verify it passes**

Run: `npm test -- tests/home-movil-cabecera.test.ts`
Expected: PASS.

---

### Task 4: Contenido móvil (banner, accesos, novedades, urgencias, grilla y barra inferior)

**Files:**
- Create: `src/components/home/mobile/iconos.ts`
- Create: `src/components/home/mobile/CarruselNovedades.tsx` (server)
- Create: `src/components/home/mobile/HomeMovil.tsx` (server)
- Create: `src/components/home/mobile/BarraInferiorMovil.tsx` (client)
- Test: `tests/home-movil-contenido.test.ts` (si el render completo requiere demasiados mocks, cubrir selección/orden con `seleccionarProfesionalesMovil` y render de `CarruselNovedades`; no dejar lógica sin test).

**Interfaces:**
- Consumes: Task 1 (`seleccionarProfesionalesMovil`, `normalizarDestacado`, `normalizarPerfil`), Task 2 (`TarjetaProfesionalMovil`), Task 3 (`CabeceraMovil`), `BotonPublicarServicio`, `rutaPorRol`, `NOMBRE_PAGINA`, `enlaceConsultaPortal`, `signIn`/`useSession`/`usePathname`.
- Produces:
  - `HomeMovil({ grupos, destacados, perfiles, googleHabilitado }: { grupos: GrupoMovil[]; destacados: PerfilDestacado[]; perfiles: PerfilResultadoBusqueda[]; googleHabilitado: boolean }): React.ReactElement`
  - `GrupoMovil = { id: string; name: string; slug: string; icon: string; categories: { id: string; name: string; slug: string; icon: string }[] }`

- [ ] **Step 1: Implement `iconos.ts`** con mapa explícito `ICONOS_RUBRO: Record<string, LucideIcon>` para los nombres de íconos de `prisma/data/categories.ts` y fallback `Sparkles` en el consumo. No usar `import * as Lucide`.
- [ ] **Step 2: Implement `CarruselNovedades`** con 4 tarjetas informativas reales (Publicá tu servicio → `/publica-tu-servicio`, Asistente IA → `#asistente-ia`, Cómo funciona → `#titulo-como-funciona`, Explorar rubros → `#titulo-rubros`), scroll-snap horizontal contenido en su tarjeta (`min-w-0 max-w-full overflow-x-auto`), sin autoplay, `role="region" aria-label="Novedades"`.
- [ ] **Step 3: Implement `BarraInferiorMovil`** `'use client'`: `<nav aria-label="Navegación inferior">` fija `fixed inset-x-0 bottom-0 z-40 border-t border-line bg-paper/95 backdrop-blur md:hidden` con `pb-[env(safe-area-inset-bottom)]`; 5 acciones de `min-h-[56px]`: Inicio (`Link /`), Buscar (`Link /buscar`), Publicar (`BotonPublicarServicio` con `googleHabilitado`), Favoritos (`button` que muestra aviso `role="status"` “Favoritos — Próximamente”), Más (`button` que abre hoja `role="dialog" aria-modal="true"` con enlaces reales: Mi cuenta/Ingresar según `useSession`, Centro de ayuda `/ayuda`, Contactanos `/soporte`, Cómo funciona `#titulo-como-funciona`, Rubros `#titulo-rubros`; cierra con Escape, clic fuera y botón Cerrar). Aviso temporal con `setTimeout` limpiado en cleanup.
- [ ] **Step 4: Implement `HomeMovil`**
  - Contenedor raíz `<div data-home-movil className="w-full min-w-0 max-w-full bg-surface md:hidden">` (el `md:hidden` vivirá acá; `CabeceraMovil` queda solo para móvil).
  - Selección round-robin de rubros por grupo: tabs = primeros 10; accesos rápidos = siguientes 10 (si no alcanza, completar con los primeros). Banner con `BotonPublicarServicio` (`className` de botón ancho) texto “Publicá tu servicio” + “Gratis, sin comisiones”.
  - Grilla inicial `grid grid-cols-2 gap-3 px-3`: `CarruselNovedades` + bloque Urgencias (`aside`, badge “Próximamente”, enlaces solo a rubros de urgencia presentes: slugs `plomeria`, `electricidad`, `gas-matriculado`, `cerrajeria`, `aire-acondicionado`, máximo 3; si no hay, texto y enlace a `/buscar`).
  - Bloque Destacados: `h2` “Destacados en tu zona”, subtítulo, `columns-2 gap-3` con `TarjetaProfesionalMovil` de `seleccionarProfesionalesMovil`; si la cantidad es impar agregar `TarjetaCta` (“Conocé el plan Destacado” → `/publica-tu-servicio#planes`); si es 0 mostrar una tarjeta CTA ancha con el mismo enlace (sin columnas vacías).
  - Bloque no destacados: `h2` “Los mejor valorados”, texto existente, tarjetas no destacadas; si es impar agregar CTA “Ver todos los profesionales” → `/buscar`; si es 0 mostrar CTA ancha “Explorá todos los profesionales” → `/buscar`. Ningún bloque supera 12 tarjetas de profesionales entre ambos.
  - `TarjetaCta` local: `article`/`div` con `mb-3 break-inside-avoid rounded-2xl border border-dashed border-noa-blue/30 bg-paper p-3 text-sm font-semibold text-noa-blue` y `min-h-[44px]`; texto `break-words`.
  - Incluir `<BarraInferiorMovil googleHabilitado={googleHabilitado} />` al final.
- [ ] **Step 5: Write/run tests de contenido**

Run: `npm test -- tests/home-movil-contenido.test.ts tests/home-movil-seleccion.test.ts tests/home-movil-tarjeta.test.ts tests/home-movil-cabecera.test.ts`
Expected: PASS. Verificar en el test que el orden de secciones es Destacados antes de Los mejor valorados, que ≤12 profesionales, y que “Próximamente” aparece en Urgencias y en el aviso de Favoritos/Campana.

---

### Task 5: Integración en la home y aislamiento de escritorio

**Files:**
- Modify: `src/app/page.tsx`
- Modify: `src/components/layout/Header.tsx`
- Modify: `src/components/legales/InstalarApp.tsx`
- Modify: `src/app/globals.css`
- Test: `tests/home-movil-regresion.test.ts` (estático, si aporta; mínimo verificar en página que árbol escritorio sigue y móvil usa `md:hidden`).

**Interfaces:**
- Consumes: Task 4 `HomeMovil`; `obtenerDestacadosHome`, `searchProfiles`, `grupos` existentes.
- Produces: home integrada.

- [ ] **Step 1: `page.tsx`**
  - Agregar `icon: true` al `select` de `categories` en la consulta de `grupos`.
  - Guardar `const destacados = await obtenerDestacadosHome(8)` antes del `return` y reutilizarlo en `Destacados` de escritorio.
  - Antes del hero, renderizar `<HomeMovil grupos={grupos} destacados={destacados} perfiles={perfiles} googleHabilitado={GOOGLE_HABILITADO} />`.
  - Envolver `<HeroSlideshow ... />`, `<Destacados ... />` y el bloque `{mejorValorados.length > 0 && (...)}` en `<div className="hidden md:block">` para que solo se vean en escritorio. El resto de las secciones queda igual, en el mismo orden y una sola vez.
  - Agregar `id="asistente-ia"` a la sección del Asistente IA (sin cambiar sus clases).
  - Pasar `<InstalarApp elevarSobreBarra />`.
- [ ] **Step 2: `Header.tsx`**
  - En el `<header>` raíz usar `className={cn('relative z-40', pathname === '/' && 'max-md:hidden')}`. No tocar el resto.
- [ ] **Step 3: `InstalarApp.tsx`**
  - Agregar prop opcional `elevarSobreBarra = false`; en el contenedor fijo usar `cn('fixed inset-x-0 z-20 flex items-center justify-center pointer-events-none', elevarSobreBarra ? 'bottom-[calc(5.25rem+env(safe-area-inset-bottom))] md:bottom-4' : 'bottom-4')`.
- [ ] **Step 4: `globals.css`**
  - Al final agregar regla acotada:
    ```css
    @media (max-width: 767px) {
      body:has([data-home-movil]) footer {
        padding-bottom: calc(5rem + env(safe-area-inset-bottom));
      }
    }
    ```
    (Comentar que reserva espacio para la barra fija solo en la home móvil.)
- [ ] **Step 5: Verificación automática**

Run: `npm run typecheck` → PASS.
Run: `npm test` → todos los tests PASS.

- [ ] **Step 6: Verificación visual y responsive**
  - Levantar la app (`npm run dev`) y con Playwright capturar home a 360×800, 390×844 y 1280×900.
  - A 360/390 verificar: `document.documentElement.scrollWidth <= window.innerWidth`, sin desbordes, cabecera móvil visible, Header global oculto, Destacados antes de Los mejor valorados, tarjetas reales ≤12, Asistente IA presente, barra inferior fija, footer no tapado, botones “Próximamente” y Urgencias.
  - A 1280 verificar que se ve igual que antes (Header global, hero, Destacados desktop, Mejor valorados desktop) y que la capa móvil y la barra inferior están ocultas.
  - Guardar capturas fuera del repo (por ejemplo `C:\Users\PC\Desktop\home-movil-360.png` y `home-escritorio-1280.png`) y mostrarlas al usuario.

- [ ] **Step 7: Entrega y espera de aprobación**
  - Listar cambios y cómo probar en celular.
  - No hacer commit ni push hasta que el usuario apruebe la captura.
