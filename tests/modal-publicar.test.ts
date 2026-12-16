import { createElement, type ReactNode } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { beforeEach, describe, expect, it, vi } from 'vitest'

const mocks = vi.hoisted(() => ({
  status: 'unauthenticated' as 'authenticated' | 'unauthenticated' | 'loading',
}))

vi.mock('next-auth/react', () => ({
  signIn: vi.fn(),
  useSession: () => ({ status: mocks.status }),
}))

vi.mock('next/link', () => ({
  default: ({ href, className, children }: { href: string; className?: string; children: ReactNode }) =>
    createElement('a', { href, className }, children),
}))

import { BotonPublicarServicio, ModalPublicarOficio } from '@/components/auth/ModalPublicarOficio'

beforeEach(() => {
  mocks.status = 'unauthenticated'
})

describe('ModalPublicarOficio', () => {
  it('no se renderiza cuando está cerrado', () => {
    const html = renderToStaticMarkup(
      createElement(ModalPublicarOficio, { abierto: false, onCerrar: () => {} }),
    )

    expect(html).toBe('')
  })

  it('muestra el contenido del modal de la imagen', () => {
    const html = renderToStaticMarkup(
      createElement(ModalPublicarOficio, { abierto: true, onCerrar: () => {} }),
    )

    expect(html).toContain('role="dialog"')
    expect(html).toContain('logo-escudo-noa.webp')
    expect(html).toContain('aria-label="Cerrar"')
    expect(html).toContain('Publicar oficio')
    expect(html).toContain('Entrá para publicar')
    expect(html).toContain('Usamos tu cuenta de Google')
    expect(html).toContain('Continuar con Google')
    expect(html).toContain('Sin tarjeta')
    expect(html).toContain('Sin comisiones')
    expect(html).toContain('Lo borrás cuando quieras')
    expect(html).toContain('¿Por qué es gratis?')
  })
})

describe('BotonPublicarServicio', () => {
  it('sin sesión y con Google configurado abre el modal (es un botón)', () => {
    const html = renderToStaticMarkup(
      createElement(BotonPublicarServicio, {
        googleHabilitado: true,
        children: 'Publicá tu servicio',
      }),
    )

    expect(html).toContain('<button')
    expect(html).toContain('Publicá tu servicio')
  })

  it('sin Google configurado navega al registro', () => {
    const html = renderToStaticMarkup(
      createElement(BotonPublicarServicio, {
        googleHabilitado: false,
        children: 'Publicá tu servicio',
      }),
    )

    expect(html).toContain('href="/registro"')
  })

  it('con sesión iniciada navega al registro en vez de pedir Google', () => {
    mocks.status = 'authenticated'
    const html = renderToStaticMarkup(
      createElement(BotonPublicarServicio, {
        googleHabilitado: true,
        children: 'Publicá tu servicio',
      }),
    )

    expect(html).toContain('href="/registro"')
  })
})
