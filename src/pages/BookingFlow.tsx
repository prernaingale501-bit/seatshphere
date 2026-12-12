import { useState } from 'react'
import { ArrowLeft, ArrowRight, CreditCard } from 'lucide-react'
import { Link,useNavigate,useParams,useSearchParams } from 'react-router-dom'
import { Empty,Field,PageTitle,Poster,Steps } from '../components/ui'
import { bookingRepo,cinemaRepo,movieRepo,paymentRepo,seatRepo,showRepo } from '../services/repositories'
import { useAppDispatch,useAppSelector } from '../hooks/store'
import { actions,persisted } from '../store'
import { quote } from '../features/offers/quote'
import { BookingTotals } from '../features/booking/BookingTotals'
import { categoryFromValue } from '../data/mock/ticketCategories'
import { money } from '../utils/format'
import type { PaymentMethod,PaymentStatus,Show } from '../types'
import { showLabel } from '../features/showtimes/labels'
function ShowSummary({show}:{show:Show}){
 const movie=movieRepo.get(show.movieId)!,cinema=cinemaRepo.get(show.cinemaId)!
 return <div className="summary-media"><Poster movie={movie}/><div><h3>{movie.title}</h3><p className="compact">{cinema.name}</p><p className="muted compact">{showLabel(show)}</p></div></div>
}
export function ShowDetails(){
 const {showId}=useParams(),show=showRepo.get(showId??''),[params]=useSearchParams(),bookings=useAppSelector(s=>s.bookings)
 const [count,setCount]=useState('2')
 if(!show)return <div className="wrap page"><Empty>Showtime not found.</Empty></div>
 const category=categoryFromValue(params.get('category')),seats=seatRepo.list(show,bookings).filter(s=>s.state==='available'&&(!category||s.category===category))
 return <div className="wrap page narrow stack"><Steps step={0}/><PageTitle title="Confirm Showtime" description="Choose your ticket quantity before opening the seating chart."/><div className="panel stack"><ShowSummary show={show}/>{seats.length?<><p className="gold">From {money(Math.min(...seats.map(s=>s.price)))} · {seats.length} available seats {category&&'· '+category}</p><Field label="Number of tickets"><select value={count} onChange={e=>setCount(e.target.value)}>{Array.from({length:Math.min(seats.length,10)},(_,i)=><option key={i}>{i+1}</option>)}</select></Field><div className="row"><Link className="button primary" to={`/show/${show.id}/seats?count=${Math.min(Number(count),seats.length)}${category?'&category='+encodeURIComponent(category):''}`}>Select seats <ArrowRight size={16}/></Link><Link className="button secondary" to={'/compare?movie='+show.movieId+'&date='+show.date}>Change showtime</Link></div></>:<Empty>This show is sold out. <Link className="text-link" to={'/compare?movie='+show.movieId}>Compare other shows</Link></Empty>}</div></div>
}
const methods:PaymentMethod[]=['UPI','Debit card','Credit card','Wallet']
export function Checkout(){
 const {draft,bookings}=useAppSelector(s=>s),dispatch=useAppDispatch(),navigate=useNavigate(),[params]=useSearchParams()
 const show=draft?showRepo.get(draft.showId):undefined
 const [input,setInput]=useState(params.get('coupon')??draft?.coupon??''),[coupon,setCoupon]=useState(draft?.coupon??''),[couponError,setCouponError]=useState('')
 const [method,setMethod]=useState<PaymentMethod>('UPI'),[outcome,setOutcome]=useState<PaymentStatus>('successful'),[status,setStatus]=useState(''),[busy,setBusy]=useState(false)
 if(!draft||!show)return <div className="wrap page"><PageTitle title="Checkout"/><Empty>Choose a show and select your seats first. <Link className="text-link" to="/compare">Compare showtimes</Link></Empty></div>
 const seats=seatRepo.list(show,bookings).filter(s=>s.state==='available'&&draft.seatIds.includes(s.id))
 const totals=quote(show,seats,coupon,bookings)
 const complete=async()=>{
  if(busy||totals.error||seats.length!==draft.seatIds.length)return
  setBusy(true);setStatus('')
  try{
   const result=await paymentRepo.simulate(method,outcome)
   if(result!=='successful'){dispatch(actions.paymentAttempt({id:crypto.randomUUID(),showId:show.id,method,status:result,created:new Date().toISOString()}));setStatus(result==='failed'?'Demo payment failed. Change the outcome and retry.':'Demo payment pending. Change the outcome and retry to complete your booking.');return}
   const booking=bookingRepo.create(show,draft.seatIds,coupon,persisted().bookings,result)
   dispatch(actions.booking(booking));dispatch(actions.draft(null));dispatch(actions.seatSelection(null));navigate('/booking/'+booking.id)
  }catch(error){setStatus((error as Error).message)}finally{setBusy(false)}
 }
 return <div className="wrap page"><Steps step={2}/><PageTitle title="Checkout" description="Review your seats and complete a simulated payment."/><div className="booking-grid"><div className="stack">
 <form className="panel stack" onSubmit={e=>{e.preventDefault();const code=input.trim().toUpperCase(),result=quote(show,seats,code,bookings);setCouponError(result.error);if(!result.error){setCoupon(code);dispatch(actions.draft({...draft,coupon:code}))}}}><h2>Apply an offer</h2><div className="row"><Field label="Coupon code"><input value={input} onChange={e=>setInput(e.target.value)} placeholder="e.g. MOVIE10" disabled={busy}/></Field><button className="button secondary" disabled={busy||!input.trim()}>Apply</button>{coupon&&<button type="button" className="button glass" disabled={busy} onClick={()=>{setCoupon('');setInput('');setCouponError('');dispatch(actions.draft({...draft,coupon:''}))}}>Remove {coupon}</button>}</div>{couponError&&<p className="error" role="alert">{couponError}</p>}{coupon&&!totals.error&&<p className="success" role="status">{coupon} applied.</p>}<Link className="text-link" to="/offers">Browse available offers</Link></form>
 <section className="panel stack"><h2 className="row"><CreditCard size={21} className="gold"/> Demo payment</h2><p className="notice">This is a simulation. Choose a method and outcome to try the booking flow.</p><div className="chips">{methods.map(m=><button className={'chip '+(method===m?'active':'')} key={m} aria-pressed={method===m} disabled={busy} onClick={()=>setMethod(m)}>{m}</button>)}</div><Field label="Simulated payment outcome"><select value={outcome} disabled={busy} onChange={e=>setOutcome(e.target.value as PaymentStatus)}><option value="successful">Successful</option><option value="failed">Failed</option><option value="pending">Pending</option></select></Field>{status&&<p role="alert" className="notice">{status}</p>}</section></div>
 <aside className="panel stack summary"><ShowSummary show={show}/><div className="chips">{seats.map(s=><span key={s.id} className="tag">{s.id} · {s.category}</span>)}</div><BookingTotals total={totals}/>{totals.error&&<p className="error">{totals.error}</p>}{seats.length!==draft.seatIds.length&&<p role="alert" className="error">Your draft contains unavailable seats. Go back and choose again.</p>}<button className="button primary" disabled={busy||!seats.length||seats.length!==draft.seatIds.length||!!totals.error} onClick={complete}>{busy?'Processing…':status?'Retry demo payment':'Pay '+money(totals.total)+' (demo)'}</button><Link className="text-link" to={'/show/'+show.id+'/seats'}><ArrowLeft size={14}/> Edit seats</Link></aside></div></div>
}
