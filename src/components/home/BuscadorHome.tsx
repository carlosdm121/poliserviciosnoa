import { Search } from 'lucide-react'

import { Button } from '@/components/ui/Button'
import { Card } from '@/components/ui/Card'
import { ChipProvincia } from '@/components/ui/ChipProvincia'
import { Input, Select } from '@/components/ui/Input'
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
    <form action="/buscar" method="get" className="w-full max-w-3xl">
      <Card
        className="p-2 rounded-[24px] border-line-field bg-paper shadow-suave"
      >
        <div className="flex flex-col gap-2 sm:flex-row sm:items-end">
          <div className="w-full flex-1">
            <Input
              id="q"
              name="q"
              type="search"
              label="¿Qué servicio necesitás?"
              labelOculto
              placeholder="Ej.: se me rompió la canilla, arreglar aire acondicionado"
              iconoIzquierdo={<Search className="h-4 w-4" />}
              defaultValue=""
            />
          </div>

          <div className="grid grid-cols-[1fr_auto] gap-2 sm:flex sm:items-end">
            <div className="sm:w-[190px]">
              <Select
                id="provincia"
                name="provincia"
                label="Provincia"
                labelOculto
                defaultValue=""
              >
                <option value="">Toda la región</option>
                {PROVINCIAS_LISTA.map((provincia) => (
                  <option key={provincia} value={PROVINCIAS[provincia].slug}>
                    {PROVINCIAS[provincia].nombre}
                  </option>
                ))}
              </Select>
            </div>

            <Button type="submit" className="min-h-[52px] px-6 rounded-full bg-noa-blue text-white">
              Buscar
            </Button>
          </div>
        </div>
      </Card>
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
              <ChipProvincia href={`/${datos.slug}`} activo={indice === 0}>
                {datos.nombre}
                <span className="sr-only">, {datos.capital}</span>
              </ChipProvincia>
            </li>
          )
        })}
      </ul>
    </section>
  )
}
