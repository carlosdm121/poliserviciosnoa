'use client'

import { useState, FormEvent, useRef, useEffect } from 'react'
import { Send, Bot, Loader2, X, Sparkles, MessageSquare } from 'lucide-react'

import { Button } from '@/components/ui/Button'
import { Input } from '@/components/ui/Input'
import { Card } from '@/components/ui/Card'
import { cn } from '@/lib/cn'

type Mensaje = {
  id: string
  rol: 'usuario' | 'asistente'
  contenido: string
  items?: AsistenteItem[]
  parametros?: AsistenteParams
}

type AsistenteItem = {
  id: string
  slug: string
  nombre: string
  rubro: string
  provincia: string
  ciudad?: string
  puntajeBayesiano: number
  cantidadResenas: number
  promedioResenas: number
  logoUrl: string | null
  avatarUrl: string | null
  companyVerified: boolean
  whatsappVerified: boolean
  heartsCount: number
}

type AsistenteParams = {
  rubro?: string
  provincia?: string
  ciudad?: string
  limite?: number
}

type AsistenteResponse = {
  tipo: 'recomendaciones' | 'pregunta' | 'sin_resultados' | 'error'
  respuesta: string
  items?: AsistenteItem[]
  parametros?: AsistenteParams
  necesita?: { rubro: boolean; provincia: boolean }
  error?: string
}

const EJEMPLOS = [
  'Necesito plomero en Tafí del Valle',
  'Electricista urgente en Salta capital',
  'Gasista matriculado para calefón',
  'Pintor para exterior en Yerba Buena',
  'Cerrajero cerca de San Miguel de Tucumán'
]

