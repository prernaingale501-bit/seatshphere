import type { Category, Seat } from '../../types'

export const categoryColors:Record<Category,string> = {
 Silver:'#9daec6',Gold:'#be955a',Platinum:'#8b89ce',Recliner:'#63b2a4',VIP:'#ce81a4',
}

export type SeatDisplay = {
 seat:Seat
 score:number
 selected:boolean
 suggested:boolean
 filtered:boolean
}
export type SeatDisplays = ReadonlyMap<string,SeatDisplay>

export function seatStatus({seat,selected}:SeatDisplay) {
 return selected?'Selected':seat.state==='booked'?'Sold':seat.state==='unavailable'?'Unavailable':'Available'
}

export function seatName(display:SeatDisplay) {
 return 'Seat '+display.seat.id+', '+display.seat.category
}
