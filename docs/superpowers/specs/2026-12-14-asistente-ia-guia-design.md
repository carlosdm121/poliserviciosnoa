# Asistente de búsqueda: problemas, contexto y sugerencias

Fecha: 2026-12-14
Estado: aprobado

## Objetivo

Mejorar el Asistente IA que ya existe para que:

1. Entienda descripciones de problemas además del nombre del oficio
   ("Tengo una pérdida de agua en la cocina" → Plomería).
2. Recuerde el rubro y la provincia entre mensajes ("en Salta" después de
   "busco un plomero").
3. Cuando no pueda identificar el rubro, ofrezca hasta 4 rubros sugeridos como
   botones para elegir, en vez de solo preguntar de nuevo.
4. Aparezca también en la home, debajo del hero.

No se integra un LLM: sigue siendo un asistente de reglas, sin costo por
consulta ni dependencia externa.

## Contexto actual

- `src/components/busqueda/AsistenteIA.tsx`: chat que envía `{ mensaje }` a
  `/api/asistente`. Se muestra en `/buscar` y en la landing de provincia.
- `src/app/api/asistente/route.ts`: detecta rubro con
  `inferirRubroDesdeTexto`, provincia por nombre/capital/slug y límite por
  regex; consulta `obtenerRecomendados` (ranking bayesiano).
- `src/lib/catalogo.ts`: catálogo real (`prisma/data/categories.ts`) y
  diccionario `SINONIMOS_RUBRO`.
- `tests/buscador-natural.test.ts`: pruebas de inferencia y búsqueda.

Limitaciones actuales:

- "pérdida", "fuga", "inundación" y otras palabras de problemas no están en el
  diccionario, así que la frase cae en la pregunta genérica.
- Cada mensaje se procesa aislado: no hay memoria de rubro ni provincia.
- Cuando no identifica el rubro, solo devuelve texto; no ofrece opciones.
- `/api/asistente` es público y no tiene rate limit.

## Decisiones

1. **Sin LLM.** Se amplía el diccionario de sinónimos y se agregan sugerencias.
   No hay API key, costo por consulta ni proveedor externo.
2. **Contexto en el cliente.** El chat conserva el último `{ rubro, provincia }`
   que devolvió la API y lo manda en el siguiente mensaje. El servidor valida
   ambos valores contra el catálogo y la lista de provincias antes de usarlos.
3. **Sugerencias como botones.** Si no se identifica el rubro, la API devuelve
   hasta 4 rubros sugeridos y el chat los muestra como chips clickeables.
4. **Home después del hero.** Se reutiliza el mismo componente, sin tocar el
   buscador del hero ni los Destacados.
5. **Límites.** Mensaje de hasta 500 caracteres y 30 consultas por minuto por IP
   hasheada, con el mismo `rateLimit` de Upstash que usa el resto del sitio.

## 1. Interpretación

### Sinónimos

En `src/lib/catalogo.ts`, ampliar `SINONIMOS_RUBRO` con palabras de problemas
frecuentes. Las claves y los valores siguen la regla actual: minúsculas, sin
tildes y slugs reales del catálogo.

Agregados mínimos:

- `plomeria`: `perdida`, `fuga`, `inundacion`, `inunda`, `bano`, `ducha`.
- `electricidad`: `apagon`, `tension`.
- `cerrajeria`: `cerrojo`.
- `limpieza`: `mugre`, `sucio`, `suciedad`.
- `jardineria-poda`: `pasto`, `maleza`.
- `albanileria`: `pared`, `grieta`, `raja`.
- `pintura`: `barniz`, `laca`.
- `mecanica-automotor`: `coche`, `vehiculo`.
- `reparacion-celulares`: `pantalla` no se agrega: es ambigua con TV y otros
  rubros.

No se agregan palabras demasiado amplias como `agua` o `casa`: la inferencia
actual devuelve el primer sinónimo que aparece en la frase y una palabra
demasiado amplia desvía rubros que ya funcionan. `luz` ya existe en el
diccionario actual y se mantiene.

**Excepción de seguridad.** `perdida` y `fuga` se agregan a plomería, pero una
frase que también menciona `gas` se clasifica como `gas-matriculado`. Sin esta
regla, "pérdida de gas" caería en plomería porque la palabra del problema
aparece antes que "gas". No es el recuadro de urgencias: solo asegura que el
rubro correcto gane.

### Contexto

Archivo nuevo: `src/lib/asistente.ts`. Contiene funciones puras, sin base de
datos ni `next/headers`:

