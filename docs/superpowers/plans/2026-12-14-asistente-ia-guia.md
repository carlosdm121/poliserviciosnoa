# Asistente de búsqueda: problemas, contexto y sugerencias — Plan de implementación

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Que el asistente existente entienda problemas ("pérdida de agua"), recuerde rubro y provincia entre mensajes, ofrezca rubros clickeables cuando no entiende y aparezca en la home después del hero, sin integrar un LLM.

**Architecture:** Se amplía el diccionario de `src/lib/catalogo.ts` y se agrega `sugerirRubros` allí. La lógica de parámetros y contexto se mueve a `src/lib/asistente.ts` como funciones puras. La ruta `/api/asistente` valida, limita por IP y devuelve `parametros` y `sugerencias`; el chat guarda el contexto en un `useRef` y reutiliza el mismo envío para el formulario y los chips.

**Tech Stack:** Next.js 15 App Router, TypeScript, Vitest, Tailwind, Upstash Redis (con fallback en memoria).

**Spec:** `docs/superpowers/specs/2026-12-14-asistente-ia-guia-design.md`

## Global Constraints

- Sin LLM, sin API keys y sin proveedor externo: solo reglas, catálogo y base de datos.
- Mensaje de 1 a 500 caracteres; fuera de eso, `400` con `{ error }`.
- Rate limit de 30 consultas por minuto por IP hasheada: `rateLimit(\`asistente:ip:${ipHash}\`, 30, 60)`.
- El contexto del cliente se valida siempre contra el catálogo y `PROVINCIAS_LISTA`; lo inválido se descarta.
- El mensaje gana sobre el contexto: "mejor un electricista" cambia el rubro aunque el anterior fuera plomería.
- "Pérdida de gas" y "fuga de gas" se clasifican como `gas-matriculado`, nunca como plomería.
- No agregar sinónimos ambiguos: `agua`, `casa`, `goteo`, `pantalla`.
- Textos visibles y errores en español.
- No se toca el ranking (`obtenerRecomendados`), el esquema de la base ni la tabla de perfiles.
- `/buscar` y la landing de provincia siguen mostrando el mismo componente.

## Review Focus

- **Pérdida o fuga de gas:** una frase como "Tengo una pérdida de gas" debe ir a Gasista matriculado aunque la palabra del problema aparezca antes que "gas". Es el caso que más caro sale si se cruza de rubro.
- **Contexto entre mensajes:** después de "Busco un plomero", un mensaje "en Salta" debe conservar plomería y filtrar por Salta; "mejor un electricista" debe cambiar solo el rubro.
- **Contexto falsificado:** `{ rubro: 'inventado', provincia: 'MARTE' }` enviado a mano debe ignorarse sin romper la consulta.
- **Mensaje inválido:** vacío, no-string o de 501 caracteres debe devolver `400` y el chat debe mostrar el error, no una burbuja vacía.
- **Sugerencias:** con un mensaje que no nombra ningún rubro deben aparecer hasta 4 rubros válidos y clickeables; el clic debe enviar el nombre y producir una respuesta, no un mensaje en blanco.

---

### Task 1: Sinónimos de problemas y prioridad de gas

**Files:**
- Modify: `src/lib/catalogo.ts:69-129` (`SINONIMOS_RUBRO`)
- Modify: `src/lib/catalogo.ts:210-231` (`inferirRubroDesdeTexto`)
- Test: `tests/buscador-natural.test.ts:26-34`

**Interfaces:**
- Consumes: nada nuevo.
- Produces: `inferirRubroDesdeTexto(texto: string): string | undefined` con los sinónimos nuevos y la regla de gas.

- [ ] **Step 1: Agregar el test de problemas frecuentes**

En `tests/buscador-natural.test.ts`, después del test `reconoce sinónimos de oficios`, agregar:

```ts
  it('reconoce problemas frecuentes', () => {
    expect(inferirRubroDesdeTexto('Tengo una pérdida de agua en la cocina')).toBe('plomeria')
    expect(inferirRubroDesdeTexto('Se inunda el baño')).toBe('plomeria')
    expect(inferirRubroDesdeTexto('No hay luz en casa')).toBe('electricidad')
    expect(inferirRubroDesdeTexto('Huele a gas en la cocina')).toBe('gas-matriculado')
    expect(inferirRubroDesdeTexto('Se rompió la cerradura')).toBe('cerrajeria')
    expect(inferirRubroDesdeTexto('Tengo una pérdida de gas')).toBe('gas-matriculado')
    expect(inferirRubroDesdeTexto('Hay una fuga de gas en la cocina')).toBe('gas-matriculado')
  })
```

