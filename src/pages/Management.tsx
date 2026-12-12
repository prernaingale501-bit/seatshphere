import { useState, type FormEvent } from 'react'
import { Link } from 'react-router-dom'
import { Empty,Field,PageTitle } from '../components/ui'
import { cities } from '../data/mock/localities'
import { cinemaRepo,movieRepo,notificationRepo,seatRepo,showRepo } from '../services/repositories'
import { useAppDispatch,useAppSelector } from '../hooks/store'
import { actions } from '../store'
import { day,money,today } from '../utils/format'
import type { Cinema,City,Format,Movie,PartnerApplication,Show } from '../types'

const formats:Format[]=['2D','3D','IMAX','4DX']
const id=(prefix:string)=>`${prefix}-${crypto.randomUUID().slice(0,8)}`

export function PartnerRegistration(){
 const dispatch=useAppDispatch(),applications=useAppSelector(s=>s.partners)
 const [sent,setSent]=useState('')
 function submit(event:FormEvent<HTMLFormElement>){
  event.preventDefault()
  const form=new FormData(event.currentTarget)
  const application:PartnerApplication={
   id:id('partner'),cinemaName:String(form.get('cinemaName')).trim(),contactName:String(form.get('contactName')).trim(),
   email:String(form.get('email')).trim().toLowerCase(),city:form.get('city') as City,locality:String(form.get('locality')),
   address:String(form.get('address')).trim(),screens:Number(form.get('screens')),status:'pending',created:new Date().toISOString(),
  }
  dispatch(actions.partner(application));setSent(application.id);event.currentTarget.reset()
 }
 return <div className="wrap page narrow stack"><PageTitle title="Cinema partner registration" description="Submit your venue for demo review. Approval creates a partner venue in this browser only."/>
  <p className="notice">Demo workflow only. Partner approval and access are not secure authentication; a production service must verify business identity and enforce permissions on the server.</p>
  {sent&&<p className="success" role="status">Application {sent} submitted for admin review.</p>}
  <form className="panel stack" onSubmit={submit}><Field label="Cinema name"><input name="cinemaName" required minLength={2} maxLength={100}/></Field><Field label="Contact name"><input name="contactName" required minLength={2} maxLength={80}/></Field><Field label="Contact email"><input name="email" type="email" required/></Field>
   <div className="filter-grid"><Field label="City"><select name="city" defaultValue="Mumbai">{cities.map(c=><option key={c}>{c}</option>)}</select></Field><Field label="Locality"><input name="locality" required maxLength={80}/></Field><Field label="Screens"><input name="screens" type="number" min="1" max="100" defaultValue="3" required/></Field></div>
   <Field label="Venue address"><textarea name="address" required minLength={8} maxLength={250} rows={3}/></Field><button className="button primary">Submit partner application</button>
  </form>
  {applications.filter(a=>a.id===sent).map(a=><p className="muted compact" key={a.id}>Application status: {a.status}</p>)}
  <Link className="text-link" to="/partner/dashboard">Open partner dashboard</Link>
 </div>
}

