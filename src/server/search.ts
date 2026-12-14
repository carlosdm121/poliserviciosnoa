import { Prisma, Province, ProfileType, TeamSize } from '@prisma/client'

import { CONDICION_PERFIL_PUBLICO } from '@/services/publicacion'
import { inferirRubroDesdeTexto, palabrasClave } from '@/lib/catalogo'
import { prisma } from '@/lib/prisma'

export const RESULTADOS_POR_PAGINA = 12

export interface FiltrosBusqueda {
  rubro?: string
  subcategoria?: string
  provincia?: Province
  ciudad?: string
  tipo?: ProfileType
  q?: string
  pagina?: number
}

export type PerfilResultadoBusqueda = {
  id: string
  slug: string
  type: ProfileType
  name: string
  tradeName: string | null
  logoUrl: string | null
  avatarUrl: string | null
  teamSize: TeamSize | null
  shortBio: string | null
  licenseNumber: string | null
  companyVerified: boolean
  whatsappVerified: boolean
  heartsCount: number
  image: { url: string; width: number; height: number } | null
  primaryCategory: string
  secondaryCategory: string | null
  baseCity: string | null
  province: Province | null
  coverage: string[]
  coversWholeProvince: boolean
  // Nuevos campos para ranking bayesiano
  puntajeBayesiano: number
  cantidadResenas: number
  promedioResenas: number
}

/**
 * Traduce el texto libre de `q` a filtros reales.
 *
 * Si la frase nombra un rubro ("Necesito una masajista") se filtra por ese
 * rubro y el texto se descarta; si no, quedan las palabras útiles para buscar
 * en el nombre y la descripción del perfil. Sin esto, cualquier frase devuelve
 * todos los perfiles publicados.
 */
function resolverTextoLibre(filtros: FiltrosBusqueda): {
  rubro: string | undefined
  palabras: string[]
} {
  const q = filtros.q?.trim()
  if (!q) return { rubro: filtros.rubro, palabras: [] }

  const rubroInferido = inferirRubroDesdeTexto(q)
  if (rubroInferido) {
    return { rubro: filtros.rubro ?? rubroInferido, palabras: [] }
  }
  return { rubro: filtros.rubro, palabras: palabrasClave(q) }
}

/**
 * Construye el `where` de Prisma para la búsqueda de perfiles públicos.
 *
 * Vive acá y lo usan tanto `searchProfiles` como `contarPerfilesPublicos` para
 * que el conteo de "no hay resultados" use exactamente el mismo filtro que la
 * lista. Dos filtros distintos generan páginas vacías indexadas o resultados
 * que no coinciden con el conteo.
 */
export function construirDonde(filtros: FiltrosBusqueda): Prisma.ProfileWhereInput {
  const donde: Prisma.ProfileWhereInput = { ...CONDICION_PERFIL_PUBLICO }
  const { rubro, palabras } = resolverTextoLibre(filtros)

  if (filtros.tipo) donde.type = filtros.tipo
  if (filtros.provincia) {
    donde.baseCity = { province: { equals: filtros.provincia } }
  }

  if (rubro || filtros.subcategoria) {
    const filters: Prisma.ProfileWhereInput = {}
    if (rubro) {
      filters.categories = {
        some: { category: { slug: { equals: rubro }, isActive: true } },
      }
    }
    if (filtros.subcategoria) {
      filters.subcategories = {
        some: { subcategory: { slug: { equals: filtros.subcategoria }, isActive: true } },
      }
    }
    const andArr = (donde.AND as Prisma.ProfileWhereInput[] | undefined) ?? []
    donde.AND = [...andArr, filters]
  }

  if (palabras.length > 0) {
    const filtroTexto: Prisma.ProfileWhereInput = {
      AND: palabras.map((palabra) => ({
        OR: [
          { name: { contains: palabra, mode: 'insensitive' } },
          { tradeName: { contains: palabra, mode: 'insensitive' } },
          { shortBio: { contains: palabra, mode: 'insensitive' } },
          { description: { contains: palabra, mode: 'insensitive' } },
        ],
      })),
    }
    const andArr = (donde.AND as Prisma.ProfileWhereInput[] | undefined) ?? []
    donde.AND = [...andArr, filtroTexto]
  }

  // El slug de ciudad solo es único dentro de una provincia. Sin provincia el
  // filtro traería homónimas de otras jurisdicciones (Santa Rosa, por ejemplo,
  // está en Corrientes y en La Pampa), así que se ignora.
  if (filtros.ciudad && filtros.provincia) {
    const ciudadWhere: Prisma.ProfileWhereInput = {
      OR: [
        { baseCity: { slug: { equals: filtros.ciudad } } },
        {
          coverage: {
            some: {
              city: {
                slug: { equals: filtros.ciudad },
                province: { equals: filtros.provincia },
              },
            },
          },
        },
        { coversWholeProvince: true },
      ],
    }
    const base = donde.AND as Prisma.ProfileWhereInput[] | undefined
    donde.AND = [...(base ?? []), ciudadWhere]
  }

  return donde
}

