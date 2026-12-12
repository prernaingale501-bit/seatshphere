import { useEffect,useLayoutEffect,useMemo,useRef } from 'react'
import { useThree,type ThreeEvent } from '@react-three/fiber'
import { BufferGeometry,CanvasTexture,Color,CylinderGeometry,DoubleSide,Float32BufferAttribute,InstancedMesh,Object3D,RepeatWrapping,SRGBColorSpace } from 'three'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'
import { isLoungeSeat,type SeatPlacement } from '../auditorium'
import { categoryColors,type SeatDisplay } from '../appearance'

type Pair=[number,number,number]
type Part={name:string;position:Pair;size:Pair;tilt?:number;material:'frame'|'fabric'|'trim'|'cup';arm?:boolean;round?:boolean}
const parts:Part[]=[
 {name:'pedestal',position:[0,.155,.09],size:[.27,.31,.3],material:'frame'},
 {name:'cushion',position:[0,.39,-.065],size:[.52,.18,.57],material:'fabric'},
 {name:'backrest',position:[0,.655,.275],size:[.54,.63,.19],tilt:.11,material:'fabric'},
 {name:'lumbar cushion',position:[0,.655,.174],size:[.43,.42,.09],tilt:.11,material:'fabric'},
 {name:'upper bolster',position:[0,.915,.264],size:[.47,.15,.2],tilt:.11,material:'fabric'},
 {name:'left arm',position:[-.285,.48,-.021],size:[.083,.12,.61],material:'frame',arm:true},
 {name:'right arm',position:[.285,.48,-.021],size:[.083,.12,.61],material:'frame',arm:true},
 {name:'cup holder rim',position:[.285,.542,-.223],size:[.088,.016,.088],material:'frame',arm:true,round:true},
 {name:'cup holder insert',position:[.285,.55,-.223],size:[.065,.003,.065],material:'cup',arm:true,round:true},
 {name:'seat trim',position:[0,.744,.374],size:[.39,.024,.014],tilt:.11,material:'trim'},
]
const theatreFabric={Silver:'#732e42',Gold:'#792b40',Platinum:'#692238',Recliner:'#632537',VIP:'#7f2d43'}

function partColor(item:SeatDisplay,hovered:boolean,material:Part['material']) {
 if(material==='cup')return '#0b090b'
 if(material==='frame')return '#242126'
 if(item.selected)return material==='trim'?'#ffe6a1':'#b97d38'
 if(item.seat.state==='unavailable')return material==='trim'?'#272832':'#222127'
 if(item.seat.state==='booked')return material==='trim'?'#54515c':'#38343b'
 if(item.filtered)return material==='trim'?'#38363d':'#292630'
 if(material==='trim')return hovered?'#fff0ce':item.suggested?'#83e5bd':item.score>=85?'#dda744':categoryColors[item.seat.category]
 return hovered?categoryColors[item.seat.category]:theatreFabric[item.seat.category]
}

function upholsteryTexture(){
 const canvas=document.createElement('canvas')
 canvas.width=canvas.height=64
 const context=canvas.getContext('2d')!
 const image=context.createImageData(64,64)
 for(let pixel=0;pixel<64*64;pixel++){
  const x=pixel%64,y=Math.floor(pixel/64)
  const weave=(x+y)%2===0?10:-5
  const shade=226+weave+(pixel*31%17)
  image.data.set([shade,shade,shade,255],pixel*4)
 }
 context.putImageData(image,0,0)
 const texture=new CanvasTexture(canvas)
 texture.wrapS=texture.wrapT=RepeatWrapping
 texture.repeat.set(4,4)
 texture.anisotropy=4
 texture.colorSpace=SRGBColorSpace
 return texture
}

