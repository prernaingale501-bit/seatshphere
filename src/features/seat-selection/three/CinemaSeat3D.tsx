import { useEffect,useLayoutEffect,useMemo,useRef } from 'react'
import { useThree,type ThreeEvent } from '@react-three/fiber'
import { BufferGeometry,CanvasTexture,Color,DoubleSide,Float32BufferAttribute,InstancedMesh,Object3D,SRGBColorSpace } from 'three'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'
import { isLoungeSeat,type SeatPlacement } from '../auditorium'
import { categoryColors,type SeatDisplay } from '../appearance'

type Pair=[number,number,number]
type Part={name:string;position:Pair;size:Pair;tilt?:number;material:'frame'|'fabric'|'trim';arm?:boolean}
const parts:Part[]=[
 {name:'pedestal',position:[0,.155,.09],size:[.27,.31,.3],material:'frame'},
 {name:'cushion',position:[0,.39,-.065],size:[.52,.18,.57],material:'fabric'},
 {name:'backrest',position:[0,.655,.275],size:[.54,.63,.19],tilt:.11,material:'fabric'},
 {name:'upper bolster',position:[0,.915,.264],size:[.47,.15,.2],tilt:.11,material:'fabric'},
 {name:'left arm',position:[-.285,.48,-.021],size:[.083,.12,.61],material:'frame',arm:true},
 {name:'right arm',position:[.285,.48,-.021],size:[.083,.12,.61],material:'frame',arm:true},
 {name:'seat trim',position:[0,.744,.374],size:[.45,.037,.018],tilt:.11,material:'trim'},
]
const theatreFabric={Silver:'#732e42',Gold:'#792b40',Platinum:'#692238',Recliner:'#632537',VIP:'#7f2d43'}
const fabricColors={Silver:'#4c5479',Gold:'#643d37',Platinum:'#4b3970',Recliner:'#23564f',VIP:'#713951'}

function partColor(item:SeatDisplay,hovered:boolean,material:Part['material'],interior:boolean) {
 if(material==='frame')return item.selected?'#664719':'#262330'
 if(item.selected)return material==='trim'?'#ffe6a1':'#d89a29'
 if(item.seat.state!=='available')return material==='trim'?'#42434c':'#33313a'
 if(item.filtered)return material==='trim'?'#38363d':'#292630'
 if(material==='trim')return hovered?'#fff0ce':item.suggested?'#83e5bd':item.score>=85?'#dda744':categoryColors[item.seat.category]
 return hovered?categoryColors[item.seat.category]:(interior?theatreFabric:fabricColors)[item.seat.category]
}

function SeatPart({items,part,geometry,hovered,interior}:{
 items:SeatDisplay[];part:Part;geometry:RoundedBoxGeometry;hovered:string|null;interior:boolean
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
   mesh.current!.setColorAt(index,color.set(partColor(item,hovered===seat.id,part.material,interior)))
  })
  mesh.current.instanceMatrix.needsUpdate=true
  if(mesh.current.instanceColor)mesh.current.instanceColor.needsUpdate=true
  mesh.current.computeBoundingSphere()
  invalidate()
 },[geometry,items,part,hovered,interior,invalidate])
 return <instancedMesh ref={mesh} args={[undefined,undefined,items.length]}>
  <primitive object={geometry} attach="geometry"/>
  {part.material==='trim'?<meshBasicMaterial toneMapped={false}/>:<meshStandardMaterial roughness={part.material==='fabric'?.92:.64}/>}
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

export function CinemaSeat3D({items,geometryItems,hovered,onHover,onClick,interior=false}:{
 items:SeatDisplay[];geometryItems:SeatPlacement[];hovered?:string|null;interior?:boolean;onHover?:(id:string|null)=>void;onClick?:(id:string)=>void
}) {
 const rounded=useMemo(()=>new RoundedBoxGeometry(1,1,1,2,.12),[])
 const targets=useRef<InstancedMesh>(null)
 const interactive=!!onClick
 useEffect(()=>()=>rounded.dispose(),[rounded])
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
  {parts.map(part=><SeatPart key={part.name} part={part} geometry={rounded} items={items} hovered={hovered??null} interior={interior}/>)}
  <SeatNumbers items={geometryItems}/>
  {onClick&&<instancedMesh ref={targets} args={[undefined,undefined,geometryItems.length]}
   onPointerOver={event=>{event.stopPropagation();onHover?.(hit(event)??null)}}
   onPointerMove={event=>{event.stopPropagation();onHover?.(hit(event)??null)}}
   onPointerOut={()=>onHover?.(null)}
   onClick={event=>{event.stopPropagation();const id=hit(event);if(id&&event.delta<6)onClick(id)}}>
   <boxGeometry args={[.64,1.07,.87]}/>
   <meshBasicMaterial colorWrite={false} depthWrite={false}/>
  </instancedMesh>}
 </>
}
