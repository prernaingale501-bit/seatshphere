import { lazy,Suspense,useCallback,useEffect,useMemo,useRef,useState } from 'react'
import { ArrowRight, Box, Eye, Grid2X2, Ticket } from 'lucide-react'
import { motion } from 'framer-motion'
import { Link,useNavigate,useParams,useSearchParams } from 'react-router-dom'
import { Empty,PageTitle,Steps } from '../components/ui'
import { categoryFromValue } from '../data/mock/ticketCategories'
import type { TrailerPlaybackState } from '../components/MovieTrailerPlayer'
import { useAppDispatch,useAppSelector } from '../hooks/store'
import { cinemaRepo,movieRepo,seatHoldRepo,seatRepo,showRepo } from '../services/repositories'
import { actions } from '../store'
import type { Category,Show } from '../types'
import { day,money } from '../utils/format'
import { quote } from '../features/offers/quote'
import { BookingTotals } from '../features/booking/BookingTotals'
import { auditoriumFor } from '../features/seat-selection/auditorium'
import { BestSeatFinder } from '../features/seat-selection/BestSeatFinder'
import { CinemaSeatMap2D } from '../features/seat-selection/CinemaSeatMap2D'
import { ShowtimeSelector } from '../features/seat-selection/ShowtimeSelector'
import { SeatCategorySelector,SeatInfoPanel,SeatLegend,SeatLookup } from '../features/seat-selection/SeatDetails'
import { recommend,recommendationModes,type RecommendationMode } from '../features/seat-selection/recommend'
import { seatMetrics } from '../features/seat-selection/scoring'
import type { SeatDisplay } from '../features/seat-selection/appearance'
import '../features/seat-selection/seats.css'

const CinemaAuditorium3D=lazy(()=>import('../features/seat-selection/three/Experience').then(module=>({default:module.CinemaAuditorium3D})))
const ViewFromSeat=lazy(()=>import('../features/seat-selection/three/Experience').then(module=>({default:module.ViewFromSeat})))

export default function SeatSelectionPage(){
 const {showId}=useParams()
 const show=showRepo.get(showId??'')
 return show?<SeatExperience show={show}/>:<div className="wrap page"><Empty>Showtime not found.</Empty></div>
}

