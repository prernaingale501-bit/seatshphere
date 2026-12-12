import type { Booking, Cinema } from '../../types'
export function cancelDemoBooking(booking:Booking,cinema:Cinema|undefined,now=Date.now()):Booking {
 const showStart=new Date(booking.show.date+'T'+booking.show.time+':00+05:30').getTime()
 if(booking.status!=='confirmed'||!cinema?.facilities.includes('Cancellation')||showStart-now<2*3600000) {
  throw new Error('Demo cancellation requires an eligible cinema and at least two hours before showtime.')
 }
 return {...booking,status:'cancelled'}
}
