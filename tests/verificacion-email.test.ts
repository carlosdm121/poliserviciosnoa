import { beforeEach, describe, expect, it, vi } from 'vitest'

const prismaMock = vi.hoisted(() => ({
  verificationToken: { findUnique: vi.fn(), deleteMany: vi.fn() },
  user: { findUnique: vi.fn(), update: vi.fn() },
}))

vi.mock('@/lib/prisma', () => ({ prisma: prismaMock }))

import {
  TOKEN_VIDA_SEGUNDOS,
  armarUrlVerificacion,
  fechaExpiracionToken,
  generarTokenVerificacion,
  hashearTokenVerificacion,
  verificarEmailConToken,
} from '@/lib/verificacion-email'

describe('generarTokenVerificacion', () => {
  it('genera 32 bytes en base64url', () => {
    // 32 bytes en base64 son 44 caracteres con padding; base64url lo saca.
    expect(generarTokenVerificacion()).toMatch(/^[A-Za-z0-9_-]{43}$/)
  })

  it('no repite tokens', () => {
    const tokens = new Set(Array.from({ length: 200 }, generarTokenVerificacion))

    expect(tokens.size).toBe(200)
  })
})

describe('hashearTokenVerificacion', () => {
  it('es estable y devuelve 64 caracteres hexadecimales', () => {
    const token = 'token-de-prueba'

    expect(hashearTokenVerificacion(token)).toBe(hashearTokenVerificacion(token))
    expect(hashearTokenVerificacion(token)).toMatch(/^[a-f0-9]{64}$/)
  })

  it('no devuelve el token en claro', () => {
    const token = generarTokenVerificacion()

    expect(hashearTokenVerificacion(token)).not.toBe(token)
  })

  it('distingue tokens distintos', () => {
    expect(hashearTokenVerificacion('token-a')).not.toBe(hashearTokenVerificacion('token-b'))
  })
})

describe('fechaExpiracionToken', () => {
  it('vence a las 24 horas', () => {
    const ahora = new Date('2026-01-01T00:00:00.000Z')
    const vence = fechaExpiracionToken(ahora)

    expect(TOKEN_VIDA_SEGUNDOS).toBe(24 * 60 * 60)
    expect(vence.getTime() - ahora.getTime()).toBe(TOKEN_VIDA_SEGUNDOS * 1000)
  })
})

describe('armarUrlVerificacion', () => {
  it('arma el enlace con NEXTAUTH_URL y el token codificado', () => {
    expect(armarUrlVerificacion('abc-_123')).toBe(
      'http://localhost:3000/verificar-email?token=abc-_123',
    )
  })
})

describe('verificarEmailConToken', () => {
  const email = 'pro@example.com'
  const token = 'token-valido'

  beforeEach(() => {
    vi.clearAllMocks()
    prismaMock.verificationToken.findUnique.mockResolvedValue({
      identifier: email,
      token: hashearTokenVerificacion(token),
      expires: new Date(Date.now() + 60_000),
    })
    prismaMock.verificationToken.deleteMany.mockResolvedValue({ count: 0 })
    prismaMock.user.update.mockResolvedValue({})
  })

  // `identifier` guarda el email, no el id del usuario: buscarlo como id
  // devolvía siempre null y el enlace válido respondía "no es válido".
  it('busca al usuario por el email guardado en identifier', async () => {
    prismaMock.user.findUnique.mockResolvedValue({
      id: 'usr_1',
      email,
      emailVerified: null,
    })

    const resultado = await verificarEmailConToken(token)

    expect(prismaMock.user.findUnique).toHaveBeenCalledWith(
      expect.objectContaining({ where: { email } }),
    )
    expect(resultado).toEqual({ estado: 'VERIFICADO', email })
  })
})
