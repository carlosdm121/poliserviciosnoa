import { Facebook, Instagram, MapPin, Phone, MessageCircle } from 'lucide-react'
import { BloqueAnuncio } from '@/components/busqueda/BloqueAnuncio'
import type { Metadata } from 'next'
import { getServerSession } from 'next-auth'
import Image from 'next/image'
import Link from 'next/link'
import { notFound, permanentRedirect } from 'next/navigation'

import { GaleriaPerfil } from '@/components/perfil/GaleriaPerfil'
import { RegistrarVisto } from '@/components/perfil/RegistrarVisto'
import { BotonCorazon } from '@/components/votos/BotonCorazon'
import { BotonReportarPerfil } from '@/components/reportes/BotonReportarPerfil'
import { Badge } from '@/components/ui/Badge'
import { clasesBoton } from '@/components/ui/Button'
import { BackButton } from '@/components/ui/BackButton'
import { Card } from '@/components/ui/Card'
import { CheckWhatsApp } from '@/components/ui/CheckWhatsApp'
import { authOptions } from '@/lib/auth'

import { EQUIPOS, PROVINCIAS } from '@/lib/constantes'
import { decryptField } from '@/lib/db/encrypt'
import { telDesdeE164 } from '@/lib/telefono'
import {
  AVISO_WHATSAPP,
  ciudadesCubiertas,
  construirJsonLd,
  construirJsonLdBreadcrumbList,
  construirJsonLdOrganization,
  construirMetadata,
  etiquetaMatricula,
  jsonLdParaScript,
  nombreMostrado,
  provinciasCubiertas,
  rubroPrincipal,
} from '@/lib/perfil-publico'
import { urlRedSocial } from '@/schemas/perfil'
import { estadoVoto } from '@/services/votos'
import { obtenerPerfilPublico, obtenerSlugAlias } from '@/services/perfil-publico'

export const dynamic = 'force-dynamic'

type PageProps = {
  params: Promise<{ slug: string }>
}

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const { slug } = await params
  const slugReal = (await obtenerSlugAlias(slug)) ?? slug
  const perfil = await obtenerPerfilPublico(slugReal)

  if (!perfil) {
    return {
      title: 'Perfil no disponible',
      robots: { index: false, follow: false },
    }
  }

  return construirMetadata(perfil)
}

