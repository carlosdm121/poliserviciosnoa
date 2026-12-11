import Link from 'next/link'

import { formatArs } from '@/lib/dinero'

import { GraficoSemanal } from '@/components/panel/GraficoSemanal'

type TarjetaMetrica = {
  titulo: string
  valor: string | number
  subtitulo?: string
  href?: string
}

/**
 * Tarjeta de una sola métrica del dashboard.
 *
 * Va en una `tarjeta` del panel: borde grueso [3px], sin radius, tipografía
 * grande para el número. Si tiene `href`, es un enlace a la sección donde se
 * puede mejorar ese número (por ejemplo, la galería para subir más fotos).
 */
export function Metrica({
  titulo,
  valor,
  subtitulo,
  href,
}: TarjetaMetrica): React.ReactElement {
  return (
    <div className="tarjeta p-6">
      <p className="text-sm font-bold uppercase text-muted">{titulo}</p>
      <div className="mt-2 flex items-baseline gap-1">
        <span className="text-title font-black">{valor}</span>
        {subtitulo && <span className="text-sm text-muted">{subtitulo}</span>}
      </div>
      {href && (
        <Link
          href={href}
          className="mt-4 inline-flex min-h-[44px] items-center font-bold underline"
        >
          Ver detalle →
        </Link>
      )}
    </div>
  )
}

/**
 * Estado del plan como tarjeta informativa.
 *
 * Publicar es gratis, así que la mayoría de los perfiles no tiene suscripción.
 * Si la tiene (suscriptores viejos), se muestra el estado y el vencimiento.
 * También muestra el estado "Destacado" y botón para contratarlo vía WhatsApp.
 */
export function EstadoSuscripcion({
  suscripcion,
  precioVigente,
  destacadoHasta,
}: {
  suscripcion: {
    status: string
    planAmount: number | null
    currentPeriodEnd: Date | null
    cancelAtPeriodEnd: boolean
  } | null
  precioVigente: string | null
  destacadoHasta: Date | null
}): React.ReactElement {
  const esDestacado = destacadoHasta && new Date(destacadoHasta) > new Date()
  const fechaDestacado = esDestacado
    ? new Date(destacadoHasta!).toLocaleDateString('es-AR', {
        day: 'numeric',
        month: 'long',
        year: 'numeric',
      })
    : null

  if (!suscripcion) {
    return (
      <div className="tarjeta p-6">
        <p className="text-sm font-bold uppercase text-muted">Mi plan</p>
        <p className="mt-2 text-lg font-black">Gratis</p>
        <p className="mt-2 text-sm text-muted">
          Publicar tu servicio no tiene costo. No hay suscripción ni comisiones.
        </p>
        {esDestacado && (
          <div className="mt-4 p-3 rounded-xl bg-yellow-50 border border-yellow-200">
            <p className="font-bold text-yellow-700 flex items-center gap-1">
              <svg className="h-4 w-4" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
                <path d="M12 2l3.09 6.26L22 9.27l-5 4.87 1.18 6.88L12 17.77l-6.18 3.25L7 14.14l-5-4.87 6.18-3.25L12 2z"/>
              </svg>
              Destacado hasta el {fechaDestacado}
            </p>
            <p className="mt-1 text-sm text-yellow-600">
              Tu perfil aparece primero en búsquedas y en la portada.
            </p>
          </div>
        )}
        <div className="mt-4">
          <a
            href={`https://wa.me/5493813845345?text=${encodeURIComponent(`Hola, quiero el plan Destacado. Mi perfil: ${typeof window !== 'undefined' ? window.location.origin : ''}/panel/perfil`)}`}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex min-h-[48px] items-center justify-center gap-2 rounded-full bg-green-500 px-6 py-2 text-base font-bold text-white hover:bg-green-600 transition-colors"
          >
            <svg className="h-5 w-5" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
              <path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.247-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.29.173-1.414z"/>
              <path fillRule="evenodd" d="M22.765 3.362a.616.616 0 0 1 .131.123l1.794 2.382a.615.615 0 0 1-.114.913l-4.807 2.62a49.412 49.412 0 0 1-3.272.375c-.083.003-.167.004-.25.006-.435.015-.872.03-1.31.047-.434.017-.868.034-1.302.05-.433.018-.868.032-1.305.05-.218.01-.436.018-.656.026-.44.017-.88.032-1.328.05l-.727.03a.62.62 0 0 1-.592-.37l-1.625-4.127a.62.62 0 0 1 .544-.923c.053-.012.107-.02.16-.03.219-.037.44-.067.66-.097.221-.031.44-.067.66-.104.22-.038.44-.074.66-.112.045-.008.09-.013.136-.017.09-.009.179-.015.27-.016.09-.002.18-.003.27-.004.09 0 .179 0 .269.003.09.004.18.01.27.017.19.03.38.074.57.12.43.104.86.22 1.294.352.43.13.86.273 1.293.42.434.15.868.305 1.303.463l2.026 1.105a.62.62 0 0 0 .697-.129l3.17-5.496a.615.615 0 0 1 .913-.114l2.383 1.793a.615.615 0 0 1 .124.13c.075.075.13.16.17.255l1.527 4.08a.615.615 0 0 1-.037.558l-.56.56a.62.62 0 0 1-.63.26c-.134-.002-.27-.01-.405-.024a50.022 50.022 0 0 0-2.57-.953l-1.582-.867a.62.62 0 0 1-.37-.456l-.535-1.44a.62.62 0 0 1 .26-.692l1.6-4.02a.62.62 0 0 1 .772-.504c.147-.01.296-.01.445-.01.15 0 .298.002.445.01.09.002.18.004.27.005a.615.615 0 0 1 .25.125l1.794 2.382a.616.616 0 0 1-.113.913z" clipRule="evenodd"/>
            </svg>
            Quiero ser Destacado
          </a>
        </div>
        <p className="mt-2 text-sm text-muted">
          Publicar tu servicio no tiene costo. No hay suscripción ni comisiones.
        </p>
        <Link
          href="/panel/suscripcion"
          className="mt-4 inline-flex min-h-[44px] items-center font-bold underline"
        >
          Ver detalle →
        </Link>
      </div>
    )
  }

  const fechaVence = suscripcion.currentPeriodEnd
    ? new Date(suscripcion.currentPeriodEnd).toLocaleDateString('es-AR', {
        day: 'numeric',
        month: 'long',
        year: 'numeric',
      })
    : '—'

  let estadoTexto: string
  if (suscripcion.cancelAtPeriodEnd) {
    estadoTexto = 'Renovación cancelada. Seguís visible hasta que termine el mes pagado.'
  } else if (suscripcion.status === 'ACTIVE') {
    estadoTexto = 'Activa. Se renueva automáticamente cada mes.'
  } else if (suscripcion.status === 'PAST_DUE') {
    estadoTexto = 'Pago rechazado. Tenés gracia hasta que termine el período.'
  } else {
    estadoTexto = `Estado: ${suscripcion.status}.`
  }

  const monto = suscripcion.planAmount != null ? formatArs(suscripcion.planAmount) : null
  const precioTexto = monto ? `${monto}/mes` : null

  return (
    <div className="tarjeta p-6">
      <p className="text-sm font-bold uppercase text-muted">Mi plan</p>
      <p className="mt-2 text-lg font-black">{estadoTexto}</p>
      {precioTexto && (
        <p className="mt-1 text-sm text-muted">
          Cobrás {precioTexto}.{' '}
          {precioVigente && precioVigente !== `${monto}/mes` && (
            <span>
              El plan vigente es {precioVigente}/mes; el tuyo se congeló al suscribirte.
            </span>
          )}
        </p>
      )}
      <p className="mt-3 text-sm text-muted">
        Vence el <strong>{fechaVence}</strong>.
      </p>
      <Link
        href="/panel/suscripcion"
        className="mt-4 inline-flex min-h-[44px] items-center font-bold underline"
      >
        Gestionar →
      </Link>
    </div>
  )
}

