'use client'

import { ChevronLeft, ChevronRight, X } from 'lucide-react'
import Image from 'next/image'
import { useEffect, useRef, useState } from 'react'

import { IconButton } from '@/components/ui/IconButton'
import { urlSinRecorte } from '@/lib/imagen'

type Imagen = { id: string; url: string; width: number; height: number }

type Props = {
  imagenes: Imagen[]
  nombre: string
}

/**
 * Galería del perfil con lightbox.
 *
 * El lightbox es un componente cliente porque el perfil se renderiza en el
 * servidor y no tiene sentido mandar toda la página al navegador para abrir una
 * foto. Las miniaturas se piden transformadas a 600 px: la grilla del celular
 * no necesita la imagen de 1600 y en el interior los datos no sobran.
 *
 * Accesibilidad del diálogo: `aria-modal`, foco al botón de cerrar, Escape para
 * salir, flechas para navegar y devolución del foco al disparador. Sin eso, un
 * usuario de teclado que cierra el lightbox queda al principio del documento.
 */
export function GaleriaPerfil({ imagenes, nombre }: Props): React.ReactElement {
  const [indice, setIndice] = useState<number | null>(null)
  const cerrar = useRef<HTMLButtonElement | null>(null)
  const disparador = useRef<HTMLElement | null>(null)

  const abierta = indice !== null
  const inicial = nombre.trim().charAt(0).toUpperCase() || '?'

  useEffect(() => {
    if (!abierta) return

    const overflowPrevio = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    cerrar.current?.focus()

    return () => {
      document.body.style.overflow = overflowPrevio
      disparador.current?.focus()
    }
  }, [abierta])

  useEffect(() => {
    if (!abierta) return

    function alTeclear(evento: KeyboardEvent): void {
      if (evento.key === 'Escape') {
        evento.preventDefault()
        setIndice(null)
        return
      }

      if (evento.key === 'ArrowRight') {
        evento.preventDefault()
        setIndice((actual) =>
          actual === null ? actual : (actual + 1) % imagenes.length,
        )
        return
      }

      if (evento.key === 'ArrowLeft') {
        evento.preventDefault()
        setIndice((actual) =>
          actual === null ? actual : (actual - 1 + imagenes.length) % imagenes.length,
        )
      }
    }

    window.addEventListener('keydown', alTeclear)

    return () => window.removeEventListener('keydown', alTeclear)
  }, [abierta, imagenes.length])

  function abrir(posicion: number): void {
    disparador.current = document.activeElement as HTMLElement | null
    setIndice(posicion)
  }

  if (imagenes.length === 0) {
    return (
      <div
        aria-hidden="true"
        className="flex aspect-[4/3] w-full max-w-[480px] items-center justify-center overflow-hidden rounded-card bg-[#0B63E5] text-white"
      >
        <span className="font-display text-7xl font-extrabold uppercase">{inicial}</span>
      </div>
    )
  }

  const posicionActual = indice ?? 0
  const actual = indice === null ? null : imagenes[indice]
  const principal = imagenes[0]!
  const resto = imagenes.slice(1)

  return (
    <>
      {/* Foto principal: proporción real, sin recorte ni recorte circular. */}
      <div className="max-w-[480px] overflow-hidden rounded-card bg-[#EAF2FF]">
        <button
          type="button"
          onClick={() => abrir(0)}
          aria-label={`Ampliar foto 1 de ${imagenes.length}`}
          className="block w-full focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-noa-blue/40 focus-visible:ring-offset-2"
        >
          <Image
            src={urlSinRecorte(principal.url, 1200)}
            alt={`Trabajo 1 de ${nombre}`}
            width={principal.width}
            height={principal.height}
            sizes="(max-width: 768px) 100vw, 480px"
            className="block h-auto max-h-[75vh] w-full object-contain"
          />
        </button>
      </div>

      {resto.length > 0 && (
        <ul className="columns-1 gap-3 sm:columns-2">
          {resto.map((imagen, posicion) => (
            <li key={imagen.id} className="mb-3 break-inside-avoid">
              <button
                type="button"
                onClick={() => abrir(posicion + 1)}
                aria-label={`Ampliar foto ${posicion + 2} de ${imagenes.length}`}
                className="block w-full overflow-hidden rounded-card border border-line-card bg-[#EAF2FF] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-noa-blue/40 focus-visible:ring-offset-2"
              >
                <Image
                  src={urlSinRecorte(imagen.url, 600)}
                  alt={`Trabajo ${posicion + 2} de ${nombre}`}
                  width={imagen.width}
                  height={imagen.height}
                  sizes="(max-width: 640px) 100vw, 50vw"
                  className="block h-auto w-full object-contain"
                />
              </button>
            </li>
          ))}
        </ul>
      )}

      {actual && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={`Fotos de ${nombre}`}
          className="fixed inset-0 z-50 flex flex-col bg-ink text-paper"
        >
          <div className="flex items-center justify-between gap-3 border-b border-line bg-noa-void px-3 py-2">
            <p className="font-mono text-sm" aria-live="polite">
              {posicionActual + 1} / {imagenes.length}
            </p>

            <IconButton
              ref={cerrar}
              variante="solido"
              onClick={() => setIndice(null)}
              aria-label="Cerrar galería"
            >
              <X aria-hidden className="h-5 w-5" />
            </IconButton>
          </div>

          <div className="relative min-h-0 flex-1">
            <Image
              src={urlSinRecorte(actual.url, 1600)}
              alt={`Trabajo ${posicionActual + 1} de ${nombre}`}
              fill
              sizes="100vw"
              className="object-contain p-2"
              priority
            />

            {imagenes.length > 1 && (
              <>
                <IconButton
                  variante="solido"
                  onClick={() =>
                    setIndice((posicion) =>
                      posicion === null
                        ? posicion
                        : (posicion - 1 + imagenes.length) % imagenes.length,
                    )
                  }
                  aria-label="Foto anterior"
                  className="absolute left-2 top-1/2 -translate-y-1/2"
                >
                  <ChevronLeft aria-hidden className="h-5 w-5" />
                </IconButton>

                <IconButton
                  variante="solido"
                  onClick={() =>
                    setIndice((posicion) =>
                      posicion === null ? posicion : (posicion + 1) % imagenes.length,
                    )
                  }
                  aria-label="Foto siguiente"
                  className="absolute right-2 top-1/2 -translate-y-1/2"
                >
                  <ChevronRight aria-hidden className="h-5 w-5" />
                </IconButton>
              </>
            )}
          </div>
        </div>
      )}
    </>
  )
}
