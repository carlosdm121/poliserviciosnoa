import { beforeEach, describe, expect, it, vi } from 'vitest'

const mocks = vi.hoisted(() => ({
  findMany: vi.fn(),
  count: vi.fn(),
  updateMany: vi.fn(),
}))

vi.mock('@/lib/prisma', () => ({
  prisma: {
    notification: {
      findMany: mocks.findMany,
      count: mocks.count,
      updateMany: mocks.updateMany,
    },
  },
}))

import {
  crearNotificacion,
  listarNotificaciones,
  marcarLeida,
  marcarTodasLeidas,
} from '@/services/notificaciones'

beforeEach(() => {
  vi.clearAllMocks()
})

function txFalsa() {
  return { notification: { create: vi.fn().mockResolvedValue({}) } }
}

describe('crearNotificacion', () => {
  it('crea la fila en la transacción dada con los datos del aviso', async () => {
    const tx = txFalsa()
    await crearNotificacion(tx as never, {
      userId: 'u-dueno',
      tipo: 'CONSULTA',
      titulo: 'Nueva consulta',
      mensaje: 'Ana tocó WhatsApp en tu perfil.',
      url: '/panel',
      actorId: 'u-cliente',
    })

    expect(tx.notification.create).toHaveBeenCalledTimes(1)
    expect(tx.notification.create).toHaveBeenCalledWith({
      data: {
        userId: 'u-dueno',
        tipo: 'CONSULTA',
        titulo: 'Nueva consulta',
        mensaje: 'Ana tocó WhatsApp en tu perfil.',
        url: '/panel',
        actorId: 'u-cliente',
      },
    })
  })

  it('no crea autoaviso cuando actor y destinatario son el mismo usuario', async () => {
    const tx = txFalsa()
    await crearNotificacion(tx as never, {
      userId: 'u1',
      tipo: 'RESENA',
      titulo: 'Reseña nueva',
      mensaje: 'Te dejaste una reseña',
      url: '/panel',
      actorId: 'u1',
    })

    expect(tx.notification.create).not.toHaveBeenCalled()
  })

  it('guarda actorId nulo cuando no hay actor', async () => {
    const tx = txFalsa()
    await crearNotificacion(tx as never, {
      userId: 'u1',
      tipo: 'CUENTA',
      titulo: 'Pago acreditado',
      mensaje: 'Tu pago fue acreditado y tu plan está activo.',
      url: '/panel/suscripcion',
    })

    expect(tx.notification.create).toHaveBeenCalledWith({
      data: expect.objectContaining({ actorId: null }),
    })
  })
})

describe('listarNotificaciones', () => {
  it('devuelve las últimas 20 del usuario y el conteo de no leídas', async () => {
    const items = [{ id: 'n1', tipo: 'CONSULTA' as const, titulo: 'Nueva consulta', mensaje: 'm', url: '/panel', actorId: null, leidaEn: null, createdAt: new Date() }]
    mocks.findMany.mockResolvedValue(items)
    mocks.count.mockResolvedValue(3)

    const r = await listarNotificaciones('u1')

    expect(mocks.findMany).toHaveBeenCalledWith({
      where: { userId: 'u1' },
      orderBy: { createdAt: 'desc' },
      take: 20,
    })
    expect(mocks.count).toHaveBeenCalledWith({
      where: { userId: 'u1', leidaEn: null },
    })
    expect(r.items).toEqual(items)
    expect(r.noLeidas).toBe(3)
  })
})

describe('marcarLeida', () => {
  it('solo marca filas propias y aún no leídas', async () => {
    mocks.updateMany.mockResolvedValue({ count: 1 })
    await marcarLeida('u1', 'n1')

    expect(mocks.updateMany).toHaveBeenCalledTimes(1)
    const args = mocks.updateMany.mock.calls[0]![0]
    expect(args.where).toEqual({ id: 'n1', userId: 'u1', leidaEn: null })
    expect(args.data.leidaEn).toBeInstanceOf(Date)
  })
})

describe('marcarTodasLeidas', () => {
  it('marca todas las no leídas del usuario', async () => {
    mocks.updateMany.mockResolvedValue({ count: 5 })
    await marcarTodasLeidas('u1')

    const args = mocks.updateMany.mock.calls[0]![0]
    expect(args.where).toEqual({ userId: 'u1', leidaEn: null })
    expect(args.data.leidaEn).toBeInstanceOf(Date)
  })
})
