import type { Booking, Category, Cinema, City, Format, Movie, PaymentMethod, PaymentStatus, Seat, Show } from '../../types'
export type CompareFilter = {city:City;movieId?:string;date:string;locality?:string;language?:string;format?:Format;category?:Category;from?:string;to?:string;cinemaId?:string}
export type PriceResult = {show:Show;cinema:Cinema;category:Category;price:number;available:number;value:number}
export interface MovieRepository { list():Movie[]; get(id:string):Movie|undefined }
export interface CinemaRepository { list(city?:City):Cinema[]; get(id:string):Cinema|undefined }
export interface ShowtimeRepository { list(filter:CompareFilter):Show[]; get(id:string):Show|undefined }
export interface PriceComparisonRepository { compare(filter:CompareFilter,bookings?:Booking[]):PriceResult[] }
export interface SeatRepository { list(show:Show,bookings?:Booking[]):Seat[] }
export interface BookingRepository { create(show:Show,seatIds:string[],coupon:string,bookings:Booking[],payment:PaymentStatus):Booking; cancel(booking:Booking):Booking }
export interface PaymentRepository { simulate(method:PaymentMethod,outcome:PaymentStatus):Promise<PaymentStatus> }
export type LiveSeatHold = {id:string;expiresAt:string}
export interface LiveBookingGateway {
 holdSeats(showId:string,seatIds:string[],idempotencyKey:string):Promise<LiveSeatHold>
 createPayment(holdId:string,coupon:string):Promise<{sessionId:string}>
 verifyPayment(sessionId:string):Promise<Booking>
 cancelBooking(bookingId:string):Promise<{refundId?:string}>
}
