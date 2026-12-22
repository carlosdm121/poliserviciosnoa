# Edición de perfiles desde el panel de administración — Plan de implementación

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Permitir que solo un `ADMIN` edite un perfil existente desde el panel (datos completos y fotos) sin pedir la contraseña, con la misma regla de publicación y auditoría de cada cambio.

**Architecture:** Se reutilizan `FormularioPerfil` (nuevo modo `edicion-admin` que recibe la acción por prop) y `SubidorFotosAdmin` (acepta fotos iniciales y estado publicado). El servicio `guardarPerfil` suma opciones para leer el estado previo, auditar dentro de la transacción y omitir señales de riesgo cuando viene del panel. La ruta admin de galería audita las fotos y la página nueva `/admin/perfiles/[id]/editar` solo es accesible para `ADMIN`.

**Tech Stack:** Next.js App Router, React 19, TypeScript, Prisma/PostgreSQL, Zod, NextAuth, Vitest, Tailwind CSS utility classes y `renderToStaticMarkup` para componentes sin jsdom.

**Spec:** `docs/superpowers/specs/2026-12-21-admin-editar-perfiles-design.md`

## Global Constraints

- Solo el rol `ADMIN` edita. El `MODERADOR` no ve el botón "Editar perfil", es redirigido a `/admin/perfiles/${id}` en la página de edición y recibe `SIN_PERMISOS` en la acción.
- No se pide ni modifica la contraseña; no se editan email ni WhatsApp desde esta pantalla.
- Sin impersonación, sin selección de banner/tarjeta, sin cambios de schema Prisma y sin dependencias nuevas.
- `guardarPerfil` nunca escribe `slug`; renombrar no cambia la dirección pública.
- `sincronizarPublicacion` es la única regla de publicación. No escribir `isPublished` fuera de `src/services/publicacion.ts`.
- Auditoría sin teléfonos, emails ni CUIT: los cambios de datos guardan solo etiquetas de grupos y las fotos no guardan URLs ni datos del archivo.
- `FormularioPerfil` no importa módulos de administración: recibe `guardarPerfilAdmin` por prop, igual que `crearEspacioAdmin`.
- Los componentes se prueban con `renderToStaticMarkup` (sin jsdom) y los archivos de test terminan en `.test.ts`. No usar `console.*` en código de servidor.
- Valores exactos de copia: botón "Editar perfil", "Volver a la ficha", "Guardar cambios" / "Guardando…", éxito "Guardamos los cambios.", aviso "El email no está verificado. El perfil no se va a publicar hasta verificarlo.", enlace "Verificar el email a mano", error de acción "No pudimos guardar el perfil. Probá de nuevo." y error de formulario sin datos/prop "La edición desde el panel no está disponible. Recargá la página.".
- El trabajo se hace sobre la rama `main`. Dejar sin commitear `img/LogoN.webp` e `img/logo-3.png`. Commits sin acentos.

## Review Focus

- **`COMPANY` → `PERSON` con datos de empresa cargados:** debe reportarse `datos de empresa`; en cambio, un `PERSON` con restos viejos de empresa no debe reportar un cambio falso. Lo fija el test de `resumirCambiosPerfil` en la Tarea 2.
- **Valores equivalentes y orden de listas:** `null`, `undefined`, `''` y espacios no deben generar cambios falsos, las listas se comparan como conjuntos y los rubros sí dependen de la posición. Lo fijan los tests de `resumirCambiosPerfil` (Tarea 2) y la auditoría de renombre con `campos: []` (Tarea 3).
- **Renombrar no cambia la URL:** `tx.profile.update` nunca debe recibir `slug`. Lo fija el test de `guardarPerfil` con admin en la Tarea 3.
- **Fallo de auditoría dentro de la transacción:** `guardarPerfil` debe devolver `DESCONOCIDO`, sin llamar a `sincronizarPublicacion` ni a `registrarRiesgoDelCambio`. Lo fija el test de la Tarea 3.
- **Moderador sin edición:** la acción devuelve `SIN_PERMISOS` sin consultar ni escribir (Tarea 4) y la página redirige a la ficha sin cargar servicios (Tarea 8).

---

### Task 1: Lectura del perfil para editar por id

**Files:**
- Modify: `src/services/perfil.ts:24-84`
- Test: `tests/perfil-lectura-admin.test.ts` (nuevo)

**Interfaces:**
- Consumes: `prisma`, `Prisma.ProfileWhereUniqueInput`, `EditarPerfil` existentes.
- Produces: `obtenerPerfilParaEditar(userId: string): Promise<EditarPerfil | null>` (firma sin cambios) y `obtenerPerfilParaEditarPorId(profileId: string): Promise<EditarPerfil | null>`. Helper privado `leerPerfilEditable(cliente: Pick<Prisma.TransactionClient, 'profile'>, where: Prisma.ProfileWhereUniqueInput): Promise<EditarPerfil | null>` reutilizado en la Tarea 3.

- [ ] **Step 1: Write the failing test**

```ts
// tests/perfil-lectura-admin.test.ts
import { beforeEach, describe, expect, it, vi } from 'vitest'

const mocks = vi.hoisted(() => ({ findUnique: vi.fn() }))

vi.mock('@/lib/prisma', () => ({
  prisma: { profile: { findUnique: mocks.findUnique } },
}))

import { obtenerPerfilParaEditar, obtenerPerfilParaEditarPorId } from '@/services/perfil'

const FILA = {
  id: 'p1',
  type: 'COMPANY',
  name: 'Servicios Norte',
  avatarUrl: 'https://res.cloudinary.com/demo/image/upload/perfiles/p1/avatar.jpg',
  description: 'Empresa de instalaciones eléctricas y mantenimiento en Tucumán.',
  companyName: 'Servicios Norte SRL',
  tradeName: 'Norte',
  cuit: '30123456781',
  teamSize: 'T6_20',
  yearFounded: 2010,
  website: 'https://norte.com.ar',
  facebookUrl: 'https://facebook.com/serviciosnorte',
  instagramUrl: null,
  licenseNumber: 'MAT-123',
  baseCityId: 'c1',
  baseCity: { province: 'TUCUMAN' },
  coversWholeProvince: true,
  coversOtherProvinces: ['SALTA'],
  categories: [
    { categoryId: 'r2', isPrimary: false },
    { categoryId: 'r1', isPrimary: true },
  ],
  subcategories: [{ subcategoryId: 's1' }],
  coverage: [{ cityId: 'c3' }],
}

const SELECT_ESPERADO = {
  id: true,
  type: true,
  name: true,
  avatarUrl: true,
  description: true,
  companyName: true,
  tradeName: true,
  cuit: true,
  teamSize: true,
  yearFounded: true,
  website: true,
  facebookUrl: true,
  instagramUrl: true,
  licenseNumber: true,
  baseCityId: true,
  baseCity: { select: { province: true } },
  coversWholeProvince: true,
  coversOtherProvinces: true,
  categories: { select: { categoryId: true, isPrimary: true } },
  subcategories: { select: { subcategoryId: true } },
  coverage: { select: { cityId: true } },
}

const ESPERADO = {
  id: 'p1',
  type: 'COMPANY',
  name: 'Servicios Norte',
  avatarUrl: FILA.avatarUrl,
  description: FILA.description,
  company: {
    companyName: FILA.companyName,
    tradeName: FILA.tradeName,
    cuit: FILA.cuit,
    teamSize: FILA.teamSize,
    yearFounded: FILA.yearFounded,
    website: FILA.website,
  },
  facebookUrl: FILA.facebookUrl,
  instagramUrl: '',
  province: 'TUCUMAN',
  baseCityId: 'c1',
  coversWholeProvince: true,
  otherProvinces: ['SALTA'],
  cityIds: ['c3'],
  primaryCategoryId: 'r1',
  secondaryCategoryId: 'r2',
  subcategoryIds: ['s1'],
  licenseNumber: 'MAT-123',
}

beforeEach(() => {
  vi.clearAllMocks()
})

describe('lectura del perfil para editar', () => {
  it('busca por id y mapea todos los campos del formulario', async () => {
    mocks.findUnique.mockResolvedValue(FILA)

    const perfil = await obtenerPerfilParaEditarPorId('p1')

    expect(perfil).toEqual(ESPERADO)
    expect(mocks.findUnique).toHaveBeenCalledWith({ where: { id: 'p1' }, select: SELECT_ESPERADO })
  })

  it('mantiene la búsqueda por userId para el flujo del profesional', async () => {
    mocks.findUnique.mockResolvedValue(FILA)

    const perfil = await obtenerPerfilParaEditar('u1')

    expect(perfil).toEqual(ESPERADO)
    expect(mocks.findUnique).toHaveBeenCalledWith({
      where: { userId: 'u1' },
      select: SELECT_ESPERADO,
    })
  })

  it('devuelve null si no existe el perfil', async () => {
    mocks.findUnique.mockResolvedValue(null)

    await expect(obtenerPerfilParaEditarPorId('no-existe')).resolves.toBeNull()
  })

  it('normaliza nulos y listas vacías igual que el formulario', async () => {
    mocks.findUnique.mockResolvedValue({
      ...FILA,
      type: 'PERSON',
      avatarUrl: null,
      description: null,
      companyName: null,
      tradeName: null,
      cuit: null,
      teamSize: null,
      yearFounded: null,
      website: null,
      facebookUrl: null,
      instagramUrl: null,
      licenseNumber: null,
      baseCityId: null,
      baseCity: null,
      coversWholeProvince: false,
      coversOtherProvinces: [],
      categories: [],
      subcategories: [],
      coverage: [],
    })

    const perfil = await obtenerPerfilParaEditarPorId('p1')

    expect(perfil).toMatchObject({
      description: '',
      company: {
        companyName: '',
        tradeName: '',
        cuit: '',
        teamSize: null,
        yearFounded: null,
        website: '',
      },
      facebookUrl: '',
      instagramUrl: '',
      province: null,
      baseCityId: null,
      otherProvinces: [],
      cityIds: [],
      primaryCategoryId: '',
      secondaryCategoryId: '',
      subcategoryIds: [],
      licenseNumber: '',
    })
  })
})
```

- [ ] **Step 2: Run test to verify it fails**

Run: `npx vitest run tests/perfil-lectura-admin.test.ts`
Expected: FAIL porque `obtenerPerfilParaEditarPorId` no está exportada.

- [ ] **Step 3: Implement `leerPerfilEditable`, `obtenerPerfilParaEditar` y `obtenerPerfilParaEditarPorId` in `src/services/perfil.ts`**

