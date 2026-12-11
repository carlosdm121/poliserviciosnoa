'use client'

import { useState, useCallback } from 'react'
import Link from 'next/link'

import { Button } from '@/components/ui/Button'
import { Card } from '@/components/ui/Card'
import { Badge } from '@/components/ui/Badge'
import { cn } from '@/lib/cn'

interface Paso4PreviewProps {
  datos: {
    tipo?: 'PERSON' | 'COMPANY'
    nombre?: string
    email?: string
    telefono?: string
    rubroPrincipal?: string
    rubroSecundario?: string
    provincia?: string
    ciudad?: string
    descripcion?: string
    subcategorias?: string[]
    matricula?: string
    facebookUrl?: string
    instagramUrl?: string
  }
  onChange: (nuevos: { aceptaTerminos?: boolean }) => void
  versionTerminos?: string
  error?: string | null
  enviando?: boolean
  onEnviar: () => void
}

export function Paso4Preview({
  datos,
  onChange,
  versionTerminos,
  error,
  enviando,
  onEnviar,
}: Paso4PreviewProps) {
  const [aceptaTerminos, setAceptaTerminos] = useState(false)

  const actualizar = useCallback((nuevos: any) => {
    onChange(nuevos)
  }, [onChange])

  const validar = () => {
    if (!aceptaTerminos) return 'Tenés que aceptar los términos y condiciones'
    return null
  }

  const formatearTelefono = (tel: string) => {
    const limpio = tel.replace(/\D/g, '')
    if (limpio.length === 13 && limpio.startsWith('549')) {
      return `+54 9 ${limpio.slice(3, 6)} ${limpio.slice(6, 9)}-${limpio.slice(9)}`
    }
    return tel
  }

  const getRubroNombre = (slug: string) => {
    // En implementación real, buscar en catálogo
    return slug?.replace(/-/g, ' ') || '—'
  }

  return (
    <section className="space-y-5" aria-labelledby="paso-4-titulo">
      <h3 id="paso-4-titulo" className="text-xl font-extrabold tracking-tight text-ink">Revisá y publicá</h3>
      <p className="text-sm text-muted">Verificá que todo esté bien antes de publicar.</p>

      {/* Resumen del perfil */}
      <Card className="p-4 space-y-4">
        <h4 className="font-bold text-ink">Vista previa de tu perfil</h4>

        <div className="space-y-3 text-sm">
          <div className="flex items-center gap-2">
            <span className="font-semibold text-ink w-32 truncate">Nombre:</span>
            <span className="text-muted">{datos.nombre || '—'}</span>
          </div>
          <div className="flex items-center gap-2">
            <span className="font-semibold text-ink w-32 truncate">Tipo:</span>
            <span className="text-muted">{datos.tipo === 'COMPANY' ? 'Empresa' : 'Persona'}</span>
          </div>
          <div className="flex items-center gap-2">
            <span className="font-semibold text-ink w-32 truncate">Email:</span>
            <span className="text-muted">{datos.email || '—'}</span>
          </div>
          <div className="flex items-center gap-2">
            <span className="font-semibold text-ink w-32 truncate">WhatsApp:</span>
            <span className="text-muted">{datos.telefono ? formatearTelefono(datos.telefono) : '—'}</span>
          </div>
          <div className="flex items-center gap-2">
            <span className="font-semibold text-ink w-32 truncate">Rubro principal:</span>
            <span className="text-muted">{getRubroNombre(datos.rubroPrincipal ?? '')}</span>
          </div>
          {datos.rubroSecundario && (
            <div className="flex items-center gap-2">
              <span className="font-semibold text-ink w-32 truncate">Rubro secundario:</span>
              <span className="text-muted">{getRubroNombre(datos.rubroSecundario ?? '')}</span>
            </div>
          )}
          <div className="flex items-center gap-2">
            <span className="font-semibold text-ink w-32 truncate">Provincia:</span>
            <span className="text-muted">{datos.provincia || '—'}</span>
          </div>
          <div className="flex items-center gap-2">
            <span className="font-semibold text-ink w-32 truncate">Ciudad:</span>
            <span className="text-muted">{datos.ciudad || '—'}</span>
          </div>
          {datos.descripcion && (
            <div className="flex items-start gap-2">
              <span className="font-semibold text-ink w-32 truncate shrink-0">Descripción:</span>
              <span className="text-muted line-clamp-2">{datos.descripcion}</span>
            </div>
          )}
        </div>
      </Card>

      {/* Términos y condiciones */}
      <div className="space-y-3">
        <label className="flex cursor-pointer items-start gap-3 font-bold">
          <input
            type="checkbox"
            name="aceptaTerminos"
            checked={aceptaTerminos}
            onChange={(e) => {
              setAceptaTerminos(e.target.checked)
              onChange({ aceptaTerminos: e.target.checked })
            }}
            className="mt-1 h-4 w-4 rounded border-line-field text-noa-blue focus-visible:ring-2 focus-visible:ring-noa-blue/40 focus-visible:ring-offset-2"
            required
          />
          <span className="text-sm leading-relaxed">
            Acepto los <Link href="/terminos" className="font-bold underline">términos y condiciones</Link> (versión {versionTerminos || '?'}) y la <Link href="/privacidad" className="font-bold underline">política de privacidad</Link>.
          </span>
        </label>
      </div>

      {error && (
        <p className="error p-3 text-sm font-medium" role="alert">
          {error}
        </p>
      )}

      <Button
        variante="primary"
        onClick={onEnviar}
        cargando={enviando}
        className="min-h-[48px] px-6 w-full"
      >
        {enviando ? 'Publicando…' : 'Publicar mi perfil'}
      </Button>

      <p className="text-center text-xs text-muted">
        Tu perfil se publica gratis. Sin comisiones ni intermediarios.
      </p>
    </section>
  )
}

export default Paso4Preview