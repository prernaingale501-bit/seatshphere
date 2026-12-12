import { Html } from '@react-three/drei'
import { useThree } from '@react-three/fiber'
import { useEffect,useLayoutEffect,useMemo } from 'react'
import { CanvasTexture,SRGBColorSpace,VideoTexture } from 'three'
import type { Auditorium } from '../auditorium'
import { TheatreInterior,TheatreLights } from './TheatreInterior'

function screenTexture(name:string,immersive:boolean) {
 const canvas=document.createElement('canvas')
 canvas.width=1024
 canvas.height=428
 const context=canvas.getContext('2d')!
 const lighting=context.createLinearGradient(0,0,1024,428)
 lighting.addColorStop(0,'#15122a')
 lighting.addColorStop(.56,'#25334a')
 lighting.addColorStop(1,'#60442b')
 context.fillStyle=lighting
 context.fillRect(0,0,1024,428)
 context.strokeStyle='#e5ad4655'
 context.lineWidth=3
 context.strokeRect(26,26,972,376)
 context.beginPath()
 context.moveTo(462,157)
 context.lineTo(562,157)
 context.strokeStyle='#f4ca78'
 context.stroke()
 context.textAlign='center'
 context.fillStyle='#f7e9d0'
 context.font='700 58px system-ui'
 context.fillText('SeatSphere',512,241)
 context.fillStyle='#e6caa4'
 context.font='600 19px system-ui'
 context.letterSpacing='5px'
 context.fillText(immersive?name.toUpperCase():name.toUpperCase()+' · FRONT',512,286)
 const texture=new CanvasTexture(canvas)
 texture.colorSpace=SRGBColorSpace
 return texture
}

function YouTubeScreen({height,onHost}:{height:number;onHost:(element:HTMLDivElement|null)=>void}){
 const canvas=useThree(state=>state.gl.domElement)
 // Drei updates these canvas styles while its depth mask is mounted.
 useLayoutEffect(()=>()=>{canvas.style.removeProperty('z-index');canvas.style.removeProperty('position');canvas.style.removeProperty('pointer-events')},[canvas])
 return <Html transform occlude="blending" position={[0,0,.008]} distanceFactor={height*400/360}
  zIndexRange={[8,0]} pointerEvents="none" style={{width:640,height:360}}>
  <div className="cinema-youtube-host" ref={onHost}/>
 </Html>
}

function CinemaScreen3D({hall,immersive,artwork,trailerVideo,youtube,onScreenHost}:{
 hall:Auditorium;immersive:boolean;artwork:string;trailerVideo?:HTMLVideoElement;youtube:boolean;
 onScreenHost:(element:HTMLDivElement|null)=>void
}){
 const invalidate=useThree(state=>state.invalidate)
 const {width,height,bottom}=hall.screen
 const label=useMemo(()=>screenTexture(hall.name,immersive),[hall.name,immersive,artwork])
 const videoTexture=useMemo(()=>{
  if(!trailerVideo)return
  const texture=new VideoTexture(trailerVideo)
  texture.colorSpace=SRGBColorSpace
  return texture
 },[trailerVideo])
 useEffect(()=>()=>videoTexture?.dispose(),[videoTexture])
 useEffect(()=>{
  const image=new Image()
  if(/^https?:/.test(artwork))image.crossOrigin='anonymous'
  image.onload=()=>{
   const canvas=label.image as HTMLCanvasElement
   const ctx=canvas.getContext('2d')!
   const scale=Math.max(canvas.width/image.width,canvas.height/image.height)
   const width=image.width*scale,height=image.height*scale
   ctx.drawImage(image,(canvas.width-width)/2,(canvas.height-height)/2,width,height)
   label.needsUpdate=true
   invalidate()
  }
  image.src=artwork
  return ()=>{image.onload=null;label.dispose()}
 },[artwork,label,invalidate])
 const videoRatio=trailerVideo?.videoWidth&&trailerVideo.videoHeight?trailerVideo.videoWidth/trailerVideo.videoHeight:16/9
 return <group position={[0,bottom+height/2,.04]}>
  <mesh position={[0,0,-.055]}><boxGeometry args={[width+.22,height+.22,.08]}/><meshStandardMaterial color="#483832" roughness={.74}/></mesh>
  <mesh name="cinema-screen">
   <planeGeometry args={[width,height]}/>
   <meshBasicMaterial map={videoTexture||youtube?null:label} color={videoTexture||youtube?'#080808':'#ffffff'} toneMapped={false}/>
  </mesh>
  {videoTexture&&<mesh name="movie-trailer-video-screen" position={[0,0,.005]}>
   <planeGeometry args={[Math.min(width,height*videoRatio),Math.min(height,width/videoRatio)]}/>
   <meshBasicMaterial map={videoTexture} toneMapped={false}/>
  </mesh>}
  {youtube&&<YouTubeScreen height={height} onHost={onScreenHost}/>}
 </group>
}

