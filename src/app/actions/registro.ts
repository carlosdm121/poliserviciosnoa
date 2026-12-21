'use server'

import { Prisma } from '@prisma/client'
import { headers } from 'next/headers'
import { getServerSession } from 'next-auth'

import { authOptions } from '@/lib/auth'
import { ipHasheada } from '@/lib/peticion'
import { prisma } from '@/lib/prisma'
import { rateLimit } from '@/lib/ratelimit'
import { encryptField } from '@/lib/db/encrypt'
import { generarSlugPerfilUnico } from '@/services/slug-perfil'
import { hashValor } from '@/lib/hash'
import { logger } from '@/lib/logger'
import { hashearPassword } from '@/lib/password'
import { estaBloqueado } from '@/services/bloqueo'
import { esEmailDesechable, registrarAltaDesdeIp, registrarRiesgo } from '@/services/riesgo'
import {
  registroProfesionalGoogleSchema,
  registroProfesionalSchema,
  type RegistroProfesionalBorrador,
  type RegistroProfesionalGoogleBorrador,
  type RegistroProfesionalGoogleInput,
} from '@/schemas'
import { ErrorValidacionPerfil, guardarPerfilEnTx } from '@/services/perfil'
import { err, ERROR_CODES, ok, type Resultado } from '@/types/resultado'

/** Máximo de altas de profesional por IP y hora. Evita crear cuentas en masa. */
const ALTAS_POR_IP_Y_HORA = 5

/**
 * Alta de profesional.
 *
 * Aplica las reglas que no se pueden dejar solo en el formulario:
 * 1. El email es único. La base lo impone con P2002, pero se traduce a un
 *    mensaje útil en vez de dejar que estalle la excepción.
 * 2. El WhatsApp es único en toda la plataforma. Dos perfiles con el mismo
 *    número es un problema de confianza: los clientes no saben a cuál le
 *    escriben.
 * 3. Se crea el `Profile` junto al `User` en una transacción: un usuario sin
 *    perfil no puede hacer nada y queda como basura.
 *
 * El perfil nace sin publicar: falta verificar el email y completar los datos.
 * Ver `services/publicacion.ts`.
 */