Mover a `leerPerfilEditable(cliente, where)` el `cliente.profile.findUnique({ where, select })` y el mapeo actuales de `obtenerPerfilParaEditar`, sin cambiar el `select` ni la forma de `EditarPerfil`. `obtenerPerfilParaEditar` delega con `{ userId }` y `prisma`; `obtenerPerfilParaEditarPorId` delega con `{ id: profileId }` y `prisma`. El helper acepta `tx` de Prisma en la Tarea 3.

- [ ] **Step 4: Run test to verify it passes**

Run: `npx vitest run tests/perfil-lectura-admin.test.ts`
Expected: PASS.

- [ ] **Step 5: Commit**

```bash
git add src/services/perfil.ts tests/perfil-lectura-admin.test.ts
git commit -m "feat(perfiles): lectura de perfil para editar por id"
```

---

### Task 2: Resumen de cambios para la auditoría (`resumirCambiosPerfil`)

**Files:**
- Modify: `src/services/perfil.ts` (nuevo export)
- Test: `tests/perfil-cambios.test.ts` (nuevo)

**Interfaces:**
- Consumes: `EditarPerfil` (Tarea 1) y `perfilSchema`, `PerfilInput` de `@/schemas/perfil`.
- Produces: `export function resumirCambiosPerfil(antes: EditarPerfil, despues: ReturnType<typeof perfilSchema.parse>): string[]` con las etiquetas en orden fijo `descripción`, `datos de empresa`, `redes`, `ubicación`, `cobertura`, `rubros`, `subcategorías`, `matrícula`.

- [ ] **Step 1: Write the failing test**

```ts
// tests/perfil-cambios.test.ts
import { describe, expect, it } from 'vitest'

import { perfilSchema, type PerfilInput } from '@/schemas/perfil'
import { resumirCambiosPerfil, type EditarPerfil } from '@/services/perfil'

const DESCRIPCION =
  'Electricista con quince años de oficio en Tucumán. Hago instalaciones y tableros.'
const DESCRIPCION_NUEVA =
  'Ofrezco servicios de plomería y gasista con diez años de experiencia en la zona.'

const UBICACION = {
  province: 'TUCUMAN',
  baseCityId: 'c1',
  coversWholeProvince: false,
  otherProvinces: [],
  cityIds: [],
} satisfies PerfilInput['ubicacion']

const CATALOGO = {
  primaryCategoryId: 'r1',
  secondaryCategoryId: '',
  subcategoryIds: [],
  licenseNumber: '',
} satisfies PerfilInput['catalogo']

function conUbicacion(cambios: Partial<PerfilInput['ubicacion']> = {}): PerfilInput['ubicacion'] {
  return { ...UBICACION, ...cambios }
}

function conCatalogo(cambios: Partial<PerfilInput['catalogo']> = {}): PerfilInput['catalogo'] {
  return { ...CATALOGO, ...cambios }
}

const ANTES: EditarPerfil = {
  id: 'p1',
  type: 'PERSON',
  name: 'Carlos Ramírez',
  avatarUrl: null,
  description: DESCRIPCION,
  company: {
    companyName: '',
    tradeName: '',
    cuit: '',
    teamSize: null,
    yearFounded: null,
    website: '',
  },
  facebookUrl: '',
  instagramUrl: '',
  province: 'TUCUMAN',
  baseCityId: 'c1',
  coversWholeProvince: false,
  otherProvinces: [],
  cityIds: [],
  primaryCategoryId: 'r1',
  secondaryCategoryId: '',
  subcategoryIds: [],
  licenseNumber: '',
}

const BASE = {
  type: 'PERSON',
  name: 'Carlos Ramírez',
  description: DESCRIPCION,
  company: {},
  ubicacion: UBICACION,
  catalogo: CATALOGO,
} satisfies PerfilInput

function cambios(entrada: Record<string, unknown>, antes: EditarPerfil = ANTES): string[] {
  return resumirCambiosPerfil(antes, perfilSchema.parse({ ...BASE, ...entrada }))
}

describe('resumirCambiosPerfil', () => {
  it('devuelve [] cuando no cambió ningún grupo', () => {
    expect(cambios({})).toEqual([])
  })

  it('detecta cada grupo por separado', () => {
    expect(cambios({ description: DESCRIPCION_NUEVA })).toEqual(['descripción'])
    expect(
      cambios({
        type: 'COMPANY',
        company: { companyName: 'Servicios Norte SRL', cuit: '30123456781' },
      }),
    ).toEqual(['datos de empresa'])
    expect(cambios({ facebookUrl: 'https://facebook.com/ana' })).toEqual(['redes'])
    expect(cambios({ ubicacion: conUbicacion({ province: 'SALTA' }) })).toEqual(['ubicación'])
    expect(cambios({ ubicacion: conUbicacion({ coversWholeProvince: true }) })).toEqual([
      'cobertura',
    ])
    expect(cambios({ catalogo: conCatalogo({ secondaryCategoryId: 'r2' }) })).toEqual(['rubros'])
    expect(cambios({ catalogo: conCatalogo({ subcategoryIds: ['s1'] }) })).toEqual([
      'subcategorías',
    ])
    expect(cambios({ catalogo: conCatalogo({ licenseNumber: 'MAT-9' }) })).toEqual(['matrícula'])
  })

  it('devuelve las etiquetas en orden fijo cuando cambian todos los grupos', () => {
    const resultado = cambios({
      type: 'COMPANY',
      name: 'Carlos Ramírez Servicios',
      description: DESCRIPCION_NUEVA,
      company: {
        companyName: 'Servicios Norte SRL',
        tradeName: 'Norte',
        cuit: '30123456781',
        teamSize: 'T6_20',
        yearFounded: 2010,
        website: 'https://norte.com.ar',
      },
      facebookUrl: 'https://facebook.com/ana',
      ubicacion: conUbicacion({
        baseCityId: 'c2',
        coversWholeProvince: true,
        otherProvinces: ['SALTA'],
        cityIds: ['c3'],
      }),
      catalogo: conCatalogo({
        primaryCategoryId: 'r2',
        secondaryCategoryId: 'r3',
        subcategoryIds: ['s1'],
        licenseNumber: 'MAT-9',
      }),
    })

    expect(resultado).toEqual([
      'descripción',
      'datos de empresa',
      'redes',
      'ubicación',
      'cobertura',
      'rubros',
      'subcategorías',
      'matrícula',
    ])
  })

  it('no incluye nombre ni tipo como etiquetas', () => {
    const resultado = cambios({
      type: 'COMPANY',
      name: 'Carlos Ramírez Servicios',
      company: { companyName: 'Servicios Norte SRL', cuit: '30123456781' },
    })

    expect(resultado).toEqual(['datos de empresa'])
    expect(resultado).not.toContain('nombre')
    expect(resultado).not.toContain('tipo')
  })

  it('reporta datos de empresa cuando una empresa pasa a persona', () => {
    const antesEmpresa: EditarPerfil = {
      ...ANTES,
      type: 'COMPANY',
      company: {
        companyName: 'Servicios Norte SRL',
        tradeName: 'Norte',
        cuit: '30123456781',
        teamSize: 'T6_20',
        yearFounded: 2010,
        website: 'https://norte.com.ar',
      },
    }

    const resultado = cambios(
      {
        type: 'PERSON',
        company: { companyName: '', tradeName: '', cuit: '', website: '' },
      },
      antesEmpresa,
    )

    expect(resultado).toEqual(['datos de empresa'])
  })

  it('ignora restos viejos de empresa en un perfil de persona', () => {
    const antesConRestos: EditarPerfil = {
      ...ANTES,
      type: 'PERSON',
      company: {
        companyName: 'Restos SRL',
        tradeName: 'Restos',
        cuit: '30123456781',
        teamSize: 'T6_20',
        yearFounded: 2010,
        website: 'https://restos.com.ar',
      },
    }

    const resultado = cambios(
      { type: 'PERSON', company: { companyName: 'Otros restos' } },
      antesConRestos,
    )

    expect(resultado).toEqual([])
  })

  it('compara subcategorías como conjuntos, con trim y sin vacíos', () => {
    const antes: EditarPerfil = { ...ANTES, subcategoryIds: ['s2', 's1'] }

    expect(cambios({ catalogo: conCatalogo({ subcategoryIds: [' s1 ', 's2', ' '] }) }, antes)).toEqual(
      [],
    )
    expect(cambios({ catalogo: conCatalogo({ subcategoryIds: ['s1'] }) }, antes)).toEqual([
      'subcategorías',
    ])
  })

  it('compara cobertura por bandera estricta y listas como conjuntos', () => {
    const antes: EditarPerfil = {
      ...ANTES,
      otherProvinces: ['SALTA', 'JUJUY'],
      cityIds: ['c3', 'c2'],
    }
    const mismaCobertura = conUbicacion({
      otherProvinces: ['JUJUY', 'SALTA'],
      cityIds: ['c2', 'c3'],
    })

    expect(cambios({ ubicacion: mismaCobertura }, antes)).toEqual([])
    expect(cambios({ ubicacion: { ...mismaCobertura, coversWholeProvince: true } }, antes)).toEqual([
      'cobertura',
    ])
  })

  it('compara rubros por posición: intercambiarlos es un cambio', () => {
    const antes: EditarPerfil = { ...ANTES, secondaryCategoryId: 'r2' }
    const invertidos = conCatalogo({
      primaryCategoryId: 'r2',
      secondaryCategoryId: 'r1',
    })

    expect(cambios({ catalogo: invertidos }, antes)).toEqual(['rubros'])
  })

  it('trata null, undefined, vacíos y espacios como equivalentes', () => {
    const antes: EditarPerfil = {
      ...ANTES,
      description: `${DESCRIPCION}   `,
      facebookUrl: ' https://facebook.com/ana ',
      licenseNumber: '',
    }
    const resultado = cambios(
      {
        description: DESCRIPCION,
        facebookUrl: ' https://facebook.com/ana ',
        catalogo: conCatalogo({ licenseNumber: '   ' }),
      },
      antes,
    )

    expect(resultado).toEqual([])
  })

  it('equipara campos opcionales ausentes con null y vacío en empresa', () => {
    const antesEmpresa: EditarPerfil = {
      ...ANTES,
      type: 'COMPANY',
      company: {
        companyName: 'Servicios Norte SRL',
        tradeName: '',
        cuit: '30123456781',
        teamSize: null,
        yearFounded: null,
        website: '',
      },
    }
    const despues = perfilSchema.parse({
      ...BASE,
      type: 'COMPANY',
      company: { companyName: 'Servicios Norte SRL', cuit: '30123456781' },
    })

    expect(resumirCambiosPerfil(antesEmpresa, despues)).toEqual([])
  })

  it('solo devuelve etiquetas, nunca valores', () => {
    const resultado = cambios({
      catalogo: conCatalogo({ licenseNumber: 'MAT-SECRETA-999' }),
    })

    expect(resultado).toEqual(['matrícula'])
    expect(resultado.join(' ')).not.toContain('MAT-SECRETA-999')
  })
})
```

