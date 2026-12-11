# 10 · Captación de profesionales (estrategia adaptada de TodoOficio)

Seguí el loop de `00-reglas.md`.

Usá la estrategia, NO sus textos ni su diseño: todos los textos deben ser propios y con la identidad de PoliserviciosNOA.

## Tareas
1. **Doble puerta de entrada en la home:** antes o dentro del hero, dos opciones claras: "Busco un profesional" (lleva al buscador) y "Ofrezco un servicio" (lleva a `/publica-tu-servicio`). Guardá la última elección en `localStorage` (con try/catch) para recordarla.
2. **Chips de oficio en `/publica-tu-servicio`:** debajo del título, 6 botones con los rubros más usados (calculalos desde la base; si hay menos de 6 con perfiles, usá Plomería, Electricidad, Gas matriculado, Albañilería, Pintura, Aire acondicionado) + "Otro rubro". Cada chip lleva a `/registro?rubro=<slug>` y el registro debe venir con ese rubro preseleccionado.
3. **Promoción Socios fundadores:** franja visible con "Gratis hasta el {finPromoFundador}" y una cuenta regresiva en días. Sin contadores falsos de cupos ni de usuarios.
4. **Comparador de comisiones:** bloque simple con dos inputs (precio por trabajo, trabajos por mes) que muestre cuánto se llevaría una app con comisión del 20% vs. $0 en PoliserviciosNOA. Aclarar debajo: "Ejemplo ilustrativo con una comisión del 20%."
5. **Vista previa antes de publicar:** en el registro, el último paso muestra el perfil tal como se verá en público, con botón "Publicar". Si ya existe, verificá que funciona y no lo dupliques.
6. **Baja desde el panel:** verificá que existe un botón "Despublicar / darme de baja" en el panel. Si no existe, agregalo (despublica, no borra datos).
7. **Ayuda humana:** botón flotante "¿Te ayudamos a armar tu perfil?" que abre WhatsApp, solo en `/publica-tu-servicio` y `/registro`.

## Verificación
```powershell
npm run lint; npm run build; npm run dev
```
Probá en modo móvil (380 px): home → "Ofrezco un servicio" → chip "Plomería" → registro con Plomería preseleccionada → vista previa.

## Criterios de aceptación
- El flujo completo funciona sin errores en consola.
- Ningún texto copiado literal de otro sitio.
- Ningún número falso (cupos, usuarios, testimonios).
