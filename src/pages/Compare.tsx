import { useLayoutEffect,useMemo,useRef,useState } from 'react'
import { Link,useSearchParams } from 'react-router-dom'
import { ArrowRight, MapPin, Star, Ticket } from 'lucide-react'
import { Bar,BarChart,CartesianGrid,ResponsiveContainer,Tooltip,XAxis,YAxis } from 'recharts'
import { Empty,Field,PageTitle } from '../components/ui'
import { Dates } from './Cinemas'
import { areas,cities,localities } from '../data/mock/localities'
import { categories,categoryFromValue } from '../data/mock/ticketCategories'
import { movieRepo,priceRepo } from '../services/repositories'
import { useAppSelector } from '../hooks/store'
import { dateLabel,day,money,periods,timeLabel,today } from '../utils/format'
import type { Category,City,Format } from '../types'
import type { PriceResult } from '../services/api/contracts'
export function Compare(){
 const {city:defaultCity,bookings}=useAppSelector(s=>s),[params,setParams]=useSearchParams()
 const movies=movieRepo.list().filter(m=>!m.upcoming)
 const city=cities.find(c=>c===params.get('city'))??defaultCity
 const movie=movies.find(m=>m.id===params.get('movie'))??movies[0]
 const date=params.get('date')??today
 const locality=params.get('locality')??'',language=params.get('language')??'',format=params.get('format')??'',category=categoryFromValue(params.get('category'))??'',sort=params.get('sort')??'price'
 const time=periods.find(p=>p[0]===params.get('period'))
 const latestParams=useRef(params)
 useLayoutEffect(()=>{latestParams.current=params},[params])
 const [limit,setLimit]=useState(12),[group,setGroup]=useState('date')
 const set=(key:string,value:string)=>{const next=new URLSearchParams(latestParams.current);if(value)next.set(key,value);else next.delete(key);if(key==='movie')next.delete('language');if(key==='city')next.delete('locality');latestParams.current=next;setParams(next);setLimit(12)}
 const filter=useMemo(()=>({city,movieId:movie.id,date,locality,language,format:format as Format,category:category as Category,from:time?.[1],to:time?.[2]}),[city,movie.id,date,locality,language,format,category,time])
 const results=useMemo(()=>priceRepo.compare(filter,bookings),[filter,bookings])
 const cheapest=results[0]
 const sorted=[...results].sort((a,b)=>sort==='rating'?b.cinema.rating-a.cinema.rating:sort==='distance'?a.cinema.distance-b.cinema.distance:sort==='time'?a.show.time.localeCompare(b.show.time):sort==='value'?b.value-a.value:0)
 const bestValue=[...results].sort((a,b)=>b.value-a.value)[0]
 const bestRated=[...results].sort((a,b)=>b.cinema.rating-a.cinema.rating)[0]
 const groups=useMemo(()=>{
  if(group==='date')return Array.from({length:7},(_,i)=>{const date=day(i);return {label:dateLabel(date),price:priceRepo.compare({...filter,date},bookings)[0]?.price??null}})
  const grouped=new Map<string,number>()
  for(const r of results){const label=group==='operator'?r.cinema.operator:group==='locality'?r.cinema.locality:r.show.format;if(!grouped.has(label))grouped.set(label,r.price)}
  return [...grouped].map(([label,price])=>({label,price}))
 },[group,results,filter,bookings])
 const categoryPrices=useMemo(()=>categories.map(category=>({category,result:priceRepo.compare({...filter,category},bookings)[0]})),[filter,bookings])
 const select=(label:string,key:string,value:string,options:readonly string[],empty:string)=><Field label={label}><select value={value} onChange={e=>set(key,e.target.value)}>{empty&&<option value="">{empty}</option>}{options.map(o=><option key={o}>{o}</option>)}</select></Field>
 const bookingLink=(r:PriceResult)=>'/show/'+r.show.id+(category?'?category='+encodeURIComponent(category):'')
 return <div className="wrap page"><div className="eyebrow"><Ticket size={16}/> CITY-WIDE PRICE COMPARISON</div><PageTitle title="Compare Ticket Prices" description={city==='Mumbai'?'Compare available showtimes across Mumbai, Thane and Navi Mumbai.':'Compare available showtimes across '+city+'.'}/>
 <div className="panel filter-grid">{select('City','city',city,cities,'')}{select('Locality','locality',locality,city==='Mumbai'?localities:areas[city],'All localities')}<Field label="Movie"><select value={movie.id} onChange={e=>set('movie',e.target.value)}>{movies.map(m=><option key={m.id} value={m.id}>{m.title}</option>)}</select></Field><Field label="Date"><input type="date" min={today} max={day(6)} value={date} onChange={e=>set('date',e.target.value)}/></Field>{select('Language','language',language,movie.languages,'All languages')}{select('Format','format',format,['2D','3D','IMAX','4DX'],'All formats')}{select('Showtime range','period',time?.[0]??'',periods.map(p=>p[0]),'Any time')}{select('Ticket category','category',category,categories,'All categories')}</div>
 <Dates date={date} onChange={value=>set('date',value)}/>
 {cheapest&&<section className="panel feature-panel stack"><div className="row spaced"><div><span className="eyebrow">LOWEST PRICE IN {city.toUpperCase()}</span><div className="row"><strong className="price-big">{money(cheapest.price)}</strong><div><strong>{cheapest.cinema.name}</strong><p className="muted compact">{cheapest.cinema.locality} · {cheapest.cinema.distance} km · ★ {cheapest.cinema.rating.toFixed(1)}</p><p className="muted compact">{timeLabel(cheapest.show.time)} · {cheapest.show.format} · {cheapest.category} · {cheapest.available} seats available</p></div></div></div><Link className="button primary" to={bookingLink(cheapest)}>Book cheapest show <ArrowRight size={16}/></Link></div><div className="compact muted">Best value · {bestValue?.cinema.name} &nbsp; | &nbsp; Best rated · {bestRated?.cinema.name} ({bestRated?.cinema.rating.toFixed(1)})</div></section>}
 <div className="toolbar"><span role="status" className="muted">{new Set(results.map(r=>r.cinema.id)).size} cinemas · {results.length} eligible showtimes</span><Field label="Sort results"><select value={sort} onChange={e=>set('sort',e.target.value)}><option value="price">Lowest price first</option><option value="rating">Highest rating</option><option value="distance">Nearest cinema</option><option value="time">Earliest show</option><option value="value">Best overall value</option></select></Field></div>
 <div className="compare-results">{sorted.slice(0,limit).map(r=><article className={'panel compare-row '+(r===cheapest?'best':'')} key={r.show.id}><div><Link className="movie-title" to={'/cinema/'+r.cinema.id+'?date='+date}>{r.cinema.name}</Link><div className="muted compact row"><MapPin size={13}/>{r.cinema.locality} · {r.cinema.distance} km</div><span className="compact muted">{r.cinema.operator} · <Star size={12} className="inline gold"/> {r.cinema.rating.toFixed(1)}</span></div><div><strong>{timeLabel(r.show.time)}</strong><div className="muted compact">{r.show.language} · {r.show.format}</div></div><div><strong className="gold">{money(r.price)}</strong><div className="muted compact">{r.category} · {r.available} seats</div>{r===cheapest&&<span className="tag">Lowest Price in {city}</span>}</div><div className="chips">{r.cinema.facilities.map(f=><span key={f} className="tag">{f}</span>)}</div><Link className="button secondary small" to={bookingLink(r)}>Book now</Link></article>)}{!results.length&&<Empty>No available seats match these filters. Try changing the date, language or format.</Empty>}</div>
 {limit<results.length&&<div className="toolbar"><button className="button secondary" onClick={()=>setLimit(limit+24)}>Show more showtimes</button></div>}
 <section className="panel stack" style={{marginTop:20}}><h2>Compare across dates and cinemas</h2><div className="chips">{['date','operator','locality','format'].map(key=><button className={'chip '+(group===key?'active':'')} key={key} onClick={()=>setGroup(key)}>By {key}</button>)}</div>{groups.some(g=>g.price!==null)?<><div style={{width:'100%',height:220}}><ResponsiveContainer width="100%" height="100%"><BarChart data={groups}><CartesianGrid vertical={false} stroke="#343438"/><XAxis dataKey="label" stroke="#a5a5aa" fontSize={11}/><YAxis stroke="#a5a5aa" fontSize={11} tickFormatter={money}/><Tooltip formatter={value=>money(Number(value))} contentStyle={{background:'#151518',borderColor:'#343438'}}/><Bar dataKey="price" name="Lowest price" fill="#e5ad46" radius={[4,4,0,0]}/></BarChart></ResponsiveContainer></div><details><summary className="compact muted">View chart values</summary><div className="chips">{groups.map(g=><span key={g.label} className="tag">{g.label} · {g.price===null?'Unavailable':money(g.price)}</span>)}</div></details></>:<Empty>No prices available for this comparison.</Empty>}<h3>Lowest price by ticket category</h3><div className="chips">{categoryPrices.map(({category,result})=><button key={category} className="chip" onClick={()=>set('category',category)}>{category} · {result?money(result.price):'Unavailable'}</button>)}</div></section></div>
}