export function PartnerDashboard(){
 const {partners,managedShows,bookings,user}=useAppSelector(s=>s)
 const dispatch=useAppDispatch(),[message,setMessage]=useState('')
 const application=partners.find(p=>p.email===user?.email&&p.status==='approved')
 const cinema=application?.cinemaId?cinemaRepo.get(application.cinemaId):undefined
 const ownShows=managedShows.filter(s=>s.cinemaId===cinema?.id)
 function addShow(event:FormEvent<HTMLFormElement>){
  event.preventDefault()
  if(!application?.cinemaId)return
  const form=new FormData(event.currentTarget),movieId=String(form.get('movieId')),movie=movieRepo.get(movieId)
  if(!movie){setMessage('Choose an available movie.');return}
  const show:Show={id:id('partner-show'),movieId,cinemaId:application.cinemaId,date:String(form.get('date')),time:String(form.get('time')),language:movie.languages[0],format:form.get('format') as Format,screen:Number(form.get('screen')),base:Number(form.get('base')),seed:Math.floor(Math.random()*10000)}
  dispatch(actions.managedShow(show));event.currentTarget.reset();setMessage('Demo showtime added to your venue.')
 }
 if(!user)return <div className="wrap page narrow"><PageTitle title="Partner dashboard"/><Empty><Link className="text-link" to="/login">Sign in with the partner contact email</Link></Empty></div>
 if(!application)return <div className="wrap page narrow stack"><PageTitle title="Partner dashboard" description="Dashboard access is available after admin approval."/><p className="notice">Signed in as {user.email}. Apply with this email or wait for admin approval.</p><Link className="button primary" to="/partner/register">Register a cinema</Link>{partners.filter(p=>p.email===user.email).map(p=><p className="muted" key={p.id}>{p.cinemaName} · application {p.status}</p>)}</div>
 const venueBookings=bookings.filter(b=>b.show.cinemaId===cinema?.id&&b.status!=='cancelled')
 return <div className="wrap page stack"><PageTitle title={cinema?.name??'Partner dashboard'} description="Demo operations for your approved venue."/><p className="notice">Simulated partner tools. Changes are saved in this browser, not sent to a cinema network.</p>
  <div className="three-grid"><article className="panel"><span className="eyebrow">SHOWTIMES</span><h2>{ownShows.length}</h2></article><article className="panel"><span className="eyebrow">DEMO BOOKINGS</span><h2>{venueBookings.length}</h2></article><article className="panel"><span className="eyebrow">DEMO GROSS</span><h2>{money(venueBookings.reduce((sum,b)=>sum+b.total,0))}</h2></article></div>
  <form className="panel stack" onSubmit={addShow}><h2>Add a showtime</h2><div className="filter-grid"><Field label="Movie"><select name="movieId" required>{movieRepo.list().filter(m=>!m.upcoming).map(m=><option value={m.id} key={m.id}>{m.title}</option>)}</select></Field><Field label="Date"><input name="date" type="date" min={today} required defaultValue={day(0)}/></Field><Field label="Time"><input name="time" type="time" required defaultValue="19:00"/></Field><Field label="Format"><select name="format" defaultValue={cinema?.formats[0]??'2D'}>{(cinema?.formats.length?cinema.formats:formats).map(f=><option key={f}>{f}</option>)}</select></Field><Field label="Screen"><input name="screen" type="number" min="1" max={cinema?.screens??100} defaultValue="1" required/></Field><Field label="Base price (₹)"><input name="base" type="number" min="1" max="10000" defaultValue="250" required/></Field></div><button className="button primary">Add showtime</button>{message&&<p className="success" role="status">{message}</p>}</form>
  <section className="stack"><h2>Show and seat inventory</h2>{ownShows.map(show=><InventoryShow key={show.id} show={show} editable/>)}{!ownShows.length&&<Empty>No showtimes yet. Add one above.</Empty>}</section>
  <Link className="text-link" to="/contact">Contact SeatSphere support</Link>
 </div>
}

function InventoryShow({show,editable=false}:{show:Show;editable?:boolean}){
 const dispatch=useAppDispatch(),[seatId,setSeatId]=useState('')
 const movie=movieRepo.get(show.movieId),cinema=cinemaRepo.get(show.cinemaId)
 const seats=seatRepo.list(show),available=seats.filter(s=>s.state==='available').length
 return <details className="panel"><summary className="row spaced"><span><strong>{movie?.title??show.movieId}</strong> · {cinema?.name??show.cinemaId}</span><span className="muted compact">{show.date} {show.time} · {available}/{seats.length} available</span></summary>
  {editable&&<div className="row" style={{marginTop:12}}><Field label="Seat ID"><select value={seatId} onChange={e=>setSeatId(e.target.value)}><option value="">Choose seat</option>{seats.filter(s=>s.state!=='booked').map(s=><option key={s.id} value={s.id}>{s.id} · {s.state}</option>)}</select></Field><button className="button secondary small" disabled={!seatId} onClick={()=>{const seat=seats.find(s=>s.id===seatId);if(seat)dispatch(actions.seatOverride({showId:show.id,seatId,state:seat.state==='unavailable'?'available':'unavailable'}));setSeatId('')}}>Toggle seat availability</button></div>}
  <div className="chips" style={{marginTop:10}}>{seats.map(s=><span className="tag" key={s.id}>{s.id} · {s.category} · {s.state}</span>)}</div>
 </details>
}

