# Plan de trabajo — Registro paso a paso (Etapa 25)

Trabajo local, sin commits (pedido explícito del usuario). Registro en `PLAN-UX.md`.

---

# Etapa 25 — Registro de profesionales paso a paso

## 1. Investigación (estado actual)

| Componente | Archivo | Estado |
|------------|---------|--------|
| Formulario principal | `src/components/perfil/FormularioPerfil.tsx` | Single-page, 948 líneas |
| Página registro | `src/app/registro/page.tsx` | Wrapper simple |
| Componentes UI | `src/components/ui/Input.tsx`, `Select.tsx`, `Textarea.tsx`, `Button.tsx` | Reutilizables ✅ |
| Selector rubro | `src/components/catalogo/SelectorRubro.tsx` | Reutilizable ✅ |
| Galería fotos | `src/components/perfil/GaleriaPerfil.tsx` | Separado ❌ |
| Server actions | `src/app/actions/registro.ts` (`registrarProfesional`), `src/app/actions/perfil.ts` (`guardarDatosPerfil`) | Intactas ✅ |

## 2. Plan de refactor

### A. Crear `RegistroStepper` (nuevo)
- Estado: paso actual (1-4), navegación, validación por paso
- UI: indicador "Paso X de 4", botones "Atrás"/"Siguiente" (48px, 18px)
- Persistencia: `localStorage` draft (sin password, try/catch)

### B. Dividir formulario en 4 pasos (sub-componentes)

| Paso | Archivo nuevo | Campos |
|------|---------------|--------|
| 1. Tus datos | `src/components/perfil/Paso1Datos.tsx` | nombre, WhatsApp, email, contraseña, tipo (PERSON/COMPANY) |
| 2. Tu oficio | `src/components/perfil/Paso2Oficio.tsx` | rubro principal/secundario, provincia, ciudad, cobertura |
| 3. Tu trabajo | `src/components/perfil/Paso3Trabajo.tsx` | descripción, fotos (integrar GaleriaPerfil), subcategorías, matrícula |
| 4. Revisá y publicá | `src/components/perfil/Paso4Preview.tsx` | vista previa del perfil, términos, botón publicar |

### C. Integración
- `RegistroStepper` orquesta los 4 pasos
- `FormularioPerfil` se convierte en wrapper que usa `RegistroStepper` en modo alta
- En modo edición: mantener single-page actual (fuera de scope etapa 25)

### D. Validaciones y UX
- Validación por paso al tocar "Siguiente"
- Foco al primer error
- Botón "Mostrar contraseña"
- `inputMode="tel"`, `autocomplete` correctos
- Altura 48px, texto 18px
- Borrador `localStorage` (sin password, try/catch)
- Fotos integradas en Paso 3 (reutilizar `GaleriaPerfil`)

## 3. Archivos a crear/modificar

### Nuevos
- `src/components/perfil/RegistroStepper.tsx`
- `src/components/perfil/Paso1Datos.tsx`
- `src/components/perfil/Paso2Oficio.tsx`
- `src/components/perfil/Paso3Trabajo.tsx`
- `src/components/perfil/Paso4Preview.tsx`

### Modificar
- `src/components/perfil/FormularioPerfil.tsx` → usar `RegistroStepper` en modo alta
- `src/app/registro/page.tsx` (wrapper simple, sin cambios)
- Tests existentes actualizar

## 4. Verificación

```powershell
npm run lint; npm run build; npm run test
```
- En móvil (380px): completar registro completo, cerrar pestaña en paso 3 → datos persisten
- Probá errores a propósito en cada paso
- Validación servidor intacta
- Borrador sin contraseña
- Foco al primer error

## 5. Resultado

_(se completa al final)_