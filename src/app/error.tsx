'use client'

import { Button, ButtonLink } from '@/components/ui/Button'
import { Card } from '@/components/ui/Card'

export const metadata = {
  title: 'Error | PoliserviciosNOA',
  robots: { index: false, follow: false },
}

/**
 * 500 con la marca del sitio. No muestra stack traces ni detalles internos:
 * solo un mensaje honesto y una salida al buscador.
 */
export default function ErrorPage({
  error,
  reset,
}: {
  error: Error & { digest?: string }
  reset: () => void
}): React.ReactElement {
  return (
    <div className="mx-auto max-w-4xl px-4 py-12 sm:py-20">
      <Card className="p-10 text-center sm:p-16">
        <h1 className="text-display font-extrabold tracking-tight text-ink">
          Algo no salió bien
        </h1>
        <p className="mt-6 text-lg leading-relaxed text-muted">
          La página no se pudo cargar. Intentá de nuevo o volvé a la home.
        </p>
        <div className="mt-10 flex flex-col items-center gap-4 sm:flex-row sm:justify-center">
          <Button onClick={reset} className="px-8">
            Reintentar
          </Button>
          <ButtonLink href="/" variante="secondary" className="px-8">
            Volver a la home
          </ButtonLink>
        </div>
      </Card>
    </div>
  )
}
