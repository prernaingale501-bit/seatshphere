import { OrbitControls } from '@react-three/drei'
import { useThree } from '@react-three/fiber'
import { useLayoutEffect,useRef,type ComponentRef } from 'react'
import { MOUSE,PerspectiveCamera,TOUCH,Vector3 } from 'three'
import type { Seat } from '../../../types'
import type { Auditorium } from '../auditorium'
import { previewHorizontalFov,seatMetrics } from '../scoring'

export type CameraAction='reset'|'fit'|'front'|'top'|'focus'|'zoom-in'|'zoom-out'|'rotate'

const overviewDirection = new Vector3(.32,.85,1)

export function auditoriumCamera(
 hall:Auditorium,aspect:number,view:'reset'|'fit'|'front'|'top',fov=46,
) {
 const target=new Vector3(0,1.45,hall.depth*.47)
 const direction=(view==='top'?new Vector3(0,1,.005):
  view==='front'?new Vector3(0,.32,1):view==='fit'?new Vector3(0,.87,1):overviewDirection.clone()).normalize()
 const right=new Vector3(0,1,0).cross(direction).normalize()
 const up=direction.clone().cross(right)
 const verticalTangent=Math.tan(fov*Math.PI/360)
 const horizontalTangent=verticalTangent*aspect
 let distance=0
 for(const x of [-hall.width/2,hall.width/2]){
  for(const y of [0,hall.screen.bottom+hall.screen.height]){
   for(const z of [-.6,hall.depth]){
    const corner=new Vector3(x,y,z).sub(target)
    distance=Math.max(distance,corner.dot(direction)+Math.max(
     Math.abs(corner.dot(right))/horizontalTangent,Math.abs(corner.dot(up))/verticalTangent,
    ))
   }
  }
 }
 return {target,position:target.clone().addScaledVector(direction,distance*1.065)}
}

export function CinemaCameraControls({hall,command,pan,selected}:{
 hall:Auditorium;command:{action:CameraAction;sequence:number};pan:boolean;selected:Seat|undefined
}) {
 const controls=useRef<ComponentRef<typeof OrbitControls>>(null)
 const {camera,size,invalidate}=useThree()
 const lastApplied=useRef(-1)
 const lastAspect=useRef(0)
 useLayoutEffect(()=>{
  const orbit=controls.current
  if(!orbit||!(camera instanceof PerspectiveCamera)||size.width===0||size.height===0)return
  if(lastApplied.current===-1){camera.fov=46;camera.updateProjectionMatrix()}
  const aspect=size.width/size.height
  const commandChanged=lastApplied.current!==command.sequence
  if(!commandChanged&&lastAspect.current===aspect)return
  lastApplied.current=command.sequence
  lastAspect.current=aspect
  const {action}=command
  if(!commandChanged||action==='reset'||action==='fit'||action==='front'||action==='top'){
   const view=action==='top'||action==='front'||action==='fit'?action:'reset'
   const {target,position}=auditoriumCamera(hall,aspect,view,camera.fov)
   camera.position.copy(position)
   orbit.target.copy(target)
  }else if(action==='focus'&&selected){
   const {x,y,z}=selected.position
   orbit.target.set(x,y+.45,z)
   camera.position.set(x+1.7,y+3.25,z+3.2)
  }else{
   const offset=camera.position.clone().sub(orbit.target)
   if(action==='rotate')offset.applyAxisAngle(camera.up,Math.PI/6)
   if(action==='zoom-in')offset.multiplyScalar(.8)
   if(action==='zoom-out')offset.multiplyScalar(1.25)
   camera.position.copy(orbit.target).add(offset)
  }
  orbit.update()
  invalidate()
 },[camera,command,hall,invalidate,selected,size.width,size.height])

 function clampTarget(){
  const orbit=controls.current
  if(!orbit)return
  const clamped=orbit.target.clone().clamp(new Vector3(-hall.width*.42,.25,0),new Vector3(hall.width*.42,5,hall.depth))
  camera.position.add(clamped.clone().sub(orbit.target))
  orbit.target.copy(clamped)
 }

 return <OrbitControls ref={controls} makeDefault enableDamping dampingFactor={.11}
  minDistance={4} maxDistance={Math.max(65,hall.width*3.8/Math.min(size.width/Math.max(1,size.height),1))}
  minPolarAngle={.005} maxPolarAngle={Math.PI*.49} onChange={clampTarget}
  mouseButtons={{LEFT:pan?MOUSE.PAN:MOUSE.ROTATE,MIDDLE:MOUSE.DOLLY,RIGHT:MOUSE.PAN}}
  touches={{ONE:pan?TOUCH.PAN:TOUCH.ROTATE,TWO:TOUCH.DOLLY_PAN}}/>
}

export function SeatedCamera({seat,hall}:{seat:Seat;hall:Auditorium}) {
 const {camera,size,invalidate}=useThree()
 useLayoutEffect(()=>{
  if(!(camera instanceof PerspectiveCamera)||!size.width||!size.height)return
  const {eyeHeight,screenHeight}=seatMetrics(seat,hall)
  camera.position.set(seat.position.x,eyeHeight,seat.position.z)
  camera.fov=2*Math.atan(Math.tan(previewHorizontalFov*Math.PI/360)/(size.width/size.height))*180/Math.PI
  camera.lookAt(0,screenHeight,0)
  camera.updateProjectionMatrix()
  invalidate()
 },[camera,hall,invalidate,seat,size.width,size.height])
 return null
}
