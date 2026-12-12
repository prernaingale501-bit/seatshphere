import type { Seat } from '../../types'
import { isLoungeSeat, type Auditorium } from './auditorium'

export const previewHorizontalFov=78
const degrees=(radians:number)=>radians*180/Math.PI

export function seatMetrics(seat:Seat,hall:Auditorium) {
 const {x,y,z}=seat.position
 const {width,bottom,height,curve}=hall.screen
 const eyeHeight=y+(isLoungeSeat(seat)?1.12:1.19)
 const screenHeight=bottom+height/2
 const distance=Math.hypot(x,z)
 const screenAngle=degrees(Math.atan2(width/2-x,z-curve)+Math.atan2(width/2+x,z-curve))
 const offCentre=degrees(Math.atan2(Math.abs(x),z))
 const verticalAngle=degrees(Math.atan2(screenHeight-eyeHeight,distance))
 const screenFill=Math.min(100,Math.round(screenAngle/previewHorizontalFov*100))
 const viewingFit=Math.abs(screenAngle-41)*1.22
 const rowFit=Math.abs(seat.row-(hall.rows.length-1)*.55)*1.25
 const comfort=isLoungeSeat(seat)?2:seat.category==='Platinum'?1:0
 const score=Math.max(0,Math.min(100,Math.round(100-viewingFit-offCentre*.92-
  Math.abs(x)*1.7-Math.abs(verticalAngle-7)*.77-rowFit+comfort)))
 const quality=score>=85?'Excellent':score>=75?'Very Good':score>=60?'Good':score>=40?'Average':'Poor'
 const reason=score>=85?'Balanced screen coverage with a comfortable viewing angle.'
  :offCentre>15?'A side view with a more noticeable angle across the screen.'
  :screenAngle>55?'Close to the screen with a wide field of view.'
  :screenAngle<33?'A wider view of the room with a smaller screen in your field of view.'
  :'A clear view with a moderate change in screen coverage or angle.'
 return {score,quality,reason,eyeHeight,screenHeight,distance,screenAngle,offCentre,screenFill}
}
