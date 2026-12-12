import { useEffect,useState } from 'react'
import { ArrowRight, Grid2X2, List, Play, Star, Ticket } from 'lucide-react'
import { Link,useParams,useSearchParams } from 'react-router-dom'
import { Empty,Field,Heading,MovieCard,PageTitle,Poster,Watch } from '../components/ui'
import { Trailer } from '../components/Trailer'
import { movieRepo } from '../services/repositories'
import { reviews } from '../data/mock/reviews'
import { usePrices } from '../hooks/prices'
import { actions } from '../store'
import { useAppDispatch,useAppSelector } from '../hooks/store'
import { dateLabel,durationLabel,money,timeLabel,today } from '../utils/format'
const tabs=['Now showing','Coming soon','Trending']
const options=(key:'genres'|'languages'|'certification')=>[...new Set(movieRepo.list().flatMap(m=>m[key]))].sort()
export function Movies({releases=false,watchlist=false}:{releases?:boolean;watchlist?:boolean}){
 const [params,setParams]=useSearchParams(), dispatch=useAppDispatch()
 const saved=useAppSelector(s=>s.watchlist)
 const {moviePrices}=usePrices()
 const [filters,setFilters]=useState({genre:'',language:'',cert:'',rating:'',duration:'',release:'',sort:'popularity'}),[list,setList]=useState(false)
 const [tab,setTab]=useState(releases?'Coming soon':params.get('tab')||'Now showing')
 const q=params.get('q')??''
 const allMovies=movieRepo.list()
 const filtered=allMovies.filter(m=>(watchlist?saved.includes(m.id):tab==='Coming soon'?m.upcoming:!m.upcoming&&(tab!=='Trending'||m.popularity>=75))&&
  (m.title+' '+m.cast.join(' ')).toLowerCase().includes(q.toLowerCase())&&(!filters.genre||m.genres.includes(filters.genre))&&(!filters.language||m.languages.includes(filters.language))&&(!filters.cert||m.certification===filters.cert)&&m.rating>=Number(filters.rating)&&(!filters.duration||m.duration<=Number(filters.duration))&&(!filters.release||m.release>=filters.release)).sort((a,b)=>filters.sort==='rating'?b.rating-a.rating:filters.sort==='release'?b.release.localeCompare(a.release):b.popularity-a.popularity)
 const select=(key:'genre'|'language'|'cert'|'rating'|'duration',values:string[],label:string)=><Field label={label}><select value={filters[key]} onChange={e=>setFilters({...filters,[key]:e.target.value})}><option value="">Any</option>{values.map(v=><option key={v} value={v}>{key==='rating'?v+'+':key==='duration'?'Up to '+v+' min':v}</option>)}</select></Field>
 return <div className="wrap page"><PageTitle title={watchlist?'Your Watchlist':releases?'New Releases':'Discover Movies'} description="Explore the films, find a showtime and compare tickets."/>
 {!watchlist&&<><div className="chips" style={{marginBottom:14}}>{tabs.map(t=><button className={'chip '+(t===tab?'active':'')} key={t} onClick={()=>setTab(t)}>{t}</button>)}</div><div className="panel filter-grid"><Field label="Movie or actor"><input placeholder="Search movies or actors" value={q} onChange={e=>setParams(e.target.value?{q:e.target.value}:{},{replace:true})} onBlur={()=>dispatch(actions.search(q))}/></Field>{select('genre',options('genres'),'Genre')}{select('language',options('languages'),'Language')}{select('cert',options('certification'),'Certification')}{select('rating',['7','8','8.5','9'],'Rating')}{select('duration',['115','130','150'],'Duration')}<Field label="Released on or after"><input type="date" value={filters.release} onChange={e=>setFilters({...filters,release:e.target.value})}/></Field><Field label="Sort movies"><select value={filters.sort} onChange={e=>setFilters({...filters,sort:e.target.value})}><option value="popularity">Popularity</option><option value="rating">Rating</option><option value="release">Release date</option></select></Field></div></>}
 <div className="toolbar"><span className="muted">{filtered.length} movies</span><div className="row"><button className="icon-button" aria-label="Grid view" aria-pressed={!list} onClick={()=>setList(false)}><Grid2X2 size={18}/></button><button className="icon-button" aria-label="List view" aria-pressed={list} onClick={()=>setList(true)}><List size={18}/></button></div></div>
 <div className={list?'movie-list':'movie-grid'}>{filtered.map(m=><MovieCard key={m.id} movie={m} price={moviePrices.get(m.id)} details/>)}{!filtered.length&&<Empty>{watchlist?'Save a movie to see it here.':'No movies match these filters.'}</Empty>}</div></div>
}
export function MovieDetails(){
 const {movieId}=useParams(),movie=movieRepo.get(movieId??'')
 const dispatch=useAppDispatch(),city=useAppSelector(s=>s.city),{all,moviePrices}=usePrices()
 const [trailer,setTrailer]=useState(false),[target,setTarget]=useState('150'),[alert,setAlert]=useState(false)
 useEffect(()=>{if(movie)dispatch(actions.viewed(movie.id));setAlert(false)},[movie,dispatch])
 if(!movie)return <div className="wrap page"><Empty>Movie not found.</Empty></div>
 const cheapest=all.find(r=>r.show.movieId===movie.id)
 const similar=movieRepo.list().filter(m=>m.id!==movie.id&&m.genres.some(g=>movie.genres.includes(g))).slice(0,6)
 const days=Math.max(0,Math.round((Date.parse(movie.release)-Date.parse(today))/86400000))
 return <><section className="movie-detail-banner" style={{backgroundImage:`linear-gradient(90deg,#0b0b0d,#0b0b0d66),linear-gradient(0deg,#0b0b0d,transparent),url(${movie.banner})`}}><div className="wrap movie-detail-body"><Poster movie={movie}/><div className="stack"><span className="eyebrow">{movie.upcoming?`IN CINEMAS IN ${days} DAYS`:'NOW SHOWING'}</span><h1>{movie.title}</h1><div className="row muted compact"><span className="gold"><Star size={15} fill="currentColor"/> {movie.rating.toFixed(1)}</span>{movie.genres.join(' · ')} · {durationLabel(movie.duration)} · {movie.certification} · {movie.languages.join(', ')} · {dateLabel(movie.release)}</div><p className="details-copy">{movie.synopsis}</p><div className="row">{!movie.upcoming&&<Link className="button primary" to={'/compare?movie='+movie.id}><Ticket size={16}/> Book tickets</Link>}<button className="button glass" onClick={()=>setTrailer(true)}><Play size={16}/> Watch trailer</button><Watch movie={movie}/></div></div></div></section>
 <div className="wrap page stack">{!movie.upcoming&&<section className="panel feature-panel stack"><Heading title={'Find the Cheapest Tickets in '+city}/>{cheapest?<><div className="row"><strong className="price-big">{money(cheapest.price)}</strong><div><strong>{cheapest.cinema.name}</strong><p className="muted">{cheapest.cinema.locality} · {dateLabel(cheapest.show.date)} · {timeLabel(cheapest.show.time)} · {cheapest.category}</p></div></div><div className="row"><Link className="button primary" to={'/show/'+cheapest.show.id}>Book cheapest show</Link><Link className="button secondary" to={'/compare?movie='+movie.id}>Compare all cinemas <ArrowRight size={16}/></Link></div></>:<Empty>No available tickets today.</Empty>}</section>}
 <section className="panel stack"><h2>Cast & crew</h2><div className="chips">{movie.cast.map(name=><span key={name} className="chip">{name}</span>)}<span className="tag">Director · {movie.director}</span></div></section>
 {!movie.upcoming&&<section className="panel stack"><h2>Reviews</h2><div className="three-grid">{reviews.map(r=><blockquote className="stack" key={r.name}><b>{r.name} · <span className="gold">{r.rating}/10</span></b><p className="muted">{r.text}</p></blockquote>)}</div></section>}
 <form className="panel stack" onSubmit={e=>{e.preventDefault();dispatch(actions.alert({id:crypto.randomUUID(),movieId:movie.id,target:Number(target),created:new Date().toISOString()}));setAlert(true)}}><h2>Price drop alert</h2><p className="muted">The alert is stored locally; demo status is visible in your profile. No email or SMS is sent.</p><div className="row"><Field label="Target price (₹)"><input type="number" min="1" required value={target} onChange={e=>setTarget(e.target.value)}/></Field><button className="button secondary">Save price alert</button></div>{alert&&<p role="status" className="success">Price alert saved.</p>}</form>
 <section><Heading title="Similar Movies"/><div className="movie-grid">{similar.map(m=><MovieCard key={m.id} movie={m} price={moviePrices.get(m.id)}/>)}</div></section></div>{trailer&&<Trailer movie={movie} close={()=>setTrailer(false)}/>}</>
}
