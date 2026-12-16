'use client'

import { signIn } from 'next-auth/react'
import { useState } from 'react'

import { Button } from '@/components/ui/Button'

/** Logo de Google en SVG, con los colores oficiales. */
export function IconoGoogle({
  className = 'h-5 w-5',
}: {
  className?: string
}): React.ReactElement {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true" className={className}>
      <path
        fill="#4285F4"
        d="M23.49 12.27c0-.79-.07-1.54-.19-2.27H12v4.51h6.47a5.54 5.54 0 0 1-2.4 3.58v2.96h3.86c2.26-2.08 3.56-5.15 3.56-8.78z"
      />
      <path
        fill="#34A853"
        d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.86-2.96c-1.08.72-2.45 1.16-4.07 1.16-3.13 0-5.78-2.11-6.73-4.96H1.29v3.09C3.26 21.3 7.31 24 12 24z"
      />
      <path
        fill="#FBBC05"
        d="M5.27 14.33A7.2 7.2 0 0 1 4.89 12c0-.81.14-1.6.38-2.33V6.58H1.29A11.99 11.99 0 0 0 0 12c0 1.94.46 3.77 1.29 5.42l3.98-3.09z"
      />
      <path
        fill="#EA4335"
        d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.31 0 3.26 2.7 1.29 6.58l3.98 3.09C6.22 6.86 8.87 4.75 12 4.75z"
      />
    </svg>
  )
}

/** Botón de ingreso con Google. Solo se renderiza si hay credenciales. */
export function BotonGoogle({
  callbackUrl,
  className = 'w-full',
}: {
  callbackUrl: string
  className?: string
}): React.ReactElement {
  const [cargando, setCargando] = useState(false)

  function continuar(): void {
    setCargando(true)
    void signIn('google', { callbackUrl }).catch(() => setCargando(false))
  }

  return (
    <Button
      variante="secondary"
      onClick={continuar}
      cargando={cargando}
      textoCargando="Conectando con Google…"
      className={className}
    >
      <span className="inline-flex items-center justify-center gap-2">
        <IconoGoogle />
        Continuar con Google
      </span>
    </Button>
  )
}
