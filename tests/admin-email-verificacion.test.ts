import { beforeEach, describe, expect, it, vi } from 'vitest'

import { verificarEmailManual } from '@/services/admin'

/**
 * Verificación manual del email desde el panel de admin.
 *
 * Es la salida para el profesional que no puede abrir el enlace de
 * verificación (spam, correo equivocado): sin email verificado su perfil no
 * se publica. Se prueba que las validaciones corten antes de tocar la base,
 * que quede auditoría con el motivo y que se resincronice la publicación.
 */

const mocks = vi.hoisted(() => ({
  findUnique: vi.fn(),
  userUpdate: vi.fn(),
  auditCreate: vi.fn(),
  sincronizar: vi.fn(),
}))

vi.mock('@/lib/prisma', () => {
  const tx = {
    user: { update: mocks.userUpdate },
    auditLog: { create: mocks.auditCreate },
  }

  return {
    prisma: {
      profile: { findUnique: mocks.findUnique },
      $transaction: vi.fn(async (fn: (cliente: typeof tx) => Promise<unknown>) => fn(tx)),
    },
  }
})

vi.mock('@/services/publicacion', () => ({
  sincronizarPublicacion: mocks.sincronizar,
}))

const ACTOR = { id: 'admin-1', email: 'admin@test.com' }

function verificar(overrides: Partial<Parameters<typeof verificarEmailManual>[0]> = {}) {
  return verificarEmailManual({
    profileId: 'p1',
    motivo: 'Confirmó por teléfono que el correo es suyo',
    actor: ACTOR,
    ...overrides,
  })
}

beforeEach(() => {
  vi.clearAllMocks()
  mocks.sincronizar.mockResolvedValue({ ok: true, data: true })
})

describe('verificarEmailManual', () => {
  it('rechaza un motivo vacío o demasiado corto', async () => {
    const r = await verificar({ motivo: 'ab' })

    expect(r).toMatchObject({ ok: false, code: 'VALIDACION' })
    expect(mocks.userUpdate).not.toHaveBeenCalled()
    expect(mocks.sincronizar).not.toHaveBeenCalled()
  })

  it('devuelve NO_ENCONTRADO si el perfil no existe', async () => {
    mocks.findUnique.mockResolvedValue(null)

    const r = await verificar()

    expect(r).toMatchObject({ ok: false, code: 'NO_ENCONTRADO' })
    expect(mocks.userUpdate).not.toHaveBeenCalled()
  })

  it('marca el email como verificado, lo audita y resincroniza la publicación', async () => {
    mocks.findUnique.mockResolvedValue({
      id: 'p1',
      userId: 'u1',
      user: { email: 'profesional@test.com', emailVerified: null },
    })

    const r = await verificar()

    expect(r.ok).toBe(true)

    const llamada = mocks.userUpdate.mock.calls[0]![0]
    expect(llamada.where).toEqual({ id: 'u1' })
    expect(llamada.data.emailVerified).toBeInstanceOf(Date)

    const auditoria = mocks.auditCreate.mock.calls[0]![0].data as Record<string, any>
    expect(auditoria.action).toBe('perfil.email_manual')
    expect(auditoria.before.verificado).toBe(false)
    expect(auditoria.after.verificado).toBe(true)
    expect(auditoria.after.motivo).toBe('Confirmó por teléfono que el correo es suyo')

    expect(mocks.sincronizar).toHaveBeenCalledWith('p1')
  })
})
