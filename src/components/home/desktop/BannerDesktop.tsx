'use client'

import { useCallback, useEffect, useState } from 'react'

import { ChevronLeft, ChevronRight } from 'lucide-react'

import { cn } from '@/lib/cn'

type ItemBanner = { src: string; titulo?: string; subtitulo?: string }

const ITEMS: readonly ItemBanner[] = [
  { src: '/hero.webp' },
  { src: '/trabajo1.webp', titulo: 'Oficios que resuelven', subtitulo: 'Sin comisiones' },
  { src: '/trabajo2.webp', titulo: 'Belleza y cuidado', subtitulo: 'Contacto directo' },
  { src: '/trabajo3.webp', titulo: 'Comercios de tu barrio', subtitulo: 'En tu zona' },
  { src: '/trabajo4.webp', titulo: 'Técnicos y servicios', subtitulo: 'Por WhatsApp' },
]

/**
 * Banner principal de PC a todo ancho. Las fotos son archivos locales chicos
 * (40–83 KB) y van directas, sin pasar por el optimizador: así las 4 quedan
 * cargadas antes de empezar a rotar. Avanza solo cada 6 s, pero se pausa con
 * el mouse o el foco encima y no avanza si el sistema pide menos movimiento.
 */
export function BannerDesktop(): React.ReactElement {
  const [activo, setActivo] = useState(0)
  const [pausa, setPausa] = useState(false)
  const [cargadas, setCargadas] = useState(0)
  const todasCargadas = cargadas >= ITEMS.length
  const itemActivo = ITEMS[activo]

  const mover = useCallback(
    (direccion: number) => setActivo((a) => (a + direccion + ITEMS.length) % ITEMS.length),
    [],
  )

  useEffect(() => {
    if (pausa || !todasCargadas) return
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return
    const temporizador = setInterval(() => mover(1), 6000)
    return () => clearInterval(temporizador)
  }, [pausa, mover, todasCargadas])

  return (
    <section
      aria-roledescription="carrusel"
      aria-label="Banner principal"
      className="relative w-full overflow-hidden bg-noa-navy"
      onMouseEnter={() => setPausa(true)}
      onMouseLeave={() => setPausa(false)}
      onFocusCapture={() => setPausa(true)}
      onBlurCapture={() => setPausa(false)}
    >
      <h1 className="sr-only">El profesional que necesitás, en tu zona.</h1>
      <div className="relative aspect-[16/5] w-full">
        {ITEMS.map((item, indice) => (
          // eslint-disable-next-line @next/next/no-img-element -- archivos locales chicos, sin optimizador
          <img
            key={item.src}
            src={item.src}
            alt=""
            loading="eager"
            decoding="async"
            onLoad={() => setCargadas((cantidad) => cantidad + 1)}
            className={cn(
              'absolute inset-0 h-full w-full object-cover transition-opacity duration-700',
              indice === activo ? 'opacity-100' : 'pointer-events-none opacity-0',
            )}
          />
        ))}
      </div>

      <button
        type="button"
        onClick={() => mover(-1)}
        aria-label="Banner anterior"
        className="absolute left-4 top-1/2 inline-flex h-12 w-12 -translate-y-1/2 items-center justify-center rounded-full bg-noa-navy/50 text-white backdrop-blur transition-colors hover:bg-noa-navy/75 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white"
      >
        <ChevronLeft className="h-6 w-6" aria-hidden="true" />
      </button>
      <button
        type="button"
        onClick={() => mover(1)}
        aria-label="Banner siguiente"
        className="absolute right-4 top-1/2 inline-flex h-12 w-12 -translate-y-1/2 items-center justify-center rounded-full bg-noa-navy/50 text-white backdrop-blur transition-colors hover:bg-noa-navy/75 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white"
      >
        <ChevronRight className="h-6 w-6" aria-hidden="true" />
      </button>

      <div className="absolute bottom-4 left-1/2 flex -translate-x-1/2 gap-2">
        {ITEMS.map((item, indice) => (
          <button
            key={item.src}
            type="button"
            onClick={() => setActivo(indice)}
            aria-label={`Ir al banner ${indice + 1}`}
            aria-current={indice === activo}
            className={cn(
              'h-2.5 rounded-full transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white',
              indice === activo ? 'w-8 bg-white' : 'w-2.5 bg-white/50 hover:bg-white/80',
            )}
          />
        ))}
      </div>

      {/* Acento breve solo en las fotos de trabajos; hero.webp ya trae su
          propia identidad y no lleva overlay. */}
      {itemActivo?.titulo && (
        <div className="pointer-events-none absolute bottom-4 left-4 z-10 max-w-[min(34%,20rem)] rounded-lg bg-noa-navy/65 px-3 py-2 text-white sm:bottom-5 sm:left-6 sm:px-4 sm:py-2.5">
          <p className="font-display text-xs font-extrabold leading-tight sm:text-sm">
            {itemActivo.titulo}
          </p>
          <p className="mt-0.5 text-[11px] leading-tight text-white/80">
            {itemActivo.subtitulo}
          </p>
        </div>
      )}
    </section>
  )
}
