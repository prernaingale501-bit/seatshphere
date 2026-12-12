import { useEffect,useMemo,useState } from 'react'
import { Heart, MapPin } from 'lucide-react'
import { Link,useParams,useSearchParams } from 'react-router-dom'
import { CinemaCard } from '../components/CatalogCards'
import { Empty,Field,Heading,PageTitle } from '../components/ui'
import { areas,cities,citySlug,localities } from '../data/mock/localities'
import { cinemaRepo,movieRepo,priceRepo,seatRepo,showRepo } from '../services/repositories'
import type { Format } from '../types'
import { dateLabel,day,money,periods,timeLabel,today } from '../utils/format'
import { useAppDispatch,useAppSelector } from '../hooks/store'
import { usePrices } from '../hooks/prices'
import { actions } from '../store'
export function Dates({date,onChange}:{date:string;onChange:(date:string)=>void}){
 return <div className="date-strip" aria-label="Show dates">{Array.from({length:7},(_,i)=>day(i)).map((d,i)=><button key={d} className={'chip '+(date===d?'active':'')} aria-pressed={date===d} onClick={()=>onChange(d)}>{i===0?'Today · ':''}{dateLabel(d)}</button>)}</div>
}
export function Cinemas(){
 const {city:stored,locality:initial,bookings}=useAppSelector(s=>s),dispatch=useAppDispatch()
 const {city:slug}=useParams(),city=cities.find(c=>citySlug(c)===slug)??stored
 const [query,setQuery]=useState(''),[operator,setOperator]=useState(''),[locality,setLocality]=useState(initial),[format,setFormat]=useState(''),[price,setPrice]=useState(''),[rating,setRating]=useState(''),[facilities,setFacilities]=useState<string[]>([]),[near,setNear]=useState(false)
 useEffect(()=>{setLocality(initial)},[initial])
 const inventory=useMemo(()=>priceRepo.compare({city,date:today},bookings),[city,bookings])
 const all=cinemaRepo.list(city)
 const filtered=all.filter(c=>(c.name+' '+c.address).toLowerCase().includes(query.toLowerCase())&&(!operator||c.operator===operator)&&(!locality||c.locality===locality)&&(!format||c.formats.includes(format as Format))&&c.rating>=Number(rating)&&facilities.every(f=>c.facilities.includes(f))).map(c=>({c,matches:inventory.filter(r=>r.cinema.id===c.id&&(!format||r.show.format===format))})).filter(({matches})=>!price||(matches[0]&&matches[0].price<=Number(price))).sort((a,b)=>near?a.c.distance-b.c.distance:0)
 return <div className="wrap page"><PageTitle title={'Cinemas in '+city} description="Explore cinema facilities, compare starting prices and pick a show."/>
 <div className="panel filter-grid"><Field label="Search cinemas or areas"><input placeholder="e.g. Andheri or INOX" value={query} onChange={e=>setQuery(e.target.value)} onBlur={()=>dispatch(actions.search(query))}/></Field><Field label="Operator"><select value={operator} onChange={e=>setOperator(e.target.value)}><option value="">All operators</option>{[...new Set(all.map(c=>c.operator))].map(o=><option key={o}>{o}</option>)}</select></Field><Field label="Locality"><select value={locality} onChange={e=>setLocality(e.target.value)}><option value="">All localities</option>{(city==='Mumbai'?localities:areas[city]).map(l=><option key={l}>{l}</option>)}</select></Field><Field label="Format"><select value={format} onChange={e=>setFormat(e.target.value)}><option value="">All formats</option>{['2D','3D','IMAX','4DX'].map(f=><option key={f}>{f}</option>)}</select></Field><Field label="Maximum ticket price"><select value={price} onChange={e=>setPrice(e.target.value)}><option value="">Any price</option>{[150,200,300,450].map(p=><option key={p} value={p}>{money(p)}</option>)}</select></Field><Field label="Minimum cinema rating"><select value={rating} onChange={e=>setRating(e.target.value)}><option value="">Any rating</option>{[4.2,4.5,4.7].map(r=><option key={r}>{r}</option>)}</select></Field><div className="wide chips">{['Recliner','Food','M-ticket','Cancellation','Wheelchair access'].map(f=><button type="button" className={'chip '+(facilities.includes(f)?'active':'')} aria-pressed={facilities.includes(f)} key={f} onClick={()=>setFacilities(facilities.includes(f)?facilities.filter(x=>x!==f):[...facilities,f])}>{f}</button>)}</div></div>
 <div className="toolbar"><span className="muted">{filtered.length} cinemas</span><button className={'chip '+(near?'active':'')} aria-pressed={near} onClick={()=>setNear(!near)}><MapPin size={14}/> Nearby first</button></div><div className="three-grid">{filtered.map(({c,matches})=><CinemaCard key={c.id} cinema={c} price={matches[0]?.price} shows={matches}/>)}{!filtered.length&&<Empty>No cinemas match these filters.</Empty>}</div></div>
}
export function CinemaDetails(){
 const {cinemaId}=useParams(),cinema=cinemaRepo.get(cinemaId??'')
 const {bookings,favorites}=useAppSelector(s=>s),dispatch=useAppDispatch()
 const [params,setParams]=useSearchParams()
 const date=params.get('date')??today
 const [language,setLanguage]=useState(''),[format,setFormat]=useState(''),[period,setPeriod]=useState(''),[movie,setMovie]=useState('')
 if(!cinema)return <div className="wrap page"><Empty>Cinema not found.</Empty></div>
 const time=periods.find(p=>p[0]===period)
 const filter={city:cinema.city,cinemaId:cinema.id,date}
 const all=showRepo.list(filter)
 const available=priceRepo.compare({...filter,language,format:format as Format,movieId:movie,from:time?.[1],to:time?.[2]},bookings)
 const movies=[...new Set(all.map(s=>s.movieId))]
 return <div className="wrap page stack"><div className="cinema-hero panel stack"><PageTitle title={cinema.name} description={cinema.address}/><div className="row"><span className="gold">★ {cinema.rating.toFixed(1)}</span><span>{cinema.operator} · {cinema.screens} screens · {cinema.distance} km</span></div><div className="chips">{[...cinema.formats,...cinema.facilities].map(f=><span key={f} className="tag">{f}</span>)}</div><div className="row"><button className="button secondary" onClick={()=>dispatch(actions.favorite(cinema.id))} aria-pressed={favorites.includes(cinema.id)}><Heart size={16} fill={favorites.includes(cinema.id)?'currentColor':'none'}/> {favorites.includes(cinema.id)?'Saved cinema':'Favourite cinema'}</button><a className="button glass" href={'https://www.google.com/maps/search/?api=1&query='+encodeURIComponent(cinema.locality+', '+cinema.city)} target="_blank" rel="noreferrer"><MapPin size={16}/> Locality directions</a></div></div>
 <section id="showtimes" className="stack"><Heading title="Showtimes"/><Dates date={date} onChange={d=>setParams({date:d})}/><div className="panel filter-grid"><Field label="Movie"><select value={movie} onChange={e=>setMovie(e.target.value)}><option value="">All movies</option>{movies.map(id=><option key={id} value={id}>{movieRepo.get(id)?.title}</option>)}</select></Field><Field label="Language"><select value={language} onChange={e=>setLanguage(e.target.value)}><option value="">All languages</option>{[...new Set(all.map(s=>s.language))].sort().map(l=><option key={l}>{l}</option>)}</select></Field><Field label="Format"><select value={format} onChange={e=>setFormat(e.target.value)}><option value="">All formats</option>{cinema.formats.map(f=><option key={f}>{f}</option>)}</select></Field><Field label="Time of day"><select value={period} onChange={e=>setPeriod(e.target.value)}><option value="">Any time</option>{periods.map(p=><option key={p[0]}>{p[0]}</option>)}</select></Field></div>
 {[...new Set(available.map(r=>r.show.movieId))].map(id=><article className="panel stack" key={id}><h3>{movieRepo.get(id)?.title}</h3><div className="showtime-list">{available.filter(r=>r.show.movieId===id).sort((a,b)=>a.show.time.localeCompare(b.show.time)).map(r=><Link key={r.show.id} className="showtime" to={'/show/'+r.show.id}><strong>{timeLabel(r.show.time)}</strong><span className="compact muted">{r.show.language} · {r.show.format}</span><span className="compact">{[...new Set(seatRepo.list(r.show,bookings).filter(s=>s.state==='available').map(s=>s.category))].join(' · ')}</span><span className="compact gold">{money(r.price)} · {r.available} seats</span><span className="text-link">Book tickets</span></Link>)}</div></article>)}{!available.length&&<Empty>No available showtimes match these filters.</Empty>}</section></div>
}
