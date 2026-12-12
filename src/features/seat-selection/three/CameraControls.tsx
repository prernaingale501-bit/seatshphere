import { useFrame,useThree } from '@react-three/fiber'
import { useLayoutEffect,useRef } from 'react'
import { MathUtils,PerspectiveCamera,Quaternion,Spherical,Vector3 } from 'three'
import type { Seat } from '../../../types'
import type { Auditorium } from '../auditorium'
import { previewHorizontalFov,seatMetrics } from '../scoring'

const up=new Vector3(0,1,0)
const overviewFov=46
const screenZ=.04

export function auditoriumCamera(hall:Auditorium,aspect:number) {
 const target=new Vector3(0,1.45,hall.depth*.47)
 const direction=new Vector3(.22,.95,1).normalize()
 const right=up.clone().cross(direction).normalize()
 const vertical=direction.clone().cross(right)
 const tangent=Math.tan(MathUtils.degToRad(overviewFov/2))
 let distance=0
 for(const x of [-hall.width/2,hall.width/2]){
  for(const y of [0,hall.screen.bottom+hall.screen.height]){
   for(const z of [0,hall.depth]){
    const corner=new Vector3(x,y,z).sub(target)
    distance=Math.max(distance,corner.dot(direction)+Math.max(
     Math.abs(corner.dot(right))/(tangent*aspect),Math.abs(corner.dot(vertical))/tangent,
    ))
   }
  }
 }
 return {target,position:target.clone().addScaledVector(direction,distance*1.09)}
}

type Pose={position:Vector3;target:Vector3;fov:number}

