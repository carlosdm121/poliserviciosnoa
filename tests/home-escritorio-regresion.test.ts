import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { describe, expect, it } from 'vitest'

function leer(ruta: string): string {
  return readFileSync(resolve(process.cwd(), ruta), 'utf8')
}

describe('globales de PC (≥1024px)', () => {
  it('el Header suma cabecera azul y buscador ancho solo en lg', () => {
    const header = leer('src/components/layout/Header.tsx')

    expect(header).toContain('lg:bg-noa-brand')
    expect(header).toContain('Estoy buscando')
    expect(header).toContain('action="/buscar"')
    expect(header).toContain('Ingresar')
    expect(header).toContain('Categorías')
    // Lo anterior queda intacto por debajo de lg.
    expect(header).toContain("!rutaSinNavegadorMovil(pathname) && 'max-md:hidden'")
    expect(header).toContain('Tu provincia:')
    expect(header).toContain('/logo-n-transparente.webp')
    expect(header).not.toContain('lg:bg-white lg:px-2.5')
  })

  it('el Footer suma servicios más buscados reales solo en lg', () => {
    const footer = leer('src/components/layout/Footer.tsx')

    expect(footer).toContain('export async function Footer')
    expect(footer).toContain('Servicios más buscados')
    expect(footer).toContain('hidden lg:block')
    expect(footer).toContain('groupBy')
    // Legales obligatorios y contacto, como siempre.
    expect(footer).toContain('Darme de baja')
    expect(footer).toContain('Botón de arrepentimiento')
    expect(footer).toContain('Libro de quejas')
    expect(footer).toContain('poliserviciosnoa@gmail.com')
  })

  it('la home monta la capa PC y oculta el árbol anterior en lg', () => {
    const page = leer('src/app/page.tsx')

    expect(page).toContain("import { HomeDesktop } from '@/components/home/desktop/HomeDesktop'")
    expect(page).toContain('<HomeDesktop')
    expect(page).toContain('hidden md:block lg:hidden')
    expect(page).toContain('lg:hidden')
    // La capa móvil sigue tal cual.
    expect(page).toContain('<HomeMovil')
    expect(page).toContain('<InstalarApp elevarSobreBarra />')
  })

  it('el token brand es el azul de marca definido', () => {
    const tailwind = leer('tailwind.config.ts')
    expect(tailwind).toContain("brand: '#0159DE'")
  })
})