- [ ] **Step 2: Run test to verify it fails**

Run: `npx vitest run tests/perfil-cambios.test.ts`
Expected: FAIL porque `resumirCambiosPerfil` no está exportada.

- [ ] **Step 3: Implement `resumirCambiosPerfil` in `src/services/perfil.ts`**

Exportar la función con la firma de Interfaces. Normalizar escalares con `valor == null ? '' : String(valor).trim()`; normalizar listas como conjunto de textos con trim, descartando vacíos y ordenando antes de comparar. Para `datos de empresa`, usar la lista `[companyName, tradeName, cuit, teamSize, yearFounded, website]` normalizada a vacíos cuando el `type` de ese lado no es `COMPANY`, y comparar los seis en orden. Comparar `descripción`, `redes` (`facebookUrl`, `instagramUrl` por posición), `ubicación` (`province`, `baseCityId` por posición), `cobertura` (booleano estricto + `otherProvinces` y `cityIds` como conjuntos), `rubros` (`primaryCategoryId`, `secondaryCategoryId` por posición) y `matrícula` (`licenseNumber`). Devolver solo las etiquetas fijas en el orden indicado, nunca valores.

- [ ] **Step 4: Run test to verify it passes**

Run: `npx vitest run tests/perfil-cambios.test.ts`
Expected: PASS.

- [ ] **Step 5: Commit**

```bash
git add src/services/perfil.ts tests/perfil-cambios.test.ts
git commit -m "feat(perfiles): resumen de cambios auditables del perfil"
```

---

### Task 3: Guardado con opciones, auditoría transaccional y sin riesgo para admin

**Files:**
- Modify: `src/services/perfil.ts:1-215`
- Modify: `src/app/actions/perfil.ts:42`
- Test: `tests/perfil-auditoria-admin.test.ts` (nuevo)

**Interfaces:**
- Consumes: `leerPerfilEditable` y `resumirCambiosPerfil` (Tareas 1 y 2), `registrarAuditoria`, `ActorAuditoria` de `@/services/auditoria`, `sincronizarPublicacion`, `registrarRiesgoDelCambio`.
- Produces:
  ```ts
  export type OpcionesGuardadoPerfil = {
    ip?: string
    admin?: ActorAuditoria
  }

  export async function guardarPerfil(
    profileId: string,
    entrada: PerfilInput,
    opciones: OpcionesGuardadoPerfil = {},
  ): Promise<Resultado<null>>
  ```

- [ ] **Step 1: Write the failing test**

```ts
// tests/perfil-auditoria-admin.test.ts
import { beforeEach, describe, expect, it, vi } from 'vitest'

import type { PerfilInput } from '@/schemas/perfil'

const mocks = vi.hoisted(() => ({
  txQueryRaw: vi.fn(),
  txCityFindUnique: vi.fn(),
  txCityCount: vi.fn(),
  txCategoryFindMany: vi.fn(),
  txSubcategoryCount: vi.fn(),
  txProfileFindUnique: vi.fn(),
  txProfileFindFirst: vi.fn(),
  txProfileUpdate: vi.fn(),
  txProfileCategoryDeleteMany: vi.fn(),
  txProfileCategoryCreateMany: vi.fn(),
  txProfileSubcategoryDeleteMany: vi.fn(),
  txProfileSubcategoryCreateMany: vi.fn(),
  txProfileCoverageDeleteMany: vi.fn(),
  txProfileCoverageCreateMany: vi.fn(),
  topProfileFindUnique: vi.fn(),
  transaction: vi.fn(),
  registrarAuditoria: vi.fn(),
  registrarRiesgo: vi.fn(),
  sincronizarPublicacion: vi.fn(),
  estaBloqueado: vi.fn(),
  hashValor: vi.fn(),
  loggerError: vi.fn(),
  loggerInfo: vi.fn(),
}))

vi.mock('@/lib/prisma', () => {
  const tx = {
    $queryRaw: mocks.txQueryRaw,
    city: { findUnique: mocks.txCityFindUnique, count: mocks.txCityCount },
    category: { findMany: mocks.txCategoryFindMany },
    subcategory: { count: mocks.txSubcategoryCount },
    profile: {
      findUnique: mocks.txProfileFindUnique,
      findFirst: mocks.txProfileFindFirst,
      update: mocks.txProfileUpdate,
    },
    profileCategory: {
      deleteMany: mocks.txProfileCategoryDeleteMany,
      createMany: mocks.txProfileCategoryCreateMany,
    },
    profileSubcategory: {
      deleteMany: mocks.txProfileSubcategoryDeleteMany,
      createMany: mocks.txProfileSubcategoryCreateMany,
    },
    profileCoverage: {
      deleteMany: mocks.txProfileCoverageDeleteMany,
      createMany: mocks.txProfileCoverageCreateMany,
    },
    auditLog: { create: vi.fn() },
  }

  const prisma = {
    profile: { findUnique: mocks.topProfileFindUnique },
    $transaction: mocks.transaction,
  }

  mocks.transaction.mockImplementation(
    async (fn: (cliente: typeof tx) => Promise<unknown>) => fn(tx),
  )

  return { prisma }
})

vi.mock('@/lib/hash', () => ({ hashValor: mocks.hashValor }))
vi.mock('@/lib/db/encrypt', () => ({
  encryptField: vi.fn((valor: string) => valor),
  decryptField: vi.fn((valor: string) => valor),
}))
vi.mock('@/lib/logger', () => ({
  logger: {
    debug: vi.fn(),
    info: mocks.loggerInfo,
    warn: vi.fn(),
    error: mocks.loggerError,
  },
}))
vi.mock('@/services/auditoria', () => ({ registrarAuditoria: mocks.registrarAuditoria }))
vi.mock('@/services/riesgo', () => ({ registrarRiesgo: mocks.registrarRiesgo }))
vi.mock('@/services/publicacion', () => ({
  sincronizarPublicacion: mocks.sincronizarPublicacion,
}))
vi.mock('@/services/bloqueo', () => ({ estaBloqueado: mocks.estaBloqueado }))

import { guardarPerfil } from '@/services/perfil'

const ACTOR = { id: 'admin-1', email: 'admin@test.com' }
const DESCRIPCION =
  'Electricista con quince años de oficio en Tucumán. Hago instalaciones y tableros.'
const DESCRIPCION_NUEVA =
  'Ofrezco servicios de plomería y gasista con diez años de experiencia en la zona.'

const ENTRADA: PerfilInput = {
  type: 'PERSON',
  name: 'Carlos Ramírez',
  description: DESCRIPCION,
  company: {},
  ubicacion: {
    province: 'TUCUMAN',
    baseCityId: 'c1',
    coversWholeProvince: false,
    otherProvinces: [],
    cityIds: [],
  },
  catalogo: {
    primaryCategoryId: 'r1',
    secondaryCategoryId: '',
    subcategoryIds: [],
    licenseNumber: '',
  },
}

const FILA_ANTES = {
  id: 'p1',
  type: 'PERSON',
  name: 'Carlos Ramírez',
  avatarUrl: null,
  description: DESCRIPCION,
  companyName: null,
  tradeName: null,
  cuit: null,
  teamSize: null,
  yearFounded: null,
  website: null,
  licenseNumber: null,
  baseCityId: 'c1',
  baseCity: { province: 'TUCUMAN' },
  coversWholeProvince: false,
  coversOtherProvinces: [],
  facebookUrl: null,
  instagramUrl: null,
  categories: [{ categoryId: 'r1', isPrimary: true }],
  subcategories: [],
  coverage: [],
}

beforeEach(() => {
  vi.clearAllMocks()
  mocks.sincronizarPublicacion.mockResolvedValue({ ok: true, data: true })
  mocks.estaBloqueado.mockResolvedValue(false)
  mocks.hashValor.mockImplementation((valor: string) => `hash-${valor}`)
  mocks.txQueryRaw.mockResolvedValue([])
  mocks.txCityFindUnique.mockResolvedValue({ id: 'c1', province: 'TUCUMAN', isActive: true })
  mocks.txCityCount.mockResolvedValue(0)
  mocks.txCategoryFindMany.mockResolvedValue([
    { id: 'r1', requiresLicense: false, licenseLabel: null },
  ])
  mocks.txSubcategoryCount.mockResolvedValue(0)
  mocks.txProfileFindFirst.mockResolvedValue(null)
  mocks.txProfileUpdate.mockResolvedValue({})
  mocks.txProfileCategoryDeleteMany.mockResolvedValue({ count: 0 })
  mocks.txProfileCategoryCreateMany.mockResolvedValue({ count: 1 })
  mocks.txProfileSubcategoryDeleteMany.mockResolvedValue({ count: 0 })
  mocks.txProfileSubcategoryCreateMany.mockResolvedValue({ count: 0 })
  mocks.txProfileCoverageDeleteMany.mockResolvedValue({ count: 0 })
  mocks.txProfileCoverageCreateMany.mockResolvedValue({ count: 0 })
  mocks.txProfileFindUnique.mockImplementation(
    ({ select }: { select: Record<string, unknown> }) => {
      if ('baseCity' in select) return Promise.resolve(FILA_ANTES)
      if ('whatsappE164' in select) return Promise.resolve({ whatsappE164: null })
      if ('licenseNumber' in select) return Promise.resolve({ licenseNumber: null })
      return Promise.resolve(null)
    },
  )
  mocks.topProfileFindUnique.mockResolvedValue({
    cuit: null,
    createdAt: new Date(Date.now() - 2 * 24 * 60 * 60 * 1000),
    user: { signupIpHash: 'hash-viejo' },
  })
  mocks.registrarAuditoria.mockResolvedValue(undefined)
  mocks.registrarRiesgo.mockResolvedValue(undefined)
})

describe('guardarPerfil con opciones de administración', () => {
  it('con admin audita dentro de la transacción, sin riesgo y con publicación', async () => {
    const entrada: PerfilInput = {
      ...ENTRADA,
      description: DESCRIPCION_NUEVA,
      catalogo: { ...ENTRADA.catalogo, licenseNumber: 'MAT-9' },
    }

    const resultado = await guardarPerfil('p1', entrada, { admin: ACTOR })

    expect(resultado).toEqual({ ok: true, data: null })
    expect(mocks.registrarAuditoria).toHaveBeenCalledTimes(1)

    const [auditoria, cliente] = mocks.registrarAuditoria.mock.calls[0]!
    expect(auditoria).toEqual({
      actor: ACTOR,
      accion: 'perfil.editado_admin',
      entidad: 'Profile',
      entidadId: 'p1',
      antes: { nombre: 'Carlos Ramírez', tipo: 'PERSON' },
      despues: {
        nombre: 'Carlos Ramírez',
        tipo: 'PERSON',
        campos: ['descripción', 'matrícula'],
      },
    })
    expect(cliente).toMatchObject({
      $queryRaw: expect.any(Function),
      auditLog: { create: expect.any(Function) },
    })
    expect(mocks.sincronizarPublicacion).toHaveBeenCalledWith('p1')
    expect(mocks.registrarRiesgo).not.toHaveBeenCalled()
  })

  it('renombrar no toca el slug y audita campos vacíos', async () => {
    const resultado = await guardarPerfil(
      'p1',
      { ...ENTRADA, name: 'Carlos Ramírez Servicios' },
      { admin: ACTOR },
    )

    expect(resultado.ok).toBe(true)

    const data = mocks.txProfileUpdate.mock.calls[0]![0].data as Record<string, unknown>
    expect(data.name).toBe('Carlos Ramírez Servicios')
    expect(data).not.toHaveProperty('slug')

    const auditoria = mocks.registrarAuditoria.mock.calls[0]![0]
    expect(auditoria.antes).toEqual({ nombre: 'Carlos Ramírez', tipo: 'PERSON' })
    expect(auditoria.despues).toEqual({
      nombre: 'Carlos Ramírez Servicios',
      tipo: 'PERSON',
      campos: [],
    })
  })

  it('sin admin mantiene la señal de riesgo con IP y no audita la edición', async () => {
    const resultado = await guardarPerfil('p1', ENTRADA, { ip: '1.2.3.4' })

    expect(resultado).toEqual({ ok: true, data: null })
    expect(mocks.registrarAuditoria).not.toHaveBeenCalled()
    expect(mocks.sincronizarPublicacion).toHaveBeenCalledWith('p1')
    expect(mocks.hashValor).toHaveBeenCalledWith('1.2.3.4')
    expect(mocks.registrarRiesgo).toHaveBeenCalledWith(
      'p1',
      'CAMBIO_DE_IP_POSTERIOR_AL_ALTA',
      { desdeElAlta: 'conexion-distinta' },
    )
  })

  it('si falla la auditoría devuelve DESCONOCIDO y no sincroniza ni registra riesgo', async () => {
    mocks.registrarAuditoria.mockRejectedValue(new Error('auditoría caída'))

    const resultado = await guardarPerfil('p1', ENTRADA, { admin: ACTOR })

    expect(resultado).toEqual({
      ok: false,
      error: 'No pudimos guardar tu perfil. Probá de nuevo.',
      code: 'DESCONOCIDO',
    })
    expect(mocks.sincronizarPublicacion).not.toHaveBeenCalled()
    expect(mocks.registrarRiesgo).not.toHaveBeenCalled()
    expect(mocks.loggerError).toHaveBeenCalled()
  })

  it('si el perfil no existía al leer antes no registra auditoría', async () => {
    mocks.txProfileFindUnique.mockImplementation(
      ({ select }: { select: Record<string, unknown> }) => {
        if ('baseCity' in select) return Promise.resolve(null)
        if ('whatsappE164' in select) return Promise.resolve({ whatsappE164: null })
        if ('licenseNumber' in select) return Promise.resolve({ licenseNumber: null })
        return Promise.resolve(null)
      },
    )

    const resultado = await guardarPerfil('p1', ENTRADA, { admin: ACTOR })

    expect(resultado.ok).toBe(true)
    expect(mocks.registrarAuditoria).not.toHaveBeenCalled()
    expect(mocks.sincronizarPublicacion).toHaveBeenCalledWith('p1')
    expect(mocks.registrarRiesgo).not.toHaveBeenCalled()
  })
})
```

