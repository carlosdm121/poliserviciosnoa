import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { describe, expect, it } from 'vitest'

function leer(ruta: string): string {
  return readFileSync(resolve(process.cwd(), ruta), 'utf8')
}

describe('integración de la home móvil', () => {
  it('page.tsx renderiza HomeMovil y conserva el árbol de escritorio oculto en móvil', () => {
    const page = leer('src/app/page.tsx')

    expect(page).toContain("import { HomeMovil } from '@/components/home/mobile/HomeMovil'")
    expect(page).toContain('<HomeMovil')
    expect(page).toContain('grupos={grupos}')
    expect(page).toContain('destacados={destacados}')
    expect(page).toContain('perfiles={perfiles}')
    expect(page).toContain('const destacados = await obtenerDestacadosHome(8)')
    expect(page).not.toContain('perfiles={await obtenerDestacadosHome(8)}')
    expect(page).toContain('icon: true')
    expect(page).toContain('className="hidden md:block lg:hidden"')
    expect(page).toContain('id="asistente-ia"')
    expect(page).toContain('<InstalarApp elevarSobreBarra />')
  })

  it('el Header global se oculta por debajo de md salvo en rutas excluidas', () => {
    const header = leer('src/components/layout/Header.tsx')

    expect(header).toContain("!rutaSinNavegadorMovil(pathname) && 'max-md:hidden'")
  })

  it('el layout monta el navegador móvil global y la home ya no duplica la barra', () => {
    const layout = leer('src/app/layout.tsx')
    const homeMovil = leer('src/components/home/mobile/HomeMovil.tsx')

    expect(layout).toContain('<CabeceraMovilGlobal />')
    expect(layout).toContain('<BarraInferiorMovil googleHabilitado={googleHabilitado} />')
    expect(homeMovil).not.toContain('<BarraInferiorMovil')
  })

  it('InstalarApp admite elevarse sobre la barra inferior en móvil', () => {
    const instalar = leer('src/components/legales/InstalarApp.tsx')

    expect(instalar).toContain('elevarSobreBarra')
    expect(instalar).toContain('md:bottom-4')
  })

  it('globals.css reserva espacio para la barra fija donde hay barra inferior', () => {
    const css = leer('src/app/globals.css')

    expect(css).toContain('body:has([data-barra-inferior-movil]) footer')
    expect(css).toContain('calc(5rem + env(safe-area-inset-bottom))')
  })
})
