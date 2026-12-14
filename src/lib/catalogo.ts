import { GRUPOS } from '@/../prisma/data/categories'

/**
 * Devuelve el nombre legible del rubro dado su slug.
 * Ej.: 'electricidad' → 'Electricidad'
 */
export function obtenerNombreRubro(slug: string): string | undefined {
  for (const grupo of GRUPOS) {
    const cat = grupo.categories.find((c: { slug: string }) => c.slug === slug)
    if (cat) return cat.name
  }
  return undefined
}

/**
 * Devuelve todos los rubros con su nombre y slug.
 * Útil para generateStaticParams.
 */
export function obtenerRubrosConSlug(): { name: string; slug: string }[] {
  const rubros: { name: string; slug: string }[] = []
  for (const grupo of GRUPOS) {
    for (const cat of grupo.categories) {
      rubros.push({ name: cat.name, slug: cat.slug })
    }
  }
  return rubros
}

/**
 * Devuelve los rubros que tienen al menos un perfil publicado en una provincia.
 * Se usa en la página de provincia para enlazar solo rubros con oferta.
 */
export async function obtenerRubrosConPerfiles(
  provinciaSlug: string,
): Promise<{ name: string; slug: string; count: number }[]> {
  const { prisma } = await import('@/lib/prisma')
  const { PROVINCIAS, PROVINCIAS_LISTA } = await import('@/lib/constantes')
  const { contarPerfilesPublicos } = await import('@/server/search')

  const provEnum = PROVINCIAS_LISTA.find(
    (k) => PROVINCIAS[k].slug === provinciaSlug,
  )

  if (!provEnum) return []

  const todosRubros = obtenerRubrosConSlug()
  const conPerfiles: { name: string; slug: string; count: number }[] = []

  for (const rubro of todosRubros) {
    const count = await contarPerfilesPublicos({
      rubro: rubro.slug,
      provincia: provEnum,
    })
    if (count > 0) {
      conPerfiles.push({ ...rubro, count })
    }
  }

  return conPerfiles.sort((a, b) => b.count - a.count)
}

/**
 * Sinónimos que la gente usa para nombrar un oficio.
 *
 * El nombre del rubro alcanza para "masajista" → "Masajistas", pero no para
 * "plomero" → "Plomeria". Las claves van normalizadas (sin tildes, minúsculas)
 * y los valores son slugs reales del catálogo.
 */