- [ ] **Step 2: Run test to verify it fails**

Run: `npx vitest run tests/perfil-auditoria-admin.test.ts`
Expected: FAIL porque `guardarPerfil` todavía recibe `ip` como string y no audita.

- [ ] **Step 3: Implement `OpcionesGuardadoPerfil` y la auditoría in `src/services/perfil.ts`; actualizar el llamador in `src/app/actions/perfil.ts`**

Importar `registrarAuditoria` y `ActorAuditoria`. Exportar `OpcionesGuardadoPerfil` con la firma de Interfaces. En `guardarPerfil`, cambiar el tercer parámetro a `opciones: OpcionesGuardadoPerfil = {}`. Dentro de la transacción: después de `SELECT ... FOR UPDATE`, si `opciones.admin` leer `antes = await leerPerfilEditable(tx, { id: profileId })`; si no, `antes = null`. Mantener validación y escritura. Después de escribir, si `opciones.admin && antes`, llamar `registrarAuditoria({ actor: opciones.admin, accion: 'perfil.editado_admin', entidad: 'Profile', entidadId: profileId, antes: { nombre: antes.name, tipo: antes.type }, despues: { nombre: datos.name, tipo: datos.type, campos: resumirCambiosPerfil(antes, datos) } }, tx)`. Dejar que un error de auditoría corte la transacción y caiga en el `catch` existente (`DESCONOCIDO`). Fuera de la transacción, llamar siempre a `sincronizarPublicacion(profileId)` y llamar a `registrarRiesgoDelCambio(profileId, datos, opciones.ip)` solo si `!opciones.admin`. En `src/app/actions/perfil.ts`, cambiar la línea 42 por `return guardarPerfil(perfil.id, entrada, { ip: await ipDelRequest() })`.

- [ ] **Step 4: Run test to verify it passes**

Run: `npx vitest run tests/perfil-auditoria-admin.test.ts`
Expected: PASS.

- [ ] **Step 5: Verify types**

Run: `npm run typecheck`
Expected: sin errores.

- [ ] **Step 6: Commit**

```bash
git add src/services/perfil.ts src/app/actions/perfil.ts tests/perfil-auditoria-admin.test.ts
git commit -m "feat(perfiles): auditoria admin y opciones de guardado"
```

---

### Task 4: Server action `adminGuardarPerfil`

**Files:**
- Create: `src/app/actions/admin/editar-perfil.ts`
- Test: `tests/admin-editar-perfil.test.ts` (nuevo)

**Interfaces:**
- Consumes: `exigirAdmin(): Promise<Resultado<ActorAdmin>>`, `prisma.profile.findUnique`, `guardarPerfil(profileId, entrada, { admin })` y `logger` (Tarea 3).
- Produces: `export async function adminGuardarPerfil(profileId: string, datos: PerfilInput): Promise<Resultado<null>>`. Sin permiso devuelve el error de `exigirAdmin`; perfil inexistente `NO_ENCONTRADO` con `'No encontramos ese perfil.'`; `DESCONOCIDO` se traduce a `'No pudimos guardar el perfil. Probá de nuevo.'`; el resto pasa sin cambios. Solo en éxito registra `logger.info('admin: perfil editado', { admin: admin.data.email, profileId })`.

- [ ] **Step 1: Write the failing test**

```ts
// tests/admin-editar-perfil.test.ts
import { readFileSync } from 'node:fs'

import { beforeEach, describe, expect, it, vi } from 'vitest'

import type { PerfilInput } from '@/schemas/perfil'

const mocks = vi.hoisted(() => ({
  exigirAdmin: vi.fn(),
  findUnique: vi.fn(),
  guardarPerfil: vi.fn(),
  loggerInfo: vi.fn(),
}))

vi.mock('@/lib/admin-auth', () => ({ exigirAdmin: mocks.exigirAdmin }))
vi.mock('@/lib/prisma', () => ({ prisma: { profile: { findUnique: mocks.findUnique } } }))
vi.mock('@/services/perfil', () => ({ guardarPerfil: mocks.guardarPerfil }))
vi.mock('@/lib/logger', () => ({
  logger: { debug: vi.fn(), info: mocks.loggerInfo, warn: vi.fn(), error: vi.fn() },
}))

import { adminGuardarPerfil } from '@/app/actions/admin/editar-perfil'

const ACTOR = { id: 'admin-1', email: 'admin@test.com', role: 'ADMIN' as const }

const DATOS: PerfilInput = {
  type: 'PERSON',
  name: 'Carlos Ramírez',
  description: 'Electricista con quince años de oficio en Tucumán. Hago instalaciones y tableros.',
  company: {},
  ubicacion: {
    province: 'TUCUMAN',
    baseCityId: 'c1',
    coversWholeProvince: false,
    otherProvinces: [],
    cityIds: [],
  },
  catalogo: {
    primaryCategoryId: 'r1',
    secondaryCategoryId: '',
    subcategoryIds: [],
    licenseNumber: '',
  },
}

beforeEach(() => {
  vi.clearAllMocks()
  mocks.exigirAdmin.mockResolvedValue({ ok: true, data: ACTOR })
  mocks.findUnique.mockResolvedValue({ id: 'p1' })
  mocks.guardarPerfil.mockResolvedValue({ ok: true, data: null })
})

describe('adminGuardarPerfil', () => {
  it('sin rol ADMIN devuelve el error sin consultar ni escribir', async () => {
    const rechazo = {
      ok: false,
      error: 'No tenés permisos para hacer esto.',
      code: 'SIN_PERMISOS',
    }
    mocks.exigirAdmin.mockResolvedValue(rechazo)

    const resultado = await adminGuardarPerfil('p1', DATOS)

    expect(resultado).toEqual(rechazo)
    expect(mocks.findUnique).not.toHaveBeenCalled()
    expect(mocks.guardarPerfil).not.toHaveBeenCalled()
  })

  it('si el perfil no existe devuelve NO_ENCONTRADO sin guardar', async () => {
    mocks.findUnique.mockResolvedValue(null)

    const resultado = await adminGuardarPerfil('p1', DATOS)

    expect(resultado).toEqual({
      ok: false,
      error: 'No encontramos ese perfil.',
      code: 'NO_ENCONTRADO',
    })
    expect(mocks.guardarPerfil).not.toHaveBeenCalled()
    expect(mocks.loggerInfo).not.toHaveBeenCalled()
  })

  it('guarda con el actor de auditoría y registra el éxito', async () => {
    const resultado = await adminGuardarPerfil('p1', DATOS)

    expect(resultado).toEqual({ ok: true, data: null })
    expect(mocks.guardarPerfil).toHaveBeenCalledWith('p1', DATOS, { admin: ACTOR })
    expect(mocks.loggerInfo).toHaveBeenCalledWith('admin: perfil editado', {
      admin: 'admin@test.com',
      profileId: 'p1',
    })
  })

  it('traduce el error desconocido del servicio', async () => {
    mocks.guardarPerfil.mockResolvedValue({
      ok: false,
      error: 'No pudimos guardar tu perfil. Probá de nuevo.',
      code: 'DESCONOCIDO',
    })

    const resultado = await adminGuardarPerfil('p1', DATOS)

    expect(resultado).toEqual({
      ok: false,
      error: 'No pudimos guardar el perfil. Probá de nuevo.',
      code: 'DESCONOCIDO',
    })
    expect(mocks.loggerInfo).not.toHaveBeenCalled()
  })

  it('deja pasar los errores de validación y duplicado', async () => {
    const validacion = { ok: false, error: 'Revisá la matrícula.', code: 'VALIDACION' }
    const duplicado = { ok: false, error: 'Ese CUIT ya está registrado.', code: 'DUPLICADO' }

    mocks.guardarPerfil.mockResolvedValueOnce(validacion)
    await expect(adminGuardarPerfil('p1', DATOS)).resolves.toEqual(validacion)

    mocks.guardarPerfil.mockResolvedValueOnce(duplicado)
    await expect(adminGuardarPerfil('p1', DATOS)).resolves.toEqual(duplicado)

    expect(mocks.loggerInfo).not.toHaveBeenCalled()
  })

  it('declara la directiva use server', () => {
    const fuente = readFileSync(
      new URL('../src/app/actions/admin/editar-perfil.ts', import.meta.url),
      'utf8',
    )

    expect(fuente.startsWith("'use server'")).toBe(true)
  })
})
```

