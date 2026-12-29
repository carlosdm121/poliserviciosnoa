import Image from 'next/image'
import Link from 'next/link'
import { Search } from 'lucide-react'

import { NOMBRE_PAGINA } from '@/lib/constantes'

import { CampanaNotificaciones } from './CampanaNotificaciones'
import { UbicacionMovil } from './UbicacionMovil'

export type CategoriaCabecera = {
  id: string
  name: string
  slug: string
}

/**
 * Cabecera propia de la home móvil: degradado de marca, logo circular,
 * buscador, campana, ubicación y categorías deslizables.
 */
export function CabeceraMovil({
  categorias,
}: {
  categorias: readonly CategoriaCabecera[]
}): React.ReactElement {
  return (
    <header className="relative min-w-0 max-w-full bg-paper">
      <div className="bg-[linear-gradient(180deg,#0159de_0%,#0159de_80%,#ffffff_100%)] px-3 pb-7 pt-[calc(0.75rem_+_env(safe-area-inset-top))]">
        <div className="flex min-w-0 items-center gap-2">
          <Link
            href="/"
            aria-label={`Ir al inicio de ${NOMBRE_PAGINA}`}
            className="inline-flex h-11 w-11 shrink-0 items-center justify-center overflow-hidden rounded-full bg-white shadow-sm ring-2 ring-white/70 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white"
          >
            <Image
              src="/logo-escudo-noa.webp"
              alt=""
              width={44}
              height={44}
              priority
              className="h-11 w-11 rounded-full object-cover"
            />
          </Link>

          <form action="/buscar" method="get" role="search" className="min-w-0 flex-1">
            <label htmlFor="buscador-movil" className="sr-only">
              Buscar servicios
            </label>
            <div className="relative min-w-0">
              <Search
                className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted"
                aria-hidden="true"
              />
              <input
                id="buscador-movil"
                name="q"
                type="search"
                aria-label="Buscar servicios"
                placeholder="Buscar servicios"
                enterKeyHint="search"
                autoComplete="off"
                className="h-11 w-full min-w-0 rounded-full border border-white/60 bg-paper pl-9 pr-3 text-sm text-ink placeholder:text-muted shadow-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white"
              />
            </div>
          </form>

          <CampanaNotificaciones />
        </div>

        <div className="mt-2 flex min-w-0 items-center">
          <UbicacionMovil />
        </div>
      </div>

      <nav aria-label="Categorías" className="min-w-0 max-w-full bg-paper">
        <ul className="flex w-full snap-x gap-1 overflow-x-auto px-3 py-2 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
          <li className="shrink-0 snap-start">
            <Link
              href="/"
              aria-current="page"
              className="inline-flex min-h-[44px] items-center px-2 text-sm font-extrabold text-noa-navy underline decoration-2 underline-offset-8"
            >
              Todo
            </Link>
          </li>
          {categorias.map((categoria) => (
            <li key={categoria.id} className="shrink-0 snap-start">
              <Link
                href={`/buscar?rubro=${categoria.slug}`}
                className="inline-flex min-h-[44px] items-center whitespace-nowrap px-2 text-sm font-semibold text-muted transition-colors hover:text-noa-blue focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-noa-blue/40 focus-visible:ring-offset-2"
              >
                {categoria.name}
              </Link>
            </li>
          ))}
        </ul>
      </nav>
    </header>
  )
}
