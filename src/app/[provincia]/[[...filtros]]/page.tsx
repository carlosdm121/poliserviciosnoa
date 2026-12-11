import type { Metadata } from 'next'
import { notFound } from 'next/navigation'
import Link from 'next/link'
import type { Province } from '@prisma/client'
import { MetadataRoute } from 'next'

import { ResultadosBusqueda } from '@/components/busqueda/ResultadosBusqueda'
import { AsistenteIA } from '@/components/busqueda/AsistenteIA'
import { textoIntroRubroProvincia, construirJsonLdBreadcrumbList } from '@/lib/perfil-publico'
import { PROVINCIAS, provinceDesdeSlug } from '@/lib/constantes'
import { contarPerfilesPublicos, searchProfiles } from '@/server/search'
import { obtenerNombreRubro, obtenerRubrosConSlug } from '@/lib/catalogo'
import { BackButton } from '@/components/ui/BackButton'

// Force dynamic rendering because the database view ProfileConPuntaje 
// is created by a migration that runs at deploy time, not build time.
export const dynamic = 'force-dynamic'

/**
 * Una sola ruta para los tres niveles de navegación:
 * 
 *   /tucuman                      → todo lo de la provincia
 *   /tucuman/plomeria             → el rubro en la provincia
 *   /tucuman/yerba-buena/plomeria → el rubro en la ciudad
 * 
 * Next no permite `[rubro]` y `[ciudad]` como segmentos hermanos, así que
 * el segundo y el tercer nivel viven en un catch-all. Los slugs de ciudad
 * son únicos dentro del país, por eso con dos segmentos el primero es la
 * ciudad y el segundo el rubro, igual que en la URL.
 */
interface PageProps {
  params: Promise<{ provincia: string; filtros?: string[] }>
}

interface Nav {
  provincia: Province
  provinciaSlug: string
  rubro?: string
  ciudad?: string
}

function interpretar(provincia: string, filtros: string[]): Nav | null {
  const provEnum = provinceDesdeSlug(provincia)
  
  if (!provEnum || filtros.length > 2) return null
  
  if (filtros.length === 0) {
    return { provincia: provEnum, provinciaSlug: provincia }
  }
  
  if (filtros.length === 1) {
    return { provincia: provEnum, provinciaSlug: provincia, rubro: filtros[0] }
  }
  
  return {
    provincia: provEnum,
    provinciaSlug: provincia,
    ciudad: filtros[0],
    rubro: filtros[1],
  }
}

function obtenerNombreRubroSeguro(slug: string): string {
  return obtenerNombreRubro(slug) ?? slug.charAt(0).toUpperCase() + slug.slice(1).replace(/-/g, ' ')
}

function tituloPagina(nav: Nav): string {
  const provinciaNombre = PROVINCIAS[nav.provincia].nombre
  const rubroNombre = nav.rubro ? obtenerNombreRubroSeguro(nav.rubro) : ''
  
  if (nav.rubro && nav.ciudad) {
    return `Profesionales de ${rubroNombre} en ${nav.ciudad}, ${provinciaNombre}`
  }
  
  if (nav.rubro) {
    return `Profesionales de ${rubroNombre} en ${provinciaNombre}`
  }
  
  return `Profesionales en ${provinciaNombre}`
}

function breadcrumbs(nav: Nav): { name: string; url: string }[] {
  const items = [
    { name: 'Inicio', url: '/' },
    { name: PROVINCIAS[nav.provincia].nombre, url: `/${nav.provinciaSlug}` },
  ]
  
  if (nav.rubro) {
    const rubroNombre = obtenerNombreRubroSeguro(nav.rubro)
    items.push({ name: rubroNombre, url: `/${nav.provinciaSlug}/${nav.rubro}` })
  }
  
  if (nav.ciudad) {
    items.push({ name: nav.ciudad, url: `/${nav.provinciaSlug}/${nav.ciudad}/${nav.rubro}` })
  }
  
  return items
}

