import Image from 'next/image'

import { MapPin, Star } from 'lucide-react'

import { BotonFavorito } from '@/components/favoritos/BotonFavorito'
import { ButtonLink, clasesBoton } from '@/components/ui/Button'
import { Card } from '@/components/ui/Card'
import type { PerfilDestacado } from '@/services/destacados'

/** Tarjeta de destacado para PC: foto del trabajo, rubro, zona y WhatsApp. */
export function TarjetaDestacadoDesktop({
  perfil,
}: {
  perfil: PerfilDestacado
}): React.ReactElement {
  const imagen = perfil.image?.url ?? perfil.logoUrl
  const inicial = perfil.name.trim().charAt(0).toUpperCase() || '?'

  return (
    <Card as="article" className="flex h-full flex-col overflow-hidden hover:border-noa-blue/50">
      <div className="relative aspect-[4/3] w-full overflow-hidden bg-[#EAF2FF]">
        {imagen ? (
          <Image
            src={imagen}
            alt={`Foto de ${perfil.name}`}
            fill
            sizes="(min-width: 1280px) 240px, 200px"
            className="object-contain"
          />
        ) : (
          <span className="flex h-full w-full items-center justify-center bg-gradient-to-br from-noa-blue to-noa-deep font-display text-5xl font-extrabold text-white">
            {inicial}
          </span>
        )}
        <span className="absolute left-3 top-3 inline-flex items-center gap-1 rounded-full bg-noa-brand px-2.5 py-1 text-[11px] font-extrabold uppercase tracking-wide text-white">
          <Star className="h-3 w-3" aria-hidden="true" fill="currentColor" />
          Destacado
        </span>
      </div>

      <div className="flex flex-1 flex-col gap-2 p-4">
        <div className="flex items-start justify-between gap-2">
          <h3 className="min-w-0 font-display text-lg font-extrabold leading-tight text-ink line-clamp-2">
            {perfil.name}
          </h3>
          <BotonFavorito
            perfil={{
              slug: perfil.slug,
              name: perfil.name,
              category: perfil.primaryCategory,
              city: perfil.baseCity?.name ?? null,
              imageUrl: imagen,
            }}
          />
        </div>
        {perfil.tradeName && <p className="line-clamp-1 text-xs text-muted">{perfil.tradeName}</p>}
        <p className="text-sm font-semibold text-noa-brand">{perfil.primaryCategory}</p>
        {perfil.baseCity && (
          <p className="flex items-center gap-1 text-sm text-muted">
            <MapPin className="h-4 w-4 shrink-0 text-noa-blue" aria-hidden="true" />
            {perfil.baseCity.name}
          </p>
        )}

        <div className="mt-auto space-y-2 border-t border-line pt-3">
          <a
            href={`/api/contacto/${perfil.slug}`}
            target="_blank"
            rel="noopener noreferrer"
            aria-label={`Escribirle a ${perfil.name} por WhatsApp`}
            className={clasesBoton('whatsapp', 'w-full')}
          >
            Escribir por WhatsApp
          </a>
          <ButtonLink href={`/${perfil.slug}`} variante="secondary" className="w-full">
            Ver perfil
          </ButtonLink>
        </div>
      </div>

    </Card>
  )
}