/**
 * Bloque completo de métricas del dashboard.
 *
 * Recibe los datos ya resueltos por el servicio y los pinta en tarjetas más el
 * gráfico semanal. Es un componente de servidor: no hay interactividad de
 * cliente, solo presentación.
 */
export function DashboardMetricas(params: {
  corazones: number
  clicsWhatsapp30d: number
  visitas30d: number
  visitasTotal: number
  evolucion: {
    fecha: string
    visitas: number
    clics: number
  }[]
  maximoEvolucion: number
  suscripcion: {
    status: string
    planAmount: number | null
    currentPeriodEnd: Date | null
    cancelAtPeriodEnd: boolean
  } | null
  precioVigente: string | null
  destacadoHasta: Date | null
}): React.ReactElement {
  const {
    corazones,
    clicsWhatsapp30d,
    visitas30d,
    visitasTotal,
    evolucion,
    maximoEvolucion,
    suscripcion,
    precioVigente,
    destacadoHasta,
  } = params

  return (
    <div className="grid gap-6 lg:grid-cols-3">
      <Metrica
        titulo="Corazones de confianza"
        valor={corazones}
        subtitulo="Clientes que te valoraron"
      />
      <Metrica
        titulo="Clics a WhatsApp (30 días)"
        valor={clicsWhatsapp30d}
        subtitulo="Clientes que te contactaron"
      />
      <Metrica
        titulo="Visitas al perfil (30 días)"
        valor={visitas30d}
        subtitulo="Vistas en el último mes"
      />
      <Metrica
        titulo="Visitas al perfil (total)"
        valor={visitasTotal}
        subtitulo="Desde que publicaste"
      />
      <div className="lg:col-span-3">
        <GraficoSemanal evolucion={evolucion} maximo={maximoEvolucion} />
      </div>
      <EstadoSuscripcion suscripcion={suscripcion} precioVigente={precioVigente} destacadoHasta={destacadoHasta} />
    </div>
  )
}
