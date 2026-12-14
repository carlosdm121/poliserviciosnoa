import type { Metadata } from 'next'

import { BuscadorHome } from '@/components/home/BuscadorHome'
import { ResultadosBusqueda } from '@/components/busqueda/ResultadosBusqueda'
import { AsistenteIA } from '@/components/busqueda/AsistenteIA'
import { PROVINCIAS, PROVINCIAS_LISTA, provinceDesdeSlug } from '@/lib/constantes'
import { searchProfiles } from '@/server/search'
import { BackButton } from '@/components/ui/BackButton'

// Force dynamic rendering because the database view ProfileConPuntaje
// is created by a migration that runs at deploy time, not build time.
export const dynamic = 'force-dynamic'

interface PageProps {
  searchParams: Promise<Record<string, string | string[] | undefined>>
}

export async function generateMetadata({
  searchParams,
}: PageProps): Promise<Metadata> {
  const sp = await searchParams
  const q = typeof sp.q === 'string' ? sp.q : ''
  const provinciaSlug = typeof sp.provincia === 'string' ? sp.provincia : ''
  const rubroSlug = typeof sp.rubro === 'string' ? sp.rubro : ''
  const ciudadSlug = typeof sp.ciudad === 'string' ? sp.ciudad : ''
  const tipoSlug = typeof sp.tipo === 'string' ? sp.tipo : ''
  const paginaStr = typeof sp.pagina === 'string' ? sp.pagina : ''

  const tieneFiltros = q || provinciaSlug || rubroSlug || ciudadSlug || tipoSlug || paginaStr
  const suffix = q ? `: ${q}` : ''

  return {
    title: `Búsqueda${suffix}`,
    description: q
      ? `Resultados de búsqueda para "${q}" en toda la Argentina.`
      : 'Buscá profesionales por rubro, provincia y ciudad.',
    alternates: { canonical: '/buscar' },
    ...(tieneFiltros ? { robots: { index: false, follow: true } } : {}),
  }
}

export default async function BuscarPage({
  searchParams,
}: PageProps): Promise<React.ReactElement> {
  const sp = await searchParams
  const rubro = typeof sp.rubro === 'string' ? sp.rubro : undefined
  const q = typeof sp.q === 'string' ? sp.q.trim() : undefined
  const provinciaSlug = typeof sp.provincia === 'string' ? sp.provincia : undefined
  const ciudadSlug = typeof sp.ciudad === 'string' ? sp.ciudad : undefined
  const tipoStr = typeof sp.tipo === 'string' ? sp.tipo : undefined
  const paginaStr = typeof sp.pagina === 'string' ? sp.pagina : undefined
  
  const provincia = provinciaSlug ? provinceDesdeSlug(provinciaSlug) : undefined
  const pagina = paginaStr ? Math.max(1, parseInt(paginaStr, 10) || 1) : 1
  
  const { perfiles, total } = await searchProfiles({
    rubro: typeof sp.rubro === 'string' ? sp.rubro : undefined,
    provincia,
    ciudad: ciudadSlug,
    tipo: tipoStr === 'Persona' ? 'PERSON' : tipoStr === 'Empresa' ? 'COMPANY' : undefined,
    q,
    pagina,
  })
  
  return (
    <div className="bg-[linear-gradient(180deg,#050B1A,#0A1F4D)] min-h-screen">
      <div className="mx-auto max-w-6xl px-4 py-8">
        {/* Header navy strip with title and subtitle */}
        <section className="mb-8">
          <div className="flex flex-col items-start">
            <h1 className="text-4xl font-extrabold text-white tracking-tight text-wrap sm:text-5xl">
              <span className="text-4xl md:text-5xl">Buscar</span>
            </h1>
            <p className="text-2xl md:text-3xl text-[#C7D6F2] sm:text-2.5xl sm:mt-2">
              Profesionales en tu zona
            </p>
          </div>
        </section>

        {/* Botón Volver (solo móvil) */}
        <div className="mb-6 sm:hidden">
          <BackButton fallbackHref="/" texto="Volver al inicio" />
        </div>
        
        <section className="mb-8">
          <BuscadorHome />
        </section>

        {/* Asistente IA - búsqueda por lenguaje natural */}
        <section className="mb-8" aria-labelledby="asistente-titulo">
          <h2 id="asistente-titulo" className="sr-only">Asistente de búsqueda inteligente</h2>
          <AsistenteIA />
        </section>
        
        <ResultadosBusqueda
          perfiles={perfiles}
          total={total}
          paginaActual={pagina}
          q={q}
          rubro={rubro}
          provinciaSlug={provinciaSlug}
          ciudadSlug={ciudadSlug}
          tipo={tipoStr}
        />
      </div>
    </div>
  )
}