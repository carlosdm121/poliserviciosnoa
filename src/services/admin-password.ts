import { decryptField } from '@/lib/db/encrypt'
import { generarPasswordTemporal, hashearPassword } from '@/lib/password'
import { prisma } from '@/lib/prisma'
import { emailSchema } from '@/schemas/contacto'
import { registrarAuditoria, type ActorAuditoria } from '@/services/auditoria'
import { err, ERROR_CODES, ok, type Resultado } from '@/types/resultado'

/**
 * Reset de contraseña desde el panel.
 *
 * El flujo es manual a propósito: la persona escribe por WhatsApp, el
 * administrador genera una clave temporal acá y se la pasa. La clave se
 * devuelve una sola vez, se guarda hasheada y se invalidan las sesiones
 * abiertas incrementando `sessionVersion`.
 */

export type PasswordRestablecida = {
  password: string
  email: string
  name: string | null
  whatsapp: string | null
}

export async function restablecerPasswordUsuario(params: {
  email: string
  actor: ActorAuditoria
}): Promise<Resultado<PasswordRestablecida>> {
  const email = emailSchema.safeParse(params.email)

  if (!email.success) {
    return err('Escribí un email válido.', ERROR_CODES.VALIDACION)
  }

  const usuario = await prisma.user.findUnique({
    where: { email: email.data },
    select: { id: true, email: true, name: true },
  })

  if (!usuario) {
    return err('No encontramos una cuenta con ese email.', ERROR_CODES.NO_ENCONTRADO)
  }

  const password = generarPasswordTemporal(14)
  const passwordHash = await hashearPassword(password)

  await prisma.$transaction(async (tx) => {
    await tx.user.update({
      where: { id: usuario.id },
      data: { passwordHash, sessionVersion: { increment: 1 } },
    })

    await registrarAuditoria(
      {
        actor: params.actor,
        accion: 'usuario.password_restablecida',
        entidad: 'User',
        entidadId: usuario.id,
        despues: { passwordRestablecida: true },
      },
      tx,
    )
  })

  // El WhatsApp está en el perfil, no en User. Puede no existir: los clientes
  // que entran con Google no tienen perfil.
  const perfil = await prisma.profile.findUnique({
    where: { userId: usuario.id },
    select: { whatsappE164: true },
  })

  return ok({
    password,
    email: usuario.email,
    name: usuario.name,
    whatsapp: decryptField(perfil?.whatsappE164),
  })
}
