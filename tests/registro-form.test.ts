import { createElement, type ReactNode } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it, vi } from 'vitest'

import { FormularioPerfil } from '@/components/perfil/FormularioPerfil'
import type { CiudadCatalogo, GrupoCatalogo } from '@/services/catalogo'

vi.mock('next/link', () => ({
  default: ({ href, className, children }: { href: string; className?: string; children: ReactNode }) =>
    createElement('a', { href, className }, children),
}))

vi.mock('next-auth/react', () => ({ signIn: vi.fn() }))

vi.mock('next/navigation', () => ({ useRouter: () => ({ push: vi.fn() }) }))

vi.mock('next/image', () => ({
  default: ({ src, alt }: { src: string; alt: string }) => createElement('img', { src, alt }),
}))

vi.mock('@/app/actions/registro', () => ({
  registrarProfesional: vi.fn(),
  registrarProfesionalConGoogle: vi.fn(),
}))

vi.mock('@/app/actions/perfil', () => ({ guardarDatosPerfil: vi.fn() }))

const grupos: GrupoCatalogo[] = [
  {
    id: 'g1',
    nombre: 'Oficios',
    icono: '🛠️',
    rubros: [
      {
        id: 'r1',
        nombre: 'Electricista',
        requiereMatricula: true,
        etiquetaMatricula: 'Matrícula',
        subcategorias: [],
      },
      {
        id: 'r2',
        nombre: 'Plomero',
        requiereMatricula: false,
        etiquetaMatricula: null,
        subcategorias: [{ id: 's1', nombre: 'Destapaciones' }],
      },
    ],
  },
  {
    id: 'g2',
    nombre: 'Salud',
    icono: '🏥',
    rubros: [],
  },
]

function renderAlta(): string {
  // Cities mock for modo alta
  const mockCiudades = [
    { id: 'c1', nombre: 'Salta', provincia: 'Salta' },
    { id: 'c2', nombre: 'Capital', provincia: 'Salta' },
  ]
  return renderToStaticMarkup(
    createElement(FormularioPerfil, { modo: 'alta', grupos, ciudades: mockCiudades, versionTerminos: '2026-11-18' })
  )
}

function renderEdicion(): string {
  // Empty datos for edicion mode - uses perfilVacio, which has no cities
  const mockCiudades: CiudadCatalogo[] = [
    { id: 'c1', nombre: 'Salta', provincia: 'Salta' },
    { id: 'c2', nombre: 'Capital', provincia: 'Salta' },
  ]
  return renderToStaticMarkup(
    createElement(FormularioPerfil, { modo: 'edicion', grupos, ciudades: mockCiudades })
  )
}

describe('FormularioPerfil con modo alta', () => {
  it('renderiza el formulario de alta con sección "Tu cuenta"', () => {
    const html = renderAlta()

    // Deben existir los campos de cuenta
    expect(html).toContain('Tu cuenta')
    expect(html).toContain('Quién sos')
    expect(html).toContain('email')
    expect(html).toContain('password')
    expect(html).toContain('whatsapp')
    expect(html).toContain('aceptaTerminos')
    expect(html).toContain('Crear mi cuenta')

    // Deben ausentarse los campos de empresa
    expect(html).not.toContain('Razón social')
    expect(html).not.toContain('CUIT')
    expect(html).not.toContain('Nombre comercial')
    expect(html).not.toContain('Año de fundación')
    expect(html).not.toContain('Sitio web')
  })

  it('muestra las secciones del perfil pero oculta la cobertura adicional', () => {
    const html = renderAlta()

    // El alta pide el perfil completo: rubros, provincia y ciudad base.
    expect(html).toContain('Rubro principal')
    expect(html).toContain('Dónde trabajás')
    expect(html).toContain('Provincia')
    expect(html).toContain('Ciudad base')

    // Lo que no se pide en el alta (spec: se completa desde el panel).
    expect(html).not.toContain('Atiendo toda la provincia')
    expect(html).not.toContain('Otras ciudades donde podés trabajar')
    expect(html).not.toContain('También atendés en otras provincias')
    expect(html).not.toContain('Nombre comercial')
    expect(html).not.toContain('Tamaño del equipo')
    expect(html).not.toContain('Año de fundación')
    expect(html).not.toContain('Sitio web')
  })

  it('muestra el campo de descripción para escribir los 20 caracteres', () => {
    const html = renderAlta()

    expect(html).toContain('Contá qué hacés')
    expect(html).toContain('textarea')
  })

  it('pide email y contraseña en el alta pública', () => {
    const html = renderAlta()

    const emailTag = html.match(/<input[^>]*name="email"[^>]*>/)?.[0] ?? ''
    const passwordTag = html.match(/<input[^>]*name="password"[^>]*>/)?.[0] ?? ''

    expect(emailTag).toContain('required')
    expect(passwordTag).toContain('required')
    expect(html).toContain('Con este email iniciás sesión en tu panel.')
    expect(html).not.toContain('Te mandamos un enlace acá')
  })

  it('renderiza checkbox de términos con versión', () => {
    const html = renderAlta()

    expect(html).toContain('Acepto los términos y condiciones (versión 2026-11-18)')
  })

  it('no muestra pasos numéricos', () => {
    const html = renderAlta()

    // En modo alta no debe haber "Paso 1", "Paso 2", etc.
    expect(html).not.toContain('Paso 1')
    expect(html).not.toContain('Paso 2')
    expect(html).not.toContain('Paso 3')
    expect(html).not.toContain('Paso 4')
  })
})