- [ ] **Step 2: Correr el test y verlo fallar**

Run: `npx vitest run tests/buscador-natural.test.ts`

Expected: FAIL en `Tengo una pérdida de agua en la cocina` y `Se inunda el baño` porque `perdida`, `inunda` y `bano` todavía no existen en el diccionario.

- [ ] **Step 3: Ampliar los sinónimos**

En `src/lib/catalogo.ts`, reemplazar estas líneas de `SINONIMOS_RUBRO`:

```ts
  plomeria: ['plomero', 'canilla', 'cano', 'desague', 'destapacion', 'filtracion', 'inodoro', 'termotanque'],
  electricidad: ['electricista', 'enchufe', 'cortocircuito', 'tablero', 'luminaria', 'cable', 'luz'],
```

por:

```ts
  plomeria: ['plomero', 'canilla', 'cano', 'desague', 'destapacion', 'filtracion', 'inodoro', 'termotanque', 'perdida', 'fuga', 'inundacion', 'inunda', 'bano', 'ducha'],
  electricidad: ['electricista', 'enchufe', 'cortocircuito', 'tablero', 'luminaria', 'cable', 'luz', 'apagon', 'tension'],
```

Después reemplazar:

```ts
  albanileria: ['albanil', 'ladrillo', 'revoque', 'contrapiso', 'mamposteria'],
  pintura: ['pintor', 'pintura', 'pintar'],
```

por:

```ts
  albanileria: ['albanil', 'ladrillo', 'revoque', 'contrapiso', 'mamposteria', 'pared', 'grieta', 'raja'],
  pintura: ['pintor', 'pintura', 'pintar', 'barniz', 'laca'],
```

Después reemplazar:

```ts
  cerrajeria: ['cerrajero', 'cerradura', 'llave', 'candado'],
```

por:

```ts
  cerrajeria: ['cerrajero', 'cerradura', 'llave', 'candado', 'cerrojo'],
```

Después reemplazar:

```ts
  'jardineria-poda': ['jardinero', 'jardin', 'cesped', 'poda', 'arbol', 'planta'],
```

por:

```ts
  'jardineria-poda': ['jardinero', 'jardin', 'cesped', 'poda', 'arbol', 'planta', 'pasto', 'maleza'],
```

Después reemplazar:

```ts
  limpieza: ['limpieza', 'limpiar', 'aseo', 'limpiador', 'limpiadora'],
```

por:

```ts
  limpieza: ['limpieza', 'limpiar', 'aseo', 'limpiador', 'limpiadora', 'mugre', 'sucio', 'suciedad'],
```

Después reemplazar:

```ts
  'mecanica-automotor': ['mecanico', 'mecanica', 'auto', 'automotor', 'taller'],
```

por:

```ts
  'mecanica-automotor': ['mecanico', 'mecanica', 'auto', 'automotor', 'taller', 'coche', 'vehiculo'],
```

- [ ] **Step 4: Hacer que gas gane sobre pérdida o fuga**

En `src/lib/catalogo.ts`, dentro de `inferirRubroDesdeTexto`, después de `if (mejor) return mejor.slug` y antes del `for (const palabra of palabras)`, insertar:

```ts
  // "Pérdida de gas" es trabajo de gasista, no de plomería: la palabra del
  // problema aparece antes que "gas" y el orden no puede decidir una urgencia.
  if (buscadas.has('gas') && (buscadas.has('perdida') || buscadas.has('fuga'))) {
    return 'gas-matriculado'
  }
```

- [ ] **Step 5: Correr el test y verlo pasar**

Run: `npx vitest run tests/buscador-natural.test.ts`

Expected: PASS. Si falla algún rubro por una palabra demasiado amplia, quitarla en vez de cambiar el orden de inferencia.

- [ ] **Step 6: Commit**

```bash
git add src/lib/catalogo.ts tests/buscador-natural.test.ts
git commit -m "feat(asistente): entiende problemas frecuentes y prioriza gas"
```

---

### Task 2: Parámetros, contexto y validación del mensaje

**Files:**
- Create: `src/lib/asistente.ts`
- Test: `tests/asistente-parametros.test.ts`

**Interfaces:**
- Consumes: `inferirRubroDesdeTexto(texto: string): string | undefined`, `obtenerNombreRubro(slug: string): string | undefined`, `PROVINCIAS`, `PROVINCIAS_LISTA`.
- Produces:
  - `ContextoAsistente = { rubro?: string; provincia?: string }`
  - `ParametrosAsistente = { rubro?: string; provincia?: string; limite?: number }`
  - `LARGO_MAXIMO_MENSAJE = 500`
  - `leerMensaje(valor: unknown): string | undefined`
  - `leerContexto(valor: unknown): ContextoAsistente`
  - `extraerParametros(mensaje: string, contexto?: ContextoAsistente): ParametrosAsistente`