export async function registrarProfesional(
  data: RegistroProfesionalBorrador,
): Promise<Resultado<{ email: string }>> {
  // La IP se lee acá y no viene del formulario: si la mandara el cliente,
  // cualquiera la falsea y la señal de altas múltiples no sirve para nada.
  const ip = await ipDelRequest()
  const ipHash = ip ? await ipHasheada() : 'desconocida'

  const limiteAlta = await rateLimit(`alta:ip:${ipHash}`, ALTAS_POR_IP_Y_HORA, 3600)

  if (limiteAlta.limitado) {
    logger.warn('registro: límite de altas por IP alcanzado', { ipHash })
    return err(
      'Demasiados intentos de registro desde esta conexión. Probá más tarde.',
      ERROR_CODES.RATE_LIMIT,
    )
  }

  // Validar en el servidor aunque el formulario ya haya validado: el cliente
  // se puede manipular, y esta es la única frontera real.
  const parseado = registroProfesionalSchema.safeParse(data)
  if (!parseado.success) {
    const primero = parseado.error.issues[0]
    return err(primero?.message ?? 'Revisá los datos del formulario.', ERROR_CODES.VALIDACION)
  }

  // Esquema plano: { ...perfil, email, password, whatsapp, aceptaTerminos }
  const { email, password, whatsapp, aceptaTerminos, ...perfil } = parseado.data
  const { name } = perfil

  if (!aceptaTerminos) {
    return err('Para crear la cuenta tenés que aceptar los términos.', ERROR_CODES.VALIDACION)
  }

  const validacion = await validarAltaProfesional(perfil, email, whatsapp)
  if (!validacion.ok) return err(validacion.error, validacion.code)

  // Slug único.
  const slug = await generarSlugPerfilUnico(name)

  // Fuera de la transacción: bcryptjs (costo 12) tarda ~300 ms y es puro CPU.
  // Adentro se comía el timeout por defecto de 5 s y la transacción moría con
  // P2028. Mismo criterio que crear-perfil.ts.
  const passwordHash = await hashearPassword(password)

  // Dentro de una única transacción: User + Profile + guardarPerfilEnTx.
  try {
    await prisma.$transaction(async (tx) => {
      // 1. User
      const user = await tx.user.create({
        data: {
          email,
          passwordHash,
          name,
          role: 'PROFESSIONAL',
          emailVerified: null,
          signupIpHash: ip ? hashValor(ip) : null,
        },
      })

      // 2. Profile (mínimo)
      const profile = await tx.profile.create({
        data: {
          userId: user.id,
          name,
          slug,
          whatsappE164: encryptField(whatsapp),
          whatsappHash: hashValor(whatsapp),
          type: perfil.type,
          moderationStatus: 'APPROVED',
        },
      })

      // 3. Perfil completo (rubros, ubicación, empresa, etc.)
      const resultadoPerfil = await guardarPerfilEnTx(tx, profile.id, perfil)
      // Si la validación falla y este Resultado se ignora, la transacción
      // commitea el perfil mínimo sin rubros ni ubicación y el alta reporta
      // éxito: se re-lanza para que revierta todo.
      if (!resultadoPerfil.ok) {
        throw new ErrorValidacionPerfil(resultadoPerfil.error)
      }
    }, { timeout: 15000, maxWait: 5000 })
  } catch (error: unknown) {
    if (error instanceof ErrorValidacionPerfil) {
      return err(error.message, ERROR_CODES.VALIDACION)
    }

    const duplicado = errorDuplicado(error)
    if (duplicado) return duplicado

    logger.error('registroProfesional: error inesperado', {
      error,
      // `name` + `message` no traen el código de Prisma (P2002, P2028...):
      // sin esto, en los logs de Vercel se ve el error pero no la causa.
      codigo: (error as { code?: string }).code,
      email,
    })
    return err('No pudimos crear tu cuenta. Probá de nuevo en un rato.', ERROR_CODES.DESCONOCIDO)
  }

  // Email de verificación (fuera de la transacción). Si falla, rollback borrando usuario.
  try {
    const { crearTokenVerificacion } = await import('@/lib/verificacion-email')
    const token = await crearTokenVerificacion(email)

    const { enviarEmailVerificacion } = await import('@/lib/email')
    const envio = await enviarEmailVerificacion({ email, nombre: name, token })

    // `enviar` nunca tira: devuelve `{ ok: false }` ante un rechazo de Resend.
    // Sin este chequeo, la cuenta quedaba creada, el usuario sin email y la UI
    // diciendo que todo salió bien. Al tirar acá entra el rollback de abajo y el
    // profesional reintenta el alta entera en vez de quedar trabado sin verificar.
    if (!envio.ok) {
      throw new Error(envio.error)
    }
  } catch (error: unknown) {
    try {
      await prisma.user.delete({ where: { email } })
    } catch (rollbackError) {
      logger.error('registroProfesional: rollback fallido', { originalError: error, rollbackError })
    }
    logger.error('registroProfesional: no se pudo enviar el email de verificación', {
      error,
      codigo: (error as { code?: string }).code,
    })
    return err('No pudimos crear tu cuenta. Probá de nuevo en un rato.', ERROR_CODES.ERROR_EXTERNO)
  }

  // Señales de riesgo.
  await registrarRiesgoDelAlta(email, ip).catch(() => {})

  return ok({ email })
}

/**
 * Reglas de alta comunes a email/contraseña y Google.
 *
 * Valida rubros contra la base y la lista de bloqueo. Devuelve el primer error
 * en el formato de `Resultado` para que cada acción lo propague tal cual.
 */