- [ ] **Step 2: Run test to verify it fails**

Run: `npx vitest run tests/admin-editar-perfil.test.ts`
Expected: FAIL porque el módulo `@/app/actions/admin/editar-perfil` no existe.

- [ ] **Step 3: Implement the action in `src/app/actions/admin/editar-perfil.ts`**

Crear el archivo con `'use server'` en la primera línea. Implementar la función con la firma de Interfaces: pedir `exigirAdmin()`, devolver el error si no es `ok`; buscar el perfil por id con `select: { id: true }` y devolver `err('No encontramos ese perfil.', ERROR_CODES.NO_ENCONTRADO)` si no existe; llamar `guardarPerfil(profileId, datos, { admin: admin.data })`; si el resultado falla con `ERROR_CODES.DESCONOCIDO`, devolver `err('No pudimos guardar el perfil. Probá de nuevo.', ERROR_CODES.DESCONOCIDO)`; si falla con otro código, devolverlo tal cual; solo en éxito llamar `logger.info('admin: perfil editado', { admin: admin.data.email, profileId })` y devolver el resultado.

- [ ] **Step 4: Run test to verify it passes**

Run: `npx vitest run tests/admin-editar-perfil.test.ts`
Expected: PASS.

- [ ] **Step 5: Commit**

```bash
git add src/app/actions/admin/editar-perfil.ts tests/admin-editar-perfil.test.ts
git commit -m "feat(admin): accion para editar un perfil existente"
```

---

### Task 5: Auditoría de fotos en la ruta admin de galería

**Files:**
- Modify: `src/app/api/admin/galeria/route.ts`
- Test: `tests/admin-galeria-auditoria.test.ts` (nuevo)

**Interfaces:**
- Consumes: `exigirSuperAdmin`, `subirDesdeServidor`, `registrarImagen`, `eliminarImagen`, `sincronizarPublicacion`, `registrarAuditoria` y `ActorAdmin` (con `role`).
- Produces: POST exitoso con `{ imagen, publicado }` que además registra `perfil.foto_subida` (`entidad: 'Image'`, `entidadId: registrada.data.id`, `despues: { profileId }`); DELETE exitoso con `{ ok: true, publicado }` que registra `perfil.foto_borrada` (`entidadId: cuerpo.imageId`, `antes: { profileId: cuerpo.profileId }`). Sin permiso o error del servicio no se audita. Ninguna entrada incluye URL ni `publicId`.

- [ ] **Step 1: Write the failing test**

```ts
// tests/admin-galeria-auditoria.test.ts
import { beforeEach, describe, expect, it, vi } from 'vitest'

const mocks = vi.hoisted(() => ({
  exigirSuperAdmin: vi.fn(),
  findUnique: vi.fn(),
  subir: vi.fn(),
  registrarImagen: vi.fn(),
  eliminarImagen: vi.fn(),
  sincronizar: vi.fn(),
  auditar: vi.fn(),
}))

vi.mock('next/server', () => ({
  NextResponse: {
    json: (cuerpo: unknown, init?: { status?: number }) =>
      new Response(JSON.stringify(cuerpo), {
        status: init?.status ?? 200,
        headers: { 'Content-Type': 'application/json' },
      }),
  },
}))

vi.mock('@/lib/admin-auth', () => ({ exigirSuperAdmin: mocks.exigirSuperAdmin }))
vi.mock('@/lib/cloudinary', () => ({ subirDesdeServidor: mocks.subir }))
vi.mock('@/lib/prisma', () => ({ prisma: { profile: { findUnique: mocks.findUnique } } }))
vi.mock('@/services/galeria', () => ({
  registrarImagen: mocks.registrarImagen,
  eliminarImagen: mocks.eliminarImagen,
}))
vi.mock('@/services/publicacion', () => ({ sincronizarPublicacion: mocks.sincronizar }))
vi.mock('@/services/auditoria', () => ({ registrarAuditoria: mocks.auditar }))

import { DELETE, POST } from '@/app/api/admin/galeria/route'

const ACTOR = { id: 'admin-1', email: 'admin@test.com', role: 'ADMIN' as const }

const IMAGEN = {
  id: 'img-1',
  publicId: 'perfiles/p1/foto',
  url: 'https://res.cloudinary.com/demo/image/upload/perfiles/p1/foto.jpg',
  width: 800,
  height: 600,
  sortOrder: 0,
  isHidden: false,
}

function pedidoPost(): Request {
  const formData = new FormData()
  formData.set('profileId', 'p1')
  formData.set('file', new Blob(['x'], { type: 'image/jpeg' }))

  return new Request('http://localhost/api/admin/galeria', { method: 'POST', body: formData })
}

function pedidoDelete(cuerpo: unknown = { profileId: 'p1', imageId: 'img-1' }): Request {
  return new Request('http://localhost/api/admin/galeria', {
    method: 'DELETE',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(cuerpo),
  })
}

beforeEach(() => {
  vi.clearAllMocks()
  mocks.exigirSuperAdmin.mockResolvedValue({ ok: true, data: ACTOR })
  mocks.findUnique.mockResolvedValue({ id: 'p1' })
  mocks.subir.mockResolvedValue({
    publicId: IMAGEN.publicId,
    url: IMAGEN.url,
  })
  mocks.registrarImagen.mockResolvedValue({ ok: true, data: IMAGEN })
  mocks.eliminarImagen.mockResolvedValue({ ok: true, data: null })
  mocks.sincronizar.mockResolvedValue({ ok: true, data: true })
  mocks.auditar.mockResolvedValue(undefined)
})

describe('auditoría de fotos del panel', () => {
  it('audita la subida con actor, id y profileId, sin URL ni publicId', async () => {
    const respuesta = await POST(pedidoPost())

    expect(respuesta.status).toBe(200)
    await expect(respuesta.json()).resolves.toEqual({ imagen: IMAGEN, publicado: true })
    expect(mocks.auditar).toHaveBeenCalledTimes(1)

    const entrada = mocks.auditar.mock.calls[0]![0]
    expect(entrada).toEqual({
      actor: ACTOR,
      accion: 'perfil.foto_subida',
      entidad: 'Image',
      entidadId: 'img-1',
      despues: { profileId: 'p1' },
    })

    const serializada = JSON.stringify(entrada)
    expect(serializada).not.toContain('res.cloudinary.com')
    expect(serializada).not.toContain('perfiles/p1/foto')
  })

  it('audita el borrado con el id de la imagen y el profileId', async () => {
    const respuesta = await DELETE(pedidoDelete())

    expect(respuesta.status).toBe(200)
    await expect(respuesta.json()).resolves.toEqual({ ok: true, publicado: true })
    expect(mocks.auditar).toHaveBeenCalledTimes(1)

    const entrada = mocks.auditar.mock.calls[0]![0]
    expect(entrada).toEqual({
      actor: ACTOR,
      accion: 'perfil.foto_borrada',
      entidad: 'Image',
      entidadId: 'img-1',
      antes: { profileId: 'p1' },
    })

    const serializada = JSON.stringify(entrada)
    expect(serializada).not.toContain('res.cloudinary.com')
    expect(serializada).not.toContain('perfiles/p1/foto')
  })

  it('sin permiso responde 403 y no audita', async () => {
    mocks.exigirSuperAdmin.mockResolvedValue({
      ok: false,
      error: 'No tenés permisos para hacer esto.',
      code: 'SIN_PERMISOS',
    })

    const respuesta = await POST(pedidoPost())

    expect(respuesta.status).toBe(403)
    expect(mocks.auditar).not.toHaveBeenCalled()
  })

  it('si falla el registro de la foto no audita', async () => {
    mocks.registrarImagen.mockResolvedValue({
      ok: false,
      error: 'No pudimos guardar la imagen. Probá de nuevo.',
      code: 'DESCONOCIDO',
    })

    const respuesta = await POST(pedidoPost())

    expect(respuesta.status).toBe(500)
    expect(mocks.auditar).not.toHaveBeenCalled()
  })

  it('si falla el borrado de la foto no audita', async () => {
    mocks.eliminarImagen.mockResolvedValue({
      ok: false,
      error: 'No encontramos esa foto.',
      code: 'NO_ENCONTRADO',
    })

    const respuesta = await DELETE(pedidoDelete())

    expect(respuesta.status).toBe(404)
    expect(mocks.auditar).not.toHaveBeenCalled()
  })
})
```

