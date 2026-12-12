import { rowCategories } from '../../data/mock/ticketCategories'
import type { Seat, Show } from '../../types'

export type SeatPlacement = Omit<Seat,'state'|'price'>
type Row = {label:string; y:number; z:number; places:SeatPlacement[]}
export type Auditorium = {
 name:string
 width:number
 depth:number
 rowDepth:number
 pitch:number
 aisleX:number
 screen:{width:number; height:number; bottom:number}
 rows:Row[]
}

const halls=new Map<string,Auditorium>()

export function auditoriumFor(show:Show):Auditorium {
 const key=show.cinemaId+'/'+show.screen
 const cached=halls.get(key)
 if(cached)return cached

 const variant=(Number(show.cinemaId.replace('cinema-',''))+show.screen)%3 || 0
 const pitch=.67
 const aisleX=3.85
 const rowDepth=1.21
 const screenWidth=8.8+variant*.35
 const rows=rowCategories.map((category,row):Row=>{
  const label=String.fromCharCode(65+row)
  const y=row*.22+(row>=7?.15:0)
  const z=5.15+row*rowDepth
  const side=([2,2,2,3,3,3,3,2,2,2][row]+(variant===2&&row>1&&row<7?1:0))
  const sections=[
   Array.from({length:side},(_,i)=>-aisleX-.72-(side-1-i)*pitch),
   Array.from({length:10},(_,i)=>(i-4.5)*pitch+(i<5?-.37:.37)),
   Array.from({length:side},(_,i)=>aisleX+.72+i*pitch),
  ]
  let col=0
  const places=sections.flatMap((positions,section)=>positions.map(x=>{
   const place={id:label+String(col+1),row,col,section:section===0?0:section===2?3:x<0?1:2,category,position:{x,y,z}}
   col++
   return place
  }))
  return {label,y,z,places}
 })
 const hall={
  name:'Screen '+show.screen,width:variant===2?15.2:13.8,depth:18.05,rowDepth,pitch,aisleX,
  screen:{width:screenWidth,height:screenWidth/2.39,bottom:1.65},
  rows,
 }
 halls.set(key,hall)
 return hall
}

export const isLoungeSeat = (seat:Pick<Seat,'category'>) => seat.category==='Recliner'||seat.category==='VIP'
