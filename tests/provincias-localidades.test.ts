import { describe, expect, it } from 'vitest'

import { CIUDADES } from '../prisma/data/cities'
import { PROVINCIAS, PROVINCIAS_LISTA, slugificar } from '@/lib/constantes'
import { esSlugProvincia } from '@/lib/provincia'
import { SLUG_PERFIL } from '@/lib/slug-perfil'

describe('expansión nacional', () => {
  it('tiene las 24 jurisdicciones', () => {
    expect(PROVINCIAS_LISTA).toHaveLength(24)
  })

  it('cada provincia tiene la capital primero y Otra localidad al final', () => {
    for (const province of PROVINCIAS_LISTA) {
      const filas = CIUDADES.filter((ciudad) => ciudad.province === province)

      expect(filas.length).toBeGreaterThan(1)
      expect(filas[0]?.slug).toBe(slugificar(PROVINCIAS[province].capital))
      expect(filas.at(-1)?.slug).toBe('otra-localidad')
    }
  })

  it('no repite slugs dentro de una provincia', () => {
    for (const province of PROVINCIAS_LISTA) {
      const slugs = CIUDADES.filter((ciudad) => ciudad.province === province).map(
        (ciudad) => ciudad.slug,
      )

      expect(new Set(slugs).size).toBe(slugs.length)
    }
  })

  it('reserva los slugs de provincia que parecen perfiles', () => {
    const colisiones = PROVINCIAS_LISTA.filter((province) =>
      SLUG_PERFIL.test(PROVINCIAS[province].slug),
    )

    expect(colisiones.map((province) => PROVINCIAS[province].slug).sort()).toEqual([
      'entre-rios',
      'san-juan',
      'san-luis',
      'santa-cruz',
    ])

    for (const province of PROVINCIAS_LISTA) {
      expect(esSlugProvincia(PROVINCIAS[province].slug)).toBe(true)
    }
  })
})
