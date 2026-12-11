import type { Province, ProfileType, TeamSize } from '@prisma/client'
import { Check, MapPin } from 'lucide-react'
import Image from 'next/image'

import { BotonCorazon } from '@/components/votos/BotonCorazon'
import { Badge } from '@/components/ui/Badge'
import { ButtonLink, clasesBoton } from '@/components/ui/Button'
import { Card } from '@/components/ui/Card'
import { EQUIPOS, PROVINCIAS } from '@/lib/constantes'
import type { MotivoNoVotable } from '@/services/votos'

export type ProfessionalCardData = {
  id: string
  slug: string
  type: ProfileType
  name: string
  tradeName: string | null
  logoUrl: string | null
  teamSize: TeamSize | null
  shortBio: string | null
  licenseNumber: string | null
  companyVerified: boolean
  whatsappVerified: boolean
  heartsCount: number
  image: { url: string; width: number; height: number } | null
  primaryCategory: string
  secondaryCategory: string | null
  baseCity: string | null
  province: Province | null
  coverage: readonly string[]
  coversWholeProvince: boolean
}

export type VotoCard = {
  votado: boolean
  puedeVotar: boolean
  motivo: MotivoNoVotable | null
  horasRestantes: number | null
}

type Props = {
  profile: ProfessionalCardData
  logueado: boolean
  voto?: VotoCard
}

/**
 * Texto de cobertura de la card.
 *
 * La ciudad base no se repite: el esquema no la guarda en `coverage` porque ya
 * está cubierta por `baseCity`. Si algún dato viejo la incluye, se descarta acá
 * para no mostrar "San Miguel de Tucumán, San Miguel de Tucumán".
 */
function textoCobertura(
  cobertura: readonly string[],
  ciudadBase: string | null,
  todaLaProvincia: boolean,
): string | null {
  if (todaLaProvincia) return 'Atiende toda la provincia'

  const otras = [...new Set(cobertura)].filter((ciudad) => ciudad && ciudad !== ciudadBase)

  if (otras.length === 0) return null

  const visibles = otras.slice(0, 2).join(', ')
  const resto = otras.length - 2

  return `Atiende en: ${visibles}${resto > 0 ? ` (+${resto})` : ''}`
}

export function ProfessionalCard({ profile, logueado, voto }: Props): React.ReactElement {
  const esEmpresa = profile.type === 'COMPANY'
  const nombre = esEmpresa ? profile.tradeName ?? profile.name : profile.name
  const provincia = profile.province ? PROVINCIAS[profile.province].nombre : null
  const ubicacion = [profile.baseCity, provincia].filter(Boolean).join(', ')
  const cobertura = textoCobertura(
    profile.coverage,
    profile.baseCity,
    profile.coversWholeProvince,
  )
  const matricula = profile.licenseNumber?.trim()
  const inicial = nombre.trim().charAt(0).toUpperCase() || '?'
  const estadoVoto: VotoCard = voto ?? {
    votado: false,
    puedeVotar: false,
    motivo: logueado ? null : 'SIN_SESION',
    horasRestantes: null,
  }

  return (
    <Card
      as="article"
      aria-labelledby={`perfil-${profile.slug}-titulo`}
      className="flex h-full flex-col overflow-hidden hover:border-noa-blue"
    >
      {profile.image ? (
        <div className="relative h-52 w-full border-b border-line bg-[#EAF2FF]">
          <Image
            src={profile.image.url}
            alt={`Foto de ${profile.name}`}
            fill
            sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 33vw"
            className="object-contain"
          />
        </div>
      ) : (
        <div
          aria-hidden="true"
          className="flex h-52 w-full items-center justify-center bg-[#0B63E5] text-white"
        >
          <span className="font-display text-6xl font-extrabold uppercase">
            {inicial}
          </span>
        </div>
      )}

      <div className="flex flex-1 flex-col gap-3 p-4 sm:p-5">
        <div className="flex flex-wrap items-center gap-2">
          {profile.whatsappVerified && (
            <Badge tono="azul">
              <Check className="check-icon" aria-hidden="true" />
              Comprobamos que este número de WhatsApp existe.
            </Badge>
          )}
          {esEmpresa && profile.companyVerified && (
            <Badge tono="azul">Comprobamos los datos de esta empresa.</Badge>
          )}
          {matricula && <Badge tono="azul">El profesional informó su matrícula.</Badge>}
        </div>

        <div className="flex items-start gap-3">
          {esEmpresa && profile.logoUrl && (
            <Image
              src={profile.logoUrl}
              alt={`Logo de ${nombre}`}
              width={48}
              height={48}
              className="h-12 w-12 shrink-0 rounded-xl border border-line bg-paper object-contain p-1"
            />
          )}

          <div className="min-w-0">
            <h3
              id={`perfil-${profile.slug}-titulo`}
              className="text-balance font-display text-xl font-extrabold capitalize leading-tight tracking-tight sm:text-2xl"
            >
              {nombre}
            </h3>

            {esEmpresa && profile.teamSize && (
              <p className="mt-1 text-xs font-medium text-muted">
                {EQUIPOS[profile.teamSize]}
              </p>
            )}
          </div>
        </div>

        <div className="flex flex-wrap gap-2">
          <Badge>{profile.primaryCategory}</Badge>
          {profile.secondaryCategory && <Badge>{profile.secondaryCategory}</Badge>}
        </div>

        {ubicacion && (
          <p className="flex items-start gap-1 text-sm font-medium">
            <MapPin aria-hidden className="mt-0.5 h-4 w-4 shrink-0 text-noa-blue" />
            {ubicacion}
          </p>
        )}

        {cobertura && <p className="text-xs font-medium leading-snug text-muted">{cobertura}</p>}

        {profile.shortBio && (
          <p className="line-clamp-2 text-sm leading-relaxed text-muted">{profile.shortBio}</p>
        )}

        {/* Corazones + acciones + nota: empujados al fondo de la card. La nota
            de login va al final, después de los botones, para no competir con
            el WhatsApp. */}
        <div className="mt-auto space-y-3 border-t border-line pt-3">
          <BotonCorazon
            profileId={profile.id}
            corazones={profile.heartsCount}
            votado={estadoVoto.votado}
            puedeVotar={estadoVoto.puedeVotar}
            motivo={estadoVoto.motivo}
            horasRestantes={estadoVoto.horasRestantes}
          />

          <div className="space-y-2">
            <a
              href={`/api/contacto/${profile.slug}`}
              target="_blank"
              rel="noopener noreferrer"
              aria-label={`Contactar a ${nombre} por WhatsApp`}
              className={clasesBoton('whatsapp', 'w-full')}
            >
              Escribir por WhatsApp
            </a>

            <ButtonLink href={`/${profile.slug}`} variante="secondary" className="w-full">
              Ver perfil completo
            </ButtonLink>
          </div>

          {!logueado && (
            <p className="text-xs leading-tight text-muted">
              ¿Lo contrataste? Entrá y dejá tu opinión.
            </p>
          )}
        </div>
      </div>
    </Card>
  )
}
