import { beforeEach, describe, expect, it, vi } from 'vitest'

import { enlaceWhatsApp } from '@/lib/constantes'
import { encryptField } from '@/lib/db/encrypt'

/**
 * La URL que recibe el clic del botón verde de WhatsApp.
 *
 * `whatsappE164` se guarda cifrado con AES-GCM. Si se lee en claro,
 * `.replace(/\D/g, '')` extrae los dígitos del cifrado y el enlace wa.me
 * apunta a un número inventado: WhatsApp responde "no es un número de
 * teléfono válido" y el profesional pierde el contacto.
 */

const mocks = vi.hoisted(() => ({
  findFirst: vi.fn(),
  tx: {
    $queryRaw: vi.fn().mockResolvedValue([{ ok: 1 }]),
    contactIntent: { findFirst: vi.fn(), create: vi.fn().mockResolvedValue({}) },
    profile: { update: vi.fn().mockResolvedValue({}) },
    profileDailyStat: { upsert: vi.fn().mockResolvedValue({}) },
    user: { findUnique: vi.fn() },
    notification: { create: vi.fn().mockResolvedValue({}) },
  },
  transaction: vi.fn(),
}))

vi.mock('@/lib/prisma', () => ({
  prisma: {
    profile: { findFirst: mocks.findFirst },
    $transaction: mocks.transaction,
  },
}))

import { registrarContacto } from '@/services/contacto'

const NUMERO = '5493814123456'

beforeEach(() => {
  vi.clearAllMocks()
})

describe('registrarContacto', () => {
  it('redirige al número real del perfil, guardado cifrado en la base', async () => {
    mocks.findFirst.mockResolvedValue({
      id: 'p1',
      userId: 'u1',
      whatsappE164: encryptField(NUMERO),
    })

    const r = await registrarContacto({ slug: 'perfil-test', contar: false })

    if (!r.ok) throw new Error(`esperaba ok, llegó ${r.error}`)
    expect(r.data.url).toBe(enlaceWhatsApp(NUMERO))
    // El cifrado jamás debe filtrarse al enlace.
    expect(r.data.url).not.toContain('v1')
  })
})

describe('registrarContacto — aviso al dueño del perfil', () => {
  function prepararTx(ultimoContacto: { createdAt: Date } | null) {
    mocks.transaction.mockImplementation(async (fn: (tx: unknown) => Promise<unknown>) => fn(mocks.tx))
    mocks.tx.contactIntent.findFirst.mockResolvedValue(ultimoContacto)
    mocks.tx.user.findUnique.mockResolvedValue({ name: 'Ana Cliente' })
    mocks.findFirst.mockResolvedValue({
      id: 'p1',
      userId: 'u-dueno',
      whatsappE164: encryptField(NUMERO),
    })
  }

  it('crea un aviso CONSULTA para el dueño cuando el contacto es nuevo', async () => {
    prepararTx(null)

    const r = await registrarContacto({ slug: 'perfil-test', clientId: 'u-cliente' })

    if (!r.ok) throw new Error(`esperaba ok, llegó ${r.error}`)
    expect(r.data.intencionCreada).toBe(true)
    expect(mocks.tx.notification.create).toHaveBeenCalledTimes(1)
    expect(mocks.tx.notification.create).toHaveBeenCalledWith({
      data: {
        userId: 'u-dueno',
        tipo: 'CONSULTA',
        titulo: 'Nueva consulta',
        mensaje: 'Ana Cliente tocó WhatsApp en tu perfil.',
        url: '/panel',
        actorId: 'u-cliente',
      },
    })
  })

  it('no avisa si el mismo cliente ya contactó dentro de las 24 h', async () => {
    prepararTx({ createdAt: new Date() })

    const r = await registrarContacto({ slug: 'perfil-test', clientId: 'u-cliente' })

    if (!r.ok) throw new Error(`esperaba ok, llegó ${r.error}`)
    expect(r.data.intencionCreada).toBe(false)
    expect(mocks.tx.notification.create).not.toHaveBeenCalled()
  })

  it('no avisa en clics anónimos (sin sesión de cliente)', async () => {
    prepararTx(null)

    const r = await registrarContacto({ slug: 'perfil-test', clientId: null })

    if (!r.ok) throw new Error(`esperaba ok, llegó ${r.error}`)
    expect(mocks.tx.notification.create).not.toHaveBeenCalled()
  })

  it('no avisa cuando quien toca WhatsApp es el propio dueño', async () => {
    prepararTx(null)

    const r = await registrarContacto({ slug: 'perfil-test', clientId: 'u-dueno' })

    if (!r.ok) throw new Error(`esperaba ok, llegó ${r.error}`)
    expect(mocks.tx.contactIntent.create).not.toHaveBeenCalled()
    expect(mocks.tx.notification.create).not.toHaveBeenCalled()
  })
})
