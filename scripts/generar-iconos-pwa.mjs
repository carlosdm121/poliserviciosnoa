import assert from 'node:assert/strict'
import { writeFile } from 'node:fs/promises'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

import sharp from 'sharp'

/**
 * Genera los íconos PWA desde img/logo-3.png sin modificar el original.
 *
 * - Limpia el fondo exterior con flood fill desde los bordes (tolerancia baja
 *   al negro y al alfa). No atraviesa el escudo, así que los negros internos y
 *   el contorno oscuro quedan intactos.
 * - Agrega un borde blanco fino alrededor de la silueta para despegarla del
 *   azul #0159DE.
 * - Deja los PNG en img/ (pedido) y copia los mismos archivos a public/ y
 *   src/app/icon.png, que es desde donde Next.js y el manifest los sirven.
 */

const RAIZ = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const ORIGINAL = path.join(RAIZ, 'img', 'logo-3.png')
const DIR_IMG = path.join(RAIZ, 'img')
const DIR_PUBLIC = path.join(RAIZ, 'public')
const FAVICON = path.join(RAIZ, 'src', 'app', 'icon.png')
const AZUL = '#0159de'
const AZUL_RGB = { r: 1, g: 89, b: 222, alpha: 1 }
const TRANSPARENTE = { r: 0, g: 0, b: 0, alpha: 0 }
const TOLERANCIA_NEGRO = 16
const ALPHA_FONDO = 16
const ALPHA_OPACO = 8

function hexARgb(hex) {
  return {
    r: parseInt(hex.slice(1, 3), 16),
    g: parseInt(hex.slice(3, 5), 16),
    b: parseInt(hex.slice(5, 7), 16),
    alpha: 1,
  }
}

async function generarMaestro() {
  const { data, info } = await sharp(ORIGINAL)
    .ensureAlpha()
    .raw()
    .toBuffer({ resolveWithObject: true })

  assert.equal(info.channels, 4, 'El logo debe decodificarse como RGBA.')
  const { width, height } = info
  const pixeles = Buffer.from(data)
  const visitado = new Uint8Array(width * height)
  const cola = new Int32Array(width * height)
  let cabeza = 0
  let colaFin = 0

  const esFondoExterior = (i) => {
    const p = i * 4
    const a = pixeles[p + 3]
    if (a <= ALPHA_FONDO) return true
    // Ruido negro semitransparente del borde del fondo. Un negro opaco del
    // escudo (alfa alto) nunca entra acá.
    return a < 128 && Math.max(pixeles[p], pixeles[p + 1], pixeles[p + 2]) <= TOLERANCIA_NEGRO
  }

  const encolar = (x, y) => {
    const i = y * width + x
    if (visitado[i] === 0 && esFondoExterior(i)) {
      visitado[i] = 1
      cola[colaFin++] = i
    }
  }

  for (let x = 0; x < width; x++) {
    encolar(x, 0)
    encolar(x, height - 1)
  }
  for (let y = 0; y < height; y++) {
    encolar(0, y)
    encolar(width - 1, y)
  }

  while (cabeza < colaFin) {
    const i = cola[cabeza++]
    const x = i % width
    const y = (i / width) | 0
    const p = i * 4
    pixeles[p] = 0
    pixeles[p + 1] = 0
    pixeles[p + 2] = 0
    pixeles[p + 3] = 0

    if (x > 0) encolar(x - 1, y)
    if (x < width - 1) encolar(x + 1, y)
    if (y > 0) encolar(x, y - 1)
    if (y < height - 1) encolar(x, y + 1)
  }

  // Transformada de distancia (chamfer 10-14) para dilatar la silueta y
  // dibujar el borde blanco con transición suave de 1 px.
  const GRANDE = 65535
  const dist = new Uint16Array(width * height)
  for (let i = 0; i < width * height; i++) {
    dist[i] = pixeles[i * 4 + 3] > ALPHA_OPACO ? 0 : GRANDE
  }

  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      const i = y * width + x
      if (dist[i] === 0) continue
      let d = dist[i]
      if (x > 0) d = Math.min(d, dist[i - 1] + 10)
      if (y > 0) d = Math.min(d, dist[i - width] + 10)
      if (x > 0 && y > 0) d = Math.min(d, dist[i - width - 1] + 14)
      if (x < width - 1 && y > 0) d = Math.min(d, dist[i - width + 1] + 14)
      dist[i] = d
    }
  }
  for (let y = height - 1; y >= 0; y--) {
    for (let x = width - 1; x >= 0; x--) {
      const i = y * width + x
      if (dist[i] === 0) continue
      let d = dist[i]
      if (x < width - 1) d = Math.min(d, dist[i + 1] + 10)
      if (y < height - 1) d = Math.min(d, dist[i + width] + 10)
      if (x < width - 1 && y < height - 1) d = Math.min(d, dist[i + width + 1] + 14)
      if (x > 0 && y < height - 1) d = Math.min(d, dist[i + width - 1] + 14)
      dist[i] = d
    }
  }

  const bordePx = Math.max(4, Math.round(width * 0.01))
  const bordeEscalado = bordePx * 10
  const salida = Buffer.alloc(width * height * 4)

  for (let i = 0; i < width * height; i++) {
    const p = i * 4
    let alfaBlanco = 0
    if (dist[i] > 0) {
      const borde = (bordeEscalado + 5 - dist[i]) / 10
      alfaBlanco = Math.max(0, Math.min(1, borde))
    } else {
      alfaBlanco = 1
    }

    const alfaOriginal = pixeles[p + 3] / 255

    // El contenido del escudo se conserva tal cual: solo se vuelve opaco para
    // que no se transparente el azul de fondo a través de sus 252/255.
    if (dist[i] === 0 && alfaOriginal >= 0.9) {
      salida[p] = pixeles[p]
      salida[p + 1] = pixeles[p + 1]
      salida[p + 2] = pixeles[p + 2]
      salida[p + 3] = 255
      continue
    }

    const alfaFinal = alfaOriginal + alfaBlanco * (1 - alfaOriginal)
    if (alfaFinal <= 0) {
      salida[p] = 0
      salida[p + 1] = 0
      salida[p + 2] = 0
      salida[p + 3] = 0
      continue
    }

    const blanco = 255 * alfaBlanco * (1 - alfaOriginal)
    salida[p] = Math.round((pixeles[p] * alfaOriginal + blanco) / alfaFinal)
    salida[p + 1] = Math.round((pixeles[p + 1] * alfaOriginal + blanco) / alfaFinal)
    salida[p + 2] = Math.round((pixeles[p + 2] * alfaOriginal + blanco) / alfaFinal)
    salida[p + 3] = Math.round(alfaFinal * 255)
  }

  const maestro = await sharp(salida, { raw: { width, height, channels: 4 } })
    .png({ compressionLevel: 9 })
    .toBuffer()
  await writeFile(path.join(DIR_IMG, 'logo-3-transparente.png'), maestro)

  let minX = width
  let minY = height
  let maxX = -1
  let maxY = -1
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      if (salida[(y * width + x) * 4 + 3] > ALPHA_OPACO) {
        if (x < minX) minX = x
        if (x > maxX) maxX = x
        if (y < minY) minY = y
        if (y > maxY) maxY = y
      }
    }
  }
  const recorte = {
    left: minX,
    top: minY,
    width: maxX - minX + 1,
    height: maxY - minY + 1,
  }

  return { maestro, recorte, width, height }
}