export function AdminDashboard(){
 const state=useAppSelector(s=>s),dispatch=useAppDispatch()
 const [tab,setTab]=useState('Overview'),[notice,setNotice]=useState('')
 const [user,setUser]=useState(''),[email,setEmail]=useState('')
 const [reply,setReply]=useState<Record<string,string>>({})
 const bookings=state.bookings,activeHolds=state.holds.filter(h=>Date.parse(h.expiresAt)>Date.now())
 const gross=bookings.filter(b=>b.status!=='cancelled').reduce((n,b)=>n+b.total,0)
 const tabs=['Overview','Partners','Movies','Cinemas','Showtimes & seats','Support','Refunds','Reports']
 const activeUser=state.user?.role==='admin'
 function addMovie(e:FormEvent<HTMLFormElement>){
  e.preventDefault()
  const f=new FormData(e.currentTarget),title=String(f.get('title')).trim(),genre=String(f.get('genre')).trim()
  const trailerUrl=String(f.get('trailerUrl')??'').trim(),trailerTextureUrl=String(f.get('trailerTextureUrl')??'').trim()
  for(const value of [trailerUrl,trailerTextureUrl]){
   if(!value)continue
   try{if(new URL(value).protocol!=='https:')throw new Error()}
   catch{setNotice('Trailer URLs must be valid HTTPS links.');return}
  }
  const movie:Movie={id:title.toLowerCase().replace(/[^a-z0-9]+/g,'-')+'-'+Date.now().toString(36),title,genres:[genre],rating:0,duration:Number(f.get('duration')),languages:['English'],certification:'U/A',release:day(0),synopsis:String(f.get('synopsis')).trim(),cast:[],director:'',poster:`${import.meta.env.BASE_URL}art/poster-1.jpg`,banner:`${import.meta.env.BASE_URL}art/horizon.jpg`,popularity:0,upcoming:false,...(trailerUrl?{trailerUrl}:{}),...(trailerTextureUrl?{trailerTextureUrl}:{})}
  dispatch(actions.managedMovie(movie));e.currentTarget.reset();setNotice('Movie added to the demo catalog.')
 }
 function addCinema(e:FormEvent<HTMLFormElement>){e.preventDefault();const f=new FormData(e.currentTarget),name=String(f.get('name')).trim(),city=f.get('city') as City;const cinema:Cinema={id:name.toLowerCase().replace(/[^a-z0-9]+/g,'-')+'-'+Date.now().toString(36),name,operator:String(f.get('operator')),city,locality:String(f.get('locality')),address:String(f.get('address')),distance:0,rating:0,screens:Number(f.get('screens')),formats:[f.get('format') as Format],facilities:['Food','M-ticket','Cancellation']};dispatch(actions.managedCinema(cinema));e.currentTarget.reset();setNotice('Cinema added to the demo catalog.')}
 function addShow(e:FormEvent<HTMLFormElement>){e.preventDefault();const f=new FormData(e.currentTarget),show:Show={id:id('show'),movieId:String(f.get('movieId')),cinemaId:String(f.get('cinemaId')),date:String(f.get('date')),time:String(f.get('time')),language:'English',format:f.get('format') as Format,screen:Number(f.get('screen')),base:Number(f.get('base')),seed:Math.floor(Math.random()*10000)};dispatch(actions.managedShow(show));e.currentTarget.reset();setNotice('Showtime and generated seat inventory added.')}
 function resolve(ticketId:string){const text=(reply[ticketId]??'').trim(),ticket=state.supportTickets.find(t=>t.id===ticketId);if(!text){setNotice('Enter a support response before resolving.');return}dispatch(actions.resolveTicket({id:ticketId,reply:text}));if(ticket)void notificationRepo.sendEmail(ticket.email,'support-reply',{ticketId,message:text});setNotice('Ticket resolved and response recorded. Email delivery is simulated.')}
 function approvePartner(application:PartnerApplication,status:PartnerApplication['status']){
  dispatch(actions.partnerStatus({id:application.id,status}))
  if(status==='approved'){
   const cinema:Cinema={id:'partner-'+application.id, name:application.cinemaName,operator:'Independent',city:application.city,locality:application.locality,address:application.address,distance:0,rating:0,screens:application.screens,formats:['2D','3D'],facilities:['Food','M-ticket','Cancellation']}
   dispatch(actions.managedCinema(cinema));dispatch(actions.partner({...application,status,cinemaId:cinema.id}))
  }
 }
 if(!activeUser)return <div className="wrap page narrow stack"><PageTitle title="Admin console" description="Admin tools are a local demonstration; there is no production authorization."/><p className="notice">The demo admin role only changes the browser profile. It is not secure and grants no real privileges.</p><Field label="Demo name"><input value={user} onChange={e=>setUser(e.target.value)}/></Field><Field label="Demo email"><input type="email" value={email} onChange={e=>setEmail(e.target.value)}/></Field><button className="button primary" disabled={!user.trim()||!email.includes('@')} onClick={()=>dispatch(actions.user({id:'demo-admin',name:user.trim(),email:email.trim().toLowerCase(),language:'English',genre:'Sci-fi',role:'admin',loyaltyPoints:0,vouchers:[]}))}>Enter admin demo</button></div>
 const inventory=showRepo.list({city:'Mumbai',date:today})
 const stats=[['Gross demo sales',money(gross)],['Bookings',String(bookings.length)],['Active seat holds',String(activeHolds.length)],['Open support',String(state.supportTickets.filter(t=>t.status==='open').length)],['Pending partners',String(state.partners.filter(p=>p.status==='pending').length)],['Demo refunds',money(state.refunds.reduce((n,r)=>n+r.amount,0))]]
 return <div className="wrap page stack"><PageTitle title="SeatSphere admin" description="Demo catalog, partner operations, seat inventory, support and reporting."/><p className="notice">Admin Console · Simulated data only · Browser storage is not a security or audit boundary.</p>
  <div className="chips" role="tablist" aria-label="Admin sections">{tabs.map(t=><button className={'chip '+(tab===t?'active':'')} role="tab" aria-selected={tab===t} key={t} onClick={()=>{setTab(t);setNotice('')}}>{t}</button>)}</div>{notice&&<p role="status" className="success">{notice}</p>}
  {tab==='Overview'&&<><div className="three-grid">{stats.map(([label,value])=><article className="panel" key={label}><span className="eyebrow">{label.toUpperCase()}</span><h2>{value}</h2></article>)}</div><div className="panel stack"><h2>System status</h2><p>Catalog adapter: mock repository</p><p>Authentication: local demo profile</p><p>Payments, holds, refunds, email/SMS: simulated</p><p>Server API: {import.meta.env.VITE_API_BASE_URL?'configured, not enabled in the UI':'not configured'}</p><Link className="text-link" to="/partner/register">Register a cinema partner</Link></div></>}
  {tab==='Partners'&&<section className="stack"><h2>Partner applications</h2>{state.partners.map(p=><article className="panel row spaced" key={p.id}><div><h3>{p.cinemaName}</h3><p className="muted">{p.contactName} · {p.email}</p><p className="muted compact">{p.address} · {p.city} · {p.screens} screens</p><span className="tag">{p.status}</span></div>{p.status==='pending'&&<div className="row"><button className="button primary small" onClick={()=>approvePartner(p,'approved')}>Approve & create venue</button><button className="button secondary small" onClick={()=>approvePartner(p,'rejected')}>Reject</button></div>}</article>)}{!state.partners.length&&<Empty>No partner applications.</Empty>}</section>}
  {tab==='Movies'&&<><form className="panel stack" onSubmit={addMovie}><h2>Add movie</h2><div className="filter-grid"><Field label="Title"><input name="title" required minLength={2}/></Field><Field label="Genre"><input name="genre" required/></Field><Field label="Duration (minutes)"><input name="duration" type="number" min="30" max="360" defaultValue="120" required/></Field><Field label="Official trailer URL (optional)"><input name="trailerUrl" type="url" placeholder="https://youtu.be/…" pattern="https://.*"/></Field><Field label="CORS-enabled video URL for 3D (optional)"><input name="trailerTextureUrl" type="url" placeholder="https://cdn.example/trailer.mp4" pattern="https://.*"/></Field></div><Field label="Synopsis"><textarea name="synopsis" maxLength={400} required/></Field><p className="muted compact">Use an authorized HTTPS YouTube URL. The optional direct MP4/WebM source must allow CORS and belong to this movie. Existing movies without trailer metadata show their poster.</p><button className="button primary">Add movie</button></form><section className="stack"><h2>Catalog ({movieRepo.list().length})</h2>{movieRepo.list().map(m=>{const inUse=state.managedShows.some(s=>s.movieId===m.id);return <article className="panel row spaced" key={m.id}><div><strong>{m.title}</strong><p className="muted compact">{m.genres.join(' · ')} · {m.duration} min</p></div>{state.managedMovies.some(x=>x.id===m.id)&&<button className="chip" disabled={inUse} title={inUse?'Remove related showtimes first':''} onClick={()=>dispatch(actions.removeManagedMovie(m.id))}>Remove demo movie</button>}</article>})}</section></>}
  {tab==='Cinemas'&&<><form className="panel stack" onSubmit={addCinema}><h2>Add cinema</h2><div className="filter-grid"><Field label="Cinema name"><input name="name" required/></Field><Field label="Operator"><input name="operator" required/></Field><Field label="City"><select name="city">{cities.map(c=><option key={c}>{c}</option>)}</select></Field><Field label="Locality"><input name="locality" required/></Field><Field label="Screens"><input name="screens" type="number" min="1" defaultValue="3" required/></Field><Field label="Format"><select name="format">{formats.map(f=><option key={f}>{f}</option>)}</select></Field></div><Field label="Address"><input name="address" required minLength={8}/></Field><button className="button primary">Add cinema</button></form><section className="stack"><h2>Venue inventory ({cinemaRepo.list().length})</h2>{cinemaRepo.list().map(c=>{const inUse=state.managedShows.some(s=>s.cinemaId===c.id);return <article className="panel row spaced" key={c.id}><span>{c.name} · {c.locality}, {c.city} · {c.screens} screens</span>{state.managedCinemas.some(x=>x.id===c.id)&&<button className="chip" disabled={inUse} title={inUse?'Remove related showtimes first':''} onClick={()=>dispatch(actions.removeManagedCinema(c.id))}>Remove demo cinema</button>}</article>})}</section></>}
  {tab==='Showtimes & seats'&&<><form className="panel stack" onSubmit={addShow}><h2>Create showtime</h2><div className="filter-grid"><Field label="Movie"><select name="movieId">{movieRepo.list().filter(m=>!m.upcoming).map(m=><option value={m.id} key={m.id}>{m.title}</option>)}</select></Field><Field label="Cinema"><select name="cinemaId">{cinemaRepo.list().map(c=><option value={c.id} key={c.id}>{c.name}</option>)}</select></Field><Field label="Date"><input name="date" type="date" min={today} defaultValue={day(0)} required/></Field><Field label="Time"><input name="time" type="time" defaultValue="19:00" required/></Field><Field label="Format"><select name="format">{formats.map(f=><option key={f}>{f}</option>)}</select></Field><Field label="Screen"><input name="screen" type="number" min="1" defaultValue="1" required/></Field><Field label="Base price (₹)"><input name="base" type="number" min="1" defaultValue="250" required/></Field></div><button className="button primary">Create show and seat map</button></form><section className="stack"><h2>Today’s show inventory</h2>{inventory.map(show=><div key={show.id} className="stack"><InventoryShow show={show} editable/>{state.managedShows.some(s=>s.id===show.id)&&<button className="chip" onClick={()=>dispatch(actions.removeManagedShow(show.id))}>Remove demo showtime</button>}</div>)}{!inventory.length&&<Empty>No showtimes today.</Empty>}</section></>}
  {tab==='Support'&&<section className="stack"><h2>Customer support queue</h2>{state.supportTickets.map(t=><article className="panel stack" key={t.id}><div className="row spaced"><h3>{t.topic}</h3><span className="tag">{t.status}</span></div><p className="muted compact">{t.name} · {t.email} · {new Date(t.created).toLocaleString('en-IN')}</p><p>{t.message}</p>{t.reply&&<p className="success">Reply: {t.reply}</p>}{t.status==='open'&&<><Field label="Admin reply"><textarea value={reply[t.id]??''} onChange={e=>setReply({...reply,[t.id]:e.target.value})} required minLength={2}/></Field><button className="button secondary" onClick={()=>resolve(t.id)}>Save reply & resolve</button></>}</article>)}{!state.supportTickets.length&&<Empty>No support tickets submitted.</Empty>}</section>}
  {tab==='Refunds'&&<section className="stack"><h2>Cancellation and refund queue</h2><p className="notice">Refund states below are local simulations. No payment provider is contacted.</p>{state.refunds.map(refund=>{const booking=bookings.find(b=>b.id===refund.bookingId);return <article className="panel row spaced" key={refund.id}><div><strong>{booking?.id??refund.bookingId}</strong><p className="muted compact">{booking?movieRepo.get(booking.show.movieId)?.title:'Booking record missing'} · {money(refund.amount)} · {new Date(refund.created).toLocaleString('en-IN')}</p><span className="tag">{refund.status}</span></div>{refund.status!=='refunded'&&<div className="row"><button className="button secondary small" onClick={()=>dispatch(actions.refundStatus({id:refund.id,status:'pending'}))}>Mark pending</button><button className="button primary small" onClick={()=>dispatch(actions.refundStatus({id:refund.id,status:'refunded'}))}>Mark simulated refund complete</button></div>}</article>})}{!state.refunds.length&&<Empty>No cancellation refunds.</Empty>}</section>}
  {tab==='Reports'&&<section className="stack"><h2>Demo analytics</h2><div className="three-grid">{stats.map(([label,value])=><article className="panel" key={label}><span className="eyebrow">{label.toUpperCase()}</span><h2>{value}</h2></article>)}</div><div className="panel stack"><h3>Booking status</h3>{(['confirmed','completed','cancelled'] as const).map(status=><p key={status}>{status}: {bookings.filter(b=>b.status===status).length}</p>)}<h3>Top demo venues</h3>{cinemaRepo.list().map(c=>({name:c.name,count:bookings.filter(b=>b.show.cinemaId===c.id).length})).sort((a,b)=>b.count-a.count).slice(0,5).map(c=><p key={c.name}>{c.name} · {c.count} bookings</p>)}</div></section>}
  <button className="chip" onClick={()=>dispatch(actions.user(null))}>Exit admin demo</button>
 </div>
}
