/**
 * Búsqueda en lenguaje natural.
 *
 * La barra de búsqueda recibe frases como "Necesito una masajista" o
 * "se me rompió la canilla". El texto tiene que convertirse en un filtro de
 * rubro antes de consultar la base; si no, cualquier frase devuelve todos los
 * perfiles publicados.
 */

import { describe, expect, it } from 'vitest'

import { inferirRubroDesdeTexto, obtenerRubrosConSlug } from '@/lib/catalogo'
import { construirDonde } from '@/server/search'

describe('inferirRubroDesdeTexto', () => {
  it('reconoce el rubro por su nombre en singular', () => {
    expect(inferirRubroDesdeTexto('Necesito una masajista')).toBe('masajistas')
  })

  it('reconoce el nombre completo de todos los rubros del catálogo', () => {
    for (const rubro of obtenerRubrosConSlug()) {
      expect(inferirRubroDesdeTexto(rubro.name), rubro.name).toBe(rubro.slug)
    }
  })

  it('reconoce sinónimos de oficios', () => {
    expect(inferirRubroDesdeTexto('se me rompió la canilla')).toBe('plomeria')
    expect(inferirRubroDesdeTexto('busco un electricista')).toBe('electricidad')
    expect(inferirRubroDesdeTexto('necesito un gasista')).toBe('gas-matriculado')
  })

  it('devuelve undefined si no reconoce ningún rubro', () => {
    expect(inferirRubroDesdeTexto('hola, buenas tardes')).toBeUndefined()
  })
})

describe('construirDonde con texto libre', () => {
  it('filtra por el rubro inferido en vez de devolver todo', () => {
    const donde = construirDonde({ q: 'Necesito una masajista' })
    const and = ((donde as any).AND ?? []) as any[]

    const filtroRubro = and.find(
      (filtro) => filtro.categories?.some?.category?.slug?.equals === 'masajistas',
    )

    expect(filtroRubro).toBeDefined()
  })
})
