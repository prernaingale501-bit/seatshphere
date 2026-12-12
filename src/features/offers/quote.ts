import { coupons } from '../../data/mock/coupons'
import type { Booking, Seat, Show } from '../../types'
export function quote(show:Show,seats:Seat[],code:string,bookings:Booking[],vouchers:string[] = []) {
 const subtotal=seats.reduce((sum,seat)=>sum+seat.price,0)
 const fee=seats.length*24
 const tax=Math.round(fee*.18)
 const coupon=coupons.find(c=>c.code===code.trim().toUpperCase())
 const voucher=vouchers.includes(code.trim().toUpperCase())
 const weekend=[0,6].includes(new Date(show.date+'T12:00:00+05:30').getUTCDay())
 let error=''
 let discount=0
 if(code && !coupon&&!voucher) error='Enter a valid coupon code or an unspent loyalty voucher.'
 else if(coupon && subtotal<coupon.min) error='This offer requires a higher ticket subtotal.'
 else if(coupon?.code==='FIRST50' && bookings.some(b=>b.payment==='successful'&&!b.id.startsWith('SS-DEMO'))) error='This offer is for your first demo booking.'
 else if(coupon?.code==='WEEKEND20'&&!weekend) error='Choose a Saturday or Sunday show for this offer.'
 else if(voucher)discount=Math.min(100,subtotal)
 else if(coupon) discount={MOVIE10:Math.min(100,Math.round(subtotal*.1)),FIRST50:50,GOLD100:100,WEEKEND20:Math.min(150,Math.round(subtotal*.2))}[coupon.code]
 return {subtotal,fee,tax,discount,total:subtotal+fee+tax-discount,error}
}
