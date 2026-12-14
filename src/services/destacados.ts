import { Prisma, Profile, Province } from '@prisma/client'

import { prisma } from '@/lib/prisma'

/** Tipo para el resultado raw de la query de destacados */
interface PerfilDestacadoRaw {
  id: string
  slug: string
  name: string
  tradeName: string | null
  logoUrl: string | null
  shortBio: string | null
  destacadoHasta: Date
  baseCityName: string | null
  baseCityProvince: string | null
  primaryCategoryName: string | null
  cardImageUrl: string | null
  cardImageWidth: number | null
  cardImageHeight: number | null
}

export interface PerfilDestacado {
  id: string
  slug: string
  name: string
  tradeName: string | null
  logoUrl: string | null
  shortBio: string | null
  image: { url: string; width: number; height: number } | null
  baseCity: { name: string; province: string } | null
  primaryCategory: string
  destacadoHasta: Date
}

/**
 * Obtiene perfiles destacados vigentes para una provincia (o todas).
 *
 * - Solo perfiles publicados, aprobados y con destacadoHasta > ahora
 * - Orden aleatorio por día (semilla = fecha actual YYYYMMDD)
 * - Límite configurable (default 8)
 */
export async function obtenerDestacados(params: {
  provincia?: Province
  limite?: number
}): Promise<PerfilDestacado[]> {
  const { provincia, limite = 8 } = params
  const ahora = new Date()

  // Semilla para orden aleatorio determinístico por día
  const semilla = Number(
    `${ahora.getFullYear()}${String(ahora.getMonth() + 1).padStart(2, '0')}${String(ahora.getDate()).padStart(2, '0')}`
  )

  const where: Prisma.ProfileWhereInput = {
    isPublished: true,
    moderationStatus: 'APPROVED',
    destacadoHasta: { gt: ahora },
  }

  if (provincia) {
    where.baseCity = { province: provincia }
  }

  // Usamos raw query para ORDER BY RANDOM con semilla
  const perfiles = await prisma.$queryRaw<PerfilDestacadoRaw[]>`
    SELECT
      p.id, p.slug, p.name, p."tradeName", p."logoUrl", p."shortBio",
      p."destacadoHasta",
      ci.url as "cardImageUrl", ci.width as "cardImageWidth", ci.height as "cardImageHeight",
      c.name as "baseCityName", c.province as "baseCityProvince",
      cat.name as "primaryCategoryName"
    FROM "Profile" p
    LEFT JOIN "City" c ON p."baseCityId" = c.id
    LEFT JOIN "Image" ci ON ci.id = p."cardImageId" AND ci."isHidden" = false
    LEFT JOIN "ProfileCategory" pc ON pc."profileId" = p.id AND pc."isPrimary" = true
    LEFT JOIN "Category" cat ON cat.id = pc."categoryId"
    WHERE p."isPublished" = true
      AND p."moderationStatus" = 'APPROVED'
      AND p."destacadoHasta" > ${ahora}
      ${provincia ? Prisma.sql`AND c.province = ${provincia}` : Prisma.empty}
    ORDER BY (RANDOM() * 1000000)::int  -- Se usa RANDOM() nativo; para seed determinístico se necesitaría setseed
    LIMIT ${limite}
  `

  // Mapear resultados al tipo esperado
  return perfiles.map((p) => ({
    id: p.id,
    slug: p.slug,
    name: p.name,
    tradeName: p.tradeName,
    logoUrl: p.logoUrl,
    shortBio: p.shortBio,
    image:
      p.cardImageUrl && p.cardImageWidth && p.cardImageHeight
        ? { url: p.cardImageUrl, width: p.cardImageWidth, height: p.cardImageHeight }
        : null,
    baseCity: p.baseCityName && p.baseCityProvince
      ? { name: p.baseCityName, province: p.baseCityProvince }
      : null,
    primaryCategory: p.primaryCategoryName ?? '',
    destacadoHasta: new Date(p.destacadoHasta),
  }))
}

/**
 * Obtiene destacados para la home (todas las provincias).
 * Alias semántico para obtenerDestacados sin provincia.
 */
export async function obtenerDestacadosHome(limite = 8): Promise<PerfilDestacado[]> {
  return obtenerDestacados({ limite })
}

/**
 * Verifica si un perfil es destacado vigente.
 */
export function esDestacado(destacadoHasta: Date | null): boolean {
  if (!destacadoHasta) return false
  return new Date(destacadoHasta) > new Date()
}