import type { Metadata } from 'next'
import Link from 'next/link'

import { FormularioPerfil } from '@/components/perfil/FormularioPerfil'
import { SectionTitle } from '@/components/ui/SectionTitle'
import { obtenerCatalogoPerfil } from '@/services/catalogo'
import { VERSION_TERMINOS } from '@/lib/suscripcion'
import { AyudaWhatsAppFlotante } from '@/components/busqueda/AyudaWhatsAppFlotante'

// Render por request: si se prerenderiza, Next no inyecta el nonce de la CSP.
export const dynamic = 'force-dynamic'

export const metadata: Metadata = {
  title: 'Crear cuenta',
  description: 'Publicá tu servicio en PoliserviciosNOA y recibí consultas por WhatsApp.',
  // Página de alta: no tiene sentido en el índice de búsqueda y compite con
  // las páginas de servicios.
  robots: { index: false, follow: true },
}

export default async function PaginaRegistro(): Promise<React.ReactElement> {
  const { grupos, ciudades } = await obtenerCatalogoPerfil()

  return (
    <div className="mx-auto my-12 max-w-[440px] rounded-2xl border border-line bg-white p-6 shadow-md sm:my-20 sm:p-8">
      <SectionTitle etiqueta="Para profesionales" titulo="Creá tu cuenta" como="h1" />

      <p className="mt-4 text-lg leading-relaxed text-muted">
        Es gratis crear la cuenta. Después completás tu perfil, verificás tu WhatsApp y tu servicio
        aparece en las búsquedas. Sin suscripción y sin comisiones.
      </p>

      <div className="mt-10">
        <FormularioPerfil modo="alta" grupos={grupos} ciudades={ciudades} versionTerminos={VERSION_TERMINOS} />
      </div>

      <p className="mt-10 border-t border-line pt-6 text-sm">
        ¿Solo querés buscar un profesional?{' '}
        <Link href="/buscar" className="font-bold underline">
          Andá directo al buscador
        </Link>{' '}
        — no hace falta que te registres.
      </p>
      <AyudaWhatsAppFlotante />
    </div>
  )
}