- [ ] **Step 1: Escribir los tests que fallan**

Crear `tests/asistente-parametros.test.ts`:

```ts
/**
 * Parámetros del asistente.
 *
 * El chat manda el último rubro y provincia para que "en Salta" después de
 * "busco un plomero" no pierda el hilo. Estas funciones son puras: validan lo
 * que llega del cliente y deciden qué gana cuando el mensaje y el contexto
 * dicen cosas distintas.
 */

import { describe, expect, it } from 'vitest'

import { extraerParametros, leerContexto, leerMensaje } from '@/lib/asistente'

describe('extraerParametros', () => {
  it('detecta rubro, provincia y cantidad en una frase completa', () => {
    const params = extraerParametros('Necesito un plomero en Salta capital')

    expect(params.rubro).toBe('plomeria')
    expect(params.provincia).toBe('SALTA')
    expect(params.limite).toBeUndefined()
  })

  it('conserva el rubro del contexto cuando el mensaje no lo repite', () => {
    const params = extraerParametros('en Salta', { rubro: 'plomeria' })

    expect(params.rubro).toBe('plomeria')
    expect(params.provincia).toBe('SALTA')
  })

  it('deja que el mensaje cambie el rubro del contexto', () => {
    const params = extraerParametros('mejor un electricista', { rubro: 'plomeria' })

    expect(params.rubro).toBe('electricidad')
  })

  it('detecta el límite pedido', () => {
    expect(extraerParametros('Necesito 2 profesionales').limite).toBe(2)
  })
})

describe('leerContexto', () => {
  it('conserva rubro y provincia válidos', () => {
    expect(leerContexto({ rubro: 'plomeria', provincia: 'SALTA' })).toEqual({
      rubro: 'plomeria',
      provincia: 'SALTA',
    })
  })

  it('descarta valores inventados', () => {
    expect(leerContexto({ rubro: 'inventado', provincia: 'MARTE' })).toEqual({})
  })

  it('tolera cualquier cosa que no sea un objeto', () => {
    expect(leerContexto(null)).toEqual({})
    expect(leerContexto('plomeria')).toEqual({})
    expect(leerContexto({ rubro: 42, provincia: ['SALTA'] })).toEqual({})
  })
})

describe('leerMensaje', () => {
  it('recorta y acepta hasta 500 caracteres', () => {
    expect(leerMensaje('  hola  ')).toBe('hola')
    expect(leerMensaje('a'.repeat(500))).toBe('a'.repeat(500))
  })

  it('rechaza vacío, no-string y más de 500 caracteres', () => {
    expect(leerMensaje('   ')).toBeUndefined()
    expect(leerMensaje(42)).toBeUndefined()
    expect(leerMensaje('a'.repeat(501))).toBeUndefined()
  })
})
```

- [ ] **Step 2: Correr los tests y verlos fallar**

Run: `npx vitest run tests/asistente-parametros.test.ts`

Expected: FAIL con "Failed to resolve import @/lib/asistente".

- [ ] **Step 3: Crear `src/lib/asistente.ts`**

