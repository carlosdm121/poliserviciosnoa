/**
 * Favoritos y vistos recientes en el navegador (localStorage).
 *
 * Son señales locales del dispositivo, distintas del voto con corazón de
 * `BotonCorazon` (que vive en el servidor y exige login + contacto). Acá se
 * guarda un snapshot mínimo del perfil al momento de guardar/verlo, para
 * poder mostrar la tarjeta aunque el perfil salga del pool de la home.
 */
export type PerfilPersonal = {
  slug: string
  name: string
  category: string
  city: string | null
  imageUrl: string | null
}

export const CLAVES_PERSONALES = {
  favoritos: 'poliserviciosnoa:favoritos:v1',
  vistos: 'poliserviciosnoa:vistos:v1',
} as const

const MAXIMO = 12

function normalizar(crudo: unknown): PerfilPersonal | null {
  if (!crudo || typeof crudo !== 'object') return null
  const item = crudo as Record<string, unknown>
  if (typeof item.slug !== 'string' || item.slug.trim() === '') return null
  if (typeof item.name !== 'string' || item.name.trim() === '') return null
  return {
    slug: item.slug,
    name: item.name,
    category: typeof item.category === 'string' ? item.category : '',
    city: typeof item.city === 'string' ? item.city : null,
    imageUrl: typeof item.imageUrl === 'string' ? item.imageUrl : null,
  }
}

/** Parsea la lista guardada; cualquier cosa rara cuenta como "sin datos". */
export function parsearLista(crudo: string | null): PerfilPersonal[] {
  if (!crudo) return []
  try {
    const datos: unknown = JSON.parse(crudo)
    if (!Array.isArray(datos)) return []
    const vistos = new Set<string>()
    const lista: PerfilPersonal[] = []
    for (const item of datos) {
      const perfil = normalizar(item)
      if (!perfil || vistos.has(perfil.slug)) continue
      vistos.add(perfil.slug)
      lista.push(perfil)
    }
    return lista.slice(0, MAXIMO)
  } catch {
    return []
  }
}

export function alternarFavorito(
  lista: readonly PerfilPersonal[],
  perfil: PerfilPersonal,
): PerfilPersonal[] {
  if (lista.some((item) => item.slug === perfil.slug)) {
    return lista.filter((item) => item.slug !== perfil.slug)
  }
  return [perfil, ...lista].slice(0, MAXIMO)
}

export function registrarVisto(
  lista: readonly PerfilPersonal[],
  perfil: PerfilPersonal,
): PerfilPersonal[] {
  return [perfil, ...lista.filter((item) => item.slug !== perfil.slug)].slice(0, MAXIMO)
}

function leer(clave: string): PerfilPersonal[] {
  if (typeof window === 'undefined') return []
  try {
    return parsearLista(window.localStorage.getItem(clave))
  } catch {
    return []
  }
}

function guardar(clave: string, lista: readonly PerfilPersonal[]): void {
  try {
    window.localStorage.setItem(clave, JSON.stringify(lista))
  } catch {
    // Modo privado o cuota llena: la personalización es opcional.
  }
}

export function leerFavoritos(): PerfilPersonal[] {
  return leer(CLAVES_PERSONALES.favoritos)
}

export function leerVistos(): PerfilPersonal[] {
  return leer(CLAVES_PERSONALES.vistos)
}

export function guardarFavoritos(lista: readonly PerfilPersonal[]): void {
  guardar(CLAVES_PERSONALES.favoritos, lista)
}

export function guardarVistos(lista: readonly PerfilPersonal[]): void {
  guardar(CLAVES_PERSONALES.vistos, lista)
}
