'use server'

import { Prisma } from '@prisma/client'

import { enviarEmailBienvenida } from '@/lib/email'
import { exigirSuperAdmin } from '@/lib/admin-auth'
import { generarSlugPerfilUnico } from '@/services/slug-perfil'
import { encryptField } from '@/lib/db/encrypt'
import { hashValor } from '@/lib/hash'
import { logger } from '@/lib/logger'
import { hashearPassword } from '@/lib/password'
import { prisma } from '@/lib/prisma'
import { registroProfesionalAdminSchema, type RegistroProfesionalAdminBorrador } from '@/schemas'
import { estaBloqueado } from '@/services/bloqueo'
import { ErrorValidacionPerfil, guardarPerfilEnTx } from '@/services/perfil'
import { sincronizarPublicacion } from '@/services/publicacion'
import { err, ERROR_CODES, ok, type Resultado } from '@/types/resultado'

const DOMINIO_SIN_EMAIL = 'sin-email.poliserviciosnoa.invalid'

/**
 * Datos que el admin recibe al crear un espacio.
 *
 * La clave va en claro porque se muestra una sola vez para pasársela al
 * profesional. No se guarda en ningún lado: en la base queda el hash.
 * Sin email, `email` y `password` vienen en `null`: el perfil no tiene
 * acceso al panel.
 */
export type EspacioCreadoAdmin = {
  profileId: string
  slug: string
  email: string | null
  whatsapp: string
  password: string | null
  nombre: string
}

/** Email interno no entregable para perfiles sin acceso al panel. */
async function emailPlaceholderUnico(slug: string): Promise<string> {
  let candidato = `${slug}@${DOMINIO_SIN_EMAIL}`
  let sufijo = 2

  while (await prisma.user.findUnique({ where: { email: candidato }, select: { id: true } })) {
    candidato = `${slug}-${sufijo}@${DOMINIO_SIN_EMAIL}`
    sufijo += 1
  }

  return candidato
}

/**
 * Alta completa de un espacio desde el panel de administración.
 *
 * Usa las mismas reglas del registro público, pero el email es opcional.
 * Con email, la cuenta nace verificada, con contraseña, y recibe el mail de
 * bienvenida. Sin email, nace con un placeholder interno, sin contraseña y
 * sin acceso al panel. En ambos casos el WhatsApp queda verificado por el
 * admin y el perfil aprobado; las fotos se suben después con
 * `SubidorFotosAdmin`.
 */
export async function adminCrearEspacioCompleto(
  datos: RegistroProfesionalAdminBorrador,
): Promise<Resultado<EspacioCreadoAdmin>> {
  const admin = await exigirSuperAdmin()
  if (!admin.ok) return admin

  const parseado = registroProfesionalAdminSchema.safeParse(datos)

  if (!parseado.success) {
    return err(
      parseado.error.issues[0]?.message ?? 'Revisá los datos del formulario.',
      ERROR_CODES.VALIDACION,
    )
  }

  const { email, password, whatsapp, aceptaTerminos, ...perfil } = parseado.data
  const { name } = perfil

  if (!aceptaTerminos) {
    return err('Para crear la cuenta hay que aceptar los términos.', ERROR_CODES.VALIDACION)
  }

  const [emailBloqueado, whatsappBloqueado] = await Promise.all([
    email ? estaBloqueado('EMAIL', email) : Promise.resolve(false),
    estaBloqueado('WHATSAPP_HASH', whatsapp),
  ])

  if (emailBloqueado || whatsappBloqueado) {
    logger.warn('admin: alta con identificador bloqueado', { email: email ?? null, whatsapp })

    return err(
      'No pudimos crear el espacio con esos datos. Escribinos y lo revisamos.',
      ERROR_CODES.SIN_PERMISOS,
    )
  }

  const slug = await generarSlugPerfilUnico(name)
  const emailFinal = email ?? (await emailPlaceholderUnico(slug))
  // Fuera de la transacción: bcrypt tarda ~300 ms y no hay razón para tener
  // una conexión de base tomada mientras calcula.
  const passwordHash = password ? await hashearPassword(password) : null

  try {
    const profileId = await prisma.$transaction(
      async (tx) => {
        const usuario = await tx.user.create({
          data: {
            email: emailFinal,
            name,
            role: 'PROFESSIONAL',
            // Con email real, el admin ya confirmó el contacto. Sin email,
            // queda en null porque esa cuenta no existe para el profesional.
            emailVerified: email ? new Date() : null,
            passwordHash,
          },
          select: { id: true },
        })

        const creado = await tx.profile.create({
          data: {
            userId: usuario.id,
            type: perfil.type,
            name,
            slug,
            whatsappE164: encryptField(whatsapp),
            whatsappHash: hashValor(whatsapp),
            whatsappVerifiedAt: new Date(),
            whatsappVerifiedBy: admin.data.email,
            moderationStatus: 'APPROVED',
            moderationReviewedAt: new Date(),
            moderationReviewedBy: admin.data.email,
          },
          select: { id: true },
        })

        // Rubros, empresa, ubicación y matrícula con las validaciones de
        // relaciones existentes. Si falla, se revierte todo el alta.
        const resultadoPerfil = await guardarPerfilEnTx(tx, creado.id, perfil)

        if (!resultadoPerfil.ok) {
          throw new ErrorValidacionPerfil(resultadoPerfil.error)
        }

        return creado.id
      },
      { timeout: 15000, maxWait: 5000 },
    )

    // Con descripción y sin fotos queda oculto con motivo SIN_IMAGENES; cada
    // foto que suba el admin lo vuelve a sincronizar.
    await sincronizarPublicacion(profileId)

    logger.info('admin: espacio completo creado', {
      admin: admin.data.email,
      profileId,
      slug,
      email: emailFinal,
    })

    if (email) {
      const envio = await enviarEmailBienvenida({ email, nombre: name }).catch((error: unknown) => ({
        ok: false as const,
        error: error instanceof Error ? error.message : String(error),
      }))

      if (!envio.ok) {
        logger.error('admin: no se pudo enviar el mail de bienvenida', { error: envio.error, email })
      }
    }

    return ok({ profileId, slug, email: email ?? null, whatsapp, password: password ?? null, nombre: name })
  } catch (error: unknown) {
    if (error instanceof ErrorValidacionPerfil) {
      return err(error.message, ERROR_CODES.VALIDACION)
    }

    if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === 'P2002') {
      const objetivo = error.meta?.target
      const campos = Array.isArray(objetivo) ? objetivo.map(String) : []

      if (campos.includes('email')) {
        return err('Ese email ya está registrado en otro espacio.', ERROR_CODES.DUPLICADO)
      }

      if (campos.includes('whatsappE164') || campos.includes('whatsappHash')) {
        return err(
          'Ese WhatsApp ya está registrado en otro espacio. Cada número puede tener un solo perfil.',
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
        return err('Ese nombre ya está en uso. Probá de nuevo.', ERROR_CODES.DUPLICADO)
      }
    }

    logger.error('admin: error al crear espacio completo', {
      email: emailFinal,
      codigo: (error as { code?: string }).code,
      error,
    })
    return err('No pudimos crear el espacio. Probá de nuevo.', ERROR_CODES.DESCONOCIDO)
  }
}
