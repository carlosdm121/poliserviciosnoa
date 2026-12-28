# Home escritorio ≥1024px + cabecera/pie globales de PC — Diseño

**Fecha:** 2026-12-28 · **Estado:** aprobada por el usuario (alcance y paleta) · **Sin commit/push hasta aprobación de capturas**

## Objetivo

Rediseñar la versión PC (desde 1024px) de PoliserviciosNOA con estructura tipo marketplace (referencia visual, sin marca/colores/textos de Mercado Libre), aplicada a la home **y** a la cabecera/pie/tarjetas de **todas las páginas**. La versión responsive ya aprobada no cambia: móvil `<768px` y tablet `768–1023px` quedan exactamente como están en todo el sitio.

## Alcance

- Solo `lg:` (≥1024px). Todo componente tocado conserva su markup/clases `<lg` sin cambios visuales ni de comportamiento.
- Contenido máximo 1200px centrado; tarjetas sin estirar.
- Sin backend, sin DB, sin rutas nuevas. Sin datos inventados (sin precios/promociones/valoraciones/profesionales falsos).
- Backup previo en `C:\Users\PC\Desktop\backup-home-escritorio-20261228`.

## Paleta (tokens)

| Rol | Hex | Uso |
|---|---|---|
| Primario | `#0159DE` | Fondo cabecera PC, badges, foco |
| Azul proyecto | `#0860D0` | `noa-blue` actual (botones) |
| Azul profundo | `#0648A8` | Hover/degradados |
| Cian | `#22D3EE` | Acento (sol del logo) |
| Fondo | `#F8FAFC` | `surface` |
| Tarjeta | `#FFFFFF` | `paper` |
| Texto / secundario | `#0B1220` / `#64748B` | `ink` / `muted` |
| Borde | `#DCE8FB` | `line-card` |
| WhatsApp | `#25D366` | Solo botón de contacto |

Nuevo token: `noa.brand = #0159DE` en `tailwind.config.ts`. Sin amarillo (los badges actuales de `Destacados` no se reutilizan en la capa PC).

## Cambios globales (todas las páginas, solo ≥1024px)

### Cabecera (`src/components/layout/Header.tsx`)
- Fondo `noa-brand`, logo actual (`/logo-n.webp`, legible sobre azul por su contorno claro).
- Buscador ancho `Estoy buscando…` (`GET /buscar?q=…`) solo ≥lg; el ícono de búsqueda actual se oculta en ≥lg.
- Enlaces PC: Categorías (`/#titulo-rubros`), Publicar (modal real existente), Ayuda (`/ayuda`), Ingresar/Entrá y sesión con la lógica actual (`useSession`, roles, signOut intactos).
- Selector de provincia conserva comportamiento (`leerProvincia/guardarProvincia`, redirect `/{slug}`), recolorizado en ≥lg.
- `<lg` idéntico: barra navy de provincia + nav blanca + menú móvil. La regla `pathname === '/' && 'max-md:hidden'` (home móvil sin header global) se conserva.

### Pie (`src/components/layout/Footer.tsx`)
- Mismo contenido legal obligatorio (términos, privacidad, pagos, baja, arrepentimiento, libro de quejas) y contacto actuales.
- Grilla ≥lg de 5 columnas: marca+contacto, Explorar (Buscar, Categorías, Provincias, Cómo funciona), Profesionales (Publicar, Planes, Panel, Ayuda), **Servicios más buscados**, Legal.
- Servicios más buscados = top 6 rubros reales por perfiles publicados/aprobados (`profileCategory.groupBy` isPrimary + lookup slug). Consulta defensiva: ante error o sin datos, la columna no se renderiza. Footer pasa a Server Component `async`.
- `<lg` idéntico al actual.

### Favoritos y vistos (localStorage)
- `src/lib/personal.ts`: tipos `PerfilPersonal {slug,name,category,city,imageUrl}` y funciones puras: `alternarFavorito`, `registrarVisto` (dedupe por slug, mueve al frente, cap 12), `parsearLista` (JSON inválido → `[]`), lecturas cliente `leerFavoritos/leerVistos` con try/catch. Claves: `poliserviciosnoa:favoritos:v1`, `poliserviciosnoa:vistos:v1`.
- `BotonFavorito` (corazón, `aria-pressed`) visible solo ≥lg (`hidden lg:inline-flex`). Es **favorito** del navegador; no toca `BotonCorazon` (voto en servidor con login+contacto).
- `ProfessionalCard` suma prop opcional `mostrarFavorito?: boolean` (default `false`); se activa en home PC y en `ResultadosBusqueda` (buscar/provincias). La tarjeta móvil/tablet no cambia.
- `RegistrarVisto` (cliente, sin UI) se monta en `/p/[slug]` con el snapshot del perfil; foto = `perfil.images[0]?.url` (el select de `obtenerPerfilPublico` no trae `cardImage`) con fallback a `avatarUrl/logoUrl`.

