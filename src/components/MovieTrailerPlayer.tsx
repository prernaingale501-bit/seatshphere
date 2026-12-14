import { useEffect,useRef,useState } from 'react'
import { createPortal } from 'react-dom'
import { Maximize,Pause,Play,Volume2,VolumeX } from 'lucide-react'
import type { Movie } from '../types'
import './MovieTrailerPlayer.css'

export type TrailerPlaybackState={playing:boolean;started:boolean;textureReady:boolean;video?:HTMLVideoElement;youtube:boolean}

function safeUrl(value?:string) {
 if(!value)return
 try{
  const url=value.startsWith('/')&&!value.startsWith('//')?new URL(value,window.location.origin):new URL(value)
  if(url.protocol==='https:'||url.protocol==='http:'&&(url.origin===window.location.origin||['localhost','127.0.0.1'].includes(url.hostname)))return url
 }catch{}
}

function youtubeId(value?:string) {
 const url=safeUrl(value)
 if(!url)return
 let id=''
 if(url.hostname==='youtu.be')id=url.pathname.split('/')[1]
 else if(['youtube.com','www.youtube.com','m.youtube.com','youtube-nocookie.com','www.youtube-nocookie.com'].includes(url.hostname)){
  id=url.searchParams.get('v')??url.pathname.match(/^\/(?:embed|shorts|live)\/([^/]+)/)?.[1]??''
 }
 return /^[A-Za-z0-9_-]{11}$/.test(id)?id:undefined
}

function videoUrl(value?:string) {
 const url=safeUrl(value)
 return url&&/\.(?:mp4|webm|m4v|ogv)$/i.test(url.pathname)?url.href:undefined
}

type YouTubePlayer={
 destroy():void;playVideo():void;pauseVideo():void;mute():void;unMute():void;isMuted():boolean
 getCurrentTime():number;getDuration():number;seekTo(time:number,allowSeekAhead:boolean):void
}
type YouTubeEvent={target:YouTubePlayer;data:number}
type YouTubeAPI={Player:new(iframe:HTMLIFrameElement,options:{
 events:{onReady:(event:YouTubeEvent)=>void;onStateChange:(event:YouTubeEvent)=>void;onError:()=>void;onAutoplayBlocked:()=>void}
})=>YouTubePlayer}
type YouTubeWindow=Window&{YT?:YouTubeAPI;onYouTubeIframeAPIReady?:()=>void}
let apiRequest:Promise<YouTubeAPI>|undefined

function loadYouTube(){
 const host=window as YouTubeWindow
 if(host.YT?.Player)return Promise.resolve(host.YT)
 apiRequest??=new Promise<YouTubeAPI>((resolve,reject)=>{
  const script=document.createElement('script')
  const previous=host.onYouTubeIframeAPIReady
  const done=()=>{
   clearTimeout(timeout)
   host.onYouTubeIframeAPIReady=previous
  }
  const fail=()=>{done();script.remove();reject(new Error('YouTube player could not load.'))}
  const timeout=window.setTimeout(fail,12000)
  host.onYouTubeIframeAPIReady=()=>{
   done()
   if(host.YT?.Player)resolve(host.YT)
   else fail()
   previous?.()
  }
  script.onerror=fail
  script.src='https://www.youtube.com/iframe_api'
  document.head.append(script)
 }).catch(error=>{apiRequest=undefined;throw error})
 return apiRequest
}

type PlayerState={playing:boolean;loading:boolean;started:boolean;ready:boolean;muted:boolean;time:number;duration:number;error:string}
const initial:PlayerState={playing:false,loading:false,started:false,ready:false,muted:true,time:0,duration:0,error:''}
const formatTime=(seconds:number)=>`${Math.floor(seconds/60)}:${String(Math.floor(seconds%60)).padStart(2,'0')}`

