import { useThree } from '@react-three/fiber'
import { useEffect,useLayoutEffect,useMemo,useRef } from 'react'
import { AdditiveBlending,CanvasTexture,Color,InstancedMesh,Object3D,Quaternion,RepeatWrapping,SRGBColorSpace,Vector3 } from 'three'
import type { Auditorium } from '../auditorium'
import { rearAisle } from './theatreLayout'

const ceiling=6.65
const wall='#272127'
const bronze='#957450'
const wood='#362625'

function surfaceTexture(kind:'carpet'|'wall'|'glow'){
 const canvas=document.createElement('canvas')
 canvas.width=256
 canvas.height=128
 const ctx=canvas.getContext('2d')!
 if(kind==='glow'){
  const gradient=ctx.createRadialGradient(128,64,0,128,64,63)
  gradient.addColorStop(0,'rgba(255,163,75,.55)')
  gradient.addColorStop(.25,'rgba(255,123,42,.22)')
  gradient.addColorStop(1,'rgba(255,123,42,0)')
  ctx.scale(2,1)
  ctx.translate(-64,0)
  ctx.fillStyle=gradient
  ctx.fillRect(64,0,128,128)
 }else{
  ctx.fillStyle=kind==='carpet'?'#302027':'#41282f'
  ctx.fillRect(0,0,256,128)
  for(let i=0;i<6700;i++){
   const x=(i*89+Math.floor(i/31)*13)%256,y=(i*61+Math.floor(i/3)*7)%128
   ctx.fillStyle=i%4===0?'#b78a6b22':i%4===1?'#be9d9b19':'#0504062c'
   ctx.fillRect(x,y,kind==='wall'?2:1,i%5===0?3:1)
  }
  if(kind==='carpet'){
   ctx.strokeStyle='#ac755031'
   ctx.lineWidth=1
   for(const x of [0,64,128,192,256]){
    ctx.beginPath();ctx.moveTo(x-32,64);ctx.lineTo(x,18);ctx.lineTo(x+32,64);ctx.lineTo(x,110);ctx.closePath();ctx.stroke()
   }
  }
 }
 const texture=new CanvasTexture(canvas)
 texture.colorSpace=SRGBColorSpace
 if(kind==='carpet'){
  texture.wrapS=RepeatWrapping
  texture.repeat.set(7,1)
 }
 return texture
}

type Point=[number,number,number]
type Block={at:Point;size:Point;color:string}

function TheatreBlocks({blocks,lit=false}:{blocks:Block[];lit?:boolean}){
 const mesh=useRef<InstancedMesh>(null)
 const invalidate=useThree(state=>state.invalidate)
 useLayoutEffect(()=>{
  const instances=mesh.current
  if(!instances)return
  const shape=new Object3D(),color=new Color()
  blocks.forEach(({at,size,color:shade},index)=>{
   shape.position.set(...at)
   shape.scale.set(...size)
   shape.updateMatrix()
   instances.setMatrixAt(index,shape.matrix)
   instances.setColorAt(index,color.set(shade))
  })
  instances.instanceMatrix.needsUpdate=true
  if(instances.instanceColor)instances.instanceColor.needsUpdate=true
  instances.computeBoundingSphere()
  invalidate()
 },[blocks,invalidate])
 return <instancedMesh ref={mesh} args={[undefined,undefined,blocks.length]}>
  <boxGeometry/>{lit?<meshBasicMaterial toneMapped={false}/>:<meshStandardMaterial roughness={.84}/>}
 </instancedMesh>
}

const beams=Array.from({length:7},(_,i)=>2.5+i*2.45)
const sides=[-1,1]

