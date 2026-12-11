import { GRUPOS } from '@/../prisma/data/categories'

/**
 * Devuelve el nombre legible del rubro dado su slug.
 * Ej.: 'electricidad' → 'Electricidad'
 */
export function obtenerNombreRubro(slug: string): string | undefined {
  for (const grupo of GRUPOS) {
    const cat = grupo.categories.find((c: { slug: string }) => c.slug === slug)
    if (cat) return cat.name
  }
  return undefined
}

/**
 * Devuelve todos los rubros con su nombre y slug.
 * Útil para generateStaticParams.
 */
export function obtenerRubrosConSlug(): { name: string; slug: string }[] {
  const rubros: { name: string; slug: string }[] = []
  for (const grupo of GRUPOS) {
    for (const cat of grupo.categories) {
      rubros.push({ name: cat.name, slug: cat.slug })
    }
  }
  return rubros
}

/**
 * Devuelve los rubros que tienen al menos un perfil publicado en una provincia.
 * Se usa en la página de provincia para enlazar solo rubros con oferta.
 */
export async function obtenerRubrosConPerfiles(
  provinciaSlug: string,
): Promise<{ name: string; slug: string; count: number }[]> {
  const { prisma } = await import('@/lib/prisma')
  const { PROVINCIAS, PROVINCIAS_LISTA } = await import('@/lib/constantes')
  const { contarPerfilesPublicos } = await import('@/server/search')

  const provEnum = PROVINCIAS_LISTA.find(
    (k) => PROVINCIAS[k].slug === provinciaSlug,
  )

  if (!provEnum) return []

  const todosRubros = obtenerRubrosConSlug()
  const conPerfiles: { name: string; slug: string; count: number }[] = []

  for (const rubro of todosRubros) {
    const count = await contarPerfilesPublicos({
      rubro: rubro.slug,
      provincia: provEnum,
    })
    if (count > 0) {
      conPerfiles.push({ ...rubro, count })
    }
  }

  return conPerfiles.sort((a, b) => b.count - a.count)
}