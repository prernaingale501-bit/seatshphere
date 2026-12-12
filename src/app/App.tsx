import { lazy,Suspense } from 'react'
import { Link,Route,Routes,useParams } from 'react-router-dom'
import { MotionConfig } from 'framer-motion'
import { Shell } from '../layouts/Shell'
import { Home } from '../pages/Home'
import { Empty } from '../components/ui'
const Movies=lazy(()=>import('../pages/Movies').then(m=>({default:m.Movies})))
const MovieDetails=lazy(()=>import('../pages/Movies').then(m=>({default:m.MovieDetails})))
const Cinemas=lazy(()=>import('../pages/Cinemas').then(m=>({default:m.Cinemas})))
const CinemaDetails=lazy(()=>import('../pages/Cinemas').then(m=>({default:m.CinemaDetails})))
const Compare=lazy(()=>import('../pages/Compare').then(m=>({default:m.Compare})))
const ShowDetails=lazy(()=>import('../pages/BookingFlow').then(m=>({default:m.ShowDetails})))
const Seats=lazy(()=>import('../pages/SeatSelectionPage'))
const Checkout=lazy(()=>import('../pages/BookingFlow').then(m=>({default:m.Checkout})))
const Bookings=lazy(()=>import('../pages/Tickets').then(m=>({default:m.Bookings})))
const DigitalTicket=lazy(()=>import('../pages/Tickets').then(m=>({default:m.DigitalTicket})))
const Offers=lazy(()=>import('../pages/Extras').then(m=>({default:m.Offers})))
const Auth=lazy(()=>import('../pages/Extras').then(m=>({default:m.Auth})))
const Profile=lazy(()=>import('../pages/Extras').then(m=>({default:m.Profile})))
const Assistant=lazy(()=>import('../pages/Extras').then(m=>({default:m.Assistant})))
const GroupPlanner=lazy(()=>import('../pages/Extras').then(m=>({default:m.GroupPlanner})))
const About=lazy(()=>import('../pages/Extras').then(m=>({default:m.About})))
const Contact=lazy(()=>import('../pages/Extras').then(m=>({default:m.Contact})))
const AdminDashboard=lazy(()=>import('../pages/Management').then(m=>({default:m.AdminDashboard})))
const PartnerRegistration=lazy(()=>import('../pages/Management').then(m=>({default:m.PartnerRegistration})))
const PartnerDashboard=lazy(()=>import('../pages/Management').then(m=>({default:m.PartnerDashboard})))
function SeatRoute(){const {showId}=useParams();return <Seats key={showId}/>}
export function App(){
 return <MotionConfig reducedMotion="user"><Suspense fallback={<div className="wrap page" role="status">Loading SeatSphere…</div>}><Routes><Route element={<Shell/>}>
 <Route index element={<Home/>}/><Route path="movies" element={<Movies key="all"/>}/><Route path="movies/:movieId" element={<MovieDetails/>}/>
 <Route path="new-releases" element={<Movies key="new" releases/>}/><Route path="watchlist" element={<Movies key="saved" watchlist/>}/>
 <Route path="cinemas" element={<Cinemas/>}/><Route path=":city/cinemas" element={<Cinemas/>}/><Route path="cinema/:cinemaId" element={<CinemaDetails/>}/>
 <Route path="compare" element={<Compare/>}/><Route path="show/:showId" element={<ShowDetails/>}/><Route path="show/:showId/seats" element={<SeatRoute/>}/>
 <Route path="checkout" element={<Checkout/>}/><Route path="booking/:bookingId" element={<DigitalTicket/>}/><Route path="my-bookings" element={<Bookings/>}/>
 <Route path="offers" element={<Offers/>}/><Route path="offers/:code" element={<Offers/>}/>
 <Route path="login" element={<Auth key="login"/>}/><Route path="register" element={<Auth key="register" registering/>}/><Route path="profile" element={<Profile/>}/>
 <Route path="ai-assistant" element={<Assistant/>}/><Route path="group-planner" element={<GroupPlanner/>}/><Route path="about" element={<About/>}/><Route path="contact" element={<Contact/>}/>
 <Route path="admin" element={<AdminDashboard/>}/><Route path="partner/register" element={<PartnerRegistration/>}/><Route path="partner/dashboard" element={<PartnerDashboard/>}/>
 <Route path="*" element={<div className="wrap page"><Empty>Page not found. <Link className="text-link" to="/">Return home</Link></Empty></div>}/>
 </Route></Routes></Suspense></MotionConfig>
}
