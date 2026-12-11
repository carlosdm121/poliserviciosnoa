import { Fragment } from 'react'

import { ButtonLink } from '@/components/ui/Button'
import { Card } from '@/components/ui/Card'
import { ProfessionalCard } from '@/components/profesionales/ProfessionalCard'
import { ProfessionalCardSkeleton } from '@/components/profesionales/ProfessionalCardSkeleton'
import type { PerfilResultadoBusqueda } from '@/server/search'
import { PROVINCIAS } from '@/lib/constantes'
import { obtenerNombreRubro } from '@/lib/catalogo'
import { BloqueAnuncio } from '@/components/busqueda/BloqueAnuncio'

export type Props = {
  perfiles: PerfilResultadoBusqueda[]
  total: number
  paginaActual: number
  q?: string
  rubro?: string
  provinciaSlug?: string
  ciudadSlug?: string
  tipo?: string
}

/**
 * Construye la URL de búsqueda manteniendo los filtros actuales y
 * cambiando solo la página. Evita que el usuario pierda el estado al
 * paginar.
 */
function urlConPagina(
  pagina: number,
  filtros: {
    q?: string
    rubro?: string
    provinciaSlug?: string
    ciudadSlug?: string
    tipo?: string
  },
): string {
  const params = new URLSearchParams()
  if (filtros.q) params.set('q', filtros.q)
  if (filtros.rubro) params.set('rubro', filtros.rubro)
  if (filtros.provinciaSlug) params.set('provincia', filtros.provinciaSlug)
  if (filtros.ciudadSlug) params.set('ciudad', filtros.ciudadSlug)
  if (filtros.tipo) params.set('tipo', filtros.tipo)
  params.set('pagina', String(pagina))
  return `/buscar?${params.toString()}`
}

export function ResultadosBusqueda({
  perfiles,
  total,
  paginaActual,
  q,
  rubro,
  provinciaSlug,
  ciudadSlug,
  tipo,
}: Props): React.ReactElement {
  const filtros = { q, rubro, provinciaSlug, ciudadSlug, tipo }
  const paginas = Math.max(1, Math.ceil(total / 12))
  const hayAnterior = paginaActual > 1
  const haySiguiente = paginaActual < paginas

  if (perfiles.length === 0) {
    const provinciaNombre = provinciaSlug ? PROVINCIAS[provinciaSlug as keyof typeof PROVINCIAS]?.nombre : null
    const rubroNombre = rubro ? obtenerNombreRubro(rubro) : null

    return (
      <Card className="p-8 text-center">
        <h2 className="text-display font-extrabold tracking-tight text-ink">Sin resultados</h2>
        <p className="mt-2 text-sm leading-relaxed text-muted">
          No encontramos profesionales
          {rubroNombre && ` de ${rubroNombre}`}
          {provinciaNombre && ` en ${provinciaNombre}`}
          .
        </p>
        <p className="mt-4 text-sm text-muted">
          Probá con otro rubro parecido, ampliar la zona o quitar filtros.
        </p>
        <ButtonLink
          href="/buscar"
          variante="secondary"
          className="mt-6"
        >
          Volver a buscar
        </ButtonLink>
      </Card>
    )
  }

  return (
    <div>
      <p className="mb-4 text-sm font-bold">
        {total} {total === 1 ? 'profesional encontrado' : 'profesionales encontrados'}
      </p>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {perfiles.map((p, index) => (
          <Fragment key={p.id}>
            <ProfessionalCard profile={p} logueado={false} />
            {/* Anuncio después del resultado 6 (índice 5) */}
            {index === 5 && (
              <div className="col-span-1 sm:col-span-2 lg:col-span-3">
                <BloqueAnuncio slot="buscarDespuesResultado6" />
              </div>
            )}
          </Fragment>
        ))}
      </div>

      {/* Anuncio al final de la lista (solo si hay más de 6 resultados) */}
      {perfiles.length > 6 && (
        <div className="mt-6">
          <BloqueAnuncio slot="buscarFinalLista" />
        </div>
      )}

      {paginas > 1 && (
        <nav className="mt-8 flex items-center justify-center gap-2" aria-label="Paginación">
          {hayAnterior && (
            <ButtonLink
              variante="secondary"
              href={urlConPagina(paginaActual - 1, filtros)}
            >
              ← Anterior
            </ButtonLink>
          )}
          <span className="px-4 py-2 text-sm font-bold">
            Página {paginaActual} de {paginas}
          </span>
          {haySiguiente && (
            <ButtonLink
              variante="secondary"
              href={urlConPagina(paginaActual + 1, filtros)}
            >
              Siguiente →
            </ButtonLink>
          )}
        </nav>
      )}
    </div>
  )
}

export function ResultadosBusquedaSkeleton(): React.ReactElement {
  return (
    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
      {Array.from({ length: 6 }).map((_, i) => (
        <ProfessionalCardSkeleton key={i} />
      ))}
    </div>
  )
}