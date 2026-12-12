import { configureStore, createSlice, type PayloadAction } from '@reduxjs/toolkit'
import type { Booking, City, Draft, PaymentMethod, PaymentStatus } from '../types'
import { demoUser } from '../data/mock/users'
import { sampleBookings } from '../data/mock/bookings'
import { categoryFromValue } from '../data/mock/ticketCategories'
type User = typeof demoUser
type PaymentAttempt={id:string;showId:string;method:PaymentMethod;status:PaymentStatus;created:string}
type SeatSelection={showId:string;seatIds:string[];quantity:number}
type State={seatSelection:SeatSelection|null;paymentAttempts:PaymentAttempt[];city:City;locality:string;watchlist:string[];favorites:string[];bookings:Booking[];draft:Draft|null;user:User|null;viewed:string[];searches:string[];alerts:{movieId:string;target:number}[];feedback:string[]}
const initial:State={seatSelection:null,paymentAttempts:[],city:'Mumbai',locality:'',watchlist:[],favorites:[],bookings:sampleBookings,draft:null,user:null,viewed:[],searches:[],alerts:[],feedback:[]}
const storageKey='seatsphere-v1'
export function persisted():State {
 try {
  const saved:Partial<State>=JSON.parse(localStorage.getItem(storageKey)??'{}')
  const bookings=(saved.bookings??initial.bookings).map(booking=>({...booking,seats:booking.seats.map(seat=>({
   ...seat,category:categoryFromValue(seat.category)??seat.category,
  }))}))
  return {...initial,...saved,bookings}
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
 feedback:(s,a:PayloadAction<string>)=>{s.feedback.push(a.payload)},
}})
export const actions=slice.actions
export const store=configureStore({reducer:slice.reducer})
store.subscribe(()=>{try{localStorage.setItem(storageKey,JSON.stringify(store.getState()))}catch{/* The current session remains usable if browser storage is unavailable. */}})
export type RootState=ReturnType<typeof store.getState>
export type AppDispatch=typeof store.dispatch
