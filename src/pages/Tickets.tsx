import { useRef,useState } from 'react'
import { CalendarPlus, Download, QrCode, Share2, Ticket } from 'lucide-react'
import { Link,useParams } from 'react-router-dom'
import { QRCodeCanvas } from 'qrcode.react'
import { Empty,PageTitle,Poster,Steps } from '../components/ui'
import { bookingRepo,cinemaRepo,movieRepo } from '../services/repositories'
import { useAppDispatch,useAppSelector } from '../hooks/store'
import { actions } from '../store'
import { money } from '../utils/format'
import { showLabel } from '../features/showtimes/labels'
import type { Booking } from '../types'
function effectiveStatus(b:Booking){return b.status==='confirmed'&&new Date(b.show.date+'T'+b.show.time+':00+05:30').getTime()<Date.now()?'completed':b.status}
function downloadFile(name:string,blob:Blob){
 const url=URL.createObjectURL(blob),link=document.createElement('a')
 link.href=url;link.download=name;link.click();setTimeout(()=>URL.revokeObjectURL(url),1000)
}
export function DigitalTicket(){
 const {bookingId}=useParams(),booking=useAppSelector(s=>s.bookings.find(b=>b.id===bookingId))
 const [visible,setVisible]=useState(true),[message,setMessage]=useState('')
 const qr=useRef<HTMLCanvasElement>(null)
 if(!booking)return <div className="wrap page"><Empty>Booking not found in this browser. <Link className="text-link" to="/my-bookings">View bookings</Link></Empty></div>
 const {show,id,seats,total}=booking,movie=movieRepo.get(show.movieId)!,cinema=cinemaRepo.get(show.cinemaId)!,status=effectiveStatus(booking)
 const lines=[cinema.name,showLabel(show),seats.length+' tickets - Seats: '+seats.map(s=>s.id).join(', '),'Total: INR '+total,'Booking status: '+status,'Demo booking ID: '+id]
 const pdf=async()=>{
  try{
   const {jsPDF}=await import('jspdf')
   const doc=new jsPDF()
   doc.setFillColor(15,15,18);doc.rect(12,12,186,115,'F')
   doc.setTextColor(244,202,120);doc.setFontSize(14);doc.text('SeatSphere / DEMO TICKET',20,25)
   doc.setTextColor(255,255,255);doc.setFontSize(23);doc.text(movie.title,20,43)
   doc.setFontSize(11);lines.forEach((line,i)=>doc.text(line.replaceAll('·','-'),20,56+i*8))
   if(qr.current)doc.addImage(qr.current.toDataURL(),'PNG',149,66,35,35)
   doc.setTextColor(244,202,120);doc.text('Simulation only',20,116);doc.save(id+'.pdf')
  }catch{setMessage('The PDF could not be generated. Please try again.')}
 }
 const share=async()=>{
  const text='SeatSphere demo booking · '+movie.title+' · '+id+' · '+showLabel(show)
  try{
   if(navigator.share)await navigator.share({title:'SeatSphere demo ticket',text})
   else{await navigator.clipboard.writeText(text);setMessage('Booking summary copied.')}
  }catch(error){if((error as Error).name!=='AbortError')setMessage(text)}
 }
 const calendar=()=>{
  const start=new Date(show.date+'T'+show.time+':00+05:30'), end=new Date(start.getTime()+movie.duration*60000)
  const stamp=(d:Date)=>d.toISOString().replace(/[-:]/g,'').replace(/\.\d{3}Z/,'Z')
  const content=['BEGIN:VCALENDAR','VERSION:2.0','PRODID:-//SeatSphere//Demo Tickets//EN','BEGIN:VEVENT','UID:'+id+'@seatsphere.demo','DTSTAMP:'+stamp(new Date()),'DTSTART:'+stamp(start),'DTEND:'+stamp(end),'SUMMARY:Demo cinema booking - '+movie.title,'LOCATION:'+cinema.name,'END:VEVENT','END:VCALENDAR'].join('\r\n')
  downloadFile(id+'.ics',new Blob([content],{type:'text/calendar'}))
 }
 return <div className="wrap page"><div className="ticket-card"><Steps step={3}/><PageTitle title={status==='confirmed'?'Your Demo Booking Is Confirmed':'Your Digital Ticket'} description="This ticket records a SeatSphere simulation."/><article className="ticket-card panel stack"><div className="row spaced"><span className="eyebrow"><Ticket size={16}/> SEATSPHERE DIGITAL TICKET</span><span className={'chip '+(status==='confirmed'?'active':'')}>{status}</span></div><div className="summary-media"><Poster movie={movie}/><div><h2>{movie.title}</h2><p>{cinema.name}</p><p className="muted compact">{showLabel(show)}</p></div></div><hr/><div className="row spaced"><div className="stack"><p>Booking ID <strong>{id}</strong></p><p>{seats.length} tickets · <strong>{seats.map(s=>s.id).join(', ')}</strong></p><p>Payment · {booking.payment} · <strong className="gold">{money(total)}</strong></p></div><div className="ticket-qr" hidden={!visible}><QRCodeCanvas ref={qr} value={JSON.stringify({demo:true,id,show:show.id,seats:seats.map(s=>s.id),status})} size={112} marginSize={1} title="Demo booking QR code"/></div></div><div className="row"><button className="button primary" onClick={pdf}><Download size={16}/> Download ticket as PDF</button><button className="button secondary" onClick={()=>setVisible(!visible)}><QrCode size={16}/> {visible?'Hide QR code':'View QR code'}</button><button className="button secondary" onClick={share}><Share2 size={16}/> Share booking</button>{status==='confirmed'&&<button className="button secondary" onClick={calendar}><CalendarPlus size={16}/> Add to calendar</button>}</div>{message&&<p className="notice" role="status">{message}</p>}<details><summary className="text-link">View booking details</summary><p className="muted compact">Created {new Date(booking.created).toLocaleDateString('en-IN')} · {booking.coupon?'Coupon '+booking.coupon:'Standard ticket price'}</p></details><Link className="text-link" to="/my-bookings">View my bookings</Link></article></div></div>
}
export function Bookings(){
 const {bookings,paymentAttempts,refunds}=useAppSelector(s=>s),dispatch=useAppDispatch()
 const [tab,setTab]=useState('Upcoming'),[message,setMessage]=useState(''),[confirm,setConfirm]=useState('')
 const active=tab==='Upcoming'?'confirmed':tab.toLowerCase()
 const filtered=tab==='Payment status'?bookings:bookings.filter(b=>effectiveStatus(b)===active)
 return <div className="wrap page stack"><PageTitle title="My Bookings" description="View your demo tickets, booking history and payment status."/><div className="chips">{['Upcoming','Completed','Cancelled','Payment status'].map(t=><button className={'chip '+(t===tab?'active':'')} key={t} onClick={()=>{setTab(t);setConfirm('');setMessage('')}}>{t}</button>)}</div>{message&&<p className="notice" role="status">{message}</p>}
 {filtered.map(b=>{const m=movieRepo.get(b.show.movieId)!,c=cinemaRepo.get(b.show.cinemaId),status=effectiveStatus(b),refund=refunds.find(r=>r.bookingId===b.id);return <article key={b.id} className="panel row spaced"><div className="summary-media"><Poster movie={m}/><div><h3>{m.title}</h3><p className="compact">{b.id} · {c?.name}</p><p className="muted compact">{showLabel(b.show)} · Seats {b.seats.map(s=>s.id).join(', ')}</p><p className="gold compact">{money(b.total)} · {status} · payment {b.payment}</p>{refund&&<p className="notice">Demo refund {refund.status}: {money(refund.amount)}</p>}</div></div><div className="row"><Link className="button secondary" to={'/booking/'+b.id}>View ticket</Link>{status==='confirmed'&&(confirm===b.id?<><button className="button secondary" onClick={()=>{try{dispatch(actions.booking(bookingRepo.cancel(b)));dispatch(actions.refund({id:'refund-'+b.id,bookingId:b.id,amount:b.total,status:'simulated',created:new Date().toISOString()}));setMessage('Demo booking cancelled. A simulated refund record was created.')}catch(error){setMessage((error as Error).message)}setConfirm('')}}>Confirm demo cancellation</button><button className="chip" onClick={()=>setConfirm('')}>Keep booking</button></>:<button className="chip" onClick={()=>setConfirm(b.id)}>Cancel demo booking</button>)}</div></article>})}
 {tab==='Payment status'&&paymentAttempts.map(attempt=><article key={attempt.id} className="panel row spaced"><div><h3>{attempt.method} · {attempt.status}</h3><p className="muted compact">Demo payment attempt · {new Date(attempt.created).toLocaleString('en-IN',{timeZone:'Asia/Kolkata'})}</p></div><Link className="text-link" to={'/show/'+attempt.showId}>Open showtime</Link></article>)}
 {!filtered.length&&(tab!=='Payment status'||!paymentAttempts.length)&&<Empty>No {tab.toLowerCase()} bookings yet. <Link className="text-link" to="/compare">Find a show</Link></Empty>}</div>
}