function SeatPart({items,part,geometry,hovered,upholstery}:{
 items:SeatDisplay[];part:Part;geometry:BufferGeometry;hovered:string|null;upholstery:CanvasTexture
}) {
 const mesh=useRef<InstancedMesh>(null)
 const invalidate=useThree(state=>state.invalidate)
 useLayoutEffect(()=>{
  if(!mesh.current)return
  const transform=new Object3D(),color=new Color()
  items.forEach((item,index)=>{
   const {seat}=item
   const lounge=isLoungeSeat(seat)
   const [x,y,z]=part.position
   const [width,height,depth]=part.size
   transform.position.set(seat.position.x+x*(lounge?1.06:1),seat.position.y+y,
    seat.position.z+z*(lounge?1.14:1))
   transform.rotation.set(part.tilt?(lounge?.23:part.tilt):0,0,0)
   transform.scale.set(width*(lounge&&!part.arm?1.08:1),height*(lounge&&part.name==='backrest'?1.1:1),depth*(lounge?1.16:1))
   transform.updateMatrix()
   mesh.current!.setMatrixAt(index,transform.matrix)
   mesh.current!.setColorAt(index,color.set(partColor(item,hovered===seat.id,part.material)))
  })
  mesh.current.instanceMatrix.needsUpdate=true
  if(mesh.current.instanceColor)mesh.current.instanceColor.needsUpdate=true
  mesh.current.computeBoundingSphere()
  invalidate()
 },[geometry,items,part,hovered,invalidate])
 return <instancedMesh ref={mesh} args={[undefined,undefined,items.length]}>
  <primitive object={geometry} attach="geometry"/>
  {part.material==='trim'?<meshBasicMaterial toneMapped={false}/>:<meshStandardMaterial map={part.material==='fabric'?upholstery:null} roughness={part.material==='fabric'?.89:.63}/>}
 </instancedMesh>
}

function SeatNumbers({items}:{items:SeatPlacement[]}){
 // Draw all badges into one texture and one mesh, even when a hall has several hundred seats.
 const {geometry,texture}=useMemo(()=>{
  const width=1024,cell=64,columns=width/cell
  const canvas=document.createElement('canvas')
  canvas.width=width
  canvas.height=Math.ceil(items.length/columns)*cell
  const context=canvas.getContext('2d')!
  context.textAlign='center'
  context.textBaseline='middle'
  context.font='700 29px system-ui'
  const positions:number[]=[],uvs:number[]=[],indices:number[]=[]
  items.forEach((seat,index)=>{
   const left=(index%columns)*cell,top=Math.floor(index/columns)*cell
   context.fillStyle='#181620'
   context.fillRect(left+3,top+8,cell-6,cell-16)
   context.fillStyle='#eee0cf'
   context.fillText(String(seat.col+1),left+cell/2,top+cell/2+1)
   const {x,y,z}=seat.position
   const lounge=isLoungeSeat(seat),offset=lounge?.06:0
   const start=positions.length/3
   positions.push(x-.133,y+.801,z+.388+offset,x+.133,y+.801,z+.388+offset,
    x+.133,y+.944,z+.358+offset,x-.133,y+.944,z+.358+offset)
   const u0=(left+1)/width,u1=(left+cell-1)/width
   const v0=1-(top+cell-1)/canvas.height,v1=1-(top+1)/canvas.height
   uvs.push(u0,v0,u1,v0,u1,v1,u0,v1)
   indices.push(start,start+1,start+2,start,start+2,start+3)
  })
  const geometry=new BufferGeometry()
  geometry.setAttribute('position',new Float32BufferAttribute(positions,3))
  geometry.setAttribute('uv',new Float32BufferAttribute(uvs,2))
  geometry.setIndex(indices)
  const texture=new CanvasTexture(canvas)
  texture.colorSpace=SRGBColorSpace
  texture.anisotropy=4
  return {geometry,texture}
 },[items])
 useEffect(()=>()=>{geometry.dispose();texture.dispose()},[geometry,texture])
 return <mesh><primitive object={geometry} attach="geometry"/><meshBasicMaterial map={texture} transparent side={DoubleSide} toneMapped={false}/></mesh>
}

