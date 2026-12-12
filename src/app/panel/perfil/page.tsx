import type { Metadata } from 'next'
import { getServerSession } from 'next-auth'

import { authOptions } from '@/lib/auth'
import { prisma } from '@/lib/prisma'
import { PanelLayout } from '@/components/panel/PanelLayout'
import { SubidorAvatar } from '@/components/panel/SubidorAvatar'
import { FormularioPerfil } from '@/components/perfil/FormularioPerfil'
import { obtenerCatalogoPerfil } from '@/services/catalogo'
import { obtenerPerfilParaEditar } from '@/services/perfil'

export const metadata: Metadata = {
  title: 'Mi perfil',
  robots: { index: false, follow: false },
}

/**
 * Panel de perfil.
 *
 * El catálogo entero (8 grupos, 57 rubros, 240 subcategorías, 82 ciudades) se
 * carga en el servidor y se pasa como props. Pesa poco y no cambia dentro de
 * una sesión: pedirlo por una ruta aparte sería una request de más en cada
 * apertura del formulario.
 */
export const dynamic = 'force-dynamic'

export default async function PaginaPerfil(): Promise<React.ReactElement> {
  const sesion = await getServerSession(authOptions)

  if (!sesion?.user?.id) {
    return (
      <div className="mx-auto max-w-6xl px-4 py-8">
        <p className="error">Necesitás iniciar sesión.</p>
      </div>
    )
  }

  const [perfil, catalogo] = await Promise.all([
    obtenerPerfilParaEditar(sesion.user.id),
    obtenerCatalogoPerfil(),
  ])

  return (
    <PanelLayout
      titulo="Mi perfil"
      descripcion="Esto es lo que ven los clientes cuando te buscan. Con más detalle, te eligen más."
    >
      {perfil ? (
        <div className="space-y-6">
          <SubidorAvatar avatarUrlInicial={perfil.avatarUrl} nombre={perfil.name} />
          <FormularioPerfil datos={perfil} grupos={catalogo.grupos} ciudades={catalogo.ciudades} />
        </div>
      ) : (
        <div className="tarjeta p-8">
          <p className="error">No encontramos tu perfil. Escribinos y lo revisamos.</p>
        </div>
      )}
    </PanelLayout>
  )
}