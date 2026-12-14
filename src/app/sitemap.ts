import { MetadataRoute } from 'next'

import { prisma } from '@/lib/prisma'

// Force dynamic rendering because the database is not available at build time.
export const dynamic = 'force-dynamic'
import { PROVINCIAS, PROVINCIAS_LISTA } from '@/lib/constantes'
import { contarPerfilesPublicos } from '@/server/search'

const BASE_URL = 'https://poliserviciosnoa.vercel.app'

/**
 * Genera el sitemap.xml dinámico.
 *
 * Incluye:
 * - Home
 * - Páginas legales y públicas principales
 * - Landing de las 24 jurisdicciones
 * - **Combinaciones provincia + rubro con al menos 1 perfil publicado**
 * - **Todos los perfiles publicados** leídos de la base con `lastModified`
 *
 * Se regenera en cada request (no estático) para reflejar perfiles nuevos/actualizados.
 */
export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const ahora = new Date()

  // 1. Páginas estáticas principales
  const estaticas: MetadataRoute.Sitemap = [
    {
      url: BASE_URL,
      lastModified: ahora,
      changeFrequency: 'daily',
      priority: 1.0,
    },
    {
      url: `${BASE_URL}/buscar`,
      lastModified: ahora,
      changeFrequency: 'daily',
      priority: 0.9,
    },
    {
      url: `${BASE_URL}/publica-tu-servicio`,
      lastModified: ahora,
      changeFrequency: 'weekly',
      priority: 0.8,
    },
    {
      url: `${BASE_URL}/ayuda`,
      lastModified: ahora,
      changeFrequency: 'monthly',
      priority: 0.6,
    },
    {
      url: `${BASE_URL}/terminos`,
      lastModified: ahora,
      changeFrequency: 'yearly',
      priority: 0.3,
    },
    {
      url: `${BASE_URL}/privacidad`,
      lastModified: ahora,
      changeFrequency: 'yearly',
      priority: 0.3,
    },
    {
      url: `${BASE_URL}/politica-de-pagos`,
      lastModified: ahora,
      changeFrequency: 'yearly',
      priority: 0.3,
    },
  ]

  // 2. Provincias (landing /tucuman, /salta, etc.)
  const provincias: MetadataRoute.Sitemap = PROVINCIAS_LISTA.map((prov) => ({
    url: `${BASE_URL}/${PROVINCIAS[prov].slug}`,
    lastModified: ahora,
    changeFrequency: 'daily',
    priority: 0.7,
  }))

  // 3. Combinaciones provincia + rubro con perfiles
  const rubrosConPerfiles: MetadataRoute.Sitemap = []
  for (const prov of PROVINCIAS_LISTA) {
    const provSlug = PROVINCIAS[prov].slug
    const provEnum = prov

    // Obtener rubros únicos de perfiles publicados en esta provincia
    const perfilesConRubro = await prisma.profile.findMany({
      where: {
        isPublished: true,
        moderationStatus: 'APPROVED',
        baseCity: { province: provEnum },
      },
      select: {
        categories: {
          where: { isPrimary: true },
          select: { category: { select: { slug: true } } },
        },
      },
      distinct: ['id'],
    })

    const rubroSlugs = new Set<string>()
    for (const perfil of perfilesConRubro) {
      const catSlug = perfil.categories[0]?.category.slug
      if (catSlug) rubroSlugs.add(catSlug)
    }

    for (const rubroSlug of rubroSlugs) {
      // Verificar que realmente hay perfiles (double-check)
      const count = await contarPerfilesPublicos({
        rubro: rubroSlug,
        provincia: provEnum,
      })
      if (count > 0) {
        rubrosConPerfiles.push({
          url: `${BASE_URL}/${provSlug}/${rubroSlug}`,
          lastModified: ahora,
          changeFrequency: 'daily',
          priority: 0.8,
        })
      }
    }
  }

  // 4. Perfiles publicados
  const perfiles = await prisma.profile.findMany({
    where: {
      isPublished: true,
      moderationStatus: 'APPROVED',
    },
    select: {
      slug: true,
      updatedAt: true,
    },
  })

  const perfilesUrls: MetadataRoute.Sitemap = perfiles.map((p) => ({
    url: `${BASE_URL}/${p.slug}`,
    lastModified: p.updatedAt,
    changeFrequency: 'weekly',
    priority: 0.8,
  }))

  return [...estaticas, ...provincias, ...rubrosConPerfiles, ...perfilesUrls]
}