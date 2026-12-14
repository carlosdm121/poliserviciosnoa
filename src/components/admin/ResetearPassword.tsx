'use client'

import { useState, useTransition } from 'react'

import { adminRestablecerPassword } from '@/app/actions/admin'
import { Button } from '@/components/ui/Button'
import type { PasswordRestablecida } from '@/services/admin-password'

/**
 * Genera una clave temporal para quien escribió por WhatsApp.
 *
 * La clave se muestra una sola vez: no queda guardada en claro ni se puede
 * volver a consultar. El administrador la copia y se la pasa a la persona.
 */
export function ResetearPassword(): React.ReactElement {
  const [pendiente, iniciarTransicion] = useTransition()
  const [error, setError] = useState<string | null>(null)
  const [resultado, setResultado] = useState<PasswordRestablecida | null>(null)

  function manejarEnvio(evento: React.FormEvent<HTMLFormElement>): void {
    evento.preventDefault()
    const formulario = evento.currentTarget
    const datos = new FormData(formulario)

    setError(null)
    setResultado(null)

    iniciarTransicion(async () => {
      try {
        const respuesta = await adminRestablecerPassword(datos)

        if (!respuesta.ok) {
          setError(respuesta.error)
          return
        }

        setResultado(respuesta.data)
        formulario.reset()
      } catch {
        setError('No pudimos restablecer la contraseña. Probá de nuevo.')
      }
    })
  }

  return (
    <section className="tarjeta p-4">
      <h2 className="font-black uppercase">Restablecer contraseña</h2>
      <p className="mt-1 text-sm text-muted">
        Para quien olvidó su clave y escribió por WhatsApp. Se genera una temporal, se cierran sus
        sesiones abiertas y se la pasás vos. Sirve para profesionales y clientes.
      </p>

      <form onSubmit={manejarEnvio} className="mt-3 flex flex-wrap items-end gap-2">
        <label className="min-w-60 flex-1">
          <span className="mb-1 block text-sm font-bold uppercase">Email de la cuenta</span>
          <input
            name="email"
            type="email"
            required
            autoComplete="off"
            className="campo"
            placeholder="persona@email.com"
          />
        </label>
        <Button type="submit" variante="primary" cargando={pendiente} textoCargando="Generando...">
          Generar clave nueva
        </Button>
      </form>

      {error && (
        <p role="alert" className="error mt-3">
          {error}
        </p>
      )}

      {resultado && (
        <div className="mt-3 border-[3px] border-ink p-3">
          <p className="font-bold">
            Clave nueva para {resultado.name ?? resultado.email}{' '}
            <span className="font-normal text-muted">({resultado.email})</span>
          </p>
          <input
            readOnly
            value={resultado.password}
            aria-label="Contraseña temporal"
            className="campo mt-2 font-mono"
            onFocus={(evento) => evento.currentTarget.select()}
            onClick={(evento) => evento.currentTarget.select()}
          />
          <p className="mt-2 text-sm text-muted">
            Copiala ahora: no se vuelve a mostrar. La persona puede cambiarla desde su perfil.
          </p>
          {resultado.whatsapp && (
            <a
              href={`https://wa.me/${resultado.whatsapp.replace(/\D/g, '')}`}
              target="_blank"
              rel="noopener noreferrer"
              className="mt-2 inline-block font-bold underline"
            >
              Abrir el WhatsApp de {resultado.name ?? resultado.email}
            </a>
          )}
        </div>
      )}
    </section>
  )
}
