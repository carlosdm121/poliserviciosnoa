import { beforeEach, describe, expect, it, vi } from 'vitest'

const mocks = vi.hoisted(() => ({
  getServerSession: vi.fn(),
  listarNotificaciones: vi.fn(),
  marcarLeida: vi.fn(),
  marcarTodasLeidas: vi.fn(),
}))

vi.mock('next-auth', () => ({ getServerSession: mocks.getServerSession }))
vi.mock('@/lib/auth', () => ({ authOptions: {} }))
vi.mock('next/server', () => ({
  NextResponse: {
    json: (cuerpo: unknown, init?: { status?: number }) =>
      new Response(JSON.stringify(cuerpo), {
        status: init?.status ?? 200,
        headers: { 'Content-Type': 'application/json' },
      }),
  },
}))
vi.mock('@/services/notificaciones', () => ({
  listarNotificaciones: mocks.listarNotificaciones,
  marcarLeida: mocks.marcarLeida,
  marcarTodasLeidas: mocks.marcarTodasLeidas,
}))

import { GET, PATCH } from '@/app/api/notificaciones/route'

function patch(body: unknown): Request {
  return new Request('http://localhost/api/notificaciones', {
    method: 'PATCH',
    body: JSON.stringify(body),
  })
}

beforeEach(() => {
  vi.clearAllMocks()
  mocks.listarNotificaciones.mockResolvedValue({ items: [], noLeidas: 0 })
  mocks.marcarLeida.mockResolvedValue(undefined)
  mocks.marcarTodasLeidas.mockResolvedValue(undefined)
})

describe('/api/notificaciones sin sesión', () => {
  it('GET responde 401', async () => {
    mocks.getServerSession.mockResolvedValue(null)

    const res = await GET()

    expect(res.status).toBe(401)
    expect(mocks.listarNotificaciones).not.toHaveBeenCalled()
  })

  it('PATCH responde 401 y no toca avisos', async () => {
    mocks.getServerSession.mockResolvedValue(null)

    const res = await PATCH(patch({ id: 'n1' }))

    expect(res.status).toBe(401)
    expect(mocks.marcarLeida).not.toHaveBeenCalled()
    expect(mocks.marcarTodasLeidas).not.toHaveBeenCalled()
  })
})

describe('/api/notificaciones con sesión', () => {
  beforeEach(() => {
    mocks.getServerSession.mockResolvedValue({ user: { id: 'u1', role: 'CLIENT' } })
  })

  it('GET devuelve items y noLeidas del usuario de la sesión', async () => {
    const datos = { items: [{ id: 'n1' }], noLeidas: 2 }
    mocks.listarNotificaciones.mockResolvedValue(datos)

    const res = await GET()

    expect(res.status).toBe(200)
    expect(mocks.listarNotificaciones).toHaveBeenCalledWith('u1')
    expect(await res.json()).toEqual(datos)
  })

  it('PATCH { id } marca solo ese aviso para el usuario de la sesión', async () => {
    const res = await PATCH(patch({ id: 'n1' }))

    expect(res.status).toBe(200)
    expect(mocks.marcarLeida).toHaveBeenCalledWith('u1', 'n1')
  })

  it('PATCH { todas: true } marca todas las no leídas', async () => {
    const res = await PATCH(patch({ todas: true }))

    expect(res.status).toBe(200)
    expect(mocks.marcarTodasLeidas).toHaveBeenCalledWith('u1')
  })

  it('PATCH con body inválido responde 400', async () => {
    const vacio = await PATCH(patch({}))
    const roto = await PATCH(
      new Request('http://localhost/api/notificaciones', {
        method: 'PATCH',
        body: 'no-json',
      }),
    )

    expect(vacio.status).toBe(400)
    expect(roto.status).toBe(400)
    expect(mocks.marcarLeida).not.toHaveBeenCalled()
    expect(mocks.marcarTodasLeidas).not.toHaveBeenCalled()
  })
})
