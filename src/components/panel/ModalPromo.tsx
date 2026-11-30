'use client'

import { useEffect, useRef } from 'react'
import { VERSION_TERMINOS } from '@/lib/suscripcion'
import { Button } from '@/components/ui/Button'
import { Card } from '@/components/ui/Card'

interface ModalPromoProps {
  mesesGratis: number
  estado: 'activa' | 'reservada'
  onAccept: () => void
  open: boolean
}

/**
 * Diálogo nativo para mostrar el estado de la promo (activa o reservada).
 *
 * Se usa `showModal()` en el `useEffect` para abrirlo como modal real,
 * lo que bloquea el fondo y maneja `Esc` para cerrar.
 * El título lleva `id` y el `dialog` usa `aria-labelledby` para accesibilidad.
 */
export function ModalPromo({ mesesGratis, estado, onAccept, open }: ModalPromoProps): React.ReactElement | null {
  const dialogRef = useRef<HTMLDialogElement>(null)

  useEffect(() => {
    const dialog = dialogRef.current
    if (!dialog) return

    if (open) {
      dialog.showModal()
    } else {
      dialog.close()
    }

    return () => {
      dialog.close()
    }
  }, [open])

  if (!open) return null

  const esReservada = estado === 'reservada'

  return (
    <dialog
      ref={dialogRef}
      aria-labelledby="modal-promo-titulo"
      className="w-[min(28rem,calc(100vw-2rem))] border-0 bg-transparent p-0 backdrop:bg-ink/40"
    >
      <Card className="p-6">
        <h2 id="modal-promo-titulo" className="text-xl font-extrabold tracking-tight text-ink">
          {esReservada ? 'Promo reservada' : 'Tu suscripción'}
        </h2>

        <div className="mt-4 space-y-3 text-base leading-relaxed">
          <p className="font-bold">
            {esReservada
              ? `Tenés una promo de ${mesesGratis} mes${mesesGratis > 1 ? 'es' : ''} gratis reservada.`
              : `Tu suscripción está activa con ${mesesGratis} mes${mesesGratis > 1 ? 'es' : ''} gratis.`}
          </p>

          <p className="text-muted">
            {esReservada
              ? 'La promo se activará cuando completes los requisitos que faltan. No se te cobra nada mientras tanto.'
              : 'El servicio es gratis hasta que termine el período. Después se renueva automáticamente al precio normal.'}
          </p>

          <p className="text-sm text-muted">Versión de términos: {VERSION_TERMINOS}</p>
        </div>

        <div className="mt-6 flex justify-end">
          <Button
            onClick={() => {
              onAccept()
              dialogRef.current?.close()
            }}
          >
            Aceptar
          </Button>
        </div>

        <form method="dialog" className="hidden">
          <button type="submit" value="cancel">
            Cerrar
          </button>
        </form>
      </Card>
    </dialog>
  )
}