import { esSlugProvincia } from './provincia'

/**
 * Forma de un slug de perfil público.
 *
 * `generarSlugPerfil` arma el nombre slugificado sin sufijo aleatorio, así que
 * cualquier palabra o nombre en minúsculas puede ser un perfil. Para no pisar
 * rutas fijas ni provincias, el middleware consulta `RUTAS_RESERVADAS` y
 * `esSlugProvincia` antes de reescribir la URL corta a `/p/...`.
 *
 * Vive en su propio módulo, con imports libres de Prisma, porque lo usa el
 * middleware: corre en el runtime edge y no puede arrastrar `@prisma/client`.
 */
export const SLUG_PERFIL = /^[a-z0-9]+(?:-[a-z0-9]+)*$/

/** Largo máximo de la parte del nombre en la URL. */
export const MAX_LARGO_SLUG_PERFIL = 40

/** Primer segmento que ocupan rutas fijas de la app. */
export const RUTAS_RESERVADAS = new Set([
  'admin',
  'api',
  'arrepentimiento',
  'ayuda',
  'baja',
  'buscar',
  'dev-card-preview',
  'invitacion',
  'libro-de-quejas',
  'login',
  'mis-contactos',
  'no-autorizado',
  'opengraph-image',
  'p',
  'panel',
  'politica-de-pagos',
  'privacidad',
  'publica-tu-servicio',
  'reenviar-verificacion',
  'registro',
  'solicitar-codigo-promocional',
  'soporte',
  'terminos',
  'verificar-email',
  'verificar-whatsapp',
])

/** `true` si el segmento puede ser la URL corta de un perfil. */
export function esSegmentoPerfil(segmento: string): boolean {
  return SLUG_PERFIL.test(segmento) && !RUTAS_RESERVADAS.has(segmento) && !esSlugProvincia(segmento)
}

/**
 * Elige el primer slug libre para un nombre: `base`, `base-2`, `base-3`...
 *
 * `tomados` incluye slugs de perfiles y alias viejos. Las rutas fijas y las
 * provincias se reservan siempre, aunque no estén en el set.
 */
export function slugDisponible(base: string, tomados: ReadonlySet<string>): string {
  let candidato = base
  let numero = 2

  while (tomados.has(candidato) || !esSegmentoPerfil(candidato)) {
    candidato = `${base}-${numero}`
    numero += 1
  }

  return candidato
}
