# 05 · SEO base: metadatos, Open Graph, sitemap y robots

Seguí el loop de `00-reglas.md`.

## Problema detectado
El HTML de la home no tiene `meta description`, etiquetas Open Graph ni `canonical`. Por eso, al compartir el link en WhatsApp o Facebook sale sin imagen ni descripción, y el sitio no aparece en buscadores.

## Tareas
1. En el layout raíz definí `metadataBase: new URL("https://poliserviciosnoa.com")`, `description`, `openGraph` (siteName, locale `es_AR`, type website, imagen 1200×630) y `twitter` (`summary_large_image`).
2. Imagen OG: si no existe, creá `app/opengraph-image.tsx` con `ImageResponse` usando el logo y los tokens de marca existentes. No uses imágenes externas.
3. Cada página pública debe tener `title`, `description` propia y `alternates.canonical`:
   - home, `/buscar`, `/publica-tu-servicio`, `/ayuda`, cada provincia y cada perfil.
   - Perfiles: `generateMetadata` con "{Nombre} — {Rubro} en {Ciudad}" y la foto del perfil como imagen OG.
4. Creá `app/sitemap.ts` con home, provincias, páginas legales y **todos los perfiles publicados** (leídos de la base), con `lastModified`.
5. Creá `app/robots.ts`: permitir todo excepto `/api/`, `/login`, `/registro`, `/panel` (ajustá a las rutas privadas reales que encuentres) y apuntar al sitemap.
6. En cada perfil agregá JSON-LD `LocalBusiness` solo con datos reales del perfil (nombre, rubro, ciudad, imagen, `aggregateRating` SOLO si hay reseñas).
7. `/buscar` con filtros vacíos sí se indexa; con query string usar `robots: { index: false }` para evitar duplicados.

## Verificación
```powershell
npm run build; npm start
(Invoke-WebRequest http://localhost:3000).Content | Select-String 'og:image|name="description"|rel="canonical"'
(Invoke-WebRequest http://localhost:3000/sitemap.xml).Content
(Invoke-WebRequest http://localhost:3000/robots.txt).Content
```

## Criterios de aceptación
- Las tres búsquedas de la home devuelven coincidencias.
- `sitemap.xml` lista perfiles reales.
- Ningún JSON-LD contiene datos inventados.

## Después (lo hace Daniel, no el agente)
Dar de alta el dominio en Google Search Console y enviar `https://poliserviciosnoa.com/sitemap.xml`.
