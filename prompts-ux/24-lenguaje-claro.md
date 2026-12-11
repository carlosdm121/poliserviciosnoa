# 24 · Lenguaje claro

Seguí `00-reglas-ux.md`. NO toques textos de precios, testimonios ni páginas legales (zona reservada).

## Criterios de redacción
- Voseo rioplatense, consistente en todo el sitio ("buscá", "escribí", "tenés").
- Frases cortas: máximo 20 palabras.
- Verbos de acción en botones: "Buscar plomero", "Escribir por WhatsApp", "Publicar mi servicio".
- Palabras de todos los días. Evitá: "categoría", "perfil verificado" sin explicar, "listado", "contactar", "CTA", anglicismos.
- Preguntas que guían: "¿Qué necesitás arreglar?", "¿En qué provincia estás?".

## Tareas
1. **Inventario:** extraé a `PLAN-UX.md` todos los textos visibles de home, `/buscar`, provincia, perfil, tarjetas, header, footer, `/ayuda`, `/registro` y mensajes de error. Formato: archivo · línea · texto actual.
2. **Propuesta:** al lado de cada texto que no cumpla los criterios, escribí la versión nueva. No cambies textos que ya cumplen.
3. **Explicaciones cortas** junto a:
   - "WhatsApp verificado" → "Comprobamos que este número de WhatsApp existe."
   - "Nuevo" → "Todavía no tiene opiniones."
   - Puntuación → "4,8 de 5 · 12 opiniones".
4. **Mensajes de error:** que digan qué pasó y cómo arreglarlo. Ej.: "Ese número no tiene WhatsApp. Revisá que empiece con el código de área, sin 0 ni 15."
5. **Buscador:** placeholder con ejemplo real: "Ej.: se me rompió la canilla, arreglar aire acondicionado".
6. Aplicá los cambios. Si el proyecto centraliza textos en un archivo, usalo.

## Verificación
```powershell
npm run lint; npm run build
rg -n "Contactar|categoría|listado" app components src
```

## Criterios de aceptación
- Inventario y propuesta documentados en `PLAN-UX.md`.
- Botones con verbo de acción.
- Ningún término técnico sin explicación.
- Errores con instrucción para resolverlos.
