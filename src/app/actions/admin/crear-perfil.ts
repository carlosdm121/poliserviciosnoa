'use server'

import { z } from 'zod'

import { exigirSuperAdmin } from '@/lib/admin-auth'
import { generarSlugPerfil } from '@/lib/constantes'
import { encryptField } from '@/lib/db/encrypt'
import { hashValor } from '@/lib/hash'
import { logger } from '@/lib/logger'
import { hashearPassword } from '@/lib/password'
import { prisma } from '@/lib/prisma'
import { emailSchema, nombreSchema, passwordSchema, whatsappSchema } from '@/schemas/contacto'
import { err, ERROR_CODES, ok, type Resultado } from '@/types/resultado'

/** Datos que el admin necesita para crear un espacio (perfil) para un profesional. */
export type DatosCrearEspacio = {
  nombre: string
  email: string
  /** WhatsApp en cualquier formato: se normaliza a E.164. */
  whatsapp: string
  /** Contraseña elegida por el admin, para pasarle al profesional. */
  password: string
  tipo: 'PERSON' | 'COMPANY'
  ciudadId: string
  rubroPrincipalId: string
  rubroSecundarioId?: string
}

export type EspacioCreado = {
  profileId: string
  slug: string
  email: string
  whatsapp: string
  /** Clave en claro: se muestra una sola vez al admin. */
  password: string
}

/** Estado que consume el formulario del panel. */
export type EstadoCreacionEspacio =
  | ({ ok: true; nombre: string } & EspacioCreado)
  | { ok: false; error: string }

const datosSchema = z.object({
  nombre: nombreSchema,
  email: emailSchema,
  whatsapp: whatsappSchema,
  password: passwordSchema,
  tipo: z.enum(['PERSON', 'COMPANY']),
  ciudadId: z.string().trim().min(1, 'Elegí la ciudad.'),
  rubroPrincipalId: z.string().trim().min(1, 'Elegí el rubro principal.'),
  rubroSecundarioId: z.string().trim().min(1).optional(),
})

/**
 * Crea un espacio (perfil) para un profesional desde el panel de administración.
 *
 * El admin carga los datos y la contraseña que le va a pasar a la persona. La
 * cuenta nace con email y WhatsApp verificados: el admin ya confirmó el
 * contacto, así que no se manda ningún enlace de verificación.
 *
 * Publicar es gratis: no se crea ninguna suscripción.
 */
export async function adminCrearEspacio(
  datos: DatosCrearEspacio,
): Promise<Resultado<EspacioCreado>> {
  const admin = await exigirSuperAdmin()
  if (!admin.ok) return admin

  const parseado = datosSchema.safeParse(datos)

  if (!parseado.success) {
    return err(
      parseado.error.issues[0]?.message ?? 'Revisá los datos del formulario.',
      ERROR_CODES.VALIDACION,
    )
  }

  const { nombre, email, whatsapp, password, tipo, ciudadId, rubroPrincipalId, rubroSecundarioId } =
    parseado.data

  const slug = generarSlugPerfil(nombre)
  // Se hashea antes de abrir la transacción: bcrypt tarda ~250 ms y no hay
  // razón para mantener una conexión de base tomada mientras calcula.
  const passwordHash = await hashearPassword(password)
  const whatsappHash = hashValor(whatsapp)

  try {
    const profileId = await prisma.$transaction(async (tx) => {
      const existente = await tx.user.findUnique({ where: { email }, select: { id: true } })
      if (existente) throw new Error('ESE_EMAIL_YA_EXISTE')

      const whatsappExistente = await tx.profile.findUnique({
        where: { whatsappHash },
        select: { id: true },
      })
      if (whatsappExistente) throw new Error('ESE_WHATSAPP_YA_EXISTE')

      const slugExistente = await tx.profile.findUnique({
        where: { slug },
        select: { id: true },
      })
      if (slugExistente) throw new Error('ESE_SLUG_YA_EXISTE')

      const usuario = await tx.user.create({
        data: {
          email,
          name: nombre,
          role: 'PROFESSIONAL',
          emailVerified: new Date(),
          passwordHash,
        },
        select: { id: true },
      })

      const perfil = await tx.profile.create({
        data: {
          userId: usuario.id,
          type: tipo,
          name: nombre,
          slug,
          baseCityId: ciudadId,
          description: '',
          whatsappE164: encryptField(whatsapp),
          whatsappHash,
          whatsappVerifiedAt: new Date(),
          whatsappVerifiedBy: admin.data.email,
          moderationStatus: 'APPROVED',
          moderationReviewedAt: new Date(),
          moderationReviewedBy: admin.data.email,
        },
        select: { id: true },
      })

      await tx.profileCategory.create({
        data: {
          profileId: perfil.id,
          categoryId: rubroPrincipalId,
          isPrimary: true,
        },
      })

      if (rubroSecundarioId) {
        await tx.profileCategory.create({
          data: {
            profileId: perfil.id,
            categoryId: rubroSecundarioId,
            isPrimary: false,
          },
        })
      }

      return perfil.id
    })

    logger.info('admin: espacio creado', {
      admin: admin.data.email,
      profileId,
      slug,
      email,
    })

    return ok({ profileId, slug, email, whatsapp, password })
  } catch (error: unknown) {
    if (error instanceof Error && error.message === 'ESE_EMAIL_YA_EXISTE') {
      return err('Ese email ya está registrado en otro espacio.', ERROR_CODES.DUPLICADO)
    }
    if (error instanceof Error && error.message === 'ESE_WHATSAPP_YA_EXISTE') {
      return err('Ese WhatsApp ya está registrado en otro espacio.', ERROR_CODES.DUPLICADO)
    }
    if (error instanceof Error && error.message === 'ESE_SLUG_YA_EXISTE') {
      return err('Ya existe un espacio con ese nombre. Probá de nuevo.', ERROR_CODES.DUPLICADO)
    }

    logger.error('admin: error al crear espacio', { nombre, email, error })
    return err('No pudimos crear el espacio. Probá de nuevo.', ERROR_CODES.DESCONOCIDO)
  }
}

/**
 * Versión de formulario (FormData) que usa el panel.
 *
 * Devuelve el estado en vez de redirigir para poder mostrar una sola vez la
 * clave elegida; ponerla en la URL la dejaría en el historial y en los logs.
 */
export async function adminCrearEspacioAction(
  datosForm: FormData,
): Promise<EstadoCreacionEspacio> {
  const resultado = await adminCrearEspacio({
    nombre: String(datosForm.get('nombre') ?? ''),
    email: String(datosForm.get('email') ?? ''),
    whatsapp: String(datosForm.get('whatsapp') ?? ''),
    password: String(datosForm.get('password') ?? ''),
    tipo: datosForm.get('tipo') === 'COMPANY' ? 'COMPANY' : 'PERSON',
    ciudadId: String(datosForm.get('ciudadId') ?? ''),
    rubroPrincipalId: String(datosForm.get('rubroPrincipalId') ?? ''),
    rubroSecundarioId: String(datosForm.get('rubroSecundarioId') ?? '') || undefined,
  })

  if (!resultado.ok) {
    return { ok: false, error: resultado.error }
  }

  return {
    ok: true,
    nombre: String(datosForm.get('nombre') ?? '').trim(),
    ...resultado.data,
  }
}
