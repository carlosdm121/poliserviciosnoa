import Image from 'next/image'
import Link from 'next/link'
import { Heart, MapPin, MessageCircle, Star } from 'lucide-react'

import type { TarjetaProfesionalMovilData } from './seleccion'

/**
 * Tarjeta compacta para la grilla de dos columnas de la home móvil.
 * El bloque superior enlaza al perfil y el botón inferior abre WhatsApp.
 */
export function TarjetaProfesionalMovil({
  perfil,
}: {
  perfil: TarjetaProfesionalMovilData
}): React.ReactElement {
  const tituloId = `perfil-movil-${perfil.slug}`

  return (
    <article
      aria-labelledby={tituloId}
      className="mb-3 break-inside-avoid overflow-hidden rounded-2xl border border-line-card bg-paper shadow-card"
    >
      <Link
        href={`/${perfil.slug}`}
        className="block min-w-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-noa-blue/40"
      >
        <div className="relative aspect-[4/3] w-full overflow-hidden bg-[#EAF2FF]">
          {perfil.imagenUrl ? (
            <Image
              src={perfil.imagenUrl}
              alt={`Foto de ${perfil.nombre}`}
              fill
              sizes="(max-width: 767px) 45vw, 0px"
              className="object-cover"
            />
          ) : (
            <div
              className="flex h-full w-full items-center justify-center bg-gradient-to-br from-noa-blue to-noa-deep"
              aria-hidden="true"
            >
              <span className="font-display text-4xl font-extrabold uppercase text-white">
                {perfil.inicial}
              </span>
            </div>
          )}

          {perfil.destacado && (
            <span className="absolute left-2 top-2 inline-flex items-center gap-1 rounded-full bg-yellow-400 px-2 py-0.5 text-[10px] font-black text-noa-void shadow-sm">
              <Star className="h-2.5 w-2.5" aria-hidden="true" />
              Destacado
            </span>
          )}
        </div>

        <div className="min-w-0 px-3 pt-2.5">
          <h3
            id={tituloId}
            className="line-clamp-2 break-words font-display text-sm font-extrabold leading-tight text-ink"
          >
            {perfil.nombre}
          </h3>
          <p className="mt-1 line-clamp-1 break-words text-xs font-semibold text-noa-blue">
            {perfil.oficio}
          </p>
          {perfil.ubicacion && (
            <p className="mt-1 flex min-w-0 items-center gap-1 text-[11px] text-muted">
              <MapPin className="h-3 w-3 shrink-0" aria-hidden="true" />
              <span className="min-w-0 truncate">{perfil.ubicacion}</span>
            </p>
          )}
        </div>
      </Link>

      <div className="flex min-w-0 items-center gap-2 px-3 pb-3 pt-2">
        {perfil.corazones > 0 && (
          <span
            className="inline-flex shrink-0 items-center gap-1 text-[11px] font-semibold text-muted"
            aria-label={`${perfil.corazones} corazones`}
          >
            <Heart className="h-3.5 w-3.5 fill-rose-500 text-rose-500" aria-hidden="true" />
            {perfil.corazones}
          </span>
        )}
        <a
          href={`/api/contacto/${perfil.slug}`}
          target="_blank"
          rel="noopener noreferrer"
          aria-label={`Contactar a ${perfil.nombre} por WhatsApp`}
          className="inline-flex min-h-[44px] min-w-0 flex-1 items-center justify-center gap-1.5 rounded-full bg-whatsapp px-2.5 text-xs font-bold text-white transition-colors hover:bg-whatsapp-dark focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-whatsapp/50 focus-visible:ring-offset-2"
        >
          <MessageCircle className="h-4 w-4 shrink-0" aria-hidden="true" />
          <span className="truncate">WhatsApp</span>
        </a>
      </div>
    </article>
  )
}
