'use client'

import { useEffect, useRef, useState, type ReactNode } from 'react'

import { aperturaCorreo, urlAbrirCorreo, type AperturaCorreo } from '@/lib/correo'

/** Tiempo que se le da a la app antes de caer al webmail. */
const ESPERA_APP_MS = 2000

type Props = {
  email: string
  className?: string
  children: ReactNode
}

/**
 * Enlace que intenta abrir la app de correo y, si no está, va al webmail.
 *
 * El `href` del servidor es el webmail: funciona sin JavaScript. Al hidratar,
 * en un celular conocido se reemplaza por el esquema de la app. En iOS no hay
 * forma de saber si el esquema abrió, así que un temporizador cae al respaldo
 * si la página sigue visible.
 */
export function AbrirCorreo({ email, className, children }: Props): React.ReactElement {
  const [apertura, setApertura] = useState<AperturaCorreo | null>(null)
  const temporizador = useRef<ReturnType<typeof setTimeout> | null>(null)

  useEffect(() => {
    setApertura(aperturaCorreo(email, navigator.userAgent))

    return () => {
      if (temporizador.current) clearTimeout(temporizador.current)
    }
  }, [email])

  function alTocar(): void {
    if (!apertura?.intentaApp) return

    temporizador.current = setTimeout(() => {
      if (document.visibilityState === 'visible') {
        window.location.href = apertura.respaldo
      }
    }, ESPERA_APP_MS)
  }

  return (
    <a href={apertura?.href ?? urlAbrirCorreo(email)} onClick={alTocar} className={className}>
      {children}
    </a>
  )
}
