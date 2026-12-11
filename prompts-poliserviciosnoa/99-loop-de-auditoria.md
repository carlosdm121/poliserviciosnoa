# 99 · Loop de auditoría final (correr después de cada etapa)

No modifiques código en esta etapa: solo auditá y reportá.

1. Ejecutá:
   ```powershell
   npm run lint; npm run build; npm start
   ```
2. Para cada URL: `/`, `/buscar`, `/publica-tu-servicio`, `/ayuda`, `/tucuman`, un perfil real y `/tucuman/<rubro-con-perfiles>`, descargá el HTML con `Invoke-WebRequest` y verificá:
   - [ ] `<title>` con la marca una sola vez
   - [ ] `meta description`, `og:image`, `canonical`
   - [ ] no aparecen: "Rubro ejemplo", "Reemplazá", "Transferis", "Totalmente gratis", "Ingresá antes de contactar"
   - [ ] ninguna puntuación "0" visible
   - [ ] nombres capitalizados
   - [ ] ningún anuncio en `/registro`, `/login`, panel ni páginas legales
   - [ ] ningún anuncio por encima del cartel de Destacados ni pegado a un botón de WhatsApp
   - [ ] `/ads.txt` responde 200 (si los anuncios están activos)
3. Escribí el resultado en `AUDITORIA.md` como tabla: URL × chequeo (✅/❌) con la evidencia (línea del HTML).
4. Si hay ❌, indicá qué etapa (01–08) hay que volver a correr. No lo arregles vos en esta pasada.
