import { ArrowUpRight, Clapperboard, MapPin, Star, Ticket } from 'lucide-react'
import { Link } from 'react-router-dom'
import type { Cinema,Movie } from '../types'
import type { PriceResult } from '../services/api/contracts'
import { money,timeLabel } from '../utils/format'
import { Poster } from './ui'
import { movieRepo } from '../services/repositories'
export function DealCard({result,movie,checked}:{result:PriceResult;movie:Movie;checked:number}){
 const {show,cinema,price}=result
 return <article className="deal-card"><div className="deal-main"><Link to={'/movies/'+movie.id}><Poster movie={movie}/></Link><div><Link className="movie-title" to={'/movies/'+movie.id}>{movie.title}</Link><div className="deal-price">{money(price)}</div><p>{cinema.name}</p><p className="muted compact"><MapPin size={12}/> {cinema.locality} · {timeLabel(show.time)}</p></div></div><div className="deal-foot"><span><Ticket size={12}/> {checked} cinemas checked</span><Link className="text-link" to={'/compare?movie='+movie.id}>View all prices <ArrowUpRight size={13}/></Link></div><Link className="button secondary small" to={'/show/'+show.id}>Book now</Link></article>
}
export function CinemaCard({cinema,price,shows=[]}:{cinema:Cinema;price?:number;shows?:PriceResult[]}){
 const playing=[...new Set(shows.map(r=>r.show.movieId))]
 return <article className="panel cinema-card"><div className="cinema-symbol"><Clapperboard size={22}/></div><div className="cinema-card-title"><Link className="movie-title" to={'/cinema/'+cinema.id}>{cinema.name}</Link><span className="gold compact"><Star size={13} fill="currentColor"/> {cinema.rating.toFixed(1)}</span></div><p className="muted compact">{cinema.address}</p><p className="muted compact">{cinema.distance} km · {cinema.screens} screens</p><div className="chips">{[...cinema.formats,...cinema.facilities].map(f=><span className="tag" key={f}>{f}</span>)}</div>{shows.length>0&&<div className="stack cinema-preview"><p className="compact muted">{playing.length} movies · {shows.length} available shows</p>{playing.slice(0,2).map(id=><div key={id} className="row"><Link className="compact" to={'/movies/'+id}>{movieRepo.get(id)?.title}</Link>{shows.filter(r=>r.show.movieId===id).sort((a,b)=>a.show.time.localeCompare(b.show.time)).slice(0,3).map(r=><Link className="tag" key={r.show.id} to={'/show/'+r.show.id}>{timeLabel(r.show.time)}</Link>)}</div>)}</div>}<div className="card-actions"><strong className="gold">{price===undefined?'No available shows':'From '+money(price)}</strong><Link className="text-link" to={'/cinema/'+cinema.id}>View details <ArrowUpRight size={14}/></Link>{shows.length>0&&<Link className="button secondary small" to={'/cinema/'+cinema.id+'#showtimes'}>Book tickets</Link>}</div></article>
}
