'use client'

import Link from 'next/link'
import { useEffect, useRef } from 'react'
import { ChevronLeft, ChevronRight, Star } from 'lucide-react'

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
 * Carrusel de perfiles destacados.
 *
 * - Muestra hasta 8 tarjetas con etiqueta "Destacado"
 * - Si no hay perfiles, muestra CTA para contratar el plan
 * - No se renderiza si destacados no está activo
 */
export function Destacados({
  perfiles,
  titulo = 'Destacados en tu zona',
  subtitulo = 'Estos profesionales fueron elegidos para aparecer primero durante este mes.',
  ctaHref = '/publica-tu-servicio#planes',
  ctaTexto = '¿Querés aparecer acá? Conocé el plan Destacado',
}: DestacadosProps): React.ReactElement {
  const carruselRef = useRef<HTMLDivElement>(null)
  const pausaRef = useRef(false)

  // Avanza una tarjeta cada 4,5 s y vuelve al principio al llegar al final.
  useEffect(() => {
    if (perfiles.length <= 1) return

    const timer = setInterval(() => {
      const carrusel = carruselRef.current
      if (!carrusel || pausaRef.current || document.hidden) return

      const paso = (carrusel.firstElementChild?.getBoundingClientRect().width ?? 0) + 16
      if (paso <= 16) return

      const alFinal = carrusel.scrollLeft + carrusel.clientWidth >= carrusel.scrollWidth - 8
      if (alFinal) carrusel.scrollTo({ left: 0, behavior: 'smooth' })
      else carrusel.scrollBy({ left: paso, behavior: 'smooth' })
    }, 4500)

    return () => clearInterval(timer)
  }, [perfiles.length])

  const mover = (direccion: 1 | -1): void => {
    const carrusel = carruselRef.current
    if (!carrusel) return

    const paso = (carrusel.firstElementChild?.getBoundingClientRect().width ?? carrusel.clientWidth * 0.8) + 16
    carrusel.scrollBy({ left: direccion * paso, behavior: 'smooth' })
  }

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
        <div className="flex shrink-0 items-center gap-2">
          <span className="inline-flex items-center gap-1 rounded-full bg-yellow-100 px-3 py-1 text-xs font-bold text-yellow-700">
            <Star className="h-3 w-3" aria-hidden="true" />
            Destacados
          </span>
          <button
            type="button"
            aria-label="Anterior"
            onClick={() => mover(-1)}
            className="inline-flex h-10 w-10 items-center justify-center rounded-full border border-line bg-white text-ink transition-colors hover:bg-surface"
          >
            <ChevronLeft className="h-5 w-5" aria-hidden="true" />
          </button>
          <button
            type="button"
            aria-label="Siguiente"
            onClick={() => mover(1)}
            className="inline-flex h-10 w-10 items-center justify-center rounded-full border border-line bg-white text-ink transition-colors hover:bg-surface"
          >
            <ChevronRight className="h-5 w-5" aria-hidden="true" />
          </button>
        </div>
      </div>

      {perfiles.length > 0 && (
        <p className="mb-6 text-sm text-muted max-w-2xl">
          {perfiles.length === 1
            ? '1 profesional destacado en tu zona.'
            : `${perfiles.length} profesionales destacados en tu zona.`}
        </p>
      )}

      <div
        ref={carruselRef}
        tabIndex={0}
        aria-label="Perfiles destacados, desplazable"
        onMouseEnter={() => {
          pausaRef.current = true
        }}
        onMouseLeave={() => {
          pausaRef.current = false
        }}
        onFocus={() => {
          pausaRef.current = true
        }}
        onBlur={() => {
          pausaRef.current = false
        }}
        className="flex snap-x snap-mandatory gap-4 overflow-x-auto scroll-smooth pb-4 [-ms-overflow-style:none] [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
      >
        {perfiles.map((perfil) => (
          <Link
            key={perfil.id}
            href={`/p/${perfil.slug}`}
            className="group w-[82%] shrink-0 snap-start sm:w-[46%] lg:w-[31.5%] xl:w-[23.5%]"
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
    </section>
  )
}