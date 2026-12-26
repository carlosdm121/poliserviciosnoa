'use client'

import { useMemo, useState, useTransition } from 'react'
import { useRouter } from 'next/navigation'
import { signIn } from 'next-auth/react'
import Link from 'next/link'

import { guardarDatosPerfil } from '@/app/actions/perfil'
import { registrarProfesional, registrarProfesionalConGoogle } from '@/app/actions/registro'
import type { EspacioCreadoAdmin } from '@/app/actions/admin/crear-perfil'
import { SubidorFotosAdmin } from '@/components/admin/SubidorFotosAdmin'
import { Button } from '@/components/ui/Button'
import { Input, Select, Textarea } from '@/components/ui/Input'
import { SelectorRubro } from '@/components/catalogo/SelectorRubro'
import type { CiudadCatalogo, GrupoCatalogo } from '@/services/catalogo'
import type { EditarPerfil } from '@/services/perfil'
import { PROVINCIAS, PROVINCIAS_LISTA } from '@/lib/constantes'
import { formatearCuit } from '@/lib/cuit'
import { normalizarWhatsapp } from '@/lib/phone'
import { revisarDescripcion } from '@/lib/texto-perfil'
import { LIMITES_PERFIL, type PerfilInput } from '@/schemas/perfil'
import { VERSION_TERMINOS } from '@/lib/suscripcion'
import type { RegistroProfesionalBorrador } from '@/schemas'
import type { Resultado } from '@/types/resultado'

/**
 * Tres modos: edicion (perfil existente), alta (registro público) y admin
 * (alta completa desde el panel, con las mismas reglas que el registro).
 * En modo alta y admin: sección "Tu cuenta" arriba, campos fiscales ocultos,
 * y envío via registrarProfesional o la acción administrativa.
 */
