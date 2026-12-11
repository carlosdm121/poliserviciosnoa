/**
 * Capitalización inteligente para nombres y apellidos en español.
 *
 * Reglas:
 * 1. La primera palabra SIEMPRE se capitaliza.
 * 2. Partículas en minúscula (excepto al inicio): de, del, la, las, los, y, e, a, en, con, por, para, sin, sobre, entre, hacia, desde, hasta, bajo, tras, durante, mediante, según, vía, vs.
 * 3. Apellidos compuestos con guion: cada parte se capitaliza (Pérez-Gómez).
 * 4. Siglas de 2-3 letras ya en mayúscula se mantienen: CBC, DJ, IVA, DNI, CUIT, GPS, SEO, UI, UX, API, URL, HTTP, HTTPS, SQL, JSON, XML, HTML, CSS, JS, TS, IA, AR, VR, MR, XR.
 * 5. Nombres propios compuestos sin guion: cada parte se capitaliza (María José).
 */
const PARTICULAS = new Set([
  'de', 'del', 'la', 'las', 'los', 'y', 'e', 'a', 'en', 'con', 'por', 'para',
  'sin', 'sobre', 'entre', 'hacia', 'desde', 'hasta', 'bajo', 'tras', 'durante',
  'mediante', 'según', 'vía', 'vs',
])

const SIGLAS = new Set([
  'CBC', 'DJ', 'IVA', 'DNI', 'CUIT', 'GPS', 'SEO', 'UI', 'UX', 'API', 'URL',
  'HTTP', 'HTTPS', 'SQL', 'JSON', 'XML', 'HTML', 'CSS', 'JS', 'TS', 'IA',
  'AR', 'VR', 'MR', 'XR', 'USA', 'UE', 'UK', 'UK', 'DNA', 'RNA', 'ADN', 'ARN',
])

function capitalizarPalabra(palabra: string): string {
  if (!palabra) return ''
  const lower = palabra.toLowerCase()
  if (SIGLAS.has(palabra.toUpperCase())) return palabra.toUpperCase()
  return lower.charAt(0).toUpperCase() + lower.slice(1)
}

export function capitalizarNombre(nombre: string): string {
  if (!nombre || !nombre.trim()) return ''

  return nombre
    .trim()
    .split(/\s+/)
    .map((token, idx) => {
      // Apellido compuesto con guion: capitalizar cada parte
      if (token.includes('-')) {
        return token
          .split('-')
          .map(capitalizarPalabra)
          .join('-')
      }
      const lower = token.toLowerCase()
      if (idx === 0) return capitalizarPalabra(token)
      if (PARTICULAS.has(lower)) return lower
      return capitalizarPalabra(token)
    })
    .join(' ')
}

/**
 * Capitaliza la primera letra de cada oración (para descripciones, bios, etc.).
 * No toca siglas ni partículas.
 */
export function capitalizarOraciones(texto: string): string {
  if (!texto || !texto.trim()) return ''

  return texto
    .trim()
    .replace(/(^|[.!?]\s+)([a-záéíóúñ])/g, (_, prefix, letra) => {
      return prefix + letra.toUpperCase()
    })
}