describe('FormularioPerfil con modo google', () => {
  it('no pide email ni contraseña y precarga nombre y email de Google', () => {
    const html = renderToStaticMarkup(
      createElement(FormularioPerfil, {
        modo: 'google',
        emailGoogle: 'ana@gmail.com',
        nombreGoogle: 'Ana Pérez',
        grupos,
        ciudades: [{ id: 'c1', nombre: 'Salta', provincia: 'SALTA' }],
        versionTerminos: '2026-11-18',
      }),
    )

    expect(html).toContain('Ana Pérez')
    expect(html).toContain('ana@gmail.com')
    expect(html).toContain('Email verificado con Google')
    expect(html).not.toContain('name="email"')
    expect(html).not.toContain('name="password"')
    expect(html).toContain('name="whatsapp"')
    expect(html).toContain('aceptaTerminos')
    expect(html).toContain('Crear mi perfil')
  })
})

describe('FormularioPerfil con modo edicion', () => {
  it('renderiza el formulario de edición con datos básicos', () => {
    const html = renderEdicion()

    expect(html).toContain('Guardar perfil')
    expect(html).toContain('Quién sos')
  })
})

function renderAdmin(): string {
  const mockCiudades: CiudadCatalogo[] = [
    { id: 'c1', nombre: 'San Miguel de Tucumán', provincia: 'TUCUMAN' },
  ]

  return renderToStaticMarkup(
    createElement(FormularioPerfil, {
      modo: 'admin',
      grupos,
      ciudades: mockCiudades,
      versionTerminos: '2026-11-18',
      crearEspacioAdmin: vi.fn(),
    }),
  )
}

describe('FormularioPerfil con modo admin', () => {
  it('reutiliza el alta con el botón y los términos del admin', () => {
    const html = renderAdmin()

    expect(html).toContain('Tu cuenta')
    expect(html).toContain('Crear espacio')
    expect(html).not.toContain('Crear mi cuenta')
    expect(html).toContain(
      'El profesional aceptó los términos y condiciones (versión 2026-11-18)',
    )
    expect(html).toContain('Queda registrada esta aceptación')
  })

  it('avisa que el email y el WhatsApp no se verifican por enlace', () => {
    const html = renderAdmin()

    expect(html).toContain('Queda verificado por vos: no se manda ningún enlace.')
    expect(html).not.toContain('Queda verificado: no se manda ningún enlace.')
    expect(html).toContain('Mínimo 10 caracteres')
    expect(html).not.toContain('Te mandamos un enlace acá')
    expect(html).toContain(
      'Opcional. Si cargás un email, le mandamos un mail de bienvenida y podrá entrar al panel con email y contraseña. Si lo dejás vacío, el perfil no tiene acceso al panel.',
    )
    expect(html).toContain(
      'Mínimo 10 caracteres. Solo si cargás un email: se la mostramos una sola vez para que se la pases.',
    )
  })

  it('no pide email ni contraseña en el alta admin', () => {
    const html = renderAdmin()

    const emailTag = html.match(/<input[^>]*name="email"[^>]*>/)?.[0] ?? ''
    const passwordTag = html.match(/<input[^>]*name="password"[^>]*>/)?.[0] ?? ''

    expect(emailTag).not.toContain('required')
    expect(passwordTag).not.toContain('required')
  })

  it('oculta los campos fiscales extendidos, igual que el alta pública', () => {
    const html = renderAdmin()

    expect(html).not.toContain('Razón social')
    expect(html).not.toContain('Año de fundación')
    expect(html).not.toContain('Sitio web')
    expect(html).not.toContain('Paso 1')
  })
})