```ts
export type ContextoAsistente = {
  rubro?: string
  provincia?: string
}

export type ParametrosAsistente = {
  rubro?: string
  provincia?: string
  limite?: number
}

export function leerContexto(valor: unknown): ContextoAsistente
export function leerMensaje(valor: unknown): string | undefined
export function extraerParametros(
  mensaje: string,
  contexto?: ContextoAsistente,
): ParametrosAsistente
```

`leerContexto` descarta cualquier valor que no sea un slug del catálogo o una
provincia válida. Acepta `unknown` porque el dato viene del cliente.

`leerMensaje` recorta el texto y lo acepta solo si es un string de 1 a 500
caracteres. La ruta usa el mismo límite para devolver `400`.

`extraerParametros` mueve la lógica que hoy vive en la ruta y agrega el
contexto como respaldo:

1. Detecta provincia por nombre, capital o slug, igual que hoy.
2. Detecta `limite` con la misma regex de hoy (`top 3`, `5 profesionales`).
3. `rubro = inferirRubroDesdeTexto(mensaje) ?? contexto.rubro`.
4. `provincia = provinciaDetectada ?? contexto.provincia`.

El mensaje siempre gana sobre el contexto. Así "mejor un electricista" cambia
de rubro aunque el anterior fuera plomería.

### Sugerencias

En `src/lib/catalogo.ts`:

```ts
export function sugerirRubros(
  texto: string,
  maximo?: number,
): { slug: string; nombre: string }[]
```

Funcionamiento:

1. Normaliza y singulariza las palabras del mensaje con los helpers privados
   que ya usa `inferirRubroDesdeTexto`.
2. Para cada rubro del catálogo, cuenta cuántas palabras de su nombre aparecen
   en el mensaje.
3. Devuelve hasta `maximo` (4 por defecto) rubros con al menos una coincidencia,
   ordenados por cantidad de coincidencias.
4. Si no hay ninguna coincidencia, devuelve los rubros comunes que existan en el
   catálogo: `plomeria`, `electricidad`, `gas-matriculado`, `limpieza`.

Las sugerencias usan el catálogo estático, igual que la inferencia actual. Si
un rubro sugerido no tiene perfiles, la siguiente respuesta lo informa como
`sin_resultados`.

## 2. API

Archivo: `src/app/api/asistente/route.ts`.

### Entrada

```ts
{
  mensaje: string
  contexto?: { rubro?: string; provincia?: string }
}
```

Validaciones:

- `mensaje` tiene que ser string y, después de `trim()`, no puede estar vacío
  ni superar los 500 caracteres. Si falla: `400` con `{ error }`.
- `contexto` pasa por `leerContexto`; lo inválido se ignora, no rompe la
  consulta.

### Rate limit

Antes de consultar la base:

```ts
const ipHash = await ipHasheada()
const limite = await rateLimit(`asistente:ip:${ipHash}`, 30, 60)
```

Si se supera: `429` con
`{ error: 'Demasiadas consultas. Probá en un minuto.' }`.

`ipHasheada` ya existe en `src/lib/peticion.ts` y hashea la IP; no se guarda la
IP en texto.

### Respuestas

Todas incluyen `parametros` con el rubro y la provincia resueltos (si existen),
para que el cliente actualice su contexto:

```ts
// Recomendaciones
{
  tipo: 'recomendaciones',
  respuesta: string,
  items: Item[],
  parametros: ParametrosAsistente
}

// No se identificó el rubro
{
  tipo: 'pregunta',
  respuesta: string,
  necesita: { rubro: true },
  parametros: ParametrosAsistente,
  sugerencias: { slug: string; nombre: string }[]
}

// No hay perfiles para ese rubro/provincia
{
  tipo: 'sin_resultados',
  respuesta: string,
  parametros: ParametrosAsistente
}
```

El texto de la pregunta cambia a algo orientado al problema:
"Contame qué está pasando o qué servicio necesitás. Por ejemplo: pérdida de
agua, no hay luz, limpieza."

## 3. Chat

Archivo: `src/components/busqueda/AsistenteIA.tsx`.

### Contexto

- Un `useRef<ContextoAsistente>({})` guarda el último rubro y provincia.
- En cada POST se envía `{ mensaje, contexto: contextoRef.current }`.
- Al recibir la respuesta, se actualiza el ref con
  `{ rubro: data.parametros?.rubro, provincia: data.parametros?.provincia }`.
