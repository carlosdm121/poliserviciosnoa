'use client'

import { getSession, signIn } from 'next-auth/react'
import { useSearchParams } from 'next/navigation'
import { useState, useTransition } from 'react'
import Link from 'next/link'

import { BotonGoogle } from '@/components/auth/BotonGoogle'
import { Button } from '@/components/ui/Button'
import { Input } from '@/components/ui/Input'
import { rutaPorRol, enlaceRecuperacionPassword } from '@/lib/constantes'

/** Mensaje legible para los errores que devuelve el callback de Google. */
export function mensajeErrorOAuth(error: string | null): string | null {
  if (!error) return null
  if (error === 'AccessDenied') {
    return 'No pudimos vincular tu cuenta de Google. Si ya tenés una cuenta, entrá con tu email y contraseña o verificá tu email primero.'
  }
  if (error === 'OAuthAccountNotLinked') {
    return 'Ese email ya está en otra cuenta. Entrá con tu email y contraseña.'
  }
  return 'No pudimos entrar con Google. Probá de nuevo.'
}

/** El panel de destino depende del rol: `/panel` es solo para profesionales. */
async function destinoPorRol(): Promise<string> {
  const sesion = await getSession()
  return rutaPorRol(sesion?.user?.role)
}

/**
 * Formulario de login.
 *
 * Usa `signIn` de next-auth: se encarga del token CSRF que el endpoint de
 * credenciales exige. Un POST directo sin ese token es rechazado.
 */
export function FormularioLogin({
  googleHabilitado = false,
}: {
  googleHabilitado?: boolean
}): React.ReactElement {
  const parametros = useSearchParams()
  const callbackUrl = parametros.get('callbackUrl')
  const emailDesdeRegistro = parametros.get('email') ?? ''
  const registroOk = parametros.get('registro') === 'ok'
  const mensajeOAuth = mensajeErrorOAuth(parametros.get('error'))

  const [error, setError] = useState<string | null>(null)
  const [estaProcesando, iniciarTransicion] = useTransition()

  async function manejarEnvio(evento: React.FormEvent<HTMLFormElement>): Promise<void> {
    evento.preventDefault()
    setError(null)

    const datos = new FormData(evento.currentTarget)
    const email = String(datos.get('email') ?? '')
    const password = String(datos.get('password') ?? '')

    iniciarTransicion(async () => {
      try {
        const resultado = await signIn('credentials', {
          redirect: false,
          email,
          password,
          ...(callbackUrl ? { callbackUrl } : {}),
        })

        if (!resultado || resultado.error) {
          setError(
            resultado?.status === 429
              ? 'Demasiados intentos. Esperá unos minutos y probá de nuevo.'
              : 'No pudimos entrar. Revisá tu email y contraseña.',
          )
          return
        }

        // `resultado.url` ya pasó por la validación de NextAuth. No se usa el
        // callbackUrl crudo del query, que permitiría un redirect externo.
        window.location.href = callbackUrl
          ? (resultado.url ?? '/panel')
          : await destinoPorRol()
      } catch {
        setError('No pudimos conectar con el servidor. Probá de nuevo.')
      }
    })
  }

  return (
    <form method="post" onSubmit={manejarEnvio} noValidate className="space-y-6">      {registroOk && (
        <p role="status" className="exito">
          Cuenta creada. Ya podés entrar con tu contraseña.
        </p>
      )}
      {(error ?? mensajeOAuth) && (
        <p role="alert" className="error">
          {error ?? mensajeOAuth}
        </p>
      )}

      {googleHabilitado && (
        <div className="space-y-4">
          <BotonGoogle callbackUrl={callbackUrl ?? '/login'} />
          <p className="text-center text-sm text-muted">o entrá con tu email y contraseña</p>
        </div>
      )}

      <Input
        label="Email"
        name="email"
        type="email"
        autoComplete="email"
        required
        defaultValue={emailDesdeRegistro}
      />

      <Input
        label="Contraseña"
        name="password"
        type="password"
        autoComplete="current-password"
        required
      />

      <Button
        type="submit"
        variante="primary"
        cargando={estaProcesando}
        textoCargando="Entrando..."
        className="w-full"
      >
        Entrar
      </Button>

      <div className="space-y-2 border-t border-line pt-6 text-sm">
        <p>
          ¿Olvidaste tu contraseña?{' '}
          <a
            href={enlaceRecuperacionPassword()}
            target="_blank"
            rel="noopener noreferrer"
            className="font-bold underline"
          >
            Escribinos por WhatsApp
          </a>{' '}
          y te damos una nueva.
        </p>
        <p>
          ¿Problemas para entrar?{' '}
          <Link href="/soporte" className="font-bold underline">
            Escribinos
          </Link>
          .
        </p>
      </div>
    </form>
  )
}