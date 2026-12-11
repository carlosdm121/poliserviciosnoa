# 07 · Confianza: aviso legal en su lugar y señales reales

Seguí el loop de `00-reglas.md`.

## Problema detectado
En el pie de TODAS las páginas aparece: "PoliserviciosNOA es un intermediario: no prestamos servicios ni respondemos por el trabajo de los profesionales. La plataforma verifica que el número de WhatsApp exista, no verifica la identidad del profesional." Es correcto legalmente, pero repetido en todas partes resta confianza.

## Tareas
1. En el footer dejá una versión corta: "PoliserviciosNOA conecta clientes y profesionales. Ver [Términos](/terminos)."
2. Mové el texto completo a `/terminos` (si no está) y a una pregunta en `/ayuda`: "¿PoliserviciosNOA garantiza el trabajo?".
3. En la home, debajo del buscador, mostrá **datos reales calculados desde la base**: cantidad de profesionales publicados, rubros con al menos 1 perfil y provincias con perfiles. Si un número es menor a 10, NO lo muestres (ocultá ese indicador). Nada hardcodeado.
4. Agregá en la home una línea de identidad regional: "Hecha en Tucumán para todo el NOA." usando las clases tipográficas existentes.
5. No cambies colores ni la estructura del header.

## Verificación
```powershell
rg -n "no verifica la identidad" app components src
```
Debe aparecer solo en términos/ayuda, no en el footer.
```powershell
npm run lint; npm run build
```

## Criterios de aceptación
- Footer con aviso corto.
- Indicadores de la home salen de la base y se ocultan si son bajos.
