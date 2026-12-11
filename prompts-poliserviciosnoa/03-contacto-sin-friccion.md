# 03 · Contacto sin login y etiqueta "Nuevo"

Seguí el loop de `00-reglas.md`.

## Problemas detectados
1. Las tarjetas muestran "Ingresá antes de contactar para poder valorar a este profesional después". El competidor (TodoOficio) deja contactar sin registro. Pedir login antes del WhatsApp hace perder clientes.
2. Los perfiles sin reseñas muestran "0", que se lee como "mal calificado".

## Tareas
1. Investigá cómo funciona `/api/contacto/[slug]`: qué registra, si exige sesión y a dónde redirige. Documentalo en `PLAN.md`.
2. Hacé que el botón **WhatsApp funcione sin sesión**. Si la ruta registra el contacto para permitir valorar luego:
   - con sesión: registrar como hasta ahora;
   - sin sesión: registrar el clic de forma anónima (contador) y redirigir igual a WhatsApp.
   No elimines la lógica de valoración existente.
3. Reemplazá el texto de la tarjeta por uno opcional y discreto: "¿Lo contrataste? Ingresá para dejar tu opinión." Mostralo solo debajo del botón, nunca bloqueándolo.
4. Donde se muestra la puntuación: si `cantidadResenas === 0` (usá el nombre real del campo), mostrar una etiqueta "Nuevo" con las clases existentes del sistema de diseño en lugar de "0". Si hay reseñas, mostrar promedio con 1 decimal y cantidad: "4,8 (12)".
5. No cambies colores ni layout de la tarjeta más allá de esto.

## Verificación
- Con sesión cerrada, en `/buscar`, el botón WhatsApp abre `wa.me` directamente.
- Un perfil sin reseñas muestra "Nuevo".
```powershell
rg -n "Ingresá antes de contactar" app components src
npm run lint; npm run build
```

## Criterios de aceptación
- `rg` no devuelve resultados.
- El contacto funciona logueado y deslogueado.
- No se ve "0" como puntuación en ninguna tarjeta ni perfil.