/**
 * generateStaticParams para pre-renderizar combinaciones provincia + rubro.
 * Genera 5 provincias × 57 rubros = 285 páginas.
 * Las páginas de ciudad (+ rubro) quedan dinámicas (demasiadas combinaciones).
 */
export async function generateStaticParams(): Promise<{ provincia: string; filtros: string[] }[]> {
  const rubros = obtenerRubrosConSlug()
  const provincias = Object.values(PROVINCIAS).map((p) => p.slug)
  
  const params: { provincia: string; filtros: string[] }[] = []
  
  for (const provSlug of provincias) {
    for (const rubro of rubros) {
      params.push({ provincia: provSlug, filtros: [rubro.slug] })
    }
  }
  
  return params
}

export const revalidate = 3600

export async function generateMetadata({
  params,
}: PageProps): Promise<Metadata> {
  const { provincia, filtros = [] } = await params
  const nav = interpretar(provincia, filtros)
  
  if (!nav) {
    return { title: 'Página no encontrada', robots: { index: false } }
  }
  
  // Las páginas de resultados sin perfiles no se indexan: evitan contenido fino.
  let total: number | null = null
  if (nav.rubro || nav.ciudad) {
    total = await contarPerfilesPublicos({
      rubro: nav.rubro,
      provincia: nav.provincia,
      ciudad: nav.ciudad,
    })
  }
  
  const provinciaNombre = PROVINCIAS[nav.provincia].nombre
  const subtitulo = nav.ciudad
    ? `en ${nav.ciudad}, ${provinciaNombre}`
    : `en ${provinciaNombre}`
  
  const rubroNombre = nav.rubro ? obtenerNombreRubroSeguro(nav.rubro) : ''
  
  return {
    title: tituloPagina(nav),
    description: nav.rubro && nav.ciudad
      ? `Profesionales de ${rubroNombre} en ${nav.ciudad}, ${provinciaNombre}. Contacto directo por WhatsApp.`
      : nav.rubro
        ? `Profesionales de ${rubroNombre} en ${provinciaNombre}. Contacto directo por WhatsApp.`
        : `Profesionales y oficios de ${provinciaNombre}. Contacto directo por WhatsApp.`,
    ...(total === 0 ? { robots: { index: false, follow: false } } : {}),
    alternates: {
      canonical: `/${[nav.provinciaSlug, nav.ciudad, nav.rubro]
        .filter(Boolean)
        .join('/')}`,
    },
    other: {
      'script:ld+json': JSON.stringify(
        construirJsonLdBreadcrumbList(breadcrumbs(nav))
      ),
    },
  }
}

