import { X } from 'lucide-react'
import type { Movie } from '../types'
import { TrailerPlayer } from './MovieTrailerPlayer'

export function Trailer({movie,close}:{movie:Movie;close:()=>void}){
 return <div className="overlay" onClick={close}>
  <section className="dialog panel trailer" role="dialog" aria-modal="true" aria-label={movie.title+' trailer'} onClick={event=>event.stopPropagation()}>
   <button className="icon-button close" aria-label="Close trailer" onClick={close}><X size={20}/></button>
   <h2>{movie.title} · Trailer</h2>
   <TrailerPlayer movie={movie}/>
  </section>
 </div>
}
