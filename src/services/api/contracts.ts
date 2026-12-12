import type { Booking, Category, Cinema, City, Format, LoyaltyEntry, Movie, PartnerApplication, PaymentMethod, PaymentStatus, RefundRecord, Seat, SeatHold, Show, SupportTicket, User } from '../../types'
export type CompareFilter = {city:City;movieId?:string;date:string;locality?:string;language?:string;format?:Format;category?:Category;from?:string;to?:string;cinemaId?:string}
export type PriceResult = {show:Show;cinema:Cinema;category:Category;price:number;available:number;value:number}
export interface MovieRepository { list():Movie[]; get(id:string):Movie|undefined }
export interface CinemaRepository { list(city?:City):Cinema[]; get(id:string):Cinema|undefined }
export interface ShowtimeRepository { list(filter:CompareFilter):Show[]; get(id:string):Show|undefined }
export interface PriceComparisonRepository { compare(filter:CompareFilter,bookings?:Booking[]):PriceResult[] }
export interface SeatRepository { list(show:Show,bookings?:Booking[],exceptHoldId?:string):Seat[] }
export interface BookingRepository { create(show:Show,seatIds:string[],coupon:string,bookings:Booking[],payment:PaymentStatus,holdId?:string,vouchers?:string[]):Booking; cancel(booking:Booking):Booking }
export interface PaymentRepository { simulate(method:PaymentMethod,outcome:PaymentStatus):Promise<PaymentStatus> }
export type LiveSeatHold = {id:string;expiresAt:string}
export interface LiveBookingGateway {
 holdSeats(showId:string,seatIds:string[],idempotencyKey:string):Promise<LiveSeatHold>
 releaseHold(holdId:string):Promise<void>
 createPayment(holdId:string,coupon:string):Promise<{sessionId:string}>
 verifyPayment(sessionId:string):Promise<Booking>
 cancelBooking(bookingId:string,idempotencyKey:string):Promise<RefundRecord>
}
export interface AuthRepository { signIn(email:string,password:string):Promise<User>; register(name:string,email:string,password:string):Promise<User>; signOut():Promise<void> }
export interface NotificationRepository { sendEmail(to:string,template:string,data:Record<string,string>):Promise<void>; sendSms(to:string,template:string,data:Record<string,string>):Promise<void> }
export interface SupportRepository { create(input:Omit<SupportTicket,'id'|'status'|'created'>):Promise<SupportTicket>; reply(ticketId:string,message:string):Promise<SupportTicket> }
export interface LoyaltyRepository { balance(userId:string):Promise<number>; earn(userId:string,reason:string):Promise<LoyaltyEntry>; redeem(userId:string,points:number):Promise<void> }
export interface PartnerRepository { apply(input:Omit<PartnerApplication,'id'|'status'|'created'>):Promise<PartnerApplication>; review(id:string,status:PartnerApplication['status']):Promise<PartnerApplication> }
