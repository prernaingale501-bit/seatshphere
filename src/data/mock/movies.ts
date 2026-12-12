import type { Movie } from '../../types'
import { day } from '../../utils/format'
const artBase = `${import.meta.env.BASE_URL}art/`
const titles = [
  ['The Last Horizon','Sci-fi','Adventure','An engineer ventures beyond a dying planet and discovers a signal that could change humanity’s future.'],
  ['Shadow Protocol','Action','Thriller','A former intelligence officer follows a trail of intercepted messages across a city that has erased his past.'],
  ['Echoes of Silence','Drama','Mystery','A sound archivist returns to her coastal hometown after receiving a recording from a missing friend.'],
  ['Crimson Night','Thriller','Crime','An investigative reporter has one night to find a witness before the city’s power returns.'],
  ['The Lost Kingdom','Adventure','Fantasy','An unlikely expedition discovers a sanctuary deep in the Western Ghats.'],
  ['Pages of Us','Romance','Drama','A bookseller finds an unfinished love story in the margin of a secondhand novel.'],
  ['Monsoon Letters','Romance','Drama'],['After Midnight','Crime','Thriller'],['City of Glass','Mystery','Drama'],['A Little More Time','Comedy','Romance'],
  ['Northbound','Adventure','Drama'],['Paper Planets','Animation','Family'],['The Quiet Tide','Drama','Mystery'],['Runway 09','Action','Thriller'],
  ['Orchard Road','Family','Comedy'],['Almost Home','Drama','Family'],['Neon Harbour','Sci-fi','Thriller'],['Palace of Winds','Fantasy','Adventure'],
  ['Summer Before Dawn','Romance','Drama'],['Midnight Masala','Comedy','Family'],['The Blue Archive','Mystery','Sci-fi'],['Salt and Sun','Adventure','Drama'],
]
export const movies:Movie[] = titles.map(([title,g1,g2,story],i) => ({
  id:title.toLowerCase().replaceAll(' ','-'),title,genres:[g1,g2],rating:[8.9,8.6,8.4,8.2,8.7,8.1][i%6]-(i>10?.2:0),duration:[148,132,114,126,143,112][i%6],
  languages:i%4===0?['English','Hindi']:i%4===1?['Hindi','English']:i%4===2?['English','Marathi']:['Hindi','Tamil'],
  certification:['UA 13+','UA 16+','U','A'][i%4],release:day(i<16?-3-i*3:6+(i-16)*8),
  synopsis:story ?? `In ${title}, two strangers cross paths just as their lives begin to change, setting in motion a choice neither expected.`,
  cast:[['Aarav Sen','Mira Joshi','Dev Kapur'],['Kabir Rao','Tara Mehta','Neil Sethi'],['Ira Desai','Nikhil Shah','Anya Roy']][i%3],
  director:['Rohan Iyer','Leena Rao','Sana Khanna','Arjun Mehta'][i%4],
  trailerUrl:import.meta.env.BASE_URL+'trailers/'+title.toLowerCase().replaceAll(' ','-')+'.mp4?v=2',
  poster:artBase+'poster-'+(i%6+1)+'.jpg',banner:i===0?artBase+'horizon.jpg':artBase+'poster-'+(i%6+1)+'.jpg',popularity:100-i*3,upcoming:i>=16,
}))
