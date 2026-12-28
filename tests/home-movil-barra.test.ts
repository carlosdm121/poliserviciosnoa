import { createElement, type ReactNode } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it, vi } from 'vitest'

import { BarraInferiorMovil } from '@/components/home/mobile/BarraInferiorMovil'

vi.mock('next/link', () => ({
  default: ({
    href,
    children,
    ...props
  }: {
    href: string
    children: ReactNode
    [key: string]: unknown
  }) => createElement('a', { href, ...props }, children),
}))

vi.mock('next-auth/react', () => ({
  useSession: () => ({ data: null, status: 'unauthenticated' }),
}))

vi.mock('@/components/auth/ModalPublicarOficio', () => ({
  BotonPublicarServicio: ({
    children,
    className,
  }: {
    children: ReactNode
    className?: string
  }) =>
    createElement(
      'button',
      { type: 'button', 'data-testid': 'boton-publicar', className },
      children,
    ),
}))

describe('BarraInferiorMovil', () => {
  it('muestra las cinco acciones reales y marca Favoritos como próximamente', () => {
    const html = renderToStaticMarkup(
      createElement(BarraInferiorMovil, { googleHabilitado: true }),
    )

    expect(html).toContain('aria-label="Navegación inferior"')
    expect(html).toContain('md:hidden')
    expect(html).toContain('href="/"')
    expect(html).toContain('href="/buscar"')
    expect(html).toContain('Inicio')
    expect(html).toContain('Buscar')
    expect(html).toContain('Publicar')
    expect(html).toContain('Favoritos')
    expect(html).toContain('Más')
    expect(html).toContain('data-testid="boton-publicar"')
    expect(html).toContain('aria-label="Favoritos (próximamente)"')
    expect(html).toContain('aria-expanded="false"')
    expect(html).toContain('env(safe-area-inset-bottom)')
  })
})