export default async function ProvinciaPage({
  params,
}: PageProps): Promise<React.ReactElement> {
  const { provincia, filtros = [] } = await params
  const nav = interpretar(provincia, filtros)
  
  if (!nav) notFound()
  
  const { perfiles, total } = await searchProfiles({
    rubro: nav.rubro,
    provincia: nav.provincia,
    ciudad: nav.ciudad,
    pagina: 1,
  })
  
  const provinciaNombre = PROVINCIAS[nav.provincia].nombre
  const capital = PROVINCIAS[nav.provincia].capital
  const subtitulo = nav.ciudad
    ? `en ${nav.ciudad}, ${provinciaNombre}`
    : `en ${provinciaNombre}`
  
  const rubroNombre = nav.rubro ? obtenerNombreRubroSeguro(nav.rubro) : ''
  const pan = breadcrumbs(nav)
  
  // Empty state: sin perfiles para esta combinación
  if (total === 0 && nav.rubro) {
    return (
      <div className="bg-[linear-gradient(180deg,#050B1A,#0A1F4D)] mx-auto max-w-6xl px-4 py-8">
        {/* Breadcrumbs */}
        <nav className="mb-6 flex flex-wrap items-center gap-1 text-sm" aria-label="Rastro de navegación">
          <ol className="flex flex-wrap items-center gap-1">
            {pan.map((item, i) => (
              <li key={item.url} className="flex items-center gap-1">
                {i > 0 && <span className="text-muted" aria-hidden="true">›</span>}
                <Link href={item.url} className="text-[#C7D6F2] hover:text-white underline-offset-2 hover:underline">
                  {item.name}
                </Link>
              </li>
            ))}
          </ol>
        </nav>
        
        <div className="flex flex-col items-start">
          <h1 className="mb-2 text-display font-extrabold tracking-tight text-4xl md:text-5xl text-white">
            {`Profesionales de ${rubroNombre}`}
          </h1>
          <p className="mb-6 text-sm font-semibold uppercase tracking-wide text-[#C7D6F2]">
            {subtitulo}
          </p>
        </div>
        
        <div className="mt-10 mx-auto max-w-2xl text-center">
          <p className="text-lg leading-relaxed text-[#C7D6F2]">
            {textoIntroRubroProvincia(rubroNombre, provinciaNombre, capital)}
          </p>
          <p className="mt-6 text-muted">
            Aún no hay profesionales publicados en esta combinación.
          </p>
          <Link
            href="/registro"
            className="mt-6 inline-flex items-center justify-center rounded-full bg-noa-blue px-6 py-3 text-base font-bold text-white hover:bg-noa-blue/90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-noa-blue/40 focus-visible:ring-offset-2 focus-visible:ring-offset-[#050B1A]"
          >
            ¿Ofrecés este servicio? Publicá tu perfil
          </Link>
        </div>
      </div>
    )
  }
  
  return (
    <div className="bg-[linear-gradient(180deg,#050B1A,#0A1F4D)] mx-auto max-w-6xl px-4 py-8">
      {/* Botón Volver (solo móvil) */}
      <div className="mb-4 sm:hidden">
        <BackButton fallbackHref={`/${nav.provinciaSlug}`} texto={`Volver a ${PROVINCIAS[nav.provincia].nombre}`} />
      </div>

      {/* Breadcrumbs */}
      <nav className="mb-6 flex flex-wrap items-center gap-1 text-sm" aria-label="Rastro de navegación">
        <ol className="flex flex-wrap items-center gap-1">
          {pan.map((item, i) => (
            <li key={item.url} className="flex items-center gap-1">
              {i > 0 && <span className="text-muted" aria-hidden="true">›</span>}
              <Link href={item.url} className="text-[#C7D6F2] hover:text-white underline-offset-2 hover:underline">
                {item.name}
              </Link>
            </li>
          ))}
        </ol>
      </nav>
      
      <div className="flex flex-col items-start">
        <h1 className="mb-2 text-display font-extrabold tracking-tight text-4xl md:text-5xl text-white">
          {nav.rubro ? `Profesionales de ${rubroNombre}` : 'Profesionales'}
        </h1>
        <p className="mb-6 text-sm font-semibold uppercase tracking-wide text-[#C7D6F2]">
          {subtitulo}
        </p>
      </div>
      
      {nav.rubro && (
        <p className="mt-4 max-w-3xl text-base leading-relaxed text-[#C7D6F2]">
          {textoIntroRubroProvincia(rubroNombre, provinciaNombre, capital)}
        </p>
      )}

      {/* Asistente IA solo en landing de provincia (sin rubro filtrado) */}
      {!nav.rubro && (
        <section className="mt-8 mx-auto max-w-2xl px-4" aria-labelledby="asistente-prov-titulo">
          <h2 id="asistente-prov-titulo" className="sr-only">Asistente de búsqueda en {provinciaNombre}</h2>
          <AsistenteIA />
        </section>
      )}
      
      <div className="mt-8 mx-auto max-w-6xl px-4">
        <ResultadosBusqueda
          perfiles={perfiles}
          total={total}
          paginaActual={1}
          rubro={nav.rubro}
          provinciaSlug={nav.provinciaSlug}
          ciudadSlug={nav.ciudad}
        />
      </div>
    </div>
  )
}