- [ ] **Step 2: Run test to verify it fails**

Run: `npx vitest run tests/admin-galeria-auditoria.test.ts`
Expected: FAIL porque la ruta todavía no llama a `registrarAuditoria`.

- [ ] **Step 3: Add the audit calls in `src/app/api/admin/galeria/route.ts`**

Importar `registrarAuditoria` de `@/services/auditoria`. En `POST`, después de `registrarImagen` exitoso y antes de responder, llamar `await registrarAuditoria({ actor: admin.data, accion: 'perfil.foto_subida', entidad: 'Image', entidadId: registrada.data.id, despues: { profileId } })`. En `DELETE`, después de `eliminarImagen` exitoso, llamar `await registrarAuditoria({ actor: admin.data, accion: 'perfil.foto_borrada', entidad: 'Image', entidadId: cuerpo.imageId, antes: { profileId: cuerpo.profileId } })`. No agregar URL, `publicId` ni datos del archivo a ninguna entrada.

- [ ] **Step 4: Run test to verify it passes**

Run: `npx vitest run tests/admin-galeria-auditoria.test.ts`
Expected: PASS.

- [ ] **Step 5: Commit**

```bash
git add src/app/api/admin/galeria/route.ts tests/admin-galeria-auditoria.test.ts
git commit -m "feat(admin): auditar subida y borrado de fotos"
```

---

### Task 6: Modo `edicion-admin` en `FormularioPerfil`

**Files:**
- Modify: `src/components/perfil/FormularioPerfil.tsx`
- Test: `tests/admin-editar-form.test.ts` (nuevo)

**Interfaces:**
- Consumes: `EditarPerfil` (Tarea 1), `PerfilInput` de `@/schemas/perfil`, `Resultado<null>` y `guardarDatosPerfil`.
- Produces: prop opcional `guardarPerfilAdmin?: (profileId: string, datos: PerfilInput) => Promise<Resultado<null>>` y modo `'edicion-admin'`. En ese modo no muestra "Tu cuenta", email, WhatsApp, contraseña ni términos; muestra las secciones de edición precargadas con `datos`; el botón dice "Guardar cambios" ("Guardando…" al enviar); el éxito dice "Guardamos los cambios." y no redirige. Si falta `datos.id` o `guardarPerfilAdmin`, `enviar` corta antes de `revisarDescripcion` con `'La edición desde el panel no está disponible. Recargá la página.'` y vuelve a verificarlo dentro del callback.

- [ ] **Step 1: Write the failing test**

```ts
// tests/admin-editar-form.test.ts
import { readFileSync } from 'node:fs'

import { createElement, type ReactNode } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it, vi } from 'vitest'

import { FormularioPerfil } from '@/components/perfil/FormularioPerfil'
import type { CiudadCatalogo, GrupoCatalogo } from '@/services/catalogo'
import type { EditarPerfil } from '@/services/perfil'

vi.mock('next/link', () => ({
  default: ({ href, className, children }: { href: string; className?: string; children: ReactNode }) =>
    createElement('a', { href, className }, children),
}))
vi.mock('next-auth/react', () => ({ signIn: vi.fn() }))
vi.mock('next/navigation', () => ({ useRouter: () => ({ push: vi.fn() }) }))
vi.mock('next/image', () => ({
  default: ({ src, alt }: { src: string; alt: string }) => createElement('img', { src, alt }),
}))
vi.mock('@/app/actions/registro', () => ({
  registrarProfesional: vi.fn(),
  registrarProfesionalConGoogle: vi.fn(),
}))
vi.mock('@/app/actions/perfil', () => ({ guardarDatosPerfil: vi.fn() }))

const GRUPOS: GrupoCatalogo[] = [
  {
    id: 'g1',
    nombre: 'Oficios',
    icono: '🛠️',
    rubros: [
      {
        id: 'r1',
        nombre: 'Electricista',
        requiereMatricula: true,
        etiquetaMatricula: 'Matrícula',
        subcategorias: [],
      },
    ],
  },
]

const CIUDADES: CiudadCatalogo[] = [{ id: 'c1', nombre: 'San Miguel de Tucumán', provincia: 'Tucumán' }]

const DATOS: EditarPerfil = {
  id: 'p1',
  type: 'PERSON',
  name: 'Carlos Ramírez',
  avatarUrl: null,
  description: 'Electricista con quince años de oficio en Tucumán. Hago instalaciones y tableros.',
  company: {
    companyName: '',
    tradeName: '',
    cuit: '',
    teamSize: null,
    yearFounded: null,
    website: '',
  },
  facebookUrl: '',
  instagramUrl: '',
  province: 'TUCUMAN',
  baseCityId: 'c1',
  coversWholeProvince: false,
  otherProvinces: [],
  cityIds: [],
  primaryCategoryId: 'r1',
  secondaryCategoryId: '',
  subcategoryIds: [],
  licenseNumber: '',
}

function render(props: Partial<Parameters<typeof FormularioPerfil>[0]> = {}): string {
  return renderToStaticMarkup(
    createElement(FormularioPerfil, {
      modo: 'edicion-admin',
      datos: DATOS,
      grupos: GRUPOS,
      ciudades: CIUDADES,
      guardarPerfilAdmin: vi.fn(),
      ...props,
    }),
  )
}

describe('FormularioPerfil en modo edicion-admin', () => {
  it('muestra Guardar cambios y precarga los datos sin sección de cuenta', () => {
    const html = render()

    expect(html).toContain('Guardar cambios')
    expect(html).not.toContain('Guardar perfil')
    expect(html).not.toContain('Tu cuenta')
    expect(html).not.toContain('name="email"')
    expect(html).not.toContain('name="password"')
    expect(html).not.toContain('name="whatsapp"')
    expect(html).not.toContain('name="aceptaTerminos"')
    expect(html).toContain('value="Carlos Ramírez"')
    expect(html).toContain('Paso 1')
  })

  it('el modo edicion normal conserva Guardar perfil', () => {
    const html = render({ modo: 'edicion', guardarPerfilAdmin: undefined })

    expect(html).toContain('Guardar perfil')
    expect(html).not.toContain('Guardar cambios')
  })

  it('el modo admin de alta conserva Crear espacio', () => {
    const html = render({ modo: 'admin', datos: undefined })

    expect(html).toContain('Crear espacio')
    expect(html).toContain('Tu cuenta')
  })

  it('enviar valida la disponibilidad antes de revisar la descripción', () => {
    const fuente = readFileSync(
      new URL('../src/components/perfil/FormularioPerfil.tsx', import.meta.url),
      'utf8',
    )
    const guard = fuente.indexOf('La edición desde el panel no está disponible. Recargá la página.')
    const revision = fuente.indexOf('const revision = revisarDescripcion(descripcion)')

    expect(guard).toBeGreaterThan(-1)
    expect(revision).toBeGreaterThan(-1)
    expect(guard).toBeLessThan(revision)
  })

  it('captura id y acción, vuelve a verificarlos y llama guardarAdmin(idPerfil, payload)', () => {
    const fuente = readFileSync(
      new URL('../src/components/perfil/FormularioPerfil.tsx', import.meta.url),
      'utf8',
    )

    expect(fuente).toContain('const idPerfil = datos?.id')
    expect(fuente).toContain('const guardarAdmin = guardarPerfilAdmin')
    expect(fuente).toContain('guardarAdmin(idPerfil, payload)')
    expect(fuente).toContain('const payload: PerfilInput')
    expect(fuente).toContain("'Guardamos los cambios.'")
    expect(fuente).toContain("'edicion-admin'")
    expect(fuente).toContain('guardarPerfilAdmin?:')
    expect(fuente).toContain("import type { EspacioCreadoAdmin } from '@/app/actions/admin/crear-perfil'")
    expect(fuente).not.toContain('adminGuardarPerfil')
    expect(fuente).not.toContain('editar-perfil')
  })
})
```

- [ ] **Step 2: Run test to verify it fails**

Run: `npx vitest run tests/admin-editar-form.test.ts`
Expected: FAIL porque el modo `edicion-admin` y la prop `guardarPerfilAdmin` todavía no existen.

- [ ] **Step 3: Implement the mode in `src/components/perfil/FormularioPerfil.tsx`**

Reemplazar el import de `LIMITES_PERFIL` por `import { LIMITES_PERFIL, type PerfilInput } from '@/schemas/perfil'`. Ampliar la unión de `modo` con `'edicion-admin'` y agregar la prop `guardarPerfilAdmin` con la firma de Interfaces. Agregar `const esEdicionAdmin = modo === 'edicion-admin'` después de `esAdmin`; dejar `esAlta = modo === 'alta' || esAdmin || esGoogle` sin incluir `edicion-admin`.

En `enviar`, antes de `setGuardado(false)` o inmediatamente después y siempre antes de `const revision = revisarDescripcion(descripcion)`, capturar `const idPerfil = datos?.id` y `const guardarAdmin = guardarPerfilAdmin`; si `esEdicionAdmin && (!idPerfil || !guardarAdmin)`, llamar `setError('La edición desde el panel no está disponible. Recargá la página.')` y `return`. En la rama de edición, extraer el objeto enviado a `guardarDatosPerfil` a `const payload: PerfilInput = { ... }`; dentro de `arrancar`, si `esEdicionAdmin`, verificar de nuevo `idPerfil` y `guardarAdmin` (mismo mensaje y `return`), llamar `guardarAdmin(idPerfil, payload)`, mostrar el error si falla, marcar `setGuardado(true)` y hacer `return` sin redirigir; si no es `edicion-admin`, llamar `guardarDatosPerfil(payload)` como antes. En el bloque de éxito, mostrar `'Guardamos los cambios.'` cuando `esEdicionAdmin`, manteniendo los textos actuales para el resto. En el `Button` de envío, usar `'Guardar cambios'` cuando `esEdicionAdmin` y mantener `'Guardando…'` como `textoCargando` para ese modo.

- [ ] **Step 4: Run test to verify it passes**

Run: `npx vitest run tests/admin-editar-form.test.ts tests/registro-form.test.ts`
Expected: PASS ambos.

- [ ] **Step 5: Commit**

```bash
git add src/components/perfil/FormularioPerfil.tsx tests/admin-editar-form.test.ts
git commit -m "feat(perfiles): modo edicion admin en el formulario de perfil"
```

