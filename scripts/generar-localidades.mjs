/**
 * Genera `prisma/data/cities-nacional.ts` desde la API de georef (IGN).
 *
 * Se corre una sola vez; el archivo generado se revisa y se commitea. No se
 * consulta la API en runtime ni en el build.
 *
 *   node scripts/generar-localidades.mjs
 *
 * Regla:
 *   1. Preferir "Entidad" y "Componente de localidad compuesta" (áreas urbanas).
 *      Si una provincia queda con menos de 5, se usan todas las categorías:
 *      en Corrientes, Formosa, La Pampa, Santa Cruz y Tierra del Fuego el
 *      dataset solo trae "Localidad simple".
 *   2. Descarta barrios: si el id cuelga del id de otra localidad incluida, es
 *      un componente interno.
 *   3. Deduplica por slug dentro de cada provincia.
 *   4. Descarta nombres fusionados ("Yerba Buena - Marcos Paz") cuando el
 *      primer segmento ya existe como localidad de la misma provincia.
 */
import { writeFileSync } from 'node:fs'

const API_GEOREF =
  'https://apis.datos.gob.ar/georef/api/localidades?max=5000&campos=id,nombre,categoria,provincia'
const SALIDA = new URL('../prisma/data/cities-nacional.ts', import.meta.url)

/** Id de provincia de georef → valor del enum Prisma. */
const PROVINCIAS = {
  '02': 'CABA',
  '06': 'BUENOS_AIRES',
  '10': 'CATAMARCA',
  '14': 'CORDOBA',
  '18': 'CORRIENTES',
  '22': 'CHACO',
  '26': 'CHUBUT',
  '30': 'ENTRE_RIOS',
  '34': 'FORMOSA',
  '38': 'JUJUY',
  '42': 'LA_PAMPA',
  '46': 'LA_RIOJA',
  '50': 'MENDOZA',
  '54': 'MISIONES',
  '58': 'NEUQUEN',
  '62': 'RIO_NEGRO',
  '66': 'SALTA',
  '70': 'SAN_JUAN',
  '74': 'SAN_LUIS',
  '78': 'SANTA_CRUZ',
  '82': 'SANTA_FE',
  '86': 'SANTIAGO_DEL_ESTERO',
  '90': 'TUCUMAN',
  '94': 'TIERRA_DEL_FUEGO',
}

/**
 * Entidades y componentes urbanos. Donde el dataset no los usa (Corrientes,
 * Formosa, La Pampa, Santa Cruz y Tierra del Fuego), se cae a todas las
 * categorías: si no, esas provincias quedan casi vacías.
 */
const CATEGORIAS_URBANAS = new Set(['Entidad', 'Componente de localidad compuesta'])
const TODAS_LAS_CATEGORIAS = new Set([
  ...CATEGORIAS_URBANAS,
  'Localidad simple',
])

/** Misma regla que `slugificar` de `src/lib/constantes.ts`. */
function slugificar(texto) {
  return texto
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 80)
}

/** Comillas simples para que el archivo generado siga el estilo del repo. */
function comillar(texto) {
  return `'${texto.replace(/\\/g, '\\\\').replace(/'/g, "\\'")}'`
}

// georef a veces tarda; sin timeout el script se cuelga para siempre.
const respuesta = await fetch(API_GEOREF, { signal: AbortSignal.timeout(120_000) })
if (!respuesta.ok) {
  throw new Error(`georef respondió ${respuesta.status}`)
}
const { localidades } = await respuesta.json()

const porProvincia = new Map()
const idsVistos = new Set()

for (const localidad of localidades) {
  if (idsVistos.has(localidad.id)) continue
  idsVistos.add(localidad.id)

  const province = PROVINCIAS[localidad.provincia.id]
  if (!province) {
    throw new Error(`Provincia desconocida: ${localidad.provincia.id}`)
  }

  if (!porProvincia.has(province)) porProvincia.set(province, [])
  porProvincia.get(province).push(localidad)
}

/** Filtra por categoría, descarta barrios, deduplica y quita fusiones. */
function seleccionar(filas, categorias, province) {
  const filtradas = filas.filter((fila) => categorias.has(fila.categoria))

  // Padres antes que hijos: un id más corto siempre es ancestro del más largo.
  const ordenadas = [...filtradas].sort((a, b) => a.id.length - b.id.length)
  const padres = []
  const candidatas = []
  let barrios = 0

  for (const fila of ordenadas) {
    if (padres.some((id) => fila.id !== id && fila.id.startsWith(id))) {
      barrios++
      continue
    }
    padres.push(fila.id)
    candidatas.push(fila)
  }

  const porSlug = new Map()
  let duplicadas = 0

  for (const fila of candidatas) {
    const slug = slugificar(fila.nombre)
    if (!slug) continue
    if (porSlug.has(slug)) {
      duplicadas++
      continue
    }
    porSlug.set(slug, { ...fila, slug, province })
  }

  // Fusiones: "Yerba Buena - Marcos Paz" no debe duplicar a Yerba Buena.
  const slugs = new Set(porSlug.keys())
  let fusiones = 0

  for (const [slug, fila] of [...porSlug]) {
    const [primera] = fila.nombre.split(' - ')
    if (primera === fila.nombre) continue
    const slugPrimera = slugificar(primera)
    if (slugPrimera !== slug && slugs.has(slugPrimera)) {
      porSlug.delete(slug)
      fusiones++
    }
  }

  return {
    finales: [...porSlug.values()].sort((a, b) => a.nombre.localeCompare(b.nombre, 'es')),
    barrios,
    duplicadas,
    fusiones,
  }
}

const elegidas = []

for (const [province, filas] of porProvincia) {
  let { finales, barrios, duplicadas, fusiones } = seleccionar(
    filas,
    CATEGORIAS_URBANAS,
    province,
  )
  let respaldo = ''

  if (finales.length < 5) {
    const todos = seleccionar(filas, TODAS_LAS_CATEGORIAS, province)
    finales = todos.finales
    barrios = todos.barrios
    duplicadas = todos.duplicadas
    fusiones = todos.fusiones
    respaldo = ' (todas las categorías)'
  }

  console.log(
    `${province.padEnd(22)} ${String(finales.length).padStart(3)} elegidas · ` +
      `${String(barrios).padStart(3)} barrios · ${String(duplicadas).padStart(2)} duplicadas · ` +
      `${fusiones} fusiones${respaldo}`,
  )

  elegidas.push(...finales)
}

const slugsRepetidos = new Set()
for (const { province, slug } of elegidas) {
  const clave = `${province}/${slug}`
  if (slugsRepetidos.has(clave)) {
    throw new Error(`Slug repetido: ${clave}`)
  }
  slugsRepetidos.add(clave)
}

const lineas = elegidas.map(
  ({ province, nombre, slug }) =>
    `  { province: Province.${province}, name: ${comillar(nombre)}, slug: ${comillar(slug)} },`,
)

const contenido = `import { Province } from '@prisma/client'

/**
 * Localidades urbanas de las 24 jurisdicciones, generadas desde georef (IGN).
 *
 * No editar a mano: se regenera con \`node scripts/generar-localidades.mjs\`.
 * La curaduría va en \`cities-base.ts\` y el respaldo "Otra localidad" se agrega
 * en \`cities.ts\`.
 *
 * Total: ${elegidas.length} localidades.
 */
export const CIUDADES_NACIONAL: { province: Province; name: string; slug: string }[] = [
${lineas.join('\n')}
]
`

writeFileSync(SALIDA, contenido, 'utf8')
console.log(`\n${elegidas.length} localidades escritas en prisma/data/cities-nacional.ts`)
