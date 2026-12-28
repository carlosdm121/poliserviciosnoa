'use client'

import { useEffect } from 'react'

import { guardarVistos, leerVistos, registrarVisto, type PerfilPersonal } from '@/lib/personal'

/** Registra el perfil en "vistos recientemente" del navegador. Sin UI. */
export function RegistrarVisto({ perfil }: { perfil: PerfilPersonal }): null {
  const { slug } = perfil

  useEffect(() => {
    guardarVistos(registrarVisto(leerVistos(), perfil))
    // Solo importa el slug: el snapshot viaja en el primer registro.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [slug])

  return null
}