export function FormularioPerfil({
  modo = 'edicion',
  datos,
  grupos,
  ciudades,
  versionTerminos,
  crearEspacioAdmin,
  guardarPerfilAdmin,
  emailGoogle,
  nombreGoogle,
}: {
  modo?: 'edicion' | 'alta' | 'admin' | 'google' | 'edicion-admin'
  datos?: EditarPerfil
  grupos: GrupoCatalogo[]
  ciudades: CiudadCatalogo[]
  versionTerminos?: string
  crearEspacioAdmin?: (
    datos: RegistroProfesionalBorrador,
  ) => Promise<Resultado<EspacioCreadoAdmin>>
  guardarPerfilAdmin?: (profileId: string, datos: PerfilInput) => Promise<Resultado<null>>
  /** Email de la sesión de Google: se muestra fijo y ya verificado. */
  emailGoogle?: string
  /** Nombre devuelto por Google para precargar el formulario. */
  nombreGoogle?: string
}) {
  const esAdmin = modo === 'admin'
  const esEdicionAdmin = modo === 'edicion-admin'
  const esGoogle = modo === 'google'
  const esAlta = modo === 'alta' || esAdmin || esGoogle

  // Perfil vacío para modo alta
  const perfilVacio: Omit<EditarPerfil, 'id'> = {
    type: 'PERSON',
    name: '',
    avatarUrl: null,
    description: '',
    facebookUrl: '',
    instagramUrl: '',
    company: {
      companyName: '',
      tradeName: '',
      cuit: '',
      teamSize: null,
      yearFounded: null,
      website: '',
    },
    province: null,
    baseCityId: null,
    coversWholeProvince: false,
    otherProvinces: [],
    cityIds: [],
    primaryCategoryId: '',
    secondaryCategoryId: '',
    subcategoryIds: [],
    licenseNumber: '',
  }

  const inicial = esAlta ? perfilVacio : (datos || perfilVacio)

  const [tipo, setTipo] = useState<'PERSON' | 'COMPANY'>(inicial.type)
  const [nombre, setNombre] = useState(esGoogle ? (nombreGoogle ?? '') : inicial.name)
  const [descripcion, setDescripcion] = useState(inicial.description)

  const [razonSocial, setRazonSocial] = useState(inicial.company.companyName)
  const [nombreComercial, setNombreComercial] = useState(inicial.company.tradeName)
  const [cuit, setCuit] = useState(inicial.company.cuit)
  const [equipo, setEquipo] = useState(inicial.company.teamSize ?? '')
  const [anio, setAnio] = useState(inicial.company.yearFounded?.toString() ?? '')
  const [sitio, setSitio] = useState(inicial.company.website)
  const [facebook, setFacebook] = useState(inicial.facebookUrl)
  const [instagram, setInstagram] = useState(inicial.instagramUrl)

  const [provincia, setProvincia] = useState(inicial.province ?? '')
  const [ciudad, setCiudad] = useState(inicial.baseCityId ?? '')
  const [todaProvincia, setTodaProvincia] = useState(inicial.coversWholeProvince)
  const [otrasProvincias, setOtrasProvincias] = useState<string[]>(inicial.otherProvinces)
  const [cobertura, setCobertura] = useState<string[]>(inicial.cityIds)

  const [rubroPrincipal, setRubroPrincipal] = useState(inicial.primaryCategoryId)
  const [rubroSecundario, setRubroSecundario] = useState(inicial.secondaryCategoryId)
  const [subcategorias, setSubcategorias] = useState<string[]>(inicial.subcategoryIds)
  const [matricula, setMatricula] = useState(inicial.licenseNumber)
  // Los selectores de rubro arrancan compactos y solo se despliegan para
  // elegir. Sin este estado, la lista completa de grupos ocupa medio
  // formulario aunque el profesional todavía no haya decidido.
  const [editandoRubroPrincipal, setEditandoRubroPrincipal] = useState(false)
  const [editandoRubroSecundario, setEditandoRubroSecundario] = useState(false)

  const [telefono, setTelefono] = useState('')
  const [error, setError] = useState<string | null>(null)
  const [guardado, setGuardado] = useState(false)
  // Alta administrativa: guarda el resultado para mostrar las credenciales una
  // sola vez y subir las fotos del espacio recién creado.
  const [espacioCreado, setEspacioCreado] = useState<EspacioCreadoAdmin | null>(null)
  const [pendiente, arrancar] = useTransition()
  const router = useRouter()

  function manejarTelefono(valor: string): void {
    setTelefono(valor)
  }

  // ---------- Subcategorías disponibles ----------
  const subcategoriasDisponibles = useMemo(() => {
    const elegidos = new Set([rubroPrincipal, rubroSecundario].filter(Boolean))

    return grupos
      .flatMap((grupo) => grupo.rubros)
      .filter((rubro) => elegidos.has(rubro.id))
      .flatMap((rubro) => rubro.subcategorias)
  }, [grupos, rubroPrincipal, rubroSecundario])

  // ---------- Rubros elegidos, con su grupo ----------
  // Sirve para mostrar el resumen compacto sin volver a recorrer el catálogo
  // en cada línea del JSX.
  const rubrosConGrupo = useMemo(
    () =>
      grupos.flatMap((grupo) =>
        grupo.rubros.map((rubro) => ({ grupo: grupo.nombre, rubro })),
      ),
    [grupos],
  )

  const rubroPrincipalSeleccionado = rubrosConGrupo.find(
    ({ rubro }) => rubro.id === rubroPrincipal,
  )
  const rubroSecundarioSeleccionado = rubrosConGrupo.find(
    ({ rubro }) => rubro.id === rubroSecundario,
  )

  function filtrarSubcategoriasSegunRubros(ids: string[]): void {
    const elegidos = new Set(ids.filter(Boolean))
    const validas = new Set(
      grupos
        .flatMap((grupo) => grupo.rubros)
        .filter((rubro) => elegidos.has(rubro.id))
        .flatMap((rubro) => rubro.subcategorias)
        .map((sub) => sub.id),
    )
    setSubcategorias((previas) => previas.filter((id) => validas.has(id)))
  }

  function elegirRubroPrincipal(id: string): void {
    setRubroPrincipal(id)
    // Si el nuevo principal era el secundario actual, queda vacío: dos filas
    // con el mismo rubro no son una elección válida.
    const secundarioVigente = id === rubroSecundario ? '' : rubroSecundario
    if (!secundarioVigente) setRubroSecundario('')
    filtrarSubcategoriasSegunRubros([id, secundarioVigente])
    // Compactar apenas se elige: el profesional ya expresó su decisión y el
    // resto del formulario (detalles y matrícula) tiene que quedar a la vista.
    setEditandoRubroPrincipal(false)
  }

  function elegirRubroSecundario(id: string): void {
    setRubroSecundario(id)
    filtrarSubcategoriasSegunRubros([rubroPrincipal, id])
    setEditandoRubroSecundario(false)
  }

  function quitarRubroSecundario(): void {
    setRubroSecundario('')
    filtrarSubcategoriasSegunRubros([rubroPrincipal])
    setEditandoRubroSecundario(false)
  }

  // ---------- Etiqueta de matrícula ----------
  const etiquetaMatricula = useMemo(() => {
    const elegidos = new Set([rubroPrincipal, rubroSecundario].filter(Boolean))

    return grupos
      .flatMap((grupo) => grupo.rubros)
      .find((rubro) => elegidos.has(rubro.id) && rubro.requiereMatricula)
      ?.etiquetaMatricula
  }, [grupos, rubroPrincipal, rubroSecundario])

  // ---------- Ciudades de la provincia seleccionada ----------
  const ciudadesDeProvincia = useMemo(
    () => ciudades.filter((c) => c.provincia === provincia),
    [ciudades, provincia],
  )

  // ---------- Cambiar provincia (limpia ciudad y cobertura) ----------
  function cambiarProvincia(nueva: string): void {
    setProvincia(nueva)
    setCiudad('')
    setCobertura([])
  }

  // ---------- Alternar cobertura (ciudad suplementaria) ----------
  function alternarCobertura(id: string): void {
    setCobertura((previas) => {
      if (previas.includes(id)) return previas.filter((c) => c !== id)
      if (previas.length >= LIMITES_PERFIL.ciudades) {
        setError(`Podés marcar hasta ${LIMITES_PERFIL.ciudades} ciudades.`)
        return previas
      }
      return [...previas, id]
    })
  }

  // ---------- Alternar subcategoría ----------
  function alternarSubcategoria(id: string): void {
    setSubcategorias((previas) => {
      if (previas.includes(id)) return previas.filter((s) => s !== id)
      if (previas.length >= LIMITES_PERFIL.subcategorias) {
        setError(`Podés elegir hasta ${LIMITES_PERFIL.subcategorias} subcategorías.`)
        return previas
      }
      return [...previas, id]
    })
  }

  // ---------- Enviar formulario ----------
  function enviar(evento: React.FormEvent<HTMLFormElement>): void {
    evento.preventDefault()
    setError(null)
    setGuardado(false)

    const idPerfil = datos?.id
    const guardarAdmin = guardarPerfilAdmin
    if (esEdicionAdmin && (!idPerfil || !guardarAdmin)) {
      setError('La edición desde el panel no está disponible. Recargá la página.')
      return
    }

    const revision = revisarDescripcion(descripcion)

    if (!revision.ok && revision.detalle) {
      setError(revision.detalle)
      return
    }

    // Modo alta: construye payload plano para el alta correspondiente
    if (esAlta) {
      const form = evento.currentTarget as HTMLFormElement
      const formData = new FormData(form)
      const whatsapp = formData.get('whatsapp') as string
      const aceptaTerminos = formData.has('aceptaTerminos')

      const payloadBase = {
        type: tipo,
        name: nombre,
        description: descripcion,
        facebookUrl: facebook,
        instagramUrl: instagram,
        company: {
          companyName: razonSocial,
          cuit,
          // tradeName, teamSize, yearFounded, website: omitted -> schema defaults
        },
        ubicacion: {
          province: provincia,
          baseCityId: ciudad,
          // coversWholeProvince, otherProvinces, cityIds: omitted -> schema defaults
        },
        catalogo: {
          primaryCategoryId: rubroPrincipal,
          secondaryCategoryId: rubroSecundario,
          subcategoryIds: subcategorias,
          licenseNumber: matricula,
        },
        whatsapp,
        aceptaTerminos,
      }

      if (esGoogle) {
        arrancar(async () => {
          const resultado = await registrarProfesionalConGoogle(payloadBase)

          if (!resultado.ok) {
            setError(resultado.error)
            return
          }

          // Recarga completa para que la sesión y el header tomen el rol nuevo.
          window.location.href = '/panel'
        })
        return
      }

      const email = formData.get('email') as string
      const password = formData.get('password') as string
      const payload = { ...payloadBase, email, password }

      arrancar(async () => {
        if (esAdmin) {
          if (!crearEspacioAdmin) {
            setError('El alta desde el panel no está disponible. Recargá la página.')
            return
          }

          const resultado = await crearEspacioAdmin(payload)

          if (!resultado.ok) {
            setError(resultado.error)
            return
          }

          setEspacioCreado(resultado.data)
          return
        }

        const resultado = await registrarProfesional(payload)

        if (resultado.ok) {
          // El alta ya quedó creado: si el login automático falla, la cuenta
          // existe igual y el profesional entra desde /login. `signIn` con
          // redirect:false no tira ante un rechazo, devuelve { ok: false }:
          // hay que mirar el resultado en vez de asumir el fallo siempre.
          let sesionOk = false
          try {
            const sesion = await signIn('credentials', {
              email: payload.email,
              password: payload.password,
              redirect: false,
            })
            sesionOk = sesion?.ok === true
          } catch {
            sesionOk = false
          }

          if (sesionOk) {
            // El panel se abre directo: no hay verificación de email previa.
            router.push('/panel')
            return
          }

          setError(
            'Cuenta creada, pero no se pudo iniciar sesión automáticamente. Entrá desde /login con tu email y contraseña.',
          )
          setGuardado(true)
          return
        }

        setError(resultado.error)
      })

      return
    }

    // Modo edicion: comportamiento existente (guardarDatosPerfil)
    const payload: PerfilInput = {
      type: tipo,
      name: nombre,
      description: descripcion,
      facebookUrl: facebook,
      instagramUrl: instagram,
      company: {
        companyName: razonSocial,
        tradeName: nombreComercial,
        cuit,
        teamSize: equipo === '' ? undefined : (equipo as 'T1_5'),
        yearFounded: anio === '' ? undefined : Number(anio),
        website: sitio,
      },
      ubicacion: {
        province: provincia as never,
        baseCityId: ciudad,
        coversWholeProvince: todaProvincia,
        otherProvinces: otrasProvincias as never,
        cityIds: cobertura,
      },
      catalogo: {
        primaryCategoryId: rubroPrincipal,
        secondaryCategoryId: rubroSecundario,
        subcategoryIds: subcategorias,
        licenseNumber: matricula,
      },
    }

    arrancar(async () => {
      if (esEdicionAdmin) {
        if (!idPerfil || !guardarAdmin) {
          setError('La edición desde el panel no está disponible. Recargá la página.')
          return
        }

        const resultadoAdmin = await guardarAdmin(idPerfil, payload)

        if (!resultadoAdmin.ok) {
          setError(resultadoAdmin.error)
          return
        }

        setGuardado(true)
        return
      }

      const resultado = await guardarDatosPerfil(payload)

      if (!resultado.ok) {
        setError(resultado.error)
        return
      }

      setGuardado(true)
    })
  }

  if (esAdmin && espacioCreado) {
    return <ExitoEspacioAdmin espacio={espacioCreado} />
  }

  return (
    <form onSubmit={enviar} className="space-y-10">
      {/* ---------------------------------------------------------------- */}
      {esAlta && (
        <section className="tarjeta p-6">
          <p className="etiqueta">Tu cuenta</p>
          <h2 className="mt-3 text-xl font-extrabold tracking-tight text-ink">Quién sos</h2>

          <div className="mt-6 grid gap-6 sm:grid-cols-2">
            <label className="flex cursor-pointer items-center gap-3 rounded-2xl border-[1.5px] border-line-field p-4 font-semibold transition-colors hover:border-noa-blue/40">
              <input
                type="radio"
                name="type"
                checked={tipo === 'PERSON'}
                onChange={() => setTipo('PERSON')}
              />
              <span>Trabajo yo</span>
            </label>
            <label className="flex cursor-pointer items-center gap-3 rounded-2xl border-[1.5px] border-line-field p-4 font-semibold transition-colors hover:border-noa-blue/40">
              <input
                type="radio"
                name="type"
                checked={tipo === 'COMPANY'}
                onChange={() => setTipo('COMPANY')}
              />
              <span>Tengo empresa</span>
            </label>
          </div>

          <div className="mt-6 space-y-5">
            <Input
              label="Tu nombre o el de tu empresa"
              value={nombre}
              onChange={(e) => setNombre(e.target.value)}
              maxLength={80}
              ayuda="Así te van a encontrar en las búsquedas."
            />

            <Textarea
              label="Contá qué hacés"
              value={descripcion}
              onChange={(e) => setDescripcion(e.target.value)}
              rows={5}
              maxLength={600}
              placeholder="Ej: Hago instalaciones de gas y agua en Capital, con 15 años de oficio."
              ayuda={
                revisarDescripcion(descripcion).ok
                  ? 'Sin teléfono, links ni usuarios: los clientes te escriben por acá.'
                  : (revisarDescripcion(descripcion).detalle ?? '')
              }
              error={
                descripcion.length > 10 && !revisarDescripcion(descripcion).ok
                  ? (revisarDescripcion(descripcion).detalle ?? '')
                  : undefined
              }
            />

            {esGoogle ? (
              <div className="rounded-2xl border border-line-card bg-surface p-4 text-sm">
                <p className="font-bold text-ink">Email verificado con Google</p>
                <p className="mt-1 break-all font-mono text-muted">{emailGoogle}</p>
              </div>
            ) : (
              <Input
                label="Email"
                name="email"
                type="email"
                autoComplete="email"
                required={!esAdmin}
                ayuda={
                  esAdmin
                    ? 'Opcional. Si cargás un email, le mandamos un mail de bienvenida y podrá entrar al panel con email y contraseña. Si lo dejás vacío, el perfil no tiene acceso al panel.'
                    : 'Con este email iniciás sesión en tu panel.'
                }
              />
            )}

            <Input
              label="WhatsApp"
              name="whatsapp"
              type="tel"
              inputMode="tel"
              autoComplete="tel"
              value={telefono}
              onChange={(e) => manejarTelefono(e.target.value)}
              placeholder="381 123 4567"
              iconoIzquierdo={<span className="text-base leading-none">🇦🇷</span>}
              ayuda={
                telefono && normalizarWhatsapp(telefono)
                  ? `Así lo van a ver tus clientes: +${normalizarWhatsapp(telefono)}`
                  : esAdmin
                    ? 'Queda verificado por vos: no se manda ningún enlace.'
                    : 'Tu WhatsApp de Argentina, sin 0 ni 15.'
              }
            />

            {!esGoogle && (
              <Input
                label="Contraseña"
                name="password"
                type="password"
                autoComplete="new-password"
                required={!esAdmin}
                placeholder="Mínimo 10 caracteres"
                ayuda={
                  esAdmin
                    ? 'Mínimo 10 caracteres. Solo si cargás un email: se la mostramos una sola vez para que se la pases.'
                    : undefined
                }
              />
            )}
          </div>
        </section>
      )}

      {/* ---------------------------------------------------------------- */}
      {!esAlta && (
        <section className="tarjeta p-6">
          <p className="etiqueta">Paso 1</p>
          <h2 className="mt-3 text-xl font-extrabold tracking-tight text-ink">Quién sos</h2>

          <div className="mt-6 grid gap-6 sm:grid-cols-2">
            <label className="flex cursor-pointer items-center gap-3 rounded-2xl border-[1.5px] border-line-field p-4 font-semibold transition-colors hover:border-noa-blue/40">
              <input
                type="radio"
                name="type"
                checked={tipo === 'PERSON'}
                onChange={() => setTipo('PERSON')}
              />
              <span>Trabajo yo</span>
            </label>
            <label className="flex cursor-pointer items-center gap-3 rounded-2xl border-[1.5px] border-line-field p-4 font-semibold transition-colors hover:border-noa-blue/40">
              <input
                type="radio"
                name="type"
                checked={tipo === 'COMPANY'}
                onChange={() => setTipo('COMPANY')}
              />
              <span>Tengo empresa</span>
            </label>
          </div>

          {tipo === 'PERSON' && (
            <p className="mt-4 text-sm text-muted">
              Si tenés empresa, elegí &quot;Tengo empresa&quot; y se habilitan la razón social y el CUIT.
            </p>
          )}

          <div className="mt-6 space-y-5">
            <Input
              label={tipo === 'COMPANY' ? 'Nombre que se muestra' : 'Tu nombre'}
              value={nombre}
              onChange={(e) => setNombre(e.target.value)}
              maxLength={80}
              ayuda="Es lo primero que ve el cliente. Escribí tu nombre, no el de la empresa."
            />

            <Textarea
              label="Contá qué hacés"
              value={descripcion}
              onChange={(e) => setDescripcion(e.target.value)}
              rows={5}
              maxLength={600}
              ayuda={
                revisarDescripcion(descripcion).ok
                  ? 'Sin teléfono, links ni usuarios: los clientes te escriben por acá.'
                  : (revisarDescripcion(descripcion).detalle ?? '')
              }
              error={
                descripcion.length > 10 && !revisarDescripcion(descripcion).ok
                  ? (revisarDescripcion(descripcion).detalle ?? '')
                  : undefined
              }
            />
          </div>
        </section>
      )}

      {/* ---------------------------------------------------------------- */}
      <section className="tarjeta p-6">
        <h2 className="text-xl font-extrabold tracking-tight text-ink">Redes sociales</h2>
        <p className="mt-2 text-sm text-muted">
          Opcional. Si tenés página de Facebook o perfil de Instagram, pegá el link completo.
        </p>

        <div className="mt-6 grid gap-5 sm:grid-cols-2">
          <Input
            label="Facebook"
            value={facebook}
            onChange={(e) => setFacebook(e.target.value)}
            maxLength={300}
            placeholder="https://facebook.com/tu-pagina"
            ayuda="Opcional."
          />
          <Input
            label="Instagram"
            value={instagram}
            onChange={(e) => setInstagram(e.target.value)}
            maxLength={300}
            placeholder="https://instagram.com/tu-perfil"
            ayuda="Opcional."
          />
        </div>
      </section>

      {/* ---------------------------------------------------------------- */}
      {(!esAlta || tipo === 'COMPANY') && (
        <section className="tarjeta p-6">
          {!esAlta && <p className="etiqueta">Paso 2</p>}
          <h2 className="mt-3 text-xl font-extrabold tracking-tight text-ink">Datos de la empresa</h2>

          <div className="mt-6 grid gap-5 sm:grid-cols-2">
            <Input
              label="Razón social"
              value={razonSocial}
              onChange={(e) => setRazonSocial(e.target.value)}
              maxLength={120}
              ayuda="El nombre legal como figura en AFIP. No es el CUIT."
            />
            {!esAlta && (
              <Input
                label="Nombre comercial"
                value={nombreComercial}
                onChange={(e) => setNombreComercial(e.target.value)}
                maxLength={120}
                ayuda="Si es distinto de la razón social."
              />
            )}
            <Input
              label="CUIT"
              value={cuit}
              onChange={(e) => setCuit(e.target.value.replace(/\D/g, '').slice(0, 11))}
              inputMode="numeric"
              placeholder={cuit.length === 11 ? formatearCuit(cuit) : '34123456789'}
              ayuda="Con 30, 33 o 34 al principio."
            />
            {!esAlta && (
              <>
                <Select
                  label="Tamaño del equipo"
                  value={equipo}
                  onChange={(e) => setEquipo(e.target.value)}
                >
                  <option value="">Elegí una opción</option>
                  <option value="T1_5">1 a 5 personas</option>
                  <option value="T6_20">6 a 20 personas</option>
                  <option value="T21_50">21 a 50 personas</option>
                  <option value="T50_PLUS">Más de 50 personas</option>
                </Select>
                <Input
                  label="Año de fundación"
                  value={anio}
                  onChange={(e) => setAnio(e.target.value.replace(/\D/g, '').slice(0, 4))}
                  inputMode="numeric"
                  ayuda="Opcional."
                />
                <Input
                  label="Sitio web"
                  value={sitio}
                  onChange={(e) => setSitio(e.target.value)}
                  placeholder="empresa.com.ar"
                  ayuda="Opcional."
                />
              </>
            )}
          </div>

          {!esAlta && (
            <p className="mt-6 text-sm text-muted">
              La constancia de inscripción se sube cuando el administrador revise el perfil. Va en
              almacenamiento privado y se borra después de la revisión.
            </p>
          )}
        </section>
      )}

      {/* ---------------------------------------------------------------- */}
      <section className="tarjeta p-6">
        {!esAlta && <p className="etiqueta">Paso 3</p>}
        <h2 className="mt-3 text-xl font-extrabold tracking-tight text-ink">Dónde trabajás</h2>

          <div className="mt-6 grid gap-5 sm:grid-cols-2">
            <Select
              label="Provincia"
              value={provincia}
              onChange={(e) => cambiarProvincia(e.target.value)}
            >
              <option value="">Elegí una provincia</option>
              {PROVINCIAS_LISTA.map((p) => (
                <option key={p} value={p}>
                  {PROVINCIAS[p].nombre}
                </option>
              ))}
            </Select>

            <Select
              label="Ciudad base"
              value={ciudad}
              onChange={(e) => setCiudad(e.target.value)}
              disabled={!provincia}
            >
              <option value="">Elegí una ciudad</option>
              {ciudadesDeProvincia.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.nombre}
                </option>
              ))}
            </Select>
          </div>

          {!esAlta && (
            <>
              <label className="mt-6 flex cursor-pointer items-center gap-3 font-bold">
                <input
                  type="checkbox"
                  checked={todaProvincia}
                  onChange={(e) => setTodaProvincia(e.target.checked)}
                />
                Atiendo toda la provincia
              </label>

              {!todaProvincia && provincia && (
                <div className="mt-6">
                  <p className="text-sm font-bold">
                    Otras ciudades donde podés trabajar
                    <span className="ml-2 font-mono text-muted">
                      {cobertura.length}/{LIMITES_PERFIL.ciudades}
                    </span>
                  </p>
                  <p className="mt-1 text-sm text-muted">La ciudad base ya está cubierta.</p>

                  <div className="mt-4 grid max-h-64 gap-2 overflow-y-auto rounded-2xl border-[1.5px] border-line-field p-4 sm:grid-cols-2">
                    {ciudadesDeProvincia
                      .filter((c) => c.id !== ciudad)
                      .map((c) => (
                        <label key={c.id} className="flex cursor-pointer items-center gap-2">
                          <input
                            type="checkbox"
                            checked={cobertura.includes(c.id)}
                            onChange={() => alternarCobertura(c.id)}
                          />
                          {c.nombre}
                        </label>
                      ))}
                  </div>
                </div>
              )}

              <div className="mt-6">
                <p className="text-sm font-bold">También atendés en otras provincias</p>
                <div className="mt-3 flex flex-wrap gap-3">
                  {PROVINCIAS_LISTA.filter((p) => p !== provincia).map((p) => (
                    <label key={p} className="flex cursor-pointer items-center gap-2">
                      <input
                        type="checkbox"
                        checked={otrasProvincias.includes(p)}
                        onChange={() =>
                          setOtrasProvincias((previas) =>
                            previas.includes(p)
                              ? previas.filter((x) => x !== p)
                              : [...previas, p],
                          )
                        }
                      />
                      {PROVINCIAS[p].nombre}
                    </label>
                  ))}
                </div>
              </div>
            </>
          )}
        </section>

      {/* ---------------------------------------------------------------- */}
      <section className="tarjeta p-6">
        {!esAlta && <p className="etiqueta">Paso 4</p>}
        <h2 className="mt-3 text-xl font-extrabold tracking-tight text-ink">Qué hacés</h2>

          <p className="mt-3 text-sm text-muted">
            Rubros: <span className="font-mono">{(rubroPrincipal ? 1 : 0) + (rubroSecundario ? 1 : 0)}/{LIMITES_PERFIL.rubros}</span>
            . El principal es el que se muestra primero en las búsquedas.
          </p>

          <div className="mt-6 space-y-5">
            {rubroPrincipalSeleccionado && !editandoRubroPrincipal ? (
              <div className="flex flex-wrap items-center justify-between gap-4 rounded-card border-[1.5px] border-line-field bg-surface/60 p-4">
                <div className="min-w-0">
                  <p className="text-xs font-black uppercase tracking-widest text-muted">
                    Rubro principal *
                  </p>
                  <p className="mt-1 text-lg font-extrabold leading-tight text-ink">
                    {rubroPrincipalSeleccionado.rubro.nombre}
                  </p>
                  <p className="mt-0.5 text-sm text-muted">
                    {rubroPrincipalSeleccionado.grupo}
                  </p>
                </div>
                <Button
                  variante="secondary"
                  onClick={() => setEditandoRubroPrincipal(true)}
                  className="shrink-0 px-4"
                >
                  Cambiar
                </Button>
              </div>
            ) : editandoRubroPrincipal ? (
              <div>
                <SelectorRubro
                  etiqueta="Rubro principal"
                  grupos={grupos}
                  valor={rubroPrincipal}
                  onChange={elegirRubroPrincipal}
                  requerido
                />
                <div className="mt-3">
                  <Button
                    variante="ghost"
                    onClick={() => setEditandoRubroPrincipal(false)}
                    className="px-4"
                  >
                    Cancelar
                  </Button>
                </div>
              </div>
            ) : (
              <div className="flex flex-wrap items-center justify-between gap-4 rounded-card border border-dashed border-line-field p-4">
                <div className="min-w-0">
                  <p className="text-xs font-black uppercase tracking-widest text-muted">
                    Rubro principal *
                  </p>
                  <p className="mt-1 font-extrabold text-ink">Todavía sin elegir</p>
                  <p className="mt-0.5 text-sm text-muted">
                    Es el que se muestra primero en las búsquedas.
                  </p>
                </div>
                <Button
                  variante="secondary"
                  onClick={() => setEditandoRubroPrincipal(true)}
                  className="shrink-0 px-4"
                >
                  Elegir
                </Button>
              </div>
            )}

            {rubroSecundarioSeleccionado && !editandoRubroSecundario ? (
              <div className="flex flex-wrap items-center justify-between gap-4 rounded-card border-[1.5px] border-line-field bg-surface/60 p-4">
                <div className="min-w-0">
                  <p className="text-xs font-black uppercase tracking-widest text-muted">
                    Rubro secundario
                  </p>
                  <p className="mt-1 text-lg font-extrabold leading-tight text-ink">
                    {rubroSecundarioSeleccionado.rubro.nombre}
                  </p>
                  <p className="mt-0.5 text-sm text-muted">
                    {rubroSecundarioSeleccionado.grupo}
                  </p>
                </div>
                <div className="flex flex-wrap gap-2">
                  <Button
                    variante="secondary"
                    onClick={() => setEditandoRubroSecundario(true)}
                    className="px-4"
                  >
                    Cambiar
                  </Button>
                  <Button variante="ghost" onClick={quitarRubroSecundario} className="px-4">
                    Quitar
                  </Button>
                </div>
              </div>
            ) : rubroSecundario || editandoRubroSecundario ? (
              <div>
                <SelectorRubro
                  etiqueta="Rubro secundario"
                  grupos={grupos}
                  valor={rubroSecundario}
                  onChange={elegirRubroSecundario}
                  excluir={rubroPrincipal}
                  ayuda="Opcional. El que más te conviene elegir es el que se busca más."
                />
                <div className="mt-3">
                  <Button
                    variante="ghost"
                    onClick={() => setEditandoRubroSecundario(false)}
                    className="px-4"
                  >
                    Cancelar
                  </Button>
                </div>
              </div>
            ) : (
              <div className="flex flex-wrap items-center justify-between gap-4 rounded-card border border-dashed border-line-field p-4">
                <div className="min-w-0">
                  <p className="text-xs font-black uppercase tracking-widest text-muted">
                    Rubro secundario
                  </p>
                  <p className="mt-1 font-extrabold text-ink">Opcional</p>
                  <p className="mt-0.5 text-sm text-muted">
                    El que más te conviene elegir es el que se busca más.
                  </p>
                </div>
                <Button
                  variante="secondary"
                  onClick={() => setEditandoRubroSecundario(true)}
                  className="shrink-0 px-4"
                >
                  Elegir
                </Button>
              </div>
            )}
          </div>

          {subcategoriasDisponibles.length > 0 && (
            <div className="mt-6">
              <p className="text-sm font-bold">
                Detalles
                <span className="ml-2 font-mono text-muted">
                  {subcategorias.length}/{LIMITES_PERFIL.subcategorias}
                </span>
              </p>

              <div className="mt-4 grid gap-2 sm:grid-cols-2">
                {subcategoriasDisponibles.map((sub) => (
                  <label key={sub.id} className="flex cursor-pointer items-center gap-2">
                    <input
                      type="checkbox"
                      checked={subcategorias.includes(sub.id)}
                      onChange={() => alternarSubcategoria(sub.id)}
                    />
                    {sub.nombre}
                  </label>
                ))}
              </div>
            </div>
          )}

          {etiquetaMatricula && (
            <div className="mt-6">
              <Input
                label={etiquetaMatricula}
                value={matricula}
                onChange={(e) => setMatricula(e.target.value)}
                maxLength={60}
                ayuda={
                  'Se muestra como "Matrícula informada". No la verificamos, la declarás vos.'
                }
              />
            </div>
          )}

        </section>

      {/* ---------------------------------------------------------------- */}
      {esAlta && (
        <>
          <p className="text-sm text-muted">
            {esAdmin ? 'Al crear el espacio, el profesional acepta los ' : 'Al crear la cuenta aceptás nuestros '}
            <Link href="/terminos" className="font-bold underline">
              términos y condiciones
            </Link>{' '}
            y la{' '}
            <Link href="/privacidad" className="font-bold underline">
              política de privacidad
            </Link>
            .
          </p>

          <label className="flex cursor-pointer items-center gap-3 font-bold">
            <input type="checkbox" name="aceptaTerminos" value="on" />
            {esAdmin ? 'El profesional aceptó los términos y condiciones' : 'Acepto los términos y condiciones'}{' '}
            (versión {versionTerminos || '?'})
          </label>

          {esAdmin && (
            <p className="text-sm text-muted">
              Queda registrada esta aceptación, igual que en el registro público.
            </p>
          )}
        </>
      )}

      {error && (
        <p className="error" role="alert">
          {error}
        </p>
      )}

      {guardado && (
        <div className="exito space-y-3" role="status">
          <p className="font-bold">
            {esAlta
              ? '¡Cuenta creada! Ya podés entrar a tu panel.'
              : esEdicionAdmin
                ? 'Guardamos los cambios.'
                : 'Guardamos tu perfil.'}
          </p>
        </div>
      )}

      <Button
        variante="primary"
        type="submit"
        cargando={pendiente}
        textoCargando={
          esAdmin
            ? 'Creando espacio…'
            : esGoogle
              ? 'Creando perfil…'
              : esAlta
                ? 'Creando cuenta…'
                : 'Guardando…'
        }
        className="w-full"
      >
        {esAdmin
          ? 'Crear espacio'
          : esGoogle
            ? 'Crear mi perfil'
            : esAlta
              ? 'Crear mi cuenta'
              : esEdicionAdmin
                ? 'Guardar cambios'
                : 'Guardar perfil'}
      </Button>
    </form>
  )
}

