'use client'

import { useCallback, useEffect, useRef, useState } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { useSession } from 'next-auth/react'
import { Bell, X } from 'lucide-react'

export type NotificacionCampana = {
  id: string
  tipo: string
  titulo: string
  mensaje: string
  url: string
  leidaEn: string | null
  createdAt: string
}

export type EstadoCampana = 'cargando' | 'ok' | 'anon' | 'error'

/** Tope visual del badge: a partir de 10 se muestra «9+». */
export function textoBadge(noLeidas: number): string | null {
  if (noLeidas <= 0) return null
  return noLeidas > 9 ? '9+' : String(noLeidas)
}

const EVENTO_AVISOS_ACTUALIZADOS = 'noa:notificaciones-actualizadas'

/** Avisa a las demás campanas montadas que recarguen sus avisos. */
function avisarAvisosActualizados(): void {
  window.dispatchEvent(new Event(EVENTO_AVISOS_ACTUALIZADOS))
}

const CLASES_BOTON: Record<'marca' | 'header', string> = {
  marca: 'bg-white/15 text-white hover:bg-white/25 focus-visible:ring-white',
  header:
    'bg-noa-blue/10 text-noa-blue hover:bg-noa-blue hover:text-white focus-visible:ring-noa-blue/40 lg:bg-white/15 lg:text-white lg:hover:bg-white/25 lg:focus-visible:ring-white',
}

type VistaProps = {
  abierto: boolean
  estado: EstadoCampana
  items: NotificacionCampana[]
  noLeidas: number
  tono?: 'marca' | 'header'
  onAlternar: () => void
  onCerrar: () => void
  onMarcarTodas: () => void
  onAbrirItem: (item: NotificacionCampana) => void
}

/** Vista sin estado propio para poder probarla por SSR como el resto de la UI. */
export function CampanaNotificacionesVista({
  abierto,
  estado,
  items,
  noLeidas,
  tono = 'marca',
  onAlternar,
  onCerrar,
  onMarcarTodas,
  onAbrirItem,
}: VistaProps): React.ReactElement {
  const badge = textoBadge(noLeidas)

  return (
    <>
      <button
        type="button"
        onClick={onAlternar}
        aria-label={noLeidas > 0 ? `Notificaciones, ${noLeidas} sin leer` : 'Notificaciones'}
        aria-expanded={abierto}
        aria-controls="campana-notificaciones-panel"
        className={`relative inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-full transition-colors focus-visible:outline-none focus-visible:ring-2 ${CLASES_BOTON[tono]}`}
      >
        <Bell className="h-5 w-5" aria-hidden="true" />
        {badge && (
          <span
            data-testid="campana-badge"
            aria-hidden="true"
            className="absolute -right-0.5 -top-0.5 inline-flex h-5 min-w-5 items-center justify-center rounded-full bg-noa-navy px-1 text-[10px] font-bold leading-none text-white ring-2 ring-paper"
          >
            {badge}
          </span>
        )}
      </button>

      {abierto && (
        <div
          id="campana-notificaciones-panel"
          role="dialog"
          aria-label="Notificaciones"
          className="absolute right-0 top-12 z-50 w-72 max-w-[calc(100vw-1.5rem)] rounded-2xl border border-line-card bg-paper p-3 text-ink shadow-suave"
        >
          <div className="flex items-start justify-between gap-2">
            <p className="text-sm font-extrabold text-ink">Notificaciones</p>
            <button
              type="button"
              onClick={onCerrar}
              aria-label="Cerrar notificaciones"
              className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-full text-muted transition-colors hover:bg-surface focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-noa-blue/40"
            >
              <X className="h-4 w-4" aria-hidden="true" />
            </button>
          </div>

          {estado === 'anon' && (
            <p className="mt-1 text-xs leading-relaxed text-muted">
              Ingresá para ver tus avisos.{' '}
              <Link href="/login" className="font-semibold text-noa-blue hover:underline">
                Ingresar
              </Link>
            </p>
          )}

          {estado === 'error' && (
            <p className="mt-1 text-xs leading-relaxed text-muted">
              No pudimos cargar tus avisos.
            </p>
          )}

          {estado === 'cargando' && (
            <p className="mt-1 text-xs leading-relaxed text-muted">Cargando avisos…</p>
          )}

          {estado === 'ok' && items.length === 0 && (
            <p className="mt-1 text-xs leading-relaxed text-muted">
              No tenés avisos todavía.
            </p>
          )}

          {estado === 'ok' && items.length > 0 && (
            <>
              <ul className="mt-2 max-h-80 space-y-1 overflow-y-auto">
                {items.map((item) => (
                  <li key={item.id}>
                    <button
                      type="button"
                      onClick={() => onAbrirItem(item)}
                      className="flex w-full items-start gap-2 rounded-xl p-2 text-left transition-colors hover:bg-surface focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-noa-blue/40"
                    >
                      <span
                        aria-hidden="true"
                        className={`mt-1.5 h-2 w-2 shrink-0 rounded-full ${item.leidaEn ? 'bg-transparent' : 'bg-noa-blue'}`}
                      />
                      <span className="min-w-0">
                        <span className="block text-xs font-bold text-ink">
                          {item.titulo}
                        </span>
                        <span className="mt-0.5 block text-xs leading-relaxed text-muted">
                          {item.mensaje}
                        </span>
                        <span className="mt-1 block text-[11px] text-muted">
                          {new Date(item.createdAt).toLocaleString('es-AR')}
                        </span>
                      </span>
                    </button>
                  </li>
                ))}
              </ul>

              {noLeidas > 0 && (
                <button
                  type="button"
                  onClick={onMarcarTodas}
                  className="mt-2 min-h-11 w-full rounded-xl px-2 text-xs font-semibold text-noa-blue transition-colors hover:bg-surface focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-noa-blue/40"
                >
                  Marcar todas leídas
                </button>
              )}
            </>
          )}
        </div>
      )}
    </>
  )
}

