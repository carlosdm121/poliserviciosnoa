'use client'

import { useEffect, useRef } from 'react'
import { cn } from '@/lib/cn'
import { anunciosHabilitados, SLOTS_ANUNCIOS, slotConfigurado } from '@/lib/anuncios'

type SlotNombre = keyof typeof SLOTS_ANUNCIOS

interface BloqueAnuncioProps {
  /** Nombre del slot (debe coincidir con las claves de SLOTS_ANUNCIOS) */
  slot: SlotNombre
  /** Clases adicionales para el contenedor */
  className?: string
}

/**
 * Componente de bloque de anuncio AdSense.
 *
 * - No renderiza nada si los anuncios están apagados o el slot no tiene ID.
 * - Reserva altura mínima (280px móvil) para evitar CLS.
 * - Lleva la leyenda "Publicidad" encima.
 * - Usa `ins.adsbygoogle` con `data-ad-client` y `data-ad-slot`.
 */
export function BloqueAnuncio({ slot, className }: BloqueAnuncioProps): React.ReactElement | null {
  const contenedorRef = useRef<HTMLDivElement>(null)

  // Hooks siempre al principio — sin returns condicionales antes
  const habilitado = anunciosHabilitados() && slotConfigurado(slot)

  useEffect(() => {
    // Solo ejecutar si habilitado
    if (!habilitado) return

    const contenedor = contenedorRef.current
    if (!contenedor) return

    // Buscar o crear el elemento <ins>
    let ins = contenedor.querySelector('ins.adsbygoogle') as HTMLElement | null
    if (!ins) {
      ins = document.createElement('ins')
      ins.className = 'adsbygoogle'
      ins.style.display = 'block'
      ins.dataset.adClient = process.env.NEXT_PUBLIC_ADSENSE_CLIENT ?? ''
      ins.dataset.adSlot = SLOTS_ANUNCIOS[slot]
      ins.dataset.adFormat = 'auto'
      ins.dataset.fullWidthResponsive = 'true'
      contenedor.appendChild(ins)
    }

    // Pedir al script de AdSense que cargue el anuncio. El array se crea acá
    // si el script todavía no cargó: AdSense lo procesa al inicializarse.
    const win = window as Window & { adsbygoogle?: unknown[] }
    try {
      win.adsbygoogle = win.adsbygoogle || []
      win.adsbygoogle.push({})
    } catch {
      // Silenciar errores de push duplicado
    }

    // Limpieza: no quitamos el ins para que AdSense pueda reusarlo
  }, [slot, habilitado])

  // Render condicional después de los hooks
  if (!habilitado) {
    return null
  }

  return (
    <div
      className={cn('w-full', className)}
      role="complementary"
      aria-label="Publicidad"
    >
      {/* Leyenda "Publicidad" */}
      <p className="text-[10px] font-semibold uppercase tracking-wider text-muted text-center mb-2">
        Publicidad
      </p>

      {/* Contenedor del anuncio — altura mínima para evitar CLS */}
      <div
        ref={contenedorRef}
        className="min-h-[280px] sm:min-h-[180px] w-full"
      />
    </div>
  )
}