export function AsistenteIA(): React.ReactElement {
  const [mensajes, setMensajes] = useState<Mensaje[]>([])
  const [input, setInput] = useState('')
  const [cargando, setCargando] = useState(false)
  const [mostrarEjemplos, setMostrarEjemplos] = useState(true)
  const scrollRef = useRef<HTMLDivElement>(null)
  const inputRef = useRef<HTMLInputElement>(null)

  // Auto-scroll al último mensaje
  useEffect(() => {
    scrollRef.current?.scrollIntoView({ behavior: 'smooth' })
  }, [mensajes])

  const enviarMensaje = async (e: FormEvent) => {
    e.preventDefault()
    if (!input.trim() || cargando) return

    const mensajeUsuario: Mensaje = {
      id: crypto.randomUUID(),
      rol: 'usuario',
      contenido: input.trim()
    }

    setMensajes(prev => [...prev, mensajeUsuario])
    setInput('')
    setCargando(true)
    setMostrarEjemplos(false)

    try {
      const res = await fetch('/api/asistente', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ mensaje: input.trim() })
      })

      const data: AsistenteResponse = await res.json()

      const mensajeAsistente: Mensaje = {
        id: crypto.randomUUID(),
        rol: 'asistente',
        contenido: data.respuesta,
        items: data.items,
        parametros: data.parametros
      }

      setMensajes(prev => [...prev, mensajeAsistente])
    } catch {
      setMensajes(prev => [...prev, {
        id: crypto.randomUUID(),
        rol: 'asistente',
        contenido: 'Ups, hubo un error. Probá de nuevo en un momento.'
      }])
    } finally {
      setCargando(false)
    }
  }

  const usarEjemplo = (ejemplo: string) => {
    setInput(ejemplo)
    inputRef.current?.focus()
  }

  const limpiarChat = () => {
    setMensajes([])
    setMostrarEjemplos(true)
  }

  return (
    <div className="w-full max-w-2xl mx-auto">
      {/* Header */}
      <div className="flex items-center justify-between mb-4">
        <div className="flex items-center gap-2">
          <div className="p-2 rounded-full bg-noa-blue/10">
            <Sparkles className="h-5 w-5 text-noa-blue" aria-hidden="true" />
          </div>
          <div>
            <h3 className="font-extrabold text-ink">Asistente IA</h3>
            <p className="text-xs text-muted">Ranking bayesiano • Reseñas reales</p>
          </div>
        </div>
        {mensajes.length > 0 && (
          <Button
            variante="ghost"
            onClick={limpiarChat}
            className="text-muted hover:text-ink px-2 py-1"
            aria-label="Limpiar conversación"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </Button>
        )}
      </div>

      {/* Ejemplos */}
      {mostrarEjemplos && mensajes.length === 0 && (
        <div className="mb-4">
          <p className="text-xs font-semibold text-muted mb-2">Probá con:</p>
          <div className="flex flex-wrap gap-2">
            {EJEMPLOS.map((ej, i) => (
              <Button
                key={i}
                variante="secondary"
                onClick={() => usarEjemplo(ej)}
                className="text-xs h-auto px-3 py-1.5"
              >
                {ej}
              </Button>
            ))}
          </div>
        </div>
      )}

      {/* Chat */}
      <Card className="flex-1 flex flex-col min-h-[300px] max-h-[500px] overflow-hidden">
        <div className="flex-1 overflow-y-auto p-4 space-y-4" role="log" aria-live="polite">
          {mensajes.length === 0 && !mostrarEjemplos && (
            <div className="text-center text-muted py-8">
              <MessageSquare className="h-12 w-12 mx-auto mb-2 opacity-30" />
              <p>Escribí qué necesitás y te recomiendo profesionales</p>
            </div>
          )}

          {mensajes.map((msg) => (
            <div
              key={msg.id}
              className={cn(
                'flex gap-3',
                msg.rol === 'usuario' && 'flex-row-reverse'
              )}
            >
              <div
                className={cn(
                  'flex-shrink-0 w-8 h-8 rounded-full flex items-center justify-center',
                  msg.rol === 'usuario'
                    ? 'bg-noa-blue text-white'
                    : 'bg-noa-blue/10 text-noa-blue'
                )}
                aria-hidden="true"
              >
                {msg.rol === 'usuario' ? (
                  <span className="text-xs font-bold">Vos</span>
                ) : (
                  <Bot className="h-4 w-4" />
                )}
              </div>

              <div
                className={cn(
                  'max-w-[80%] rounded-2xl px-4 py-2',
                  msg.rol === 'usuario'
                    ? 'bg-noa-blue text-white rounded-br-none'
                    : 'bg-surface border border-line rounded-bl-none'
                )}
              >
                <p className="text-sm">{msg.contenido}</p>

                {/* Tarjetas de recomendaciones */}
                {msg.items && msg.items.length > 0 && (
                  <div className="mt-3 space-y-2">
                    {msg.items.map((item) => (
                      <a
                        key={item.id}
                        href={`/p/${item.slug}`}
                        className="flex items-center gap-3 p-2 rounded-xl bg-paper/50 border border-line/50 hover:bg-paper transition-colors"
                        target="_blank"
                        rel="noopener noreferrer"
                      >
                        {(item.avatarUrl || item.logoUrl) && (
                          <img
                            src={item.avatarUrl ?? item.logoUrl ?? ''}
                            alt=""
                            className="w-10 h-10 rounded-full object-cover"
                          />
                        )}
                        <div className="flex-1 min-w-0">
                          <p className="font-semibold text-ink truncate">{item.nombre}</p>
                          <div className="flex items-center gap-2 text-xs text-muted">
                            <span className="flex items-center gap-1">
                              <span className="text-yellow-500">★</span>
                              {item.promedioResenas > 0
                                ? item.promedioResenas.toFixed(1)
                                : '—'}
                            </span>
                            <span>·</span>
                            <span>
                              {item.cantidadResenas} {item.cantidadResenas === 1 ? 'reseña' : 'reseñas'}
                            </span>
                            {item.companyVerified && (
                              <span className="px-1.5 py-0.5 text-[10px] font-medium bg-green-100 text-green-700 rounded">Verificada</span>
                            )}
                          </div>
                        </div>
                        <span className="text-noa-blue font-medium text-sm">Ver</span>
                      </a>
                    ))}
                  </div>
                )}
              </div>
            </div>
          ))}

          {cargando && (
            <div className="flex gap-3">
              <div className="flex-shrink-0 w-8 h-8 rounded-full bg-noa-blue/10 flex items-center justify-center">
                <Bot className="h-4 w-4 text-noa-blue" />
              </div>
              <div className="flex items-center gap-2 px-4 py-2 bg-surface border border-line rounded-2xl rounded-bl-none">
                <Loader2 className="h-4 w-4 text-noa-blue animate-spin" />
                <span className="text-sm text-muted">Buscando recomendaciones...</span>
              </div>
            </div>
          )}

          <div ref={scrollRef} />
        </div>

        {/* Input */}
        <form onSubmit={enviarMensaje} className="p-4 border-t border-line">
          <div className="flex gap-2">
            <Input
              ref={inputRef}
              id="asistente-input"
              type="search"
              label="Tu mensaje"
              labelOculto
              placeholder="Ej: plomero en Tafí del Valle"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              disabled={cargando}
              className="flex-1"
            />
            <Button
              type="submit"
              disabled={!input.trim() || cargando}
              className="min-h-[48px] px-4 rounded-full bg-noa-blue text-white"
              aria-label="Enviar"
            >
              <Send className="h-4 w-4" aria-hidden="true" />
            </Button>
          </div>
        </form>
      </Card>
    </div>
  )
}

export default AsistenteIA