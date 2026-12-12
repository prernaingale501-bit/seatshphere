import type { Seat } from '../../types'
import { isLoungeSeat, type Auditorium } from './auditorium'
import { seatMetrics } from './scoring'

export const recommendationModes=['Best overall','Best budget','Best premium','Best couple seats','Best family seats','Best group seats'] as const
export type RecommendationMode=typeof recommendationModes[number]

export function recommend(seats:Seat[],count:number,mode:string,hall:Auditorium) {
 if(!Number.isInteger(count)||count<1||count>10)return undefined
 const available=new Map(seats.filter(seat=>seat.state==='available').map(seat=>[seat.id,seat]))
 const runs=(row:Auditorium['rows'][number],length:number)=>row.places.flatMap((first,index)=>{
  const places=row.places.slice(index,index+length)
  if(places.length!==length||places.at(-1)?.section!==first.section)return []
  const group=places.map(place=>available.get(place.id)).filter(seat=>seat!==undefined)
  return group.length===length?[group]:[]
 })
 const singles=hall.rows.flatMap(row=>runs(row,count))
 // Larger parties can sit in successive rows on the same side of an aisle.
 const groups=singles.length||count<=5?singles:hall.rows.slice(0,-1).flatMap((row,index)=>{
  const front=runs(row,Math.ceil(count/2))
  const back=runs(hall.rows[index+1],Math.floor(count/2))
  return front.flatMap(first=>back.filter(second=>
   first[0].section===second[0].section&&Math.abs(first[0].position.x-second[0].position.x)<=hall.pitch/2,
  ).map(second=>[...first,...second]))
 })
 const candidates=groups.map(group=>{
  const first=group[0]
  const row=hall.rows[first.row]
  const index=row.places.findIndex(place=>place.id===first.id)
  const rowCount=group.filter(seat=>seat.row===first.row).length
  const scores=group.map(seat=>seatMetrics(seat,hall).score)
  const score=Math.round(scores.reduce((sum,value)=>sum+value,0)/count)
  const weakest=Math.min(...scores)
  const total=group.reduce((sum,seat)=>sum+seat.price,0)
  const aisleEnd=row.places[index-1]?.section!==first.section||row.places[index+rowCount]?.section!==first.section
  const premium=isLoungeSeat(first)?14:first.category==='Platinum'?7:0
  const weight=mode==='Best budget'?score-total/count*.32
   :mode==='Best premium'?score+premium
   :mode==='Best family seats'?score+(aisleEnd?12:0)
   :mode==='Best couple seats'?score+premium*.3
   :mode==='Best group seats'?score*.6+weakest*.4+(first.section===1||first.section===2?2:0)
   :score
  return {group,score,weakest,total,weight}
 })
 return candidates.sort((a,b)=>b.weight-a.weight||b.weakest-a.weakest||a.total-b.total)[0]
}
