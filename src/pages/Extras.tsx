import { useState } from 'react'
import { useForm } from 'react-hook-form'
import { z } from 'zod'
import { Link,useNavigate,useParams } from 'react-router-dom'
import { Empty,Field,Heading,MovieCard,PageTitle } from '../components/ui'
import { CinemaCard } from '../components/CatalogCards'
import { cinemaRepo,movieRepo,priceRepo,seatRepo } from '../services/repositories'
import { useAppDispatch,useAppSelector } from '../hooks/store'
import { usePrices } from '../hooks/prices'
import { demoUser } from '../data/mock/users'
import { notifications } from '../data/mock/notifications'
import { offers } from '../data/mock/offers'
import { actions } from '../store'
import { recommend } from '../features/seat-selection/recommend'
import { auditoriumFor } from '../features/seat-selection/auditorium'
import { day,money,timeLabel,today } from '../utils/format'
import { Dates } from './Cinemas'
const movies=movieRepo.list()
export function Offers(){
 const {code}=useParams(),offer=offers.find(o=>o.code===code)
 const draft=useAppSelector(s=>s.draft)
 const [copied,setCopied]=useState('')
 const copy=async(value:string)=>{try{await navigator.clipboard.writeText(value);setCopied(value+' copied.')}catch{setCopied('Coupon code: '+value)}}
 if(code&&!offer)return <div className="wrap page"><Empty>Offer not found. <Link className="text-link" to="/offers">View offers</Link></Empty></div>
 return <div className="wrap page"><PageTitle title={offer?.title??'Movie Offers'} description={offer?.description??'Find a demo coupon for your next cinema visit.'}/><div className={offer?'stack narrow':'deal-grid'}>{(offer?[offer]:offers).map(o=><article key={o.code} className="panel offer-card"><span className="eyebrow">{o.kind}</span><h3>{o.title}</h3><p className="muted">{o.description}</p><span className="coupon">{o.code}</span><div className="row"><button className="button secondary small" onClick={()=>copy(o.code)}>Copy code</button>{offer?<Link className="button primary small" to={draft?'/checkout?coupon='+o.code:'/compare'}>{draft?'Use at checkout':'Find a show'}</Link>:<Link className="text-link" to={'/offers/'+o.code}>Offer details</Link>}</div></article>)}</div>{copied&&<p className="notice" role="status">{copied}</p>}</div>
}
const authSchema=z.object({name:z.string().trim().min(2),email:z.email()})
export function Auth({registering=false}:{registering?:boolean}){
 const {register,handleSubmit,formState:{errors},setError}=useForm<{name:string;email:string}>({defaultValues:{name:'',email:''}})
 const navigate=useNavigate(),dispatch=useAppDispatch()
 function submit(values:{name:string;email:string}){
  const parsed=authSchema.safeParse({name:registering?values.name:'Demo Guest',email:values.email.trim()})
  if(!parsed.success){for(const issue of parsed.error.issues)setError(issue.path[0] as 'name'|'email',{message:issue.path[0]==='email'?'Enter a valid email address.':'Enter at least two characters.'});return}
  const name=registering?parsed.data.name:parsed.data.email.split('@')[0]
  dispatch(actions.user({...demoUser,...parsed.data,name}));navigate('/profile')
 }
 return <div className="wrap page narrow"><PageTitle title={registering?'Create a Demo Account':'Welcome Back'} description="Use a demo profile to save preferences and revisit your tickets."/><form className="panel stack" onSubmit={handleSubmit(submit)} noValidate>{registering&&<Field label="Display name"><input {...register('name')} autoComplete="nickname"/>{errors.name&&<span className="error">{errors.name.message}</span>}</Field>}<Field label="Demo email"><input {...register('email')} type="email" placeholder="guest@example.test" autoComplete="email"/>{errors.email&&<span className="error">{errors.email.message}</span>}</Field><div className="row"><button className="button primary">{registering?'Create demo profile':'Log in'}</button><button type="button" className="button secondary" onClick={()=>{dispatch(actions.user(demoUser));navigate('/profile')}}>Continue as demo guest</button></div><Link className="text-link" to={registering?'/login':'/register'}>{registering?'Already have a demo profile? Log in':'Create an account'}</Link></form></div>
}
export function Profile(){
 const state=useAppSelector(s=>s),{user,viewed,searches,favorites,alerts}=state,{moviePrices,cinemaPrices}=usePrices(),dispatch=useAppDispatch(),navigate=useNavigate()
 const [notice,setNotice]=useState('')
 if(!user)return <div className="wrap page"><PageTitle title="Your Profile"/><Empty><Link className="text-link" to="/login">Log in to edit your demo profile</Link></Empty></div>
 const referral='SEAT-'+user.name.replace(/[^a-z0-9]/gi,'').toUpperCase().slice(0,10)
 return <div className="wrap page stack"><PageTitle title={'Hi, '+user.name} description={user.email}/><div className="row"><Link className="button primary" to="/my-bookings">Booking history</Link><Link className="button secondary" to="/watchlist">Watchlist</Link><button className="chip" onClick={()=>{dispatch(actions.user(null));navigate('/login')}}>Log out</button></div>
 <form className="panel stack" onSubmit={e=>{e.preventDefault();const form=new FormData(e.currentTarget);dispatch(actions.user({...user,language:String(form.get('language')),genre:String(form.get('genre'))}));setNotice('Preferences saved.')}}><h2>Movie preferences</h2><div className="row"><Field label="Preferred language"><select name="language" defaultValue={user.language}>{['English','Hindi','Marathi','Tamil'].map(l=><option key={l}>{l}</option>)}</select></Field><Field label="Preferred genre"><select name="genre" defaultValue={user.genre}>{[...new Set(movies.flatMap(m=>m.genres))].sort().map(g=><option key={g}>{g}</option>)}</select></Field><button className="button secondary">Save preferences</button></div></form>
 <section className="panel stack"><h2>Notifications</h2>{notifications.map(n=><p key={n} className="muted compact">{n}</p>)}{alerts.map(a=>{const p=moviePrices.get(a.movieId);return <Link className="text-link" key={a.movieId} to={'/compare?movie='+a.movieId}>{movieRepo.get(a.movieId)?.title} · Target {money(a.target)} · {p===undefined?'No show today':p<=a.target?'Target reached at '+money(p):'Today from '+money(p)}</Link>})}</section>
 <section className="panel stack"><h2>Referral simulation</h2><div className="row"><span className="coupon">{referral}</span><button className="button secondary small" onClick={async()=>{try{await navigator.clipboard.writeText(referral);setNotice('Referral code copied.')}catch{setNotice('Referral code: '+referral)}}}>Copy referral code</button></div>{notice&&<p className="success" role="status">{notice}</p>}</section>
 <section><Heading title="Favourite cinemas"/><div className="three-grid">{cinemaRepo.list().filter(c=>favorites.includes(c.id)).map(c=><CinemaCard key={c.id} cinema={c} price={cinemaPrices.get(c.id)}/>)}{!favorites.length&&<Empty>Save a cinema from its details page.</Empty>}</div></section>
 <section><Heading title="Recently viewed movies"/><div className="movie-grid">{viewed.map(id=>movieRepo.get(id)).filter(m=>m!==undefined).map(m=><MovieCard key={m.id} movie={m} price={moviePrices.get(m.id)}/>)}{!viewed.length&&<Empty>Your recently viewed movies will appear here.</Empty>}</div></section>
 <section><Heading title="Recent searches"/><div className="chips">{searches.map(q=><Link key={q} className="chip" to={'/movies?q='+encodeURIComponent(q)}>{q}</Link>)}{!searches.length&&<span className="muted">No recent searches.</span>}</div></section></div>
}
const moods:Record<string,string[]>={'On the edge':['Action','Thriller','Crime'],'Feel-good':['Comedy','Family','Romance'],'Far away':['Sci-fi','Adventure','Fantasy'],'Something thoughtful':['Drama','Mystery']}
export function Assistant(){
 const {user,watchlist}=useAppSelector(s=>s),{moviePrices}=usePrices()
 const [mood,setMood]=useState('Far away')
 const interests=watchlist.flatMap(id=>movieRepo.get(id)?.genres??[])
 const score=(m:typeof movies[number])=>m.rating+(m.genres.some(g=>moods[mood].includes(g))?4:0)+(user&&m.languages.includes(user.language)?1:0)+(m.genres.includes(user?.genre??'')?1:0)+m.genres.filter(g=>interests.includes(g)).length*.35
 const recommendations=movies.filter(m=>!m.upcoming&&m.genres.some(g=>moods[mood].includes(g))).sort((a,b)=>score(b)-score(a)).slice(0,6)
 return <div className="wrap page stack"><PageTitle title="Find Your Next Movie" description="Local recommendations based on your mood, preferences and watchlist."/><div className="panel stack"><h2>What are you in the mood for?</h2><div className="chips">{Object.keys(moods).map(key=><button className={'chip '+(key===mood?'active':'')} key={key} onClick={()=>setMood(key)}>{key}</button>)}</div></div><div className="movie-grid">{recommendations.map(m=><MovieCard key={m.id} movie={m} price={moviePrices.get(m.id)} details/>)}</div></div>
}
export function GroupPlanner(){
 const {city,bookings}=useAppSelector(s=>s)
 const [movie,setMovie]=useState(movies[0].id),[date,setDate]=useState(day(0)),[count,setCount]=useState(4),[budget,setBudget]=useState(1200),[mode,setMode]=useState('Best group seats'),[submitted,setSubmitted]=useState(false)
 const plans=submitted?priceRepo.compare({city,movieId:movie,date},bookings).flatMap(r=>{const match=recommend(seatRepo.list(r.show,bookings),count,mode,auditoriumFor(r.show));return match&&match.total<=budget?[{r,match}]:[]}).sort((a,b)=>b.match.weight-a.match.weight).slice(0,6):[]
 return <div className="wrap page stack"><PageTitle title="Group Booking Planner" description="Find shows with adjacent seats inside your ticket budget."/><form className="panel stack" onChange={()=>setSubmitted(false)} onSubmit={e=>{e.preventDefault();setSubmitted(true)}}><Dates date={date} onChange={d=>{setDate(d);setSubmitted(false)}}/><div className="filter-grid"><Field label="Movie"><select value={movie} onChange={e=>setMovie(e.target.value)}>{movies.filter(m=>!m.upcoming).map(m=><option key={m.id} value={m.id}>{m.title}</option>)}</select></Field><Field label="Tickets"><input type="number" min="1" max="10" required value={count} onChange={e=>setCount(Number(e.target.value))}/></Field><Field label="Ticket budget (₹)"><input type="number" min="1" required value={budget} onChange={e=>setBudget(Number(e.target.value))}/></Field><Field label="Group type"><select value={mode} onChange={e=>{setMode(e.target.value);if(e.target.value==='Best couple seats')setCount(2)}}>{['Best group seats','Best couple seats','Best family seats'].map(x=><option key={x}>{x}</option>)}</select></Field></div><button className="button primary">Find group showtimes</button></form>{submitted&&<div className="three-grid">{plans.map(({r,match})=><article className="panel stack" key={r.show.id}><h3>{r.cinema.name}</h3><p className="muted">{timeLabel(r.show.time)} · {r.show.language} · {r.show.format}</p><p className="gold">{match.group.map(s=>s.id).join(', ')} · {money(match.total)}</p><p className="muted compact">Estimated demo score: {match.score}/100</p><Link className="button secondary" to={`/show/${r.show.id}/seats?count=${count}&mode=${encodeURIComponent(mode)}`}>Open seat map</Link></article>)}{!plans.length&&<Empty>No adjacent seats fit this budget for the selected day.</Empty>}</div>}</div>
}
export function About(){return <div className="wrap page narrow stack"><PageTitle title="About SeatSphere" description="Discover. Compare. Book. Enjoy."/><div className="panel stack"><h2>Movie nights across Mumbai</h2><p>Compare demo showtimes and ticket prices across Mumbai, Thane and Navi Mumbai. Choose your seats and finish a simulated checkout to generate a digital ticket.</p><h2>Accessibility information</h2><p>Use the wheelchair-access filter in cinema discovery to find demo venues with accessible facilities. The seat map identifies each seat by number, category, price and availability.</p><Link className="text-link" to="/cinemas">Explore cinemas</Link></div></div>}
export function Contact(){
 const dispatch=useAppDispatch(),[sent,setSent]=useState(false)
 return <div className="wrap page narrow"><PageTitle title="Contact & Feedback" description="Feedback is saved to this demo browser."/><form className="panel stack" onSubmit={e=>{e.preventDefault();const form=new FormData(e.currentTarget);const message=String(form.get('message')).trim();if(message.length<10)return;dispatch(actions.feedback(message));e.currentTarget.reset();setSent(true)}}><Field label="Your feedback"><textarea name="message" required minLength={10} maxLength={1000} rows={6} onChange={()=>setSent(false)}/></Field><button className="button primary">Save feedback</button>{sent&&<p className="success" role="status">Feedback saved.</p>}</form></div>
}
export const currentDemoDate=today
