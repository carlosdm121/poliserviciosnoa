'use server'

import { exigirAdmin } from '@/lib/admin-auth'
import { logger } from '@/lib/logger'
import { prisma } from '@/lib/prisma'
import { guardarPerfil } from '@/services/perfil'
import { err, ERROR_CODES, type Resultado } from '@/types/resultado'
import type { PerfilInput } from '@/schemas/perfil'

/**
 * Guarda los cambios de un perfil desde el panel de administración.
 *
 * El admin pasa el actor a `guardarPerfil` para que la edición quede
 * auditada dentro de la transacción y sin señal de riesgo.
 */
export async function adminGuardarPerfil(
  profileId: string,
  datos: PerfilInput,
): Promise<Resultado<null>> {
  const admin = await exigirAdmin()
  if (!admin.ok) return admin

  const existente = await prisma.profile.findUnique({
    where: { id: profileId },
    select: { id: true },
  })
  if (!existente) {
    return err('No encontramos ese perfil.', ERROR_CODES.NO_ENCONTRADO)
  }

  const resultado = await guardarPerfil(profileId, datos, { admin: admin.data })

  if (!resultado.ok) {
    if (resultado.code === ERROR_CODES.DESCONOCIDO) {
      return err('No pudimos guardar el perfil. Probá de nuevo.', ERROR_CODES.DESCONOCIDO)
    }
    return resultado
  }

  logger.info('admin: perfil editado', { admin: admin.data.email, profileId })
  return resultado
}
