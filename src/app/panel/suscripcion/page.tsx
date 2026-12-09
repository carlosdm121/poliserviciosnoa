import { SubscriptionStatus } from '@prisma/client'
import type { Metadata } from 'next'
import { getServerSession } from 'next-auth'
import Link from 'next/link'

import { authOptions } from '@/lib/auth'
import { formatArs } from '@/lib/dinero'
import { prisma } from '@/lib/prisma'
import { CancelarSuscripcion } from '@/components/panel/CancelarSuscripcion'
import { PanelNavbar } from '@/components/panel/PanelNavbar'
import { listarPagos, obtenerSuscripcion } from '@/services/suscripcion'

export const metadata: Metadata = {
  title: 'Mi plan',
  robots: { index: false, follow: false },
}

export const dynamic = 'force-dynamic'

/**
 * Fecha corta argentina, sin `Intl` suelto.
 *
 * `toLocaleDateString('es-AR')` depende del locale del runtime —en un contenedor
 * que no tiene el dato devuelve 01/10/2026 en vez de 01/10/2026 con el otro
 * orden— y esta fecha decide si un profesional cree que su mes ya venció. Un
 * formateador propio con `dd/mm/aaaa` no depende de nada.
 */
function fecha(valor: Date | null): string {
  if (!valor) return '—'

  const dia = String(valor.getDate()).padStart(2, '0')
  const mes = String(valor.getMonth() + 1).padStart(2, '0')

  return `${dia}/${mes}/${valor.getFullYear()}`
}

/**
 * "Mi plan" del profesional.
 *
 * Publicar es gratis, así que el caso normal es no tener suscripción. La
 * pantalla existe igual porque hay suscriptores viejos con débito automático:
 * necesitan ver su estado, cancelar la renovación y descargar su historial.
 */
export default async function PaginaSuscripcion(): Promise<React.ReactElement> {
  const sesion = await getServerSession(authOptions)

  const perfilId = sesion?.user?.id
    ? await prisma.profile.findUnique({
        where: { userId: sesion.user.id },
        select: { id: true },
      })
    : null

  const id = perfilId?.id ?? null

  const [suscripcion, pagos] = await Promise.all([
    id ? obtenerSuscripcion(id) : Promise.resolve(null),
    id ? listarPagos(id) : Promise.resolve([]),
  ])

  const activa = suscripcion?.status === SubscriptionStatus.ACTIVE
  const puedeCancelar = activa && !suscripcion?.cancelAtPeriodEnd

  return (
    <div className="mx-auto max-w-6xl px-4 py-8">
      <header className="border-b-[3px] border-noa-blue pb-6">
        <h1 className="text-title font-black uppercase">Mi plan</h1>
        <p className="mt-2 max-w-prose text-lg leading-relaxed">
          Publicar tu servicio es gratis. No hay suscripción, no hay comisiones y
          no tenés que pagar nada para aparecer en las búsquedas.
        </p>
      </header>

      <div className="grid gap-8 lg:grid-cols-[240px_1fr]">
        <PanelNavbar mostradorDatosFiscales={false} />

        <div className="min-w-0 space-y-6">
          {!suscripcion && (
            <div className="tarjeta p-6">
              <p className="text-sm font-bold uppercase text-muted">Tu plan</p>
              <p className="mt-1 text-title font-black uppercase">Gratis</p>
              <p className="mt-2 max-w-prose text-muted">
                No hay nada que pagar ni renovar. Si querés cambiar tus datos o
                tus fotos, podés hacerlo desde el panel cuando quieras.
              </p>
              <Link
                href="/panel"
                className="mt-4 inline-flex min-h-[44px] items-center font-bold underline"
              >
                Volver al panel →
              </Link>
            </div>
          )}

          {suscripcion && (
            <div className="tarjeta p-6">
              <h2 className="text-xl font-black uppercase">Tu suscripción anterior</h2>

              <dl className="mt-4 space-y-2">
                <div className="flex flex-wrap justify-between gap-4">
                  <dt className="text-muted">Estado</dt>
                  <dd className="font-bold">
                    {suscripcion.cancelAtPeriodEnd
                      ? 'Activa, sin renovación'
                      : suscripcion.status === SubscriptionStatus.ACTIVE
                        ? 'Activa'
                        : suscripcion.status === SubscriptionStatus.PAST_DUE
                          ? 'Pago rechazado'
                          : suscripcion.status}
                  </dd>
                </div>

                {suscripcion.planAmount != null && (
                  <div className="flex flex-wrap justify-between gap-4">
                    <dt className="text-muted">Precio congelado</dt>
                    <dd className="font-bold">
                      {formatArs(suscripcion.planAmount)}/mes
                    </dd>
                  </div>
                )}

                <div className="flex flex-wrap justify-between gap-4">
                  <dt className="text-muted">
                    {suscripcion.cancelAtPeriodEnd ? 'Visible hasta' : 'Vence'}
                  </dt>
                  <dd className="font-bold">{fecha(suscripcion.currentPeriodEnd)}</dd>
                </div>
              </dl>

              <p className="mt-4 max-w-prose text-sm text-muted">
                Tu perfil ya no depende de esta suscripción: sigue publicado
                gratis aunque la canceles o venza.
              </p>

              {puedeCancelar && (
                <div className="mt-6">
                  <CancelarSuscripcion />
                </div>
              )}
            </div>
          )}

          {pagos.length > 0 && (
            <div className="tarjeta p-6">
              <h2 className="text-xl font-black uppercase">Tus pagos</h2>

              <ul className="mt-4 divide-y-[3px] divide-ink">
                {pagos.map((pago) => (
                  <li
                    key={pago.id}
                    className="flex flex-wrap items-baseline justify-between gap-2 py-3"
                  >
                    <span className="font-bold">
                      {formatArs(pago.monto)} {pago.moneda}
                    </span>

                    <span className="flex flex-wrap items-baseline gap-3 text-sm text-muted">
                      <span>
                        {fecha(pago.pagadoEn ?? pago.creadoEn)} · {pago.estado}
                      </span>
                    </span>
                  </li>
                ))}
              </ul>
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
