# Auditoría final — Etapa 99

**Fecha:** 2026-12-11
**Entorno:** build de producción local (`next start -p 3000`), Supabase (session pooler).
**Alcance:** solo auditoría. No se modificó código de la aplicación.

## Resultado de lint y build

| Comando | Resultado |
|---|---|
| `npm run lint` | ✅ `EXIT=0` (2 warnings conocidos: `<img>` en `AsistenteIA.tsx` y `Destacados.tsx`) |
| `npm run build` | ✅ `EXIT=0` |

### Ajustes de entorno necesarios para poder compilar

No son cambios de código, pero sin ellos el build no corría:

1. Se eliminó la carpeta vacía `prisma/migrations/_add_reviews/`. Prisma fallaba con `P3015: Could not find the migration file at migration.sql`.
2. Se registró la migración `20261211000001_add_destacado_hasta` con `node scripts/migrate.mjs resolve --applied ...`. El SQL ya estaba aplicado en la base, pero faltaba la fila en `_prisma_migrations`; sin registrarla, `migrate deploy` intentaba re-aplicarla y fallaba.

## 1. Páginas públicas

| URL | `<title>` marca ×1 | `meta description` | `og:image` | `canonical` | Frases prohibidas | Puntuación "0" | Nombres capitalizados | Anuncios |
|---|---|---|---|---|---|---|---|---|
| `/` | ✅ `PoliserviciosNOA - Encontrá un profesional en el NOA` | ✅ 143 car. | ✅ `/opengraph-image` | ✅ `https://poliserviciosnoa.vercel.app` | ✅ | ✅ no hay puntaje visible | — | ✅ 0 marcadores |
| `/buscar` | ✅ `Búsqueda \| PoliserviciosNOA` | ✅ 50 car. | ✅ | ✅ `.../buscar` | ✅ | ✅ | ✅ Brenda Monroy / Mauricio Peralta | ✅ 0 |
| `/publica-tu-servicio` | ✅ `Publicá tu servicio \| PoliserviciosNOA` | ✅ 168 car. | ✅ | ✅ `.../publica-tu-servicio` | ❌ **"Totalmente gratis"** | ✅ | — | ✅ 0 |
| `/ayuda` | ✅ `Centro de ayuda \| PoliserviciosNOA` | ✅ 143 car. | ✅ | ⚠️ sin canonical: `noindex, nofollow` | ❌ **"Totalmente gratis"** | ✅ | — | ✅ 0 |
| `/tucuman` | ✅ `Profesionales en Tucumán \| PoliserviciosNOA` | ✅ 66 car. | ✅ | ✅ `.../tucuman` | ✅ | ✅ | ✅ | ✅ 0 |
| `/p/brenda-monroy-75ed` | ✅ `Brenda Monroy - Masajistas en San Miguel de Tucumán \| PoliserviciosNOA` | ✅ 48 car. | ✅ Cloudinary del perfil | ✅ `.../brenda-monroy-75ed` | ✅ | ✅ | ✅ H1 "Brenda Monroy" | ✅ 0 |
| `/tucuman/electricidad` | ✅ `Profesionales de Electricidad en Tucumán \| PoliserviciosNOA` | ✅ 72 car. | ✅ | ✅ `.../tucuman/electricidad` | ✅ | ✅ | ✅ "Mauricio Peralta" | ✅ 0 |

**Notas:**
- `/ayuda` declara `robots: noindex, nofollow`, por eso no lleva canonical. No es un fallo.
- No se encontró "Rubro ejemplo", "Reemplazá", "Transferis" ni "Ingresá antes de contactar" en ninguna página.
- No hay estrellas, reseñas ni puntajes renderizados en las páginas auditadas (los perfiles no tienen reseñas cargadas), por lo que no puede aparecer un "0".

## 2. Páginas que no deben tener anuncios

| URL | Marcadores AdSense | Resultado |
|---|---|---|
| `/registro` | 0 | ✅ |
| `/login` | 0 | ✅ |
| `/panel` (redirige a `/login` sin sesión) | 0 | ✅ |
| `/terminos` | 0 | ✅ |
| `/privacidad` | 0 | ✅ |
| `/politica-de-pagos` | 0 | ✅ |

## 3. Chequeos globales de anuncios

| Chequeo | Resultado | Evidencia |
|---|---|---|
| Anuncios activos | ⚠️ Apagados | `NEXT_PUBLIC_ADS_ACTIVO` y `NEXT_PUBLIC_ADSENSE_CLIENT` no están definidos en `.env` ni `.env.local`; `anunciosHabilitados()` devuelve `false`. |
| `/ads.txt` | ✅ 404 correcto | Corresponde a anuncios apagados (el prompt pide 200 solo si están activos). |
| Anuncio por encima del cartel de Destacados | ✅ N/A | `src/app/page.tsx:227` monta `<Destacados>` y el único slot de home está en la línea 396, muy por debajo. Además, 0 marcadores en el HTML. |
| Anuncio pegado a un botón de WhatsApp | ✅ N/A | En `/p/[slug]`, el slot `perfilFinal` está en la línea 191 (después de la galería) y los botones de WhatsApp en 267 y 351. Además, 0 marcadores. |

## 4. Hallazgos

### ❌ Etapa 02 — Precio coherente (hay que volver a correrla)

1. **"Totalmente gratis" visible en dos páginas:**
   - `src/app/publica-tu-servicio/page.tsx:307` → FAQ "¿Cuánto cuesta publicar?".
   - `src/app/ayuda/page.tsx:60` → misma FAQ.
   - El texto completo dice: *"Nada. Publicar es totalmente gratis: no hay suscripción, no hay comisiones y la plataforma no cobra por aparecer en las búsquedas."* Contradice el modelo de 12 meses gratis + Destacado pago.
2. **Páginas legales con el modelo viejo** (el Prompt 02 pide listarlas, no reescribirlas; las revisa Daniel):
   - `src/app/politica-de-pagos/page.tsx:17`: *"Para publicar tu perfil en PoliserviciosNOA necesitás una suscripción activa."*
   - `src/app/politica-de-pagos/page.tsx:24`: *"La suscripción se renueva automáticamente cada mes."*
   - `src/app/terminos/page.tsx:57`: *"La suscripción se renueva automáticamente cada mes y puede cancelarse desde el panel..."*
3. **La promo de fundadores está vencida en el código:**
   - `src/lib/precios.ts:19` → `fin: '2025-12-31'`.
   - Hoy es 2026-12-11, así que `promoFundadorVigente()` devuelve `false` y el banner "Publicá gratis hasta el..." no se muestra, mientras el FAQ sigue diciendo "totalmente gratis".
4. **Home con la misma inconsistencia:**
   - `src/app/page.tsx:413`: *"Es gratis y no hay comisiones."* No está en la lista literal del 99, pero contradice el modelo igual que las anteriores.

### ℹ️ Observaciones menores

- `src/app/publica-tu-servicio/page.tsx:25` define `TEXTO_GRATIS` pero no se usa en ningún lado (código muerto).
- `meta description` de `/buscar` (50 caracteres) y del perfil (48) son cortas; se pueden ampliar en la etapa 05, pero existen.

## 5. Conclusión

- **Build y lint:** ✅.
- **Metadatos, canonical, títulos, og:image, anuncios y puntajes:** ✅ en las 7 URLs auditadas.
- **Único bloqueo real:** los textos de precio → **volver a correr la etapa 02** (y que Daniel revise `/terminos` y `/politica-de-pagos`).
- No se tocó código de la app en esta auditoría.
