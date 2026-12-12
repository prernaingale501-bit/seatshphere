import { useLayoutEffect,useRef,useState,type CSSProperties } from 'react'
import { Minus,Plus,Scan } from 'lucide-react'
import type { Auditorium } from './auditorium'
import { categoryColors,seatName,seatStatus,type SeatDisplays } from './appearance'
import { money } from '../../utils/format'

type Props={hall:Auditorium;display:SeatDisplays;inspect:(id:string)=>void;toggle:(id:string)=>void}
const scales=[39,47,56]
export function CinemaSeatMap2D({hall,display,inspect,toggle}:Props) {
 const [zoom,setZoom]=useState(()=>window.matchMedia('(max-width: 800px)').matches?1:0)
 const scroll=useRef<HTMLDivElement>(null)
 const scale=scales[zoom]
 useLayoutEffect(()=>{
  const viewport=scroll.current
  if(viewport)viewport.scrollLeft=(viewport.scrollWidth-viewport.clientWidth)/2
 },[zoom,hall])
 return <div className="cinema-map">
  <div className="map-controls row spaced">
   <span className="muted compact">{hall.rows.length} rows · {display.size} seats</span>
   <div className="row" aria-label="Seat map zoom">
    <button type="button" className="icon-button" aria-label="Zoom out 2D map" disabled={zoom===0} onClick={()=>setZoom(zoom-1)}><Minus size={16}/></button>
    <button type="button" className="icon-button" aria-label="Reset 2D map zoom" onClick={()=>setZoom(0)}><Scan size={16}/></button>
    <button type="button" className="icon-button" aria-label="Zoom in 2D map" disabled={zoom===scales.length-1} onClick={()=>setZoom(zoom+1)}><Plus size={16}/></button>
   </div>
  </div>
  <div className="map-viewport" ref={scroll} tabIndex={0} aria-label="Scrollable 2D seating map">
   <div className="map-plan" style={{width:hall.width*scale+58,'--seat-size':Math.round(scale*.69)+'px'} as CSSProperties}>
    <div className="map-screen" style={{width:hall.screen.width*scale}}><span>SCREEN THIS WAY</span></div>
    {hall.rows.map((row,i)=>{
     const tier=display.get(row.places[0].id)!.seat
     const startsTier=i===0||hall.rows[i-1].places[0].category!==tier.category
     return <div key={row.label} className="map-section" style={{'--tier':categoryColors[tier.category]} as CSSProperties}>
      {startsTier&&<div className="map-tier">{tier.category} <span>{money(tier.price)}</span></div>}
      <div className="map-row" aria-label={'Row '+row.label}>
       <span className="map-row-label">{row.label}</span>
       {[0,1,2,3].map(section=><div className="map-block" key={section}>
        {row.places.filter(place=>place.section===section).map(place=>{
         const item=display.get(place.id)!
         const status=seatStatus(item)
         return <button type="button" key={place.id} className="map-seat" data-seat={place.id} data-state={status.toLowerCase()}
          data-filtered={item.filtered} data-best={item.score>=85&&status==='Available'&&!item.filtered}
          data-suggested={item.suggested}
          disabled={item.seat.state!=='available'||(item.filtered&&!item.selected)}
          aria-pressed={item.selected} title={seatName(item)+' · '+money(item.seat.price)+' · '+status}
          aria-label={seatName(item)+', '+money(item.seat.price)+', '+status}
          onFocus={()=>inspect(place.id)} onClick={()=>toggle(place.id)}>{place.col+1}</button>
        })}
       </div>)}
       <span className="map-row-label">{row.label}</span>
      </div>
     </div>
    })}
   </div>
  </div>
 </div>
}
