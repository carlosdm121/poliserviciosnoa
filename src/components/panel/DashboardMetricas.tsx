import Link from 'next/link'

import { formatArs } from '@/lib/dinero'
import { WHATSAPP_PORTAL_NUMERO } from '@/lib/constantes'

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
 * Va en una `tarjeta` del panel, con el número grande y el detalle chico. Si
 * tiene `href`, es un enlace a la sección donde se puede mejorar ese número
 * (por ejemplo, la galería para subir más fotos).
 */
export function Metrica({
  titulo,
  valor,
  subtitulo,
  href,
}: TarjetaMetrica): React.ReactElement {
  return (
    <div className="tarjeta p-5 sm:p-6">
      <p className="text-xs font-semibold uppercase tracking-wide text-muted">{titulo}</p>
      <div className="mt-2 flex flex-wrap items-baseline gap-x-1.5 gap-y-1">
        <span className="text-3xl font-extrabold text-ink">{valor}</span>
        {subtitulo && <span className="text-sm text-muted">{subtitulo}</span>}
      </div>
      {href && (
        <Link
          href={href}
          className="mt-4 inline-flex min-h-[44px] items-center text-sm font-semibold text-noa-blue underline underline-offset-2"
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
        <p className="text-xs font-semibold uppercase tracking-wide text-muted">Mi plan</p>
        <p className="mt-1 text-2xl font-extrabold text-ink">Gratis</p>
        <p className="mt-2 max-w-prose text-sm text-muted">
          Publicar tu servicio no tiene costo. No hay suscripción ni comisiones.
        </p>
        {esDestacado && (
          <div className="mt-4 rounded-xl border border-yellow-200 bg-yellow-50 p-3">
            <p className="flex items-center gap-1 font-bold text-yellow-700">
              <svg className="h-4 w-4" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
                <path d="M12 2l3.09 6.26L22 9.27l-5 4.87 1.18 6.88L12 17.77l-6.18 3.25L7 14.14l-5-4.87 6.18-3.25L12 2z" />
              </svg>
              Destacado hasta el {fechaDestacado}
            </p>
            <p className="mt-1 text-sm text-yellow-600">
              Tu perfil aparece primero en búsquedas y en la portada.
            </p>
          </div>
        )}
        <a
          href={`https://wa.me/${WHATSAPP_PORTAL_NUMERO}?text=${encodeURIComponent('Hola, quiero el plan Destacado.')}`}
          target="_blank"
          rel="noopener noreferrer"
          className="btn-whatsapp mt-4 inline-flex"
        >
          Quiero ser Destacado
        </a>
        <Link
          href="/panel/suscripcion"
          className="mt-4 inline-flex min-h-[44px] items-center text-sm font-semibold text-noa-blue underline underline-offset-2"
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
    <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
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
      <div className="sm:col-span-2 lg:col-span-4">
        <GraficoSemanal evolucion={evolucion} maximo={maximoEvolucion} />
      </div>
      <div className="sm:col-span-2 lg:col-span-4">
        <EstadoSuscripcion
          suscripcion={suscripcion}
          precioVigente={precioVigente}
          destacadoHasta={destacadoHasta}
        />
      </div>
    </div>
  )
}