const SINONIMOS_RUBRO: Record<string, readonly string[]> = {
  plomeria: ['plomero', 'canilla', 'cano', 'desague', 'destapacion', 'filtracion', 'inodoro', 'termotanque', 'perdida', 'fuga', 'inundacion', 'inunda', 'bano', 'ducha'],
  electricidad: ['electricista', 'enchufe', 'cortocircuito', 'tablero', 'luminaria', 'cable', 'luz', 'apagon', 'tension'],
  'gas-matriculado': ['gasista', 'gas', 'calefon', 'estufa', 'caldera', 'hornalla', 'anafe'],
  albanileria: ['albanil', 'ladrillo', 'revoque', 'contrapiso', 'mamposteria', 'pared', 'grieta', 'raja'],
  pintura: ['pintor', 'pintura', 'pintar', 'barniz', 'laca'],
  carpinteria: ['carpintero', 'placard', 'madera', 'mueble'],
  herreria: ['herrero', 'reja', 'porton', 'soldar', 'soldadura'],
  cerrajeria: ['cerrajero', 'cerradura', 'llave', 'candado', 'cerrojo'],
  'aire-acondicionado': ['aire', 'refrigeracion', 'heladera', 'freezer', 'split'],
  'pisos-ceramicos': ['piso', 'ceramico', 'ceramica', 'porcelanato'],
  'durlock-yeseria': ['durlock', 'yeso', 'yesero', 'yeseria'],
  'techistas-impermeabilizacion': ['techo', 'gotera', 'impermeabilizacion', 'tejado'],
  vidrieria: ['vidrio', 'vidriero', 'cristal', 'espejo', 'ventana'],
  'jardineria-poda': ['jardinero', 'jardin', 'cesped', 'poda', 'arbol', 'planta', 'pasto', 'maleza'],
  'cuidado-del-hogar': ['empleada', 'domestica'],
  pileteros: ['piletero', 'piscina', 'pileta', 'clorador'],
  'control-plagas': ['plaga', 'fumigacion', 'fumigador', 'cucaracha', 'rata', 'termita'],
  limpieza: ['limpieza', 'limpiar', 'aseo', 'limpiador', 'limpiadora', 'mugre', 'sucio', 'suciedad'],
  tapiceria: ['tapicero', 'tapizado', 'sillon'],
  'alarmas-camaras': ['alarma', 'camara', 'seguridad', 'monitoreo'],
  'fletes-mudanzas': ['flete', 'mudanza', 'camion', 'transporte'],
  'mecanica-automotor': ['mecanico', 'mecanica', 'auto', 'automotor', 'taller', 'coche', 'vehiculo'],
  'mecanica-motos': ['moto', 'motocicleta'],
  gomeria: ['gomeria', 'gomero', 'neumatico', 'cubierta'],
  'chapa-pintura': ['chapa', 'abolladura'],
  'auxilio-mecanico': ['auxilio', 'grua', 'bateria'],
  'lavadero-autos': ['lavadero', 'lavado'],
  'tecnologia-oficina': ['impresora', 'redes', 'informatica'],
  'tecnico-computacion': ['tecnico', 'computadora', 'pc', 'notebook', 'software', 'hardware'],
  'reparacion-celulares': ['celular', 'telefono', 'movil'],
  'diseno-web-grafico': ['web', 'diseno', 'logo', 'grafico'],
  'community-manager': ['community', 'redes sociales'],
  'contadores-gestoria': ['contador', 'gestoria', 'impuesto', 'monotributo', 'facturacion'],
  'estudios-juridicos': ['abogado', 'juridico', 'legal', 'divorcio', 'sucesion'],
  traducciones: ['traductor', 'traduccion', 'idioma', 'ingles', 'portugues'],
  'peluqueria-barberia': ['peluquero', 'peluqueria', 'barbero', 'barberia', 'corte'],
  'manicura-estetica': ['manicura', 'manicuria', 'unas', 'pedicura', 'estetica'],
  tatuajes: ['tatuador', 'tatuadora', 'tatuaje', 'tinta'],
  masajistas: ['masajista', 'masaje', 'masoterapia'],
  'cuidado-adultos-mayores': ['geriatrico', 'anciano', 'cuidador', 'abuelo'],
  nineras: ['ninera', 'nino'],
  'paseadores-mascotas': ['paseador', 'mascota', 'perro', 'gato'],
  'veterinarios-domicilio': ['veterinario', 'vacuna'],
  'entrenadores-personales': ['entrenador', 'gimnasio', 'gym'],
  'enfermeria-domicilio': ['enfermero', 'enfermera', 'enfermeria', 'inyeccion', 'curacion'],
  'clases-particulares': ['profesor', 'clase', 'maestro', 'particular'],
  idiomas: ['aleman', 'frances'],
  musica: ['musica', 'guitarra', 'piano', 'canto'],
  'apoyo-escolar': ['escolar', 'matematica', 'secundaria', 'primaria'],
  'fotografia-video': ['fotografo', 'fotografia', 'video'],
  'dj-sonido': ['dj', 'sonido', 'audio', 'parlante'],
  catering: ['catering', 'vianda', 'comida'],
  'pasteleria-tortas': ['pasteleria', 'torta', 'pastelero', 'cupcake'],
  'alquiler-livings': ['alquiler', 'living', 'mobiliario'],
  'animacion-infantil': ['animacion', 'payaso', 'mago', 'infantil'],
  'decoracion-eventos': ['decoracion', 'evento', 'globo', 'flor'],
  'sandwiches-minutas-viandas': ['sandwich', 'minuta', 'vianda'],
  'guias-turisticos': ['guia', 'turistico', 'excursion'],
  'artesanias-regionales': ['artesania', 'regional', 'souvenir'],
}

/** Palabras que aparecen en cualquier frase y no identifican un rubro. */
const PALABRAS_VACIAS = new Set([
  'necesito', 'busco', 'quiero', 'tengo', 'hay', 'para', 'con', 'por', 'los',
  'las', 'del', 'una', 'uno', 'unos', 'unas', 'que', 'como', 'donde', 'cerca',
  'urgente', 'hola', 'buenas', 'tardes', 'dias', 'alguien', 'sabe', 'saben',
  'conocen', 'recomiendan', 'servicio', 'servicios', 'profesional',
  'profesionales', 'trabajo', 'trabajos', 'oficio', 'oficios', 'problema',
  'arreglar', 'reparar', 'instalar', 'cambiar', 'rompio', 'roto', 'anda', 'funciona',
])

/** Minúsculas y sin tildes, para comparar palabras del mismo modo. */
function normalizarTexto(texto: string): string {
  return texto
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
}

/** "masajistas" → "masajista"; "particulares" → "particular". */
function singular(palabra: string): string {
  if (palabra.length > 4 && palabra.endsWith('es')) return palabra.slice(0, -2)
  if (palabra.length > 3 && palabra.endsWith('s')) return palabra.slice(0, -1)
  return palabra
}

/**
 * Palabras útiles de una frase, en minúsculas y sin repetir.
 *
 * Conserva las tildes a propósito: se usan para buscar texto en la base, donde
 * "Pérez" no coincide con "perez".
 */
