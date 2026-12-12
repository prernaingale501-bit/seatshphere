import { Component,useEffect,useMemo,useRef,useState,type ReactNode } from 'react'
import { Canvas,useThree } from '@react-three/fiber'
import { ArrowDown,ArrowLeft,ArrowRight,ArrowUp,Box,Crosshair,Eye,Footprints,Hand,Lightbulb,Maximize,Minus,Plus,RotateCcw,RotateCw,Scan,X } from 'lucide-react'
import type { Seat } from '../../../types'
import { Field } from '../../../components/ui'
import { money } from '../../../utils/format'
import type { Auditorium } from '../auditorium'
import { seatStatus,type SeatDisplays } from '../appearance'
import { SeatMeasurements } from '../SeatDetails'
import { AuditoriumScene } from './AuditoriumScene'
import { CinemaSeat3D } from './CinemaSeat3D'
import { CinemaCameraControls,SeatedCamera,type CameraAction } from './CameraControls'
import { WalkthroughCamera,type WalkDirection } from './WalkthroughCamera'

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

function SceneCanvas({children,fallback,label}:{children:ReactNode;fallback:ReactNode;label:string}){
 const [lost,setLost]=useState(false)
 const [ready,setReady]=useState(false)
 return <div className="scene-viewport" role="region" aria-label={label} data-ready={ready&&!lost}>
  {lost?fallback:<WebGLBoundary fallback={fallback}>
   <Canvas
    dpr={[1,1.5]} frameloop="demand" camera={{fov:46,near:.1,far:220,position:[8,21,27]}}
    gl={{alpha:false,antialias:true,powerPreference:'default'}}
    fallback={<p>Use the 2D map to choose seats.</p>} onCreated={()=>setReady(true)}>
    <CanvasLifecycle onLost={()=>setLost(true)}/>{children}
   </Canvas>
  </WebGLBoundary>}
 </div>
}

export function CinemaAuditorium3D({hall,display,focusedSeat,toggle,fallback,artwork,trailerVideo}:{
 hall:Auditorium;display:SeatDisplays;focusedSeat?:Seat;toggle:(id:string)=>void;fallback:()=>void;artwork:string;trailerVideo?:HTMLVideoElement
}){
 const [command,setCommand]=useState<{action:CameraAction;sequence:number}>({action:'reset',sequence:0})
 const [pan,setPan]=useState(false)
 const [walk,setWalk]=useState(true)
 const [showtime,setShowtime]=useState(false)
 const [walkReset,setWalkReset]=useState(0)
 const [location,setLocation]=useState('Rear entrance')
 const movement=useRef(new Set<WalkDirection>())
 const wake=useRef<(()=>void)|null>(null)
 const hold=(direction:WalkDirection)=>{movement.current.add(direction);wake.current?.()}
 const release=(direction:WalkDirection)=>movement.current.delete(direction)
 const [hovered,setHovered]=useState<string|null>(null)
 const [failed,setFailed]=useState(false)
 const items=[...display.values()]
 const geometryItems=useMemo(()=>hall.rows.flatMap(row=>row.places),[hall])
 const hoveredSeat=hovered?display.get(hovered):undefined
 function move(action:CameraAction){
  if(action==='reset')setPan(false)
  setHovered(null)
  setCommand(previous=>({action,sequence:previous.sequence+1}))
 }
 return <div className="auditorium-3d">
  <div className={'auditorium-shell'+(walk?' theatre-walk':'')} data-hovered-seat={hovered??''} data-screen-media={trailerVideo?'video':'poster'}>
   <SceneCanvas label="Interactive 3D auditorium"
    fallback={<WebGLFallback back={fallback} report={()=>setFailed(true)}/>}>
    <AuditoriumScene hall={hall} immersive={walk} artwork={artwork} showtime={showtime} trailerVideo={trailerVideo} trailerPlaying={!!trailerVideo&&!trailerVideo.paused}/>
    <CinemaSeat3D items={items} geometryItems={geometryItems} hovered={hovered} onHover={setHovered} onClick={toggle} interior={walk}/>
    {walk?<WalkthroughCamera hall={hall} reset={walkReset} movement={movement} wake={wake} onLocation={setLocation}/>
     :<CinemaCameraControls hall={hall} command={command} pan={pan} selected={focusedSeat}/>}
   </SceneCanvas>
   {!failed&&<><div className="scene-corner">{walk?<Footprints size={15}/>:<Box size={14}/>} {hall.name} · {walk?location:'Seat overview'}</div>
    {walk&&<div className="walk-pad" role="group" aria-label="Walk controls">
     {([[ 'forward','Walk forward',ArrowUp ],['left','Walk left',ArrowLeft],['backward','Walk backward',ArrowDown],['right','Walk right',ArrowRight]] as const).map(([direction,label,Icon])=><button
      key={direction} type="button" className="icon-button" data-direction={direction} title={label} aria-label={label}
      onPointerDown={event=>{event.preventDefault();event.currentTarget.setPointerCapture(event.pointerId);hold(direction)}}
      onLostPointerCapture={()=>release(direction)} onPointerUp={()=>release(direction)} onPointerCancel={()=>release(direction)}
      onKeyDown={event=>{if(event.key==='Enter'||event.key===' '){event.preventDefault();hold(direction)}}}
      onKeyUp={()=>release(direction)} onBlur={()=>release(direction)}><Icon size={19}/>
     </button>)}
    </div>}
    {hoveredSeat&&<div className="seat-hover" data-testid="seat-tooltip">
     <div className="row spaced"><strong>Seat {hoveredSeat.seat.id}</strong><span className="gold">{money(hoveredSeat.seat.price)}</span></div>
     <p>{hoveredSeat.seat.category} · {seatStatus(hoveredSeat)}{hoveredSeat.filtered&&!hoveredSeat.selected?' · Outside filter':''}</p>
     <p className="muted">{hoveredSeat.score}/100 estimated{hoveredSeat.suggested?' · Recommended block':hoveredSeat.score>=85?' · Best view':''}</p>
    </div>}</>}
  </div>
  {!failed&&<div className="camera-bar">
   <div className="view-mode-bar">
    <div className="camera-presets" role="group" aria-label="3D navigation mode">
     <button type="button" className="chip" aria-pressed={walk} onClick={()=>{setHovered(null);setWalk(true)}}><Footprints size={15}/> Walkthrough</button>
     <button type="button" className="chip" aria-pressed={!walk} onClick={()=>{move('reset');setWalk(false)}}><Box size={15}/> Seat overview</button>
    </div>
    {walk&&<div className="camera-presets">
     <button type="button" className="chip" aria-pressed={showtime} onClick={()=>setShowtime(!showtime)}><Lightbulb size={15}/> Showtime lights</button>
     <button type="button" className="chip" onClick={()=>{movement.current.clear();setWalkReset(value=>value+1)}}><RotateCcw size={14}/> Back to entrance</button>
    </div>}
   </div>
   {!walk&&<><div className="camera-presets" role="group" aria-label="Camera views">
    <button type="button" className="chip" onClick={()=>move('fit')}><Maximize size={14}/> Fit auditorium</button>
    <button type="button" className="chip" onClick={()=>move('front')}><Eye size={14}/> Front</button>
    <button type="button" className="chip" onClick={()=>move('top')}><Scan size={14}/> Top</button>
    <button type="button" className="chip" disabled={!focusedSeat} onClick={()=>move('focus')}><Crosshair size={14}/> Focus seat</button>
   </div>
   <div className="camera-icons" role="group" aria-label="Camera controls">
    <button type="button" className="icon-button" title="Zoom in" aria-label="Zoom in" onClick={()=>move('zoom-in')}><Plus size={17}/></button>
    <button type="button" className="icon-button" title="Zoom out" aria-label="Zoom out" onClick={()=>move('zoom-out')}><Minus size={17}/></button>
    <button type="button" className="icon-button" title="Rotate" aria-label="Rotate camera" onClick={()=>move('rotate')}><RotateCw size={16}/></button>
    <button type="button" className="icon-button" title="Drag to pan" aria-label="Pan camera" aria-pressed={pan} onClick={()=>setPan(!pan)}><Hand size={16}/></button>
    <button type="button" className="icon-button" title="Reset camera" aria-label="Reset camera" onClick={()=>move('reset')}><RotateCcw size={16}/></button>
   </div>
   </>}
   <p className="muted compact camera-hint">{walk?'Use WASD or hold an on-screen arrow to walk. Drag the view to look around.':pan?'Drag to move the camera.':'Drag to orbit. Scroll or pinch to zoom.'}</p>
  </div>}
 </div>
}

