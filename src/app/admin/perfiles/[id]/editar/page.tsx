import Link from 'next/link'
import { notFound, redirect } from 'next/navigation'

import { adminGuardarPerfil } from '@/app/actions/admin/editar-perfil'
import { SubidorFotosAdmin } from '@/components/admin/SubidorFotosAdmin'
import { FormularioPerfil } from '@/components/perfil/FormularioPerfil'
import { exigirAccesoPagina } from '@/lib/admin-auth'
import { perfilDetalleAdmin } from '@/services/admin'
import { obtenerCatalogoPerfil } from '@/services/catalogo'
import { listarImagenes } from '@/services/galeria'
import { obtenerPerfilParaEditarPorId } from '@/services/perfil'

export const metadata = { title: 'Editar perfil', robots: { index: false, follow: false } }
export const dynamic = 'force-dynamic'

/**
 * Edición de un perfil existente desde el panel.
 *
 * Solo ADMIN: el moderador vuelve a la ficha sin cargar ningún servicio.
 * Reusa el formulario del titular en modo `edicion-admin`; la acción de
 * guardado llega por prop para que el formulario no importe nada de admin.
 */
export default async function PaginaEditar({
  params,
}: {
  params: Promise<{ id: string }>
}) {
  const { id } = await params
  const actor = await exigirAccesoPagina('perfiles')

  if (actor.role !== 'ADMIN') {
    redirect(`/admin/perfiles/${id}`)
  }

  const [perfil, editable, catalogo, imagenes] = await Promise.all([
    perfilDetalleAdmin(id),
    obtenerPerfilParaEditarPorId(id),
    obtenerCatalogoPerfil(),
    listarImagenes(id),
  ])

  if (!perfil || !editable) notFound()

  return (
    <div className="mx-auto max-w-5xl px-4 py-8">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <p className="etiqueta">Panel · Perfiles</p>
          <h1 className="mt-2 text-3xl font-black uppercase tracking-tight">Editar perfil</h1>
          <p className="mt-1 text-xl font-bold">{perfil.name}</p>
          <p className="text-muted">
            La dirección pública no cambia al renombrar el perfil: sigue siendo /{perfil.slug}.
          </p>
        </div>
        <Link href={`/admin/perfiles/${perfil.id}`} className="btn-secundario">
          Volver a la ficha
        </Link>
      </div>

      {!perfil.user.emailVerified ? (
        <div className="tarjeta mt-6 p-4" role="alert">
          <p>El email no está verificado. El perfil no se va a publicar hasta verificarlo.</p>
          <Link
            href={`/admin/perfiles/${perfil.id}#verificar-email`}
            className="btn-secundario mt-3 inline-block"
          >
            Verificar el email a mano
          </Link>
        </div>
      ) : null}

      <div className="mt-6">
        <FormularioPerfil
          modo="edicion-admin"
          datos={editable}
          grupos={catalogo.grupos}
          ciudades={catalogo.ciudades}
          guardarPerfilAdmin={adminGuardarPerfil}
        />
      </div>

      <section className="tarjeta mt-6 p-4">
        <h2 className="font-black uppercase">Fotos</h2>
        <SubidorFotosAdmin
          profileId={perfil.id}
          imagenesIniciales={imagenes}
          publicadoInicial={perfil.isPublished}
        />
      </section>
    </div>
  )
}
