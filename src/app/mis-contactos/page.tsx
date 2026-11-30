import type { Metadata } from 'next'
import Image from 'next/image'
import { getServerSession } from 'next-auth'
import { redirect } from 'next/navigation'

import { BotonCorazon } from '@/components/votos/BotonCorazon'
import { FormularioReclamoCliente } from '@/components/reportes/FormularioReclamoCliente'
import { ButtonLink } from '@/components/ui/Button'
import { Card } from '@/components/ui/Card'
import { SectionTitle } from '@/components/ui/SectionTitle'
import { authOptions } from '@/lib/auth'
import { PROVINCIAS } from '@/lib/constantes'
import { env } from '@/lib/env'
import { formatearFechaLarga } from '@/lib/fechas'
import { listarContactos } from '@/services/votos'

export const metadata: Metadata = {
  title: 'Mis contactos y votos',
  robots: { index: false, follow: false },
}

/** Página autenticada: nunca se cachea. */
export const dynamic = 'force-dynamic'

/**
 * Lista de profesionales contactados.
 *
 * Solo CLIENT. El middleware ya corta el acceso, pero se vuelve a verificar
 * contra la sesión del servidor: el token puede tener un rol viejo.
 */
export default async function MisContactosPage(): Promise<React.ReactElement> {
  const session = await getServerSession(authOptions)

  if (!session?.user.id || session.user.role !== 'CLIENT') {
    redirect('/no-autorizado')
  }

  const contactos = await listarContactos({ clientId: session.user.id })
  const horasMinimas = env.vote.minHoursAfterContact
  const unidad = horasMinimas === 1 ? 'hora' : 'horas'

  return (
    <div className="mx-auto max-w-4xl px-4 py-10">
      <header className="border-b border-line-card pb-6">
        <SectionTitle etiqueta="Tu actividad" titulo="Mis contactos y votos" como="h1" />
        <p className="mt-4 max-w-2xl text-lg text-muted">
          Acá están los profesionales a los que escribiste. Podés valorarlos después de{' '}
          <strong className="text-ink">
            {horasMinimas} {unidad}
          </strong>{' '}
          del contacto: un voto vale más cuando hubo un trabajo real detrás.
        </p>
      </header>

      {contactos.length === 0 ? (
        <Card className="mt-10 p-8 text-center">
          <p className="text-xl font-extrabold tracking-tight text-ink">
            Todavía no contactaste a nadie
          </p>
          <p className="mx-auto mt-3 max-w-md text-muted">
            Buscá el servicio que necesitás y escribile por WhatsApp. Después vas a poder
            valorarlo desde acá.
          </p>
          <ButtonLink href="/buscar" className="mt-6">
            Buscar profesionales
          </ButtonLink>
        </Card>
      ) : (
        <ul className="mt-8 divide-y divide-line border-y border-line-card">
          {contactos.map((contacto) => (
            <li
              key={contacto.profileId}
              className="flex flex-col gap-4 py-5 sm:flex-row sm:items-center"
            >
              {contacto.imagenUrl ? (
                <Image
                  src={contacto.imagenUrl}
                  alt=""
                  width={88}
                  height={88}
                  className="h-[88px] w-[88px] shrink-0 rounded-2xl border border-line-card object-cover"
                />
              ) : (
                <div
                  aria-hidden
                  className="flex h-[88px] w-[88px] shrink-0 items-center justify-center rounded-2xl bg-noa-blue/10 text-3xl font-bold text-noa-blue"
                >
                  {contacto.nombre.slice(0, 1)}
                </div>
              )}

              <div className="min-w-0 flex-1">
                <p className="text-lg font-bold leading-tight text-ink">{contacto.nombre}</p>

                <p className="mt-1 text-sm text-muted">
                  {[contacto.rubro, contacto.ciudad, contacto.provincia ? PROVINCIAS[contacto.provincia].nombre : null]
                    .filter(Boolean)
                    .join(' · ')}
                </p>

                <p className="mt-1 text-xs text-muted">
                  Contactado el {formatearFechaLarga(contacto.contactadoEn)}
                  {!contacto.publicado && ' · Perfil no disponible'}
                </p>
              </div>

              <div className="flex shrink-0 items-start gap-3">
                <BotonCorazon
                  profileId={contacto.profileId}
                  corazones={contacto.corazones}
                  votado={contacto.votado}
                  puedeVotar={contacto.puedeVotar}
                  motivo={contacto.motivo}
                  horasRestantes={contacto.horasRestantes}
                />

                <FormularioReclamoCliente
                  profileId={contacto.profileId}
                  nombreProfesional={contacto.nombre}
                />
              </div>
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}