export default async function PerfilPublicoPage({
  params,
}: PageProps): Promise<React.ReactElement> {
  const { slug } = await params
  const slugAlias = await obtenerSlugAlias(slug)

  if (slugAlias) permanentRedirect(`/${slugAlias}`)

  const perfil = await obtenerPerfilPublico(slug)

  if (!perfil) notFound()

  const session = await getServerSession(authOptions)
  const clienteId = session?.user.role === 'CLIENT' ? session.user.id : null
  const logueado = Boolean(session?.user)

  const voto = await estadoVoto({ profileId: perfil.id, clientId: clienteId })

  const esEmpresa = perfil.type === 'COMPANY'
  const nombre = nombreMostrado(perfil)
  const inicial = nombre.trim().charAt(0).toUpperCase() || '?'
  const avatarMostrado = perfil.avatarUrl ?? (esEmpresa ? perfil.logoUrl : null)
  const rubro = rubroPrincipal(perfil)
  const matricula = etiquetaMatricula(perfil)
  const provinciaBase = perfil.baseCity ? PROVINCIAS[perfil.baseCity.province as keyof typeof PROVINCIAS] : null
  const ubicacion = [perfil.baseCity?.name, provinciaBase?.nombre].filter(Boolean).join(', ')

  const ciudades = ciudadesCubiertas(perfil)
  const provincias = provinciasCubiertas(perfil)

  const volverHref =
    rubro && provinciaBase ? `/${provinciaBase.slug}/${rubro.slug}` : '/buscar'
  const volverTexto =
    rubro && provinciaBase
      ? `Volver a ${rubro.name} en ${provinciaBase.nombre}`
      : 'Volver al buscador'

  const jsonLd = construirJsonLd(
    perfil,
    process.env.NEXTAUTH_URL ?? 'http://localhost:3000',
  )

  const descripcion = perfil.description?.trim() || perfil.shortBio?.trim()

  const facebook = urlRedSocial(perfil.facebookUrl, 'facebook')
  const instagram = urlRedSocial(perfil.instagramUrl, 'instagram')

  // Teléfono para enlace "Llamar" (usamos el mismo número de WhatsApp)
  const telefonoE164 = decryptField(perfil.whatsappE164)
  const hrefLlamar = telefonoE164 ? `tel:${telDesdeE164(telefonoE164)}` : null

  return (
    <article className="bg-[#F4F8FF] pb-[calc(9rem_+_env(safe-area-inset-bottom))] sm:pb-12">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: jsonLdParaScript(jsonLd) }}
      />
      <RegistrarVisto
        perfil={{
          slug: perfil.slug,
          name: nombre,
          category: rubro?.name ?? '',
          city: ubicacion || null,
          imageUrl: perfil.images[0]?.url ?? perfil.avatarUrl ?? perfil.logoUrl ?? null,
        }}
      />
      <div className="mx-auto max-w-6xl px-4 pt-6">
        {/* Cabecera navy */}
        <div className="rounded-card border border-line-card bg-[linear-gradient(180deg,#050B1A,#0A1F4D)] p-4 md:p-6">
          {perfil.bannerImage && !perfil.bannerImage.isHidden && (
            <div className="mb-4 overflow-hidden rounded-lg">
              <Image
                src={perfil.bannerImage.url}
                alt={`Banner de ${nombre}`}
                width={perfil.bannerImage.width}
                height={perfil.bannerImage.height}
                className="h-36 w-full object-cover sm:h-52"
              />
            </div>
          )}

          <div>
            <div className="flex flex-wrap gap-2">
              {esEmpresa && perfil.companyVerifiedAt && (
                <Badge tono="azul">Comprobamos los datos de esta empresa.</Badge>
              )}
              {matricula && <Badge tono="azul">El profesional informó su matrícula.</Badge>}
            </div>

            <div className="mt-4 flex items-start gap-4">
              <div className="flex h-20 w-20 shrink-0 items-center justify-center overflow-hidden rounded-full border-4 border-white/90 bg-[#0B63E5] sm:h-24 sm:w-24">
                {avatarMostrado ? (
                  <Image
                    src={avatarMostrado}
                    alt={`Foto de perfil de ${nombre}`}
                    width={96}
                    height={96}
                    className="h-full w-full object-cover"
                  />
                ) : (
                  <span
                    aria-hidden="true"
                    className="font-display text-3xl font-extrabold text-white sm:text-4xl"
                  >
                    {inicial}
                  </span>
                )}
              </div>

              <div className="min-w-0">
                <h1 className="text-balance break-words font-display text-[clamp(2.25rem,8vw,4.25rem)] font-extrabold leading-[0.95] tracking-tight text-white">
                  {nombre}
                  {perfil.whatsappVerifiedAt && (
                    <CheckWhatsApp className="ml-2 inline-flex h-6 w-6 align-middle sm:h-7 sm:w-7" />
                  )}
                </h1>

                {esEmpresa && perfil.teamSize && (
                  <p className="mt-2 font-mono text-sm uppercase tracking-wide">
                    {EQUIPOS[perfil.teamSize as keyof typeof EQUIPOS]}
                  </p>
                )}

                {ubicacion && (
                  <p className="mt-3 flex items-start gap-2 break-words text-base font-bold text-white">
                    <MapPin aria-hidden className="mt-0.5 h-5 w-5 shrink-0" />
                    {ubicacion}
                  </p>
                )}
              </div>
            </div>

            <div className="mt-5 flex flex-wrap gap-2">
              {perfil.categories.map(({ category }) => (
                <Badge key={category.slug}>{category.name}</Badge>
              ))}
            </div>

            {perfil.subcategories.length > 0 && (
              <p className="mt-3 break-words text-sm leading-snug text-[#C7D6F2]">
                <span className="font-mono text-xs uppercase tracking-wide text-[#22D3EE]">
                  También hace
                </span>{' '}
                {perfil.subcategories
                  .map(({ subcategory }) => subcategory.name)
                  .join(' · ')}
              </p>
            )}

            {matricula && (
              <p className="mt-3 font-mono text-xs uppercase tracking-wide">
                {matricula}
              </p>
            )}
          </div>
        </div>

        {/* Botón Volver */}
        <div className="mt-4 sm:hidden">
          <BackButton fallbackHref={volverHref} texto={volverTexto} />
        </div>

        <div className="mt-4 grid gap-8 lg:grid-cols-[minmax(0,1.55fr)_minmax(0,1fr)] lg:gap-10">
          <div className="min-w-0 space-y-8">
            <GaleriaPerfil imagenes={perfil.images} nombre={nombre} />

            {/* Anuncio AdSense — después de la galería, lejos del botón WhatsApp */}
            <BloqueAnuncio slot="perfilFinal" />

            <section aria-labelledby="sobre-el-trabajo">
              <h2
                id="sobre-el-trabajo"
                className="font-display text-3xl font-extrabold tracking-tight text-ink"
              >
                Sobre el trabajo
              </h2>

              <p className="mt-4 max-w-prose whitespace-pre-line break-words text-base leading-relaxed text-ink/90">
                {descripcion ?? 'Este profesional todavía no cargó una descripción.'}
              </p>
            </section>

            <section aria-labelledby="zonas-de-cobertura">
              <h2
                id="zonas-de-cobertura"
                className="font-display text-3xl font-extrabold tracking-tight text-ink"
              >
                Dónde atiende
              </h2>

              {perfil.coversWholeProvince && provinciaBase && (
                <p className="mt-3 text-sm font-bold">
                  Atiende toda la provincia de {provinciaBase.nombre}.
                </p>
              )}

              <ul className="mt-4 flex flex-wrap gap-2">
                {ciudades.map((ciudad) => (
                  <li key={ciudad}>
                    <Badge>{ciudad}</Badge>
                  </li>
                ))}

                {provincias
                  .filter(
                    (provincia) =>
                      !perfil.baseCity || provincia !== perfil.baseCity.province,
                  )
                  .map((provincia) => (
                    <li key={provincia}>
                      <Badge>{PROVINCIAS[provincia].nombre}</Badge>
                    </li>
                  ))}
              </ul>
            </section>
          </div>

          <aside className="lg:sticky lg:top-6 lg:self-start">
            <Card className="space-y-5 p-4 sm:p-5 rounded-xl border border-line bg-white shadow-sm">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div className="min-w-0 flex-1">
                  <p className="font-mono text-xs uppercase tracking-wide">Confianza</p>
                  <p className="mt-1 break-words text-sm font-bold leading-snug">
                    {voto.motivo === 'SIN_SESION'
                      ? 'Ingresá como cliente para valorar.'
                      : 'Los corazones los dejan clientes que ya contactaron.'}
                  </p>
                </div>

                <BotonCorazon
                  profileId={perfil.id}
                  corazones={voto.corazones}
                  votado={voto.votado}
                  puedeVotar={voto.puedeVotar}
                  motivo={voto.motivo}
                  horasRestantes={voto.horasRestantes}
                />
              </div>

              <a
                href={`/api/contacto/${perfil.slug}`}
                target="_blank"
                rel="noopener noreferrer"
                aria-label={`Contactar a ${nombre} por WhatsApp`}
                className={clasesBoton('whatsapp', 'w-full gap-2 justify-center')}
              >
                <MessageCircle aria-hidden className="h-4 w-4 shrink-0" />
                Escribir por WhatsApp
              </a>

              {hrefLlamar && (
                <a
                  href={hrefLlamar}
                  aria-label={`Llamar a ${nombre}`}
                  className={clasesBoton('secondary', 'w-full gap-2')}
                >
                  <Phone aria-hidden className="h-4 w-4 shrink-0" />
                  Llamar por teléfono
                </a>
              )}

              {(facebook || instagram) && (
                <div className="grid gap-2">
                  {facebook && (
                    <a
                      href={facebook}
                      target="_blank"
                      rel="noopener noreferrer"
                      aria-label={`Facebook de ${nombre}`}
                      className={clasesBoton('secondary', 'w-full gap-2')}
                    >
                      <Facebook aria-hidden className="h-4 w-4 shrink-0" />
                      Facebook
                    </a>
                  )}

                  {instagram && (
                    <a
                      href={instagram}
                      target="_blank"
                      rel="noopener noreferrer"
                      aria-label={`Instagram de ${nombre}`}
                      className={clasesBoton('secondary', 'w-full gap-2')}
                    >
                      <Instagram aria-hidden className="h-4 w-4 shrink-0" />
                      Instagram
                    </a>
                  )}
                </div>
              )}

              {!logueado && (
                <Link
                  href="/login"
                  className="block break-words text-xs font-bold leading-tight underline decoration-2 underline-offset-2"
                >
                  ¿Lo contrataste? Entrá y dejá tu opinión.
                </Link>
              )}

              {perfil.whatsappVerifiedAt && (
                <p className="break-words border-t border-line pt-4 text-xs leading-snug text-muted">
                  {AVISO_WHATSAPP}
                </p>
              )}

              <BotonReportarPerfil slug={perfil.slug} />
            </Card>
          </aside>
        </div>

        <div
          data-barra-contacto-perfil="true"
          className="fixed inset-x-0 bottom-[calc(3.5rem_+env(safe-area-inset-bottom))] z-40 border-t border-line-card bg-white p-3 shadow-suave sm:hidden"
        >
          <div className="grid grid-cols-2 gap-2">
            {hrefLlamar && (
              <a
                href={hrefLlamar}
                aria-label={`Llamar a ${nombre}`}
                className={clasesBoton('secondary', 'w-full gap-2 justify-center')}
              >
                <Phone aria-hidden className="h-4 w-4 shrink-0" />
                Llamar por teléfono
              </a>
            )}
            <a
              href={`/api/contacto/${perfil.slug}`}
              target="_blank"
              rel="noopener noreferrer"
              aria-label={`Contactar a ${nombre} por WhatsApp`}
              className={clasesBoton('whatsapp', 'w-full gap-2 justify-center')}
            >
              <MessageCircle aria-hidden className="h-4 w-4 shrink-0" />
              Escribir por WhatsApp
            </a>
          </div>
        </div>
      </div>
    </article>
  )
}
