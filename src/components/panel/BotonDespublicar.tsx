'use client'

import { useState, FormEvent } from 'react'
import { AlertTriangle, Trash2 } from 'lucide-react'

import { Button } from '@/components/ui/Button'
import { despublicarPerfil } from '@/app/actions/perfil'
import { cn } from '@/lib/cn'

/**
 * Botón "Despublicar / darme de baja" para el panel.
 *
 * Despublica el perfil (isPublished = false) sin borrar datos.
 * Requiere confirmación en dos pasos.
 */
export function BotonDespublicar(): React.ReactElement {
  const [estado, setEstado] = useState<'inicial' | 'confirmar' | 'cargando' | 'exito' | 'error'>('inicial')
  const [mensajeError, setMensajeError] = useState('')

  const manejarSubmit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault()
    setEstado('cargando')
    setMensajeError('')

    try {
      const resultado = await despublicarPerfil()

      if (!resultado.ok) {
        setEstado('error')
        setMensajeError(resultado.error)
        return
      }

      setEstado('exito')
      // Recargar la página para reflejar el cambio
      setTimeout(() => window.location.reload(), 1500)
    } catch {
      setEstado('error')
      setMensajeError('Error inesperado. Probá de nuevo.')
    }
  }

  if (estado === 'exito') {
    return (
      <div className="tarjeta p-6 bg-green-50 border-green-200">
        <div className="flex items-center gap-3 text-green-700">
          <div className="p-2 rounded-full bg-green-100">
            <svg className="h-5 w-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} aria-hidden="true">
              <path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" />
            </svg>
          </div>
          <div>
            <p className="font-bold">Perfil despublicado</p>
            <p className="text-sm">Ya no aparece en las búsquedas. Tus datos se guardaron.</p>
          </div>
        </div>
      </div>
    )
  }

  if (estado === 'inicial') {
    return (
      <form onSubmit={manejarSubmit} className="w-full">
        <Button
          type="submit"
          variante="ghost"
          className={cn('w-full justify-start gap-2 text-red-600 hover:bg-red-50', 'min-h-[48px]')}
        >
          <Trash2 className="h-5 w-5" aria-hidden="true" />
          <span className="font-semibold">Despublicar / darme de baja</span>
        </Button>
      </form>
    )
  }

  if (estado === 'confirmar') {
    return (
      <form onSubmit={manejarSubmit} className="w-full space-y-3">
        <div className="tarjeta p-4 bg-red-50 border-red-200">
          <div className="flex items-start gap-3">
            <AlertTriangle className="h-5 w-5 text-red-600 mt-0.5 shrink-0" aria-hidden="true" />
            <div className="text-sm text-red-700">
              <p className="font-bold">¿Seguro que querés despublicar tu perfil?</p>
              <ul className="mt-2 list-disc list-inside space-y-1">
                <li>Dejará de aparecer en las búsquedas y en el mapa.</li>
                <li>Los clientes no podrán contactarte por WhatsApp desde la plataforma.</li>
                <li>Tus datos, fotos y configuración se guardan intactos.</li>
                <li>Podés volver a publicarlo cuando quieras desde el panel.</li>
              </ul>
            </div>
          </div>
        </div>
        <div className="flex gap-3">
          <Button
            type="button"
            onClick={() => setEstado('inicial')}
            variante="secondary"
            className="flex-1"
          >
            Cancelar
          </Button>
          <Button
            type="submit"
            variante="secondary"
            className="flex-1 bg-red-600 text-white hover:bg-red-700 border-red-600"
          >
            Sí, despublicar
          </Button>
        </div>
      </form>
    )
  }

  if (estado === 'cargando') {
    return (
      <Button disabled className="w-full min-h-[48px]">
        <svg className="h-5 w-5 animate-spin mr-2" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} aria-hidden="true">
          <circle cx="12" cy="12" r="10" strokeOpacity="0.25" />
          <path d="M12 2a10 10 0 0 1 10 10" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
        Despublicando…
      </Button>
    )
  }

  if (estado === 'error') {
    return (
      <form onSubmit={manejarSubmit} className="w-full space-y-3">
        <div className="tarjeta p-4 bg-red-50 border-red-200">
          <p className="text-red-700 font-medium">{mensajeError || 'Error al despublicar. Probá de nuevo.'}</p>
        </div>
        <div className="flex gap-3">
          <Button type="button" onClick={() => setEstado('inicial')} variante="secondary" className="flex-1">
            Volver
          </Button>
          <Button type="submit" variante="secondary" className="flex-1 bg-red-600 text-white hover:bg-red-700 border-red-600">
            Reintentar
          </Button>
        </div>
      </form>
    )
  }

  return <></>
}