function theatreBlocks(hall:Auditorium,showtime:boolean,cutaway:boolean) {
 const rear=rearAisle(hall),length=rear.end
 const lamp=showtime?'#aa5733':'#ffc887'
 const surfaces:Block[]=[],lamps:Block[]=[]
 const solid=(at:Point,size:Point,color:string)=>surfaces.push({at,size,color})
 const light=(at:Point,size:Point,color=lamp)=>lamps.push({at,size,color})
 solid([0,2.94,-.24],[hall.width+.22,5.9,.32],'#20181c')
 const rearWallHeight=cutaway?.32:ceiling-rear.y
 solid([0,rear.y+rearWallHeight/2,length+.12],[hall.width+.24,rearWallHeight,.24],wall)
 solid([0,rear.y/2-.13,(rear.start+length)/2],[hall.width,rear.y+.24,length-rear.start],'#241e22')
 if(!cutaway){
  solid([0,ceiling+.08,length/2],[hall.width+.1,.24,length+.5],'#171317')
  solid([0,ceiling-.04,length/2],[hall.width*.67,.3,length+.44],'#20191f')
 }
 if(!cutaway)beams.forEach((z,i)=>{
  solid([0,ceiling-.43,z],[hall.width*.67,.19,.23],'#30222a')
  for(const side of sides){
   solid([side*hall.width*.32,ceiling-.56,z],[.31,.06,.24],wood)
   light([side*hall.width*.32,ceiling-.595,z],[.18,.021,.135])
  }
  if(i%2===1)light([0,ceiling-.529,z],[hall.width*.49,.012,.025],showtime?'#784c40':'#d09055')
 })
 for(const side of sides){
  const wallHeight=cutaway?.48:ceiling
  const wallDepth=cutaway?hall.rows[0].z-hall.rowDepth/2:length
  solid([side*(hall.width/2+.11),wallHeight/2,wallDepth/2],[.24,wallHeight,wallDepth+.01],wall)
  if(cutaway){
   for(const row of hall.rows){
    solid([side*(hall.width/2+.11),row.y/2+.24,row.z],[.24,row.y+.48,hall.rowDepth],wall)
    solid([side*(hall.width/2+.11),row.y+.49,row.z],[.26,.045,hall.rowDepth],wood)
   }
   solid([side*(hall.width/2+.11),rear.y/2+.24,(rear.start+length)/2],[.24,rear.y+.48,length-rear.start],wall)
   solid([side*(hall.width/2+.11),rear.y+.49,(rear.start+length)/2],[.26,.045,length-rear.start],wood)
  }
  if(!cutaway){
   solid([side*(hall.width/2-.045),ceiling-.57,length/2],[.12,.26,length],wood)
   light([side*(hall.width/2-.12),ceiling-.686,length/2],[.033,.036,length-.38])
   solid([side*(hall.width/2-.07),2.84,length/2],[.14,.075,length-.75],wood)
   beams.forEach((z,i)=>{
    const x=side*(hall.width/2-.02),y=i<5?3.52:4.13
    solid([x-side*.074,y+.04,z-1.06],[.11,3.3,.054],wood)
    solid([x-side*.085,y+.01,z],[.13,.59,.34],bronze)
    light([x-side*.16,y,z],[.04,.34,.14])
    if(i%2===0)solid([x-side*.25,y+1.07,z-.69],[.39,.47,.61],'#151218')
   })
   solid([side*hall.aisleX,rear.y+1.08,length-.04],[1.29,2.26,.19],wood)
   solid([side*hall.aisleX,rear.y+1.06,length-.15],[1.02,2.04,.1],'#43262a')
   light([side*hall.aisleX,rear.y+2.45,length-.137],[.38,.11,.023],'#64bb89')
   solid([side*hall.aisleX+.32,rear.y+1.02,length-.217],[.085,.041,.043],bronze)
  }
  const curtainWidth=(hall.width-hall.screen.width)/2-.18
  const pleats=Math.ceil(curtainWidth/.13)
  for(let i=0;i<pleats;i++){
   const x=side*(hall.screen.width/2+.19+(i+.5)*curtainWidth/pleats)
   solid([x,2.94,.22+(i%2)*.07],[curtainWidth/pleats+.008,5.88,.19],i%2?'#33141d':'#4d202a')
  }
  solid([side*(hall.screen.width/2+.08),2.88,.12],[.13,5.72,.16],'#201518')
 }
 solid([0,5.92,.41],[hall.width-.2,.38,.44],'#3c101c')
 if(!cutaway){
  solid([0,5.72,length-.29],[.53,.32,.29],'#181316')
  light([0,5.72,length-.456],[.13,.12,.023],'#9cceff')
 }
 return {surfaces,lamps}
}

const beamVertex=`
 varying vec3 viewNormal;
 varying vec3 viewDirection;
 varying float along;
 void main(){
  vec4 positionInView=modelViewMatrix*vec4(position,1.0);
  viewNormal=normalMatrix*normal;
  viewDirection=-positionInView.xyz;
  along=uv.y;
  gl_Position=projectionMatrix*positionInView;
 }
`
const beamFragment=`
 varying vec3 viewNormal;
 varying vec3 viewDirection;
 varying float along;
 void main(){
  float falloff=pow(abs(dot(normalize(viewNormal),normalize(viewDirection))),1.65);
  float fade=smoothstep(0.0,.23,along)*smoothstep(0.0,.19,1.0-along);
  gl_FragColor=vec4(.53,.65,1.0,.082*falloff*fade);
 }
`

