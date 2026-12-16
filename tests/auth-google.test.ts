import type { Adapter } from 'next-auth/adapters'
import { beforeEach, describe, expect, it, vi } from 'vitest'

const mocks = vi.hoisted(() => ({
  userFindUnique: vi.fn(),
  userCreate: vi.fn(),
  accountFindUnique: vi.fn(),
}))

vi.mock('@/lib/env', () => ({
  env: {
    google: { clientId: 'google-id', clientSecret: 'google-secret' },
  },
}))

vi.mock('@/lib/prisma', () => ({
  prisma: {
    user: { findUnique: mocks.userFindUnique, create: mocks.userCreate },
    account: { findUnique: mocks.accountFindUnique },
  },
}))

vi.mock('@/lib/password', () => ({ verificarPassword: vi.fn() }))

import { authOptions } from '@/lib/auth'

const googleProvider = authOptions.providers.find(
  (provider) => 'id' in provider && provider.id === 'google',
) as unknown as { options?: { allowDangerousEmailAccountLinking?: boolean } } | undefined

beforeEach(() => {
  vi.clearAllMocks()
})

describe('GoogleProvider y adaptador', () => {
  it('habilita el vínculo por email para que lo controle el callback signIn', () => {
    expect(googleProvider?.options?.allowDangerousEmailAccountLinking).toBe(true)
  })

  it('createUser marca el email como verificado y crea CLIENT', async () => {
    mocks.userCreate.mockResolvedValue({ id: 'u1' })
    const adapter = authOptions.adapter as Adapter

    await adapter.createUser!({
      email: 'nuevo@gmail.com',
      emailVerified: null,
      name: 'Nuevo',
      image: null,
    })

    expect(mocks.userCreate).toHaveBeenCalledWith({
      data: expect.objectContaining({
        email: 'nuevo@gmail.com',
        emailVerified: expect.any(Date),
        role: 'CLIENT',
      }),
    })
  })
})

describe('callback signIn con Google', () => {
  async function signInGoogle(email: string): Promise<boolean | string> {
    const callback = authOptions.callbacks!.signIn!
    return callback({
      user: { id: 'google-sub', email, name: 'Ana', image: null },
      account: { provider: 'google', providerAccountId: 'google-sub', type: 'oauth' },
    } as never)
  }

  it('deja pasar las credenciales sin consultar la base', async () => {
    const callback = authOptions.callbacks!.signIn!
    const resultado = await callback({
      user: { id: 'u1', email: 'ana@test.com' },
      account: { provider: 'credentials', providerAccountId: 'ana@test.com', type: 'credentials' },
    } as never)

    expect(resultado).toBe(true)
    expect(mocks.accountFindUnique).not.toHaveBeenCalled()
  })

  it('permite una cuenta que ya estaba vinculada a Google aunque no tenga emailVerified', async () => {
    mocks.accountFindUnique.mockResolvedValue({ id: 'acc1' })

    expect(await signInGoogle('viejo@gmail.com')).toBe(true)
    expect(mocks.userFindUnique).not.toHaveBeenCalled()
  })

  it('vincula una cuenta existente con email verificado', async () => {
    mocks.accountFindUnique.mockResolvedValue(null)
    mocks.userFindUnique.mockResolvedValue({ emailVerified: new Date() })

    expect(await signInGoogle('verificado@test.com')).toBe(true)
  })

  it('rechaza una cuenta existente con email sin verificar', async () => {
    mocks.accountFindUnique.mockResolvedValue(null)
    mocks.userFindUnique.mockResolvedValue({ emailVerified: null })

    expect(await signInGoogle('sinverificar@test.com')).toBe(false)
  })

  it('permite crear una cuenta nueva con Google', async () => {
    mocks.accountFindUnique.mockResolvedValue(null)
    mocks.userFindUnique.mockResolvedValue(null)

    expect(await signInGoogle('nueva@gmail.com')).toBe(true)
  })
})

describe('callback session', () => {
  it('toma el rol actualizado de la base', async () => {
    mocks.userFindUnique.mockResolvedValue({ role: 'PROFESSIONAL', sessionVersion: 2 })
    const callback = authOptions.callbacks!.session!

    const resultado = await callback({
      session: {
        user: {
          id: '',
          email: 'ana@test.com',
          name: 'Ana',
          role: 'CLIENT',
          sessionVersion: 2,
        },
        expires: '',
      },
      token: { id: 'u1', role: 'CLIENT', sessionVersion: 2 },
    } as never)

    const sesion = resultado as unknown as { user: { role: string } } | null
    expect(sesion?.user.role).toBe('PROFESSIONAL')
  })

  it('invalida la sesión si cambia sessionVersion', async () => {
    mocks.userFindUnique.mockResolvedValue({ role: 'CLIENT', sessionVersion: 3 })
    const callback = authOptions.callbacks!.session!

    const resultado = await callback({
      session: {
        user: { id: '', email: 'ana@test.com', name: 'Ana', role: 'CLIENT', sessionVersion: 2 },
        expires: '',
      },
      token: { id: 'u1', role: 'CLIENT', sessionVersion: 2 },
    } as never)

    expect(resultado).toBeNull()
  })
})
