'use client'

import { useEffect, useRef, useState } from 'react'
import { Bell, X } from 'lucide-react'

/**
 * Campana de la cabecera móvil. No existe un backend de notificaciones:
 * muestra un aviso claro de "Próximamente" en lugar de simular una función.
 */
export function CampanaMovil(): React.ReactElement {
  const [abierto, setAbierto] = useState(false)
  const contenedorRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    if (!abierto) return

    function alHacerClic(evento: MouseEvent): void {
      if (!contenedorRef.current?.contains(evento.target as Node)) setAbierto(false)
    }
    function alPresionarTecla(evento: KeyboardEvent): void {
      if (evento.key === 'Escape') setAbierto(false)
    }

    document.addEventListener('mousedown', alHacerClic)
    document.addEventListener('keydown', alPresionarTecla)
    return () => {
      document.removeEventListener('mousedown', alHacerClic)
      document.removeEventListener('keydown', alPresionarTecla)
    }
  }, [abierto])

  return (
    <div ref={contenedorRef} className="relative shrink-0">
      <button
        type="button"
        onClick={() => setAbierto((valor) => !valor)}
        aria-label="Notificaciones (próximamente)"
        aria-expanded={abierto}
        aria-controls="campana-movil-aviso"
        className="inline-flex h-11 w-11 items-center justify-center rounded-full bg-white/15 text-white transition-colors hover:bg-white/25 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white"
      >
        <Bell className="h-5 w-5" aria-hidden="true" />
      </button>

      {abierto && (
        <div
          id="campana-movil-aviso"
          role="status"
          className="absolute right-0 top-12 z-50 w-60 rounded-2xl border border-line-card bg-paper p-3 text-ink shadow-suave"
        >
          <div className="flex items-start justify-between gap-2">
            <div className="min-w-0">
              <p className="text-sm font-extrabold text-ink">Notificaciones</p>
              <p className="mt-1 text-xs leading-relaxed text-muted">
                Próximamente: pronto vas a poder recibir avisos de tus consultas.
              </p>
            </div>
            <button
              type="button"
              onClick={() => setAbierto(false)}
              aria-label="Cerrar notificaciones"
              className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-full text-muted transition-colors hover:bg-surface focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-noa-blue/40"
            >
              <X className="h-4 w-4" aria-hidden="true" />
            </button>
          </div>
        </div>
      )}
    </div>
  )
}
