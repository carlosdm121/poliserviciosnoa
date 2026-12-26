'use client'

import { useState, useCallback } from 'react'
import { normalizarWhatsapp } from '@/lib/phone'

import { Input } from '@/components/ui/Input'
import { Button } from '@/components/ui/Button'
import { cn } from '@/lib/cn'

interface Paso1DatosProps {
  datos: {
    tipo?: 'PERSON' | 'COMPANY'
    nombre?: string
    email?: string
    telefono?: string
    password?: string
  }
  onChange: (nuevos: { tipo?: 'PERSON' | 'COMPANY'; nombre?: string; email?: string; telefono?: string; password?: string }) => void
  error?: string | null
}

export function Paso1Datos({ datos, onChange }: Paso1DatosProps) {
  const [mostrarPassword, setMostrarPassword] = useState(false)

  const actualizar = useCallback((nuevos: any) => onChange(nuevos), [onChange])

  const manejarTelefono = useCallback((valor: string) => {
    actualizar({ telefono: valor })
  }, [actualizar])

  const validar = () => {
    if (!datos.tipo) return 'Elegí si trabajás solo o tenés empresa'
    if (!datos.nombre?.trim()) return 'Escribí tu nombre'
    if (!datos.email?.trim()) return 'Escribí tu email'
    if (!datos.telefono?.trim()) return 'Escribí tu WhatsApp'
    if (!datos.password || datos.password.length < 8) return 'La contraseña necesita al menos 8 caracteres'
    return null
  }

  return (
    <section className="space-y-5" aria-labelledby="paso-1-titulo">
      <h3 id="paso-1-titulo" className="text-xl font-extrabold tracking-tight text-ink">Tus datos</h3>
      <p className="text-sm text-muted">Empezamos por lo básico: quién sos y cómo te contactamos.</p>

      <fieldset className="space-y-4">
        <legend className="sr-only">Tipo de cuenta</legend>
        <div className="grid gap-4 sm:grid-cols-2">
          <label className={cn(
            'flex cursor-pointer items-center gap-3 rounded-2xl border-2 p-4 font-semibold transition-colors',
            datos.tipo === 'PERSON'
              ? 'border-noa-blue bg-noa-blue/5'
              : 'border-line-field hover:border-noa-blue/40'
          )}>
            <input
              type="radio"
              name="tipo"
              checked={datos.tipo === 'PERSON'}
              onChange={() => actualizar({ tipo: 'PERSON' })}
              className="sr-only"
            />
            <span className="flex items-center gap-2">
              <span className={cn(
                'flex h-6 w-6 items-center justify-center rounded-full',
                datos.tipo === 'PERSON' ? 'bg-noa-blue text-white' : 'bg-surface border border-line'
              )}>
                <span className="text-sm font-bold">1</span>
              </span>
              <span>Trabajo yo</span>
            </span>
          </label>
          <label className={cn(
            'flex cursor-pointer items-center gap-3 rounded-2xl border-2 p-4 font-semibold transition-colors',
            datos.tipo === 'COMPANY'
              ? 'border-noa-blue bg-noa-blue/5'
              : 'border-line-field hover:border-noa-blue/40'
          )}>
            <input
              type="radio"
              name="tipo"
              checked={datos.tipo === 'COMPANY'}
              onChange={() => actualizar({ tipo: 'COMPANY' })}
              className="sr-only"
            />
            <span className="flex items-center gap-2">
              <span className={cn(
                'flex h-6 w-6 items-center justify-center rounded-full',
                datos.tipo === 'COMPANY' ? 'bg-noa-blue text-white' : 'bg-surface border border-line'
              )}>
                <span className="text-sm font-bold">2</span>
              </span>
              <span>Tengo empresa</span>
            </span>
          </label>
        </div>

        <Input
          label="Tu nombre o el de tu empresa"
          value={datos.nombre || ''}
          onChange={(e) => actualizar({ nombre: e.target.value })}
          maxLength={80}
          ayuda="Así te van a encontrar en las búsquedas."
        />

        <Input
          label="Email"
          name="email"
          type="email"
          autoComplete="email"
          required
          value={datos.email || ''}
          onChange={(e) => actualizar({ email: e.target.value })}
          ayuda="Te mandamos un enlace acá para confirmar que el email es tuyo."
        />

        <Input
          label="WhatsApp"
          name="telefono"
          type="tel"
          inputMode="tel"
          autoComplete="tel"
          value={datos.telefono || ''}
          onChange={(e) => actualizar({ telefono: e.target.value })}
          placeholder="381 123 4567"
          iconoIzquierdo={<span className="text-base leading-none">🇦🇷</span>}
          ayuda="Tu WhatsApp de Argentina, sin 0 ni 15."
        />

        <Input
          label="Contraseña"
          name="password"
          type={mostrarPassword ? 'text' : 'password'}
          autoComplete="new-password"
          required
          placeholder="Mínimo 8 caracteres"
          value={datos.password || ''}
          onChange={(e) => actualizar({ password: e.target.value })}
          iconoDerecho={
            <button
              type="button"
              onClick={() => setMostrarPassword(!mostrarPassword)}
              className="text-muted hover:text-ink"
              aria-label={mostrarPassword ? 'Ocultar contraseña' : 'Mostrar contraseña'}
            >
              {mostrarPassword ? '🙈' : '👁'}
            </button>
          }
        />
      </fieldset>
    </section>
  )
}

export default Paso1Datos