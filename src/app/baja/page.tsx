import type { Metadata } from 'next'
import { getServerSession } from 'next-auth'
import { redirect } from 'next/navigation'

import { ButtonLink } from '@/components/ui/Button'
import { FormularioBaja } from '@/components/baja/FormularioBaja'
import { PanelNavbar } from '@/components/panel/PanelNavbar'
import { authOptions } from '@/lib/auth'
import { prisma } from '@/lib/prisma'
import { estadoDeBaja } from '@/services/cancelaciones'
import { Card } from '@/components/ui/Card'

export const metadata: Metadata = {
  title: 'Dar de baja',
  robots: { index: false, follow: false },
}

/** Fecha corta argentina. Ver la explicación en `panel/suscripcion/page.tsx`. */
function fecha(valor: Date | null): string {
  if (!valor) return 'fin del período que ya pagaste'

  const dia = String(valor.getDate()).padStart(2, '0')
  const mes = String(valor.getMonth() + 1).padStart(2, '0')

  return `${dia}/${mes}/${valor.getFullYear()}`
}

/**
 * Baja de la suscripción.
 *
 * `force-dynamic` porque el estado de la suscripción cambia con los webhooks y
 * con la propia baja: una versión cacheada podría mostrarle el botón a alguien
 * que ya se dio de baja.
 */
export const dynamic = 'force-dynamic'

export default async function PaginaBaja(): Promise<React.ReactElement> {
  const sesion = await getServerSession(authOptions)

  if (!sesion?.user?.id) {
    redirect('/login?callbackUrl=/baja')
  }

  const perfil = await prisma.profile.findUnique({
    where: { userId: sesion.user.id },
    select: { id: true },
  })

  if (!perfil) {
    return (
      <div className="mx-auto max-w-3xl px-4 py-12">
        <h1 className="text-title font-extrabold text-ink">Dar de baja</h1>
        <p className="mt-4 leading-relaxed">
          Tu usuario no tiene un perfil asociado, así que no hay una suscripción para dar de baja.
        </p>
        <ButtonLink href="/panel" variante="primary" className="mt-6 inline-flex items-center">
          Ir a mi panel
        </ButtonLink>
      </div>
    )
  }

  const estado = await estadoDeBaja(perfil.id)

  return (
    <div className="mx-auto max-w-[760px] px-4 py-8">
      <nav className="bg-[linear-gradient(180deg,#050B1A,#0A1F4D)] py-3 mb-8">
        <div className="mx-auto max-w-6xl px-4">
          <h1 className="text-2xl font-extrabold text-white">Dar de baja</h1>
        </div>
      </nav>

      <Card className="p-6 sm:p-8">
        <div className="mt-8 grid gap-8 lg:grid-cols-[240px_1fr]">
          <PanelNavbar />

          <div className="min-w-0 space-y-6">
            {!estado.ok && (
              <div className="tarjeta p-6">
                <p className="error" role="alert">
                  {estado.error}
                </p>
              </div>
            )}

            {estado.ok && !estado.data.suscripcionActiva && (
              <div className="tarjeta p-6">
                <p className="font-extrabold text-ink">No tenés una suscripción activa</p>
                <p className="mt-3 leading-relaxed">
                  {estado.data.cancelada
                    ? 'Tu suscripción ya está dada de baja. No se te cobra nada más.'
                    : 'No encontramos una suscripción activa a tu nombre.'}
                </p>

                {estado.data.tramite && (
                  <p className="mt-3 leading-relaxed">
                    Número de trámite: <strong>{estado.data.tramite}</strong>
                  </p>
                )}

                <div className="mt-6 flex flex-wrap gap-3">
                  <ButtonLink href="/panel/suscripcion" variante="secondary" className="inline-flex items-center">
                    Ver mi suscripción
                  </ButtonLink>
                  <ButtonLink href="/arrepentimiento" variante="secondary" className="inline-flex items-center">
                    Consultar arrepentimiento
                  </ButtonLink>
                </div>
              </div>
            )}

            {estado.ok && estado.data.suscripcionActiva && estado.data.cancelada && (
              <div className="tarjeta p-6">
                <p className="font-extrabold text-ink">Tu baja ya está registrada</p>
                <p className="mt-3 leading-relaxed">
                  No se te cobra nada más. Tu perfil sigue visible hasta el{' '}
                  <strong>{fecha(estado.data.visibleHasta)}</strong>.
                </p>
                {estado.data.tramite && (
                  <p className="mt-3 leading-relaxed">
                    Número de trámite: <strong>{estado.data.tramite}</strong>
                  </p>
                )}
                <ButtonLink href="/panel/suscripcion" variante="secondary" className="mt-6 inline-flex items-center">
                  Volver a mi suscripción
                </ButtonLink>
              </div>
            )}

            {estado.ok && estado.data.suscripcionActiva && !estado.data.cancelada && (
              <FormularioBaja visibleHasta={fecha(estado.data.visibleHasta)} />
            )}

            <div className="tarjeta p-6">
              <h2 className="text-xl font-extrabold text-ink">¿Te arrepentiste del pago?</h2>
              <p className="mt-3 leading-relaxed">
                Si pagaste hace menos de 10 días corridos, podés revocar la contratación y te
                devolvemos el total.
              </p>
              <ButtonLink href="/arrepentimiento" variante="secondary" className="mt-4 inline-flex items-center">
                Ver si me corresponde
              </ButtonLink>
            </div>
          </div>
        </div>
      </Card>
    </div>
  )
}
