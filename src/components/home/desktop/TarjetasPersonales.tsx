'use client'

import { useEffect, useState } from 'react'

import Image from 'next/image'
import Link from 'next/link'

import { cn } from '@/lib/cn'
import { leerFavoritos, leerVistos, type PerfilPersonal } from '@/lib/personal'
import type { PerfilResultadoBusqueda } from '@/server/search'

type Datos = { favoritos: PerfilPersonal[]; vistos: PerfilPersonal[] }

function MiniCard({
  titulo,
  perfil,
}: {
  titulo: string
  perfil: { slug: string; name: string; meta: string; imageUrl: string | null }
}): React.ReactElement {
  return (
    <Link
      href={`/${perfil.slug}`}
      className="group rounded-card border border-line-card bg-paper p-4 shadow-suave transition-colors hover:border-noa-blue/40 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-noa-blue/40"
    >
      <p className="text-sm font-bold text-muted">{titulo}</p>
      <div className="relative mt-3 aspect-[16/8] w-full overflow-hidden rounded-xl bg-[#EAF2FF]">
        {perfil.imageUrl ? (
          <Image
            src={perfil.imageUrl}
            alt=""
            fill
            sizes="360px"
            className="object-cover transition-transform duration-300 group-hover:scale-[1.03]"
          />
        ) : (
          <span className="flex h-full w-full items-center justify-center font-display text-4xl font-extrabold text-noa-brand">
            {perfil.name.trim().charAt(0).toUpperCase()}
          </span>
        )}
      </div>
      <p className="mt-3 line-clamp-1 font-bold text-ink group-hover:text-noa-brand">{perfil.name}</p>
      {perfil.meta && <p className="line-clamp-1 text-sm text-muted">{perfil.meta}</p>}
    </Link>
  )
}

function desdeSnapshot(perfil: PerfilPersonal) {
  return {
    slug: perfil.slug,
    name: perfil.name,
    meta: [perfil.category, perfil.city].filter(Boolean).join(' · '),
    imageUrl: perfil.imageUrl,
  }
}

function desdePool(perfil: PerfilResultadoBusqueda) {
  return {
    slug: perfil.slug,
    name: perfil.name,
    meta: [perfil.primaryCategory, perfil.baseCity].filter(Boolean).join(' · '),
    imageUrl: perfil.image?.url ?? perfil.avatarUrl ?? perfil.logoUrl,
  }
}

/**
 * Tarjetas personales sobre el banner. Sin favoritos ni vistos en este
 * navegador (usuario nuevo) no renderiza nada.
 */
export function TarjetasPersonales({
  perfiles,
}: {
  perfiles: readonly PerfilResultadoBusqueda[]
}): React.ReactElement | null {
  const [datos, setDatos] = useState<Datos | null>(null)

  useEffect(() => {
    setDatos({ favoritos: leerFavoritos(), vistos: leerVistos() })
  }, [])

  if (!datos) return null
  const { favoritos, vistos } = datos
  if (favoritos.length === 0 && vistos.length === 0) return null

  const slugsVistos = new Set(vistos.map((visto) => visto.slug))
  const slugsFavoritos = new Set(favoritos.map((favorito) => favorito.slug))
  const mejorValorados = perfiles.filter((perfil) => perfil.heartsCount > 0)
  const sugeridos = (mejorValorados.length > 0 ? mejorValorados : [...perfiles])
    .filter((perfil) => !slugsVistos.has(perfil.slug) && !slugsFavoritos.has(perfil.slug))
    .slice(0, 3)

  return (
    <section
      aria-label="Tu actividad"
      className={cn(
        'relative z-10 -mt-16 grid gap-4',
        favoritos[0] && vistos[0] && sugeridos.length > 0 ? 'lg:grid-cols-3' : 'lg:grid-cols-2',
      )}
    >
      {favoritos[0] && <MiniCard titulo="Tu favorito" perfil={desdeSnapshot(favoritos[0])} />}
      {sugeridos[0] && <MiniCard titulo="Te puede interesar" perfil={desdePool(sugeridos[0])} />}
      {vistos[0] && <MiniCard titulo="Visto recientemente" perfil={desdeSnapshot(vistos[0])} />}
    </section>
  )
}