```ts
import { inferirRubroDesdeTexto, obtenerNombreRubro } from '@/lib/catalogo'
import { PROVINCIAS, PROVINCIAS_LISTA } from '@/lib/constantes'

/** Rubro y provincia que el chat conserva entre mensajes. */
export type ContextoAsistente = {
  rubro?: string
  provincia?: string
}

/** Resultado de interpretar un mensaje: lo que la ruta necesita para buscar. */
export type ParametrosAsistente = {
  rubro?: string
  provincia?: string
  limite?: number
}

/** Largo máximo del mensaje, compartido por la ruta y el error que muestra. */
export const LARGO_MAXIMO_MENSAJE = 500

/**
 * Valida el mensaje que manda el cliente.
 *
 * Acepta solo un string recortado de 1 a 500 caracteres. Cualquier otra cosa
 * (vacío, número, objeto o texto gigante) devuelve `undefined`.
 */
export function leerMensaje(valor: unknown): string | undefined {
  if (typeof valor !== 'string') return undefined

  const mensaje = valor.trim()
  if (!mensaje || mensaje.length > LARGO_MAXIMO_MENSAJE) return undefined

  return mensaje
}

/**
 * Valida el contexto que manda el cliente.
 *
 * El navegador puede mandar cualquier cosa: solo pasa un rubro del catálogo y
 * una provincia real. Lo inválido se descarta sin romper la consulta.
 */
export function leerContexto(valor: unknown): ContextoAsistente {
  const contexto: ContextoAsistente = {}
  if (typeof valor !== 'object' || valor === null) return contexto

  const { rubro, provincia } = valor as { rubro?: unknown; provincia?: unknown }

  if (typeof rubro === 'string' && obtenerNombreRubro(rubro)) {
    contexto.rubro = rubro
  }
  if (
    typeof provincia === 'string' &&
    (PROVINCIAS_LISTA as readonly string[]).includes(provincia)
  ) {
    contexto.provincia = provincia
  }

  return contexto
}

/**
 * Extrae rubro, provincia y límite de un mensaje en lenguaje natural.
 *
 * El rubro sale del catálogo real (`prisma/data/categories.ts`), no de una
 * lista hardcodeada: así "masajista", "gasista" o cualquier nombre de rubro
 * nuevo funcionan sin tocar este archivo. Si el mensaje no dice nada, se usa
 * el contexto de la conversación; si dice algo, el mensaje gana.
 */
export function extraerParametros(
  mensaje: string,
  contexto: ContextoAsistente = {},
): ParametrosAsistente {
  const msg = mensaje.toLowerCase()

  let provincia: string | undefined
  for (const prov of PROVINCIAS_LISTA) {
    const datos = PROVINCIAS[prov]
    if (msg.includes(datos.nombre.toLowerCase()) || msg.includes(datos.slug)) {
      provincia = prov
      break
    }
    if (msg.includes(datos.capital.toLowerCase())) {
      provincia = prov
      break
    }
  }

  const limiteMatch = msg.match(/(?:top|primeros?|mejores?)\s+(\d+)|(\d+)\s+profesionales?/)
  const limite = limiteMatch
    ? parseInt(limiteMatch[1] ?? limiteMatch[2] ?? '5', 10)
    : undefined

  return {
    rubro: inferirRubroDesdeTexto(mensaje) ?? contexto.rubro,
    provincia: provincia ?? contexto.provincia,
    limite,
  }
}
```

- [ ] **Step 4: Correr los tests y verlos pasar**

Run: `npx vitest run tests/asistente-parametros.test.ts`

Expected: PASS.

- [ ] **Step 5: Verificar tipos**

Run: `npm run typecheck`

Expected: sin errores. Si `PROVINCIAS_LISTA` se queja del cast, usar `(PROVINCIAS_LISTA as string[]).includes(provincia)`.

- [ ] **Step 6: Commit**

```bash
git add src/lib/asistente.ts tests/asistente-parametros.test.ts
git commit -m "feat(asistente): contexto validado y parametros reutilizables"
```

---

### Task 3: Sugerencias de rubros

**Files:**
- Modify: `src/lib/catalogo.ts` (al final, después de `inferirRubroDesdeTexto`)
- Test: `tests/asistente-parametros.test.ts`

**Interfaces:**
- Consumes: `palabrasNormalizadas`, `RUBROS_POR_NOMBRE`, `obtenerNombreRubro` (privados o públicos de `catalogo.ts`).
- Produces: `sugerirRubros(texto: string, maximo?: number): { slug: string; nombre: string }[]`.

- [ ] **Step 1: Agregar los tests que fallan**

En `tests/asistente-parametros.test.ts`, agregar el import de catálogo debajo del import de `@/lib/asistente`:

```ts
import { sugerirRubros } from '@/lib/catalogo'
```

Y al final del archivo agregar:

```ts
describe('sugerirRubros', () => {
  it('sugiere rubros comunes cuando el mensaje no nombra ninguno', () => {
    expect(sugerirRubros('Necesito ayuda con algo de mi casa').map((r) => r.slug)).toEqual([
      'plomeria',
      'electricidad',
      'gas-matriculado',
      'limpieza',
    ])
  })

  it('sugiere el rubro cuyo nombre aparece en el mensaje', () => {
    expect(sugerirRubros('Busco una niñera')).toEqual([
      { slug: 'nineras', nombre: 'Niñeras' },
    ])
  })

  it('respeta el máximo pedido', () => {
    expect(sugerirRubros('Necesito ayuda', 2)).toHaveLength(2)
  })
})
```

- [ ] **Step 2: Correr los tests y verlos fallar**

Run: `npx vitest run tests/asistente-parametros.test.ts`

Expected: FAIL porque `sugerirRubros` no existe.

- [ ] **Step 3: Implementar `sugerirRubros`**

Al final de `src/lib/catalogo.ts`, después de `inferirRubroDesdeTexto`, agregar:

