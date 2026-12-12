import type { Cinema, City, Format } from '../../types'
import { areas } from './localities'
const venues = [
 ['PVR','ICON Pavilion','Lower Parel'],['INOX','Infinity Galleria','Malad'],['Cinepolis','Vista Point','Thane'],['PVR','Crescent Plaza','Andheri'],['MovieMax','Summit Square','Borivali'],['INOX','Harbour Plaza','Vashi'],
 ['Miraj','Park Avenue','Dadar'],['Mukta A2','Lakewalk','Powai'],['Independent','Regal House','Bandra'],['PVR','Skyline Arcade','Goregaon'],['INOX','Metro Central','Kurla'],['Cinepolis','Eastgate','Ghatkopar'],
 ['MovieMax','Orion Arcade','Panvel'],['PVR','Bayfront','Seawoods'],['Miraj','Forest Plaza','Kharghar'],['Cinepolis','Meridian Square','Nerul'],['INOX','Cedar Plaza','Majiwada'],['Independent','Lotus Talkies','Kopri'],
 ['PVR','The Boulevard','Ghodbunder Road'],['MovieMax','East Wind','Andheri'],['INOX','Marina Walk','Bandra'],['Mukta A2','City Lights','Dadar'],['PVR','Filmwalk','Malad'],['Miraj','Oasis Square','Borivali'],
 ['Cinepolis','Hillcrest','Goregaon'],['Independent','Aurora Cinema','Powai'],['MovieMax','Metro Bay','Kurla'],['INOX','Verve Plaza','Ghatkopar'],['PVR','Grand Walk','Vashi'],['Miraj','Star Galleria','Panvel'],
 ['MovieMax','Northgate','Thane'],['Independent','Harbour Talkies','Nerul'],
]
export const cinemas:Cinema[] = venues.map(([operator,venue,locality], i) => {
 const city = (Object.keys(areas) as City[]).find(key => areas[key].includes(locality))!
 const formats:Format[] = ['2D',...(i%6!==4?['3D' as const]:[]),...(i%5===0?['IMAX' as const]:[]),...(i%7===0?['4DX' as const]:[])]
 return { id:'cinema-'+(i+1),name:operator==='Independent'?venue:operator+' '+venue,operator,locality,city,address:`Level ${i%4+1}, ${venue}, ${locality}, ${city}`,distance:Number((1.2+(i*7%42)*.66).toFixed(1)),rating:Number((4.1+(i*7%9)*.09).toFixed(1)),screens:3+i%7,formats,facilities:['M-ticket',...(i%6!==5?['Food']:[]),...(i%3===0?['Recliner']:[]),...(i%4!==3?['Cancellation']:[]),...(i%5!==4?['Wheelchair access','Accessible restrooms']:[])] }
})
