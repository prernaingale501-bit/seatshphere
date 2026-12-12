import type { Booking } from '../../types'
import { shows } from './shows'
import { makeSeats } from './seats'
import { day } from '../../utils/format'
const example = shows.find(show=>show.seed%29!==0)!
const seat = makeSeats(example).find(s=>s.state==='available')!
export const sampleBookings:Booking[] = [
 {id:'SS-DEMO-PAST',show:{...example,date:day(-4)},seats:[seat],total:seat.price+30,status:'completed',payment:'successful',created:day(-5)},
 {id:'SS-DEMO-CANCELLED',show:example,seats:[seat],total:seat.price+30,status:'cancelled',payment:'successful',created:day(-2)},
]