async function crearIcono(maestro, recorte, tamano, fondo, proporcion) {
  const lado = Math.round(tamano * proporcion)
  const logo = await sharp(maestro)
    .extract(recorte)
    .resize({
      width: lado,
      height: lado,
      fit: 'contain',
      background: TRANSPARENTE,
    })
    .png()
    .toBuffer()

  return sharp({
    create: {
      width: tamano,
      height: tamano,
      channels: 4,
      background: fondo,
    },
  })
    .composite([{ input: logo, gravity: 'centre' }])
    .png({ compressionLevel: 9 })
    .toBuffer()
}

async function guardar(buffer, nombre, copiarAPublic = true) {
  await writeFile(path.join(DIR_IMG, nombre), buffer)
  if (copiarAPublic) await writeFile(path.join(DIR_PUBLIC, nombre), buffer)
}

async function pixel(archivo, x, y) {
  const { data, info } = await sharp(archivo).raw().toBuffer({ resolveWithObject: true })
  const p = (y * info.width + x) * info.channels
  return Array.from(data.slice(p, p + info.channels))
}

async function main() {
  const { maestro, recorte } = await generarMaestro()
  const azul = hexARgb(AZUL)
  assert.deepEqual(azul, AZUL_RGB)

  const icon192 = await crearIcono(maestro, recorte, 192, TRANSPARENTE, 0.92)
  const icon512 = await crearIcono(maestro, recorte, 512, TRANSPARENTE, 0.92)
  const maskable = await crearIcono(maestro, recorte, 512, AZUL_RGB, 0.8)
  const apple = await crearIcono(maestro, recorte, 180, AZUL_RGB, 0.8)

  await guardar(icon192, 'icon-192.png')
  await guardar(icon512, 'icon-512.png')
  await guardar(maskable, 'icon-maskable-512.png')
  await guardar(apple, 'apple-touch-icon.png')
  await writeFile(FAVICON, icon192)

  const casos = [
    ['img/icon-192.png', 192, 'transparente'],
    ['img/icon-512.png', 512, 'transparente'],
    ['img/icon-maskable-512.png', 512, 'azul'],
    ['img/apple-touch-icon.png', 180, 'azul'],
    ['public/icon-192.png', 192, 'transparente'],
    ['public/icon-512.png', 512, 'transparente'],
    ['public/icon-maskable-512.png', 512, 'azul'],
    ['public/apple-touch-icon.png', 180, 'azul'],
    ['src/app/icon.png', 192, 'transparente'],
  ]

  for (const [relativo, tamano, fondo] of casos) {
    const archivo = path.join(RAIZ, relativo)
    const meta = await sharp(archivo).metadata()
    assert.equal(meta.width, tamano, `${relativo}: ancho incorrecto`)
    assert.equal(meta.height, tamano, `${relativo}: alto incorrecto`)
    const esquina = await pixel(archivo, 0, 0)
    const centro = await pixel(archivo, tamano >> 1, tamano >> 1)
    if (fondo === 'azul') {
      assert.deepEqual(esquina.slice(0, 3), [1, 89, 222], `${relativo}: esquina no es #0159de`)
      assert.equal(esquina[3], 255, `${relativo}: el fondo debe ser opaco`)
      assert.notDeepEqual(centro.slice(0, 3), [1, 89, 222], `${relativo}: no tiene logo`)
    } else {
      assert.equal(esquina[3], 0, `${relativo}: la esquina debe ser transparente`)
      assert.ok(centro[3] > 0, `${relativo}: no tiene logo`)
    }
  }

  console.log('Listo: logo-3-transparente.png (borde blanco incluido) e íconos PWA generados.')
  console.log(`Recorte del escudo: ${recorte.width}x${recorte.height} en ${recorte.left},${recorte.top}`)
}

main().catch((error) => {
  console.error(error)
  process.exitCode = 1
})
