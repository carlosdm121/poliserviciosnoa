# 25 · Registro de profesionales paso a paso

Seguí `00-reglas-ux.md`. Muchos prestadores tienen 50 años o más: el registro tiene que poder completarse sin ayuda.

## Tareas
1. **Investigar:** documentá en `PLAN-UX.md` cómo es hoy el registro: campos, validaciones (cliente y servidor), dónde se guarda, verificación de WhatsApp y subida de fotos.
2. **Dividir en pasos** (sin cambiar el modelo de datos ni la validación del servidor):
   1. Tus datos (nombre, WhatsApp, contraseña)
   2. Tu oficio (rubro, provincia, ciudad)
   3. Tu trabajo (descripción, fotos)
   4. Revisá y publicá (vista previa del perfil)
   - Indicador "Paso 2 de 4" con nombre del paso.
   - Botones "Siguiente" y "Atrás" grandes; "Atrás" no borra lo cargado.
   - Si el registro ya tiene vista previa, reutilizala.
3. **Campos:**
   - Etiqueta siempre visible arriba del campo (no usar solo placeholder).
   - Altura mínima 48 px, texto 18 px.
   - `autocomplete` correcto (`name`, `tel`, `new-password`) e `inputMode="tel"` en teléfono.
   - Botón "Mostrar contraseña".
   - Ayuda debajo del campo cuando hace falta: "Con código de área, sin 0 ni 15. Ej.: 381 5551234".
4. **Errores:** se muestran al salir del campo o al tocar "Siguiente", junto al campo, en texto (no solo color), con `aria-describedby`. Al fallar, el foco va al primer campo con error.
5. **Borrador:** guardá el avance en `localStorage` (con try/catch, SIN la contraseña) para no perder datos si se cierra la página. Borralo al publicar.
6. **Fotos:** botón grande "Agregar fotos", vista previa, opción de borrar, y aviso claro si una foto es muy pesada.
7. No agregues el parámetro `?rubro=` ni chips de oficio (zona reservada, etapa 10 del otro paquete).

## Verificación
```powershell
npm run lint; npm run build; npm run dev
```
En móvil (380 px): completá un registro de prueba entero; cerrá la pestaña en el paso 3 y volvé: los datos siguen. Probá errores a propósito en cada paso.

## Criterios de aceptación
- 4 pasos con indicador.
- Validación del servidor intacta.
- Borrador sin contraseña.
- Errores claros, en texto y con foco.
