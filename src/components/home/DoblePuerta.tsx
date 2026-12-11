'use client'

import { useEffect, useState } from 'react'
import Link from 'next/link'
import { Briefcase, Search } from 'lucide-react'

/**
 * Doble puerta de entrada en la home:
 * - "Busco un profesional" → lleva al buscador
 * - "Ofrezco un servicio" → lleva a /publica-tu-servicio
 * Guarda la última elección en localStorage para recordarla.
 */
export function DoblePuerta(): React.ReactElement {
  const [eleccion, setEleccion] = useState<'buscar' | 'ofrecer' | null>(null)

  // Leer localStorage al montar
  useEffect(() => {
    try {
      const guardado = localStorage.getItem('poliservicios_ultima_eleccion')
      if (guardado === 'buscar' || guardado === 'ofrecer') {
        setEleccion(guardado)
      }
    } catch {
      // Ignorar errores (privado, lleno, etc.)
    }
  }, [])

  const manejarEleccion = (opcion: 'buscar' | 'ofrecer') => {
    setEleccion(opcion)
    try {
      localStorage.setItem('poliservicios_ultima_eleccion', opcion)
    } catch {
      // Ignorar
    }
  }

  return (
    <div className="mt-8 flex flex-col sm:flex-row items-center justify-center gap-4" role="group" aria-labelledby="doble-puerta-label">
      <span id="doble-puerta-label" className="sr-only">
        Elegí qué querés hacer
      </span>

      <Link
        href="/buscar"
        onClick={() => manejarEleccion('buscar')}
        className={`
          flex-1 min-h-[56px] max-w-[280px] flex items-center justify-center gap-2
          rounded-full bg-white text-ink font-bold text-lg
          shadow-lg hover:bg-surface transition-all duration-200
          focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-noa-blue/40 focus-visible:ring-offset-2
          ${eleccion === 'buscar' ? 'ring-2 ring-noa-blue ring-offset-2' : ''}
        `}
        onKeyDown={(e) => {
          if (e.key === 'Enter' || e.key === ' ') {
            e.preventDefault()
            manejarEleccion('buscar')
          }
        }}
      >
        <Search className="h-5 w-5" aria-hidden="true" />
        Busco un profesional
      </Link>

      <Link
        href="/publica-tu-servicio"
        onClick={() => manejarEleccion('ofrecer')}
        className={`
          flex-1 min-h-[56px] max-w-[280px] flex items-center justify-center gap-2
          rounded-full bg-noa-blue text-white font-bold text-lg
          shadow-lg hover:bg-noa-blue/90 transition-all duration-200
          focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-noa-blue/40 focus-visible:ring-offset-2
          ${eleccion === 'ofrecer' ? 'ring-2 ring-white ring-offset-2 ring-offset-noa-blue' : ''}
        `}
        onKeyDown={(e) => {
          if (e.key === 'Enter' || e.key === ' ') {
            e.preventDefault()
            manejarEleccion('ofrecer')
          }
        }}
      >
        <Briefcase className="h-5 w-5" aria-hidden="true" />
        Ofrezco un servicio
      </Link>
    </div>
  )
}