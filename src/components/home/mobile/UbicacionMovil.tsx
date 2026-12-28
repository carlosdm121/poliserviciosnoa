'use client'

import { useEffect, useState } from 'react'
import { ChevronDown, MapPin } from 'lucide-react'

import { guardarProvincia, leerProvincia, PROVINCIAS_UI } from '@/lib/provincia'

/**
 * Selector de provincia de la cabecera móvil. Reutiliza la persistencia y la
 * navegación a la landing provincial que ya usa el Header global.
 */
export function UbicacionMovil(): React.ReactElement {
  const [provincia, setProvincia] = useState('tucuman')

  useEffect(() => {
    const guardada = leerProvincia()
    if (guardada) setProvincia(guardada)
  }, [])

  function cambiarProvincia(slug: string): void {
    setProvincia(slug)
    guardarProvincia(slug)
    window.location.href = `/${slug}`
  }

  return (
    <div className="relative flex min-w-0 items-center gap-1.5">
      <MapPin className="h-4 w-4 shrink-0 text-white/90" aria-hidden="true" />
      <label htmlFor="ubicacion-movil" className="sr-only">
        Elegir provincia
      </label>
      <select
        id="ubicacion-movil"
        value={provincia}
        onChange={(evento) => cambiarProvincia(evento.target.value)}
        className="min-h-[44px] min-w-0 max-w-[calc(100vw-5rem)] cursor-pointer appearance-none truncate rounded-full bg-transparent py-1 pl-1 pr-6 text-sm font-bold text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white"
      >
        {PROVINCIAS_UI.map((item) => (
          <option key={item.slug} value={item.slug} className="text-ink">
            {item.nombre}
          </option>
        ))}
      </select>
      <ChevronDown
        className="pointer-events-none absolute right-0 h-4 w-4 text-white/90"
        aria-hidden="true"
      />
    </div>
  )
}
