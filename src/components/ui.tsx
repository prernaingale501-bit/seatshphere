import { ArrowRight, Bookmark, Star } from 'lucide-react'
import { Link } from 'react-router-dom'
import type { ReactNode } from 'react'
import type { Movie } from '../types'
import { durationLabel,money } from '../utils/format'
import { actions } from '../store'
import { useAppDispatch,useAppSelector } from '../hooks/store'
export function Heading({title,subtitle,to,action='View all'}:{title:string;subtitle?:string;to?:string;action?:string}) {
 return <header className="section-heading"><div><h2>{title}</h2>{subtitle&&<p>{subtitle}</p>}</div>{to&&<Link className="text-link" to={to}>{action}<ArrowRight size={16}/></Link>}</header>
}
export function Watch({movie}:{movie:Movie}) {
 const saved=useAppSelector(s=>s.watchlist.includes(movie.id)),dispatch=useAppDispatch()
 return <button type="button" className={'icon-button watch '+(saved?'active':'')} aria-label={(saved?'Remove ':'Save ')+movie.title} aria-pressed={saved} onClick={()=>dispatch(actions.watch(movie.id))}><Bookmark size={17} fill={saved?'currentColor':'none'}/></button>
}
export function Poster({movie,className=''}:{movie:Movie;className?:string}) {
 return <div className={'poster '+className}><img src={movie.poster} alt={movie.title+' demo artwork'} loading="lazy"/><span className="poster-name">{movie.title}</span></div>
}
export function MovieCard({movie,price,details=false}:{movie:Movie;price?:number;details?:boolean}) {
 return <article className="movie-card"><div className="movie-art"><Link to={'/movies/'+movie.id}><Poster movie={movie}/></Link><Watch movie={movie}/><span className="rating"><Star size={13} fill="currentColor"/> {movie.rating.toFixed(1)}</span></div><div className="movie-info"><Link className="movie-title" to={'/movies/'+movie.id}>{movie.title}</Link><div className="muted compact">{movie.genres.join(' · ')}</div>{details&&<div className="muted compact">{movie.languages.join(', ')} · {durationLabel(movie.duration)} · {movie.certification}<br/>Released {movie.release}</div>}<div className="movie-bottom">{movie.upcoming?<span className="muted compact">Coming soon</span>:<><span className="compact">From <strong className="gold">{price===undefined?'—':money(price)}</strong></span>{details&&<Link className="text-link" to={'/compare?movie='+movie.id}>Book tickets</Link>}</>}</div></div></article>
}
export function Empty({children}:{children:ReactNode}){return <div className="empty" role="status">{children}</div>}
export function Field({label,children}:{label:string;children:ReactNode}){return <label className="field"><span>{label}</span>{children}</label>}
export function PageTitle({title,description}:{title:string;description?:string}){return <header className="page-title"><h1>{title}</h1>{description&&<p>{description}</p>}</header>}
export function Steps({step}:{step:number}){return <ol className="steps">{['Showtime','Seats','Checkout','Ticket'].map((label,i)=><li key={label} className={i<=step?'current':''} aria-current={i===step?'step':undefined}><b>{i+1}</b>{label}</li>)}</ol>}
