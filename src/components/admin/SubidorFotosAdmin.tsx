'use client'

import Image from 'next/image'
import { useRef, useState } from 'react'

import { Button } from '@/components/ui/Button'
import {
  BYTES_MAXIMOS,
  LIMITE_IMAGENES,
  comprimirEnCliente,
  esFormatoPermitido,
} from '@/lib/imagen'
import { cn } from '@/lib/cn'
import type { ImagenGaleria } from '@/schemas/galeria'
import type { UsoImagenPerfil } from '@/services/galeria'

type Props = {
  profileId: string
  imagenesIniciales?: ImagenGaleria[]
  publicadoInicial?: boolean
  bannerImageId?: string | null
  cardImageId?: string | null
}

type Subida = { nombre: string; progreso: number }

/**
 * Fotos del espacio recién creado por el admin.
 *
 * Sube de a una contra `/api/admin/galeria`, que firma la subida en el
 * servidor y registra la imagen con las mismas validaciones que la galería
 * del panel. Al terminar cada foto, la respuesta dice si el perfil ya quedó
 * publicado.
 */
export function SubidorFotosAdmin({
  profileId,
  imagenesIniciales,
  publicadoInicial,
  bannerImageId: bannerInicial,
  cardImageId: tarjetaInicial,
}: Props): React.ReactElement {
  const [imagenes, setImagenes] = useState<ImagenGaleria[]>(imagenesIniciales ?? [])
  const [subida, setSubida] = useState<Subida | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [borrando, setBorrando] = useState<string | null>(null)
  const [publicado, setPublicado] = useState(publicadoInicial ?? false)
  const [bannerImageId, setBannerImageId] = useState<string | null>(bannerInicial ?? null)
  const [cardImageId, setCardImageId] = useState<string | null>(tarjetaInicial ?? null)
  const [eligiendo, setEligiendo] = useState<{ id: string; uso: UsoImagenPerfil } | null>(null)

  const inputRef = useRef<HTMLInputElement>(null)
  const lleno = imagenes.length >= LIMITE_IMAGENES
  const quedan = LIMITE_IMAGENES - imagenes.length

  async function alElegir(evento: React.ChangeEvent<HTMLInputElement>): Promise<void> {
    const archivos = Array.from(evento.target.files ?? [])
    evento.target.value = ''

    if (archivos.length === 0) return

    setError(null)

    for (const archivo of archivos.slice(0, quedan)) {
      if (!esFormatoPermitido(archivo.type)) {
        setError('Esa foto no sirve. Subí un JPG, un PNG o un WebP.')
        break
      }

      const comprimido = await comprimirEnCliente(archivo)

      if (comprimido.size > BYTES_MAXIMOS) {
        setError('Esa foto pesa demasiado. Bajala a 5 MB o menos.')
        break
      }

      const subidaOk = await subir(comprimido)

      if (!subidaOk) break
    }
  }

  function subir(archivo: File): Promise<boolean> {
    setSubida({ nombre: archivo.name, progreso: 0 })

    return new Promise((resolve) => {
      const formData = new FormData()
      formData.append('profileId', profileId)
      formData.append('file', archivo)

      const xhr = new XMLHttpRequest()
      xhr.open('POST', '/api/admin/galeria')
      xhr.withCredentials = true
      xhr.timeout = 120000

      xhr.upload.onprogress = (evento) => {
        if (evento.lengthComputable && evento.total > 0) {
          setSubida({
            nombre: archivo.name,
            progreso: Math.round((evento.loaded / evento.total) * 100),
          })
        }
      }

      xhr.onload = () => {
        setSubida(null)

        if (xhr.status < 200 || xhr.status >= 300) {
          let mensaje = 'No pudimos subir la foto. Probá de nuevo.'

          try {
            const cuerpo = JSON.parse(xhr.responseText) as { error?: string }
            if (cuerpo.error) mensaje = cuerpo.error
          } catch {
            // Respuesta sin JSON: queda el mensaje genérico.
          }

          setError(mensaje)
          resolve(false)
          return
        }

        try {
          const respuesta = JSON.parse(xhr.responseText) as {
            imagen: ImagenGaleria
            publicado: boolean
          }

          setImagenes((previas) => [...previas, respuesta.imagen])
          setPublicado(respuesta.publicado)
          resolve(true)
        } catch {
          setError('La subida terminó pero no pudimos leer la respuesta. Probá de nuevo.')
          resolve(false)
        }
      }

      xhr.ontimeout = () => {
        setSubida(null)
        setError('La subida tardó demasiado. Probá de nuevo con una conexión más estable.')
        resolve(false)
      }

      xhr.onerror = () => {
        setSubida(null)
        setError('Se cortó la conexión al subir la foto. Probá de nuevo.')
        resolve(false)
      }

      xhr.send(formData)
    })
  }

  async function alBorrar(id: string): Promise<void> {
    if (!confirm('¿Borrar esta foto?')) return

    setBorrando(id)
    setError(null)

    try {
      const respuesta = await fetch('/api/admin/galeria', {
        method: 'DELETE',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ profileId, imageId: id }),
      })
      const cuerpo = (await respuesta.json()) as { error?: string; publicado?: boolean }

      if (!respuesta.ok) {
        setError(cuerpo.error ?? 'No pudimos borrar la foto. Probá de nuevo.')
        return
      }

      if (bannerImageId === id) setBannerImageId(null)
      if (cardImageId === id) setCardImageId(null)
      setImagenes((previas) => previas.filter((imagen) => imagen.id !== id))
      setPublicado(cuerpo.publicado === true)
    } catch {
      setError('No pudimos borrar la foto. Probá de nuevo.')
    } finally {
      setBorrando(null)
    }
  }

  /**
   * Elige o quita una foto como banner o como imagen de tarjeta.
   * Volver a tocar la opción activa la quita.
   */
  async function alElegirImagen(id: string, uso: UsoImagenPerfil): Promise<void> {
    const actual = uso === 'banner' ? bannerImageId : cardImageId
    const nuevo = actual === id ? null : id

    setEligiendo({ id, uso })
    setError(null)

    try {
      const respuesta = await fetch('/api/admin/galeria', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ profileId, imageId: nuevo, uso }),
      })
      const cuerpo = (await respuesta.json().catch(() => ({}))) as { error?: string }

      if (!respuesta.ok) {
        setError(cuerpo.error ?? 'No pudimos elegir esa foto. Probá de nuevo.')
        return
      }

      if (uso === 'banner') setBannerImageId(nuevo)
      else setCardImageId(nuevo)
    } catch {
      setError('No pudimos elegir esa foto. Probá de nuevo.')
    } finally {
      setEligiendo(null)
    }
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="text-sm font-semibold text-ink">
          Fotos: {imagenes.length}/{LIMITE_IMAGENES}
        </p>
        <span
          className={
            publicado
              ? 'etiqueta border-green-200 bg-green-50 text-green-700'
              : 'etiqueta border-amber-200 bg-amber-50 text-amber-700'
          }
        >
          {publicado ? 'Publicado' : 'No publicado'}
        </span>
      </div>

      <input
        ref={inputRef}
        type="file"
        accept="image/jpeg,image/png,image/webp"
        multiple
        className="sr-only"
        onChange={alElegir}
        disabled={lleno || subida !== null}
      />

      <Button
        type="button"
        variante="secondary"
        onClick={() => inputRef.current?.click()}
        disabled={lleno || subida !== null}
      >
        {lleno ? 'Ya tiene todas las fotos' : 'Subir fotos'}
      </Button>

      {subida && (
        <div>
          <p className="text-sm text-muted">
            Subiendo {subida.nombre}… {subida.progreso}%
          </p>
          <div className="mt-1 h-2 w-full overflow-hidden rounded-full bg-line-card">
            <div
              className="h-full rounded-full bg-noa-blue transition-[width]"
              style={{ width: `${subida.progreso}%` }}
            />
          </div>
        </div>
      )}

      {error && (
        <p className="error" role="alert">
          {error}
        </p>
      )}

      {imagenes.length > 0 && (
        <ul className="grid grid-cols-2 gap-3 sm:grid-cols-3">
          {imagenes.map((imagen) => (
            <li key={imagen.id} className="overflow-hidden rounded-xl border border-line-card">
              <Image
                src={imagen.url}
                alt="Foto del trabajo"
                width={imagen.width}
                height={imagen.height}
                className="h-28 w-full object-cover"
              />
              <div className="space-y-2 p-2">
                {!imagen.isHidden && (
                  <div className="flex flex-wrap gap-2">
                    <button
                      type="button"
                      onClick={() => void alElegirImagen(imagen.id, 'banner')}
                      aria-pressed={bannerImageId === imagen.id}
                      disabled={eligiendo !== null}
                      className={cn(
                        'min-h-[36px] border-2 px-2 text-xs font-bold uppercase disabled:opacity-50',
                        bannerImageId === imagen.id
                          ? 'border-ink bg-ink text-paper'
                          : 'border-line bg-paper text-ink hover:border-ink',
                      )}
                    >
                      {eligiendo?.id === imagen.id && eligiendo.uso === 'banner' ? '...' : 'Banner'}
                    </button>
                    <button
                      type="button"
                      onClick={() => void alElegirImagen(imagen.id, 'tarjeta')}
                      aria-pressed={cardImageId === imagen.id}
                      disabled={eligiendo !== null}
                      className={cn(
                        'min-h-[36px] border-2 px-2 text-xs font-bold uppercase disabled:opacity-50',
                        cardImageId === imagen.id
                          ? 'border-ink bg-ink text-paper'
                          : 'border-line bg-paper text-ink hover:border-ink',
                      )}
                    >
                      {eligiendo?.id === imagen.id && eligiendo.uso === 'tarjeta' ? '...' : 'Tarjeta'}
                    </button>
                  </div>
                )}
                <Button
                  type="button"
                  variante="ghost"
                  onClick={() => alBorrar(imagen.id)}
                  cargando={borrando === imagen.id}
                  className="min-h-[36px] w-full px-2 text-sm text-red-600 hover:bg-red-50"
                >
                  Borrar
                </Button>
              </div>
            </li>
          ))}
        </ul>
      )}

      {!publicado && imagenes.length === 0 && (
        <p className="text-sm text-muted">
          Con una foto y la descripción ya cargada, el perfil aparece en las búsquedas.
        </p>
      )}
    </div>
  )
}
