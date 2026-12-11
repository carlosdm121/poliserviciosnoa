# 21 · Visual: color de marca, tipografía, contraste y bordes

Seguí `00-reglas-ux.md`. Es la ÚNICA etapa de la serie que puede cambiar estilos globales.

## Problemas de partida
- Solo el header usa color de marca; el resto es blanco y negro y todo pesa igual.
- Bordes negros gruesos en todo: nada se destaca.
- Mayúsculas en textos largos: se leen más lento.

## Tareas
1. **Inventario** (sin editar): en `PLAN-UX.md` listá los tokens de `tailwind.config` con su hex y las clases de `globals.css` con los componentes que las usan. Usá también `ux-auditoria/LINEA-BASE.md`.
2. **Color de acento:** elegí UN token `noa.*` (el del header). No crees colores nuevos. Aplicalo en:
   - botón principal (`.btn` primario) con hover y foco;
   - íconos de rubros;
   - números de "Cómo funciona";
   - etiquetas "Nuevo" y "WhatsApp verificado";
   - franja de fondo de la sección "¿Ofrecés un servicio?".
   El botón de WhatsApp conserva el token `whatsapp`.
3. **Tipografía:**
   - Texto base: 18 px en móvil (`text-lg` o ajuste en `body`), interlineado 1,5.
   - Textos secundarios (ciudad, reseñas, ayudas): mínimo 16 px.
   - Títulos: escala clara (ej.: 28 / 22 / 20 px en móvil).
   - Ancho máximo de párrafos: ~65 caracteres (`max-w-prose`).
   - `uppercase` solo en etiquetas de hasta 2 palabras. Quitálo de títulos, párrafos y botones.
4. **Contraste:**
   - Textos principales: 7:1 (AAA). Secundarios: mínimo 4,5:1 (AA).
   - Calculá cada combinación usada y anotala en `PLAN-UX.md`. Si no cumple, usá `ink` o `paper` para el texto.
   - Reemplazá grises claros que no cumplan.
5. **Bordes:**
   - Borde grueso (el actual) solo en tarjetas y botones principales.
   - Campos, separadores y contenedores secundarios: borde de 1–2 px o separación por espacio.
6. **Foco visible:** todos los elementos interactivos con un contorno de foco claro (`focus-visible`) de al menos 3 px en el color de acento o `ink`.
7. **Movimiento:** envolvé las animaciones de Framer Motion para respetar `prefers-reduced-motion` (sin animación si el usuario la redujo).
8. **Zoom:** si el meta viewport bloquea el zoom, quitá `maximum-scale` y `user-scalable`.

Hacé un cambio por vez y corré el build entre cada uno.

## Verificación
```powershell
npm run lint; npm run build; npm run dev
rg -n "uppercase" app components src
rg -n "maximum-scale|user-scalable" app src
```
Revisá en el navegador en modo móvil (380 px): home, `/buscar`, perfil, `/registro`. Probá con el zoom del navegador al 200%: nada se corta ni se superpone.

## Criterios de aceptación
- Acento solo en las zonas indicadas; ningún color nuevo.
- Contrastes documentados y cumpliendo.
- `uppercase` solo en etiquetas cortas.
- Zoom libre y foco visible.
