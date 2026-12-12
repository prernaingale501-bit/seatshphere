import { Sparkles } from 'lucide-react'
import { Field } from '../../components/ui'
import { money } from '../../utils/format'
import { recommendationModes,type RecommendationMode, type recommend } from './recommend'

export function BestSeatFinder({mode,count,onMode,onCount,find,suggestion,requested,select}:{
 mode:RecommendationMode;count:number;onMode:(mode:RecommendationMode)=>void;onCount:(count:number)=>void;
 find:()=>void;suggestion:ReturnType<typeof recommend>;requested:boolean;select:()=>void
}) {
 return <section className="panel seat-finder stack">
  <div className="row"><Sparkles size={22} className="gold"/><h2>Best Seat Finder</h2></div>
  <div className="seat-finder-fields">
   <Field label="Seat preference"><select value={mode} onChange={e=>onMode(e.target.value as RecommendationMode)}>
    {recommendationModes.map(value=><option key={value}>{value}</option>)}
   </select></Field>
   <Field label="Tickets"><select value={count} onChange={e=>onCount(Number(e.target.value))}>
    {Array.from({length:10},(_,i)=><option key={i}>{i+1}</option>)}
   </select></Field>
   <button type="button" className="button secondary" onClick={find}>Find Best Seats</button>
  </div>
  {requested&&(suggestion?<div className="seat-recommendation">
   <div role="status"><strong>{suggestion.group.map(seat=>seat.id).join(', ')}</strong>
    <p className="muted compact">{suggestion.group[0].row===suggestion.group.at(-1)?.row?'Adjacent seats':'Seats across two rows'} · {suggestion.score}/100 estimated · {money(suggestion.total)} before fees</p></div>
   <button type="button" className="button secondary small" onClick={select}>Select recommended seats</button>
  </div>:<p role="status" className="notice">No adjacent seats match this category and ticket count.</p>)}
 </section>
}
