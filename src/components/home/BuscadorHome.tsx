import Link from 'next/link'
import { Search } from 'lucide-react'

import { cn } from '@/lib/cn'
import { PROVINCIAS, PROVINCIAS_LISTA } from '@/lib/constantes'

/**
 * Buscador de la home.
 *
 * Va en Server Component: no necesita estado, y mandarlo como HTML plano
 * hace que funcione antes de que cargue el JavaScript. En 3G lenta esa
 * diferencia se nota.
 *
 * La card vive acá y no en el hero para que el mismo buscador se vea bien
 * también en /buscar.
 */
export function BuscadorHome(): React.ReactElement {
  return (
    <form
      action="/buscar"
      method="get"
      className="w-full max-w-3xl rounded-2xl border border-line bg-paper p-2 shadow-suave"
    >
      <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
        <div className="relative w-full flex-1">
          <Search
            className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted"
            aria-hidden="true"
          />
          <label htmlFor="q" className="sr-only">
            ¿Qué servicio necesitás?
          </label>
          <input
            id="q"
            name="q"
            type="search"
            placeholder="Plomero, corte de pelo, flete…"
            className="campo min-h-[48px] border-0 bg-surface pl-10 text-base focus:bg-paper"
            defaultValue=""
          />
        </div>

        <div className="grid grid-cols-[1fr_auto] gap-2 sm:flex sm:items-center">
          <div className="sm:w-[190px]">
            <label htmlFor="provincia" className="sr-only">
              Provincia
            </label>
            <select
              id="provincia"
              name="provincia"
              className="campo min-h-[48px] border-0 bg-surface text-base focus:bg-paper"
            >
              <option value="">Toda la región</option>
              {PROVINCIAS_LISTA.map((provincia) => (
                <option key={provincia} value={PROVINCIAS[provincia].slug}>
                  {PROVINCIAS[provincia].nombre}
                </option>
              ))}
            </select>
          </div>

          <button type="submit" className="btn-primario min-h-[48px] px-6">
            Buscar
          </button>
        </div>
      </div>
    </form>
  )
}

/**
 * Bloque de acceso rápido por provincia.
 *
 * Enlaza a `/[provincia]` porque es la ruta con más valor SEO y la que el
 * usuario comparte por WhatsApp cuando busca "plomero en Tucumán".
 */
export function AccesosPorProvincia(): React.ReactElement {
  return (
    <section aria-labelledby="titulo-provincias" className="mt-14 sm:mt-16">
      <h2
        id="titulo-provincias"
        className="text-title font-extrabold tracking-tight text-ink"
      >
        Buscá por provincia
      </h2>

      <ul className="mt-6 flex flex-wrap gap-2.5">
        {PROVINCIAS_LISTA.map((provincia, indice) => {
          const datos = PROVINCIAS[provincia]

          return (
            <li key={provincia}>
              <Link
                href={`/${datos.slug}`}
                className={cn(
                  'inline-flex min-h-[44px] items-center rounded-full border px-5 text-sm font-semibold transition-colors',
                  indice === 0
                    ? 'border-noa-blue bg-noa-blue text-white hover:bg-noa-deep'
                    : 'border-line bg-paper text-ink hover:border-noa-blue/40 hover:text-noa-blue',
                )}
              >
                {datos.nombre}
                <span className="sr-only">, {datos.capital}</span>
              </Link>
            </li>
          )
        })}
      </ul>
    </section>
  )
}
