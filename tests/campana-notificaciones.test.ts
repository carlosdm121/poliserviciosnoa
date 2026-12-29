import { createElement, type ReactNode } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { beforeEach, describe, expect, it, vi } from 'vitest'

const mocks = vi.hoisted(() => ({
  status: 'unauthenticated' as 'authenticated' | 'unauthenticated' | 'loading',
}))

vi.mock('next-auth/react', () => ({
  useSession: () => ({ status: mocks.status }),
}))

vi.mock('next/navigation', () => ({
  useRouter: () => ({ push: vi.fn() }),
}))

vi.mock('next/link', () => ({
  default: ({ href, children, ...props }: { href: string; children: ReactNode }) =>
    createElement('a', { href, ...props }, children),
}))

import {
  CampanaNotificaciones,
  CampanaNotificacionesVista,
  textoBadge,
  type NotificacionCampana,
} from '@/components/home/mobile/CampanaNotificaciones'

const AHORA = '2026-12-29T12:00:00.000Z'

const ITEM: NotificacionCampana = {
  id: 'n1',
  tipo: 'CONSULTA',
  titulo: 'Nueva consulta',
  mensaje: 'Ana tocó WhatsApp en tu perfil.',
  url: '/panel',
  leidaEn: null,
  createdAt: AHORA,
}

function vista(props: Partial<Parameters<typeof CampanaNotificacionesVista>[0]> = {}) {
  return renderToStaticMarkup(
    createElement(CampanaNotificacionesVista, {
      abierto: true,
      estado: 'ok',
      items: [],
      noLeidas: 0,
      onAlternar: () => {},
      onCerrar: () => {},
      onMarcarTodas: () => {},
      onAbrirItem: () => {},
      ...props,
    }),
  )
}

beforeEach(() => {
  mocks.status = 'unauthenticated'
})

describe('textoBadge', () => {
  it('oculta el badge en cero y tope en 9+', () => {
    expect(textoBadge(0)).toBeNull()
    expect(textoBadge(3)).toBe('3')
    expect(textoBadge(9)).toBe('9')
    expect(textoBadge(12)).toBe('9+')
  })
})

describe('CampanaNotificaciones', () => {
  it('anónimo: muestra campana sin badge', () => {
    const html = renderToStaticMarkup(createElement(CampanaNotificaciones))

    expect(html).toContain('aria-label="Notificaciones"')
    expect(html).not.toContain('data-testid="campana-badge"')
    expect(html).not.toContain('Ingresá para ver tus avisos.')
  })
})

describe('CampanaNotificacionesVista', () => {
  it('anónimo abierto: invita a ingresar con enlace a /login', () => {
    const html = vista({ estado: 'anon' })

    expect(html).toContain('Ingresá para ver tus avisos.')
    expect(html).toContain('href="/login"')
  })

  it('muestra badge con la cantidad de no leídas y 9+ si pasa de 9', () => {
    const tres = vista({ noLeidas: 3, items: [{ ...ITEM }] })
    expect(tres).toContain('data-testid="campana-badge"')
    expect(tres).toContain('>3<')
    expect(tres).toContain('aria-label="Notificaciones, 3 sin leer"')

    const doce = vista({ noLeidas: 12, items: [{ ...ITEM }] })
    expect(doce).toContain('>9+<')
  })

  it('lista título, mensaje y botón de marcar todas si hay no leídas', () => {
    const html = vista({
      noLeidas: 1,
      items: [
        ITEM,
        { ...ITEM, id: 'n2', titulo: 'Pago acreditado', mensaje: 'Tu plan está activo.', leidaEn: AHORA },
      ],
    })

    expect(html).toContain('Nueva consulta')
    expect(html).toContain('Ana tocó WhatsApp en tu perfil.')
    expect(html).toContain('Pago acreditado')
    expect(html).toContain('Marcar todas leídas')
  })

  it('sin no leídas oculta el badge y el botón de marcar todas', () => {
    const html = vista({ noLeidas: 0, items: [{ ...ITEM, leidaEn: AHORA }] })

    expect(html).not.toContain('data-testid="campana-badge"')
    expect(html).not.toContain('Marcar todas leídas')
    expect(html).toContain('Nueva consulta')
  })

  it('estado vacío', () => {
    expect(vista({ items: [], noLeidas: 0 })).toContain('No tenés avisos todavía.')
  })

  it('estado de error de red', () => {
    expect(vista({ estado: 'error' })).toContain('No pudimos cargar tus avisos.')
  })

  it('cerrada no renderiza el panel', () => {
    const html = vista({ abierto: false, items: [ITEM], noLeidas: 1 })
    expect(html).not.toContain('Nueva consulta')
  })
})