function VideoFrameInvalidation({video,playing}:{video:HTMLVideoElement;playing:boolean}){
 const invalidate=useThree(state=>state.invalidate)
 useEffect(()=>{
  if(!playing)return
  let frame=0,interval=0
  const callback=()=>{invalidate();frame=video.requestVideoFrameCallback(callback)}
  if('requestVideoFrameCallback' in video)frame=video.requestVideoFrameCallback(callback)
  else interval=window.setInterval(invalidate,1000/30)
  return ()=>{
   if(frame&&'cancelVideoFrameCallback' in video)video.cancelVideoFrameCallback(frame)
   if(interval)window.clearInterval(interval)
  }
 },[video,playing,invalidate])
 return null
}

const aisles=(hall:Auditorium)=>[-hall.aisleX,0,hall.aisleX]

function CinemaFloor3D({hall}:{hall:Auditorium}) {
 const floor='#231e23'
 const aisle='#342c30'
 const first=hall.rows[0]
 return <group>
  <mesh position={[0,-.26,hall.depth/2-.45]}>
   <boxGeometry args={[hall.width,.5,hall.depth+.94]}/><meshStandardMaterial color="#171721" roughness={.98}/>
  </mesh>
  <mesh position={[0,.01,1.19]}>
   <boxGeometry args={[hall.width*.82,.14,2.5]}/><meshStandardMaterial color="#302822" roughness={.83}/>
  </mesh>
  {hall.rows.map((row,i)=>{
   const rowZ=row.z
   const baseHeight=row.y+.22
   return <group key={row.label}>
    <mesh position={[0,row.y-baseHeight/2,rowZ]}>
     <boxGeometry args={[hall.width,baseHeight,hall.rowDepth+.015]}/><meshStandardMaterial color={floor} roughness={.97}/>
    </mesh>
    {aisles(hall).map(x=><group key={x} position={[x,row.y,rowZ]}>
     <mesh position={[0,.013,0]}><boxGeometry args={[.92,.025,hall.rowDepth]}/><meshStandardMaterial color={aisle} roughness={.95}/></mesh>
     <mesh position={[0,.024,-hall.rowDepth/2+.045]}><boxGeometry args={[.88,.025,.075]}/><meshStandardMaterial color="#19171a" roughness={.65}/></mesh>
     {[-.3,.3].map(edge=><mesh key={edge} position={[edge,.039,-hall.rowDepth/2+.045]}>
      <boxGeometry args={[.15,.006,.029]}/><meshBasicMaterial color="#f3af61"/>
     </mesh>)}
     {i>0&&<mesh position={[0,-.067,-hall.rowDepth/2-.072]}><boxGeometry args={[.9,.13,.16]}/><meshStandardMaterial color={aisle} roughness={.9}/></mesh>}
    </group>)}
   </group>
  })}
  {aisles(hall).map(x=><mesh key={x} position={[x,.015,(first.z-hall.rowDepth/2+2.45)/2]}>
   <boxGeometry args={[.9,.025,first.z-hall.rowDepth/2-2.45]}/><meshStandardMaterial color={aisle} roughness={.95}/>
  </mesh>)}
 </group>
}

export function AuditoriumScene({hall,immersive,artwork,trailerVideo,trailerPlaying,youtube,onScreenHost}:{
 hall:Auditorium;immersive:boolean;artwork:string;trailerVideo?:HTMLVideoElement;trailerPlaying:boolean;youtube:boolean;
 onScreenHost:(element:HTMLDivElement|null)=>void
}){
 return <>
  {trailerVideo&&<VideoFrameInvalidation video={trailerVideo} playing={trailerPlaying}/>}
  <TheatreLights hall={hall} showtime={trailerPlaying||youtube}/>
  {!immersive&&<directionalLight color="#ffe6cc" intensity={1.25} position={[1,9,11]}/>}
  <CinemaFloor3D hall={hall}/>
  <TheatreInterior hall={hall} cutaway={!immersive} showtime={trailerPlaying||youtube}/>
  <CinemaScreen3D hall={hall} immersive={immersive} artwork={artwork} trailerVideo={trailerVideo} youtube={youtube} onScreenHost={onScreenHost}/>
 </>
}
