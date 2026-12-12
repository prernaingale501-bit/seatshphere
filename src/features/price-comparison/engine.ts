import type { CinemaRepository,PriceComparisonRepository,SeatRepository,ShowtimeRepository } from '../../services/api/contracts'
export function createPriceComparison(showRepo:ShowtimeRepository,cinemaRepo:CinemaRepository,seatRepo:SeatRepository):PriceComparisonRepository {
 return {compare:(filter,bookings=[])=>showRepo.list(filter).flatMap(show=>{
 const seats=seatRepo.list(show,bookings).filter(s=>s.state==='available'&&(!filter.category||s.category===filter.category))
 if(!seats.length) return []
 const cheapest=seats.reduce((best,s)=>s.price<best.price?s:best)
 const cinema=cinemaRepo.get(show.cinemaId)!
 return [{show,cinema,category:cheapest.category,price:cheapest.price,available:seats.length,value:cinema.rating*100/cheapest.price}]
}).sort((a,b)=>a.price-b.price||a.show.time.localeCompare(b.show.time)||a.show.id.localeCompare(b.show.id))}
}
