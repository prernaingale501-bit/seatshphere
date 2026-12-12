import type { Booking, LoyaltyEntry, PartnerApplication, RefundRecord, SeatHold, SupportTicket, User } from '../../types'
import type { LiveBookingGateway } from './contracts'
import { createApiClient } from './client'
import { apiConfig } from './config'

export function createLiveApi(baseUrl:string,fetcher:typeof fetch=fetch){
 const {request}=createApiClient(baseUrl,fetcher)
 const bookings:LiveBookingGateway={
  holdSeats:(showId,seatIds,idempotencyKey)=>request<SeatHold>('/holds',{method:'POST',headers:{'Idempotency-Key':idempotencyKey},body:JSON.stringify({showId,seatIds})}),
  releaseHold:holdId=>request<void>(`/holds/${encodeURIComponent(holdId)}`,{method:'DELETE'}),
  createPayment:(holdId,coupon)=>request<{sessionId:string}>('/payments/sessions',{method:'POST',body:JSON.stringify({holdId,coupon})}),
  verifyPayment:sessionId=>request<Booking>('/payments/verify',{method:'POST',body:JSON.stringify({sessionId})}),
  cancelBooking:(bookingId,idempotencyKey)=>request<RefundRecord>(`/bookings/${encodeURIComponent(bookingId)}/cancellation`,{method:'POST',headers:{'Idempotency-Key':idempotencyKey}}),
 }
 return {
  bookings,
  auth:{
   signIn:(email:string,password:string)=>request<User>('/auth/session',{method:'POST',body:JSON.stringify({email,password})}),
   register:(name:string,email:string,password:string)=>request<User>('/auth/registration',{method:'POST',body:JSON.stringify({name,email,password})}),
   signOut:()=>request<void>('/auth/session',{method:'DELETE'}),
  },
  catalog:{
   movies:()=>request<unknown[]>('/movies'),
   cinemas:()=>request<unknown[]>('/cinemas'),
   showtimes:()=>request<unknown[]>('/showtimes'),
   seats:(showId:string)=>request<unknown[]>(`/showtimes/${encodeURIComponent(showId)}/seats`),
  },
  notifications:{
   email:(to:string,template:string,data:Record<string,string>)=>request<void>('/notifications/email',{method:'POST',body:JSON.stringify({to,template,data})}),
   sms:(to:string,template:string,data:Record<string,string>)=>request<void>('/notifications/sms',{method:'POST',body:JSON.stringify({to,template,data})}),
  },
  support:{
   create:(input:Omit<SupportTicket,'id'|'status'|'created'>)=>request<SupportTicket>('/support/tickets',{method:'POST',body:JSON.stringify(input)}),
   reply:(ticketId:string,message:string)=>request<SupportTicket>(`/support/tickets/${encodeURIComponent(ticketId)}/replies`,{method:'POST',body:JSON.stringify({message})}),
  },
  partners:{
   apply:(input:Omit<PartnerApplication,'id'|'status'|'created'>)=>request<PartnerApplication>('/partners/applications',{method:'POST',body:JSON.stringify(input)}),
   review:(id:string,status:PartnerApplication['status'])=>request<PartnerApplication>(`/partners/applications/${encodeURIComponent(id)}`,{method:'PATCH',body:JSON.stringify({status})}),
  },
  loyalty:{
   balance:(userId:string)=>request<{points:number}>(`/loyalty/${encodeURIComponent(userId)}`).then(x=>x.points),
   earn:(userId:string,reason:string)=>request<LoyaltyEntry>('/loyalty/entries',{method:'POST',body:JSON.stringify({userId,reason})}),
   redeem:(userId:string,points:number)=>request<void>(`/loyalty/${encodeURIComponent(userId)}/redemptions`,{method:'POST',body:JSON.stringify({points})}),
  },
 }
}

export function createConfiguredLiveApi(fetcher:typeof fetch=fetch){
 if(apiConfig.provider!=='live')throw new Error('Set VITE_DATA_PROVIDER=live to create the live API adapter.')
 return createLiveApi(apiConfig.baseUrl,fetcher)
}
