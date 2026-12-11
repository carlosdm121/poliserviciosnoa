import { createElement } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it, vi } from 'vitest'

vi.mock('@/app/actions/votos', () => ({ votar: vi.fn() }))
vi.mock('next/link', () => ({ default: 'a' }))

import { BotonCorazon } from '@/components/votos/BotonCorazon'

function render(corazones: number): string {
  return renderToStaticMarkup(
    createElement(BotonCorazon, {
      profileId: 'perfil-prueba',
      corazones,
      votado: false,
      puedeVotar: false,
      motivo: 'SIN_SESION',
      horasRestantes: null,
    }),
  )
}

describe('BotonCorazon', () => {
  it('muestra "Todavía no tiene opiniones." en lugar de 0 cuando el perfil no tiene corazones', () => {
    const html = render(0)

    expect(html).toContain('>Todavía no tiene opiniones.<')
    expect(html).not.toContain('>0<')
    expect(html).toContain('todavía sin opiniones')
  })

  it('muestra el conteo cuando hay corazones', () => {
    const html = render(24)

    expect(html).toContain('>24<')
    expect(html).not.toContain('Todavía no tiene opiniones.')
  })
})