export function CinemaCameraControls({hall,seat,reset,onArrive}:{hall:Auditorium;seat?:Seat;reset:number;onArrive:(seatId:string)=>void}){
 const {camera,size,invalidate,gl}=useThree()
 const pose=useRef<Pose|null>(null)
 const start=useRef<Omit<Pose,'target'>|null>(null)
 const startedAt=useRef(0)
 const orbit=useRef(new Spherical())
 const look=useRef({yaw:0,pitch:0})
 const initialized=useRef(false)
 const touchTarget=useRef<{position:Vector3;rotation:Quaternion}|null>(null)
 const rotation=useRef(new Quaternion())
 const direction=useRef(new Vector3())
 const aspect=size.width/Math.max(1,size.height)
 const {x=0,z=0}=seat?.position??{}
 const eye=seat?seatMetrics(seat,hall).eyeHeight:0
 const screenY=hall.screen.bottom+hall.screen.height/2
 const id=seat?.id??''

 useLayoutEffect(()=>{
  if(!(camera instanceof PerspectiveCamera)||aspect<=0)return
  touchTarget.current=null
  const overview=auditoriumCamera(hall,aspect)
  orbit.current.setFromVector3(overview.position.clone().sub(overview.target))
  look.current={yaw:0,pitch:0}
  const next=id?{
   position:new Vector3(x,eye,z),
   target:new Vector3(0,screenY,screenZ),
   fov:Math.min(77,MathUtils.radToDeg(2*Math.atan(Math.tan(MathUtils.degToRad(previewHorizontalFov/2))/aspect))),
  }:{...overview,fov:overviewFov}
  const reduced=window.matchMedia('(prefers-reduced-motion: reduce)').matches
  const firstFrame=!initialized.current
  if(firstFrame){
   camera.position.copy(overview.position)
   camera.lookAt(overview.target)
   initialized.current=true
  }
  if(reduced||firstFrame&&!id){
   camera.position.copy(next.position)
   camera.lookAt(next.target)
   camera.fov=next.fov
   camera.updateProjectionMatrix()
   start.current=null
   onArrive(id)
  }else{
   start.current={position:camera.position.clone(),fov:camera.fov}
   rotation.current.copy(camera.quaternion)
   startedAt.current=performance.now()
   onArrive('')
  }
  pose.current=next
  invalidate()
 },[camera,aspect,hall,x,eye,z,id,reset,screenY,invalidate,onArrive])

 useFrame((_,delta)=>{
  const touch=touchTarget.current
  if(touch){
   const settled=camera.position.distanceToSquared(touch.position)<.000001&&camera.quaternion.angleTo(touch.rotation)<.0005
   const blend=settled?1:1-Math.exp(-20*delta)
   camera.position.lerp(touch.position,blend)
   camera.quaternion.slerp(touch.rotation,blend)
   if(settled)touchTarget.current=null
   else invalidate()
   return
  }
  const from=start.current,to=pose.current
  if(!from||!to||!(camera instanceof PerspectiveCamera))return
  const t=Math.min(1,(performance.now()-startedAt.current)/1050)
  if(t===1){
   camera.position.copy(to.position)
   camera.lookAt(to.target)
   camera.fov=to.fov
   camera.updateProjectionMatrix()
   start.current=null
   onArrive(id)
   return
  }
  const ease=(v:number)=>MathUtils.smoothstep(v,0,1)
  // Clear the seat backs before crossing rows. The roof is cut away in transit.
  const travelHeight=Math.max(4.4,from.position.y,to.position.y)
  const horizontal=ease(MathUtils.clamp((t-.24)/.52,0,1))
  camera.position.lerpVectors(from.position,to.position,horizontal)
  camera.position.y=t<.24?MathUtils.lerp(from.position.y,travelHeight,ease(t/.24))
   :MathUtils.lerp(travelHeight,to.position.y,ease(MathUtils.clamp((t-.76)/.24,0,1)))
  camera.lookAt(to.target)
  camera.quaternion.slerpQuaternions(rotation.current,camera.quaternion,ease(t))
  camera.fov=MathUtils.lerp(from.fov,to.fov,ease(t))
  camera.updateProjectionMatrix()
  invalidate()
 })

 useLayoutEffect(()=>{
  const element=gl.domElement.parentElement??gl.domElement
  let pointer:number|null=null,originX=0,originY=0,lastX=0,lastY=0,dragged=false
  const previousPosition=new Vector3(),previousRotation=new Quaternion()
  const down=(event:PointerEvent)=>{
   if(event.button!==0||!event.isPrimary)return
   pointer=event.pointerId
   originX=lastX=event.clientX
   originY=lastY=event.clientY
   dragged=false
  }
  const move=(event:PointerEvent)=>{
   if(pointer!==event.pointerId||start.current||!pose.current||!(camera instanceof PerspectiveCamera))return
   const touch=event.pointerType==='touch'
   if(!dragged){
    const horizontal=Math.abs(event.clientX-originX),vertical=Math.abs(event.clientY-originY)
    if(touch?horizontal<8||horizontal<=vertical:Math.hypot(horizontal,vertical)<6)return
   }
   const glide=touch&&!window.matchMedia('(prefers-reduced-motion: reduce)').matches
   const sensitivity=touch?.0025:.004
   previousPosition.copy(camera.position)
   previousRotation.copy(camera.quaternion)
   touchTarget.current=null
   dragged=true
   const dx=event.clientX-lastX,dy=event.clientY-lastY
   lastX=event.clientX
   lastY=event.clientY
   if(id){
    look.current.yaw=MathUtils.clamp(look.current.yaw-dx*sensitivity,-.42,.42)
    look.current.pitch=MathUtils.clamp(look.current.pitch+dy*sensitivity,-.20,.20)
    const offset=direction.current.copy(pose.current.target).sub(camera.position)
    const bearing=Math.atan2(offset.x,-offset.z)+look.current.yaw
    const pitch=Math.atan2(offset.y,Math.hypot(offset.x,offset.z))+look.current.pitch
    offset.set(Math.sin(bearing)*Math.cos(pitch),Math.sin(pitch),-Math.cos(bearing)*Math.cos(pitch))
    camera.lookAt(offset.add(camera.position))
   }else{
    orbit.current.theta=MathUtils.clamp(orbit.current.theta-dx*sensitivity,-.54,.54)
    orbit.current.phi=MathUtils.clamp(orbit.current.phi-dy*sensitivity,.48,.86)
    camera.position.copy(direction.current.setFromSpherical(orbit.current).add(pose.current.target))
    camera.lookAt(pose.current.target)
   }
   if(glide){
    touchTarget.current={position:camera.position.clone(),rotation:camera.quaternion.clone()}
    camera.position.copy(previousPosition)
    camera.quaternion.copy(previousRotation)
   }
   invalidate()
  }
  const end=(event:PointerEvent)=>{if(event.pointerId===pointer)pointer=null}
  const wheel=(event:WheelEvent)=>{
   if(id||start.current||!pose.current||Math.abs(event.deltaX)>Math.abs(event.deltaY))return
   const fit=pose.current.position.distanceTo(pose.current.target)
   const radius=MathUtils.clamp(orbit.current.radius*Math.exp(MathUtils.clamp(event.deltaY,-120,120)*.0025),fit*.79,fit*1.22)
   if(radius===orbit.current.radius)return
   event.preventDefault()
   touchTarget.current=null
   orbit.current.radius=radius
   camera.position.copy(direction.current.setFromSpherical(orbit.current).add(pose.current.target))
   camera.lookAt(pose.current.target)
   invalidate()
  }
  element.addEventListener('pointerdown',down)
  window.addEventListener('pointermove',move)
  window.addEventListener('pointerup',end)
  window.addEventListener('pointercancel',end)
  element.addEventListener('wheel',wheel,{passive:false})
  return ()=>{
   element.removeEventListener('pointerdown',down)
   window.removeEventListener('pointermove',move)
   window.removeEventListener('pointerup',end)
   window.removeEventListener('pointercancel',end)
   element.removeEventListener('wheel',wheel)
  }
 },[camera,gl,id,invalidate])
 return null
}
