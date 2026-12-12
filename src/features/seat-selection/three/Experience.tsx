import { Component,useCallback,useEffect,useMemo,useState,type ReactNode } from 'react'
import { Canvas,useThree } from '@react-three/fiber'
import { ArrowLeft,Box,Eye,RotateCcw } from 'lucide-react'
import type { Movie,Seat } from '../../../types'
import { TrailerPlayer,type TrailerPlaybackState } from '../../../components/MovieTrailerPlayer'
import { money } from '../../../utils/format'
import type { Auditorium } from '../auditorium'
import { seatStatus,type SeatDisplays } from '../appearance'
import { AuditoriumScene } from './AuditoriumScene'
import { CinemaSeat3D } from './CinemaSeat3D'
import { CinemaCameraControls } from './CameraControls'

class WebGLBoundary extends Component<{fallback:ReactNode;children:ReactNode},{failed:boolean}> {
 state={failed:false}
 static getDerivedStateFromError(){return {failed:true}}
 render(){return this.state.failed?this.props.fallback:this.props.children}
}

function CanvasLifecycle({onLost}:{onLost:()=>void}){
 const element=useThree(state=>state.gl.domElement)
 useEffect(()=>{
  element.addEventListener('webglcontextlost',onLost)
  return ()=>element.removeEventListener('webglcontextlost',onLost)
 },[element,onLost])
 return null
}

export function CinemaAuditorium3D({hall,display,seat,reset,onReset,toggle,fallback,movie}:{
 hall:Auditorium;display:SeatDisplays;seat?:Seat;reset:number;onReset:()=>void;toggle:(id:string)=>void;fallback:()=>void;movie:Movie
}){
 const [hovered,setHovered]=useState<string|null>(null)
 const [failed,setFailed]=useState(false)
 const [ready,setReady]=useState(false)
 const [arrived,setArrived]=useState('')
 const [screenHost,setScreenHost]=useState<HTMLDivElement|null>(null)
 const [media,setMedia]=useState<TrailerPlaybackState>()
 const fail=useCallback(()=>setFailed(true),[])
 const items=useMemo(()=>[...display.values()],[display])
 const geometryItems=useMemo(()=>hall.rows.flatMap(row=>row.places),[hall])
 const hoveredSeat=hovered?display.get(hovered):undefined
 const seated=!!seat&&seat.id===arrived
 const video=media?.textureReady&&media.started?media.video:undefined
 const unavailable=<WebGLFallback back={fallback} report={fail}/>
 return <div className="auditorium-3d">
  <div className="auditorium-shell" data-screen-media={video?'video':media?.youtube?'youtube':'poster'} data-camera-seat={seated?arrived:''}>
   <div className="scene-viewport" role="region" aria-label="Interactive 3D auditorium" data-ready={ready&&!failed}>
    {failed?unavailable:<WebGLBoundary fallback={unavailable}>
     <Canvas dpr={[1,1.5]} frameloop="demand" camera={{fov:46,near:.06,far:220,position:[8,21,27]}}
      gl={{alpha:true,antialias:true,powerPreference:'default'}}
      fallback={<WebGLFallback back={fallback}/>} onCreated={()=>setReady(true)}>
      <CanvasLifecycle onLost={fail}/>
      <AuditoriumScene hall={hall} immersive={seated} artwork={movie.poster} trailerVideo={video}
       trailerPlaying={!!video&&!!media?.playing} youtube={!!media?.youtube} onScreenHost={setScreenHost}/>
      <CinemaSeat3D items={items} geometryItems={geometryItems} hovered={hovered} focused={seat?.id} onHover={setHovered} onClick={toggle}/>
      <CinemaCameraControls hall={hall} seat={seat} reset={reset} onArrive={setArrived}/>
     </Canvas>
    </WebGLBoundary>}
   </div>
   {!failed&&<><div className="scene-corner">{seat?<Eye size={15}/>:<Box size={15}/>} {seat?'View from seat '+seat.id:hall.name+' · Auditorium'}</div>
    {seat&&<button type="button" className="button secondary small scene-back" onClick={()=>{setHovered(null);onReset()}}>
     <ArrowLeft size={17}/> Return to auditorium
    </button>}
    {hoveredSeat&&!seat&&<div className="seat-hover" data-testid="seat-tooltip">
     <div className="row spaced"><strong>Seat {hoveredSeat.seat.id}</strong><span className="gold">{money(hoveredSeat.seat.price)}</span></div>
     <p>{hoveredSeat.seat.category} · {seatStatus(hoveredSeat)}{hoveredSeat.filtered&&!hoveredSeat.selected?' · Outside filter':''}</p>
    </div>}</>}
  </div>
  {!failed&&<>
   <div className="camera-bar">
    {!seat&&<button type="button" className="chip" onClick={()=>{setHovered(null);onReset()}}><RotateCcw size={15}/> Reset view</button>}
    <p className="muted compact">{seat?'Drag to look around.':'Choose a seat to see its view. Drag to orbit or scroll to zoom.'}</p>
   </div>
   <TrailerPlayer key={movie.id} movie={movie} cinema={{screenHost}} onPlaybackChange={setMedia}/>
  </>}
 </div>
}

function WebGLFallback({back,report}:{back:()=>void;report?:()=>void}){
 useEffect(()=>{report?.()},[report])
 return <div className="seat-canvas-loading"><div className="stack">
  <strong>3D view is unavailable in this browser.</strong>
  <span className="muted compact">You can continue choosing seats with the 2D map.</span>
  <button type="button" className="button secondary" onClick={back}>Return to 2D Map</button>
 </div></div>
}
