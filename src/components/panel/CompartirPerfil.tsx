'use client'

import { useEffect, useState } from 'react'
import { Globe } from 'lucide-react'

import { Button } from '@/components/ui/Button'

type Props = { url: string }

/**
 * Muestra la URL pública del perfil y permite copiarla o compartirla.
 *
 * La URL vive en la barra de direcciones del navegador, que en un celular no
 * se ve: acá queda a la vista y a un toque de copiarla o enviarla por WhatsApp.
 */
export function CompartirPerfil({ url }: Props): React.ReactElement {
  const [copiado, setCopiado] = useState(false)
  const [compartible, setCompartible] = useState(false)

  useEffect(() => {
    setCompartible('share' in navigator)
  }, [])

  async function copiar(): Promise<void> {
    try {
      await navigator.clipboard.writeText(url)
      setCopiado(true)
      setTimeout(() => setCopiado(false), 2000)
    } catch {
      // Sin permiso de clipboard (contexto inseguro o navegador viejo): el
      // texto queda seleccionable en la barra para copiarlo a mano.
    }
  }

  async function compartir(): Promise<void> {
    if (!compartible) return copiar()

    try {
      await navigator.share({ title: 'Mi perfil en PoliserviciosNOA', url })
    } catch {
      // El usuario canceló la hoja de compartir: no hay nada que hacer.
    }
  }

  return (
    <div className="mt-4 flex flex-wrap items-center gap-2">
      <div className="flex min-w-0 flex-1 items-center gap-2 rounded-xl border border-line-field bg-surface px-3 py-2.5">
        <Globe className="h-4 w-4 shrink-0 text-muted" aria-hidden="true" />
        <span className="truncate font-mono text-sm text-ink" title={url}>
          {url}
        </span>
      </div>
      <div className="flex gap-2">
        <Button variante="secondary" onClick={copiar} className="min-h-[44px] px-4">
          {copiado ? '¡Copiado!' : 'Copiar'}
        </Button>
        <Button onClick={compartir} className="min-h-[44px] px-4">
          Compartir
        </Button>
      </div>
      <span aria-live="polite" className="sr-only">
        {copiado ? 'URL copiada al portapapeles' : ''}
      </span>
    </div>
  )
}
