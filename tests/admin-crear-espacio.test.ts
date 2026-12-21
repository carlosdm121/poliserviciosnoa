import { Prisma } from '@prisma/client'
import { beforeEach, describe, expect, it, vi } from 'vitest'

/**
 * Alta administrativa de espacios.
 *
 * Cubre lo que no puede romperse: sin rol de superadmin no se escribe nada,
 * los datos se validan con el mismo schema que el registro público y el
 * espacio nace con email y WhatsApp verificados y aprobado.
 */

const mocks = vi.hoisted(() => ({
  exigirSuperAdmin: vi.fn(),
  transaction: vi.fn(),
  userCreate: vi.fn(),
  profileCreate: vi.fn(),
  estaBloqueado: vi.fn(),
  hashearPassword: vi.fn(),
  sincronizarPublicacion: vi.fn(),
  guardarPerfilEnTx: vi.fn(),
}))

vi.mock('@/lib/admin-auth', () => ({ exigirSuperAdmin: mocks.exigirSuperAdmin }))
vi.mock('@/lib/prisma', () => ({
  prisma: { $transaction: mocks.transaction },
}))
vi.mock('@/lib/password', () => ({ hashearPassword: mocks.hashearPassword }))
vi.mock('@/lib/db/encrypt', () => ({ encryptField: vi.fn(() => 'v1:enc') }))
vi.mock('@/lib/hash', () => ({ hashValor: vi.fn(() => 'hash-valor') }))
vi.mock('@/lib/logger', () => ({
  logger: { debug: vi.fn(), info: vi.fn(), warn: vi.fn(), error: vi.fn() },
}))
vi.mock('@/services/bloqueo', () => ({ estaBloqueado: mocks.estaBloqueado }))
vi.mock('@/services/perfil', () => ({
  ErrorValidacionPerfil: class extends Error {},
  guardarPerfilEnTx: mocks.guardarPerfilEnTx,
}))
vi.mock('@/services/publicacion', () => ({
  sincronizarPublicacion: mocks.sincronizarPublicacion,
}))
vi.mock('@/services/slug-perfil', () => ({
  generarSlugPerfilUnico: vi.fn(async () => 'carlos-ramirez'),
}))

import { adminCrearEspacioCompleto } from '@/app/actions/admin/crear-perfil'
import type { RegistroProfesionalBorrador } from '@/schemas'

const adminOk = {
  ok: true,
  data: { id: 'admin1', email: 'admin@test.com', role: 'SUPERADMIN' },
}

const entrada: RegistroProfesionalBorrador = {
  type: 'PERSON',
  name: 'Carlos Ramírez',
  description: 'Ofrezco servicios de plomería y gasista con 10 años de experiencia en la zona.',
  ubicacion: {
    province: 'TUCUMAN',
    baseCityId: 'city1234567890123456789012',
  },
  catalogo: {
    primaryCategoryId: 'cat1234567890123456789012',
    subcategoryIds: [],
    licenseNumber: '',
  },
  email: 'carlos@test.com',
  password: 'contraseña123',
  whatsapp: '3811234567',
  aceptaTerminos: true,
}

beforeEach(() => {
  vi.clearAllMocks()
  mocks.exigirSuperAdmin.mockResolvedValue(adminOk)
  mocks.estaBloqueado.mockResolvedValue(false)
  mocks.hashearPassword.mockResolvedValue('$2a$12$hash')
  mocks.guardarPerfilEnTx.mockResolvedValue({ ok: true, data: null })
  mocks.sincronizarPublicacion.mockResolvedValue({ ok: true, data: false })
  mocks.transaction.mockImplementation(
    async (fn: (tx: unknown) => Promise<unknown>) =>
      fn({
        user: { create: mocks.userCreate.mockResolvedValue({ id: 'u1' }) },
        profile: { create: mocks.profileCreate.mockResolvedValue({ id: 'p1' }) },
      }),
  )
})

describe('adminCrearEspacioCompleto', () => {
  it('sin rol de superadmin no escribe nada', async () => {
    mocks.exigirSuperAdmin.mockResolvedValue({
      ok: false,
      error: 'No tenés permisos para esta sección.',
      code: 'SIN_PERMISOS',
    })

    const resultado = await adminCrearEspacioCompleto(entrada)

    if (resultado.ok) throw new Error('esperaba error')
    expect(resultado.code).toBe('SIN_PERMISOS')
    expect(mocks.transaction).not.toHaveBeenCalled()
    expect(mocks.hashearPassword).not.toHaveBeenCalled()
  })

  it('valida con el schema del registro público antes de tocar la base', async () => {
    const resultado = await adminCrearEspacioCompleto({
      ...entrada,
      password: 'corta',
      aceptaTerminos: false,
    })

    if (resultado.ok) throw new Error('esperaba error')
    expect(resultado.code).toBe('VALIDACION')
    expect(mocks.transaction).not.toHaveBeenCalled()
  })

  it('crea el espacio verificado y aprobado, y devuelve la clave una sola vez', async () => {
    const resultado = await adminCrearEspacioCompleto(entrada)

    if (!resultado.ok) throw new Error(resultado.error)
    expect(resultado.data).toMatchObject({
      profileId: 'p1',
      email: 'carlos@test.com',
      password: 'contraseña123',
      nombre: 'Carlos Ramírez',
    })
    expect(resultado.data.whatsapp).toMatch(/549/)

    expect(mocks.userCreate).toHaveBeenCalledWith({
      data: expect.objectContaining({
        email: 'carlos@test.com',
        emailVerified: expect.any(Date),
        role: 'PROFESSIONAL',
      }),
      select: { id: true },
    })
    expect(mocks.profileCreate).toHaveBeenCalledWith({
      data: expect.objectContaining({
        moderationStatus: 'APPROVED',
        whatsappVerifiedAt: expect.any(Date),
        whatsappVerifiedBy: 'admin@test.com',
      }),
      select: { id: true },
    })
    expect(mocks.sincronizarPublicacion).toHaveBeenCalledWith('p1')
  })

  it('traduce la colisión de WhatsApp a un mensaje útil', async () => {
    mocks.transaction.mockImplementation(async () => {
      throw new Prisma.PrismaClientKnownRequestError('Unique constraint failed', {
        code: 'P2002',
        clientVersion: 'test',
        meta: { target: ['whatsappHash'] },
      })
    })

    const resultado = await adminCrearEspacioCompleto(entrada)

    if (resultado.ok) throw new Error('esperaba error')
    expect(resultado.code).toBe('DUPLICADO')
    expect(resultado.error).toContain('WhatsApp')
  })
})
