# 00 · Reglas comunes (leer antes de CADA etapa)

Sos un agente trabajando sobre el repo de PoliserviciosNOA (Next.js + Tailwind CSS 3.4, estilos propios en `globals.css`: `.btn`, `.tarjeta`, `.campo`, tokens `ink`, `paper`, `whatsapp`, `noa.*`).
Entorno: **Windows + PowerShell**. No uses `&&`; encadená con `;`. No uses comandos de Linux (`grep`, `sed`, `cat`): usá tu herramienta de búsqueda, `rg` o `Select-String`.

## Contexto del negocio (no lo contradigas en ninguna etapa)
- **Perfil básico gratis durante 12 meses** desde el lanzamiento ("Socios fundadores"). Después se cobrará un monto que define el directorio: hoy NO está definido; nunca escribas un número.
- **Membresía Destacado: $15.000/mes**, opcional, para aparecer en el cartel después del hero y primero en búsquedas. Siempre con etiqueta visible "Destacado".
- **Anuncios de Google AdSense** en páginas públicas (etapa 11). Nunca por encima ni dentro del cartel de Destacados, y nunca junto a botones de WhatsApp.
- **Sin comisiones por trabajo**, siempre.
- Todos los precios, fechas e interruptores viven en `lib/precios.ts` y `lib/anuncios.ts`. Ningún monto escrito a mano en componentes.
- Si una tarea choca con este contexto, DETENETE y avisá en `PLAN.md` en vez de elegir por tu cuenta.

## Loop obligatorio (repetilo hasta cumplir los criterios de aceptación)

1. **INVESTIGAR** — Antes de tocar nada, buscá en el código cada cosa que la etapa menciona. Anotá en `PLAN.md` la evidencia: ruta del archivo + número de línea + texto encontrado. Si algo NO aparece, escribilo como "no encontrado" y NO lo inventes.
2. **PLANIFICAR** — En `PLAN.md`, listá exactamente qué archivos vas a modificar y qué cambia en cada uno. Nada fuera de esa lista.
3. **APLICAR** — Cambios mínimos. No reformatees archivos enteros, no renombres cosas que la etapa no pide, no agregues dependencias.
4. **VERIFICAR** — Ejecutá:
   ```powershell
   npm run lint; npm run build
   ```
   y después las búsquedas de verificación que indica la etapa. Todas deben dar el resultado esperado.
5. **CORREGIR** — Si algo falla, volvé al paso 3. Máximo 3 intentos. Si al tercero sigue fallando, DETENETE y explicá el error; no improvises.
6. **INFORMAR** — Al final escribí en `PLAN.md`: archivos modificados, qué verificaste y el resultado de cada criterio (✅/❌).

## Prohibido
- Inventar datos: testimonios, reseñas, cifras de profesionales, precios, premios, notas de prensa.
- Cambiar diseño/colores si la etapa no es de diseño.
- Borrar migraciones, datos de la base o variables de entorno.
- Dar una etapa por terminada sin haber corrido el build.

## Al terminar cada etapa
```powershell
git add -A; git commit -m "etapa XX: <resumen>"
```
