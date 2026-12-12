import { movies } from '../../data/mock/movies'
import { cinemas } from '../../data/mock/cinemas'
import { shows } from '../../data/mock/shows'
import { makeSeats } from '../../data/mock/seats'
import { quote } from '../../features/offers/quote'
import type { BookingRepository,CinemaRepository,MovieRepository,SeatRepository,ShowtimeRepository } from '../api/contracts'
import { apiConfig } from '../api/config'
import { createPriceComparison } from '../../features/price-comparison/engine'
import { cancelDemoBooking } from '../../features/booking/cancellation'
import { store,actions } from '../../store'
import { demoUser } from '../../data/mock/users'
import type { SeatHold, User } from '../../types'
export { paymentRepo } from '../../features/payments/simulate'
if(apiConfig.provider!=='mock') throw new Error('Install a live repository adapter before enabling a live provider.')
export const movieRepo:MovieRepository={list:()=>[...movies,...store.getState().managedMovies],get:id=>[...movies,...store.getState().managedMovies].find(m=>m.id===id)}
const cinemaList=()=>[...cinemas,...store.getState().managedCinemas]
const showList=()=>[...shows,...store.getState().managedShows]
const cinemaById=(id:string)=>cinemaList().find(c=>c.id===id)
export const cinemaRepo:CinemaRepository={list:city=>cinemaList().filter(c=>!city||city==='Mumbai'||c.city===city),get:cinemaById}
export const showRepo:ShowtimeRepository={
 get:id=>showList().find(s=>s.id===id),
 list:f=>showList().filter(s=>{
  const c=cinemaById(s.cinemaId)
  if(!c)return false
  return s.date===f.date&&(f.city==='Mumbai'||c.city===f.city)&&(!f.locality||c.locality===f.locality)&&
   (!f.movieId||s.movieId===f.movieId)&&(!f.language||s.language===f.language)&&(!f.format||s.format===f.format)&&
   (!f.from||s.time>=f.from)&&(!f.to||s.time<=f.to)&&(!f.cinemaId||s.cinemaId===f.cinemaId)
 }),
}
export const seatRepo:SeatRepository={list:(show,bookings=[],exceptHoldId)=>{
 const booked=new Set(bookings.filter(b=>b.show.id===show.id&&b.status==='confirmed').flatMap(b=>b.seats.map(s=>s.id)))
 const state=store.getState(),now=Date.now()
 const held=new Set(state.holds.filter(h=>h.id!==exceptHoldId&&h.showId===show.id&&Date.parse(h.expiresAt)>now).flatMap(h=>h.seatIds))
 return makeSeats(show).map(s=>{
  const override=state.seatOverrides[`${show.id}:${s.id}`]
  return {...s,state:booked.has(s.id)?'booked':held.has(s.id)?'unavailable':override??s.state}
 })
}}
export const priceRepo=createPriceComparison(showRepo,cinemaRepo,seatRepo)
export const bookingRepo:BookingRepository={
 create:(show,ids,coupon,bookings,payment,holdId,vouchers=[])=>{
  if(payment!=='successful') throw new Error('Successful demo payment is required.')
  if(!ids.length||ids.length>10||new Set(ids).size!==ids.length) throw new Error('Choose between one and ten different seats.')
  if(holdId&&!store.getState().holds.some(h=>h.id===holdId&&h.showId===show.id&&Date.parse(h.expiresAt)>Date.now()&&ids.every(id=>h.seatIds.includes(id))))throw new Error('The temporary seat hold expired. Please choose seats again.')
  const selected=seatRepo.list(show,bookings,holdId).filter(s=>s.state==='available'&&ids.includes(s.id))
  if(selected.length!==ids.length) throw new Error('Some seats are no longer available. Please select again.')
  const totals=quote(show,selected,coupon,bookings,vouchers)
  if(totals.error) throw new Error(totals.error)
  return {id:'SS-'+crypto.randomUUID().slice(0,12).toUpperCase(),show,seats:selected,coupon,total:totals.total,status:'confirmed',payment,created:new Date().toISOString()}
 },
 cancel:booking=>cancelDemoBooking(booking,cinemaById(booking.show.cinemaId)),
}
export const seatHoldRepo={
 create(showId:string,seatIds:string[],durationMs=5*60_000):SeatHold{
  const show=showRepo.get(showId)
  if(!show||!seatIds.length||seatIds.length>10||new Set(seatIds).size!==seatIds.length)throw new Error('Choose a valid show and one to ten unique seats.')
  const available=new Set(seatRepo.list(show).filter(s=>s.state==='available').map(s=>s.id))
  if(seatIds.some(id=>!available.has(id)))throw new Error('One or more seats are no longer available. Choose again.')
  const hold={id:'HOLD-'+crypto.randomUUID(),showId,seatIds,expiresAt:new Date(Date.now()+durationMs).toISOString()}
  store.dispatch(actions.hold(hold))
  return hold
 },
 release(id:string){store.dispatch(actions.releaseHold(id))},
 get(id:string){return store.getState().holds.find(h=>h.id===id&&Date.parse(h.expiresAt)>Date.now())},
}
export const mockAuthRepo={
 async signIn(email:string):Promise<User>{
  const normalized=email.trim().toLowerCase()
  if(!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(normalized))throw new Error('Enter a valid email address.')
  const old=store.getState().user
  return {...(old?.email===normalized?old:demoUser),id:old?.email===normalized?old.id:'demo-'+normalized,name:old?.email===normalized?old.name:normalized.split('@')[0],email:normalized,role:old?.email===normalized?old.role:'customer'}
 },
 async register(name:string,email:string):Promise<User>{
  const result=await this.signIn(email)
  if(name.trim().length<2)throw new Error('Enter at least two characters for your name.')
  return {...result,name:name.trim(),id:'demo-'+crypto.randomUUID()}
 },
 async signOut(){return undefined},
}
export const notificationRepo={
 async sendEmail(recipient:string,template:string,data:Record<string,string>){
  store.dispatch(actions.notification({id:crypto.randomUUID(),channel:'email',recipient,template,summary:Object.values(data).join(' · '),status:'simulated',created:new Date().toISOString()}))
 },
 async sendSms(recipient:string,template:string,data:Record<string,string>){
  store.dispatch(actions.notification({id:crypto.randomUUID(),channel:'sms',recipient,template,summary:Object.values(data).join(' · '),status:'simulated',created:new Date().toISOString()}))
 },
}
