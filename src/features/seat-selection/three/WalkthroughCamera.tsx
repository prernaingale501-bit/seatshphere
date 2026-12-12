import { useFrame,useThree } from '@react-three/fiber'
import { useEffect,useLayoutEffect,useRef,type RefObject } from 'react'
import { MathUtils,PerspectiveCamera } from 'three'
import type { Auditorium } from '../auditorium'
import { canWalk,rearAisle,walkFloor,walkLocation } from './walkLayout'

export type WalkDirection='forward'|'backward'|'left'|'right'
const directions:Record<string,WalkDirection> = {
 KeyW:'forward',ArrowUp:'forward',KeyS:'backward',ArrowDown:'backward',
 KeyA:'left',ArrowLeft:'left',KeyD:'right',ArrowRight:'right',
}
const eyeHeight=1.65

export function WalkthroughCamera({hall,reset,movement,wake,onLocation}:{
 hall:Auditorium;reset:number;movement:RefObject<Set<WalkDirection>>;wake:RefObject<(()=>void)|null>;onLocation:(location:string)=>void
}){
 const {camera,gl,invalidate}=useThree()
 const look=useRef({yaw:.17,pitch:-.056})
 const keys=useRef(new Set<string>())
 const lastLocation=useRef('Rear entrance')

 useLayoutEffect(()=>{
  if(!(camera instanceof PerspectiveCamera))return
  const rear=rearAisle(hall)
  camera.fov=57
  camera.position.set(hall.aisleX,rear.y+eyeHeight,rear.end-.65)
  look.current={yaw:.17,pitch:-.056}
  lastLocation.current='Rear entrance'
  onLocation(lastLocation.current)
  camera.rotation.set(look.current.pitch,look.current.yaw,0,'YXZ')
  camera.updateProjectionMatrix()
  invalidate()
 },[camera,hall,reset,invalidate,onLocation])

 useEffect(()=>{
  const canvas=gl.domElement
  wake.current=invalidate
  canvas.tabIndex=0
  canvas.setAttribute('aria-label','Walkthrough. Use W A S D or arrow keys to move. Drag to look.')
  canvas.focus({preventScroll:true})
  let drag:{id:number;x:number;y:number}|null=null
  function down(event:PointerEvent){
   if(event.button!==0||!event.isPrimary)return
   canvas.focus({preventScroll:true})
   drag={id:event.pointerId,x:event.clientX,y:event.clientY}
  }
  function turn(event:PointerEvent){
   if(!drag||event.pointerId!==drag.id)return
   look.current.yaw-=(event.clientX-drag.x)*.004
   look.current.pitch=MathUtils.clamp(look.current.pitch-(event.clientY-drag.y)*.004,-1.15,1.15)
   drag.x=event.clientX
   drag.y=event.clientY
   camera.rotation.set(look.current.pitch,look.current.yaw,0,'YXZ')
   invalidate()
  }
  function stop(){drag=null}
  function keyDown(event:KeyboardEvent){
   if(!directions[event.code]||event.metaKey||event.ctrlKey||event.altKey)return
   event.preventDefault()
   keys.current.add(event.code)
   invalidate()
  }
  function keyUp(event:KeyboardEvent){keys.current.delete(event.code)}
  function clear(){keys.current.clear();movement.current.clear();stop()}
  canvas.addEventListener('pointerdown',down)
  canvas.addEventListener('keydown',keyDown)
  canvas.addEventListener('blur',clear)
  window.addEventListener('pointermove',turn)
  window.addEventListener('pointerup',stop)
  window.addEventListener('pointercancel',stop)
  window.addEventListener('keyup',keyUp)
  window.addEventListener('blur',clear)
  return ()=>{
   clear()
   wake.current=null
   canvas.removeAttribute('tabindex')
   canvas.removeAttribute('aria-label')
   canvas.removeEventListener('pointerdown',down)
   canvas.removeEventListener('keydown',keyDown)
   canvas.removeEventListener('blur',clear)
   window.removeEventListener('pointermove',turn)
   window.removeEventListener('pointerup',stop)
   window.removeEventListener('pointercancel',stop)
   window.removeEventListener('keyup',keyUp)
   window.removeEventListener('blur',clear)
  }
 },[camera,gl,invalidate,movement,wake])

 useFrame((_,elapsed)=>{
  const pressed=new Set([...movement.current,...Array.from(keys.current,key=>directions[key])])
  const dz=Number(pressed.has('backward'))-Number(pressed.has('forward'))
  const dx=Number(pressed.has('right'))-Number(pressed.has('left'))
  const time=Math.min(elapsed,.15)
  const steps=Math.max(1,Math.ceil(time/.035))
  const step=time/steps*2.9/(Math.hypot(dx,dz)||1)
  const {yaw}=look.current
  const {position}=camera
  const offsetX=(dx*Math.cos(yaw)+dz*Math.sin(yaw))*step
  const offsetZ=(dz*Math.cos(yaw)-dx*Math.sin(yaw))*step
  for(let i=0;i<steps;i++){
   if(canWalk(hall,position.x+offsetX,position.z))position.x+=offsetX
   if(canWalk(hall,position.x,position.z+offsetZ))position.z+=offsetZ
  }
  const location=walkLocation(hall,position.z)
  if(location!==lastLocation.current){
   lastLocation.current=location
   onLocation(location)
  }
  const eye=walkFloor(hall,position.z)+eyeHeight
  position.y=MathUtils.damp(position.y,eye,13,time)
  if(pressed.size||Math.abs(position.y-eye)>.005)invalidate()
 })
 return null
}