export async function searchProfiles(
  filtros: FiltrosBusqueda,
): Promise<{ perfiles: PerfilResultadoBusqueda[]; total: number }> {
  const {
    subcategoria,
    provincia,
    ciudad,
    tipo,
    pagina = 1,
  } = filtros
  const { rubro, palabras } = resolverTextoLibre(filtros)

  const paginaNum = Math.max(1, pagina)
  const skip = (paginaNum - 1) * RESULTADOS_POR_PAGINA
  const esPrimeraPagina = paginaNum === 1
  const MAX_DESTACADOS_POR_PAGINA = 3

  const donde = construirDonde(filtros)

  // Para el total, usamos el count tradicional (más rápido)
  const total = await prisma.profile.count({ where: donde })

  if (total === 0) {
    return { perfiles: [], total: 0 }
  }

  const ahora = new Date()

  // La vista ProfileConPuntaje no está en el schema Prisma, así que el ranking
  // (y los filtros que dependen de relaciones) se resuelve en SQL crudo.
  // Solo devuelve IDs + puntajes; el resto se hidrata con Prisma para no
  // reimplementar joins y agregados a mano.
  const filtrosSql: Prisma.Sql[] = []
  if (rubro) {
    filtrosSql.push(Prisma.sql`AND EXISTS (
      SELECT 1 FROM "ProfileCategory" pc2
      JOIN "Category" c ON pc2."categoryId" = c.id
      WHERE pc2."profileId" = p.id
        AND pc2."isPrimary" = true
        AND c.slug = ${rubro}
        AND c."isActive" = true
    )`)
  }
  if (subcategoria) {
    filtrosSql.push(Prisma.sql`AND EXISTS (
      SELECT 1 FROM "ProfileSubcategory" ps
      JOIN "Subcategory" s ON ps."subcategoryId" = s.id
      WHERE ps."profileId" = p.id
        AND s.slug = ${subcategoria}
        AND s."isActive" = true
    )`)
  }
  if (provincia) {
    filtrosSql.push(Prisma.sql`AND base.province::text = ${provincia}`)
  }
  if (ciudad && provincia) {
    filtrosSql.push(Prisma.sql`AND (
      base.slug = ${ciudad}
      OR EXISTS (
        SELECT 1 FROM "ProfileCoverage" pcov
        JOIN "City" c ON pcov."cityId" = c.id
        WHERE pcov."profileId" = p.id
          AND c.slug = ${ciudad}
          AND c.province::text = ${provincia}
      )
      OR p."coversWholeProvince" = true
    )`)
  }
  if (tipo) {
    filtrosSql.push(Prisma.sql`AND p.type::text = ${tipo}`)
  }
  if (palabras.length > 0) {
    const porPalabra = palabras.map((palabra) => {
      const patron = `%${palabra}%`
      return Prisma.sql`(p.name ILIKE ${patron}
        OR p."tradeName" ILIKE ${patron}
        OR p."shortBio" ILIKE ${patron}
        OR p.description ILIKE ${patron})`
    })
    filtrosSql.push(Prisma.sql`AND (${Prisma.join(porPalabra, ' AND ')})`)
  }
  const whereSql =
    filtrosSql.length > 0 ? Prisma.join(filtrosSql, ' ') : Prisma.empty

  // Debe coincidir con CONDICION_PERFIL_PUBLICO: el total sale de Prisma y si
  // acá se filtra distinto, el listado y el conteo discrepan.
  const condicionPublico = Prisma.sql`
    p."isPublished" = true
    AND p."moderationStatus" NOT IN ('SUSPENDED', 'REJECTED')
  `

  type FilaRanking = {
    id: string
    puntaje_bayesiano: number | string | null
    cantidad_resenas: number | string | null
    promedio_resenas: number | string | null
  }

  // Destacados vigentes: solo primera página, máx 3, en orden aleatorio.
  const idsDestacados = esPrimeraPagina
    ? await prisma.$queryRaw<FilaRanking[]>(Prisma.sql`
        SELECT p.id, pc.puntaje_bayesiano, pc.cantidad_resenas, pc.promedio_resenas
        FROM "Profile" p
        JOIN "ProfileConPuntaje" pc ON pc.id = p.id
        LEFT JOIN "City" base ON base.id = p."baseCityId"
        WHERE ${condicionPublico}
          AND p."destacadoHasta" > ${ahora}
          ${whereSql}
        ORDER BY RANDOM()
        LIMIT ${MAX_DESTACADOS_POR_PAGINA}
      `)
    : []

  // Regulares: destacados vencidos o sin destacar, por ranking bayesiano.
  const regularesNecesarios = esPrimeraPagina
    ? RESULTADOS_POR_PAGINA - idsDestacados.length
    : RESULTADOS_POR_PAGINA

  // Los destacados de la página 1 no están en esta lista: el offset se corre
  // para no saltear regulares que nunca se mostraron.
  const offsetRegulares = esPrimeraPagina
    ? 0
    : Math.max(0, skip - MAX_DESTACADOS_POR_PAGINA)

  const idsRegulares = await prisma.$queryRaw<FilaRanking[]>(Prisma.sql`
    SELECT p.id, pc.puntaje_bayesiano, pc.cantidad_resenas, pc.promedio_resenas
    FROM "Profile" p
    JOIN "ProfileConPuntaje" pc ON pc.id = p.id
    LEFT JOIN "City" base ON base.id = p."baseCityId"
    WHERE ${condicionPublico}
      AND (p."destacadoHasta" IS NULL OR p."destacadoHasta" <= ${ahora})
      ${whereSql}
    ORDER BY
      CASE WHEN pc.cantidad_resenas > 0 THEN 0 ELSE 1 END,
      pc.puntaje_bayesiano DESC,
      pc.cantidad_resenas DESC,
      p."createdAt" DESC
    LIMIT ${regularesNecesarios} OFFSET ${offsetRegulares}
  `)

  const rankingPorId = new Map(
    [...idsDestacados, ...idsRegulares].map((r) => [r.id, r]),
  )
  const ids = [...rankingPorId.keys()]
  if (ids.length === 0) {
    return { perfiles: [], total }
  }

  // Hidratación con Prisma, conservando el orden de los IDs.
  const filas = await prisma.profile.findMany({
    where: { id: { in: ids } },
    include: {
      images: true,
      cardImage: true,
      categories: { include: { category: true } },
      baseCity: true,
      coverage: { include: { city: true } },
    },
  })
  const porId = new Map(filas.map((f) => [f.id, f]))

  const perfiles: PerfilResultadoBusqueda[] = ids.flatMap((id) => {
    const p = porId.get(id)
    if (!p) return []

    const ranking = rankingPorId.get(id)
    const imagenes = [...p.images].sort((a, b) => a.sortOrder - b.sortOrder)
    // La foto elegida manda; si la ocultó moderación, vuelve la primera.
    const fotoTarjeta =
      p.cardImage && !p.cardImage.isHidden ? p.cardImage : imagenes[0] ?? null
    const categorias = [...p.categories].sort(
      (a, b) => Number(b.isPrimary) - Number(a.isPrimary),
    )

    return [
      {
        id: p.id,
        slug: p.slug,
        type: p.type,
        name: p.name,
        tradeName: p.tradeName,
        logoUrl: p.logoUrl,
        avatarUrl: p.avatarUrl,
        teamSize: p.teamSize,
        shortBio: p.shortBio,
        licenseNumber: p.licenseNumber,
        companyVerified: p.companyVerifiedAt !== null,
        whatsappVerified: p.whatsappVerifiedAt !== null,
        heartsCount: p.heartsCount,
        image: fotoTarjeta
          ? { url: fotoTarjeta.url, width: fotoTarjeta.width, height: fotoTarjeta.height }
          : null,
        primaryCategory: categorias[0]?.category.name ?? '',
        secondaryCategory: categorias[1]?.category.name ?? null,
        baseCity: p.baseCity?.name ?? null,
        province: p.baseCity?.province ?? null,
        coverage: p.coverage.map((c) => c.city.name),
        coversWholeProvince: p.coversWholeProvince,
        puntajeBayesiano: Number(ranking?.puntaje_bayesiano ?? 0),
        cantidadResenas: Number(ranking?.cantidad_resenas ?? 0),
        promedioResenas: Number(ranking?.promedio_resenas ?? 0),
      },
    ]
  })

  return { perfiles, total }
}

export async function rubrosConPerfilesSuficientes(
  provincia: Province,
  minimo: number,
): Promise<string[]> {
  const conteo = await prisma.profileCategory.groupBy({
    by: ['categoryId'],
    where: {
      category: { isActive: true },
      profile: {
        ...CONDICION_PERFIL_PUBLICO,
        baseCity: { province: { equals: provincia } },
      },
    },
    _count: { _all: true },
  })

  const categoriasConPerfiles = await prisma.category.findMany({
    where: { id: { in: conteo.filter((c) => c._count._all >= minimo).map((c) => c.categoryId) } },
    select: { slug: true },
  })

  return categoriasConPerfiles.map((c) => c.slug)
}

/**
 * Cuenta perfiles públicos con los mismos filtros de `searchProfiles`.
 *
 * Se usa para decidir `noindex` en páginas de resultados sin perfiles: el
 * conteo y la lista comparten `construirDonde`, así no pueden discrepar.
 */
export async function contarPerfilesPublicos(
  filtros: FiltrosBusqueda,
): Promise<number> {
  return prisma.profile.count({ where: construirDonde(filtros) })
}