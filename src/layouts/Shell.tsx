import { useEffect,useState } from 'react'
import { CalendarDays, ChevronDown, Clapperboard, Compass, Film, MapPin, Search, Ticket, UserRound, X } from 'lucide-react'
import { Link, NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom'
import { areas,cities,citySlug,localities } from '../data/mock/localities'
import { useAppDispatch,useAppSelector } from '../hooks/store'
import { actions } from '../store'
import { cinemaRepo,movieRepo } from '../services/repositories'
import type { City } from '../types'
export function Shell(){
 const {city,locality,user,searches}=useAppSelector(s=>s)
 const dispatch=useAppDispatch(),navigate=useNavigate(), location=useLocation()
 const [panel,setPanel]=useState(''),[query,setQuery]=useState('')
 useEffect(()=>{window.scrollTo(0,0);setPanel('')},[location.pathname])
 useEffect(()=>{if(!panel)return;const close=(e:KeyboardEvent)=>{if(e.key==='Escape')setPanel('')};window.addEventListener('keydown',close);return()=>window.removeEventListener('keydown',close)},[panel])
 const select=(next:City,area='')=>{dispatch(actions.location({city:next,locality:area}));if(/^\/(?:[^/]+\/)?cinemas$/.test(location.pathname))navigate('/'+citySlug(next)+'/cinemas');setPanel('');setQuery('')}
 const search=(value:string)=>{dispatch(actions.search(value));navigate('/movies?q='+encodeURIComponent(value));setPanel('')}
 const routes=[['Movies','/movies'],['Cinemas','/'+citySlug(city)+'/cinemas'],['Compare Prices','/compare'],['Offers','/offers'],['My Bookings','/my-bookings']]
 return <><a className="skip-link" href="#main">Skip to content</a><header className="navbar"><div className="nav-inner">
  <Link to="/" className="brand"><span><Ticket size={20}/></span>Seat<span className="brand-accent">Sphere</span></Link>
  <button className="location-button" onClick={()=>{setPanel('location');setQuery('')}}><MapPin size={16}/>{locality||city}<ChevronDown size={13}/></button>
  <nav aria-label="Primary navigation">{routes.map(([title,to])=><NavLink key={title} to={to}>{title}</NavLink>)}</nav>
  <div className="nav-actions"><button className="icon-button" aria-label="Search" onClick={()=>{setPanel('search');setQuery('')}}><Search size={20}/></button><Link aria-label={user?'Profile':'Login'} title={user?'Profile':'Login'} className="icon-button profile-icon" to={user?'/profile':'/login'}><UserRound size={19}/></Link></div>
 </div></header>
 <main id="main"><Outlet/></main>
 <footer className="footer"><div className="wrap footer-inner"><div><Link to="/" className="brand"><span><Ticket size={20}/></span>Seat<span className="brand-accent">Sphere</span></Link><p>Discover. Compare. Book. Enjoy.</p><small>Demo listings, prices and tickets.</small></div><div><Link to="/about">About</Link><Link to="/contact">Contact</Link><Link to="/watchlist">Watchlist</Link><Link to="/partner/register">Cinema partner registration</Link></div><div><Link to="/ai-assistant">Movie recommendations</Link><Link to="/group-planner">Group planner</Link><Link to="/new-releases">New releases</Link><Link to="/partner/dashboard">Partner dashboard</Link><Link to="/admin">Admin demo</Link></div></div></footer>
 <nav className="mobile-nav" aria-label="Mobile navigation">{[['Home','/',Compass],['Movies','/movies',Film],['Cinemas','/'+citySlug(city)+'/cinemas',Clapperboard],['Compare','/compare',Ticket],['Bookings','/my-bookings',CalendarDays]].map(([title,to,Icon])=>{const Glyph=Icon as typeof Film;return <NavLink end={to==='/'} key={String(title)} to={String(to)}><Glyph size={18}/>{String(title)}</NavLink>})}</nav>
 {panel&&<div className="overlay" onClick={()=>setPanel('')}><section className="dialog panel" role="dialog" aria-modal="true" aria-label={panel==='search'?'Search SeatSphere':'Choose location'} onClick={e=>e.stopPropagation()}><button className="icon-button close" aria-label="Close" onClick={()=>setPanel('')}><X size={20}/></button><h2>{panel==='search'?'Search SeatSphere':'Choose your location'}</h2>
  <form onSubmit={e=>{e.preventDefault();if(panel==='search')search(query)}}><input autoFocus aria-label={panel==='search'?'Search movies or cinemas':'Search by area'} placeholder={panel==='search'?'Search movies or cinemas…':'Search by area…'} value={query} onChange={e=>setQuery(e.target.value)}/></form>
  {panel==='location'?<><p className="muted">Cities</p><div className="chips">{cities.filter(c=>c.toLowerCase().includes(query.toLowerCase())).map(c=><button className={'chip '+(city===c&&!locality?'active':'')} key={c} onClick={()=>select(c)}>{c}</button>)}</div><p className="muted">Popular localities</p><div className="chips">{localities.filter(l=>l.toLowerCase().includes(query.toLowerCase())).map(l=><button className={'chip '+(locality===l?'active':'')} key={l} onClick={()=>select(cities.find(c=>areas[c].includes(l))??'Mumbai',l)}>{l}</button>)}</div></>:query.trim()?<div className="search-results">{movieRepo.list().filter(m=>(m.title+' '+m.cast.join(' ')).toLowerCase().includes(query.toLowerCase())).slice(0,5).map(m=><Link key={m.id} onClick={()=>dispatch(actions.search(query))} to={'/movies/'+m.id}><Film size={16}/>{m.title}</Link>)}{cinemaRepo.list().filter(c=>(c.name+' '+c.locality).toLowerCase().includes(query.toLowerCase())).slice(0,5).map(c=><Link key={c.id} onClick={()=>dispatch(actions.search(query))} to={'/cinema/'+c.id}><Clapperboard size={16}/>{c.name}</Link>)}<button className="button secondary" onClick={()=>search(query)}>Search all movies</button></div>:<><p className="muted">Recent searches</p><div className="chips">{searches.map(term=><button className="chip" key={term} onClick={()=>search(term)}>{term}</button>)}{!searches.length&&<span className="muted">Your recent searches will appear here.</span>}</div></>}
 </section></div>}
 </>
}
