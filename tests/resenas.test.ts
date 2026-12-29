import { beforeEach, describe, expect, it, vi } from 'vitest'

const mocks = vi.hoisted(() => ({
  profileFindFirst: vi.fn(),
  contactFindFirst: vi.fn(),
  userFindUnique: vi.fn(),
  transaction: vi.fn(),
  tx: {
    profileReview: {
      findUnique: vi.fn(),
      create: vi.fn().mockResolvedValue({ id: 'r1' }),
      update: vi.fn().mockResolvedValue({ id: 'r1' }),
      aggregate: vi.fn().mockResolvedValue({ _count: { rating: 1 }, _avg: { rating: 5 } }),
    },
    notification: { create: vi.fn().mockResolvedValue({}) },
  },
}))

vi.mock('@/lib/prisma', () => ({
  prisma: {
    profile: { findFirst: mocks.profileFindFirst },
    contactIntent: { findFirst: mocks.contactFindFirst },
    user: { findUnique: mocks.userFindUnique },
    $transaction: mocks.transaction,
  },
}))

import { crearOActualizarResena } from '@/services/resenas'

beforeEach(() => {
  vi.clearAllMocks()
  mocks.transaction.mockImplementation(async (fn: (tx: unknown) => Promise<unknown>) => fn(mocks.tx))
  mocks.profileFindFirst.mockResolvedValue({ id: 'p1', userId: 'u-dueno', slug: 'ana-test' })
  mocks.contactFindFirst.mockResolvedValue({ id: 'c1' })
  mocks.userFindUnique.mockResolvedValue({ role: 'CLIENT', name: 'Ana Cliente' })
})

describe('crearOActualizarResena — aviso al dueño', () => {
  it('avisa RESENA al dueño cuando la reseña es nueva', async () => {
    mocks.tx.profileReview.findUnique.mockResolvedValue(null)

    const r = await crearOActualizarResena({
      profileId: 'p1',
      clientId: 'u-cliente',
      rating: 5,
      comment: 'Excelente trabajo',
    })

    if (!r.ok) throw new Error(`esperaba ok, llegó ${r.error}`)
    expect(mocks.tx.notification.create).toHaveBeenCalledTimes(1)
    expect(mocks.tx.notification.create).toHaveBeenCalledWith({
      data: {
        userId: 'u-dueno',
        tipo: 'RESENA',
        titulo: 'Reseña nueva',
        mensaje: 'Ana Cliente te dejó una reseña de 5★: “Excelente trabajo”.',
        url: '/p/ana-test',
        actorId: 'u-cliente',
      },
    })
  })

  it('no avisa cuando la reseña ya existía y se actualiza', async () => {
    mocks.tx.profileReview.findUnique.mockResolvedValue({ id: 'r1' })

    const r = await crearOActualizarResena({
      profileId: 'p1',
      clientId: 'u-cliente',
      rating: 4,
      comment: 'Otro texto',
    })

    if (!r.ok) throw new Error(`esperaba ok, llegó ${r.error}`)
    expect(mocks.tx.notification.create).not.toHaveBeenCalled()
  })

  it('trunca el extracto a 80 caracteres y quita saltos de línea', async () => {
    mocks.tx.profileReview.findUnique.mockResolvedValue(null)
    const largo = ('muy bueno\n'.repeat(30)).trim()

    const r = await crearOActualizarResena({
      profileId: 'p1',
      clientId: 'u-cliente',
      rating: 5,
      comment: largo,
    })

    if (!r.ok) throw new Error(`esperaba ok, llegó ${r.error}`)
    const data = mocks.tx.notification.create.mock.calls[0]![0].data
    expect(data.mensaje).not.toContain('\n')
    expect(data.mensaje.length).toBeLessThanOrEqual('Ana Cliente te dejó una reseña de 5★: “”.'.length + 80)
  })
})
