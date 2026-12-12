import { useMemo } from 'react'
import { useAppSelector } from './store'
import { priceRepo } from '../services/repositories'
import { today } from '../utils/format'
export function usePrices(){
 const {city,bookings,managedMovies,managedCinemas,managedShows,holds,seatOverrides}=useAppSelector(s=>s)
 return useMemo(()=>{
  const all=priceRepo.compare({city,date:today},bookings)
  const moviePrices=new Map<string,number>(),cinemaPrices=new Map<string,number>()
  for(const {show,price} of all){
   if(!moviePrices.has(show.movieId))moviePrices.set(show.movieId,price)
   if(!cinemaPrices.has(show.cinemaId))cinemaPrices.set(show.cinemaId,price)
  }
  return {all,moviePrices,cinemaPrices}
 },[city,bookings,managedMovies,managedCinemas,managedShows,holds,seatOverrides])
}