export function TrailerPlayer({movie,cinema,onPlaybackChange}:{
 movie:Movie;cinema?:{screenHost:HTMLDivElement|null};onPlaybackChange?:(state:TrailerPlaybackState)=>void
}){
 const direct=videoUrl(movie.trailerTextureUrl)??videoUrl(movie.trailerUrl)
 const youtube=youtubeId(movie.trailerUrl)
 const [useYouTube,setUseYouTube]=useState(!direct)
 const demoTeaser=!useYouTube&&direct?.startsWith(location.origin+import.meta.env.BASE_URL+'trailers/')
 const autoplay=!!cinema
 const [requested,setRequested]=useState(autoplay)
 const [directFailed,setDirectFailed]=useState(false)
 const [state,setState]=useState(()=>({...initial,muted:!autoplay,loading:autoplay&&!!(direct||youtube)}))
 const video=useRef<HTMLVideoElement>(null),embed=useRef<HTMLDivElement>(null)
 const player=useRef<YouTubePlayer|null>(null)
 const youtubeActive=!!youtube&&useYouTube&&requested&&!state.error
 const host=cinema?.screenHost
 const mountedEmbed=youtubeActive&&(!cinema||!!host)
 const needsCors=!!direct&&(!!cinema||!!videoUrl(movie.trailerTextureUrl))
 const update=(next:Partial<PlayerState>)=>setState(previous=>({...previous,...next}))

 useEffect(()=>{
  onPlaybackChange?.({playing:state.playing,started:state.started,textureReady:!useYouTube&&state.ready&&!state.error,
   video:video.current??undefined,youtube:youtubeActive})
 },[onPlaybackChange,state.playing,state.started,state.ready,state.error,useYouTube,youtubeActive])

 useEffect(()=>{
  const element=video.current
  if(!autoplay||useYouTube||!element)return
  let active=true
  const start=async()=>{
   try{
    await element.play()
   }catch(error){
    if(!active||element.error)return
    if(error instanceof DOMException&&error.name==='NotAllowedError'){
     element.muted=true
     update({muted:true})
     try{await element.play();return}catch{if(!active||element.error)return}
    }
    update({loading:false})
   }
  }
  void start()
  return ()=>{active=false}
 },[autoplay,direct,useYouTube])

 useEffect(()=>{
  const target=embed.current
  if(!mountedEmbed||!youtube||!target)return
  let disposed=false,mutedRetry=false,instance:YouTubePlayer|undefined
  const fail=()=>{
   if(!disposed)update({playing:false,loading:false,ready:false,error:'This YouTube trailer could not be played here.'})
  }
  const timeout=window.setTimeout(fail,18000)
  loadYouTube().then(api=>{
   if(disposed)return
   const iframe=document.createElement('iframe')
   iframe.title=movie.title+' official YouTube trailer'
   iframe.allow='autoplay; encrypted-media; picture-in-picture'
   iframe.allowFullscreen=true
   iframe.referrerPolicy='strict-origin-when-cross-origin'
   const params=new URLSearchParams({enablejsapi:'1',origin:location.origin,playsinline:'1',rel:'0'})
   iframe.src='https://www.youtube.com/embed/'+youtube+'?'+params
   target.append(iframe)
   instance=new api.Player(iframe,{events:{
    onReady:({target})=>{
     if(disposed)return
     clearTimeout(timeout)
     player.current=target
     if(autoplay)target.unMute()
     else target.mute()
     update({ready:true,loading:autoplay,muted:!autoplay})
     target.playVideo()
    },
    onStateChange:({target,data})=>{
     if(disposed)return
     setState(previous=>({...previous,playing:data===1,loading:data===3,
      started:previous.started||data===1,duration:target.getDuration()||0}))
    },
    onError:fail,
    onAutoplayBlocked:()=>{
     if(disposed)return
     if(autoplay&&!mutedRetry&&player.current){
      mutedRetry=true
      player.current.mute()
      update({muted:true})
      player.current.playVideo()
     }else update({playing:false,loading:false})
    },
   }})
  }).catch(fail)
  const timer=window.setInterval(()=>{
   const active=player.current
   if(active)update({time:active.getCurrentTime()||0,duration:active.getDuration()||0,muted:active.isMuted()})
  },350)
  return ()=>{
   disposed=true
   clearTimeout(timeout)
   clearInterval(timer)
   player.current=null
   instance?.destroy()
   target.replaceChildren()
  }
 },[mountedEmbed,host,movie.title,youtube,autoplay])

 function directError(){
  if(youtube){
   setUseYouTube(true)
   setRequested(autoplay)
   setState({...initial,muted:!autoplay,loading:autoplay})
  }else{
   setDirectFailed(true)
   update({playing:false,ready:false,loading:false,error:'This video could not be loaded.'})
  }
 }
 function playVideo(element:HTMLVideoElement){
  update({loading:true,error:''})
  void element.play().catch(()=>{
   if(element.error)return
   update({loading:false,error:'Playback could not start. Press play to try again.'})
  })
 }
 function togglePlay(){
  if(useYouTube){
   if(!requested||state.error){
    setState({...initial,muted:!autoplay,loading:true})
    setRequested(true)
   }else if(state.playing)player.current?.pauseVideo()
   else player.current?.playVideo()
   return
  }
  const element=video.current
  if(!element)return
  if(!element.paused){element.pause();return}
  playVideo(element)
 }
 function toggleMute(){
  const muted=!state.muted
  if(useYouTube){
   const active=player.current
   if(!active)return
   if(muted)active.mute()
   else{
    active.unMute()
    if(cinema&&!state.playing)active.playVideo()
   }
  }else{
   const element=video.current
   if(!element)return
   element.muted=muted
   if(cinema&&!muted&&element.paused)playVideo(element)
  }
  update({muted})
 }
 function seek(time:number){
  if(useYouTube)player.current?.seekTo(time,true)
  else if(video.current)video.current.currentTime=time
  update({time})
 }
 async function fullscreen(){
  try{
   if(document.fullscreenElement)await document.exitFullscreen()
   else if(useYouTube)await embed.current?.requestFullscreen()
   else if(video.current?.requestFullscreen)await video.current.requestFullscreen()
   else (video.current as (HTMLVideoElement&{webkitEnterFullscreen?:()=>void})|null)?.webkitEnterFullscreen?.()
  }catch{update({loading:false})}
 }

 const poster=<img className="trailer-poster" src={movie.poster} alt={movie.title+' poster'}/>
 if(!direct&&!youtube)return <div className="trailer-unavailable">{!cinema&&poster}<div><strong>Trailer unavailable</strong><p className="muted compact">No trailer is available for {movie.title}.</p></div></div>

 const iframe=<div className={cinema?'cinema-youtube-frame':'trailer-video-frame trailer-youtube'} ref={embed}/>
 return <div className={'trailer-player'+(cinema?' cinema-trailer-player':'')}>
  {!useYouTube&&direct&&!directFailed&&<video className={cinema?'cinema-video-source':'trailer-direct-video'} ref={video} crossOrigin={needsCors?'anonymous':undefined}
   src={direct} poster={movie.poster} preload={autoplay?'auto':'none'} playsInline muted={state.muted}
   loop={autoplay&&demoTeaser}
   aria-label={movie.title+' trailer video'} onVolumeChange={event=>update({muted:event.currentTarget.muted})}
   onCanPlay={()=>update({ready:true,loading:false})}
   onDurationChange={event=>update({duration:Number.isFinite(event.currentTarget.duration)?event.currentTarget.duration:0})}
   onTimeUpdate={event=>update({time:event.currentTarget.currentTime})}
   onWaiting={()=>update({loading:true})} onPlaying={()=>update({ready:true,playing:true,started:true,loading:false,error:''})}
   onPause={()=>update({playing:false,loading:false})} onEnded={()=>update({playing:false,loading:false})}
   onError={directError}/>}
  {!cinema&&(directFailed||useYouTube&&!mountedEmbed)&&poster}
  {mountedEmbed&&(host?createPortal(iframe,host):iframe)}
  <div className="trailer-controls" role="group" aria-label="Trailer controls">
   {!(cinema&&state.loading&&!state.started)&&<button className={cinema?'button secondary small cinema-trailer-play':'icon-button'}
    type="button" aria-label={state.playing?'Pause trailer':state.started?'Resume trailer':'Play trailer'}
    disabled={useYouTube?(requested&&!state.ready&&!state.error):directFailed}
    onClick={togglePlay}>{state.playing?<Pause size={17}/>:<Play size={17}/>}
    {cinema&&<span>{state.playing?'Pause trailer':state.started?'Resume trailer':'Play trailer'}</span>}</button>}
   {cinema?<>
    <button className="button secondary small cinema-trailer-play" type="button" onClick={toggleMute}
     disabled={directFailed||useYouTube&&!state.ready}>
     {state.muted?<Volume2 size={17}/>:<VolumeX size={17}/>} {state.muted?'Enable sound':'Mute trailer'}
    </button>
    <span className="muted compact">{movie.title} {demoTeaser?'demo teaser':'trailer'}</span>
   </>:<>
    <input aria-label="Trailer progress" type="range" min={0} max={state.duration} step=".1" value={Math.min(state.time,state.duration)}
     onChange={event=>seek(Number(event.target.value))} disabled={!state.duration}/>
    <span className="trailer-time">{formatTime(state.time)} / {formatTime(state.duration)}</span>
    <button className="icon-button" type="button" aria-label={state.muted?'Unmute trailer':'Mute trailer'}
     disabled={useYouTube&&!state.ready} onClick={toggleMute}>{state.muted?<VolumeX size={17}/>:<Volume2 size={17}/>}</button>
    <button className="icon-button" type="button" aria-label="Fullscreen trailer" disabled={!state.ready} onClick={()=>void fullscreen()}><Maximize size={16}/></button>
   </>}
  </div>
  {state.loading&&<p className="trailer-screen-note" role="status">Loading trailer…</p>}
  {state.error&&<p className="trailer-screen-note" role="status">{state.error}{useYouTube&&youtube&&
   <> <a href={'https://www.youtube.com/watch?v='+youtube} target="_blank" rel="noreferrer">Open on YouTube</a></>}</p>}
 </div>
}
