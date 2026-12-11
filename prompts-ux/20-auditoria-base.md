# 20 · Auditoría de accesibilidad (línea base). NO modifica código.

Seguí `00-reglas-ux.md`. Esta etapa solo mide.

## Tareas
1. Levantá el sitio:
   ```powershell
   npm run build; npm start
   ```
2. En otra terminal, para cada URL: `/`, `/buscar`, `/tucuman`, un perfil real (buscalo en `/buscar`), `/registro`, `/publica-tu-servicio`:
   ```powershell
   New-Item -ItemType Directory -Force ux-auditoria | Out-Null
   npx lighthouse http://localhost:3000/ --only-categories=accessibility,best-practices --form-factor=mobile --output=json --output=html --output-path=ux-auditoria/home --chrome-flags="--headless"
   npx @axe-core/cli http://localhost:3000/ --save ux-auditoria/home-axe.json
   ```
   (repetí cambiando URL y nombre de archivo). Usá `npx`: no agregues estas herramientas al `package.json`.
3. Revisá a mano en el código y anotá:
   - tamaño de fuente base y de textos secundarios;
   - textos en mayúsculas (`uppercase`) y dónde;
   - botones o enlaces con altura menor a 48 px;
   - íconos sin texto;
   - carruseles o animaciones automáticas;
   - meta viewport (¿bloquea el zoom?);
   - uso de `prefers-reduced-motion` en animaciones de Framer Motion.
4. Escribí `ux-auditoria/LINEA-BASE.md` con: puntaje de accesibilidad por página, los 10 problemas más graves de axe (regla, cantidad, ejemplo) y la lista del punto 3.

## Criterios de aceptación
- `LINEA-BASE.md` existe con datos reales de las 6 páginas.
- `git diff` no muestra cambios en código (solo la carpeta `ux-auditoria/`).

## Al final de toda la serie
Repetí esta etapa con salida en `ux-auditoria/final/` y agregá una tabla antes/después.
