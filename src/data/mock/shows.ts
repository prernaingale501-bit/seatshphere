import { cinemas } from './cinemas'
import { movies } from './movies'
import { formatPremiums } from './prices'
import { day } from '../../utils/format'
import type { Show } from '../../types'
const slots = ['10:30','12:30','15:15','18:45','21:30']
export const shows:Show[] = Array.from({length:7},(_,date) => {
 const scheduledDate=day(date)
 const dayNumber=Math.round(Date.parse(scheduledDate)/86400000)
 return cinemas.flatMap((cinema,c) =>
 movies.filter((m,i) => !m.upcoming && (i<6 || (i+c)%3===0)).flatMap((movie,m) =>
 Array.from({length:3},(_,s) => {
   const seed = c*79+m*101+s*19+dayNumber*53
   const format = s<2?'2D':cinema.formats[(c+m+dayNumber)%cinema.formats.length]
   const base=(seed%29===0?89:119+(seed%22)*5)+formatPremiums[format]
   return { id:`s${scheduledDate}-${cinema.id}-${movie.id}-${s}`,movieId:movie.id,cinemaId:cinema.id,date:scheduledDate,time:slots[(s*2+c+m)%slots.length],language:movie.languages[(s+dayNumber)%movie.languages.length],format,screen:(m+s)%cinema.screens+1,base,seed,categoryPrices:format==='2D'?undefined:{Gold:base+50,Platinum:base+105} }
 })))
})
 .flat()