## Home PC (`src/components/home/desktop/`)

Capa nueva `hidden lg:block` (`HomeDesktop`), espejo de `HomeMovil`. Recibe por props lo que `page.tsx` ya busca: `grupos`, `destacados` (8), `perfiles` (pool `searchProfiles({})`, primera página de 12), indicadores de confianza y `googleHabilitado`. El árbol actual pasa a `hidden md:block lg:hidden` (hero, destacados, mejor valorados) y las secciones compartidas (asistente, indicadores, rubros, provincias, instalar, cómo funciona, anuncio, CTA) se envuelven en `lg:hidden`.

Secciones, en orden:

1. **Banner** (`BannerDesktop`, cliente): carrusel manual `trabajo1-4.webp` a todo ancho, flechas/puntos, autoplay 6s que se pausa en hover/foco y no corre con `prefers-reduced-motion`. H1 con `sr-only`: "El profesional que necesitás, en tu zona."
2. **Superpuestas** (`TarjetasPersonales`, cliente lee storage): Tu favorito · Te puede interesar (mejor valorados del pool, fallback primeros del pool) · Visto recientemente. Mini-cards desde snapshot/pool, solapadas con `-mt-16`. **Sin favoritos ni vistos → no renderiza** (usuario nuevo).
3. **Accesos circulares**: 10 rubros intercalados por grupo (misma lógica que móvil), íconos de `mobile/iconos.ts` vía `iconoRubro`, link `/buscar?rubro={slug}`.
4. **Inspirado en lo último que viste** (cliente): candidatos del pool con igual `primaryCategory` que el último visto, máx. 4 `ProfessionalCard` con favorito; sin historial o sin coincidencias no renderiza. "Ver más" → `/buscar?q={rubro}`.
5. **Asistente IA**: se conserva `AsistenteIA` en wrapper `id="asistente-ia-desktop"` (el id actual queda para <lg).
6. **Beneficios de publicar**: 3 ítems reales de `/publica-tu-servicio` (sin comisiones, WhatsApp directo sin intermediarios, panel de métricas) + CTA "Publicá tu servicio" (`BotonPublicarServicio`).
7. **Promociones** (4 tarjetas, destinos reales): Plan Destacado `$15.000/mes` desde `PRECIOS.destacado` → `#planes`; Publicá gratis → alta real; Urgencias 24 hs "Próximamente" → `#urgencias-desktop`; Asistente IA → `#asistente-ia-desktop`. La promo fundador está vencida (31/12/2025) y **no** se muestra.
8. **Urgencias 24 hs**: misma regla móvil (slugs `plomeria`, `electricidad`, `gas-matriculado`; marcador "Próximamente"; links a rubros reales).
9. **Categorías**: tiles 6 por fila desde `grupos` (ícono+nombre → `/buscar?rubro=`), "Mostrar todas" expande la grilla completa (`aria-expanded`).
10. **Destacados**: grilla 4 cols (`xl:` 5) de `TarjetaDestacadoDesktop`: foto/logo/inicial, nombre, oficio, ciudad, badge azul "Destacado", favorito, botón WhatsApp a `/api/contacto/{slug}` (sin exponer número) y "Ver perfil". Sin destacados → estado CTA a planes.
11. **Cómo funciona**: 3 pasos actuales (`PASOS` de `page.tsx`, copiados en el componente desktop para no crear import circular).
12. Cierre: `BloqueAnuncio` (slot existente, solo si configurado), `AccesosPorProvincia`, indicadores (si ≥10) e `InstalarApp`.

`DoblePuerta` no se incluye en la capa PC (cabecera ya ofrece Buscar/Publicar); sigue en <lg.

## Verificación

- Tests nuevos: `home-escritorio-contenido` (secciones, WhatsApp, badge azul sin amarillo, precio real, urgencias, categorías), `home-escritorio-personal` (funciones puras + SSR vacío sin storage), `home-escritorio-regresion` (fuentes: `lg:` en page/header/footer, móvil intacto, `<InstalarApp elevarSobreBarra />` sigue).
- `npm run typecheck` + suite completa en verde (los tests móviles/regresión existentes deben seguir pasando: la aserción `className="hidden md:block"` de `home-movil-regresion` se actualiza a la nueva cadena con `lg:hidden`).
- Playwright con Chrome del sistema en 1024/1366/1920: sin scroll horizontal, capas correctas, cabecera azul y footer nuevo en otra página (ej. `/buscar`), favoritos/vistos con storage sembrado, y control 390/800 sin cambios.
- Sin commit/push hasta aprobación de capturas del usuario.
