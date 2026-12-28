'use client'

import { useEffect, useRef, useState } from 'react'

import { Button } from '@/components/ui/Button'
import { Card } from '@/components/ui/Card'
import { cn } from '@/lib/cn'

type BeforeInstallPromptEvent = Event & {
  prompt: () => Promise<void>
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed'; platform: string }>
}

/**
 * Aviso discreto de "Instalar la app".
 *
 * No es invasivo: se muestra una sola vez (se recuerda en localStorage) y
 * desaparece al hacer clic. Solo se instala si el navegador lo soporta
 * (`beforeinstallprompt`) y la app aún no está instalada (`display-mode`).
 */
export function InstalarApp({
  elevarSobreBarra = false,
}: {
  elevarSobreBarra?: boolean
}): React.ReactElement | null {
  const [mostrar, setMostrar] = useState(false)
  const promptRef = useRef<BeforeInstallPromptEvent | null>(null)

  useEffect(() => {
    // Ya instalada o ya se mostró antes: no hacer nada.
    if (
      window.matchMedia('(display-mode: standalone)').matches ||
      localStorage.getItem('poliserviciosnoa:instalar-app-oculto') === '1'
    ) {
      return
    }

    const handler = ((event: Event) => {
      const e = event as BeforeInstallPromptEvent
      e.preventDefault()
      promptRef.current = e
      setMostrar(true)
    }) as EventListener

    window.addEventListener('beforeinstallprompt' as any, handler)
    return () => window.removeEventListener('beforeinstallprompt' as any, handler)
  }, [])

  if (!mostrar || !promptRef.current) return null

  const instalar = async () => {
    const evento = promptRef.current
    if (!evento) return
    await evento.prompt()
    const resultado = await evento.userChoice
    if (resultado.outcome === 'accepted') {
      localStorage.setItem('poliserviciosnoa:instalar-app-oculto', '1')
    }
    setMostrar(false)
  }

  const ocultar = () => {
    localStorage.setItem('poliserviciosnoa:instalar-app-oculto', '1')
    setMostrar(false)
  }

  return (
    <div
      className={cn(
        'fixed inset-x-0 z-20 flex items-center justify-center pointer-events-none',
        elevarSobreBarra
          ? 'bottom-[calc(5.25rem_+_env(safe-area-inset-bottom))] md:bottom-4'
          : 'bottom-4',
      )}
      aria-label="Instalar PoliserviciosNOA como app"
    >
      <Card className="pointer-events-auto animate-[fade-in_0.3s_ease-out] p-4">
        <p className="text-sm font-bold leading-relaxed">
          ¿Instalás PoliserviciosNOA como app? Se abre más rápido y sin barra de navegador.
        </p>
        <div className="mt-3 flex items-center gap-2">
          <Button onClick={instalar} className="min-h-[44px] px-4">
            Instalar
          </Button>
          <button
            type="button"
            onClick={ocultar}
            className="min-h-[44px] rounded-full px-3 text-xs font-medium text-muted underline decoration-1 underline-offset-2 transition-colors hover:text-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-noa-blue/40 focus-visible:ring-offset-2"
          >
            No, gracias
          </button>
        </div>
      </Card>
    </div>
  )
}
