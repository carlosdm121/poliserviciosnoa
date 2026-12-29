import { Prisma } from '@prisma/client'
import { beforeEach, describe, expect, it, vi } from 'vitest'

const mocks = vi.hoisted(() => ({
  consultarPago: vi.fn(),
  webhookCreate: vi.fn(),
  webhookFindUnique: vi.fn(),
  webhookUpdate: vi.fn().mockResolvedValue({}),
  subFindUnique: vi.fn(),
  profileFindUnique: vi.fn(),
  emailLogCreate: vi.fn().mockResolvedValue({ id: 'e1' }),
  transaction: vi.fn(),
  tx: {
    payment: { upsert: vi.fn().mockResolvedValue({}) },
    subscription: { update: vi.fn() },
    profile: { findUnique: vi.fn() },
    notification: { create: vi.fn().mockResolvedValue({}) },
  },
}))

vi.mock('@/lib/prisma', () => ({
  prisma: {
    webhookEvent: {
      create: mocks.webhookCreate,
      findUnique: mocks.webhookFindUnique,
      update: mocks.webhookUpdate,
      updateMany: vi.fn().mockResolvedValue({ count: 0 }),
    },
    subscription: { findUnique: mocks.subFindUnique, findFirst: vi.fn().mockResolvedValue(null) },
    profile: { findUnique: mocks.profileFindUnique },
    emailLog: { create: mocks.emailLogCreate, delete: vi.fn().mockResolvedValue({}) },
    $transaction: mocks.transaction,
  },
}))

vi.mock('@/lib/mp', () => ({
  getProveedor: () => ({ consultarPago: mocks.consultarPago }),
}))

vi.mock('@/lib/email', () => ({
  enviarEmailPagoAprobado: vi.fn().mockResolvedValue({ ok: true }),
}))

vi.mock('@/lib/env', () => ({
  env: { NEXTAUTH_URL: 'http://localhost:3000' },
}))

vi.mock('@/services/facturacion', () => ({
  encolarFacturaSeguro: vi.fn().mockResolvedValue(undefined),
  solicitarNotaDeCredito: vi.fn().mockResolvedValue(undefined),
}))

vi.mock('@/services/publicacion', () => ({
  sincronizarPublicacion: vi.fn().mockResolvedValue({ ok: true }),
}))

vi.mock('@/services/configuracion', () => ({
  diasDeGracia: vi.fn().mockResolvedValue(3),
}))

import { procesarWebhookMercadoPago } from '@/services/webhook-mercadopago'

const PAGO = {
  id: 'mp-1',
  estado: 'approved',
  estadoDetalle: null,
  monto: 10000,
  moneda: 'ARS',
  fee: null,
  neto: null,
  pagadoEn: new Date(),
  reembolsadoEn: null,
  preapprovalId: 'pre-1',
  externalReference: null,
}

const SUSCRIPCION = {
  id: 's1',
  profileId: 'p1',
  status: 'PENDING',
  currentPeriodStart: null,
  currentPeriodEnd: null,
  cancelAtPeriodEnd: false,
  cancelledAt: null,
  pastDueSince: null,
  graceUntil: null,
}

beforeEach(() => {
  vi.clearAllMocks()
  mocks.transaction.mockImplementation(async (fn: (tx: unknown) => Promise<unknown>) => fn(mocks.tx))
  mocks.consultarPago.mockResolvedValue(PAGO)
  mocks.subFindUnique.mockResolvedValue(SUSCRIPCION)
  mocks.profileFindUnique.mockResolvedValue({
    slug: 'ana-test',
    userId: 'u-dueno',
    user: { email: 'ana@x.com', name: 'Ana' },
  })
  mocks.tx.profile.findUnique.mockResolvedValue({ userId: 'u-dueno' })
  mocks.tx.subscription.update.mockResolvedValue({
    ...SUSCRIPCION,
    status: 'ACTIVE',
    currentPeriodEnd: new Date(Date.now() + 30 * 86400000),
  })
})

describe('webhook MP — aviso de pago acreditado', () => {
  it('crea un aviso CUENTA al dueño cuando el pago se acredita', async () => {
    mocks.webhookCreate.mockResolvedValue({})

    const r = await procesarWebhookMercadoPago({
      evento: { tipo: 'payment', recursoId: 'mp-1', notificacionId: null, accion: null } as never,
      payloadHash: 'h1',
    })

    if (!r.ok) throw new Error(`esperaba ok, llegó ${r.error}`)
    expect(r.data.accion).toBe('procesado')
    expect(mocks.tx.notification.create).toHaveBeenCalledTimes(1)
    expect(mocks.tx.notification.create).toHaveBeenCalledWith({
      data: {
        userId: 'u-dueno',
        tipo: 'CUENTA',
        titulo: 'Pago acreditado',
        mensaje: 'Tu pago fue acreditado y tu plan está activo.',
        url: '/panel/suscripcion',
        actorId: null,
      },
    })
  })

  it('un evento duplicado no crea un segundo aviso', async () => {
    const duplicado = new Prisma.PrismaClientKnownRequestError('dup', {
      code: 'P2002',
      clientVersion: 'test',
    })
    mocks.webhookCreate.mockRejectedValue(duplicado)
    mocks.webhookFindUnique.mockResolvedValue({ processedAt: new Date(), error: null })

    const r = await procesarWebhookMercadoPago({
      evento: { tipo: 'payment', recursoId: 'mp-1', notificacionId: null, accion: null } as never,
      payloadHash: 'h1',
    })

    if (!r.ok) throw new Error(`esperaba ok, llegó ${r.error}`)
    expect(r.data.accion).toBe('duplicado')
    expect(mocks.tx.notification.create).not.toHaveBeenCalled()
  })
})
