# 27 · Asistente: "Contanos qué te pasa"

Seguí `00-reglas-ux.md`. Requiere la etapa 26.

## Principio
La IA SOLO clasifica el problema en un rubro de la lista real. La base de datos elige a quién recomendar (con `obtenerRecomendados`). La IA nunca nombra profesionales, no diagnostica y no da precios.

## Flujo
1. La persona escribe o dicta su problema.
2. Chequeo de urgencias (sin IA, por palabras clave).
3. La IA devuelve el rubro (o una pregunta para aclarar, máximo una vez).
4. Se muestran los 3 mejor valorados de ese rubro en su provincia.

## Tareas
1. **Configuración** en variables de entorno (agregalas a `.env.example` sin valores):
   - `OPENROUTER_API_KEY`
   - `ASISTENTE_MODELO` (el modelo lo elige Daniel; no lo fijes en el código)
   La clave se usa SOLO en el servidor.
2. **Ruta `/api/asistente`** (POST, servidor):
   - Entrada: `{ texto, provincia, respuestaAclaracion? }`. Texto máximo 500 caracteres.
   - Lee la lista de rubros desde la base (nombre + slug).
   - Pide al modelo respuesta SOLO en JSON:
     ```json
     { "rubro": "slug-de-la-lista" | null, "confianza": "alta" | "media" | "baja", "pregunta": "texto" | null }
     ```
     Instrucción al modelo: elegir solo slugs de la lista dada; si no alcanza la información, devolver `rubro: null` y una `pregunta` corta. No diagnosticar, no estimar precios, no nombrar personas.
   - Validá el JSON: si el slug no está en la lista o el JSON es inválido → usar el plan B.
   - Tiempo máximo 8 segundos → plan B.
   - Si ya hubo una aclaración y sigue sin rubro → plan B (nunca una segunda pregunta).
3. **Urgencias (antes de llamar a la IA):** detectar palabras como "olor a gas", "pérdida de gas", "chispas", "cable quemado", "humo", "se inunda", "inundación". Mostrar PRIMERO un recuadro con textos fijos (no generados por IA) que Daniel revisará, por ejemplo:
   - Gas: "Salí del lugar, no prendas ni apagues luces, abrí puertas y ventanas, cerrá la llave de gas y llamá a emergencias desde afuera."
   - Electricidad: "Bajá la llave térmica si podés hacerlo sin riesgo y no toques cables. Si hay fuego, llamá al 911."
   - Agua: "Cerrá la llave de paso general."
   Guardá estos textos en un archivo aparte (`lib/asistente-urgencias.ts`) y anotá en `PLAN-UX.md` que Daniel debe revisarlos. Después del recuadro, seguir con el flujo normal.
4. **Plan B sin IA:** búsqueda por palabras clave sobre nombres de rubros y una lista de sinónimos en `lib/asistente-sinonimos.ts` (ej.: canilla, caño, inodoro → plomería; enchufe, térmica, luz → electricidad; calefón, estufa → gas). Devuelve hasta 3 rubros posibles para que la persona elija.
5. **Respuestas frecuentes:** guardá en una tabla de Supabase (migración nueva) la frase normalizada (minúsculas, sin tildes) → rubro, solo cuando la confianza fue "alta". Si la frase ya existe, no llames a la IA.
6. **Límite de uso:** máximo 10 consultas por hora por IP (tabla en Supabase con IP hasheada, no la IP en texto). Al superarlo, usar el plan B.
7. **Privacidad:** NO guardes el texto completo de la persona salvo en la tabla del punto 5 (normalizado, solo frases de confianza alta). Debajo del campo: "No escribas datos personales como tu dirección o documento."
8. **Interfaz** (en `/asistente` y con un acceso desde la home debajo del buscador: "¿No sabés qué servicio necesitás? Contanos qué te pasa"):
   - Campo grande con ejemplo: "Ej.: sale agua de abajo del calefón".
   - Botón de micrófono con Web Speech API (`es-AR`); si el navegador no lo soporta, el botón no se muestra.
   - Mientras responde: "Buscando…" (sin animaciones que se muevan solas).
   - Resultado: "Para eso necesitás: **Gasista matriculado**" + 3 tarjetas de `obtenerRecomendados` con sus botones de contacto + "Ver todos los gasistas en {provincia}".
   - Si no hay profesionales de ese rubro en la provincia: decirlo y ofrecer provincias cercanas con resultados.
   - Botón "No era eso" → muestra el plan B para elegir otro rubro.
   - Aclaración debajo: "Ordenamos a los profesionales por las opiniones de otros clientes."
9. Sin Destacados ni anuncios en esta pantalla por ahora (zonas reservadas).

## Verificación
```powershell
npm run lint; npm run build; npm run dev
```
Probá estos casos y anotá el resultado en `PLAN-UX.md`:
- "sale agua de abajo del calefón" → plomería o gas, con o sin pregunta
- "huele a gas en la cocina" → recuadro de urgencia + gas
- "quiero clases de guitarra" → clases particulares
- "hola" → pregunta de aclaración
- texto de 600 caracteres → rechazado con mensaje claro
- sin `OPENROUTER_API_KEY` → plan B funciona
- 11 consultas seguidas → la 11 usa plan B

## Criterios de aceptación
- La IA nunca devuelve un rubro fuera de la lista ni nombres de personas.
- Las urgencias se detectan sin IA y con textos fijos.
- El plan B funciona sin conexión a la IA.
- La clave de API no aparece en el código del cliente:
  ```powershell
  rg -n "OPENROUTER_API_KEY" .next/static
  ```
  no debe devolver resultados.
