import type { Seat, Show } from '../../types'
import { auditoriumFor } from '../../features/seat-selection/auditorium'
import { seatPrice } from './prices'

export function makeSeats(show:Show):Seat[] {
 return auditoriumFor(show).rows.flatMap(row=>row.places.map(place=>({
  ...place,
  price:seatPrice(show,place.category),
  state:show.seed%29===0?'booked':(place.row*13+place.col*7+show.seed)%31===0?'unavailable':(place.row*13+place.col*7+show.seed)%19<4?'booked':'available',
 })))
}
