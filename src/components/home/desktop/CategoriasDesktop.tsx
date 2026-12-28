'use client'

import { useState } from 'react'

import Link from 'next/link'

import { ChevronDown } from 'lucide-react'

import { cn } from '@/lib/cn'
import { iconoRubro } from '@/components/home/mobile/iconos'

export type RubroDesktop = { id: string; name: string; slug: string; icon: string }

const INICIALES = 12

/** Grilla de rubros de PC: 6 por fila, con "Mostrar todas" expandible. */
export function CategoriasDesktop({
  rubros,
}: {
  rubros: readonly RubroDesktop[]
}): React.ReactElement {
  const [expandido, setExpandido] = useState(false)
  const visibles = expandido ? rubros : rubros.slice(0, INICIALES)

  return (
    <>
      <p className="text-xs font-bold uppercase tracking-[0.18em] text-noa-cyan">Categorías</p>
      <h2
        id="titulo-rubros"
        className="mt-2 font-display text-title font-extrabold tracking-tight text-ink"
      >
        ¿Qué estás buscando?
      </h2>
      <div className="mt-8 grid grid-cols-6 gap-3">
        {visibles.map((rubro) => {
          const Icono = iconoRubro(rubro.icon)
          return (
            <Link
              key={rubro.id}
              href={`/buscar?rubro=${rubro.slug}`}
              className="group flex min-h-[128px] flex-col items-center justify-center gap-2.5 rounded-card border border-line-card bg-paper p-4 text-center shadow-card transition-colors hover:border-noa-blue/40 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-noa-blue/40"
            >
              <span className="grid h-14 w-14 place-items-center rounded-full bg-noa-blue/10 text-noa-brand transition-colors group-hover:bg-noa-blue/20">
                <Icono className="h-7 w-7" aria-hidden="true" />
              </span>
              <span className="line-clamp-2 text-sm font-semibold leading-tight text-ink group-hover:text-noa-brand">
                {rubro.name}
              </span>
            </Link>
          )
        })}
      </div>
      {rubros.length > INICIALES && (
        <button
          type="button"
          onClick={() => setExpandido((valor) => !valor)}
          aria-expanded={expandido}
          className="mt-6 inline-flex min-h-[44px] items-center gap-1.5 text-sm font-bold text-noa-brand hover:text-noa-deep focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-noa-blue/40"
        >
          {expandido ? 'Mostrar menos' : 'Mostrar todas'}
          <ChevronDown
            className={cn('h-4 w-4 transition-transform', expandido && 'rotate-180')}
            aria-hidden="true"
          />
        </button>
      )}
    </>
  )
}
