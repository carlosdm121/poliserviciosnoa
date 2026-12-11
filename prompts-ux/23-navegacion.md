# 23 · Navegación simple

Seguí `00-reglas-ux.md`.

## Tareas
1. **Menú visible:** en móvil, "Buscar" y "Publicar mi servicio" visibles en el header sin abrir el menú. El resto puede quedar en el menú, que debe decir "Menú" junto al ícono.
2. **Botón "Volver":** en perfil, resultados de búsqueda y páginas de provincia, un botón "← Volver" arriba a la izquierda. Si el usuario llegó desde fuera del sitio (sin historial), que lleve a la provincia del perfil o a la home.
3. **Provincia recordada:**
   - Al elegir provincia, guardala en `localStorage` (con try/catch) y en una cookie de 1 año para usarla del lado del servidor.
   - En la home y en `/buscar`, preseleccionala.
   - Mostrá siempre visible cuál está elegida, con "Cambiar provincia".
4. **Sin movimiento automático:** buscá carruseles, sliders o textos que roten solos. Quitales el autoplay. Si hay carruseles, reemplazalos por grilla fija (2 columnas en móvil). Listá en `PLAN-UX.md` lo encontrado.
5. **Enlace "Saltar al contenido"** al inicio de cada página, visible al recibir foco.
6. **Estados vacíos claros:** si una búsqueda no tiene resultados, mostrar "No encontramos profesionales para eso en {provincia}" + sugerencias (otro rubro parecido, otra provincia) + botón "Volver a buscar". Nunca una pantalla vacía.
7. **Migas de pan:** si ya existen, solo ajustá tamaño y contraste; si no existen, no las agregues (dependen del SEO, zona reservada).

## Verificación
```powershell
npm run lint; npm run build; npm run dev
rg -n "autoplay|setInterval|autoPlay" app components src
```
Probá: elegir Salta → cerrar la pestaña → volver a entrar: Salta sigue elegida. Abrir un perfil desde un link directo y tocar "Volver".

## Criterios de aceptación
- Acciones clave visibles sin abrir el menú.
- Nada se mueve solo.
- La provincia se recuerda entre visitas.
- Ninguna búsqueda termina en pantalla vacía sin opciones.
