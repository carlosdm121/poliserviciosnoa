'use client'

import { useCallback, useEffect, useState } from 'react'

import Image from 'next/image'

import { cn } from '@/lib/cn'

export type ItemHero = { src: string; conTexto: boolean }

export function HeroSlideshow({
  items,
  texto,
  buscador,
  extras,
}: {
  items: readonly ItemHero[]
  /** Contenido del texto (etiqueta + título + párrafo). Se muestra solo en
   *  slides con conTexto: true. */
  texto?: React.ReactNode
  /** El buscador. Siempre visible, en todos los slides. */
  buscador?: React.ReactNode
  /** Chips de confianza debajo del buscador. */
  extras?: React.ReactNode
}): JSX.Element {
  const [activo, setActivo] = useState(0)

  const siguiente = useCallback(() => {
    setActivo((a) => (a + 1) % items.length)
  }, [items.length])

  useEffect(() => {
    const temporizador = setInterval(siguiente, 6000)
    return () => clearInterval(temporizador)
  }, [siguiente])

  const imagen = items[activo]!

  return (
    <section
      className="relative w-full overflow-hidden bg-[linear-gradient(180deg,#050B1A,#0A1F4D)]"
      data-con-texto={imagen.conTexto ? 'true' : 'false'}
    >
      {/* ======================= ESTADO BANNER (hero.webp) ======================= */}
      {!imagen.conTexto && (
        <div className="flex w-full flex-col">
          <div className="banner-imagen relative w-full" style={{ aspectRatio: '8 / 3' }}>
            <Image
              fill
              src={imagen.src}
              alt=""
              loading="eager"
              priority
              className="object-contain transition-opacity duration-1000 ease-in-out"
              style={{ opacity: 1 }}
            />
          </div>

          <div className="banner-franja relative z-20 w-full px-4 sm:px-6">
            <div className="hero-buscador mx-auto max-w-6xl">{buscador}</div>
          </div>
        </div>
      )}

      {/* ======================= ESTADO FOTOS (trabajo1-4) ======================= */}
      {imagen.conTexto && (
        <div className="hero-altura">
          {items.map((fondo, i) => (
            <Image
              fill
              key={fondo.src}
              src={fondo.src}
              alt=""
              loading={i === 0 ? 'eager' : 'lazy'}
              className={cn(
                'object-cover object-center',
                i === activo ? 'hero-zoom z-0 opacity-100' : 'pointer-events-none z-0 opacity-0',
                'transition-opacity duration-1000 ease-in-out',
              )}
            />
          ))}

          {/* Overlay navy: las fotos quedan como textura, el texto manda. */}
          <div className="absolute inset-0 z-10 bg-noa-navy/85" aria-hidden="true" />
          <div
            className="absolute inset-0 z-10 bg-gradient-to-b from-noa-navy/40 via-noa-navy/60 to-[#0A1F4D]/85"
            aria-hidden="true"
          />
          <div className="hero-grid absolute inset-0 z-10 opacity-70" aria-hidden="true" />
          <div
            className="absolute -top-24 -right-24 z-10 h-96 w-96 rounded-full bg-noa-cyan/15 blur-3xl"
            aria-hidden="true"
          />

          <div className="relative z-20 mx-auto w-full max-w-6xl px-4">
            {texto}

            <div className="mt-7 w-full max-w-3xl sm:mt-8">
              <div className="hero-buscador">{buscador}</div>
            </div>

            {extras && <div className="mt-4 sm:mt-5">{extras}</div>}
          </div>
        </div>
      )}
    </section>
  )
}