```ts
/** Rubros que se ofrecen cuando el mensaje no alcanza para elegir uno. */
const SUGERENCIAS_BASE = ['plomeria', 'electricidad', 'gas-matriculado', 'limpieza']

/**
 * Rubros para ofrecer como botones cuando no se entiende el mensaje.
 *
 * Cuenta cuántas palabras del nombre de cada rubro aparecen en el texto y
 * ordena por coincidencias. Si no hay ninguna, devuelve los rubros más comunes
 * del catálogo para que la persona pueda empezar igual.
 */
export function sugerirRubros(
  texto: string,
  maximo = 4,
): { slug: string; nombre: string }[] {
  const palabras = new Set(palabrasNormalizadas(texto))

  const coincidencias = RUBROS_POR_NOMBRE.map((rubro) => ({
    slug: rubro.slug,
    nombre: obtenerNombreRubro(rubro.slug) ?? rubro.slug,
    cantidad: rubro.palabras.filter((palabra) => palabras.has(palabra)).length,
  }))
    .filter((rubro) => rubro.cantidad > 0)
    .sort((a, b) => b.cantidad - a.cantidad)
    .slice(0, maximo)
    .map(({ slug, nombre }) => ({ slug, nombre }))

  if (coincidencias.length > 0) return coincidencias

  return SUGERENCIAS_BASE
    .map((slug) => ({ slug, nombre: obtenerNombreRubro(slug) }))
    .filter((rubro): rubro is { slug: string; nombre: string } => Boolean(rubro.nombre))
    .slice(0, maximo)
}
```

- [ ] **Step 4: Correr los tests y verlos pasar**

Run: `npx vitest run tests/asistente-parametros.test.ts`

Expected: PASS. Si `Necesito ayuda` devuelve más o menos de 2, revisar que `maximo` se aplique también al fallback.

- [ ] **Step 5: Commit**

```bash
git add src/lib/catalogo.ts tests/asistente-parametros.test.ts
git commit -m "feat(asistente): sugiere rubros cuando no entiende el mensaje"
```

---

### Task 4: API con límite, contexto y sugerencias

**Files:**
- Modify: `src/app/api/asistente/route.ts` (archivo completo)

**Interfaces:**
- Consumes: `LARGO_MAXIMO_MENSAJE`, `extraerParametros`, `leerContexto`, `leerMensaje` de `@/lib/asistente`; `sugerirRubros`, `obtenerNombreRubro` de `@/lib/catalogo`; `ipHasheada` de `@/lib/peticion`; `rateLimit` de `@/lib/ratelimit`; `obtenerRecomendados`.
- Produces: `POST /api/asistente` con body `{ mensaje, contexto? }`. Todas las respuestas 200 incluyen `parametros`; la respuesta `pregunta` incluye `sugerencias`.

- [ ] **Step 1: Reemplazar la ruta completa**

Contenido nuevo de `src/app/api/asistente/route.ts`:

