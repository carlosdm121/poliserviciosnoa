# 01 · Textos rotos y testimonios de relleno

Seguí el loop de `00-reglas.md`.

## Problemas detectados en producción (evidencia real)
1. En `/publica-tu-servicio` se ven 3 testimonios idénticos firmados "Profesional • Rubro ejemplo" y el texto interno "Reemplazá con casos reales antes de lanzar."
2. Texto con errores: "Totalmente gratis, Recuerda no Transferis dinero a nadie, nuestro alojamiento es gratuito!"
3. El `<title>` sale duplicado: "Búsqueda | PoliserviciosNOA | PoliserviciosNOA" y "Publicá tu servicio | PoliserviciosNOA | PoliserviciosNOA".

## Tareas
1. Buscá `Rubro ejemplo`, `Reemplazá con casos reales` y el array/componente de testimonios. Hacé que la sección **no se renderice si no hay testimonios reales** (array vacío → no mostrar la sección). Dejá el array vacío con un comentario `// TODO: cargar testimonios reales`. NO escribas testimonios nuevos.
2. Buscá `Transferis` y reemplazá la frase por: "Nadie de PoliserviciosNOA te va a pedir una transferencia para darte de alta ni para verificar tu cuenta." (el precio se trata en la etapa 02, no lo toques acá).
3. Encontrá el `title.template` del layout raíz y los `title` de cada página. Corregí para que la marca aparezca UNA sola vez (ej.: template `"%s | PoliserviciosNOA"` y las páginas solo con su nombre).
4. Revisá ortografía de textos visibles en: home, `/buscar`, `/publica-tu-servicio`, `/ayuda`, `/registro`. Listá en `PLAN.md` cada corrección (antes → después). Solo errores claros; no reescribas el tono.

## Verificación
```powershell
rg -n "Rubro ejemplo|Reemplazá con casos reales|Transferis" --glob "!PLAN.md" --glob "!prompts/**"
npm run build; npm start
```
En otra terminal:
```powershell
(Invoke-WebRequest http://localhost:3000/buscar).Content | Select-String "<title>"
(Invoke-WebRequest http://localhost:3000/publica-tu-servicio).Content | Select-String "Rubro ejemplo"
```

## Criterios de aceptación
- La búsqueda con `rg` no devuelve resultados.
- El título muestra "PoliserviciosNOA" una sola vez.
- `/publica-tu-servicio` no muestra sección de testimonios.
