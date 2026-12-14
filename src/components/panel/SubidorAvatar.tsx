'use client'

import Image from 'next/image'
import { useRef, useState } from 'react'

import { Button } from '@/components/ui/Button'
import { BYTES_MAXIMOS, comprimirEnCliente, esFormatoPermitido } from '@/lib/imagen'

type Props = {
  avatarUrlInicial: string | null
  nombre: string
}

/**
 * Foto de perfil dedicada.
 *
 * Usa la misma compresión y los mismos límites que la galería, pero sube por
 * su propia ruta: el avatar no ocupa un lugar de las 20 fotos ni publica el
 * perfil por sí solo.
 *
 * No recarga la página al terminar: la vista se actualiza con la respuesta del
 * POST. Recargarla volvía a pedir catálogo y perfil solo para cambiar la foto,
 * y cualquier falla de la base dejaba la pantalla de error sobre un guardado
 * que ya estaba bien.
 */
export function SubidorAvatar({ avatarUrlInicial, nombre }: Props): React.ReactElement {
  const inputRef = useRef<HTMLInputElement>(null)

  const [avatarUrl, setAvatarUrl] = useState(avatarUrlInicial)
  const [subiendo, setSubiendo] = useState(false)
  const [quitando, setQuitando] = useState(false)
  const [progreso, setProgreso] = useState(0)
  const [error, setError] = useState<string | null>(null)

  const inicial = nombre.trim().charAt(0).toUpperCase() || '?'

  function mensajeDeError(xhr: XMLHttpRequest): string {
    try {
      const cuerpo = JSON.parse(xhr.responseText) as { error?: string }
      if (cuerpo.error) return cuerpo.error
    } catch {
      // No es JSON: queda el mensaje genérico.
    }

    return 'No pudimos subir la foto. Probá de nuevo.'
  }

  async function alElegirArchivo(
    evento: React.ChangeEvent<HTMLInputElement>,
  ): Promise<void> {
    const archivo = evento.target.files?.[0]

    // Se limpia para poder elegir el mismo archivo después de quitarlo.
    evento.target.value = ''

    if (!archivo) return

    setError(null)

    if (!esFormatoPermitido(archivo.type)) {
      setError('Esa foto no sirve. Subí un JPG, un PNG o un WebP.')
      return
    }

    const comprimido = await comprimirEnCliente(archivo)

    if (comprimido.size > BYTES_MAXIMOS) {
      setError('Esa foto pesa demasiado. Bajala a 5 MB o menos.')
      return
    }

    setSubiendo(true)
    setProgreso(0)

    const formData = new FormData()
    formData.append('file', comprimido)

    const xhr = new XMLHttpRequest()

    xhr.open('POST', '/api/panel/avatar/subir')
    xhr.withCredentials = true
    xhr.timeout = 120000

    xhr.upload.onprogress = (evento) => {
      if (evento.lengthComputable && evento.total > 0) {
        setProgreso(Math.round((evento.loaded / evento.total) * 100))
      }
    }

    xhr.onload = () => {
      setSubiendo(false)

      if (xhr.status === 401) {
        setError('Tu sesión se cerró. Iniciá sesión de nuevo y probá.')
        return
      }

      if (xhr.status < 200 || xhr.status >= 300) {
        setError(mensajeDeError(xhr))
        return
      }

      try {
        const { url } = JSON.parse(xhr.responseText) as { url?: string }

        if (!url) {
          setError('La respuesta no trajo la foto. Probá de nuevo.')
          return
        }

        setAvatarUrl(url)
      } catch {
        setError('La respuesta no trajo la foto. Probá de nuevo.')
      }
    }

    xhr.ontimeout = () => {
      setSubiendo(false)
      setError('La subida tardó demasiado. Probá de nuevo.')
    }

    xhr.onerror = () => {
      setSubiendo(false)
      setError('Se cortó la conexión al subir la foto. Probá de nuevo.')
    }

    xhr.send(formData)
  }

  async function alQuitar(): Promise<void> {
    if (!confirm('¿Quitar tu foto de perfil?')) return

    setError(null)
    setQuitando(true)

    try {
      const respuesta = await fetch('/api/panel/avatar/subir', { method: 'DELETE' })

      if (!respuesta.ok) {
        const cuerpo = (await respuesta.json().catch(() => ({}))) as { error?: string }
        setError(cuerpo.error ?? 'No pudimos quitar la foto. Probá de nuevo.')
        return
      }

      setAvatarUrl(null)
    } catch {
      setError('Se cortó la conexión. Probá de nuevo.')
    } finally {
      setQuitando(false)
    }
  }

  return (
    <section className="tarjeta p-4 sm:p-5" aria-labelledby="titulo-foto-perfil">
      <div className="flex flex-wrap items-center gap-4">
        <div className="flex h-24 w-24 shrink-0 items-center justify-center overflow-hidden rounded-full border border-line bg-[#0B63E5]">
          {avatarUrl ? (
            <Image
              src={avatarUrl}
              alt={`Foto de perfil de ${nombre}`}
              width={96}
              height={96}
              className="h-full w-full object-cover"
            />
          ) : (
            <span
              aria-hidden="true"
              className="font-display text-3xl font-extrabold text-white"
            >
              {inicial}
            </span>
          )}
        </div>

        <div className="min-w-0 flex-1">
          <h2 id="titulo-foto-perfil" className="font-display text-lg font-extrabold">
            Foto de perfil
          </h2>
          <p className="mt-1 text-sm text-muted">
            Se ve en tu panel, en la búsqueda y en tu perfil público.
          </p>

          <div className="mt-3 flex flex-wrap gap-2">
            <input
              ref={inputRef}
              type="file"
              accept="image/jpeg,image/png,image/webp"
              className="hidden"
              onChange={(evento) => {
                void alElegirArchivo(evento)
              }}
            />

            <Button
              variante="primary"
              disabled={subiendo}
              cargando={subiendo}
              textoCargando="Subiendo..."
              onClick={() => inputRef.current?.click()}
            >
              {avatarUrl ? 'Cambiar foto' : 'Subir foto'}
            </Button>

            {avatarUrl && (
              <Button
                variante="secondary"
                disabled={subiendo || quitando}
                cargando={quitando}
                textoCargando="Quitando..."
                onClick={() => {
                  void alQuitar()
                }}
              >
                Quitar
              </Button>
            )}
          </div>
        </div>
      </div>

      {subiendo && (
        <div className="mt-4 space-y-2">
          <progress className="progreso" value={progreso} max={100}>
            {progreso}%
          </progress>
          <p className="text-sm text-muted">{progreso}%</p>
        </div>
      )}

      {error && <p className="error mt-4">{error}</p>}
    </section>
  )
}
