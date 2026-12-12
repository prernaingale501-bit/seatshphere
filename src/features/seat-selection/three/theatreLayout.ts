import type { Auditorium } from '../auditorium'

const rearExtension = 1.65

export function rearAisle(hall:Auditorium){
 const row=hall.rows[hall.rows.length-1]
 return {start:row.z+hall.rowDepth/2,end:hall.depth+rearExtension,y:row.y}
}
