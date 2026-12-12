import { CalendarDays, Clock3, Film, MapPin, Play } from 'lucide-react'
import type { RefObject } from 'react'
import { Field,Poster } from '../../components/ui'
import { TrailerPlayer,type TrailerPlaybackState } from '../../components/MovieTrailerPlayer'
import type { Cinema, Movie, Show } from '../../types'
import { dateLabel,timeLabel } from '../../utils/format'

export function ShowtimeSelector({show,movie,cinema,dates,shows,onDate,onShow,videoRef,onPlaybackChange}:{
 show:Show;movie:Movie;cinema:Cinema;dates:string[];shows:Show[];
 onDate:(date:string)=>void;onShow:(showId:string)=>void;videoRef:RefObject<HTMLVideoElement|null>;
 onPlaybackChange:(state:TrailerPlaybackState)=>void
}) {
 return <section className="panel seat-show">
  <div className="seat-show-info">
   <div className="seat-show-movie"><Poster movie={movie}/><div className="stack">
    <div><h2>{movie.title}</h2><span className="seat-show-cinema"><MapPin size={14}/>{cinema.name} · Screen {show.screen}</span></div>
    <div className="row compact muted"><span>{movie.genres.join(' · ')}</span><span>{movie.duration} min</span><span className="tag">{movie.certification}</span><span>{show.language}</span></div>
    <div className="row compact muted"><span className="row"><CalendarDays size={14}/>{dateLabel(show.date)}</span>
     <span className="row"><Clock3 size={14}/>{timeLabel(show.time)}</span><span className="tag">{show.format}</span>
    </div>
   </div></div>
   <details className="seat-trailer">
    <summary className="button secondary small"><Play size={15}/>Watch Trailer</summary>
    <div className="seat-trailer-content"><TrailerPlayer key={movie.id} movie={movie} videoRef={videoRef} onPlaybackChange={onPlaybackChange}/></div>
   </details>
  </div>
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
