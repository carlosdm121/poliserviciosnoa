import { PROVINCIAS } from '@/lib/constantes'
import type { PerfilResultadoBusqueda } from '@/server/search'
import type { PerfilDestacado } from '@/services/destacados'

export const MAX_PROFESIONALES_MOVIL = 12

export type TarjetaProfesionalMovilData = {
  id: string
  slug: string
  nombre: string
  oficio: string
  imagenUrl: string | null
  inicial: string
  ubicacion: string | null
  destacado: boolean
  corazones: number
}

/**
 * Arma la lista de profesionales de la home móvil: Destacados primero y
 * debajo el pool de mejor valorados, sin repetir IDs y con tope total.
 */
export function seleccionarProfesionalesMovil<
  D extends { id: string },
  N extends { id: string; heartsCount: number },
>(
  destacados: readonly D[],
  pool: readonly N[],
  maximo: number = MAX_PROFESIONALES_MOVIL,
): { destacados: D[]; noDestacados: N[] } {
  const limite = Math.max(0, Math.floor(maximo))
  const destacadosMostrados = destacados.slice(0, limite)
  const idsMostrados = new Set(destacadosMostrados.map((perfil) => perfil.id))
  const restantes = limite - destacadosMostrados.length

  const noDestacados = pool
    .filter((perfil) => perfil.heartsCount > 0 && !idsMostrados.has(perfil.id))
    .slice(0, restantes)

  return { destacados: destacadosMostrados, noDestacados }
}

function inicialDe(nombre: string): string {
  return nombre.trim().charAt(0).toUpperCase() || '?'
}

function textoONull(texto: string | null | undefined): string | null {
  const limpio = texto?.trim()
  return limpio ? limpio : null
}

export function normalizarDestacado(perfil: PerfilDestacado): TarjetaProfesionalMovilData {
  const nombre = textoONull(perfil.name) ?? 'Profesional'
  const ubicacion = perfil.baseCity
    ? `${perfil.baseCity.name}, ${perfil.baseCity.province}`
    : null

  return {
    id: perfil.id,
    slug: perfil.slug,
    nombre,
    oficio: textoONull(perfil.primaryCategory) ?? 'Profesional',
    imagenUrl: perfil.image?.url ?? perfil.logoUrl ?? null,
    inicial: inicialDe(nombre),
    ubicacion,
    destacado: true,
    corazones: 0,
  }
}

export function normalizarPerfil(
  perfil: PerfilResultadoBusqueda,
): TarjetaProfesionalMovilData {
  const esEmpresa = perfil.type === 'COMPANY'
  const nombre =
    (esEmpresa ? textoONull(perfil.tradeName) : null) ?? textoONull(perfil.name) ?? 'Profesional'
  const provincia = perfil.province ? PROVINCIAS[perfil.province]?.nombre ?? perfil.province : null
  const ubicacion = [textoONull(perfil.baseCity), provincia].filter(Boolean).join(', ') || null

  return {
    id: perfil.id,
    slug: perfil.slug,
    nombre,
    oficio: textoONull(perfil.primaryCategory) ?? 'Profesional',
    imagenUrl: perfil.image?.url ?? perfil.avatarUrl ?? perfil.logoUrl ?? null,
    inicial: inicialDe(nombre),
    ubicacion,
    destacado: false,
    corazones: perfil.heartsCount,
  }
}