function ProjectorBeam({hall}:{hall:Auditorium}){
 const projection=useMemo(()=>{
  const projector=new Vector3(0,5.72,rearAisle(hall).end-.46)
  const screen=new Vector3(0,hall.screen.bottom+hall.screen.height/2,.17)
  const direction=projector.clone().sub(screen)
  const rotation=new Quaternion().setFromUnitVectors(new Vector3(0,1,0),direction.clone().normalize())
  return {length:direction.length(),centre:screen.lerp(projector,.5),rotation}
 },[hall])
 return <mesh position={projection.centre} quaternion={projection.rotation} scale={[1,1,.42]} renderOrder={2}>
  <cylinderGeometry args={[.045,hall.screen.width*.46,projection.length,32,1,true]}/>
  <shaderMaterial vertexShader={beamVertex} fragmentShader={beamFragment} transparent depthWrite={false} blending={AdditiveBlending} toneMapped={false}/>
 </mesh>
}

export function TheatreInterior({hall,showtime,cutaway}:{hall:Auditorium;showtime:boolean;cutaway:boolean}){
 const rear=rearAisle(hall)
 const carpet=useMemo(()=>surfaceTexture('carpet'),[])
 const felt=useMemo(()=>surfaceTexture('wall'),[])
 const glow=useMemo(()=>surfaceTexture('glow'),[])
 const {surfaces,lamps}=useMemo(()=>theatreBlocks(hall,showtime,cutaway),[hall,showtime,cutaway])
 useEffect(()=>()=>{carpet.dispose();felt.dispose();glow.dispose()},[carpet,felt,glow])
 return <group>
  <TheatreBlocks blocks={surfaces}/>
  <TheatreBlocks blocks={lamps} lit/>
  {!cutaway&&showtime&&<ProjectorBeam hall={hall}/>}
  <mesh position={[0,rear.y-.12,(rear.start+rear.end)/2]}>
   <boxGeometry args={[hall.width,.24,rear.end-rear.start+.03]}/><meshStandardMaterial map={carpet} roughness={.98}/>
  </mesh>
  {hall.rows.map(row=><mesh key={row.label} rotation={[-Math.PI/2,0,0]} position={[0,row.y+.004,row.z]}>
   <planeGeometry args={[hall.width-.01,hall.rowDepth-.008]}/><meshStandardMaterial map={carpet} roughness={.99}/>
  </mesh>)}
  <mesh position={[0,.004,3.5]} rotation={[-Math.PI/2,0,0]}><planeGeometry args={[hall.width,2.1]}/><meshStandardMaterial map={carpet} roughness={.99}/></mesh>
  {!cutaway&&sides.map(side=>beams.map((z,i)=><group key={side+':'+z} position={[side*(hall.width/2-.02),i<5?3.52:4.13,z]}>
   <mesh position={[-side*.022,.06,0]} rotation={[0,-side*Math.PI/2,0]}>
    <planeGeometry args={[2.19,3.28]}/><meshStandardMaterial map={felt} roughness={1}/>
   </mesh>
   <mesh position={[-side*.067,.04,0]} rotation={[0,-side*Math.PI/2,0]}>
    <planeGeometry args={[2.4,3.03]}/><meshBasicMaterial map={glow} transparent opacity={showtime?.36:.78} blending={AdditiveBlending} depthWrite={false} toneMapped={false}/>
   </mesh>
  </group>))}
 </group>
}

export function TheatreLights({hall,showtime}:{hall:Auditorium;showtime:boolean}){
 return <>
  <hemisphereLight color="#f6d9b7" groundColor="#432331" intensity={showtime?.58:.85}/>
  <pointLight color="#a7bbff" intensity={showtime?53:29} distance={21} decay={2} position={[0,3.7,1.55]}/>
  {[-1,1].map(side=><group key={side}>
   <pointLight color="#ffc388" intensity={showtime?13:53} distance={11} decay={2} position={[side*hall.width*.35,4.8,8]}/>
   <pointLight color="#ef9e66" intensity={showtime?12:55} distance={12} decay={2} position={[side*hall.width*.31,4.9,15.7]}/>
  </group>)}
 </>
}