/**
 * Confirmación del alta administrativa.
 *
 * Las credenciales se muestran una sola vez: en la base queda el hash, así que
 * si el admin cierra la pantalla sin copiarlas hay que generar una clave nueva.
 * Debajo están las fotos, que es lo único que falta para que el perfil se
 * publique solo.
 */
function ExitoEspacioAdmin({ espacio }: { espacio: EspacioCreadoAdmin }): React.ReactElement {
  const [copiado, setCopiado] = useState(false)
  const tieneAcceso = Boolean(espacio.email && espacio.password)

  function mensaje(): string {
    const origen = window.location.origin

    if (!tieneAcceso) {
      return `Hola ${espacio.nombre}, tu espacio en PoliserviciosNOA ya está creado.

Tu espacio: ${origen}/${espacio.slug}
WhatsApp: ${espacio.whatsapp}

Tu WhatsApp ya quedó verificado. Este perfil no tiene acceso al panel: no se cargó un email. Subí una foto y completá la descripción para que aparezca en las búsquedas.`
    }

    return `Hola ${espacio.nombre}, tu espacio en PoliserviciosNOA ya está creado.

Tu espacio: ${origen}/${espacio.slug}
Para editarlo entrá a ${origen}/login con:
Email: ${espacio.email}
WhatsApp: ${espacio.whatsapp}
Clave: ${espacio.password}

Tu WhatsApp ya quedó verificado. Subí una foto y completá la descripción para que aparezca en las búsquedas.`
  }

  async function copiar(): Promise<void> {
    try {
      await navigator.clipboard.writeText(mensaje())
      setCopiado(true)
      setTimeout(() => setCopiado(false), 2500)
    } catch {
      setCopiado(false)
    }
  }

  function enviarPorWhatsApp(): void {
    window.open(
      `https://wa.me/${espacio.whatsapp}?text=${encodeURIComponent(mensaje())}`,
      '_blank',
      'noopener,noreferrer',
    )
  }

  return (
    <div className="space-y-8">
      <section className="tarjeta p-6 sm:p-8">
        <span className="etiqueta border-green-200 bg-green-50 text-green-700">
          Espacio creado
        </span>
        <h2 className="mt-3 text-2xl font-extrabold tracking-tight text-ink">
          Listo para entregar
        </h2>
        <p className="mt-2 max-w-prose text-sm text-muted">
          {tieneAcceso
            ? 'El WhatsApp ya quedó verificado. Pasale estos datos al profesional: la contraseña no se vuelve a mostrar.'
            : 'El WhatsApp ya quedó verificado. Como no se cargó un email, este perfil no tiene acceso al panel. Solo pasale la dirección del espacio y el WhatsApp.'}
        </p>

        <dl className="mt-6 grid gap-4 rounded-2xl border border-line-card bg-surface p-4 text-sm sm:grid-cols-2">
          {espacio.email && (
            <div>
              <dt className="text-xs font-semibold uppercase tracking-wide text-muted">Email</dt>
              <dd className="mt-1 break-all font-mono text-ink">{espacio.email}</dd>
            </div>
          )}
          <div>
            <dt className="text-xs font-semibold uppercase tracking-wide text-muted">WhatsApp</dt>
            <dd className="mt-1 font-mono text-ink">+{espacio.whatsapp}</dd>
          </div>
          {espacio.password && (
            <div>
              <dt className="text-xs font-semibold uppercase tracking-wide text-muted">
                Contraseña
              </dt>
              <dd className="mt-1 font-mono text-lg font-bold text-ink">{espacio.password}</dd>
            </div>
          )}
          <div>
            <dt className="text-xs font-semibold uppercase tracking-wide text-muted">
              Dirección del espacio
            </dt>
            <dd className="mt-1">
              <Link
                href={`/${espacio.slug}`}
                target="_blank"
                rel="noreferrer"
                className="font-semibold text-noa-blue underline underline-offset-2"
              >
                /{espacio.slug}
              </Link>
            </dd>
          </div>
        </dl>

        <div className="mt-6 flex flex-wrap gap-3">
          <Button type="button" variante="primary" onClick={copiar}>
            {copiado ? 'Copiado' : tieneAcceso ? 'Copiar datos de acceso' : 'Copiar datos'}
          </Button>
          <Button type="button" variante="whatsapp" onClick={enviarPorWhatsApp}>
            Enviar por WhatsApp
          </Button>
          <Link href="/admin/espacios" className="btn-secundario">
            Volver a espacios
          </Link>
        </div>

        {tieneAcceso && (
          <p className="mt-4 text-sm text-muted">
            Para editar el espacio, el profesional entra en{' '}
            <Link href="/login" className="font-semibold underline underline-offset-2">
              /login
            </Link>{' '}
            y va a <strong>Mi perfil</strong>.
          </p>
        )}
      </section>

      <section className="tarjeta p-6 sm:p-8">
        <h2 className="text-xl font-extrabold tracking-tight text-ink">Fotos del espacio</h2>
        <p className="mt-1 text-sm text-muted">
          Con una foto y la descripción ya cargada, el perfil se publica solo.
        </p>
        <div className="mt-5">
          <SubidorFotosAdmin profileId={espacio.profileId} />
        </div>
      </section>
    </div>
  )
}