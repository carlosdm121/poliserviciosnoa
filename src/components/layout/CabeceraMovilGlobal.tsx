'use client'

import Image from 'next/image'
import Link from 'next/link'
import { usePathname, useRouter } from 'next/navigation'

import { ArrowLeft, Search } from 'lucide-react'

import { CampanaNotificaciones } from '@/components/home/mobile/CampanaNotificaciones'
import { UbicacionMovil } from '@/components/home/mobile/UbicacionMovil'
import { NOMBRE_PAGINA } from '@/lib/constantes'
import { rutaSinNavegadorMovil } from '@/lib/rutas-publicas'

/**
 * Cabecera azul compacta para las subpáginas en móvil (<768px). En la home
 * manda `CabeceraMovil` (con categorías) y en las rutas excluidas manda el
 * Header global de siempre.
 */
export function CabeceraMovilGlobal(): React.ReactElement | null {
  const pathname = usePathname()
  const router = useRouter()

  if (!pathname || pathname === '/' || rutaSinNavegadorMovil(pathname)) return null

  return (
    <header className="sticky top-0 z-40 min-w-0 max-w-full md:hidden">
      <div className="bg-noa-brand px-3 pb-3 pt-[calc(0.75rem_+_env(safe-area-inset-top))] shadow-md">
        <div className="flex min-w-0 items-center gap-2">
          <button
            type="button"
            onClick={() => router.back()}
            aria-label="Volver"
            className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-full text-white transition-colors hover:bg-white/15 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white"
          >
            <ArrowLeft className="h-5 w-5" aria-hidden="true" />
          </button>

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
              className="h-11 w-11 rounded-full object-cover"
            />
          </Link>

          <form action="/buscar" method="get" role="search" className="min-w-0 flex-1">
            <label htmlFor="buscador-movil-global" className="sr-only">
              Buscar servicios
            </label>
            <div className="relative min-w-0">
              <Search
                className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted"
                aria-hidden="true"
              />
              <input
                id="buscador-movil-global"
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

        <div className="mt-1 flex min-w-0 items-center">
          <UbicacionMovil />
        </div>
      </div>
    </header>
  )
}