function SeatShadows({seats}:{seats:SeatPlacement[]}){
 const instances=useRef<InstancedMesh>(null)
 const texture=useMemo(()=>{
  const canvas=document.createElement('canvas')
  canvas.width=canvas.height=32
  const ctx=canvas.getContext('2d')!
  const falloff=ctx.createRadialGradient(16,16,2,16,16,16)
  falloff.addColorStop(0,'rgba(0,0,0,.58)')
  falloff.addColorStop(1,'rgba(0,0,0,0)')
  ctx.fillStyle=falloff
  ctx.fillRect(0,0,32,32)
  return new CanvasTexture(canvas)
 },[])
 useEffect(()=>()=>texture.dispose(),[texture])
 useLayoutEffect(()=>{
  const mesh=instances.current!
  const transform=new Object3D()
  transform.rotation.x=-Math.PI/2
  seats.forEach(({position:{x,y,z}},index)=>{
   transform.position.set(x,y+.007,z+.02)
   transform.updateMatrix()
   mesh.setMatrixAt(index,transform.matrix)
  })
  mesh.instanceMatrix.needsUpdate=true
  mesh.computeBoundingSphere()
 },[seats])
 return <instancedMesh ref={instances} args={[undefined,undefined,seats.length]}>
  <planeGeometry args={[.78,.95]}/>
  <meshBasicMaterial map={texture} transparent depthWrite={false}/>
 </instancedMesh>
}

export function CinemaSeat3D({items,geometryItems,hovered,focused,onHover,onClick}:{
 items:SeatDisplay[];geometryItems:SeatPlacement[];hovered?:string|null;focused?:string;onHover?:(id:string|null)=>void;onClick?:(id:string)=>void
}) {
 const rounded=useMemo(()=>new RoundedBoxGeometry(1,1,1,2,.12),[])
 const cylinder=useMemo(()=>new CylinderGeometry(.5,.5,1,12),[])
 const upholstery=useMemo(upholsteryTexture,[])
 const targets=useRef<InstancedMesh>(null)
 const interactive=!!onClick
 useEffect(()=>()=>{rounded.dispose();cylinder.dispose();upholstery.dispose()},[rounded,cylinder,upholstery])
 useLayoutEffect(()=>{
  if(!targets.current)return
  const volume=new Object3D()
  geometryItems.forEach((seat,index)=>{
   volume.position.set(seat.position.x,seat.position.y+.55,seat.position.z+.025)
   volume.updateMatrix()
   targets.current!.setMatrixAt(index,volume.matrix)
  })
  targets.current.instanceMatrix.needsUpdate=true
  targets.current.computeBoundingSphere()
 },[geometryItems,interactive])

 const hit=(event:ThreeEvent<MouseEvent|PointerEvent>)=>event.instanceId===undefined?undefined:geometryItems[event.instanceId]?.id
 return <>
  {parts.map(part=><SeatPart key={part.name} part={part} geometry={part.round?cylinder:rounded} items={items} hovered={focused??hovered??null} upholstery={upholstery}/>)}
  <SeatNumbers items={geometryItems}/>
  <SeatShadows seats={geometryItems}/>
  {onClick&&<instancedMesh ref={targets} args={[undefined,undefined,geometryItems.length]}
   onPointerOver={event=>{event.stopPropagation();if(event.pointerType!=='touch')onHover?.(hit(event)??null)}}
   onPointerMove={event=>{event.stopPropagation();if(event.pointerType!=='touch')onHover?.(hit(event)??null)}}
   onPointerOut={()=>onHover?.(null)}
   onClick={event=>{event.stopPropagation();const id=hit(event);if(id&&event.delta<6)onClick(id)}}>
   <boxGeometry args={[.64,1.07,.87]}/>
   <meshBasicMaterial colorWrite={false} depthWrite={false}/>
  </instancedMesh>}
 </>
}