export function palabrasClave(texto: string): string[] {
  const vistas = new Set<string>()
  for (const palabra of texto.toLowerCase().split(/[^a-záéíóúüñ0-9]+/)) {
    if (palabra.length < 3 || PALABRAS_VACIAS.has(normalizarTexto(palabra))) continue
    vistas.add(palabra)
  }
  return [...vistas]
}

/** Índice sinónimo normalizado → slug del rubro. */
const POR_SINONIMO = new Map<string, string>()
for (const [slug, palabras] of Object.entries(SINONIMOS_RUBRO)) {
  for (const palabra of palabras) {
    for (const parte of normalizarTexto(palabra).split(/[^a-z0-9]+/)) {
      if (parte.length >= 3) POR_SINONIMO.set(singular(parte), slug)
    }
  }
}

/**
 * Palabras normalizadas del nombre de cada rubro.
 *
 * Sirve para que el nombre completo gane sobre un sinónimo o una palabra
 * compartida: "Cuidado de adultos mayores" no debe caer en "Cuidado del
 * hogar", ni "Mecánica del automotor" en "Mecánica de motos".
 */
const RUBROS_POR_NOMBRE: { slug: string; palabras: string[] }[] =
  obtenerRubrosConSlug().map((rubro) => ({
    slug: rubro.slug,
    palabras: normalizarTexto(rubro.name)
      .split(/[^a-z0-9]+/)
      .filter((parte) => parte.length >= 3 && !PALABRAS_VACIAS.has(parte))
      .map(singular),
  }))

/** Palabras de la frase, normalizadas y en singular. */
function palabrasNormalizadas(texto: string): string[] {
  return palabrasClave(texto).map((palabra) => singular(normalizarTexto(palabra)))
}

/**
 * Deduce el rubro de una frase como "Necesito una masajista".
 *
 * Primero busca un rubro cuyo nombre completo esté en la frase (todas sus
 * palabras); si hay varios, gana el más específico. Si ninguno coincide, usa
 * los sinónimos de oficio. Devuelve `undefined` cuando la frase no alcanza
 * para elegir un rubro.
 */
export function inferirRubroDesdeTexto(texto: string): string | undefined {
  const palabras = palabrasNormalizadas(texto)
  if (palabras.length === 0) return undefined

  const buscadas = new Set(palabras)

  let mejor: { slug: string; cantidad: number } | undefined
  for (const rubro of RUBROS_POR_NOMBRE) {
    if (rubro.palabras.length === 0) continue
    if (!rubro.palabras.every((palabra) => buscadas.has(palabra))) continue
    if (!mejor || rubro.palabras.length > mejor.cantidad) {
      mejor = { slug: rubro.slug, cantidad: rubro.palabras.length }
    }
  }
  if (mejor) return mejor.slug

  // "Pérdida de gas" es trabajo de gasista, no de plomería: la palabra del
  // problema aparece antes que "gas" y el orden no puede decidir una urgencia.
  if (buscadas.has('gas') && (buscadas.has('perdida') || buscadas.has('fuga'))) {
    return 'gas-matriculado'
  }

  for (const palabra of palabras) {
    const slug = POR_SINONIMO.get(palabra)
    if (slug) return slug
  }
  return undefined
}

/** Rubros que se ofrecen cuando el mensaje no alcanza para elegir uno. */
const SUGERENCIAS_BASE = ['plomeria', 'electricidad', 'gas-matriculado', 'limpieza']

/**
 * Rubros para ofrecer como botones cuando no se entiende el mensaje.
 *
 * Cuenta cuántas palabras del nombre de cada rubro aparecen en el texto y
 * ordena por coincidencias. Si no hay ninguna, devuelve los rubros más comunes
 * del catálogo para que la persona pueda empezar igual.
 */
export function sugerirRubros(
  texto: string,
  maximo = 4,
): { slug: string; nombre: string }[] {
  const palabras = new Set(palabrasNormalizadas(texto))

  const coincidencias = RUBROS_POR_NOMBRE.map((rubro) => ({
    slug: rubro.slug,
    nombre: obtenerNombreRubro(rubro.slug) ?? rubro.slug,
    cantidad: rubro.palabras.filter((palabra) => palabras.has(palabra)).length,
  }))
    .filter((rubro) => rubro.cantidad > 0)
    .sort((a, b) => b.cantidad - a.cantidad)
    .slice(0, maximo)
    .map(({ slug, nombre }) => ({ slug, nombre }))

  if (coincidencias.length > 0) return coincidencias

  return SUGERENCIAS_BASE
    .map((slug) => ({ slug, nombre: obtenerNombreRubro(slug) }))
    .filter((rubro): rubro is { slug: string; nombre: string } => Boolean(rubro.nombre))
    .slice(0, maximo)
}