function WebGLFallback({back,report}:{back?:()=>void;report?:()=>void}){
 useEffect(()=>{report?.()},[report])
 return <div className="seat-canvas-loading"><div className="stack">
  <strong>3D view is unavailable in this browser.</strong>
  <span className="muted compact">You can continue choosing seats with the 2D map.</span>
  {back&&<button type="button" className="button secondary" onClick={back}>Return to 2D Map</button>}
 </div></div>
}

export function ViewFromSeat({hall,display,selected,initialSeat,close,artwork,trailerVideo}:{
 hall:Auditorium;display:SeatDisplays;selected:Seat[];initialSeat:string;close:()=>void;artwork:string;trailerVideo?:HTMLVideoElement
}){
 const dialog=useRef<HTMLDialogElement>(null)
 const [seatId,setSeatId]=useState(initialSeat)
 const seat=selected.find(item=>item.id===seatId)??selected[0]
 const item=display.get(seat.id)!
 const items=[...display.values()]
 const geometryItems=useMemo(()=>hall.rows.flatMap(row=>row.places),[hall])
 useEffect(()=>{
  const modal=dialog.current
  modal?.showModal()
  return ()=>{if(modal?.open)modal.close()}
 },[])
 return <dialog ref={dialog} className="seat-preview" aria-labelledby="seat-preview-title"
  onCancel={event=>{event.preventDefault();close()}}
  onClick={event=>{if(event.target===event.currentTarget)close()}}>
  <div className="seat-preview-content">
   <div className="row spaced">
    <div><h2 id="seat-preview-title">View From My Seat</h2><p className="muted compact">Estimated sightline from a modelled auditorium.</p></div>
    <button type="button" className="icon-button" aria-label="Close seat preview" onClick={close}><X size={21}/></button>
   </div>
   <div className="seat-preview-layout">
    <div className="auditorium-shell">
     <SceneCanvas label="First-person 3D seat preview" fallback={<WebGLFallback/>}>
      <AuditoriumScene hall={hall} immersive artwork={artwork} showtime trailerVideo={trailerVideo} trailerPlaying={!!trailerVideo&&!trailerVideo.paused}/>
      <CinemaSeat3D items={items} geometryItems={geometryItems} interior/>
      <SeatedCamera seat={seat} hall={hall}/>
     </SceneCanvas>
     <div className="scene-corner"><Eye size={14}/> Seat {seat.id} · Estimated view</div>
    </div>
    <div className="stack">
     <Field label="Compare selected seats"><select value={seat.id} onChange={event=>setSeatId(event.target.value)}>
      {selected.map(option=><option key={option.id} value={option.id}>{option.id} · {option.category}</option>)}
     </select></Field>
     <SeatMeasurements item={item} hall={hall} compact/>
    </div>
   </div>
  </div>
 </dialog>
}
