import { useEffect,useMemo,useRef,useState,type RefObject } from 'react'
import { Maximize,Pause,Play,Volume2,VolumeX } from 'lucide-react'
import type { Movie } from '../types'
import './MovieTrailerPlayer.css'

export type TrailerPlaybackState={playing:boolean;loading:boolean;textureReady:boolean;started:boolean}
const initialPlayback:TrailerPlaybackState={playing:false,loading:false,textureReady:false,started:false}

function safeUrl(value?:string):URL|undefined {
 if(!value)return
 try{
  const url=new URL(value)
  if(url.protocol==='https:'||url.protocol==='http:'&&['localhost','127.0.0.1'].includes(url.hostname))return url
 }catch{}
}

function youtubeId(value?:string):string|undefined {
 const url=safeUrl(value)
 if(!url)return
 let id=''
 if(url.hostname==='youtu.be')id=url.pathname.slice(1)
 else if(['youtube.com','www.youtube.com','m.youtube.com','youtube-nocookie.com','www.youtube-nocookie.com'].includes(url.hostname)){
  id=url.searchParams.get('v')??url.pathname.match(/^\/(?:embed|shorts)\/([^/]+)/)?.[1]??''
 }
 return /^[\w-]{11}$/.test(id)?id:undefined
}

function videoUrl(value?:string):URL|undefined {
 const url=safeUrl(value)
 return url&&/\.(?:mp4|webm|m4v|ogv)$/i.test(url.pathname)?url:undefined
}

function sourceFor(movie:Movie) {
 const texture=videoUrl(movie.trailerTextureUrl)
 if(texture)return {video: texture.href,texture:true,youtube:youtubeId(movie.trailerUrl)}
 const direct=videoUrl(movie.trailerUrl)
 if(direct)return {video:direct.href,texture:typeof window!=='undefined'&&direct.origin===window.location.origin,youtube:undefined}
 return {video:undefined,texture:false,youtube:youtubeId(movie.trailerUrl)}
}

