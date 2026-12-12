import { useEffect,useState } from 'react'
import { X } from 'lucide-react'
import { motion } from 'framer-motion'
import type { Movie } from '../types'
export function Trailer({movie,close}:{movie:Movie;close:()=>void}){
 const [frame,setFrame]=useState(0),[playing,setPlaying]=useState(true)
 useEffect(()=>{if(!playing||frame>=2)return;const timer=setTimeout(()=>setFrame(frame+1),2700);return()=>clearTimeout(timer)},[frame,playing])
 useEffect(()=>{const key=(e:KeyboardEvent)=>{if(e.key==='Escape')close()};window.addEventListener('keydown',key);return()=>window.removeEventListener('keydown',key)},[close])
 return <div className="overlay" onClick={close}><section className="dialog panel trailer" role="dialog" aria-modal="true" aria-label={movie.title+' demo trailer'} onClick={e=>e.stopPropagation()}><button className="icon-button close" aria-label="Close trailer" onClick={close}><X size={20}/></button><div className="trailer-art" style={{backgroundImage:`linear-gradient(0deg,#090909da,transparent),url(${movie.banner})`}}><motion.h2 key={frame} initial={{opacity:0}} animate={{opacity:1}}>{[movie.title,movie.synopsis,'Discover '+movie.title][frame]}</motion.h2></div><div className="card-actions"><span className="muted">Animated demo teaser</span><button className="button secondary small" onClick={()=>{if(frame>=2){setFrame(0);setPlaying(true)}else setPlaying(!playing)}}>{frame>=2?'Replay':playing?'Pause':'Play'}</button></div></section></div>
}
