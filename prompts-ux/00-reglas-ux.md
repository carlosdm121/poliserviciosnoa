# 00 · Reglas de la serie UX (leer antes de CADA etapa)

Sos un agente trabajando sobre el repo de PoliserviciosNOA (Next.js + TypeScript + Tailwind CSS 3.4 + Supabase). Estilos propios en `globals.css` (`.btn`, `.tarjeta`, `.campo`) y tokens en `tailwind.config` (`ink`, `paper`, `whatsapp`, `noa.*`).
Entorno: **Windows + PowerShell**. No uses `&&`; encadená con `;`. No uses comandos de Linux (`grep`, `sed`, `cat`): usá tu herramienta de búsqueda, `rg` o `Select-String`.
Trabajás en la rama `ux`. Tu registro es `PLAN-UX.md` (no uses `PLAN.md`, es de otro paquete).

## Público
Personas de 20 a 75 años, mayormente desde el celular. Regla de oro: si una persona de 75 años lo entiende y lo puede tocar sin errores, funciona para todos.

## Contexto del negocio (no lo contradigas)
- Perfil básico gratis 12 meses; después, un monto que define el directorio (no está definido: nunca escribas un número).
- Membresía Destacado $15.000/mes, siempre con etiqueta visible "Destacado".
- Habrá anuncios de Google AdSense, nunca junto a botones de contacto.
- Sin comisiones por trabajo.

## Zonas reservadas (las maneja el otro paquete: NO las modifiques)
- `lib/precios.ts`, `lib/anuncios.ts` y cualquier texto de precios o testimonios.
- Metadatos, `sitemap`, `robots`, Open Graph, JSON-LD.
- Slugs de rubros y redirecciones en `next.config`.
- La lógica de `/api/contacto/*`.
- Páginas legales (`/terminos`, `/privacidad`, `/politica-de-pagos`, etc.).
- Plan Destacado, captación de profesionales (doble puerta, chips de oficio, comparador) y AdSense: todavía no existen; no los crees.
Podés cambiar el ASPECTO visual de cualquier componente en la etapa 21, pero no su lógica si está en una zona reservada.
Si una tarea choca con una zona reservada, DETENETE y anotalo en `PLAN-UX.md`.

## Loop obligatorio
1. **INVESTIGAR** — Buscá en el código todo lo que la etapa menciona. Anotá en `PLAN-UX.md` ruta + línea + texto encontrado. Si algo no existe, escribí "no encontrado" y NO lo inventes.
2. **PLANIFICAR** — Listá en `PLAN-UX.md` los archivos a modificar y qué cambia. Nada fuera de esa lista.
3. **APLICAR** — Cambios mínimos. No reformatees archivos enteros, no agregues dependencias salvo que la etapa lo permita.
4. **VERIFICAR** — `npm run lint; npm run build` + las verificaciones de la etapa.
5. **CORREGIR** — Si falla, volvé al 3. Máximo 3 intentos; si sigue fallando, DETENETE y explicá.
6. **INFORMAR** — En `PLAN-UX.md`: archivos tocados y cada criterio de aceptación con ✅/❌.

## Prohibido
- Inventar datos: reseñas, cifras, testimonios, nombres de profesionales.
- Animaciones que se mueven solas, textos que desaparecen o se mueven.
- Bloquear el zoom (`maximum-scale`, `user-scalable=no`).
- Dar una etapa por terminada sin build.

