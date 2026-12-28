import { createElement } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it } from 'vitest'

import { BotonFavorito } from '@/components/favoritos/BotonFavorito'
import {
  alternarFavorito,
  parsearLista,
  registrarVisto,
  type PerfilPersonal,
} from '@/lib/personal'

const ana: PerfilPersonal = {
  slug: 'ana-perez',
  name: 'Ana Pérez',
  category: 'Electricista',
  city: 'San Miguel de Tucumán',
  imageUrl: null,
}
const beto: PerfilPersonal = {
  slug: 'beto-gomez',
  name: 'Beto Gómez',
  category: 'Plomero',
  city: null,
  imageUrl: 'https://example.com/beto.jpg',
}

describe('storage personal (favoritos y vistos)', () => {
  it('alternarFavorito agrega al frente y quita si ya está', () => {
    expect(alternarFavorito([], ana)).toEqual([ana])
    expect(alternarFavorito([ana], beto)).toEqual([beto, ana])
    expect(alternarFavorito([beto, ana], ana)).toEqual([beto])
  })

  it('registrarVisto deduplica por slug, mueve al frente y limita a 12', () => {
    expect(registrarVisto([ana, beto], ana)).toEqual([ana, beto])
    const muchos = Array.from({ length: 12 }, (_, i) => ({
      ...ana,
      slug: `perfil-${i}`,
    }))
    const resultado = registrarVisto(muchos, beto)
    expect(resultado).toHaveLength(12)
    expect(resultado[0]).toEqual(beto)
  })

  it('parsearLista devuelve [] ante JSON inválido o entradas rotas', () => {
    expect(parsearLista(null)).toEqual([])
    expect(parsearLista('no es json')).toEqual([])
    expect(parsearLista('{"slug":"x"}')).toEqual([])
    expect(parsearLista(JSON.stringify([{ slug: 'ok', name: 'Ok' }, { slug: 3 }]))).toEqual([
      { slug: 'ok', name: 'Ok', category: '', city: null, imageUrl: null },
    ])
  })

  it('BotonFavorito en SSR arranca sin marcar y solo visible en PC', () => {
    const html = renderToStaticMarkup(createElement(BotonFavorito, { perfil: ana }))
    expect(html).toContain('aria-pressed="false"')
    expect(html).toContain('Ana Pérez')
    expect(html).toContain('hidden')
    expect(html).toContain('lg:inline-flex')
  })
})
