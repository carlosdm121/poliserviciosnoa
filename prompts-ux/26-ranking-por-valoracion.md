# 26 · Ranking ponderado por valoración

Seguí `00-reglas-ux.md`. Base del asistente (etapa 27).

## Problema
Ordenar por promedio simple es injusto: 1 reseña de 5★ le gana a 40 reseñas de 4,8★.

## Fórmula (promedio bayesiano)
```
puntaje = (v / (v + m)) * R + (m / (v + m)) * C
```
- `v`: cantidad de reseñas del perfil
- `R`: promedio del perfil
- `m`: mínimo de confianza = 5
- `C`: promedio general de todas las reseñas del sitio (si hay menos de 20 reseñas en total, usar C = 4,0)

## Tareas
1. **Investigar:** documentá en `PLAN-UX.md` cómo se guardan las reseñas y el orden actual de `/buscar` y provincias.
2. Creá en Supabase una **migración nueva** (no edites migraciones viejas) con una vista o función SQL que devuelva por perfil: `cantidad_resenas`, `promedio`, `puntaje`. Respetá las políticas RLS existentes.
3. Orden de resultados:
   1. Perfiles con reseñas, por `puntaje` descendente.
   2. Perfiles "Nuevo" (0 reseñas), en orden aleatorio por día (semilla = fecha), para darles visibilidad justa.
4. Aplicalo en `/buscar` y páginas de provincia. No toques la lógica de Destacados (todavía no existe).
5. Creá una función reutilizable `obtenerRecomendados({ rubro, provincia, ciudad?, limite })` que use este orden. La usará el asistente.
6. Mostrar al usuario el promedio real ("4,8 de 5 · 12 opiniones"), nunca el puntaje bayesiano.

## Verificación
Escribí un test o script con datos de ejemplo:
- A: 1 reseña de 5 → B: 40 reseñas de 4,8 → B debe quedar primero.
- C: 0 reseñas → va después de A y B.
```powershell
npm run lint; npm run build
```

## Criterios de aceptación
- Migración nueva, sin modificar las anteriores.
- El test confirma el orden.
- `obtenerRecomendados` existe y está documentada.
