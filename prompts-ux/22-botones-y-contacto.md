# 22 · Botones grandes, ícono + texto y barra de contacto en el perfil

Seguí `00-reglas-ux.md`. No modifiques la lógica de `/api/contacto/*` (zona reservada).

## Tareas
1. **Tamaño táctil:** todo botón y enlace tocable con mínimo 48 × 48 px y 8 px de separación con el siguiente. Listá en `PLAN-UX.md` los que no cumplían.
2. **Ícono + texto:** ningún ícono solo como acción. Ejemplos: "Escribir por WhatsApp", "Llamar", "Buscar", "Volver", "Menú". Si por espacio un ícono debe quedar solo, agregá `aria-label` y un texto visible debajo.
3. **Botón "Llamar" en el perfil:**
   - Investigá si el perfil tiene un campo de teléfono aparte del WhatsApp. Si no existe, usá el mismo número de WhatsApp en un enlace `tel:` con formato internacional (+54…).
   - Va al lado de "Escribir por WhatsApp", con estilo secundario (el principal sigue siendo WhatsApp).
   - Enlace directo `tel:`; no pases por `/api/contacto`.
4. **Barra fija inferior en el perfil (solo móvil):**
   - Contiene "Escribir por WhatsApp" y "Llamar", cada uno a media pantalla.
   - Respetá la zona segura del celular (`env(safe-area-inset-bottom)`).
   - Agregá espacio al final de la página para que la barra no tape contenido.
   - En escritorio no se muestra (los botones quedan en su lugar habitual).
5. **Tarjetas de resultados:** botón de contacto de ancho completo, con texto, en la parte inferior de cada tarjeta. El área tocable de la tarjeta (ver perfil) no debe superponerse con el botón.

## Verificación
```powershell
npm run lint; npm run build; npm run dev
```
En modo móvil (380 px), en un perfil: la barra se ve, no tapa contenido y los dos botones funcionan (`wa.me` y `tel:`). En escritorio la barra no aparece.

## Criterios de aceptación
- Ningún elemento tocable menor a 48 px.
- Ningún ícono sin texto ni `aria-label`.
- "Llamar" funciona en el perfil y en la barra fija.