---

### Task 7: Fotos iniciales y estado publicado en `SubidorFotosAdmin`

**Files:**
- Modify: `src/components/admin/SubidorFotosAdmin.tsx`
- Test: `tests/admin-subidor-fotos.test.ts` (nuevo)

**Interfaces:**
- Consumes: `ImagenGaleria` de `@/schemas/galeria` (ya importado), `LIMITE_IMAGENES`.
- Produces: props opcionales `imagenesIniciales?: ImagenGaleria[]` y `publicadoInicial?: boolean`. Arranca con `useState(imagenesIniciales ?? [])` y `useState(publicadoInicial ?? false)`. El badge muestra `Publicado` o `No publicado`. La ayuda `'Con una foto y la descripción ya cargada, el perfil aparece en las búsquedas.'` se mantiene solo si `!publicado && imagenes.length === 0`.

- [ ] **Step 1: Write the failing test**

```ts
// tests/admin-subidor-fotos.test.ts
import { createElement } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it, vi } from 'vitest'

vi.mock('next/image', () => ({
  default: ({ src, alt }: { src: string; alt: string }) => createElement('img', { src, alt }),
}))

import { SubidorFotosAdmin } from '@/components/admin/SubidorFotosAdmin'
import type { ImagenGaleria } from '@/schemas/galeria'

const IMAGENES: ImagenGaleria[] = [
  {
    id: 'img-1',
    publicId: 'perfiles/p1/foto-1',
    url: 'https://res.cloudinary.com/demo/image/upload/perfiles/p1/foto-1.jpg',
    width: 800,
    height: 600,
    sortOrder: 0,
    isHidden: false,
  },
  {
    id: 'img-2',
    publicId: 'perfiles/p1/foto-2',
    url: 'https://res.cloudinary.com/demo/image/upload/perfiles/p1/foto-2.jpg',
    width: 800,
    height: 600,
    sortOrder: 1,
    isHidden: false,
  },
]

const AYUDA =
  'Con una foto y la descripción ya cargada, el perfil aparece en las búsquedas.'

describe('SubidorFotosAdmin con fotos iniciales', () => {
  it('muestra las fotos iniciales y el estado publicado', () => {
    const html = renderToStaticMarkup(
      createElement(SubidorFotosAdmin, {
        profileId: 'p1',
        imagenesIniciales: IMAGENES,
        publicadoInicial: true,
      }),
    )

    expect(html).toContain('Fotos: 2/20')
    expect(html).toContain('>Publicado<')
    expect(html).not.toContain('No publicado')
    expect(html).not.toContain('Falta una foto para publicar')
    expect(html).not.toContain(AYUDA)
    expect(html).toContain('foto-1.jpg')
    expect(html).toContain('foto-2.jpg')
  })

  it('sin publicar y con fotos muestra No publicado', () => {
    const html = renderToStaticMarkup(
      createElement(SubidorFotosAdmin, {
        profileId: 'p1',
        imagenesIniciales: [IMAGENES[0]!],
        publicadoInicial: false,
      }),
    )

    expect(html).toContain('Fotos: 1/20')
    expect(html).toContain('>No publicado<')
    expect(html).not.toContain('>Publicado<')
    expect(html).not.toContain(AYUDA)
  })

  it('sin props arranca vacío y muestra la ayuda', () => {
    const html = renderToStaticMarkup(createElement(SubidorFotosAdmin, { profileId: 'p1' }))

    expect(html).toContain('Fotos: 0/20')
    expect(html).toContain('>No publicado<')
    expect(html).not.toContain('>Publicado<')
    expect(html).toContain(AYUDA)
  })
})
```

- [ ] **Step 2: Run test to verify it fails**

Run: `npx vitest run tests/admin-subidor-fotos.test.ts`
Expected: FAIL porque el componente ignora las props y el badge dice `'Falta una foto para publicar'`.

- [ ] **Step 3: Implement the props in `src/components/admin/SubidorFotosAdmin.tsx`**

Cambiar `type Props` a `{ profileId: string; imagenesIniciales?: ImagenGaleria[]; publicadoInicial?: boolean }`. Desestructurar las props nuevas y usarlas solo como valor inicial: `useState<ImagenGaleria[]>(imagenesIniciales ?? [])` y `useState(publicadoInicial ?? false)`. En el badge reemplazar `'Falta una foto para publicar'` por `'No publicado'`; dejar `'Publicado'` y las clases como están. No tocar la condición ni el texto de la ayuda.

- [ ] **Step 4: Run test to verify it passes**

Run: `npx vitest run tests/admin-subidor-fotos.test.ts`
Expected: PASS.

- [ ] **Step 5: Commit**

```bash
git add src/components/admin/SubidorFotosAdmin.tsx tests/admin-subidor-fotos.test.ts
git commit -m "feat(admin): fotos iniciales y estado de publicacion en el subidor"
```

---

### Task 8: Página de edición y botón en la ficha

**Files:**
- Create: `src/app/admin/perfiles/[id]/editar/page.tsx`
- Modify: `src/app/admin/perfiles/[id]/page.tsx`
- Test: `tests/admin-editar-perfiles-pagina.test.ts` (nuevo)

**Interfaces:**
- Consumes: `exigirAccesoPagina`, `perfilDetalleAdmin`, `obtenerPerfilParaEditarPorId`, `obtenerCatalogoPerfil`, `listarImagenes`, `adminGuardarPerfil` (Tarea 4), `FormularioPerfil` en modo `edicion-admin` (Tarea 6), `SubidorFotosAdmin` con fotos iniciales (Tarea 7), `Aviso`, `Link` y `redirect`/`notFound`.
- Produces: página `/admin/perfiles/[id]/editar` solo para `ADMIN` que carga ficha, datos editables, catálogo y fotos; la ficha muestra el enlace "Editar perfil" solo para `ADMIN` y la sección de verificación de email tiene `id="verificar-email"`.

- [ ] **Step 1: Write the failing test**

