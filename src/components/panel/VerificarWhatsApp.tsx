'use client'

import { useCallback, useEffect, useRef, useState, useTransition } from 'react'

import { pedirCodigoWhatsApp, type RespuestaSolicitarCodigo } from '@/app/actions/whatsapp'
import { Button } from '@/components/ui/Button'
import { Input } from '@/components/ui/Input'
import { enlaceSolicitarCodigoPromocional } from '@/lib/constantes'
import { formatearWhatsapp } from '@/lib/phone'

/**
 * Verificación del número de WhatsApp.
 *
 * Tres estados, y son los tres posibles: sin código pedido, con código vigente,
 * y verificado. La cuenta regresiva vive en el cliente, pero la autoridad es el
 * servidor: cada 3 segundos se consulta el estado y es esa respuesta la que
 * decide si se muestra el OK. Confiar en un `setTimeout` del cliente sería
 * mostrar "verificado" sin que nadie haya verificado nada.
 */
export function VerificarWhatsApp({
  numeroActual,
  verificado,
  mostrarSolicitarCodigo = false,
  numeroPlataforma,
}: {
  numeroActual: string
  verificado: boolean
  /**
   * Ya verificó email y WhatsApp, sin promo reservada ni suscripción activa:
   * al terminar la verificación aparece el botón para pedir el código por
   * WhatsApp. La regla la decide el servidor (`puedeSolicitarCodigoPromocional`);
   * acá solo se muestra.
   */
  mostrarSolicitarCodigo?: boolean
  /**
   * Número de WhatsApp de la plataforma, para el botón "Abrir WhatsApp" del
   * estado "verificación en curso tras una recarga": ahí el código ya no se
   * puede mostrar (solo vive su hash), pero el enlace sí está en ese chat.
   */
  numeroPlataforma?: string
}): React.ReactElement {
  const [telefono, setTelefono] = useState(numeroActual)
  const [codigo, setCodigo] = useState<RespuestaSolicitarCodigo | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [restante, setRestante] = useState<number | null>(null)
  const [pendiente, arrancarTransicion] = useTransition()
  const [consultando, setConsultando] = useState(false)

  const intervalo = useRef<ReturnType<typeof setInterval> | null>(null)

  const detenerIntervalo = useCallback(() => {
    if (intervalo.current) {
      clearInterval(intervalo.current)
      intervalo.current = null
    }
  }, [])

  // Si el componente se desmonta (el profesional cierra la pestaña), el
  // intervalo tiene que morir con él. Un timer vivo sigue golpeando la ruta.
  useEffect(() => detenerIntervalo, [detenerIntervalo])

  /**
   * Consulta el estado al servidor.
   *
   * Se corta sola cuando no queda nada pendiente: seguir consultando después de
   * verificar es tráfico de sobra cada 3 segundos.
   */
  const consultar = useCallback(async (): Promise<string | null> => {
    try {
      const respuesta = await fetch('/api/panel/whatsapp/estado', { cache: 'no-store' })
      if (!respuesta.ok) return null

      const estado = (await respuesta.json()) as
        | { status: string; restanteSegundos: number | null }
        | null

      if (!estado) return null

      if (estado.status === 'VERIFIED') {
        detenerIntervalo()
        window.location.reload()
        return estado.status
      }

      if (estado.status === 'PENDING' && estado.restanteSegundos !== null) {
        setRestante(estado.restanteSegundos)
        return estado.status
      }

      // EXPIRED, LOCKED o CANCELED: no queda nada que esperar.
      detenerIntervalo()
      setCodigo(null)
      setRestante(null)
      return estado.status
    } catch {
      // Fallo de red. No se corta el polling: puede ser el celular perdiendo
      // señal un segundo y volver al siguiente.
      return null
    }
  }, [detenerIntervalo])

  // Al montar, recuperar el estado del servidor. En un teléfono económico la
  // pestaña se recarga cuando el profesional cambia a WhatsApp: sin esto, la
  // pantalla vuelve a cero aunque el código/enlace siga vigente del lado del
  // servidor. El código en sí no se puede reconstruir (solo vive su hash), por
  // eso tras recargar se muestra el aviso pendiente y no el número.
  useEffect(() => {
    void consultar().then((status) => {
      if (status !== 'PENDING') return

      intervalo.current = setInterval(() => {
        void consultar()
      }, 3000)
    })
    // Solo al montar: `consultar` es estable por `useCallback`.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  // Cuenta regresiva local. Es solo de visualización: el corte real lo hace el
  // servidor, que es el único que sabe si el código sigue vigente.
  useEffect(() => {
    if (restante === null) return

    if (restante <= 0) {
      setRestante(null)
      setCodigo(null)
      return
    }

    const timer = setTimeout(() => setRestante((valor) => (valor === null ? null : valor - 1)), 1000)

    return () => clearTimeout(timer)
  }, [restante])

  async function pedir(): Promise<void> {
    setError(null)

    const resultado = await pedirCodigoWhatsApp(telefono)

    if (!resultado.ok) {
      setError(resultado.error)
      return
    }

    setCodigo(resultado.data)
    setRestante(
      Math.max(
        0,
        Math.floor((new Date(resultado.data.expiraEnIso).getTime() - Date.now()) / 1000),
      ),
    )

    detenerIntervalo()
    intervalo.current = setInterval(() => {
      setConsultando(true)
      void consultar().finally(() => setConsultando(false))
    }, 3000)
  }

  if (verificado) {
    return (
      <div className="tarjeta p-8">
        <p className="etiqueta">WhatsApp verificado</p>
        <h2 className="mt-4 text-2xl font-black uppercase">Tu número está confirmado</h2>
        <p className="mt-3 leading-relaxed text-muted">
          Estás contactable en{' '}
          <span className="font-bold text-ink">{formatearWhatsapp(numeroActual)}</span>. Los
          clientes que te encuentren van a poder escribirte por ahí.
        </p>
        <p className="mt-6 text-sm text-muted">
          Si cambiaste de número, pedí una verificación nueva con el nuevo. La anterior deja de
          valer en cuanto cargás el número nuevo.
        </p>

        {mostrarSolicitarCodigo && (
          <div className="mt-8 border-t-[3px] border-ink pt-8">
            <p className="font-bold">¿Todavía no tenés tu código promocional?</p>
            <p className="mt-2 max-w-prose leading-relaxed text-muted">
              Pedilo por WhatsApp con el botón de abajo: te lo damos en ese mismo chat y lo
              cargás en Suscripción para activar tus meses gratis.
            </p>
            <a
              href={enlaceSolicitarCodigoPromocional()}
              target="_blank"
              rel="noreferrer noopener"
              className="btn-whatsapp mt-4"
            >
              Solicitar código promocional
            </a>
          </div>
        )}
      </div>
    )
  }

  return (
    <div className="tarjeta p-8">
      <p className="etiqueta">Paso 1 de 1</p>
      <h2 className="mt-4 text-2xl font-black uppercase">Confirmá tu número de WhatsApp</h2>

      <p className="mt-3 max-w-prose leading-relaxed text-muted">
        Los clientes te van a escribir por este número. Para demostrar que es tuyo te mandamos un
        enlace por WhatsApp a ese mismo número: lo tocás y quedás verificado, sin copiar ningún
        código. Si el enlace no llega, esta pantalla también te muestra un código para enviar
        desde el mismo celular. No pedimos documento ni foto.
      </p>

      {restante !== null && !codigo && (
        <div className="mt-4 space-y-4">
          <p className="max-w-prose text-sm font-bold">
            Ya tenés una verificación en curso para este número. Revisá WhatsApp: ahí está el
            enlace. Esta pantalla se actualiza sola. Si venció, pedí una nueva abajo.
          </p>
          {numeroPlataforma && (
            <a
              href={`https://wa.me/${numeroPlataforma}`}
              target="_blank"
              rel="noreferrer noopener"
              className="btn-whatsapp"
            >
              Abrir WhatsApp
            </a>
          )}
        </div>
      )}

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

        {!codigo && (
          <Button variante="primary" onClick={pedir} cargando={pendiente} textoCargando="Generando…">
            Verificar mi número
          </Button>
        )}
      </div>

      {codigo && (
        <div className="mt-8 border-t-[3px] border-ink pt-8">
          <p className="text-sm font-black uppercase tracking-widest">Tu código</p>

          <p className="mt-4 font-mono text-5xl font-black tracking-[0.3em]">{codigo.codigo}</p>

          {codigo.enlaceEnviado && (
            <p className="mt-4 max-w-prose border-[3px] border-ink p-4 font-bold leading-relaxed">
              Te mandamos un enlace por WhatsApp a ese número. Abrilo desde el chat y quedás
              verificado, sin cargar el código acá. El código de abajo queda como alternativa.
            </p>
          )}

          <ol className="mt-8 max-w-prose space-y-3 leading-relaxed">
            <li>
              <span className="font-bold">1.</span> Si te llegó el enlace, abrilo desde WhatsApp.
              Si no, tocá el botón verde y mandá el mensaje que ya viene escrito.
            </li>
            <li>
              <span className="font-bold">2.</span> Esperá la respuesta en el mismo chat. Tarda unos
              segundos.
            </li>
            <li>
              <span className="font-bold">3.</span> Esta pantalla se actualiza sola cuando el código
              llega.
            </li>
          </ol>

          <div className="mt-8 flex flex-wrap items-center gap-4">
            <a href={codigo.enlaceWhatsApp} target="_blank" rel="noreferrer noopener" className="btn-whatsapp">
              Enviar por WhatsApp
            </a>

            {restante !== null && (
              <p className="font-mono text-sm text-muted">
                Vence en {restante > 60 ? `${Math.ceil(restante / 60)} min` : `${restante} s`}
                {consultando ? ' · consultando…' : ''}
              </p>
            )}
          </div>

          <p className="mt-6 text-sm text-muted">
            ¿Se venció?{' '}
            <button
              type="button"
              onClick={pedir}
              className="font-bold underline"
              disabled={pendiente}
            >
              Pedí otro código
            </button>
          </p>
        </div>
      )}
    </div>
  )
}