```ts
import { NextRequest, NextResponse } from 'next/server'

import { logger } from '@/lib/logger'
import { obtenerNombreRubro, sugerirRubros } from '@/lib/catalogo'
import {
  LARGO_MAXIMO_MENSAJE,
  extraerParametros,
  leerContexto,
  leerMensaje,
} from '@/lib/asistente'
import { ipHasheada } from '@/lib/peticion'
import { rateLimit } from '@/lib/ratelimit'
import { obtenerRecomendados } from '@/services/resenas'

export const dynamic = 'force-dynamic'

/**
 * POST /api/asistente
 * Body: { mensaje: string, contexto?: { rubro?: string, provincia?: string } }
 *
 * Clasifica el mensaje en un rubro del catálogo real y devuelve recomendaciones
 * usando ranking bayesiano. El contexto conserva el rubro y la provincia de los
 * mensajes anteriores; el mensaje actual siempre gana.
 */
export async function POST(request: NextRequest): Promise<NextResponse> {
  try {
    // El límite va antes de tocar la base: es un endpoint público.
    const ipHash = await ipHasheada()
    const resultadoLimite = await rateLimit(`asistente:ip:${ipHash}`, 30, 60)

    if (resultadoLimite.limitado) {
      return NextResponse.json(
        { error: 'Demasiadas consultas. Probá en un minuto.' },
        { status: 429 },
      )
    }

    // JSON roto es un error del cliente, no del servidor: cae en el 400.
    const body = await request.json().catch(() => null)
    const mensaje = leerMensaje(body?.mensaje)

    if (!mensaje) {
      return NextResponse.json(
        {
          error: `El mensaje tiene que tener entre 1 y ${LARGO_MAXIMO_MENSAJE} caracteres.`,
        },
        { status: 400 },
      )
    }

    const params = extraerParametros(mensaje, leerContexto(body?.contexto))

    if (!params.rubro) {
      return NextResponse.json({
        tipo: 'pregunta',
        respuesta:
          'Contame qué está pasando o qué servicio necesitás. Por ejemplo: pérdida de agua, no hay luz, limpieza.',
        necesita: { rubro: true },
        parametros: params,
        sugerencias: sugerirRubros(mensaje),
      })
    }

    const recomendados = await obtenerRecomendados({
      rubro: params.rubro,
      provincia: params.provincia,
      limite: params.limite ?? 5,
    })

    const nombreRubro = obtenerNombreRubro(params.rubro) ?? params.rubro

    if (recomendados.length === 0) {
      return NextResponse.json({
        tipo: 'sin_resultados',
        respuesta: params.provincia
          ? `No encontré profesionales de ${nombreRubro} en ${params.provincia}. Probá con otro rubro o provincia.`
          : `No encontré profesionales de ${nombreRubro}. Probá con otro rubro.`,
        parametros: params,
      })
    }

    const items = recomendados.map((p: any) => ({
      id: p.id,
      slug: p.slug,
      nombre: p.name,
      rubro: params.rubro,
      provincia: params.provincia ?? null,
      ciudad: p.baseCity?.name ?? null,
      puntajeBayesiano: Number(p.puntaje_bayesiano ?? 0),
      cantidadResenas: Number(p.cantidad_resenas ?? 0),
      promedioResenas: Number(p.promedio_resenas ?? 0),
      logoUrl: p.logoUrl,
      avatarUrl: p.avatarUrl,
      companyVerified: p.companyVerifiedAt !== null,
      whatsappVerified: p.whatsappVerifiedAt !== null,
      heartsCount: p.heartsCount,
    }))

    return NextResponse.json({
      tipo: 'recomendaciones',
      respuesta: `Encontré ${items.length} profesional${items.length > 1 ? 'es' : ''} para vos:`,
      items,
      parametros: params,
    })
  } catch (error) {
    logger.error('Error en asistente', { error })
    return NextResponse.json(
      { error: 'Error interno del asistente' },
      { status: 500 },
    )
  }
}
```

- [ ] **Step 2: Verificar tipos y lint**

Run: `npm run typecheck`

Expected: sin errores.

Run: `npm run lint`

Expected: solo los warnings preexistentes de `<img>` en `AsistenteIA.tsx` y `Destacados.tsx`, sin errores.

- [ ] **Step 3: Probar la validación sin base de datos**

Levantar el servidor en segundo plano: `npm run dev`.

En otra terminal:

```powershell
$body = @{ mensaje = ('a' * 501) } | ConvertTo-Json -Compress
try {
  Invoke-WebRequest -Uri 'http://localhost:3000/api/asistente' -Method POST -ContentType 'application/json' -Body $body | Out-Null
} catch {
  $_.Exception.Response.StatusCode.value__
}
```

Expected: `400`.

```powershell
try {
  Invoke-WebRequest -Uri 'http://localhost:3000/api/asistente' -Method POST -ContentType 'application/json' -Body '{' | Out-Null
} catch {
  $_.Exception.Response.StatusCode.value__
}
```

Expected: `400` (JSON roto, no `500`).

```powershell
$body = @{ mensaje = 'Necesito ayuda con algo de mi casa' } | ConvertTo-Json -Compress
(Invoke-WebRequest -Uri 'http://localhost:3000/api/asistente' -Method POST -ContentType 'application/json' -Body $body).Content
```

Expected: `"tipo":"pregunta"`, `"sugerencias"` con 4 rubros y `"parametros":{}`.

- [ ] **Step 4: Probar el rate limit sin base de datos**

Con el mismo servidor, mandar 31 mensajes vacíos (el límite corre antes de validar):

```powershell
1..31 | ForEach-Object {
  $body = @{ mensaje = '' } | ConvertTo-Json -Compress
  try {
    (Invoke-WebRequest -Uri 'http://localhost:3000/api/asistente' -Method POST -ContentType 'application/json' -Body $body).StatusCode
  } catch {
    $_.Exception.Response.StatusCode.value__
  }
} | Group-Object | Select-Object Name, Count
```

Expected: las primeras respuestas son `400` y al menos una es `429`. Detener el servidor después.

- [ ] **Step 5: Commit**

```bash
git add src/app/api/asistente/route.ts
git commit -m "feat(asistente): rate limit, contexto y sugerencias en la API"
```

---

### Task 5: Chat con memoria, chips y errores visibles

**Files:**
- Modify: `src/components/busqueda/AsistenteIA.tsx`

