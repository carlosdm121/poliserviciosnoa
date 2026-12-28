'use client'

import { useEffect, useState } from 'react'

import Link from 'next/link'

import { leerVistos } from '@/lib/personal'
import { ProfessionalCard } from '@/components/profesionales/ProfessionalCard'
import type { PerfilResultadoBusqueda } from '@/server/search'

/**
 * "Inspirado en lo último que viste": profesionales del pool con el mismo
 * rubro primario que el último perfil visto en este navegador. Sin historial
 * o sin coincidencias, no renderiza.
 */
export function InspiradoDesktop({
  perfiles,
}: {
  perfiles: readonly PerfilResultadoBusqueda[]
}): React.ReactElement | null {
  const [rubro, setRubro] = useState<string | null>(null)
  const [cargado, setCargado] = useState(false)

  useEffect(() => {
    const vistos = leerVistos()
    setRubro(vistos[0]?.category || null)
    setCargado(true)
  }, [])

  if (!cargado || !rubro) return null

  const sugeridos = perfiles
    .filter((perfil) => perfil.primaryCategory === rubro)
    .slice(0, 4)
  if (sugeridos.length === 0) return null

  return (
    <section aria-labelledby="inspirado-titulo" className="mt-14">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h2 id="inspirado-titulo" className="font-display text-title font-extrabold tracking-tight text-ink">
            Inspirado en lo último que viste
          </h2>
          <p className="mt-1 text-sm text-muted">Más {rubro} como el último que miraste.</p>
        </div>
        <Link
          href={`/buscar?q=${encodeURIComponent(rubro)}`}
          className="inline-flex min-h-[44px] items-center text-sm font-bold text-noa-brand hover:text-noa-deep focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-noa-blue/40"
        >
          Ver más
        </Link>
      </div>
      <div className="mt-6 grid gap-4 lg:grid-cols-4">
        {sugeridos.map((perfil) => (
          <ProfessionalCard key={perfil.id} profile={perfil} logueado={false} mostrarFavorito />
        ))}
      </div>
    </section>
  )
}
