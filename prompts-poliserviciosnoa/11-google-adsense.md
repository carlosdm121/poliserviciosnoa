# 11 · Anuncios de Google AdSense

Seguí el loop de `00-reglas.md`. Requiere las etapas 05 y 09 terminadas.

## Reglas de negocio
- Los anuncios NO pueden competir con el plan Destacado ($15.000): nunca van por encima del cartel de Destacados ni dentro de él.
- Política de AdSense: nada de anuncios pegados a botones (WhatsApp, Publicar, Buscar) para evitar clics accidentales, ni textos que inviten a hacer clic.
- Daniel todavía no tiene la cuenta aprobada: el código debe quedar listo pero **apagado** hasta tener el ID real.

## Tareas
1. Creá `lib/anuncios.ts`:
   ```ts
   export const ANUNCIOS = {
     activo: process.env.NEXT_PUBLIC_ADS_ACTIVO === "true",
     cliente: process.env.NEXT_PUBLIC_ADSENSE_CLIENT ?? "", // ca-pub-XXXXXXXXXXXXXXXX
   } as const;
   export const anunciosHabilitados = () => ANUNCIOS.activo && ANUNCIOS.cliente.startsWith("ca-pub-");
   ```
   Agregá ambas variables a `.env.example` (sin valores reales). No toques `.env.local`.
2. Script de AdSense: en el layout raíz, con `next/script` y `strategy="afterInteractive"`, solo si `anunciosHabilitados()`. No lo cargues en rutas privadas.
3. Componente `<BloqueAnuncio slot="..." />`:
   - No renderiza nada si los anuncios están apagados.
   - Reserva altura mínima (ej.: `min-h-[280px]` en móvil) para no causar saltos de diseño (CLS).
   - Lleva la leyenda pequeña "Publicidad" encima, con las clases tipográficas existentes.
   - Los `slot` se leen de constantes en `lib/anuncios.ts`, con valores vacíos por ahora.
4. **Dónde SÍ van** (máximo uno por pantalla visible en móvil):
   - Home: después de "Cómo funciona" (nunca entre el hero y los Destacados).
   - `/buscar`, provincia y `/[provincia]/[rubro]`: uno después del resultado 6 y otro al final de la lista. Si hay menos de 6 resultados, solo al final.
   - Perfil público: solo al final de la página, debajo de la galería, lejos del botón de WhatsApp.
5. **Dónde NO van:** `/registro`, `/login`, panel, `/publica-tu-servicio`, `/ayuda`, `/soporte` y todas las páginas legales.
6. Creá `public/ads.txt` generado desde la variable de entorno (o una ruta `app/ads.txt/route.ts`) con el formato `google.com, pub-XXXXXXXXXXXXXXXX, DIRECT, f08c47fec0942fa0`. Si no hay ID, que devuelva 404.
7. Privacidad: NO redactes texto legal. Listá en `PLAN.md` qué debería agregar `/privacidad` (cookies de terceros, Google como proveedor, enlace a la configuración de anuncios de Google) para que Daniel lo revise.

## Verificación
```powershell
$env:NEXT_PUBLIC_ADS_ACTIVO="false"; npm run build
```
Con anuncios apagados no debe aparecer `adsbygoogle` en el HTML:
```powershell
npm start
(Invoke-WebRequest http://localhost:3000).Content | Select-String "adsbygoogle"
```
Luego probá con un ID de prueba:
```powershell
$env:NEXT_PUBLIC_ADS_ACTIVO="true"; $env:NEXT_PUBLIC_ADSENSE_CLIENT="ca-pub-0000000000000000"; npm run build; npm start
```
y revisá en `/registro` y en el panel que no se carga el script.

## Criterios de aceptación
- Apagado: cero rastros de AdSense en el HTML.
- Encendido: bloques solo en las ubicaciones permitidas, con leyenda "Publicidad" y altura reservada.
- Ningún anuncio por encima de los Destacados ni junto a un botón de WhatsApp.

## Pasos manuales (los hace Daniel, no el agente)
1. Solicitar AdSense con el dominio ya indexado y con perfiles reales cargados.
2. En AdSense → Bloqueo de anuncios, bloquear las URL de directorios competidores para no mandarles clientes.
3. Cargar `NEXT_PUBLIC_ADSENSE_CLIENT` y `NEXT_PUBLIC_ADS_ACTIVO=true` en Vercel y redeployar.