**Interfaces:**
- Consumes: `POST /api/asistente` con `{ mensaje, contexto }`; `ContextoAsistente` (solo tipo).
- Produces: ningún export nuevo. El formulario y los chips usan `enviarTexto(texto: string)`.

- [ ] **Step 1: Sumar el tipo de sugerencia y el contexto**

En `src/components/busqueda/AsistenteIA.tsx`, después de `import { cn } from '@/lib/cn'`, agregar:

```tsx
import type { ContextoAsistente } from '@/lib/asistente'
```

Y antes de `type Mensaje`, agregar:

```tsx
type SugerenciaRubro = {
  slug: string
  nombre: string
}
```

Dentro de `type Mensaje`, después de `parametros?: AsistenteParams`, agregar:

```tsx
  sugerencias?: SugerenciaRubro[]
```

Dentro de `type AsistenteResponse`, después de `necesita?: { rubro: boolean; provincia: boolean }`, agregar:

```tsx
  sugerencias?: SugerenciaRubro[]
```

- [ ] **Step 2: Cambiar los ejemplos**

Reemplazar el bloque `EJEMPLOS` por:

```tsx
const EJEMPLOS = [
  'Tengo una pérdida de agua',
  'No me anda el aire',
  'Se rompió una cerradura',
  'Necesito limpieza',
  'Busco electricista urgente'
]
```

- [ ] **Step 3: Guardar el contexto en un ref**

Después de `const inputRef = useRef<HTMLInputElement>(null)`, agregar:

```tsx
  const contextoRef = useRef<ContextoAsistente>({})
```

- [ ] **Step 4: Reemplazar `enviarMensaje` por `enviarTexto`**

Reemplazar la función `enviarMensaje` completa (desde `const enviarMensaje = async (e: FormEvent) => {` hasta el `}` que cierra antes de `const usarEjemplo`) por:

```tsx
  const enviarTexto = async (texto: string) => {
    const mensaje = texto.trim()
    if (!mensaje || cargando) return

    setMensajes(prev => [...prev, {
      id: crypto.randomUUID(),
      rol: 'usuario',
      contenido: mensaje
    }])
    setInput('')
    setCargando(true)
    setMostrarEjemplos(false)

    try {
      const res = await fetch('/api/asistente', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ mensaje, contexto: contextoRef.current })
      })

      const data: AsistenteResponse = await res.json()

      if (!res.ok) {
        setMensajes(prev => [...prev, {
          id: crypto.randomUUID(),
          rol: 'asistente',
          contenido: data.error ?? 'Ups, hubo un error. Probá de nuevo en un momento.'
        }])
        return
      }

      contextoRef.current = {
        rubro: data.parametros?.rubro,
        provincia: data.parametros?.provincia
      }

      setMensajes(prev => [...prev, {
        id: crypto.randomUUID(),
        rol: 'asistente',
        contenido: data.respuesta,
        items: data.items,
        parametros: data.parametros,
        sugerencias: data.sugerencias
      }])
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

  const enviarMensaje = (e: FormEvent) => {
    e.preventDefault()
    void enviarTexto(input)
  }
```

- [ ] **Step 5: Resetear el contexto al limpiar**

En `limpiarChat`, después de `setMostrarEjemplos(true)`, agregar:

```tsx
    contextoRef.current = {}
```

- [ ] **Step 6: Renderizar los chips de sugerencia**

Dentro de la burbuja del asistente, después del bloque de tarjetas y antes de cerrar el `div` de la burbuja. El bloque actual termina así:

```tsx
                        <span className="text-noa-blue font-medium text-sm">Ver</span>
                      </a>
                    ))}
                  </div>
                )}
              </div>
```

Insertar los chips entre `)}` y `</div>`:

```tsx
                {msg.sugerencias && msg.sugerencias.length > 0 && (
                  <div className="mt-3 flex flex-wrap gap-2">
                    {msg.sugerencias.map((sugerencia) => (
                      <button
                        key={sugerencia.slug}
                        type="button"
                        onClick={() => void enviarTexto(sugerencia.nombre)}
                        disabled={cargando}
                        className="rounded-full border border-noa-blue/30 px-3 py-1 text-xs font-semibold text-noa-blue transition-colors hover:bg-noa-blue/10 disabled:opacity-50"
                      >
                        {sugerencia.nombre}
                      </button>
                    ))}
                  </div>
                )}
```

- [ ] **Step 7: Cambiar el copy y el límite del input**

Reemplazar:

```tsx
            <p className="text-xs text-muted">Ranking bayesiano • Reseñas reales</p>
```

por:

```tsx
            <p className="text-xs text-muted">Contame qué necesitás y te oriento</p>
```

Reemplazar:

