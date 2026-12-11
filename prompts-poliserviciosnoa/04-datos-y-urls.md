# 04 · Normalización de nombres y URLs de rubros

Seguí el loop de `00-reglas.md`.

## Problemas detectados
1. Nombres guardados en minúscula se muestran así: "mauricio peralta", "Brenda monroy".
2. Slugs de rubro con errores: `clas-particulares` (debería ser `clases-particulares`) y `cerrajería` (tilde en la URL; debería ser `cerrajeria`).

## Tareas
1. Creá una función `capitalizarNombre(nombre: string)` que respete partículas en minúscula (`de`, `del`, `la`, `los`, `y`) salvo al inicio, y apellidos compuestos con guion.
2. Aplicala en dos lugares:
   - **Al guardar** (registro y edición de perfil), en el servidor.
   - **Al mostrar**, como red de seguridad para datos viejos.
3. Generá un script de migración separado (no lo ejecutes) que corrija los nombres ya guardados en la base. Dejá instrucciones en `PLAN.md` para que Daniel lo corra.
4. Buscá dónde se definen los rubros (seed, constante o tabla). Corregí los dos slugs. Revisá TODOS los slugs: deben cumplir `^[a-z0-9]+(-[a-z0-9]+)*$`. Listá cualquier otro que no cumpla.
5. Agregá redirecciones 301 en `next.config` (`redirects()`) de los slugs viejos a los nuevos, también para `?rubro=` si la búsqueda usa query.
6. Si los perfiles guardan el slug del rubro en la base, incluí su corrección en el script de migración del punto 3.

## Verificación
```powershell
rg -n "clas-particulares|cerrajería" app components src lib data prisma supabase
npm run lint; npm run build
```
Escribí un test rápido (o un script `node`) que muestre: `capitalizarNombre("maría de los ángeles pérez-gómez")` → `"María de los Ángeles Pérez-Gómez"`.

## Criterios de aceptación
- No quedan slugs inválidos.
- Las URLs viejas redirigen con 301.
- Los nombres se ven capitalizados en `/buscar` y en el perfil.