/**
 * Campana de avisos in-app. Carga al montar y al abrir; sin polling ni push.
 * Si no hay sesión no llama a la API: invita a ingresar.
 */
export function CampanaNotificaciones({
  tono = 'marca',
}: {
  tono?: 'marca' | 'header'
} = {}): React.ReactElement {
  const { status } = useSession()
  const router = useRouter()
  const [abierto, setAbierto] = useState(false)
  const [estado, setEstado] = useState<EstadoCampana>('cargando')
  const [items, setItems] = useState<NotificacionCampana[]>([])
  const [noLeidas, setNoLeidas] = useState(0)
  const contenedorRef = useRef<HTMLDivElement>(null)

  const cargar = useCallback(async () => {
    if (status !== 'authenticated') {
      setEstado(status === 'loading' ? 'cargando' : 'anon')
      setItems([])
      setNoLeidas(0)
      return
    }

    try {
      const res = await fetch('/api/notificaciones', { cache: 'no-store' })

      if (res.status === 401) {
        setEstado('anon')
        setItems([])
        setNoLeidas(0)
        return
      }

      if (!res.ok) throw new Error('No pudimos cargar tus avisos.')

      const datos = (await res.json()) as {
        items: NotificacionCampana[]
        noLeidas: number
      }
      setItems(datos.items)
      setNoLeidas(datos.noLeidas)
      setEstado('ok')
    } catch {
      setEstado('error')
    }
  }, [status])

  useEffect(() => {
    void cargar()
  }, [cargar])

  useEffect(() => {
    function alActualizarAvisos(): void {
      void cargar()
    }

    window.addEventListener(EVENTO_AVISOS_ACTUALIZADOS, alActualizarAvisos)
    return () => window.removeEventListener(EVENTO_AVISOS_ACTUALIZADOS, alActualizarAvisos)
  }, [cargar])

  useEffect(() => {
    if (!abierto) return

    function alHacerClic(evento: MouseEvent): void {
      if (!contenedorRef.current?.contains(evento.target as Node)) setAbierto(false)
    }
    function alPresionarTecla(evento: KeyboardEvent): void {
      if (evento.key === 'Escape') setAbierto(false)
    }

    document.addEventListener('mousedown', alHacerClic)
    document.addEventListener('keydown', alPresionarTecla)
    return () => {
      document.removeEventListener('mousedown', alHacerClic)
      document.removeEventListener('keydown', alPresionarTecla)
    }
  }, [abierto])

  function alternar(): void {
    const siguiente = !abierto
    setAbierto(siguiente)
    if (siguiente) void cargar()
  }

  async function marcarTodas(): Promise<void> {
    try {
      const res = await fetch('/api/notificaciones', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ todas: true }),
      })
      if (!res.ok) return
      avisarAvisosActualizados()
      setNoLeidas(0)
      setItems((previos) =>
        previos.map((item) =>
          item.leidaEn ? item : { ...item, leidaEn: new Date().toISOString() },
        ),
      )
    } catch {
      // Si falla la red, el badge queda como estaba.
    }
  }

  async function abrirItem(item: NotificacionCampana): Promise<void> {
    if (!item.leidaEn) {
      try {
        const res = await fetch('/api/notificaciones', {
          method: 'PATCH',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ id: item.id }),
        })
        if (res.ok) avisarAvisosActualizados()
      } catch {
        // Navegamos igual: se puede volver a marcar al abrir de nuevo.
      }
    }
    router.push(item.url)
  }

  return (
    <div ref={contenedorRef} className="relative shrink-0">
      <CampanaNotificacionesVista
        abierto={abierto}
        estado={estado}
        items={items}
        noLeidas={noLeidas}
        tono={tono}
        onAlternar={alternar}
        onCerrar={() => setAbierto(false)}
        onMarcarTodas={() => void marcarTodas()}
        onAbrirItem={(item) => void abrirItem(item)}
      />
    </div>
  )
}
