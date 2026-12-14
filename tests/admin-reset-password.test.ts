import { beforeEach, describe, expect, it, vi } from 'vitest'

const mocks = vi.hoisted(() => ({
  userFindUnique: vi.fn(),
  profileFindUnique: vi.fn(),
  transaction: vi.fn(),
  userUpdate: vi.fn(),
  registrarAuditoria: vi.fn(),
  hashearPassword: vi.fn(),
  generarPasswordTemporal: vi.fn(),
  decryptField: vi.fn(),
}))

vi.mock('@/lib/prisma', () => ({
  prisma: {
    user: { findUnique: mocks.userFindUnique },
    profile: { findUnique: mocks.profileFindUnique },
    $transaction: mocks.transaction,
  },
}))

vi.mock('@/services/auditoria', () => ({
  registrarAuditoria: mocks.registrarAuditoria,
}))

vi.mock('@/lib/password', () => ({
  hashearPassword: mocks.hashearPassword,
  generarPasswordTemporal: mocks.generarPasswordTemporal,
}))

vi.mock('@/lib/db/encrypt', () => ({
  decryptField: mocks.decryptField,
}))

import { restablecerPasswordUsuario } from '@/services/admin-password'

const actor = { id: 'admin-1', email: 'admin@poliservicios.com' }

beforeEach(() => {
  vi.clearAllMocks()
  mocks.generarPasswordTemporal.mockReturnValue('ClaveTemp123!')
  mocks.hashearPassword.mockResolvedValue('$2a$12$hash-nuevo')
  mocks.transaction.mockImplementation(async (fn: (tx: unknown) => Promise<unknown>) =>
    fn({ user: { update: mocks.userUpdate } }),
  )
  mocks.userUpdate.mockResolvedValue({})
  mocks.registrarAuditoria.mockResolvedValue(undefined)
  mocks.decryptField.mockReturnValue('+5493812137880')
})

describe('restablecerPasswordUsuario', () => {
  it('rechaza un email inválido sin tocar la base', async () => {
    const resultado = await restablecerPasswordUsuario({ email: 'no-es-email', actor })

    expect(resultado.ok).toBe(false)
    if (resultado.ok) return
    expect(resultado.code).toBe('VALIDACION')
    expect(mocks.userFindUnique).not.toHaveBeenCalled()
  })

  it('avisa cuando no existe una cuenta con ese email', async () => {
    mocks.userFindUnique.mockResolvedValue(null)

    const resultado = await restablecerPasswordUsuario({
      email: 'nadie@test.com',
      actor,
    })

    expect(resultado.ok).toBe(false)
    if (resultado.ok) return
    expect(resultado.code).toBe('NO_ENCONTRADO')
    expect(mocks.transaction).not.toHaveBeenCalled()
  })

  it('guarda la clave nueva, invalida sesiones y devuelve el WhatsApp para pasarla', async () => {
    mocks.userFindUnique.mockResolvedValue({
      id: 'u1',
      email: 'ana@test.com',
      name: 'Ana',
      passwordHash: '$2a$12$viejo',
    })
    mocks.profileFindUnique.mockResolvedValue({ whatsappE164: 'v1:enc' })

    const resultado = await restablecerPasswordUsuario({ email: ' Ana@Test.com ', actor })

    expect(resultado.ok).toBe(true)
    if (!resultado.ok) return

    expect(resultado.data).toEqual({
      password: 'ClaveTemp123!',
      email: 'ana@test.com',
      name: 'Ana',
      whatsapp: '+5493812137880',
    })
    expect(mocks.hashearPassword).toHaveBeenCalledWith('ClaveTemp123!')
    expect(mocks.userUpdate).toHaveBeenCalledWith({
      where: { id: 'u1' },
      data: {
        passwordHash: '$2a$12$hash-nuevo',
        sessionVersion: { increment: 1 },
      },
    })
    expect(mocks.registrarAuditoria).toHaveBeenCalledWith(
      expect.objectContaining({
        actor,
        accion: 'usuario.password_restablecida',
        entidad: 'User',
        entidadId: 'u1',
      }),
      expect.anything(),
    )
  })
})
