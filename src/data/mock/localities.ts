import type { City } from '../../types'
export const areas:Record<City,string[]> = {
  Mumbai:['Andheri','Bandra','Borivali','Malad','Goregaon','Lower Parel','Dadar','Powai','Kurla','Ghatkopar'],
  Thane:['Thane','Majiwada','Kopri','Ghodbunder Road'],
  'Navi Mumbai':['Vashi','Panvel','Nerul','Seawoods','Kharghar'],
}
export const cities = Object.keys(areas) as City[]
export const localities = Object.values(areas).flat()
export const citySlug = (city:City) => city.toLowerCase().replaceAll(' ','-')
