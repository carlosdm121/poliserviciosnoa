import type { Province } from '@prisma/client'

/**
 * Las 24 jurisdicciones del país, en el orden en que se muestran.
 *
 * Vive fuera de `constantes.ts` porque lo consume el middleware, que corre en
 * el runtime edge y no puede arrastrar `@prisma/client`: el `import type` se
 * borra al compilar.
 *
 * Tucumán va primero porque es la provincia de lanzamiento y la home marca la
 * primera de la lista como activa. El resto va alfabético por nombre.
 */
export const PROVINCIAS_DATOS = {
  TUCUMAN: {
    nombre: 'Tucumán',
    slug: 'tucuman',
    capital: 'San Miguel de Tucumán',
  },
  BUENOS_AIRES: {
    nombre: 'Buenos Aires',
    slug: 'buenos-aires',
    capital: 'La Plata',
  },
  CATAMARCA: {
    nombre: 'Catamarca',
    slug: 'catamarca',
    capital: 'San Fernando del Valle de Catamarca',
  },
  CHACO: {
    nombre: 'Chaco',
    slug: 'chaco',
    capital: 'Resistencia',
  },
  CHUBUT: {
    nombre: 'Chubut',
    slug: 'chubut',
    capital: 'Rawson',
  },
  CABA: {
    nombre: 'Ciudad de Buenos Aires',
    slug: 'caba',
    capital: 'Ciudad de Buenos Aires',
  },
  CORDOBA: {
    nombre: 'Córdoba',
    slug: 'cordoba',
    capital: 'Córdoba',
  },
  CORRIENTES: {
    nombre: 'Corrientes',
    slug: 'corrientes',
    capital: 'Corrientes',
  },
  ENTRE_RIOS: {
    nombre: 'Entre Ríos',
    slug: 'entre-rios',
    capital: 'Paraná',
  },
  FORMOSA: {
    nombre: 'Formosa',
    slug: 'formosa',
    capital: 'Formosa',
  },
  JUJUY: {
    nombre: 'Jujuy',
    slug: 'jujuy',
    capital: 'San Salvador de Jujuy',
  },
  LA_PAMPA: {
    nombre: 'La Pampa',
    slug: 'la-pampa',
    capital: 'Santa Rosa',
  },
  LA_RIOJA: {
    nombre: 'La Rioja',
    slug: 'la-rioja',
    capital: 'La Rioja',
  },
  MENDOZA: {
    nombre: 'Mendoza',
    slug: 'mendoza',
    capital: 'Mendoza',
  },
  MISIONES: {
    nombre: 'Misiones',
    slug: 'misiones',
    capital: 'Posadas',
  },
  NEUQUEN: {
    nombre: 'Neuquén',
    slug: 'neuquen',
    capital: 'Neuquén',
  },
  RIO_NEGRO: {
    nombre: 'Río Negro',
    slug: 'rio-negro',
    capital: 'Viedma',
  },
  SALTA: {
    nombre: 'Salta',
    slug: 'salta',
    capital: 'Salta',
  },
  SAN_JUAN: {
    nombre: 'San Juan',
    slug: 'san-juan',
    capital: 'San Juan',
  },
  SAN_LUIS: {
    nombre: 'San Luis',
    slug: 'san-luis',
    capital: 'San Luis',
  },
  SANTA_CRUZ: {
    nombre: 'Santa Cruz',
    slug: 'santa-cruz',
    capital: 'Río Gallegos',
  },
  SANTA_FE: {
    nombre: 'Santa Fe',
    slug: 'santa-fe',
    capital: 'Santa Fe',
  },
  SANTIAGO_DEL_ESTERO: {
    nombre: 'Santiago del Estero',
    slug: 'santiago-del-estero',
    capital: 'Santiago del Estero',
  },
  TIERRA_DEL_FUEGO: {
    nombre: 'Tierra del Fuego',
    slug: 'tierra-del-fuego',
    capital: 'Ushuaia',
  },
} as const satisfies Record<
  Province,
  { nombre: string; slug: string; capital: string }
>
