/**
 * Utilidades para recordar la provincia elegida por el usuario.
 *
 * Se guarda en localStorage (cliente) y en cookie (servidor) para persistir
 * entre visitas y poder usarla en Server Components.
 */

import { PROVINCIAS_DATOS } from './provincias-datos'

const PROVINCIA_KEY = 'provincia_elegida'
const COOKIE_MAX_AGE = 365 * 24 * 60 * 60 // 1 año en segundos

/** Slugs válidos, en el orden en que se muestran. */
const PROVINCIAS_VALIDAS: readonly string[] = Object.values(PROVINCIAS_DATOS).map(
  (provincia) => provincia.slug,
)

/**
 * `true` si el slug corresponde a una provincia.
 *
 * El middleware lo usa para no reescribir `/santa-cruz`, `/san-juan`,
 * `/san-luis` ni `/entre-rios` a `/p/...`: esos slugs también parecen slugs de
 * perfil, pero son provincias.
 */
export function esSlugProvincia(slug: string): boolean {
  return PROVINCIAS_VALIDAS.includes(slug)
}

/** Guarda la provincia en localStorage (cliente) y cookie (servidor). */
export function guardarProvincia(slug: string): void {
  if (!esSlugProvincia(slug)) return

  // localStorage (cliente)
  if (typeof window !== 'undefined') {
    try {
      localStorage.setItem(PROVINCIA_KEY, slug)
    } catch {
      // Ignorar errores de localStorage (privado, lleno, etc.)
    }
  }

  // Cookie (servidor + cliente) - 1 año
  if (typeof document !== 'undefined') {
    document.cookie = `${PROVINCIA_KEY}=${slug}; max-age=${COOKIE_MAX_AGE}; path=/; SameSite=Lax`
  }
}

/** Lee la provincia de localStorage (solo cliente). */
export function leerProvincia(): string | null {
  if (typeof window === 'undefined') return null

  try {
    const slug = localStorage.getItem(PROVINCIA_KEY)
    return slug && esSlugProvincia(slug) ? slug : null
  } catch {
    return null
  }
}

/**
 * Obtiene la provincia inicial para el servidor.
 * Prioridad: cookie (server) → localStorage (client) → default 'tucuman'.
 * En Server Components usar `cookies()` de next/headers.
 */
export function obtenerProvinciaInicial(cookies?: { get: (name: string) => { value: string } | undefined }): string {
  // 1. Cookie (server-side)
  if (cookies) {
    const cookie = cookies.get('provincia_elegida')
    if (cookie?.value && esSlugProvincia(cookie.value)) {
      return cookie.value
    }
  }

  // 2. localStorage (client-side) - solo si window existe
  if (typeof window !== 'undefined') {
    const local = leerProvincia()
    if (local) return local
  }

  // 3. Default
  return 'tucuman'
}

/** Lista de provincias para selects/UI. */
export const PROVINCIAS_UI = Object.values(PROVINCIAS_DATOS).map(
  ({ slug, nombre }) => ({ slug, nombre }),
)