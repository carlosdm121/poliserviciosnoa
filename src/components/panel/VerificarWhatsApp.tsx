'use client'

import { useCallback, useEffect, useRef, useState } from 'react'

import { pedirEnlaceWhatsApp, type RespuestaEnlaceWhatsApp } from '@/app/actions/whatsapp'
import { Button } from '@/components/ui/Button'
import { Input } from '@/components/ui/Input'

/**
 * Verificación del número de WhatsApp.
 *
 * Un solo camino y ningún código: se genera un enlace de un solo uso y el
 * profesional lo toca. El estado real lo decide el servidor: cada 3 segundos se
 * consulta y, cuando el número figura verificado (por el enlace o porque el
 * admin lo aprobó a mano), la pantalla se recarga sola.
 */
export function VerificarWhatsApp({ numeroActual }: { numeroActual: string }): React.ReactElement {
  const [telefono, setTelefono] = useState(numeroActual)
  const [enlace, setEnlace] = useState<RespuestaEnlaceWhatsApp | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [cargando, setCargando] = useState(false)

  const intervalo = useRef<ReturnType<typeof setInterval> | null>(null)

  const detenerIntervalo = useCallback(() => {
    if (intervalo.current) {
      clearInterval(intervalo.current)
      intervalo.current = null
    }
  }, [])

  // Si el componente se desmonta, el intervalo tiene que morir con él.
  useEffect(() => detenerIntervalo, [detenerIntervalo])

  const consultar = useCallback(async (): Promise<string | null> => {
    try {
      const respuesta = await fetch('/api/panel/whatsapp/estado', { cache: 'no-store' })
      if (!respuesta.ok) return null

      const estado = (await respuesta.json()) as { status: string } | null

      if (!estado) return null

      if (estado.status === 'VERIFIED') {
        detenerIntervalo()
        window.location.reload()
        return estado.status
      }

      if (estado.status !== 'PENDING') detenerIntervalo()

      return estado.status
    } catch {
      // Fallo de red: se reintenta en el próximo tick. Puede ser el celular
      // perdiendo señal un segundo.
      return null
    }
  }, [detenerIntervalo])

  const seguirEstado = useCallback(() => {
    detenerIntervalo()
    intervalo.current = setInterval(() => void consultar(), 3000)
  }, [consultar, detenerIntervalo])

  // Al montar: si ya hay una verificación pendiente (el profesional recargó
  // la pestaña al ir a WhatsApp), esta pantalla se actualiza sola cuando se
  // confirma en el otro dispositivo. Sin pendiente no se consulta de más.
  useEffect(() => {
    void consultar().then((status) => {
      if (status === 'PENDING') seguirEstado()
    })
    // Solo al montar: `consultar` es estable por `useCallback`.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  async function pedir(): Promise<void> {
    setError(null)
    setCargando(true)

    try {
      const resultado = await pedirEnlaceWhatsApp(telefono)

      if (!resultado.ok) {
        setError(resultado.error)
        return
      }

      setEnlace(resultado.data)
      seguirEstado()
    } finally {
      setCargando(false)
    }
  }

  return (
    <div className="tarjeta p-8">
      <p className="etiqueta">Paso 1 de 1</p>
      <h2 className="mt-4 text-2xl font-black uppercase">Confirmá tu número de WhatsApp</h2>

      <p className="mt-3 max-w-prose leading-relaxed text-muted">
        Los clientes te van a escribir por este número. Te generamos un enlace: lo tocás y quedás
        verificado. Sin códigos ni documentos.
      </p>

      <div className="mt-8 space-y-6">
        <Input
          label="Tu número de WhatsApp"
          value={telefono}
          onChange={(evento) => setTelefono(evento.target.value)}
          placeholder="3814123456"
          inputMode="tel"
          autoComplete="tel"
          ayuda="Con o sin el 15. Lo normalizamos nosotros."
          error={error ?? undefined}
        />

        <Button variante="primary" onClick={pedir} cargando={cargando} textoCargando="Generando…">
          {enlace ? 'Generar un enlace nuevo' : 'Generar mi enlace'}
        </Button>
      </div>

      {enlace && (
        <div className="mt-8 border-t-[3px] border-ink pt-8">
          <p className="text-sm font-black uppercase tracking-widest">Tu enlace está listo</p>

          <p className="mt-4 max-w-prose leading-relaxed">
            Tocalo desde el celular donde tenés WhatsApp y quedás verificado al instante.
          </p>

          <a href={enlace.enlace} className="btn-primario mt-6 inline-flex">
            Verificar mi número
          </a>

          {enlace.enlaceEnviado && (
            <p className="mt-4 max-w-prose text-sm text-muted">
              También te lo mandamos por WhatsApp. Esta pantalla se actualiza sola.
            </p>
          )}

          {!enlace.enlaceEnviado && enlace.whatsappUrl && (
            <div className="mt-6 rounded-2xl border border-line-card bg-surface p-4 sm:p-5">
              <p className="font-bold text-ink">¿No te llegó?</p>
              <p className="mt-1 max-w-prose text-sm leading-relaxed text-muted">
                Abrí el chat con nosotros y mandá el mensaje que ya viene escrito. Te respondemos
                con tu enlace al mismo número que estás verificando.
              </p>
              <a
                href={enlace.whatsappUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="btn-whatsapp mt-4 inline-flex"
              >
                Recibir el enlace por WhatsApp
              </a>
            </div>
          )}
        </div>
      )}
    </div>
  )
}
