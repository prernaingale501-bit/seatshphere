import type { Auditorium } from '../auditorium'

export const frontCrossAisle = 4.2
const rearExtension = 1.65

export function rearAisle(hall:Auditorium){
 const row=hall.rows[hall.rows.length-1]
 return {start:row.z+hall.rowDepth/2,end:hall.depth+rearExtension,y:row.y}
}

function rowAt(hall:Auditorium,z:number){
 const index=Math.floor((z-hall.rows[0].z+hall.rowDepth/2)/hall.rowDepth)
 return hall.rows[Math.min(index,hall.rows.length-1)]
}

export function walkFloor(hall:Auditorium,z:number){
 return rowAt(hall,z)?.y??0
}

export function walkLocation(hall:Auditorium,z:number){
 if(z>=rearAisle(hall).start)return 'Rear entrance'
 const row=rowAt(hall,z)
 return row?'Aisle · Row '+row.label:'Front aisle'
}

export function canWalk(hall:Auditorium,x:number,z:number){
 const rear=rearAisle(hall)
 if(Math.abs(x)>hall.width/2-.42||z<2.25||z>rear.end-.34)return false
 if(z<frontCrossAisle||z>rear.start+.18)return true
 return Math.abs(Math.abs(x)-hall.aisleX)<.48
}
