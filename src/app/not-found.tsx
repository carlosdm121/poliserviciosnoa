import { ButtonLink } from '@/components/ui/Button'
import { Card } from '@/components/ui/Card'

export const metadata = {
  title: 'Página no encontrada | PoliserviciosNOA',
  robots: { index: false, follow: false },
}

/**
 * 404 con la marca del sitio. Nunca deja al visitante sin salida: siempre
 * hay un enlace al buscador.
 */
export default function NotFoundPage(): React.ReactElement {
  return (
    <div className="mx-auto max-w-4xl px-4 py-12 sm:py-20">
      <Card className="p-10 text-center sm:p-16">
        <h1 className="text-display font-extrabold tracking-tight text-ink">
          No está por acá
        </h1>
        <p className="mt-6 text-lg leading-relaxed text-muted">
          No encontramos esa página. Puede que el profesional haya dejado de
          publicar o que la dirección esté mal escrita.
        </p>
        <div className="mt-10 flex flex-col items-center gap-4 sm:flex-row sm:justify-center">
          <ButtonLink href="/buscar" className="px-8">
            Ir al buscador
          </ButtonLink>
          <ButtonLink href="/" variante="secondary" className="px-8">
            Volver a la home
          </ButtonLink>
        </div>
      </Card>
    </div>
  )
}
