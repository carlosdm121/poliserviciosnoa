import type { Prisma } from '@prisma/client'

import { generarSlugPerfil } from '@/lib/constantes'
import { prisma } from '@/lib/prisma'
import { slugDisponible } from '@/lib/slug-perfil'

type ClienteSlug = Prisma.TransactionClient | typeof prisma

/**
 * Genera un slug limpio y libre para un perfil nuevo.
 *
 * Consulta perfiles y alias para no pisar una URL existente. Si el nombre ya
 * está tomado, el siguiente queda `ana-perez-2`, `ana-perez-3`, etc.
 */
export async function generarSlugPerfilUnico(
  nombre: string,
  cliente: ClienteSlug = prisma,
): Promise<string> {
  const base = generarSlugPerfil(nombre)
  const prefijo = { where: { slug: { startsWith: base } }, select: { slug: true } }

  const [perfiles, alias] = await Promise.all([
    cliente.profile.findMany(prefijo),
    cliente.profileSlugAlias.findMany(prefijo),
  ])

  const tomados = new Set([
    ...perfiles.map((perfil) => perfil.slug),
    ...alias.map((alias) => alias.slug),
  ])

  return slugDisponible(base, tomados)
}