function SeatExperience({show}:{show:Show}){
 const [params,setParams]=useSearchParams(),navigate=useNavigate(),dispatch=useAppDispatch()
 const bookings=useAppSelector(state=>state.bookings)
 const vouchers=useAppSelector(state=>state.user?.vouchers??[])
 const draft=useAppSelector(state=>state.draft)
 const seatSelection=useAppSelector(state=>state.seatSelection)
 const [view,setView]=useState<'2d'|'3d'>(params.get('view')==='3d'?'3d':'2d')
 const [category,setCategory]=useState<Category|''>(categoryFromValue(params.get('category'))??'')
 const [mode,setMode]=useState<RecommendationMode>(recommendationModes.find(value=>value===params.get('mode'))??'Best overall')
 const [requested,setRequested]=useState(params.has('mode'))
 const [inspected,setInspected]=useState('')
 const [message,setMessage]=useState('')
 const [preview,setPreview]=useState(false)
 const [trailerPlayback,setTrailerPlayback]=useState<TrailerPlaybackState>({playing:false,loading:false,textureReady:false,started:false})
 const trailerVideoRef=useRef<HTMLVideoElement>(null)
 const appliedInitialCount=useRef(false)
 const cinema=cinemaRepo.get(show.cinemaId)!
 const movie=movieRepo.get(show.movieId)!
 const reportTrailerPlayback=useCallback((state:TrailerPlaybackState)=>setTrailerPlayback(state),[])
 const trailerVideo=trailerPlayback.started&&trailerPlayback.textureReady?trailerVideoRef.current??undefined:undefined
 const hall=auditoriumFor(show)
 const seats=useMemo(()=>seatRepo.list(show,bookings),[show,bookings])
 const selection=seatSelection?.showId===show.id?seatSelection:null
 const savedDraft=draft?.showId===show.id?draft:null
 const countParam=params.get('count')
 const initialCount=Math.min(10,Math.max(1,Math.trunc(Number(countParam)||savedDraft?.seatIds.length||2)))
 const quantity=selection?.quantity??initialCount
 const draftIds=savedDraft?.seatIds
 const selected=seats.filter(seat=>seat.state==='available'&&(selection?.seatIds??draftIds)?.includes(seat.id)).slice(0,quantity)
 const selectedIds=selected.map(seat=>seat.id)
 const activeSeat=inspected||selected.at(-1)?.id||''
 const available=useMemo(()=>{
  return Array.from({length:7},(_,index)=>day(index)).flatMap(date=>showRepo.list({
   city:cinema.city,date,cinemaId:cinema.id,movieId:movie.id,
  })).filter(option=>option.id===show.id||seatRepo.list(option,bookings).some(seat=>seat.state==='available'))
   .sort((a,b)=>a.date.localeCompare(b.date)||a.time.localeCompare(b.time))
 },[cinema,show,movie,bookings])

 useEffect(()=>{
  const applyCount=!appliedInitialCount.current&&countParam!==null
  appliedInitialCount.current=true
  if(!selection||(applyCount&&selection.quantity!==initialCount)){
   const ids=selection?.seatIds??draftIds
   dispatch(actions.seatSelection({
    showId:show.id,quantity:initialCount,
    seatIds:seats.filter(seat=>seat.state==='available'&&ids?.includes(seat.id)).slice(0,initialCount).map(seat=>seat.id),
   }))
  }
 },[selection,dispatch,show.id,initialCount,countParam,seats,draftIds])
 useEffect(()=>{setTrailerPlayback({playing:false,loading:false,textureReady:false,started:false})},[movie.id])

 const suggestion=useMemo(()=>requested?recommend(seats.filter(seat=>!category||seat.category===category),quantity,mode,hall):undefined,
  [seats,quantity,category,mode,requested,hall])
 const recommendedIds=new Set(suggestion?.group.map(seat=>seat.id))
 const display=new Map<string,SeatDisplay>(seats.map(seat=>[seat.id,{
  seat,score:seatMetrics(seat,hall).score,selected:selectedIds.includes(seat.id),
  suggested:recommendedIds.has(seat.id),filtered:!!category&&seat.category!==category,
 }]))
 const totals=quote(show,selected,savedDraft?.coupon??'',bookings,vouchers)

 function saveSeats(seatIds:string[],nextQuantity=quantity){
  dispatch(actions.seatSelection({showId:show.id,quantity:nextQuantity,seatIds}))
  setMessage('')
 }
 function toggle(id:string) {
  const item=display.get(id)
  if(!item)return
  setInspected(id)
  if(item.seat.state!=='available')return
  if(item.selected){saveSeats(selectedIds.filter(seatId=>seatId!==id));return}
  if(item.filtered){setMessage('Choose All seats or switch to '+item.seat.category+' to select '+id+'.');return}
  if(selected.length>=quantity){setMessage('Deselect a seat or increase the ticket count.');return}
  saveSeats([...selectedIds,id])
 }
 function setQuantity(next:number){
  saveSeats(selectedIds.slice(0,next),next)
  const query=new URLSearchParams(params)
  query.set('count',String(next))
  setParams(query,{replace:true})
 }
 function changeShow(showId:string){
  if(showId===show.id)return
  dispatch(actions.seatSelection({showId,quantity,seatIds:[]}))
  navigate('/show/'+showId+'/seats?count='+quantity+(view==='3d'?'&view=3d':''))
 }
 function checkout(){
  if(selected.length!==quantity)return
  try{
   if(savedDraft?.holdId)seatHoldRepo.release(savedDraft.holdId)
   const hold=seatHoldRepo.create(show.id,selectedIds)
   dispatch(actions.draft({showId:show.id,seatIds:selectedIds,coupon:savedDraft?.coupon??'',holdId:hold.id}))
   navigate('/checkout')
  }catch(error){setMessage((error as Error).message)}
 }
 const checkoutButton=(className:string)=><button type="button" className={'button primary '+className} disabled={selected.length!==quantity} onClick={checkout}>
  Continue to checkout <ArrowRight size={16}/>
 </button>

 return <div className="wrap page seat-experience">
  <Steps step={1}/>
  <PageTitle title="Select Your Seats"/>
  <ShowtimeSelector show={show} movie={movie} cinema={cinema} dates={[...new Set(available.map(option=>option.date))]}
   videoRef={trailerVideoRef} onPlaybackChange={reportTrailerPlayback}
   shows={available.filter(option=>option.date===show.date)} onShow={changeShow} onDate={date=>{
    const next=available.find(option=>option.date===date&&option.format===show.format&&option.language===show.language)
     ??available.find(option=>option.date===date)
    if(next)changeShow(next.id)
   }}/>
  <div className="booking-grid seat-workspace">
   <div className="stack seat-main">
    <section className="panel seat-stage">
     <div className="seat-stage-head">
      <div><h2>Seating plan</h2><p className="muted compact">{seats.filter(seat=>seat.state==='available').length} seats available · {hall.name}</p></div>
      <div className="seat-view-toggle" role="group" aria-label="Seating view">
       <button type="button" aria-pressed={view==='2d'} onClick={()=>setView('2d')}><Grid2X2 size={17}/> 2D Map</button>
       <button type="button" aria-pressed={view==='3d'} onClick={()=>setView('3d')}><Box size={18}/> 3D View</button>
      </div>
     </div>
     <SeatCategorySelector display={display} value={category} onChange={value=>{setCategory(value);setMessage('')}}/>
     <motion.div key={view} className="seat-visual" initial={{opacity:.65}} animate={{opacity:1}} transition={{duration:.2}}>
      {view==='2d'?<CinemaSeatMap2D hall={hall} display={display} inspect={setInspected} toggle={toggle}/>
       :<Suspense fallback={<div className="seat-canvas-loading" role="status">Loading the auditorium…</div>}>
        <CinemaAuditorium3D hall={hall} artwork={movie.poster} trailerVideo={trailerVideo} display={display} focusedSeat={display.get(activeSeat)?.selected?display.get(activeSeat)?.seat:selected.at(-1)} toggle={toggle} fallback={()=>setView('2d')}/>
       </Suspense>}
     </motion.div>
     <div className="seat-stage-footer">
      <SeatLegend recommendations={!!suggestion}/>
      {selected.length>0&&<button type="button" className="button secondary small" onClick={()=>setPreview(true)}><Eye size={16}/> View From My Seat</button>}
     </div>
     {view==='3d'&&<SeatLookup display={display} inspected={activeSeat} inspect={setInspected} toggle={toggle}/>}
     {message&&<p className="notice" role="status">{message}</p>}
     {!seats.some(seat=>seat.state==='available')&&<p className="notice" role="status">This show is sold out. Choose another showtime above.</p>}
    </section>
    <BestSeatFinder mode={mode} count={quantity} onMode={next=>{setMode(next);setRequested(false);if(next==='Best couple seats')setQuantity(2)}}
     onCount={setQuantity} find={()=>setRequested(true)} suggestion={suggestion} requested={requested}
     select={()=>{if(suggestion){saveSeats(suggestion.group.map(seat=>seat.id));setInspected(suggestion.group[0].id)}}}/>
   </div>
   <div className="seat-sidebar">
    <section className="panel stack seat-order" aria-label="Booking summary">
     <div className="row spaced"><h2>Booking summary</h2><Ticket className="gold" size={19}/></div>
     <div className="stack">
      <p className="muted compact" aria-live="polite">{selected.length} of {quantity} selected</p>
      <div className="chips">{selected.map(seat=><button className="chip" key={seat.id} onClick={()=>setInspected(seat.id)} aria-label={'Inspect seat '+seat.id}>{seat.id} · {seat.category} · {money(seat.price)}</button>)}</div>
      <BookingTotals total={totals}/>
      {checkoutButton('desktop-seat-checkout')}
      {!totals.error&&totals.discount>0&&<p className="muted compact">Coupon {savedDraft?.coupon} applied.</p>}
      <Link className="text-link" to={'/compare?movie='+show.movieId+'&date='+show.date}>Compare other cinemas</Link>
     </div>
    </section>
    <SeatInfoPanel item={display.get(activeSeat)} hall={hall}/>
   </div>
  </div>
  <div className="seat-mobile-checkout"><div><strong>{money(totals.total)}</strong><p className="muted compact">{selected.length} / {quantity} seats</p></div>{checkoutButton('')}</div>
  {preview&&selected.length>0&&<Suspense fallback={<p className="seat-preview-loading" role="status">Loading your seat preview…</p>}>
   <ViewFromSeat hall={hall} artwork={movie.poster} trailerVideo={trailerVideo} display={display} selected={selected} initialSeat={display.get(activeSeat)?.selected?activeSeat:selected[0].id}
    close={()=>setPreview(false)}/>
  </Suspense>}
 </div>
}
