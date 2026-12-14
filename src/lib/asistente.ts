import { inferirRubroDesdeTexto, obtenerNombreRubro } from '@/lib/catalogo'
import { PROVINCIAS, PROVINCIAS_LISTA } from '@/lib/constantes'

/** Rubro y provincia que el chat conserva entre mensajes. */
export type ContextoAsistente = {
  rubro?: string
  provincia?: string
}

/** Resultado de interpretar un mensaje: lo que la ruta necesita para buscar. */
export type ParametrosAsistente = {
  rubro?: string
  provincia?: string
  limite?: number
}

/** Largo máximo del mensaje, compartido por la ruta y el error que muestra. */
export const LARGO_MAXIMO_MENSAJE = 500

/**
 * Valida el mensaje que manda el cliente.
 *
 * Acepta solo un string recortado de 1 a 500 caracteres. Cualquier otra cosa
 * (vacío, número, objeto o texto gigante) devuelve `undefined`.
 */
export function leerMensaje(valor: unknown): string | undefined {
  if (typeof valor !== 'string') return undefined

  const mensaje = valor.trim()
  if (!mensaje || mensaje.length > LARGO_MAXIMO_MENSAJE) return undefined

  return mensaje
}

/**
 * Valida el contexto que manda el cliente.
 *
 * El navegador puede mandar cualquier cosa: solo pasa un rubro del catálogo y
 * una provincia real. Lo inválido se descarta sin romper la consulta.
 */
export function leerContexto(valor: unknown): ContextoAsistente {
  const contexto: ContextoAsistente = {}
  if (typeof valor !== 'object' || valor === null) return contexto

  const { rubro, provincia } = valor as { rubro?: unknown; provincia?: unknown }

  if (typeof rubro === 'string' && obtenerNombreRubro(rubro)) {
    contexto.rubro = rubro
  }
  if (
    typeof provincia === 'string' &&
    (PROVINCIAS_LISTA as readonly string[]).includes(provincia)
  ) {
    contexto.provincia = provincia
  }

  return contexto
}

/**
 * Extrae rubro, provincia y límite de un mensaje en lenguaje natural.
 *
 * El rubro sale del catálogo real (`prisma/data/categories.ts`), no de una
 * lista hardcodeada: así "masajista", "gasista" o cualquier nombre de rubro
 * nuevo funcionan sin tocar este archivo. Si el mensaje no dice nada, se usa
 * el contexto de la conversación; si dice algo, el mensaje gana.
 */
export function extraerParametros(
  mensaje: string,
  contexto: ContextoAsistente = {},
): ParametrosAsistente {
  const msg = mensaje.toLowerCase()

  let provincia: string | undefined
  for (const prov of PROVINCIAS_LISTA) {
    const datos = PROVINCIAS[prov]
    if (msg.includes(datos.nombre.toLowerCase()) || msg.includes(datos.slug)) {
      provincia = prov
      break
    }
    if (msg.includes(datos.capital.toLowerCase())) {
      provincia = prov
      break
    }
  }

  const limiteMatch = msg.match(/(?:top|primeros?|mejores?)\s+(\d+)|(\d+)\s+profesionales?/)
  const limite = limiteMatch
    ? parseInt(limiteMatch[1] ?? limiteMatch[2] ?? '5', 10)
    : undefined

  return {
    rubro: inferirRubroDesdeTexto(mensaje) ?? contexto.rubro,
    provincia: provincia ?? contexto.provincia,
    limite,
  }
}
