'use client'

import { useEffect, useState } from 'react'

import { Heart } from 'lucide-react'

import { cn } from '@/lib/cn'
import {
  alternarFavorito,
  guardarFavoritos,
  leerFavoritos,
  type PerfilPersonal,
} from '@/lib/personal'

/**
 * Favorito local (solo navegador). Visible únicamente en PC (≥1024px):
 * el monotema responsive ya quedó definido en la home móvil.
 */
export function BotonFavorito({
  perfil,
  className,
}: {
  perfil: PerfilPersonal
  className?: string
}): React.ReactElement {
  const [favorito, setFavorito] = useState(false)

  useEffect(() => {
    setFavorito(leerFavoritos().some((item) => item.slug === perfil.slug))
  }, [perfil.slug])

  function alternar(): void {
    const siguiente = alternarFavorito(leerFavoritos(), perfil)
    guardarFavoritos(siguiente)
    setFavorito(siguiente.some((item) => item.slug === perfil.slug))
  }

  return (
    <button
      type="button"
      onClick={alternar}
      aria-pressed={favorito}
      aria-label={
        favorito
          ? `Quitar a ${perfil.name} de favoritos`
          : `Guardar a ${perfil.name} en favoritos`
      }
      title={favorito ? 'Quitar de favoritos' : 'Guardar en favoritos'}
      className={cn(
        'hidden min-h-[44px] min-w-[44px] items-center justify-center rounded-full border border-line bg-paper transition-colors hover:border-noa-blue/40 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-noa-blue/40 lg:inline-flex',
        favorito ? 'text-rose-500' : 'text-ink',
        className,
      )}
    >
      <Heart
        aria-hidden="true"
        className="h-5 w-5"
        fill={favorito ? 'currentColor' : 'none'}
        strokeWidth={2}
      />
    </button>
  )
}
