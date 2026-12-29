import { beforeEach, describe, expect, it, vi } from 'vitest'

const mocks = vi.hoisted(() => ({
  ticketFindUnique: vi.fn(),
  transaction: vi.fn(),
  tx: {
    ticketRespuesta: { create: vi.fn().mockResolvedValue({ id: 'r1' }) },
    supportTicket: { update: vi.fn().mockResolvedValue({}) },
    auditLog: { create: vi.fn().mockResolvedValue({}) },
    notification: { create: vi.fn().mockResolvedValue({}) },
  },
}))

vi.mock('@/lib/prisma', () => ({
  prisma: {
    supportTicket: { findUnique: mocks.ticketFindUnique },
    $transaction: mocks.transaction,
  },
}))

import { responderTicket } from '@/services/soporte'

const actor = { id: 'admin-1', email: 'soporte@x.com' } as never

beforeEach(() => {
  vi.clearAllMocks()
  mocks.transaction.mockImplementation(async (fn: (tx: unknown) => Promise<unknown>) => fn(mocks.tx))
})

function ticketBase(userId: string | null) {
  return {
    id: 't1',
    estado: 'ABIERTO',
    respuestaEn: null,
    email: null,
    nombre: 'Cliente',
    numeroTramite: 'ST-20261229-ABC',
    userId,
  }
}

describe('responderTicket — aviso al dueño del ticket', () => {
  it('crea aviso CUENTA para el usuario del ticket', async () => {
    mocks.ticketFindUnique.mockResolvedValue(ticketBase('u-cliente'))

    const r = await responderTicket({ ticketId: 't1', mensaje: 'Hola, ya está', actor })

    if (!r.ok) throw new Error(`esperaba ok, llegó ${r.error}`)
    expect(mocks.tx.notification.create).toHaveBeenCalledTimes(1)
    expect(mocks.tx.notification.create).toHaveBeenCalledWith({
      data: {
        userId: 'u-cliente',
        tipo: 'CUENTA',
        titulo: 'Respuesta de soporte',
        mensaje: 'Tenés una respuesta nueva en tu ticket.',
        url: '/soporte',
        actorId: 'admin-1',
      },
    })
  })

  it('sin userId (ticket de visitante) no crea aviso ni falla', async () => {
    mocks.ticketFindUnique.mockResolvedValue(ticketBase(null))

    const r = await responderTicket({ ticketId: 't1', mensaje: 'Hola', actor })

    if (!r.ok) throw new Error(`esperaba ok, llegó ${r.error}`)
    expect(mocks.tx.notification.create).not.toHaveBeenCalled()
  })

  it('no avisa cuando quien responde es el propio dueño del ticket', async () => {
    mocks.ticketFindUnique.mockResolvedValue(ticketBase('admin-1'))

    const r = await responderTicket({ ticketId: 't1', mensaje: 'Hola', actor })

    if (!r.ok) throw new Error(`esperaba ok, llegó ${r.error}`)
    expect(mocks.tx.notification.create).not.toHaveBeenCalled()
  })
})
