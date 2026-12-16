'use client'

import Link from 'next/link'
import { Star } from 'lucide-react'

import { Card } from '@/components/ui/Card'
import { cn } from '@/lib/cn'

interface PerfilDestacado {
  id: string
  slug: string
  name: string
  tradeName: string | null
  logoUrl: string | null
  shortBio: string | null
  image: { url: string; width: number; height: number } | null
  baseCity: { name: string; province: string } | null
  primaryCategory: string
  destacadoHasta: string | Date
}

interface DestacadosProps {
  perfiles: PerfilDestacado[]
  titulo?: string
  subtitulo?: string
  ctaHref?: string
  ctaTexto?: string
}

/**
 * Carrusel automático de perfiles destacados.
 *
 * - La pista se duplica y se desplaza sola de izquierda a derecha en loop
 *   infinito (ver `.carrusel-destacados-pista` en globals.css); al pasar el
 *   mouse por encima se pausa.
 * - Si no hay perfiles, muestra CTA para contratar el plan
 */
export function Destacados({
  perfiles,
  titulo = 'Destacados en tu zona',
  subtitulo = 'Estos profesionales fueron elegidos para aparecer primero durante este mes.',
  ctaHref = '/publica-tu-servicio#planes',
  ctaTexto = '¿Querés aparecer acá? Conocé el plan Destacado',
}: DestacadosProps): React.ReactElement {
  if (perfiles.length === 0) {
    return (
      <section className="mx-auto max-w-6xl px-4 py-12" aria-labelledby="destacados-vacios">
        <div className="text-center rounded-2xl border-2 border-dashed border-noa-blue/30 bg-noa-blue/5 p-10 sm:p-14">
          <Star className="h-12 w-12 mx-auto text-noa-blue" aria-hidden="true" />
          <h2 id="destacados-vacios" className="mt-4 text-xl font-extrabold text-ink">
            No hay profesionales destacados todavía
          </h2>
          <p className="mt-2 max-w-xl mx-auto text-muted">
            {subtitulo}
          </p>
          <a
            href={ctaHref}
            className="mt-6 inline-flex min-h-[48px] items-center justify-center gap-2 rounded-full bg-noa-blue px-6 py-2 text-base font-bold text-white hover:bg-noa-blue/90"
          >
            {ctaTexto}
          </a>
        </div>
      </section>
    )
  }

  return (
    <section className="mx-auto max-w-6xl px-4 py-8" aria-labelledby="destacados-titulo">
      <div className="flex items-center justify-between gap-4 mb-6">
        <h2 id="destacados-titulo" className="text-title font-extrabold tracking-tight text-ink">
          {titulo}
        </h2>
        <span className="inline-flex items-center gap-1 rounded-full bg-yellow-100 px-3 py-1 text-xs font-bold text-yellow-700">
          <Star className="h-3 w-3" aria-hidden="true" />
          Destacados
        </span>
      </div>

      {perfiles.length > 0 && (
        <p className="mb-6 text-sm text-muted max-w-2xl">
          {perfiles.length === 1
            ? '1 profesional destacado en tu zona.'
            : `${perfiles.length} profesionales destacados en tu zona.`}
        </p>
      )}

      {/* pt-4: deja lugar para la etiqueta "Destacado" (-top-3), que el
          overflow-hidden cortaría. La pista va duplicada para el loop infinito. */}
      <div className="overflow-hidden pt-4 [mask-image:linear-gradient(to_right,transparent,black_48px,black_calc(100%_-_48px),transparent)]">
        <div
          className="carrusel-destacados-pista flex w-max"
          style={{ animationDuration: `${perfiles.length * 9}s` }}
        >
          {[...perfiles, ...perfiles].map((perfil, indice) => (
            <Link
              key={`${perfil.id}-${indice}`}
              href={`/p/${perfil.slug}`}
              aria-hidden={indice >= perfiles.length || undefined}
              tabIndex={indice >= perfiles.length ? -1 : undefined}
              className="group mr-4 w-[260px] shrink-0 sm:w-[300px]"
            >
            <Card className="relative h-full flex flex-col p-4 transition-shadow hover:shadow-lg">
              {/* Badge "Destacado" */}
              <div className="absolute -top-3 left-3 z-10">
                <span className="inline-flex items-center gap-1 rounded-full bg-yellow-500 px-2 py-0.5 text-[10px] font-black text-white">
                  <Star className="h-2.5 w-2.5" aria-hidden="true" />
                  Destacado
                </span>
              </div>

              {/* Foto elegida, o logo, o placeholder */}
              <div className="mb-3 aspect-square w-full overflow-hidden rounded-xl bg-surface">
                {perfil.image || perfil.logoUrl ? (
                  <img
                    src={perfil.image?.url ?? perfil.logoUrl ?? ''}
                    alt=""
                    className="h-full w-full object-contain"
                  />
                ) : (
                  <div className="flex h-full w-full items-center justify-center bg-gradient-to-br from-noa-blue/10 to-noa-cyan/10">
                    <svg className="h-12 w-12 text-noa-blue/30" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.5} aria-hidden="true">
                      <path strokeLinecap="round" strokeLinejoin="round" d="M17.657 18.657A8 8 0 116.343 7.343S7.343 17.657 7.343 17.657z" />
                      <path strokeLinecap="round" strokeLinejoin="round" d="M12 10v.01M12 14v.01" />
                    </svg>
                  </div>
                )}
              </div>

              {/* Info */}
              <div className="flex-1 flex flex-col">
                <p className="font-bold text-ink line-clamp-1 group-hover:text-noa-blue transition-colors">
                  {perfil.name}
                </p>
                {perfil.tradeName && (
                  <p className="text-xs text-muted line-clamp-1">{perfil.tradeName}</p>
                )}
                <p className="mt-1 text-xs text-muted">
                  {perfil.primaryCategory}
                  {perfil.baseCity && ` · ${perfil.baseCity.name}`}
                </p>
              </div>

              {/* Badge "Destacado" inferior */}
              <div className="mt-3 pt-3 border-t border-line">
                <span className="inline-flex items-center gap-1 text-xs font-semibold text-yellow-700 bg-yellow-50 px-2 py-1 rounded-full">
                  <Star className="h-2.5 w-2.5" aria-hidden="true" />
                  Destacado
                </span>
              </div>
            </Card>
            </Link>
          ))}
        </div>
      </div>
    </section>
  )
}