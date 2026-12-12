import { configureStore, createSlice, type PayloadAction } from '@reduxjs/toolkit'
import type { Booking, City, Draft, LoyaltyEntry, Movie, Cinema, NotificationLog, PartnerApplication, PaymentMethod, PaymentStatus, RefundRecord, Referral, SeatHold, Show, SupportTicket, User } from '../types'
import { demoUser } from '../data/mock/users'
import { sampleBookings } from '../data/mock/bookings'
import { categoryFromValue } from '../data/mock/ticketCategories'
type PaymentAttempt={id:string;showId:string;method:PaymentMethod;status:PaymentStatus;created:string}
type SeatSelection={showId:string;seatIds:string[];quantity:number}
type State={seatSelection:SeatSelection|null;paymentAttempts:PaymentAttempt[];city:City;locality:string;watchlist:string[];favorites:string[];bookings:Booking[];draft:Draft|null;user:User|null;viewed:string[];searches:string[];alerts:{id:string;movieId:string;target:number;created:string}[];feedback:string[];partners:PartnerApplication[];managedMovies:Movie[];managedCinemas:Cinema[];managedShows:Show[];holds:SeatHold[];seatOverrides:Record<string,'available'|'unavailable'>;supportTickets:SupportTicket[];refunds:RefundRecord[];loyalty:Record<string,LoyaltyEntry[]>;referrals:Referral[];notificationLog:NotificationLog[]}
const initial:State={seatSelection:null,paymentAttempts:[],city:'Mumbai',locality:'',watchlist:[],favorites:[],bookings:sampleBookings,draft:null,user:null,viewed:[],searches:[],alerts:[],feedback:[],partners:[],managedMovies:[],managedCinemas:[],managedShows:[],holds:[],seatOverrides:{},supportTickets:[],refunds:[],loyalty:{},referrals:[],notificationLog:[]}
const storageKey='seatsphere-v1'
export function persisted():State {
 try {
  const saved:Partial<State>=JSON.parse(localStorage.getItem(storageKey)??'{}')
  const bookings=(saved.bookings??initial.bookings).map(booking=>({...booking,seats:booking.seats.map(seat=>({
   ...seat,category:categoryFromValue(seat.category)??seat.category,
  }))}))
  return {...initial,...saved,bookings,alerts:(saved.alerts??[]).map((a,index)=>({...a,id:a.id??`legacy-alert-${index}`,created:a.created??new Date().toISOString()})),partners:saved.partners??[],managedMovies:saved.managedMovies??[],managedCinemas:saved.managedCinemas??[],managedShows:saved.managedShows??[],holds:saved.holds??[],seatOverrides:saved.seatOverrides??{},supportTickets:saved.supportTickets??[],refunds:saved.refunds??[],loyalty:saved.loyalty??{},referrals:saved.referrals??[],notificationLog:saved.notificationLog??[],user:saved.user?{...demoUser,...saved.user}:null}
 } catch {return initial}
}
const toggle=(list:string[],id:string)=>list.includes(id)?list.filter(x=>x!==id):[id,...list]
const slice=createSlice({name:'demo',initialState:persisted(),reducers:{
 location:(s,a:PayloadAction<{city:City;locality:string}>)=>{Object.assign(s,a.payload)},
 watch:(s,a:PayloadAction<string>)=>{s.watchlist=toggle(s.watchlist,a.payload)},
 favorite:(s,a:PayloadAction<string>)=>{s.favorites=toggle(s.favorites,a.payload)},
 seatSelection:(s,a:PayloadAction<SeatSelection|null>)=>{s.seatSelection=a.payload},
 draft:(s,a:PayloadAction<Draft|null>)=>{s.draft=a.payload},
 paymentAttempt:(s,a:PayloadAction<PaymentAttempt>)=>{s.paymentAttempts=[a.payload,...s.paymentAttempts].slice(0,35)},
 booking:(s,a:PayloadAction<Booking>)=>{s.bookings=[a.payload,...persisted().bookings.filter(b=>b.id!==a.payload.id)]},
 user:(s,a:PayloadAction<User|null>)=>{s.user=a.payload},
 viewed:(s,a:PayloadAction<string>)=>{s.viewed=[a.payload,...s.viewed.filter(x=>x!==a.payload)].slice(0,8)},
 search:(s,a:PayloadAction<string>)=>{if(a.payload.trim())s.searches=[a.payload,...s.searches.filter(x=>x!==a.payload)].slice(0,8)},
 alert:(s,a:PayloadAction<State['alerts'][number]>)=>{s.alerts=[a.payload,...s.alerts.filter(t=>t.movieId!==a.payload.movieId)]},
 removeAlert:(s,a:PayloadAction<string>)=>{s.alerts=s.alerts.filter(t=>t.id!==a.payload)},
 feedback:(s,a:PayloadAction<string>)=>{s.feedback.push(a.payload)},
 partner:(s,a:PayloadAction<PartnerApplication>)=>{s.partners=[a.payload,...s.partners.filter(p=>p.id!==a.payload.id)]},
 partnerStatus:(s,a:PayloadAction<{id:string;status:PartnerApplication['status']}>)=>{const p=s.partners.find(p=>p.id===a.payload.id);if(p)p.status=a.payload.status},
 managedMovie:(s,a:PayloadAction<Movie>)=>{s.managedMovies=[a.payload,...s.managedMovies.filter(m=>m.id!==a.payload.id)]},
 removeManagedMovie:(s,a:PayloadAction<string>)=>{s.managedMovies=s.managedMovies.filter(m=>m.id!==a.payload)},
 managedCinema:(s,a:PayloadAction<Cinema>)=>{s.managedCinemas=[a.payload,...s.managedCinemas.filter(c=>c.id!==a.payload.id)]},
 removeManagedCinema:(s,a:PayloadAction<string>)=>{s.managedCinemas=s.managedCinemas.filter(c=>c.id!==a.payload)},
 managedShow:(s,a:PayloadAction<Show>)=>{s.managedShows=[a.payload,...s.managedShows.filter(show=>show.id!==a.payload.id)]},
 removeManagedShow:(s,a:PayloadAction<string>)=>{s.managedShows=s.managedShows.filter(show=>show.id!==a.payload)},
 seatOverride:(s,a:PayloadAction<{showId:string;seatId:string;state:'available'|'unavailable'}>)=>{s.seatOverrides[`${a.payload.showId}:${a.payload.seatId}`]=a.payload.state},
 hold:(s,a:PayloadAction<SeatHold>)=>{s.holds=[...s.holds.filter(h=>h.id!==a.payload.id&&Date.parse(h.expiresAt)>Date.now()),a.payload]},
 releaseHold:(s,a:PayloadAction<string>)=>{s.holds=s.holds.filter(h=>h.id!==a.payload)},
 supportTicket:(s,a:PayloadAction<SupportTicket>)=>{s.supportTickets=[a.payload,...s.supportTickets]},
 resolveTicket:(s,a:PayloadAction<{id:string;reply:string}>)=>{const t=s.supportTickets.find(t=>t.id===a.payload.id);if(t){t.status='resolved';t.reply=a.payload.reply}},
 refund:(s,a:PayloadAction<RefundRecord>)=>{s.refunds=[a.payload,...s.refunds.filter(r=>r.id!==a.payload.id)]},
 refundStatus:(s,a:PayloadAction<{id:string;status:RefundRecord['status']}>)=>{const r=s.refunds.find(r=>r.id===a.payload.id);if(r)r.status=a.payload.status},
 loyaltyEntry:(s,a:PayloadAction<{userId:string;entry:LoyaltyEntry}>)=>{s.loyalty[a.payload.userId]=[a.payload.entry,...(s.loyalty[a.payload.userId]??[])]},
 loyaltyPoints:(s,a:PayloadAction<number>)=>{if(s.user)s.user.loyaltyPoints=Math.max(0,s.user.loyaltyPoints+a.payload)},
 voucher:(s,a:PayloadAction<string>)=>{if(s.user&&!s.user.vouchers.includes(a.payload))s.user.vouchers.push(a.payload)},
 consumeVoucher:(s,a:PayloadAction<string>)=>{if(s.user)s.user.vouchers=s.user.vouchers.filter(code=>code!==a.payload)},
 referral:(s,a:PayloadAction<Referral>)=>{if(!s.referrals.some(r=>r.email===a.payload.email&&r.referrerId===a.payload.referrerId))s.referrals.unshift(a.payload)},
 notification:(s,a:PayloadAction<NotificationLog>)=>{s.notificationLog=[a.payload,...s.notificationLog].slice(0,100)},
}})
export const actions=slice.actions
export const store=configureStore({reducer:slice.reducer})
store.subscribe(()=>{try{localStorage.setItem(storageKey,JSON.stringify(store.getState()))}catch{/* The current session remains usable if browser storage is unavailable. */}})
export type RootState=ReturnType<typeof store.getState>
export type AppDispatch=typeof store.dispatch
