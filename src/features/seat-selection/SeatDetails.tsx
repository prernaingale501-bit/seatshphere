import { Armchair, Eye, Sparkles } from 'lucide-react'
import type { CSSProperties } from 'react'
import { Field } from '../../components/ui'
import { money } from '../../utils/format'
import type { Category } from '../../types'
import { categories } from '../../data/mock/ticketCategories'
import type { Auditorium } from './auditorium'
import { categoryColors,seatStatus,type SeatDisplay,type SeatDisplays } from './appearance'
import { seatMetrics } from './scoring'

export function SeatLegend({recommendations}:{recommendations:boolean}) {
 return <div className="cinema-legend" aria-label="Seat legend">
  <span><i className="legend-available"/> Available</span>
  <span><i className="legend-best"/> Best view · 85+</span>
  {recommendations&&<span><i className="legend-suggested"/> Recommended block</span>}
  <span><i className="legend-selected"/> Selected</span>
  <span><i className="legend-sold"/> Sold / unavailable</span>
 </div>
}

export function SeatCategorySelector({display,value,onChange}:{display:SeatDisplays;value:Category|'';onChange:(value:Category|'')=>void}) {
 return <div className="category-strip" aria-label="Filter by seat category">
  <button type="button" className="chip" aria-pressed={!value} onClick={()=>onChange('')}>All seats</button>
  {categories.map(category=>{
   const options=[...display.values()].filter(item=>item.seat.category===category)
   const price=options.length?Math.min(...options.map(item=>item.seat.price)):undefined
   return <button type="button" key={category} className="chip" style={{'--tier':categoryColors[category]} as CSSProperties}
    aria-pressed={category===value} onClick={()=>onChange(category)}>
    <i/>{category}{price!==undefined&&<small>{money(price)}</small>}
   </button>
  })}
 </div>
}

export function SeatMeasurements({item,hall,compact=false}:{item:SeatDisplay;hall:Auditorium;compact?:boolean}) {
 const {seat}=item
 const metrics=seatMetrics(seat,hall)
 return <div className="seat-measurements">
  <div className="seat-metric-head"><div><h3>Seat {seat.id}</h3><div className="muted compact">{seat.category} · Row {seat.id[0]} · Seat {seat.col+1}</div></div>
   <div className="seat-metric-score"><strong>{metrics.score}<small>/100</small></strong><span>{metrics.quality}</span></div>
  </div>
  <dl>
   {!compact&&<><div><dt>Availability</dt><dd>{seatStatus(item)}</dd></div><div><dt>Ticket price</dt><dd>{money(seat.price)}</dd></div></>}
   <div><dt>Screen distance</dt><dd>{metrics.distance.toFixed(1)} m</dd></div>
   <div><dt>Viewing angle</dt><dd>{metrics.screenAngle.toFixed(0)}°</dd></div>
   <div><dt>Off-centre angle</dt><dd>{metrics.offCentre.toFixed(0)}°</dd></div>
   <div><dt>Screen coverage</dt><dd>{metrics.screenFill}%</dd></div>
  </dl>
  <p className="seat-metric-reason"><Sparkles size={15}/>{metrics.reason}</p>
 </div>
}

export function SeatInfoPanel({item,hall,onView,toggle}:{item:SeatDisplay|undefined;hall:Auditorium;onView:(id:string)=>void;toggle:(id:string)=>void}) {
 return <details className="panel seat-inspector" open={window.matchMedia('(min-width: 801px)').matches}>
  <summary><Armchair size={18}/> Seat information {item&&<span>{item.seat.id}</span>}</summary>
  <div className="stack">
   {item?<><SeatMeasurements item={item} hall={hall}/><p className="muted compact">Sightlines are estimated from the modelled auditorium.</p>
    <div className="chips"><button type="button" className="button secondary small" onClick={()=>onView(item.seat.id)}><Eye size={15}/> View from this seat</button>
     <button type="button" className="button secondary small" disabled={item.seat.state!=='available'||(item.filtered&&!item.selected)}
      onClick={()=>toggle(item.seat.id)}>{item.selected?'Remove seat':'Add seat'}</button></div></>
    :<p className="muted compact">Choose a seat to see its price, sightline, and view score.</p>}
  </div>
 </details>
}

export function SeatLookup({display,inspected,inspect,toggle}:{display:SeatDisplays;inspected:string;inspect:(id:string)=>void;toggle:(id:string)=>void}) {
 const item=display.get(inspected)
 return <div className="seat-lookup">
  <Field label="Find a seat by number"><select value={inspected} onChange={e=>inspect(e.target.value)}>
   <option value="">Choose a seat</option>
   {[...display.values()].map(entry=><option key={entry.seat.id} value={entry.seat.id}>{entry.seat.id} · {entry.seat.category} · {seatStatus(entry)}</option>)}
  </select></Field>
  <button className="button secondary" disabled={!item||item.seat.state!=='available'||(item.filtered&&!item.selected)} onClick={()=>toggle(inspected)}>
   {item?.selected?'Deselect seat':'Select seat'}
  </button>
 </div>
}
