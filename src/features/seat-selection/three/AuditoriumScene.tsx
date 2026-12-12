import { useThree } from '@react-three/fiber'
import { useEffect,useMemo } from 'react'
import { CanvasTexture,PlaneGeometry,SRGBColorSpace,VideoTexture } from 'three'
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

function curvePlane(width:number,height:number,curve:number){
 const geometry=new PlaneGeometry(width,height,28,1)
 const position=geometry.attributes.position
 for(let i=0;i<position.count;i++)position.setZ(i,curve*(position.getX(i)/(width/2))**2)
 geometry.computeVertexNormals()
 return geometry
}

function CinemaScreen3D({hall,immersive,artwork,showtime,trailerVideo}:{hall:Auditorium;immersive:boolean;artwork?:string;showtime:boolean;trailerVideo?:HTMLVideoElement}){
 const invalidate=useThree(state=>state.invalidate)
 const {width,height,curve,bottom}=hall.screen
 const surface=useMemo(()=>curvePlane(width,height,curve),[width,height,curve])
 const surround=useMemo(()=>curvePlane(width+.25,height+.25,curve),[width,height,curve])
 const label=useMemo(()=>screenTexture(hall.name,immersive),[hall.name,immersive,artwork])
 const videoTexture=useMemo(()=>trailerVideo?new VideoTexture(trailerVideo):null,[trailerVideo])
 useEffect(()=>()=>{surface.dispose();surround.dispose()},[surface,surround])
 useEffect(()=>()=>videoTexture?.dispose(),[videoTexture])
 useEffect(()=>{
  if(!artwork)return ()=>label.dispose()
  const image=new Image()
  image.onload=()=>{
   const canvas=label.image as HTMLCanvasElement
   const ctx=canvas.getContext('2d')!
   const scale=Math.max(canvas.width/image.width,canvas.height/image.height)
   const width=image.width*scale,height=image.height*scale
   ctx.drawImage(image,(canvas.width-width)/2,(canvas.height-height)/2,width,height)
   label.needsUpdate=true
   invalidate()
  }
  image.src=/^(?:https?:|blob:|data:)/.test(artwork)||artwork.startsWith(import.meta.env.BASE_URL)
   ?artwork:import.meta.env.BASE_URL+artwork.replace(/^\//,'')
  return ()=>{image.onload=null;label.dispose()}
 },[artwork,label,invalidate])
 return <group position={[0,bottom+height/2,.04]}>
  <mesh position={[0,0,-.045]}><primitive object={surround} attach="geometry"/><meshStandardMaterial color="#a27c4a" metalness={.35} roughness={.68}/></mesh>
  <mesh name={trailerVideo?'movie-trailer-video-screen':'movie-poster-screen'}>
   <primitive object={surface} attach="geometry"/>
   <meshBasicMaterial map={videoTexture??label} color={showtime?'#ffffff':'#ccbfb9'} toneMapped={false}/>
  </mesh>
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

function CinemaFloor3D({hall,immersive}:{hall:Auditorium;immersive:boolean}) {
 const floor='#23232f'
 const aisle='#373543'
 const first=hall.rows[0]
 return <group>
  <mesh position={[0,-.26,hall.depth/2-.45]}>
   <boxGeometry args={[hall.width,.5,hall.depth+.94]}/><meshStandardMaterial color="#171721" roughness={.98}/>
  </mesh>
  <mesh position={[0,.01,1.19]}>
   <boxGeometry args={[hall.width*.82,.14,2.5]}/><meshStandardMaterial color="#24212d" roughness={.94}/>
  </mesh>
  {hall.rows.map((row,i)=>{
   const rowZ=row.z
   const baseHeight=row.y+.22
   return <group key={row.label}>
    <mesh position={[0,row.y-baseHeight/2,rowZ]}>
     <boxGeometry args={[hall.width,baseHeight,hall.rowDepth+.015]}/><meshStandardMaterial color={floor} roughness={.97}/>
    </mesh>
    {[-hall.aisleX,hall.aisleX].map(x=><group key={x} position={[x,row.y,rowZ]}>
     <mesh position={[0,.013,0]}><boxGeometry args={[.92,.025,hall.rowDepth]}/><meshStandardMaterial color={aisle} roughness={.95}/></mesh>
     <mesh position={[0,.023,-hall.rowDepth/2+.043]}><boxGeometry args={[.78,.027,.042]}/><meshBasicMaterial color={i%2===0?'#bf8845':'#83572e'}/></mesh>
     {i>0&&<mesh position={[0,-.067,-hall.rowDepth/2-.072]}><boxGeometry args={[.9,.13,.16]}/><meshStandardMaterial color={aisle} roughness={.9}/></mesh>}
    </group>)}
   </group>
  })}
  {[-hall.aisleX,hall.aisleX].map(x=><mesh key={x} position={[x,.015,(first.z-hall.rowDepth/2+2.45)/2]}>
   <boxGeometry args={[.9,.025,first.z-hall.rowDepth/2-2.45]}/><meshStandardMaterial color={aisle} roughness={.95}/>
  </mesh>)}
  {!immersive&&<mesh position={[0,1.15,hall.depth-.42]}><boxGeometry args={[hall.width,2.3,.85]}/><meshStandardMaterial color={floor}/></mesh>}
 </group>
}

function SideWalls({hall}:{hall:Auditorium}){
 const backWidth=hall.width+.22
 const wallHeight=3.55
 return <group>
  <mesh position={[0,3.01,-.32]}><boxGeometry args={[backWidth,6.02,.42]}/><meshStandardMaterial color="#1c1a28" roughness={.91}/></mesh>
  {[-1,1].map(side=><group key={side}>
   <mesh position={[side*(hall.width/2+.1),wallHeight/2,hall.depth*.49]}>
    <boxGeometry args={[.22,wallHeight,hall.depth+.4]}/><meshStandardMaterial color="#212032" roughness={.95}/>
   </mesh>
   {Array.from({length:8},(_,i)=><group key={i} position={[side*(hall.width/2-.04),1.07,1.25+i*2.1]}>
    <mesh position={[0,.65,0]}><boxGeometry args={[.09,2.43,1.62]}/><meshStandardMaterial color={i%2?'#292439':'#262234'} roughness={.95}/></mesh>
    <mesh position={[-side*.055,.93,.85]}><boxGeometry args={[.04,1.34,.035]}/><meshBasicMaterial color={i%2?'#c28a4a':'#7b542e'}/></mesh>
    <mesh position={[-side*.032,-.6,0]}><boxGeometry args={[.03,.035,1.8]}/><meshBasicMaterial color="#7d552b"/></mesh>
   </group>)}
   <mesh position={[side*(hall.screen.width/2+.8),3.15,-.065]}>
    <boxGeometry args={[.075,4.2,.06]}/><meshBasicMaterial color="#c88e4b"/>
   </mesh>
  </group>)}
 </group>
}

export function AuditoriumScene({hall,immersive=false,artwork,showtime=false,trailerVideo,trailerPlaying=false}:{hall:Auditorium;immersive?:boolean;artwork?:string;showtime?:boolean;trailerVideo?:HTMLVideoElement;trailerPlaying?:boolean}){
 return <>
  <color attach="background" args={['#11111a']}/>
  {trailerVideo&&<VideoFrameInvalidation video={trailerVideo} playing={trailerPlaying}/>}
  {immersive?<TheatreLights hall={hall} showtime={showtime}/>:<>
  <hemisphereLight color="#d7deff" groundColor="#776068" intensity={1.5}/>
  <directionalLight color="#fff1de" intensity={2} position={[1,9,11]}/>
  <pointLight color="#8ea8eb" intensity={75} distance={18} decay={2} position={[0,4,1.9]}/>
  <pointLight color="#ffc07b" intensity={56} distance={14} decay={2} position={[-3,5,12]}/>
  </>}
  <CinemaFloor3D hall={hall} immersive={immersive}/>
  {immersive?<TheatreInterior hall={hall} showtime={showtime}/>:<SideWalls hall={hall}/>}
  <CinemaScreen3D hall={hall} immersive={immersive} artwork={artwork} showtime={showtime} trailerVideo={trailerVideo}/>
 </>
}
