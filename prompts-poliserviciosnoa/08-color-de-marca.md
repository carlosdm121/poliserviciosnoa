# 08 · Aplicar el color de marca más allá del header

Seguí el loop de `00-reglas.md`. Etapa de diseño: es la ÚNICA donde podés tocar estilos.

## Problema
Solo el header usa el color de marca; el resto se ve en blanco y negro. El competidor usa UN color de marca de forma consistente en botones, íconos y destacados.

## Tareas
1. **Inventario primero, sin editar:** en `PLAN.md` listá los tokens de `tailwind.config` (`ink`, `paper`, `whatsapp`, `noa.*`) con su valor hex, y todas las clases propias de `globals.css` (`.btn`, `.tarjeta`, `.campo`, etc.). Indicá qué componentes usan cada una.
2. Elegí UN token `noa.*` como color de acento (el que usa el header). No crees colores nuevos.
3. Aplicalo SOLO en:
   - botón primario (`.btn` principal) y su estado hover/focus;
   - íconos de las categorías de rubros;
   - números de "Cómo funciona";
   - etiqueta "WhatsApp verificado" y "Nuevo";
   - una franja de fondo en la sección "¿Ofrecés un servicio?".
   El botón de WhatsApp mantiene el token `whatsapp`.
4. Contraste: todo texto sobre el acento debe cumplir WCAG AA (4.5:1). Calculalo y anotalo en `PLAN.md`; si no cumple, usá `ink` o `paper` para el texto.
5. Cambios en las clases de `globals.css` o en los componentes listados; no reescribas componentes.
6. Hacé un cambio por vez y corré el build entre cada uno.

## Verificación
```powershell
npm run lint; npm run build; npm run dev
```
Revisá en el navegador (modo móvil 380 px): home, `/buscar`, un perfil y `/publica-tu-servicio`.

## Criterios de aceptación
- El acento aparece en las 5 zonas indicadas y en ninguna otra nueva.
- Contrastes documentados y AA.
- No se agregaron colores fuera de los tokens existentes.