async function validarAltaProfesional(
  perfil: Omit<RegistroProfesionalGoogleInput, 'whatsapp' | 'aceptaTerminos'>,
  email: string,
  whatsapp: string,
): Promise<Resultado<null>> {
  const { primaryCategoryId, secondaryCategoryId } = perfil.catalogo
  const rubrosSolicitados = [primaryCategoryId, secondaryCategoryId].filter(
    (valor): valor is string => Boolean(valor),
  )

  const rubrosValidos = await prisma.category.findMany({
    where: { id: { in: rubrosSolicitados }, isActive: true },
    select: { id: true },
  })

  if (rubrosValidos.length !== new Set(rubrosSolicitados).size) {
    return err(
      'Alguno de los rubros no existe o está desactivado.',
      ERROR_CODES.VALIDACION,
    )
  }

  if (secondaryCategoryId && secondaryCategoryId === primaryCategoryId) {
    return err(
      'El rubro secundario tiene que ser distinto del principal.',
      ERROR_CODES.VALIDACION,
    )
  }

  const [emailBloqueado, whatsappBloqueado] = await Promise.all([
    estaBloqueado('EMAIL', email),
    estaBloqueado('WHATSAPP_HASH', whatsapp),
  ])

  if (emailBloqueado || whatsappBloqueado) {
    logger.warn('registro: intento con identificador bloqueado', { email, whatsapp })

    return err(
      'No pudimos crear la cuenta con esos datos. Escribinos y lo revisamos.',
      ERROR_CODES.SIN_PERMISOS,
    )
  }

  return ok(null)
}

/** Traduce una colisión unique de Prisma a un mensaje útil, o `null`. */
function errorDuplicado(error: unknown): Resultado<never> | null {
  if (!(error instanceof Prisma.PrismaClientKnownRequestError) || error.code !== 'P2002') {
    return null
  }

  const objetivo = error.meta?.target
  // Los nombres son los de la columna unique real en el schema:
  // `whatsappHash`, `cuitHash` y `slug`. Comparar con 'whatsapp' o 'cuit'
  // (sin el sufijo) nunca matcheaba y todo caía en el mensaje genérico.
  const campos = Array.isArray(objetivo) ? objetivo.map(String) : []

  if (campos.includes('email')) {
    return err(
      'Ya existe una cuenta con ese email. Probá entrar en lugar de registrarte.',
      ERROR_CODES.DUPLICADO,
    )
  }

  if (campos.includes('whatsappE164') || campos.includes('whatsappHash')) {
    return err(
      'Ese número de WhatsApp ya está en un perfil. Cada número puede tener un solo perfil.',
      ERROR_CODES.DUPLICADO,
    )
  }

  if (campos.includes('cuitHash')) {
    return err(
      'Ese CUIT ya está en otro perfil. Cada empresa puede tener un solo perfil.',
      ERROR_CODES.DUPLICADO,
    )
  }

  if (campos.includes('slug')) {
    // Carrera entre dos altas con el mismo nombre: el slug se calculó antes
    // de la transacción y la base rechazó el segundo.
    return err('Ese nombre ya está en uso. Probá de nuevo.', ERROR_CODES.DUPLICADO)
  }

  if (campos.includes('userId')) {
    return err('Ya tenés un perfil profesional.', ERROR_CODES.DUPLICADO)
  }

  return null
}

/**
 * Completa el perfil profesional de una cuenta creada con Google.
 *
 * La cuenta ya existe como CLIENT desde el callback de Auth.js. Acá se valida
 * el perfil con las mismas reglas que el alta normal, se crea el `Profile` y
 * se cambia el rol a PROFESSIONAL en la misma transacción. El email ya está
 * verificado por Google, así que no se manda mail de confirmación.
 */
