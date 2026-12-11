# Serie UX — PoliserviciosNOA (público de 20 a 75 años)

Paquete independiente del de correcciones. Tiene sus propias reglas (`00-reglas-ux.md`) y su propio registro (`PLAN-UX.md`).

## Antes de empezar
1. Terminá las correcciones 01 a 07 + auditoría 99 y subilas a `main`.
2. Creá la rama: `git checkout main; git pull; git checkout -b ux`
3. Copiá esta carpeta como `prompts-ux/` en la raíz del repo.

## Etapas
| Etapa | Qué hace | Cambia código |
|---|---|---|
| 20 | Auditoría de accesibilidad: línea base | No |
| 21 | Color de marca, tipografía, contraste y bordes | Sí |
| 22 | Botones grandes, ícono + texto, "Llamar" y barra fija en el perfil | Sí |
| 23 | Navegación: menú visible, Volver, provincia recordada, sin movimiento automático | Sí |
| 24 | Lenguaje claro | Sí |
| 25 | Registro paso a paso | Sí |
| 26 | Ranking ponderado por valoración | Sí |
| 27 | Asistente: describís el problema y te dice qué servicio y a quién | Sí |
| 28 | Prueba con personas reales (la hace Daniel) | No |
| 20 | Repetir al final para comparar con la línea base | No |

## Cómo usarlos
En OpenCode, una etapa por sesión:
> Leé `prompts-ux/00-reglas-ux.md` y ejecutá `prompts-ux/2X-....md`. No pases a otra etapa.

Al terminar todo: revisá `git diff main`, merge y deploy. Después volvés al paquete de correcciones: 10, 09 y 11.
