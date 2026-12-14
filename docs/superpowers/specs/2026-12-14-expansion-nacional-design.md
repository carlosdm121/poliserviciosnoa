# Expansión nacional: 24 provincias y localidades

Fecha: 2026-12-14
Estado: para revisión

## Objetivo

Pasar de las 5 provincias del NOA a las 24 jurisdicciones del país (23 provincias
y CABA) con una lista de localidades urbanas de aproximadamente 850 a 900
entradas, sin romper los perfiles existentes ni el SEO.

Hoy el catálogo tiene 77 localidades con nombre en las 5 provincias del NOA y una
fila “Otra localidad” por provincia (82 filas sembradas). El resto del país no
existe en la base: un profesional de Córdoba no puede registrarse y una búsqueda
en Buenos Aires no devuelve nada.

## Decisiones

1. **Cobertura completa desde el día 1.** Las 24 provincias se muestran en la
   home, el footer, los selectores y las landings. No hay activación progresiva
   por provincia.
2. **Localidades urbanas, no las 4.037.** El dataset oficial tiene 4.037
   localidades censales; la mayoría son parajes rurales. Se cargan solo las
   áreas urbanas consolidadas (ver sección 1).
3. **Un solo origen para las provincias.** Nombre, slug y capital viven en un
   módulo sin Prisma que consumen tanto el servidor como el middleware.
4. **No se pre-renderizan 1.368 páginas.** Se pre-renderizan solo las 24
   landings de provincia; las combinaciones con rubro y ciudad quedan dinámicas
   con la caché de una hora que ya existe.
5. **CABA se muestra como “Ciudad de Buenos Aires”** y Tierra del Fuego como
   “Tierra del Fuego” (sin la cola de Antártida e Islas).
6. **No se agrega población** ni orden por tamaño: los datos de población por
   localidad no están disponibles en un formato utilizable, y el criterio
   urbano alcanza para el producto.
7. **“Otra localidad” en las 24 provincias.** Hoy cada provincia del NOA tiene
   esa fila de respaldo para quien trabaja en una zona sin localidad propia. Se
   replica en las 19 nuevas: sin ella, un profesional rural de Córdoba no tiene
   la misma salida que uno de Tucumán. Va siempre al final de su provincia.

## 1. Datos de localidades

### Fuente

API de georef (IGN): `GET https://apis.datos.gob.ar/georef/api/localidades?max=5000`.
Devuelve 4.037 registros con `id`, `nombre`, `categoria`, `provincia` y
`departamento`. No incluye población.

Distribución por categoría:

| Categoría | Registros |
| --- | --- |
| Localidad simple | 3.099 |
| Entidad | 687 |
| Componente de localidad compuesta | 251 |

Las ciudades grandes están en las dos últimas categorías: Rosario, Neuquén, Paraná
y San Miguel de Tucumán son “Componente”; Córdoba, Mar del Plata y Salta son
“Entidad”. Las “Localidad simple” son rurales o barrios sueltos.

### Regla de selección

1. Quedarse con `Entidad` y `Componente de localidad compuesta`.
2. **Descartar barrios.** Los `id` son jerárquicos: si el `id` de un registro
   empieza con el `id` de otra localidad incluida de la misma provincia, es un
   componente interno y no una ciudad. Ejemplo: La Floresta (`1401401002`) cuelga
   de Córdoba (`14014010`).
3. **Deduplicar por provincia y slug.** El dataset repite la misma ciudad en dos
   categorías: Córdoba aparece como “Entidad” y como “Componente”.
4. **Fusiones.** Algunos nombres vienen con dos localidades unidas por “ - ”
   (Yerba Buena - Marcos Paz). Si el primer segmento ya existe como ciudad
   cargada, se conserva la existente y se descarta la generada. Si no existe, se
   conserva el nombre completo.
5. **Sumar las 77 actuales con nombre y las 24 capitales.** Ninguna localidad ya
   cargada puede desaparecer, y ninguna provincia puede quedar sin su capital.
6. **Orden:** capital primero y “Otra localidad” al final. En las provincias
   nuevas el resto va alfabético; las 5 existentes conservan su orden curado.

Resultado esperado: entre 850 y 900 localidades con nombre, más la fila “Otra
localidad” en cada una de las 24 provincias.

### Generación y archivos

La lista se genera una sola vez y se commitea. No se consulta la API en runtime
ni en el build.