```tsx
              <p>Escribí qué necesitás y te recomiendo profesionales</p>
```

por:

```tsx
              <p>Contame qué problema tenés o qué servicio buscás</p>
```

En el `Input`, reemplazar:

```tsx
              placeholder="Ej: plomero en Tafí del Valle"
```

por:

```tsx
              placeholder="Ej: tengo una pérdida de agua"
              maxLength={500}
```

- [ ] **Step 8: Verificar tipos y lint**

Run: `npm run typecheck`

Expected: sin errores.

Run: `npm run lint`

Expected: solo los warnings preexistentes de `<img>`, sin errores.

- [ ] **Step 9: Probar el flujo en el navegador**

Con `npm run dev`, abrir `http://localhost:3000/buscar` y verificar:

1. "Tengo una pérdida de agua" devuelve tarjetas o "sin resultados", nunca la pregunta genérica.
2. Después de "Busco un plomero", escribir "en Salta": la respuesta conserva el rubro y menciona Salta.
3. "Necesito ayuda con algo de mi casa" muestra 4 chips; al hacer clic en uno, se envía ese rubro y llega una respuesta.
4. La X limpia mensajes y contexto: después de limpiar, "en Salta" vuelve a preguntar el rubro.

Si la base local no está disponible, dejar constancia y repetir estas pruebas contra el deploy en Task 7.

- [ ] **Step 10: Commit**

```bash
git add src/components/busqueda/AsistenteIA.tsx
git commit -m "feat(asistente): memoria, chips y errores visibles en el chat"
```

---

### Task 6: Asistente en la home

**Files:**
- Modify: `src/app/page.tsx:19-29` (imports)
- Modify: `src/app/page.tsx:224-229` (después del hero)

**Interfaces:**
- Consumes: componente `AsistenteIA`.
- Produces: sección visible en `/` entre el hero y los Destacados.

- [ ] **Step 1: Importar el componente**

En `src/app/page.tsx`, junto a los imports de componentes de búsqueda, agregar:

```tsx
import { AsistenteIA } from '@/components/busqueda/AsistenteIA'
```

- [ ] **Step 2: Insertar la sección después del hero**

Después del cierre de `<HeroSlideshow ... />` y antes del comentario de Destacados, agregar:

```tsx
      {/* Asistente de búsqueda: guía por problema, después del hero. */}
      <section aria-label="Asistente IA" className="mx-auto max-w-6xl px-4 py-8">
        <AsistenteIA />
      </section>
```

- [ ] **Step 3: Verificar tipos**

Run: `npm run typecheck`

Expected: sin errores.

- [ ] **Step 4: Verificar la home**

Con `npm run dev`, abrir `http://localhost:3000/` y confirmar que el asistente aparece entre el hero y "Destacados en tu zona", sin un título duplicado.

- [ ] **Step 5: Commit**

```bash
git add src/app/page.tsx
git commit -m "feat(home): asistente de busqueda despues del hero"
```

---

### Task 7: Verificación completa

**Files:**
- Ninguno nuevo; corregir lo que falle.

- [ ] **Step 1: Correr typecheck**

Run: `npm run typecheck`

Expected: sin errores.

- [ ] **Step 2: Correr la suite completa**

Run: `npm test`

Expected: todos los tests pasan (la suite actual más los casos nuevos de `buscador-natural` y `asistente-parametros`). Correr sola: `tests/reglas-proyecto.test.ts` tiene timeout de 5 s y falla si compite con typecheck o lint.

- [ ] **Step 3: Correr lint**

Run: `npm run lint`

Expected: solo los warnings preexistentes de `<img>`, sin errores.

- [ ] **Step 4: Compilar sin migraciones**

Run: `node node_modules/next/dist/bin/next build`

Expected: build exitoso. No usar `npm run build` en local: ejecuta migraciones contra la base.

- [ ] **Step 5: Repasar los criterios de aceptación de la spec**

Con el servidor local o el deploy:

1. "Tengo una pérdida de agua en la cocina" → recomendaciones/sin resultados de Plomería.
2. "Tengo una pérdida de gas" → Gasista matriculado.
3. "Busco un plomero" y luego "en Salta" → conserva rubro y filtra por Salta.
4. "Necesito ayuda con algo de mi casa" → 4 chips clickeables.
5. Mensaje de 501 caracteres → 400 y error visible en el chat.
6. Consulta 31 en un minuto → 429 y error visible en el chat.
7. La home muestra el asistente después del hero.

- [ ] **Step 6: Commit final si hubo ajustes**

```bash
git add -A
git commit -m "fix(asistente): ajustes de verificacion final"
```

Solo si `git status` muestra cambios. Si no, no crear un commit vacío.