- `limpiarChat` resetea el ref a `{}`.

### Envío

Extraer `enviarTexto(texto: string)`:

- Hace el `trim`, valida que no esté vacío y que no haya una consulta en curso.
- Agrega el mensaje del usuario, limpia el input y muestra el indicador de
  carga.
- Hace el `fetch` y agrega la respuesta.
- Si `!res.ok`, muestra `data.error` o un texto genérico. Hoy un `400` o `429`
  dejaría el mensaje del asistente vacío.
- Actualiza el contexto y apaga la carga en `finally`.

El formulario llama a `enviarTexto(input)`. Los chips llaman a
`enviarTexto(sugerencia.nombre)`.

### Sugerencias

- El tipo `Mensaje` suma `sugerencias?: { slug: string; nombre: string }[]`.
- Debajo del texto de una respuesta con `sugerencias`, se renderizan botones
  con el nombre del rubro. Son `<button type="button">` con texto visible y
  `aria-label` implícito por el texto.
- Al hacer clic, se envía el nombre del rubro como nuevo mensaje.

### Copy y ejemplos

- Subtítulo: "Contame qué necesitás y te oriento".
- Ejemplos:
  - "Tengo una pérdida de agua"
  - "No me anda el aire"
  - "Se rompió una cerradura"
  - "Necesito limpieza"
  - "Busco electricista urgente"
- Estado vacío: "Contame qué problema tenés o qué servicio buscás".
- `maxLength={500}` en el input.

## 4. Home

Archivo: `src/app/page.tsx`.

Después de `<HeroSlideshow />` y antes de `<Destacados />`:

```tsx
<section aria-label="Asistente IA" className="mx-auto max-w-6xl px-4 py-8">
  <AsistenteIA />
</section>
```

No se agrega un título visible duplicado: el componente ya tiene su encabezado
"Asistente IA". El `aria-label` mantiene la sección identificable para lectores
de pantalla. El fondo es el del `body` (`bg-surface`), igual que la sección de
Destacados.

## 5. Pruebas

### `tests/buscador-natural.test.ts`

Agregar un caso de problemas frecuentes:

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

### `tests/asistente-parametros.test.ts` (nuevo)

Pruebas de las funciones puras:

- `extraerParametros('Necesito un plomero en Salta capital')` devuelve
  `rubro: 'plomeria'` y `provincia: 'SALTA'`.
- `extraerParametros('en Salta', { rubro: 'plomeria' })` conserva el rubro del
  contexto y detecta la provincia.
- `extraerParametros('mejor un electricista', { rubro: 'plomeria' })` devuelve
  `electricidad`.
- `leerContexto({ rubro: 'inventado', provincia: 'MARTE' })` devuelve `{}`.
- `leerContexto({ rubro: 'plomeria', provincia: 'SALTA' })` conserva ambos.
- `leerMensaje('a'.repeat(501))` devuelve `undefined`; 500 caracteres se
  aceptan.
- `sugerirRubros('Necesito ayuda con algo de mi casa')` devuelve los cuatro
  rubros comunes; `sugerirRubros('Busco una niñera')` devuelve `nineras`.

## 6. Fuera de alcance

- **No hay LLM** ni OpenRouter. El texto libre se interpreta con el diccionario
  y el catálogo.
- **No se guarda historial en el servidor.** El contexto vive en el navegador y
  se pierde al recargar.
- **No se detectan urgencias** (olor a gas, chispas, inundación) con el recuadro
  fijo que preveía `prompts-ux/27-asistente.md`. Hoy "huele a gas" cae en
  Gasista matriculado y devuelve profesionales. Queda anotado como deuda de
  seguridad para una próxima etapa.
- No se cambia el ranking, el esquema de la base ni la tabla de perfiles.

## Criterios de aceptación

1. "Tengo una pérdida de agua en la cocina" devuelve recomendaciones de
   Plomería, no la pregunta genérica.
2. "Tengo una pérdida de gas" devuelve Gasista matriculado, no Plomería.
3. "Busco un plomero" y después "en Salta" mantiene el rubro y filtra por Salta.
4. "Necesito ayuda con algo de mi casa" muestra hasta 4 rubros sugeridos
   clickeables.
5. Un mensaje de 501 caracteres devuelve `400` y el chat muestra el error.
6. La consulta 31 en un minuto devuelve `429` y el chat muestra el error.
7. El asistente aparece en la home después del hero.
8. `npm run typecheck`, `npm test` y `npm run lint` pasan.