- `scripts/generar-localidades.mjs`: baja el dataset, aplica la regla y escribe
  `prisma/data/cities-nacional.ts`. Mapea la provincia por el `id` de georef
  (`02`, `06`, …), que es estable, no por nombre: CABA y Tierra del Fuego traen
  nombres largos distintos de los que se muestran. Imprime por provincia el
  total, los barrios descartados, los duplicados y los choques con las
  existentes. Falla si una provincia queda vacía o si hay slugs repetidos.
- `prisma/data/cities-base.ts`: las 77 localidades actuales con nombre, con sus
  notas y su curaduría. No se regenera nunca. El bloque que generaba “Otra
  localidad” sale de acá.
- `prisma/data/cities.ts`: une base y nacional, agrega “Otra localidad” a cada
  una de las 24 provincias, deduplica por `province + slug` (gana la base) y
  respeta el orden de entrada (capital primero, respaldo al final). El seed
  sigue importando `CIUDADES` de acá, sin cambios.

El archivo generado se revisa antes de commitear: la lista de descartes que
imprime el script es la que permite detectar un barrio que la regla no atrapó.

## 2. Modelo y migración

`Province` pasa de 5 a 24 valores. No se toca `City`: ya cuelga de `Province` y
es único por `(province, slug)`.

| Enum | Nombre | Slug | Capital |
| --- | --- | --- | --- |
| BUENOS_AIRES | Buenos Aires | buenos-aires | La Plata |
| CABA | Ciudad de Buenos Aires | caba | Ciudad de Buenos Aires |
| CATAMARCA | Catamarca | catamarca | San Fernando del Valle de Catamarca |
| CHACO | Chaco | chaco | Resistencia |
| CHUBUT | Chubut | chubut | Rawson |
| CORDOBA | Córdoba | cordoba | Córdoba |
| CORRIENTES | Corrientes | corrientes | Corrientes |
| ENTRE_RIOS | Entre Ríos | entre-rios | Paraná |
| FORMOSA | Formosa | formosa | Formosa |
| JUJUY | Jujuy | jujuy | San Salvador de Jujuy |
| LA_PAMPA | La Pampa | la-pampa | Santa Rosa |
| LA_RIOJA | La Rioja | la-rioja | La Rioja |
| MENDOZA | Mendoza | mendoza | Mendoza |
| MISIONES | Misiones | misiones | Posadas |
| NEUQUEN | Neuquén | neuquen | Neuquén |
| RIO_NEGRO | Río Negro | rio-negro | Viedma |
| SALTA | Salta | salta | Salta |
| SAN_JUAN | San Juan | san-juan | San Juan |
| SAN_LUIS | San Luis | san-luis | San Luis |
| SANTA_CRUZ | Santa Cruz | santa-cruz | Río Gallegos |
| SANTA_FE | Santa Fe | santa-fe | Santa Fe |
| SANTIAGO_DEL_ESTERO | Santiago del Estero | santiago-del-estero | Santiago del Estero |
| TIERRA_DEL_FUEGO | Tierra del Fuego | tierra-del-fuego | Ushuaia |
| TUCUMAN | Tucumán | tucuman | San Miguel de Tucumán |

Migración aditiva con `ALTER TYPE ... ADD VALUE` por cada valor nuevo. Los cinco
valores actuales conservan su posición. No hay backfill.

El seed ya hace `upsert` por `province_slug` y nunca borra: los perfiles,
coberturas y las localidades creadas desde el admin quedan intactos.

## 3. Fuente única de provincias

Archivo nuevo `src/lib/provincias-datos.ts`, sin imports de runtime (solo un
`import type` de Prisma, que se borra al compilar). Exporta
`PROVINCIAS_DATOS` como un objeto `as const satisfies Record<Province, { nombre,
slug, capital }>`: el `as const` conserva los slugs como literales (los necesita
`ProvinceSlug`) y el `satisfies` obliga a completar las 24 cuando cambie el enum.
El archivo se escribe en el orden de presentación —Tucumán primero, el resto
alfabético— y de ahí sale `PROVINCIAS_LISTA`.

Consumidores:

- `src/lib/constantes.ts`: arma `PROVINCIAS`, `PROVINCIAS_LISTA` y
  `provinceDesdeSlug`. El orden de la lista es Tucumán primero (es la provincia
  de lanzamiento y la home marca la primera como activa) y el resto alfabético.
