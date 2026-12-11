# 09 · Plan Destacado ($15.000/mes) y cartel después del hero

Seguí el loop de `00-reglas.md`. Requiere la etapa 02 terminada.

## Objetivo (estrategia tomada de TodoOficio)
TodoOficio tiene un plan Pro que aparece arriba en las búsquedas y en la portada. Acá: perfil básico gratis y un plan **Destacado** pago y opcional.

## Tareas
1. **Investigar:** en `PLAN.md` documentá cómo se guardan perfiles y si ya existe alguna integración de pagos (Mercado Pago u otra). Si NO existe, NO la inventes: implementá solo los puntos 2 a 6 con un campo manual y dejá la integración de cobro como pendiente con una propuesta escrita.
2. **Modelo de datos:** agregá al perfil `destacadoHasta: timestamp | null` mediante una migración nueva (no edites migraciones viejas). Un perfil es destacado si `destacadoHasta > ahora`. Sin campos booleanos sueltos que puedan quedar desincronizados.
3. **Cartel después del hero** (componente `Destacados`):
   - Muestra hasta 8 perfiles destacados vigentes de la provincia elegida (o de toda la región).
   - Orden **aleatorio por día** (semilla = fecha), para que todos los que pagan tengan la misma exposición.
   - Cada tarjeta lleva la etiqueta visible **"Destacado"**: el usuario tiene que saber que es un lugar pago.
   - Si hay 0 destacados: no mostrar el carrusel; en su lugar, una franja "¿Querés aparecer acá? Conocé el plan Destacado" que lleve a `/publica-tu-servicio#planes`. Solo si `PRECIOS.destacadoActivo` es `true`; si no, no mostrar nada.
4. **Búsquedas:** en `/buscar`, en provincia y en `/[provincia]/[rubro]`, los destacados vigentes van primero (aleatorio por día entre ellos) y después el resto con el orden actual. Máximo 3 destacados por página de resultados antes de los orgánicos.
5. **Panel del profesional:** mostrar estado ("Plan básico gratis hasta {fecha}" / "Destacado hasta {fecha}") y botón "Quiero ser Destacado". Sin integración de pagos, el botón abre WhatsApp `5493813845345` con el texto "Hola, quiero el plan Destacado. Mi perfil: {url}".
6. **Admin:** si existe un panel de administración, agregá una acción para fijar `destacadoHasta` (+30 días). Si no existe, dejá un script `scripts/destacar.ts <slug> <dias>` documentado en `PLAN.md`.
7. **Sección de planes** en `/publica-tu-servicio` con id `planes`, dos columnas:
   - **Básico — Gratis hasta {finPromoFundador}**: perfil completo, fotos, contacto directo por WhatsApp, WhatsApp verificado, aparece en búsquedas.
   - **Destacado — $15.000/mes**: todo lo del básico + cartel en portada + primeros en búsquedas + etiqueta Destacado.
   Las cantidades de fotos y rubros deben leerse de la configuración real del proyecto; si no existen límites en el código, no los inventes en el texto.

## Verificación
- Con un perfil con `destacadoHasta` en el futuro: aparece en el cartel y primero en `/buscar`, con etiqueta.
- Con `destacadoHasta` vencido: vuelve al orden normal.
- Con `destacadoActivo = false` y 0 destacados: la home no muestra nada después del hero.
```powershell
npm run lint; npm run build
```

## Criterios de aceptación
- Todo lugar pago lleva la etiqueta "Destacado".
- La rotación es justa entre quienes pagan.
- No hay cobros simulados ni precios fuera de `PRECIOS`.
