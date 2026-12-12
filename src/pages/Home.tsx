import { ArrowRight, ChevronLeft, ChevronRight, Clapperboard, MapPin, Play, Sparkles, Star, Ticket, TrendingUp } from 'lucide-react'
import { useState } from 'react'
import { Link } from 'react-router-dom'
import { motion } from 'framer-motion'
import { cinemaRepo,movieRepo } from '../services/repositories'
import { useAppSelector } from '../hooks/store'
import { usePrices } from '../hooks/prices'
import { dateLabel,durationLabel,money } from '../utils/format'
import { citySlug } from '../data/mock/localities'
import { offers } from '../data/mock/offers'
import { Heading,MovieCard } from '../components/ui'
import { CinemaCard,DealCard } from '../components/CatalogCards'
import { Trailer } from '../components/Trailer'
export function Home(){
 const city=useAppSelector(s=>s.city),locality=useAppSelector(s=>s.locality)
 const {all,moviePrices,cinemaPrices}=usePrices()
 const movies=movieRepo.list(),cinemas=cinemaRepo.list(city)
 const [active,setActive]=useState(0),[trailer,setTrailer]=useState(false)
 const hero=movies[active]
 const priceCards=movies.filter(m=>moviePrices.has(m.id)).slice(0,4)
 const cinemaPath='/'+citySlug(city)+'/cinemas'
 const renderMovies=(start:number,end:number)=>movies.slice(start,end).map(m=><MovieCard key={m.id} movie={m} price={moviePrices.get(m.id)}/>)
 return <>
  <section className="hero" style={{backgroundImage:`linear-gradient(90deg,#0b0b0d 0%,rgba(11,11,13,.9) 17%,rgba(11,11,13,.22) 54%,transparent 80%),linear-gradient(0deg,#0b0b0d 0%,transparent 36%),url("${hero.banner}")`}}>
   <div className="wrap hero-inner"><motion.div className="hero-copy" key={hero.id} initial={{opacity:0,y:8}} animate={{opacity:1,y:0}} transition={{duration:.24}}>
    <span className="feature-label"><span/> NOW SHOWING</span><h1>{hero.title}</h1><div className="hero-meta"><span className="gold"><Star size={15} fill="currentColor"/> {hero.rating.toFixed(1)}</span><span>{hero.genres.join(' / ')}</span><span>{durationLabel(hero.duration)}</span><span>{hero.languages.join(', ')}</span><span>{dateLabel(hero.release)}</span><span className="tag">{hero.certification}</span></div>
    <p>{hero.synopsis}</p><div className="hero-actions"><Link className="button primary" to={'/compare?movie='+hero.id}><Ticket size={17}/> Book Tickets</Link><button className="button glass" onClick={()=>setTrailer(true)}><Play size={16} fill="currentColor"/> Watch Trailer</button><Link className="hero-explore" to={'/movies/'+hero.id}>Explore movie <ArrowRight size={15}/></Link></div>
   </motion.div><div className="hero-controls"><div className="dots">{movies.slice(0,3).map((m,i)=><button className={i===active?'selected':''} aria-label={'Feature '+m.title} aria-pressed={i===active} key={m.id} onClick={()=>setActive(i)}/>)}</div><div className="arrows"><button className="icon-button" aria-label="Previous featured movie" onClick={()=>setActive((active+2)%3)}><ChevronLeft size={19}/></button><button className="icon-button" aria-label="Next featured movie" onClick={()=>setActive((active+1)%3)}><ChevronRight size={19}/></button></div></div></div>
  </section>
  <div className="wrap home-content">
   <section className="quick-nav" aria-label="Explore SeatSphere"><Link to="/compare"><span><Ticket size={21}/></span><div><strong>Compare ticket prices</strong><small>Find the lowest price in {city}</small></div><ArrowRight size={16}/></Link><Link to={cinemaPath}><span><MapPin size={21}/></span><div><strong>Explore cinemas</strong><small>Find a great screen near you</small></div><ArrowRight size={16}/></Link><Link to="/offers"><span><Sparkles size={21}/></span><div><strong>Movie offers</strong><small>Save on your next movie night</small></div><ArrowRight size={16}/></Link></section>
   <section className="home-section"><div className="eyebrow"><TrendingUp size={15}/> IN THE SPOTLIGHT</div><Heading title="Trending Movies" subtitle="The films everyone is talking about." to="/movies?tab=Trending" action="Explore all movies"/><div className="movie-grid home-movies">{renderMovies(0,6)}</div></section>
   <section className="home-section"><div className="eyebrow"><Ticket size={15}/> CITY-WIDE PRICE COMPARISON</div><Heading title={'Lowest Ticket Prices in '+city} subtitle={city==='Mumbai'?'Today’s cheapest available shows across Mumbai, Thane and Navi Mumbai.':`Today’s cheapest available shows across ${city}.`} to="/compare" action="Compare all prices"/><div className="deal-grid">{priceCards.map(m=>{const results=all.filter(r=>r.show.movieId===m.id);return <DealCard key={m.id} result={results[0]} movie={m} checked={new Set(results.map(r=>r.cinema.id)).size}/>})}</div></section>
   <section className="home-section"><div className="eyebrow"><Clapperboard size={15}/> ON THE BIG SCREEN</div><Heading title="Popular Cinemas" to={cinemaPath}/><div className="three-grid">{[...cinemas].sort((a,b)=>b.rating-a.rating).slice(0,3).map(c=><CinemaCard key={c.id} cinema={c} price={cinemaPrices.get(c.id)}/>)}</div></section>
   <section className="home-section"><Heading title="Best Movie Deals" to="/offers"/><div className="deal-grid">{offers.map(o=><Link className="panel offer-card" key={o.code} to={'/offers/'+o.code}><span className="gold">{o.kind}</span><h3>{o.title}</h3><span className="coupon">{o.code}</span></Link>)}</div></section>
   <section className="home-section"><Heading title="Coming Soon" to="/new-releases"/><div className="movie-grid home-movies">{renderMovies(16,22)}</div></section>
   <section className="home-section"><Heading title="Best-Value Shows" subtitle="A balance of cinema rating and ticket price." to="/compare?sort=value"/><div className="three-grid">{[...all].sort((a,b)=>b.value-a.value).slice(0,3).map(r=><Link key={r.show.id} className="panel value-card" to={'/show/'+r.show.id}><strong>{movieRepo.get(r.show.movieId)?.title}</strong><span className="muted">{r.cinema.name}</span><span className="gold">{money(r.price)} <ArrowRight size={15}/></span></Link>)}</div></section>
   <section className="home-section"><Heading title="Recommended Movies" to="/ai-assistant" action="Find my next movie"/><div className="movie-grid home-movies">{renderMovies(6,12)}</div></section>
   <section className="home-section"><Heading title="Nearby Cinemas" subtitle={locality?'Starting with cinemas in '+locality:'Sorted by demo distance.'} to={cinemaPath}/><div className="three-grid">{[...cinemas].sort((a,b)=>Number(b.locality===locality)-Number(a.locality===locality)||a.distance-b.distance).slice(0,3).map(c=><CinemaCard key={c.id} cinema={c} price={cinemaPrices.get(c.id)}/>)}</div></section>
   <section className="home-section"><Heading title="Upcoming Releases" to="/new-releases"/><div className="chips">{movies.filter(m=>m.upcoming).map(m=><Link key={m.id} className="chip" to={'/movies/'+m.id}>{dateLabel(m.release)} · {m.title}</Link>)}</div></section>
  </div>{trailer&&<Trailer movie={hero} close={()=>setTrailer(false)}/>}</>
}
