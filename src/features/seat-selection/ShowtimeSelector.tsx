import { CalendarDays, Clock3, Film, MapPin } from 'lucide-react'
import { Field,Poster } from '../../components/ui'
import type { Cinema, Movie, Show } from '../../types'
import { dateLabel,timeLabel } from '../../utils/format'

export function ShowtimeSelector({show,movie,cinema,dates,shows,onDate,onShow}:{
 show:Show;movie:Movie;cinema:Cinema;dates:string[];shows:Show[];
 onDate:(date:string)=>void;onShow:(showId:string)=>void
}) {
 return <section className="panel seat-show">
  <div className="seat-show-movie"><Poster movie={movie}/><div className="stack">
   <div><h2>{movie.title}</h2><span className="seat-show-cinema"><MapPin size={14}/>{cinema.name}</span></div>
   <div className="row compact muted"><span className="row"><CalendarDays size={14}/>{dateLabel(show.date)}</span>
    <span className="row"><Clock3 size={14}/>{timeLabel(show.time)}</span>
    <span className="row"><Film size={14}/>Screen {show.screen}</span>
    <span className="tag">{show.format}</span><span>{show.language}</span>
   </div>
  </div></div>
  <div className="seat-show-fields">
   <Field label="Show date"><select value={show.date} onChange={e=>onDate(e.target.value)}>
    {dates.map(date=><option key={date} value={date}>{dateLabel(date)}</option>)}
   </select></Field>
   <Field label="Showtime"><select value={show.id} onChange={e=>onShow(e.target.value)}>
    {shows.map(option=><option key={option.id} value={option.id}>{timeLabel(option.time)} · {option.format} · {option.language}</option>)}
   </select></Field>
  </div>
 </section>
}