- `src/lib/provincia.ts`: deriva `PROVINCIAS_VALIDAS` y `PROVINCIAS_UI`, sin
  slugs escritos a mano. `obtenerProvinciaInicial` valida la cookie contra esa
  lista. El default sigue siendo `tucuman`.
- `src/app/admin/perfiles/page.tsx` y `src/app/admin/catalogo/page.tsx`: usan
  `PROVINCIAS` compartido en lugar de sus `Record<Province, string>` locales.
  Hoy leen el mapa como etiqueta; pasan a leer `.nombre`.

## 4. Middleware: slugs de provincia reservados

El middleware reescribe a `/p/...` cualquier URL de un solo segmento que parezca
slug de perfil (`^[a-z0-9]+(?:-[a-z0-9]+)*-[a-z0-9]{4}$`). Con las 24 provincias,
cuatro caen en ese patrón y hoy se romperían:

- `/santa-cruz`
- `/san-juan`
- `/san-luis`
- `/entre-rios`

Antes de evaluar `SLUG_PERFIL`, el middleware consulta si el segmento es un slug
de provincia (`lib/provincia.ts`, sin Prisma) y en ese caso no reescribe. Un test
cubre los cuatro casos y verifica que un slug de perfil real siga reescribiendo.

## 5. Páginas, build y SEO

- `generateStaticParams` de `/[provincia]/[[...filtros]]` hoy genera 285 páginas
  (5 provincias × 57 rubros). Con 24 serían 1.368, cada una con consultas a
  Supabase durante el build. Pasa a devolver solo las 24 landings de provincia.
  Las páginas de rubro y ciudad quedan dinámicas con `revalidate = 3600`, que ya
  está configurado: la primera visita las renderiza y queda en caché una hora.
- El sitemap no cambia: ya lista solo combinaciones con perfiles publicados y
  las páginas sin resultados ya salen con `robots: { index: false }`. Agregar
  provincias vacías no genera contenido fino indexable.
- La home, el footer y el asistente iteran `PROVINCIAS_LISTA`; el header itera
  `PROVINCIAS_UI`. Los dos salen del mismo origen, así que las 24 aparecen sin
  tocar cada pantalla. La home muestra los chips con `flex-wrap` y el texto
  “24 provincias” sale de la longitud de la lista.
- El catálogo que viaja en el HTML de registro, panel, publicación y admin de
  espacios pasa de ~5 KB a ~60-70 KB. Se acepta: sigue siendo una sola request
  y evita agregar un endpoint de ciudades por provincia.

## 6. Textos que quedan desactualizados

- **Términos y condiciones** enumera hoy las cinco provincias del NOA
  (`src/app/terminos/page.tsx`). Se reemplaza por “en todo el territorio de la
  República Argentina”: si no, el texto legal queda falso en cuanto se registre
  el primer profesional de otra provincia.
- La marca y los textos que dicen “NOA” (nombre del sitio, metadatos de la home
  y del layout, descripción de `/buscar`, footer) **no se tocan en este cambio**.
  Renombrar la marca arrastra dominio, redes y contenido; es una decisión aparte.

## 7. Verificación

- Test del catálogo: 24 provincias, slugs únicos, capital presente en cada una,
  “Otra localidad” presente y última en cada provincia, sin `(province, slug)`
  repetido y sin localidades de otra provincia.
- Test del middleware: los cuatro slugs reservados no se reescriben; un slug de
  perfil sí.
- `npm run typecheck`, `npm test` y build de producción con las 24 landings.
- Smoke manual: `/santa-cruz` abre la provincia, `/caba` abre CABA, el registro
  permite elegir una provincia nueva y una búsqueda en ella no rompe.

## Fuera de alcance

- Cargar las 4.037 localidades (opción B).
- El cambio de marca y de los textos que dicen “NOA” (ver sección 6).
- Población, orden por tamaño o jerarquía de ciudades.
- Endpoint de ciudades por provincia.
- Cambios al buscador, al carrusel de destacados, a los precios o al asistente.

## Riesgos

- El dataset puede traer nombres fusionados o barrios que la regla no atrape. Se
  mitiga revisando el archivo generado y la lista de descartes antes de commitear;
  el admin puede desactivar o reasignar localidades después.
- El admin de catálogo pasa a listar ~850 ciudades en tres selects. Es más
  pesado, pero es una pantalla de uso interno.
- El seed hace ~850 upserts secuenciales contra Supabase. Con la base lenta puede
  tardar minutos; se corre una sola vez.
