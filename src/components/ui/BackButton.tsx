'use client'

import { useRouter, usePathname } from 'next/navigation'
import { useEffect, useState } from 'react'

import { ChevronLeft } from 'lucide-react'

import { cn } from '@/lib/cn'

interface BackButtonProps {
  /** Fallback href si no hay historial. Por defecto '/' */
  fallbackHref?: string
  /** Texto del botón */
  texto?: string
  /** Clases adicionales */
  className?: string
}

/**
 * Botón "Volver" que usa el historial del navegador.
 * Si no hay historial (llegada directa), usa el fallbackHref.
 */
export function BackButton({
  fallbackHref = '/',
  texto = 'Volver',
  className,
}: BackButtonProps): JSX.Element {
  const router = useRouter()
  const pathname = usePathname()
  const [tieneHistorial, setTieneHistorial] = useState(false)

  // Detectar si hay historial para volver atrás
  useEffect(() => {
    // window.history.length > 1 significa que hay al menos una entrada anterior
    // (la actual cuenta como 1)
    setTieneHistorial(window.history.length > 1)
  }, [pathname])

  const handleClick = () => {
    if (tieneHistorial) {
      window.history.back()
    } else {
      router.push(fallbackHref)
    }
  }

  return (
    <button
      type="button"
      onClick={handleClick}
      className={cn(
        'inline-flex min-h-[48px] items-center gap-1.5 rounded-full border border-noa-blue/40 bg-noa-cyan/10 px-3 text-xs font-semibold text-noa-cyan transition-colors hover:border-noa-cyan/60 hover:bg-noa-cyan/15 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-noa-cyan/40 focus-visible:ring-offset-2',
        className
      )}
      aria-label="Volver a la página anterior"
    >
      <svg className="h-4 w-4 shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        <path d="M19 12H5M12 19l-7-7 7-7" />
      </svg>
      <span className="hidden sm:inline">{texto}</span>
    </button>
  )
}