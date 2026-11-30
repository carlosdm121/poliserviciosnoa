import type { Metadata } from 'next'
import { getServerSession } from 'next-auth'

import { ButtonLink, clasesBoton } from '@/components/ui/Button'
import { FormularioArrepentimiento } from '@/components/baja/FormularioArrepentimiento'
import { authOptions } from '@/lib/auth'
import { DIAS_ARREPENTIMIENTO } from '@/lib/cancelaciones'
import { formatArs } from '@/lib/dinero'
import { env } from '@/lib/env'
import { prisma } from '@/lib/prisma'
import { evaluarArrepentimiento } from '@/services/cancelaciones'
import { Card } from '@/components/ui/Card'

export const metadata: Metadata = {
  title: 'Botón de arrepentimiento',
  description:
    'Revocá la contratación de tu suscripción dentro de los 10 días corridos y te devolvemos el dinero.',
}

function fecha(valor: Date | null): string {
  if (!valor) return '—'

  const dia = String(valor.getUTCDate()).padStart(2, '0')
  const mes = String(valor.getUTCMonth() + 1).padStart(2, '0')

  return `${dia}/${mes}/${valor.getUTCFullYear()}`
}

/**
 * Botón de arrepentimiento.
 *
 * Es público a propósito. La ley no dice "si recordás tu contraseña": el
 * derecho a revocar existe igual, así que la página se puede leer sin sesión y
 * solo la ejecución pide identificarse.
 *
 * `force-dynamic` porque el plazo corre y una página cacheada podría ofrecer un
 * reembolso que ya venció.
 */
export const dynamic = 'force-dynamic'

export default async function PaginaArrepentimiento(): Promise<React.ReactElement> {
  const sesion = await getServerSession(authOptions)

  const perfil = sesion?.user?.id
    ? await prisma.profile.findUnique({
        where: { userId: sesion.user.id },
        select: { id: true },
      })
    : null

  const evaluacion = perfil ? await evaluarArrepentimiento(perfil.id) : null

  return (
    <div className="mx-auto max-w-[760px] px-4 py-8">
      <nav className="bg-[linear-gradient(180deg,#050B1A,#0A1F4D)] py-3 mb-8">
  <div className="mx-auto max-w-6xl px-4">
    <p className="text-sm font-bold uppercase text-noa-mist">Ley 24.240 · Resolución 424/2020</p>
    <h1 className="text-2xl font-extrabold text-white">Botón de arrepentimiento</h1>
  </div>
</nav>

      <Card className="p-6 sm:p-8">
        <div className="mt-8 space-y-6">
        {!sesion && (
          <>
            <div className="tarjeta p-6">
              <p className="font-extrabold text-ink">Para revocar necesitamos identificarte</p>
              <p className="mt-3 leading-relaxed">
                Entrá con tu cuenta y la página te dice si el plazo sigue abierto. Si no podés
                entrar, escribinos y lo resolvemos igual.
              </p>
              <ButtonLink
                href="/login?callbackUrl=%2Farrepentimiento"
                variante="primary"
                className="mt-6 inline-flex items-center"
              >
                Entrar con mi email
              </ButtonLink>
            </div>

            <div className="tarjeta p-6">
              <h2 className="text-xl font-extrabold text-ink">Qué pasa si lo hacés</h2>
              <ul className="mt-3 space-y-2 leading-relaxed">
                <li>Devolvemos el total del último pago, por el mismo medio.</li>
                <li>Tu perfil se despublica en el momento.</li>
                <li>Emitimos una nota de crédito que anula la factura.</li>
                <li>Te mandamos un email con el número de trámite y la constancia.</li>
              </ul>
            </div>
          </>
        )}

        {sesion && !perfil && (
          <div className="tarjeta p-6">
            <p className="font-extrabold text-ink">No encontramos tu perfil</p>
            <p className="mt-3 leading-relaxed">
              Tu usuario no tiene un perfil asociado. Escribinos a{' '}
              <a href={`mailto:${env.contactEmail}`} className="font-bold underline">
                {env.contactEmail}
              </a>{' '}
              y lo revisamos.
            </p>
          </div>
        )}

        {evaluacion && !evaluacion.ok && (
          <div className="tarjeta p-6">
            <p className="error" role="alert">
              {evaluacion.error}
            </p>
          </div>
        )}

        {evaluacion?.ok && !evaluacion.data.elegible && (
          <div className="tarjeta p-6">
            <p className="font-extrabold text-ink">
              {evaluacion.data.tramiteExistente
                ? 'Tu arrepentimiento ya está registrado'
                : 'El plazo de arrepentimiento no está abierto'}
            </p>
            <p className="mt-3 leading-relaxed">
              {evaluacion.data.tramiteExistente
                ? 'Ya procesamos tu pedido y te enviamos la constancia por email.'
                : evaluacion.data.motivo}
            </p>

            {evaluacion.data.tramiteExistente && (
              <p className="mt-3 leading-relaxed">
                Número de trámite: <strong>{evaluacion.data.tramiteExistente}</strong>
              </p>
            )}

            <div className="mt-6 flex flex-wrap gap-3">
              <ButtonLink href="/baja" variante="secondary" className="inline-flex items-center">
                Dar de baja la renovación
              </ButtonLink>
              <ButtonLink
                href="/libro-de-quejas"
                variante="secondary"
                className="inline-flex items-center"
              >
                Libro de quejas
              </ButtonLink>
            </div>
          </div>
        )}

        {evaluacion?.ok &&
          evaluacion.data.elegible &&
          evaluacion.data.monto !== null &&
          evaluacion.data.contratadoEn && (
            <FormularioArrepentimiento
              monto={formatArs(evaluacion.data.monto)}
              contratadoEl={fecha(evaluacion.data.contratadoEn)}
              venceEl={fecha(evaluacion.data.venceEl)}
              diasRestantes={evaluacion.data.diasRestantes}
            />
          )}

        <div className="tarjeta p-6">
          <h2 className="text-xl font-extrabold text-ink">Si no estás de acuerdo con la respuesta</h2>
          <p className="mt-3 leading-relaxed">
            Podés reclamar en nuestro libro de quejas o denunciar ante la Dirección de Comercio
            Interior de Tucumán.
          </p>
          <div className="mt-4 flex flex-wrap gap-3">
            <ButtonLink
              href="/libro-de-quejas"
              variante="secondary"
              className="inline-flex items-center"
            >
              Libro de quejas
            </ButtonLink>
            <a
              href="https://defensadelconsumidortucuman.gob.ar/"
              target="_blank"
              rel="noopener noreferrer"
              className={clasesBoton('secondary', 'inline-flex items-center')}
            >
              Defensa del Consumidor
            </a>
          </div>
        </div>
      </div>
    </Card>
    </div>
  )
}
