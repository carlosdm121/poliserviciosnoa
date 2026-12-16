import { beforeEach, describe, expect, it, vi } from 'vitest'
import { renderToStaticMarkup } from 'react-dom/server'
import { createElement } from 'react'

const mocks = vi.hoisted(() => ({
  getServerSession: vi.fn(),
}))

vi.mock('next-auth', () => ({ getServerSession: mocks.getServerSession }))
vi.mock('@/lib/auth', () => ({ authOptions: {} }))
vi.mock('@/lib/env', async (importOriginal) => {
  const actual = await importOriginal<typeof import('@/lib/env')>()
  return { env: { ...actual.env, google: { clientId: 'id', clientSecret: 'secret' } } }
})

vi.mock('@/services/catalogo', () => ({
  obtenerCatalogoPerfil: vi.fn(),
}))

vi.mock('@/components/perfil/FormularioPerfil', () => ({
  FormularioPerfil: (props: { modo?: string; emailGoogle?: string; nombreGoogle?: string }) =>
    createElement(
      'div',
      null,
      `formulario-perfil modo=${props.modo ?? 'edicion'} email=${props.emailGoogle ?? ''} nombre=${props.nombreGoogle ?? ''}`,
    ),
}))

vi.mock('@/components/auth/BotonGoogle', () => ({
  BotonGoogle: () => createElement('button', null, 'boton-google'),
}))

beforeEach(() => {
  vi.clearAllMocks()
  mocks.getServerSession.mockResolvedValue(null)
})

describe('PaginaRegistro', () => {
  it('carga el catálogo con obtenerCatalogoPerfil y pasa grupos al FormularioPerfil', async () => {
    const mockGrupos = [
      {
        id: 'g1',
        nombre: 'Oficios',
        icono: '🛠️',
        rubros: [
          { id: 'r1', nombre: 'Electricista', requiereMatricula: true, etiquetaMatricula: 'Matrícula', subcategorias: [] },
          { id: 'r2', nombre: 'Plomero', requiereMatricula: false, etiquetaMatricula: null, subcategorias: [{ id: 's1', nombre: 'Destapaciones' }] },
        ],
      },
    ]

    const { obtenerCatalogoPerfil } = await import('@/services/catalogo')
    const mockObtenerCatalogo = vi.mocked(obtenerCatalogoPerfil)
    mockObtenerCatalogo.mockResolvedValue({
      grupos: mockGrupos,
      ciudades: [],
      rubrosLicenciados: {},
    })

    const modulo = await import('@/app/registro/page')
    const PaginaRegistro = modulo.default

    const element = await PaginaRegistro()
    expect(element).toBeTruthy()

    const html = renderToStaticMarkup(element)
    expect(html).toContain('formulario-perfil')
  })

  it('muestra el botón de Google cuando no hay sesión y está configurado', async () => {
    const { obtenerCatalogoPerfil } = await import('@/services/catalogo')
    vi.mocked(obtenerCatalogoPerfil).mockResolvedValue({
      grupos: [],
      ciudades: [],
      rubrosLicenciados: {},
    })

    const { default: PaginaRegistro } = await import('@/app/registro/page')
    const html = renderToStaticMarkup(await PaginaRegistro())

    expect(html).toContain('boton-google')
    expect(html).toContain('modo=alta')
  })

  it('con sesión CLIENT muestra el formulario de Google precargado', async () => {
    mocks.getServerSession.mockResolvedValue({
      user: { id: 'u1', email: 'ana@gmail.com', name: 'Ana Pérez', role: 'CLIENT' },
    })
    const { obtenerCatalogoPerfil } = await import('@/services/catalogo')
    vi.mocked(obtenerCatalogoPerfil).mockResolvedValue({
      grupos: [],
      ciudades: [],
      rubrosLicenciados: {},
    })

    const { default: PaginaRegistro } = await import('@/app/registro/page')
    const html = renderToStaticMarkup(await PaginaRegistro())

    expect(html).toContain('modo=google')
    expect(html).toContain('email=ana@gmail.com')
    expect(html).toContain('nombre=Ana Pérez')
    expect(html).not.toContain('boton-google')
  })
})