export function TrailerPlayer({movie,videoRef:providedRef,onPlaybackChange}:{movie:Movie;videoRef?:RefObject<HTMLVideoElement|null>;onPlaybackChange?:(state:TrailerPlaybackState)=>void}){
 const ownVideoRef=useRef<HTMLVideoElement>(null),videoRef=providedRef??ownVideoRef
 const containerRef=useRef<HTMLDivElement>(null)
 const [playback,setPlayback]=useState(initialPlayback)
 const [currentTime,setCurrentTime]=useState(0),[duration,setDuration]=useState(0)
 const [muted,setMuted]=useState(true),[volume,setVolume]=useState(.8)
 const [youtubeStarted,setYoutubeStarted]=useState(false),[useYoutubeFallback,setUseYoutubeFallback]=useState(false)
 const [errorMessage,setErrorMessage]=useState('')
 const source=useMemo(()=>sourceFor(movie),[movie])

 useEffect(()=>{setPlayback({...initialPlayback,loading:!!source.video});setCurrentTime(0);setDuration(0);setYoutubeStarted(false);setUseYoutubeFallback(false);setErrorMessage('')},[movie.id,source.video])
 useEffect(()=>{
  const video=videoRef.current
  if(!video||!source.video)return
  const update=()=>setCurrentTime(video.currentTime||0)
  const loaded=()=>{setDuration(Number.isFinite(video.duration)?video.duration:0);setPlayback(state=>({...state,loading:false,textureReady:source.texture&&video.readyState>=HTMLMediaElement.HAVE_CURRENT_DATA}))}
  const ready=()=>setPlayback(state=>({...state,loading:false,textureReady:source.texture&&video.readyState>=HTMLMediaElement.HAVE_CURRENT_DATA}))
  const waiting=()=>setPlayback(state=>({...state,loading:true}))
  const play=()=>setPlayback(state=>({...state,playing:true,started:true,loading:false}))
  const pause=()=>setPlayback(state=>({...state,playing:false}))
  const error=()=>{setPlayback({...initialPlayback});setErrorMessage('This trailer could not be loaded.');setUseYoutubeFallback(!!source.youtube)}
  video.addEventListener('loadedmetadata',loaded)
  video.addEventListener('durationchange',loaded)
  video.addEventListener('canplay',ready)
  video.addEventListener('waiting',waiting)
  video.addEventListener('playing',play)
  video.addEventListener('pause',pause)
  video.addEventListener('ended',pause)
  video.addEventListener('timeupdate',update)
  video.addEventListener('error',error)
  if(video.readyState>=HTMLMediaElement.HAVE_CURRENT_DATA)ready()
  return ()=>{
   video.removeEventListener('loadedmetadata',loaded)
   video.removeEventListener('durationchange',loaded)
   video.removeEventListener('canplay',ready)
   video.removeEventListener('waiting',waiting)
   video.removeEventListener('playing',play)
   video.removeEventListener('pause',pause)
   video.removeEventListener('ended',pause)
   video.removeEventListener('timeupdate',update)
   video.removeEventListener('error',error)
  }
 },[videoRef,source.video,source.texture,source.youtube])
 useEffect(()=>{onPlaybackChange?.(playback)},[playback,onPlaybackChange])
 useEffect(()=>()=>{
  const video=videoRef.current
  if(video){video.pause();video.removeAttribute('src');video.load()}
 },[videoRef])

 const youtube=source.youtube
 const youtubeVisible=youtube&&(!source.video||useYoutubeFallback)
 const poster=<img className="trailer-poster" src={movie.poster} alt={movie.title+' poster'}/>
 async function togglePlay(){
  const video=videoRef.current
  if(!video)return
  if(video.paused){
   setPlayback(state=>({...state,loading:true}))
   try{await video.play();setErrorMessage('')}catch{setPlayback(state=>({...state,playing:false,loading:false}));setErrorMessage('Playback was blocked or the trailer could not be played.')}
  }else video.pause()
 }
 function changeVolume(value:number){
  setVolume(value);setMuted(value===0)
  if(videoRef.current){videoRef.current.volume=value;videoRef.current.muted=value===0}
 }
 function toggleMute(){
  const next=!muted
  setMuted(next)
  if(videoRef.current)videoRef.current.muted=next
 }
 function seek(value:number){
  const video=videoRef.current
  if(video&&duration){video.currentTime=value;setCurrentTime(value)}
 }
 async function fullscreen(){
  try{
   if(document.fullscreenElement)await document.exitFullscreen()
   else await containerRef.current?.requestFullscreen()
  }catch{setPlayback(state=>({...state,loading:false}))}
 }
 const formatTime=(seconds:number)=>`${Math.floor(seconds/60)}:${String(Math.floor(seconds%60)).padStart(2,'0')}`

 return <div className="trailer-player" ref={containerRef}>
  {source.video&&!useYoutubeFallback&&<div className="trailer-video-frame">
   <video ref={videoRef} src={source.video} poster={movie.poster} preload="metadata" playsInline muted={muted}
    crossOrigin={source.texture&&movie.trailerTextureUrl?'anonymous':undefined} aria-label={movie.title+' trailer video'}/>
   {playback.loading&&<div className="trailer-loading" role="status"><span className="trailer-spinner"/>Loading trailer…</div>}
   <div className="trailer-controls" aria-label="Trailer controls">
    <button className="icon-button" type="button" aria-label={playback.playing?'Pause trailer':'Play trailer'} onClick={()=>void togglePlay()}><span className="sr-only">{playback.playing?'Pause':'Play'}</span>{playback.playing?<Pause size={17}/>:<Play size={17}/>}</button>
    <input aria-label="Trailer progress" type="range" min="0" max={duration||0} step=".1" value={Math.min(currentTime,duration||0)} onChange={event=>seek(Number(event.target.value))} disabled={!duration}/>
    <span className="trailer-time">{formatTime(currentTime)} / {formatTime(duration)}</span>
    <button className="icon-button" type="button" aria-label={muted?'Unmute trailer':'Mute trailer'} onClick={toggleMute}>{muted?<VolumeX size={17}/>:<Volume2 size={17}/>}</button>
    <input className="trailer-volume" aria-label="Trailer volume" type="range" min="0" max="1" step=".05" value={muted?0:volume} onChange={event=>changeVolume(Number(event.target.value))}/>
    <button className="icon-button" type="button" aria-label="Fullscreen trailer" onClick={()=>void fullscreen()}><Maximize size={16}/></button>
   </div>
   {source.texture&&<span className="trailer-screen-note">This authorized video can play on the 3D cinema screen.</span>}
   {!source.texture&&<span className="trailer-screen-note">This source plays here; the 3D cinema screen will show the movie poster.</span>}
   {errorMessage&&!youtube&&<span className="trailer-screen-note" role="status">{errorMessage}</span>}
  </div>}
  {youtubeVisible&&<div className="trailer-video-frame trailer-youtube">
   {youtubeStarted?<iframe title={movie.title+' official YouTube trailer'} src={`https://www.youtube-nocookie.com/embed/${youtube}?autoplay=1&controls=1&playsinline=1&rel=0`} allow="autoplay; encrypted-media; picture-in-picture; web-share" allowFullScreen referrerPolicy="strict-origin-when-cross-origin"/>:
    <button className="trailer-youtube-poster" type="button" onClick={()=>setYoutubeStarted(true)} aria-label="Play official YouTube trailer">{poster}<span><Play size={21} fill="currentColor"/> Play official YouTube trailer</span></button>}
   <span className="trailer-screen-note">YouTube’s embedded player provides its own playback and audio controls. The 3D cinema screen shows the movie poster.</span>
   {youtubeStarted&&<a className="trailer-youtube-link" href={`https://www.youtube.com/watch?v=${youtube}`} target="_blank" rel="noreferrer">Open trailer on YouTube</a>}
  </div>}
  {!source.video&&!youtube&&<div className="trailer-unavailable">{poster}<div><strong>Trailer unavailable</strong><p className="muted compact">No authorized trailer is available for {movie.title} yet.</p></div></div>}
  {source.video&&playback.started&&!playback.textureReady&&<p className="muted compact">3D playback is unavailable for this source; the cinema screen will show the poster.</p>}
  {source.video&&useYoutubeFallback&&<p className="notice" role="status">The direct trailer could not be played. Use the official YouTube player instead.</p>}
 </div>
}
