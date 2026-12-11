# 02 · Precio coherente en todo el sitio (modelo nuevo)

Seguí el loop de `00-reglas.md`.

## Modelo decidido por el directorio
- **Perfil básico: gratis durante 12 meses** desde el lanzamiento ("Socios fundadores").
- **Después del primer año:** se cobrará un monto que AÚN NO está definido. No lo inventes.
- **Membresía Destacado: $15.000/mes**, opcional, para aparecer primero (cartel después del hero y arriba en búsquedas). Se implementa en la etapa 09.
- Sin comisiones por trabajo, siempre.

## Problema
Hoy el sitio dice "Totalmente gratis", "no hay suscripción" y "la plataforma no cobra por aparecer". Eso contradice la membresía Destacado y el cobro futuro.

## Tareas
1. Creá un único archivo de configuración `lib/precios.ts` (o en la carpeta de config que ya use el proyecto):
   ```ts
   export const PRECIOS = {
     fechaLanzamiento: "AAAA-MM-DD",        // completar con la fecha real
     mesesGratisFundador: 12,
     precioBasicoPostAnio: null as number | null, // lo define el directorio
     avisoCambioDias: 30,
     destacadoMensual: 15000,               // ARS
     destacadoActivo: false,                // se enciende en la etapa 09
     moneda: "ARS",
   } as const;
   ```
   Agregá un helper `finPromoFundador()` que calcule la fecha de fin a partir de `fechaLanzamiento` + `mesesGratisFundador`.
2. Buscá TODAS las apariciones de: `gratis`, `Gratis`, `no hay suscripción`, `no cobra`, `sin costo`, `no cuesta nada`, `Totalmente`. Listalas en `PLAN.md` con archivo y línea.
3. Reemplazá los textos de precio para que lean desde `PRECIOS`. Texto base:
   "Publicar tu perfil es gratis hasta el {finPromoFundador}. Después, el valor se informará con {avisoCambioDias} días de anticipación y vas a poder darte de baja sin costo. Sin comisiones por trabajo."
   - Si `precioBasicoPostAnio` deja de ser `null`, mostrar el monto en vez de "el valor se informará".
   - Si `destacadoActivo` es `true`, agregar: "¿Querés aparecer primero? Plan Destacado: {destacadoMensual}/mes."
4. FAQ "¿Cuánto cuesta publicar?" y "¿Tengo que transferir dinero?": reescribilas con el modelo nuevo. Mantené la advertencia anti estafa ("nadie te va a pedir transferencias por WhatsApp"): los pagos solo se hacen dentro del panel.
5. Revisá `/terminos` y `/politica-de-pagos`: NO redactes cláusulas legales. Solo listá en `PLAN.md` las frases que contradicen el modelo nuevo para que Daniel las revise.
6. Formateá montos con `Intl.NumberFormat("es-AR", { style: "currency", currency: "ARS", maximumFractionDigits: 0 })` y fechas con `toLocaleDateString("es-AR")`.

## Verificación
```powershell
rg -n "no hay suscripción|no cobra por aparecer|Totalmente gratis|no cuesta nada" app components src --glob "!PLAN.md"
npm run lint; npm run build
```

## Criterios de aceptación
- Ningún texto afirma que el servicio es gratis para siempre.
- Ningún texto muestra un precio post-año inventado.
- Todo precio y fecha sale de `PRECIOS`.