export async function registrarProfesionalConGoogle(
  data: RegistroProfesionalGoogleBorrador,
): Promise<Resultado<{ role: 'PROFESSIONAL' }>> {
  const sesion = await getServerSession(authOptions)
  if (!sesion?.user?.id) {
    return err('Iniciá sesión con Google para completar tu perfil.', ERROR_CODES.NO_AUTENTICADO)
  }

  const usuario = await prisma.user.findUnique({
    where: { id: sesion.user.id },
    select: {
      id: true,
      email: true,
      role: true,
      emailVerified: true,
      profile: { select: { id: true } },
    },
  })

  if (!usuario || !usuario.emailVerified) {
    return err(
      'Tu cuenta no tiene el email verificado. Probá de nuevo con Google.',
      ERROR_CODES.NO_AUTENTICADO,
    )
  }

  if (usuario.profile) {
    return err('Ya tenés un perfil profesional.', ERROR_CODES.ESTADO_INVALIDO)
  }

  if (usuario.role !== 'CLIENT') {
    return err('Esta cuenta no se puede convertir en perfil profesional.', ERROR_CODES.SIN_PERMISOS)
  }

  const parseado = registroProfesionalGoogleSchema.safeParse(data)
  if (!parseado.success) {
    const primero = parseado.error.issues[0]
    return err(primero?.message ?? 'Revisá los datos del formulario.', ERROR_CODES.VALIDACION)
  }

  const { whatsapp, aceptaTerminos, ...perfil } = parseado.data
  const { name } = perfil

  if (!aceptaTerminos) {
    return err('Para crear la cuenta tenés que aceptar los términos.', ERROR_CODES.VALIDACION)
  }

  const ip = await ipDelRequest()

  const validacion = await validarAltaProfesional(perfil, usuario.email, whatsapp)
  if (!validacion.ok) return err(validacion.error, validacion.code)

  const slug = await generarSlugPerfilUnico(name)

  try {
    await prisma.$transaction(async (tx) => {
      await tx.user.update({
        where: { id: usuario.id },
        data: { role: 'PROFESSIONAL' },
      })

      const profile = await tx.profile.create({
        data: {
          userId: usuario.id,
          name,
          slug,
          whatsappE164: encryptField(whatsapp),
          whatsappHash: hashValor(whatsapp),
          type: perfil.type,
          moderationStatus: 'APPROVED',
        },
      })

      const resultadoPerfil = await guardarPerfilEnTx(tx, profile.id, perfil)
      if (!resultadoPerfil.ok) {
        throw new ErrorValidacionPerfil(resultadoPerfil.error)
      }
    }, { timeout: 15000, maxWait: 5000 })
  } catch (error: unknown) {
    if (error instanceof ErrorValidacionPerfil) {
      return err(error.message, ERROR_CODES.VALIDACION)
    }

    const duplicado = errorDuplicado(error)
    if (duplicado) return duplicado

    logger.error('registrarProfesionalConGoogle: error inesperado', {
      error,
      codigo: (error as { code?: string }).code,
      email: usuario.email,
    })
    return err('No pudimos crear tu perfil. Probá de nuevo en un rato.', ERROR_CODES.DESCONOCIDO)
  }

  await registrarRiesgoDelAlta(usuario.email, ip).catch(() => {})

  return ok({ role: 'PROFESSIONAL' })
}

/**
 * IP del cliente.
 *
 * Solo para hashear y contar altas. No es confiable al 100% —delante de Vercel
 * hay proxies— pero sirve para detectar veinte cuentas desde la misma conexión,
 * que es el patrón que se busca.
 */
async function ipDelRequest(): Promise<string | undefined> {
  const headersList = await headers()

  return (
    headersList.get('x-forwarded-for')?.split(',')[0]?.trim() ??
    headersList.get('x-real-ip') ??
    undefined
  )
}

/**
 * Señales de riesgo de un alta.
 *
 * Ninguna bloquea el registro: son contexto para que alguien mire. Un email
 * desechable no es prueba de nada —muchos profesionales legítimos se registran
 * con uno sin pensar— y bloquear por eso deja fuera a gente que iba a trabajar.
 */
async function registrarRiesgoDelAlta(email: string, ip?: string): Promise<void> {
  const perfil = await prisma.profile.findFirst({
    where: { user: { email } },
    select: { id: true },
  })

  if (!perfil) return

  if (esEmailDesechable(email)) {
    const dominio = email.slice(email.lastIndexOf('@') + 1).toLowerCase()

    await registrarRiesgo(perfil.id, 'EMAIL_DESECHABLE', { dominio })
  }

  await registrarAltaDesdeIp(ip ? hashValor(ip) : null, perfil.id)
}
