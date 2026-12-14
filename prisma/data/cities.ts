import type { Province } from '@prisma/client'

import { PROVINCIAS, PROVINCIAS_LISTA, slugificar } from '@/lib/constantes'

import { CIUDADES_BASE, type Ciudad } from './cities-base'
import { CIUDADES_NACIONAL } from './cities-nacional'

/**
 * Catálogo final de localidades: base curada + lista nacional + respaldo.
 *
 * La base gana ante cualquier choque de slug. Los nombres fusionados del
 * dataset ("Yerba Buena - Marcos Paz") se descartan si el primer segmento ya
 * existe: la localidad curada es la que se muestra.
 *
 * Cada provincia queda con su capital primero y "Otra localidad" al final.
 */
const OTRA_LOCALIDAD = { name: 'Otra localidad', slug: 'otra-localidad' } as const

function ciudadesDe(province: Province): Ciudad[] {
  const filas: Ciudad[] = CIUDADES_BASE.filter((ciudad) => ciudad.province === province)
  const vistos = new Set(filas.map((ciudad) => ciudad.slug))
  // La base tiene slugs propios (Metán → `metan`): el nombre también bloquea.
  const nombres = new Set(filas.map((ciudad) => slugificar(ciudad.name)))

  for (const ciudad of CIUDADES_NACIONAL) {
    if (ciudad.province !== province) continue
    if (vistos.has(ciudad.slug) || nombres.has(slugificar(ciudad.name))) continue

    const [primera = ''] = ciudad.name.split(' - ')
    if (primera !== ciudad.name && vistos.has(slugificar(primera))) continue

    vistos.add(ciudad.slug)
    nombres.add(slugificar(ciudad.name))
    filas.push(ciudad)
  }

  const capital = slugificar(PROVINCIAS[province].capital)
  const indice = filas.findIndex((ciudad) => ciudad.slug === capital)

  if (indice > 0) filas.unshift(...filas.splice(indice, 1))
  if (indice === -1) {
    filas.unshift({
      province,
      name: PROVINCIAS[province].capital,
      slug: capital,
    })
  }

  filas.push({ province, ...OTRA_LOCALIDAD })
  return filas
}

export const CIUDADES: Ciudad[] = PROVINCIAS_LISTA.flatMap((province) =>
  ciudadesDe(province),
)