```ts
// tests/admin-editar-perfiles-pagina.test.ts
import { format } from 'node:util'

import { createElement, type ReactElement, type ReactNode } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { beforeEach, describe, expect, it, vi } from 'vitest'

const mocks = vi.hoisted(() => ({
  exigirAccesoPagina: vi.fn(),
  perfilDetalleAdmin: vi.fn(),
  obtenerPerfilParaEditarPorId: vi.fn(),
  obtenerCatalogoPerfil: vi.fn(),
  listarImagenes: vi.fn(),
  adminGuardarPerfil: vi.fn(),
  formulario: vi.fn(),
  subidor: vi.fn(),
}))

vi.mock('next/navigation', () => ({
  redirect: (url: string) => {
    throw new Error(`REDIRECT:${url}`)
  },
  notFound: () => {
    throw new Error('NOT_FOUND')
  },
}))
vi.mock('next/link', () => ({
  default: ({ href, className, children }: { href: string; className?: string; children: ReactNode }) =>
    createElement('a', { href, className }, children),
}))
vi.mock('@/lib/admin-auth', () => ({ exigirAccesoPagina: mocks.exigirAccesoPagina }))
vi.mock('@/app/actions/admin', () => ({
  adminAccionPerfil: vi.fn(),
  adminAnularVoto: vi.fn(),
  adminDestacarPerfilForm: vi.fn(),
  adminEditarWhatsapp: vi.fn(),
  adminOcultarImagen: vi.fn(),
  adminRevisarMatricula: vi.fn(),
  adminResolverEmpresa: vi.fn(),
  adminResolverRiesgoForm: vi.fn(),
  adminVerificarEmail: vi.fn(),
  adminVerificarWhatsapp: vi.fn(),
}))
vi.mock('@/app/actions/admin/editar-perfil', () => ({
  adminGuardarPerfil: mocks.adminGuardarPerfil,
}))
vi.mock('@/services/admin', () => ({ perfilDetalleAdmin: mocks.perfilDetalleAdmin }))
vi.mock('@/services/perfil', () => ({
  obtenerPerfilParaEditarPorId: mocks.obtenerPerfilParaEditarPorId,
}))
vi.mock('@/services/catalogo', () => ({
  obtenerCatalogoPerfil: mocks.obtenerCatalogoPerfil,
}))
vi.mock('@/services/galeria', () => ({ listarImagenes: mocks.listarImagenes }))
vi.mock('@/components/perfil/FormularioPerfil', () => ({
  FormularioPerfil: (props: Record<string, unknown>) => {
    mocks.formulario(props)
    return null
  },
}))
vi.mock('@/components/admin/SubidorFotosAdmin', () => ({
  SubidorFotosAdmin: (props: Record<string, unknown>) => {
    mocks.subidor(props)
    return null
  },
}))

import PaginaPerfil from '@/app/admin/perfiles/[id]/page'
import PaginaEditar, {
  dynamic as dynamicEditar,
  metadata as metadataEditar,
} from '@/app/admin/perfiles/[id]/editar/page'
import type { EditarPerfil } from '@/services/perfil'
import type { ImagenGaleria } from '@/schemas/galeria'

const ADMIN = { id: 'admin-1', email: 'admin@test.com', role: 'ADMIN' as const }
const MODERADOR = { id: 'mod-1', email: 'mod@test.com', role: 'MODERADOR' as const }

const PERFIL_DETALLE = {
  id: 'p1',
  name: 'Carlos Ramírez',
  slug: 'carlos-ramirez-electricista',
  type: 'PERSON' as const,
  companyName: null,
  tradeName: null,
  cuit: null,
  website: null,
  description: 'Electricista con quince años de oficio en Tucumán. Hago instalaciones y tableros.',
  shortBio: null,
  whatsappE164: '+5493811234567',
  whatsappVerifiedAt: new Date('2026-01-01T10:00:00Z'),
  whatsappVerifiedBy: null,
  moderationStatus: 'APROBADO',
  moderationReason: null,
  moderationReviewedAt: null,
  moderationReviewedBy: null,
  unpublishedReason: null,
  isPublished: true,
  licenseNumber: null,
  licenseReviewedAt: null,
  licenseReviewedBy: null,
  companyDocumentKey: null,
  companyDocumentReviewedAt: null,
  companyVerifiedAt: null,
  companyVerifiedBy: null,
  companyRejectionReason: null,
  createdAt: new Date('2026-01-01T10:00:00Z'),
  destacadoHasta: null,
  user: {
    id: 'u1',
    email: 'carlos@test.com',
    emailVerified: new Date('2026-01-02T10:00:00Z') as Date | null,
    createdAt: new Date('2026-01-01T10:00:00Z'),
  },
  baseCity: { name: 'San Miguel de Tucumán', province: 'Tucumán' },
  coverage: [],
  categories: [],
  subscription: null,
  images: [],
  votes: [],
  riskSignals: [],
  reports: [],
  reclamos: [],
}

const EDITABLE: EditarPerfil = {
  id: 'p1',
  type: 'PERSON',
  name: 'Carlos Ramírez',
  avatarUrl: null,
  description: 'Electricista con quince años de oficio en Tucumán. Hago instalaciones y tableros.',
  company: {
    companyName: '',
    tradeName: '',
    cuit: '',
    teamSize: null,
    yearFounded: null,
    website: '',
  },
  facebookUrl: '',
  instagramUrl: '',
  province: 'TUCUMAN',
  baseCityId: 'c1',
  coversWholeProvince: false,
  otherProvinces: [],
  cityIds: [],
  primaryCategoryId: 'r1',
  secondaryCategoryId: '',
  subcategoryIds: [],
  licenseNumber: '',
}

const CATALOGO = { grupos: [], ciudades: [], rubrosLicenciados: {} }

const IMAGENES: ImagenGaleria[] = [
  {
    id: 'img-1',
    publicId: 'perfiles/p1/foto-1',
    url: 'https://res.cloudinary.com/demo/image/upload/perfiles/p1/foto-1.jpg',
    width: 800,
    height: 600,
    sortOrder: 0,
    isHidden: false,
  },
]

function params(id = 'p1'): { params: Promise<{ id: string }> } {
  return { params: Promise.resolve({ id }) }
}

function renderFicha(elemento: ReactElement): string {
  const avisos: string[] = []
  const spy = vi.spyOn(console, 'error').mockImplementation((...args: unknown[]) => {
    avisos.push(format(...args))
  })

  let html: string
  try {
    html = renderToStaticMarkup(elemento)
  } finally {
    spy.mockRestore()
  }

  for (const aviso of avisos) {
    expect(aviso).toContain('Warning: Invalid value for prop `action` on <form> tag.')
  }

  return html
}

beforeEach(() => {
  vi.clearAllMocks()
  mocks.exigirAccesoPagina.mockResolvedValue(ADMIN)
  mocks.perfilDetalleAdmin.mockResolvedValue(PERFIL_DETALLE)
  mocks.obtenerPerfilParaEditarPorId.mockResolvedValue(EDITABLE)
  mocks.obtenerCatalogoPerfil.mockResolvedValue(CATALOGO)
  mocks.listarImagenes.mockResolvedValue(IMAGENES)
})

describe('página de edición desde el panel', () => {
  it('el admin carga los datos, el aviso y las fotos', async () => {
    mocks.perfilDetalleAdmin.mockResolvedValue({
      ...PERFIL_DETALLE,
      user: { ...PERFIL_DETALLE.user, emailVerified: null },
    })

    const html = renderToStaticMarkup(await PaginaEditar(params()))

    expect(html).toContain('Editar perfil')
    expect(html).toContain('Carlos Ramírez')
    expect(html).toContain('Volver a la ficha')
    expect(html).toContain('href="/admin/perfiles/p1"')
    expect(html).toContain(
      'La dirección pública no cambia al renombrar el perfil: sigue siendo /carlos-ramirez-electricista.',
    )
    expect(html).toContain(
      'El email no está verificado. El perfil no se va a publicar hasta verificarlo.',
    )
    expect(html).toContain('Verificar el email a mano')
    expect(html).toContain('href="/admin/perfiles/p1#verificar-email"')
    expect(html).toContain('Fotos')

    expect(mocks.obtenerPerfilParaEditarPorId).toHaveBeenCalledWith('p1')
    expect(mocks.obtenerCatalogoPerfil).toHaveBeenCalledTimes(1)
    expect(mocks.listarImagenes).toHaveBeenCalledWith('p1')

    expect(mocks.formulario).toHaveBeenCalled()
    expect(mocks.formulario.mock.calls[0]![0]).toEqual(
      expect.objectContaining({
        modo: 'edicion-admin',
        datos: EDITABLE,
        grupos: CATALOGO.grupos,
        ciudades: CATALOGO.ciudades,
        guardarPerfilAdmin: mocks.adminGuardarPerfil,
      }),
    )
    expect(mocks.subidor).toHaveBeenCalled()
    expect(mocks.subidor.mock.calls[0]![0]).toEqual(
      expect.objectContaining({
        profileId: 'p1',
        imagenesIniciales: IMAGENES,
        publicadoInicial: true,
      }),
    )
  })

  it('con email verificado no muestra el aviso', async () => {
    const html = renderToStaticMarkup(await PaginaEditar(params()))

    expect(html).not.toContain('El email no está verificado.')
    expect(html).not.toContain('Verificar el email a mano')
  })

  it('un moderador es redirigido a la ficha sin cargar servicios', async () => {
    mocks.exigirAccesoPagina.mockResolvedValue(MODERADOR)

    await expect(PaginaEditar(params())).rejects.toThrow('REDIRECT:/admin/perfiles/p1')

    expect(mocks.perfilDetalleAdmin).not.toHaveBeenCalled()
    expect(mocks.obtenerPerfilParaEditarPorId).not.toHaveBeenCalled()
    expect(mocks.obtenerCatalogoPerfil).not.toHaveBeenCalled()
    expect(mocks.listarImagenes).not.toHaveBeenCalled()
  })

  it('devuelve 404 si falta la ficha o los datos editables', async () => {
    mocks.perfilDetalleAdmin.mockResolvedValueOnce(null)
    await expect(PaginaEditar(params())).rejects.toThrow('NOT_FOUND')

    mocks.perfilDetalleAdmin.mockResolvedValue(PERFIL_DETALLE)
    mocks.obtenerPerfilParaEditarPorId.mockResolvedValueOnce(null)
    await expect(PaginaEditar(params())).rejects.toThrow('NOT_FOUND')
  })

  it('exporta metadata privada y force-dynamic', () => {
    expect(metadataEditar).toEqual({
      title: 'Editar perfil',
      robots: { index: false, follow: false },
    })
    expect(dynamicEditar).toBe('force-dynamic')
  })
})

describe('ficha del perfil con acceso a edición', () => {
  it('el admin ve el enlace Editar perfil y el ancla de verificación', async () => {
    const html = renderFicha(
      await PaginaPerfil({ ...params(), searchParams: Promise.resolve({}) }),
    )

    expect(html).toContain(
      '<a href="/admin/perfiles/p1/editar" class="btn-secundario">Editar perfil</a>',
    )
    expect(html).toContain('id="verificar-email"')
  })

  it('el moderador no ve el enlace Editar perfil', async () => {
    mocks.exigirAccesoPagina.mockResolvedValue(MODERADOR)

    const html = renderFicha(
      await PaginaPerfil({ ...params(), searchParams: Promise.resolve({}) }),
    )

    expect(html).not.toContain('/admin/perfiles/p1/editar')
    expect(html).not.toContain('Editar perfil')
    expect(html).toContain('id="verificar-email"')
    expect(html).toContain('Carlos Ramírez')
  })
})
```

- [ ] **Step 2: Run test to verify it fails**

Run: `npx vitest run tests/admin-editar-perfiles-pagina.test.ts`
Expected: FAIL porque la página de edición no existe y la ficha no tiene el enlace.

- [ ] **Step 3: Create `src/app/admin/perfiles/[id]/editar/page.tsx`**

Implementar la página con `export const metadata = { title: 'Editar perfil', robots: { index: false, follow: false } }` y `export const dynamic = 'force-dynamic'`. En el componente `async function PaginaEditar({ params }: { params: Promise<{ id: string }> })`: resolver `const { id } = await params`; `const actor = await exigirAccesoPagina('perfiles')`; si `actor.role !== 'ADMIN'`, llamar `redirect(\`/admin/perfiles/${id}\`)` antes de cualquier lectura. Luego cargar en paralelo `[perfil, editable, catalogo, imagenes]` con `perfilDetalleAdmin(id)`, `obtenerPerfilParaEditarPorId(id)`, `obtenerCatalogoPerfil()` y `listarImagenes(id)`. Si `!perfil || !editable`, llamar `notFound()`.

Renderizar: cabecera con el texto "Editar perfil", `perfil.name`, la línea exacta `` La dirección pública no cambia al renombrar el perfil: sigue siendo /${perfil.slug}. `` y un `Link` "Volver a la ficha" con `href={\`/admin/perfiles/${perfil.id}\`}` y `className="btn-secundario"`. Si `!perfil.user.emailVerified`, mostrar el aviso con el texto `El email no está verificado. El perfil no se va a publicar hasta verificarlo.` y un `Link` "Verificar el email a mano" a `{\`/admin/perfiles/${perfil.id}#verificar-email\`}`. Debajo, `<FormularioPerfil modo="edicion-admin" datos={editable} grupos={catalogo.grupos} ciudades={catalogo.ciudades} guardarPerfilAdmin={adminGuardarPerfil} />`. En una sección con título "Fotos", `<SubidorFotosAdmin profileId={perfil.id} imagenesIniciales={imagenes} publicadoInicial={perfil.isPublished} />`.

- [ ] **Step 4: Modify `src/app/admin/perfiles/[id]/page.tsx`**

Importar `Link` de `next/link`. Cambiar la llamada suelta a `const actor = await exigirAccesoPagina('perfiles')`. En la cabecera, envolver el bloque derecho actual (estado, publicación y alta) en un contenedor `flex flex-col items-end gap-2` y, solo si `actor.role === 'ADMIN'`, agregar dentro un `Link` a `{\`/admin/perfiles/${perfil.id}/editar\`}` con `className="btn-secundario"` y texto "Editar perfil". En la sección "Verificar email a mano", agregar `id="verificar-email"` al `<section>`.

- [ ] **Step 5: Run test to verify it passes**

Run: `npx vitest run tests/admin-editar-perfiles-pagina.test.ts`
Expected: PASS.

- [ ] **Step 6: Run full checks**

Run: `npm run typecheck` y `npm test`
Expected: sin errores de tipos y todos los tests en verde.

- [ ] **Step 7: Commit**

```bash
git add "src/app/admin/perfiles/[id]/editar/page.tsx" "src/app/admin/perfiles/[id]/page.tsx" tests/admin-editar-perfiles-pagina.test.ts
git commit -m "feat(admin): pagina para editar perfiles solo para admin"
```
