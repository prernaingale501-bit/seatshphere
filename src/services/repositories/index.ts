import { movies } from '../../data/mock/movies'
import { cinemas } from '../../data/mock/cinemas'
import { shows } from '../../data/mock/shows'
import { makeSeats } from '../../data/mock/seats'
import { quote } from '../../features/offers/quote'
import type { BookingRepository,CinemaRepository,MovieRepository,SeatRepository,ShowtimeRepository } from '../api/contracts'
import { apiConfig } from '../api/config'
import { createPriceComparison } from '../../features/price-comparison/engine'
import { cancelDemoBooking } from '../../features/booking/cancellation'
export { paymentRepo } from '../../features/payments/simulate'
if(apiConfig.provider!=='mock') throw new Error('Install a live repository adapter before enabling a live provider.')
export const movieRepo:MovieRepository={list:()=>movies,get:id=>movies.find(m=>m.id===id)}
const cinemaIndex=new Map(cinemas.map(c=>[c.id,c]))
const showIndex=new Map(shows.map(s=>[s.id,s]))
export const cinemaRepo:CinemaRepository={list:city=>cinemas.filter(c=>!city||city==='Mumbai'||c.city===city),get:id=>cinemaIndex.get(id)}
export const showRepo:ShowtimeRepository={
 get:id=>showIndex.get(id),
 list:f=>shows.filter(s=>{
  const c=cinemaIndex.get(s.cinemaId)!
  return s.date===f.date&&(f.city==='Mumbai'||c.city===f.city)&&(!f.locality||c.locality===f.locality)&&
   (!f.movieId||s.movieId===f.movieId)&&(!f.language||s.language===f.language)&&(!f.format||s.format===f.format)&&
   (!f.from||s.time>=f.from)&&(!f.to||s.time<=f.to)&&(!f.cinemaId||s.cinemaId===f.cinemaId)
 }),
}
export const seatRepo:SeatRepository={list:(show,bookings=[])=>{
 const booked=new Set(bookings.filter(b=>b.show.id===show.id&&b.status==='confirmed').flatMap(b=>b.seats.map(s=>s.id)))
 return makeSeats(show).map(s=>booked.has(s.id)?{...s,state:'booked'}:s)
}}
export const priceRepo=createPriceComparison(showRepo,cinemaRepo,seatRepo)
export const bookingRepo:BookingRepository={
 create:(show,ids,coupon,bookings,payment)=>{
  if(payment!=='successful') throw new Error('Successful demo payment is required.')
  if(!ids.length||ids.length>10||new Set(ids).size!==ids.length) throw new Error('Choose between one and ten different seats.')
  const selected=seatRepo.list(show,bookings).filter(s=>s.state==='available'&&ids.includes(s.id))
  if(selected.length!==ids.length) throw new Error('Some seats are no longer available. Please select again.')
  const totals=quote(show,selected,coupon,bookings)
  if(totals.error) throw new Error(totals.error)
  return {id:'SS-'+crypto.randomUUID().slice(0,12).toUpperCase(),show,seats:selected,coupon,total:totals.total,status:'confirmed',payment,created:new Date().toISOString()}
 },
 cancel:booking=>cancelDemoBooking(booking,cinemaIndex.get(booking.show.cinemaId)),
}
