import { expect,test,type Page } from '@playwright/test'

test.use({
 hasTouch:true,
 launchOptions:{
  executablePath:process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE,
  args:['--enable-unsafe-swiftshader'],
 },
})

const twoD='2D Map'
const threeD='3D View'
const summary=(page:Page)=>page.getByRole('region',{name:'Booking summary'})
const pick=(page:Page,id:string)=>page.locator('.map-seat[data-seat="'+id+'"]')
const stage=(page:Page)=>page.getByRole('region',{name:'Interactive 3D auditorium'})

async function openSeatMap(page:Page) {
 await page.goto('/compare?movie=the-last-horizon')
 await page.getByRole('link',{name:'Book cheapest show'}).click()
 await page.getByRole('link',{name:'Select seats',exact:true}).click()
 await expect(page.getByRole('button',{name:twoD,exact:true})).toHaveAttribute('aria-pressed','true')
}

async function open3D(page:Page){
 await page.getByRole('button',{name:threeD,exact:true}).click()
 await expect(stage(page)).toHaveAttribute('data-ready','true',{timeout:15000})
 await expect(stage(page).locator('canvas')).toBeVisible()
 await page.getByRole('button',{name:'Seat overview',exact:true}).click()
}

async function projectedSeat(page:Page,seatId:string,view:'top'|'reset'){
 await stage(page).scrollIntoViewIfNeeded()
 return stage(page).locator('canvas').evaluate(async(canvas,{seatId,view})=>{
  const repoPath='/src/services/repositories/index.ts'
  const hallPath='/src/features/seat-selection/auditorium.ts'
  const cameraPath='/src/features/seat-selection/three/CameraControls.tsx'
  const {showRepo}=await import(repoPath) as typeof import('../src/services/repositories')
  const {auditoriumFor}=await import(hallPath) as typeof import('../src/features/seat-selection/auditorium')
  const {auditoriumCamera}=await import(cameraPath) as typeof import('../src/features/seat-selection/three/CameraControls')
  const show=showRepo.get(location.pathname.split('/')[2])!
  const hall=auditoriumFor(show)
  const seat=hall.rows.flatMap(row=>row.places).find(place=>place.id===seatId)!
  const rect=canvas.getBoundingClientRect()
  const aspect=rect.width/rect.height
  const {target,position}=auditoriumCamera(hall,aspect,view)
  const back=position.clone().sub(target).normalize()
  const right=position.clone().set(0,1,0).cross(back).normalize()
  const up=back.clone().cross(right)
  const point=position.clone().set(seat.position.x,seat.position.y+1.05,seat.position.z+.025).sub(position)
  const scale=-point.dot(back)*Math.tan(46*Math.PI/360)
  return {
   x:rect.x+(1+point.dot(right)/(scale*aspect))*rect.width/2,
   y:rect.y+(1-point.dot(up)/scale)*rect.height/2,
  }
 },{seatId,view})
}

async function hoverSeat(page:Page,id:string,view:'top'|'reset'='top'){
 const point=await projectedSeat(page,id,view)
 await page.mouse.move(point.x,point.y)
 await expect(page.getByTestId('seat-tooltip').locator('strong')).toHaveText('Seat '+id)
 return point
}

test('2D map, per-category pricing and aisle-safe recommendations feed the real checkout',async({page})=>{
 const resourceRequests:string[]=[]
 page.on('request',request=>resourceRequests.push(request.url()))
 await openSeatMap(page)
 expect(resourceRequests.some(url=>url.includes('/three/Experience.tsx'))).toBe(false)
 expect(new Set(await page.locator('.map-row').evaluateAll(rows=>rows.map(row=>row.querySelectorAll('button').length))).size).toBeGreaterThan(1)
 await expect(page.locator('.map-seat[data-state=sold]').first()).toBeDisabled()
 await expect(page.locator('.map-seat[data-state=unavailable]').first()).toBeDisabled()
 await page.getByRole('button',{name:'Zoom in 2D map'}).click()
 await expect(page.getByRole('button',{name:'Zoom out 2D map'})).toBeEnabled()
 await page.getByRole('button',{name:'Reset 2D map zoom'}).click()
 await page.getByRole('button',{name:'Find Best Seats'}).click()
 const adjacent=await page.locator('.map-seat[data-suggested=true]').evaluateAll(seats=>seats.map(seat=>({
  id:seat.getAttribute('data-seat')!,status:seat.getAttribute('data-state'),section:seat.parentElement!.className+':'+Array.from(seat.parentElement!.parentElement!.children).indexOf(seat.parentElement!),
 })))
 expect(adjacent).toHaveLength(2)
 expect(adjacent.every(seat=>seat.status==='available')).toBe(true)
 expect(adjacent[0].id[0]).toBe(adjacent[1].id[0])
 expect(Number(adjacent[1].id.slice(1))-Number(adjacent[0].id.slice(1))).toBe(1)
 expect(adjacent[0].section).toBe(adjacent[1].section)

 await page.getByRole('button',{name:/^Silver ₹/}).click()
 const silver=page.getByRole('button',{name:/^Seat [AB]\d+, Silver, .*Available$/}).filter({visible:true})
 const silverSeat=silver.and(page.locator('button:not(:disabled)')).first()
 const silverPrice=Number((await silverSeat.getAttribute('aria-label'))!.match(/₹(\d+)/)![1])
 await silverSeat.click()
 await page.getByRole('button',{name:/^Gold ₹/}).click()
 const gold=page.getByRole('button',{name:/^Seat [CD]\d+, Gold, .*Available$/}).and(page.locator('button:not(:disabled)')).first()
 const goldPrice=Number((await gold.getAttribute('aria-label'))!.match(/₹(\d+)/)![1])
 await gold.click()
 await expect(summary(page)).toContainText('2 of 2 selected')
 await expect(page.locator('.seat-inspector')).toContainText('Off-centre angle')
 await expect(summary(page)).toContainText('₹'+(silverPrice+goldPrice+48+9))
 await page.getByRole('button',{name:'Continue to checkout'}).click()
 await expect(page.getByRole('heading',{name:'Checkout',exact:true})).toBeVisible()
 await expect(page.locator('.total-lines').last()).toContainText('₹'+(silverPrice+goldPrice+48+9))
})

test('real WebGL picking synchronizes both modes and camera controls render new views',async({page})=>{
 await page.setViewportSize({width:1360,height:1080})
 await openSeatMap(page)
 const available=page.locator('.map-seat[data-state=available]')
 const initial=await available.first().getAttribute('data-seat')
 await available.first().click()
 const sold=await page.locator('.map-seat[data-state=sold]').first().getAttribute('data-seat')
 const other=await page.locator('.map-seat[data-state=available][data-best=true]').first().getAttribute('data-seat')
 await open3D(page)
 await expect(summary(page)).toContainText('1 of 2 selected')
 const overview=await stage(page).locator('canvas').screenshot()
 await page.getByRole('button',{name:'Zoom in',exact:true}).click()
 await expect.poll(async()=>Buffer.compare(await stage(page).locator('canvas').screenshot(),overview)).not.toBe(0)
 await page.getByRole('button',{name:'Zoom out',exact:true}).click()
 await page.getByRole('button',{name:'Rotate camera'}).click()
 await page.getByRole('button',{name:'Pan camera'}).click()
 await expect(page.getByRole('button',{name:'Pan camera'})).toHaveAttribute('aria-pressed','true')
 await page.getByRole('button',{name:'Reset camera'}).click()
 await expect(page.getByRole('button',{name:'Pan camera'})).toHaveAttribute('aria-pressed','false')
 await expect.poll(async()=>Buffer.compare(await stage(page).locator('canvas').screenshot(),overview)).toBe(0)
 await page.getByRole('button',{name:'Fit auditorium'}).click()
 await page.getByRole('button',{name:'Front',exact:true}).click()
 await page.getByRole('button',{name:'Focus seat'}).click()
 await page.getByRole('button',{name:'Top',exact:true}).click()

 const soldPoint=await hoverSeat(page,sold!)
 await expect(page.getByTestId('seat-tooltip')).toContainText('Sold')
 await page.mouse.click(soldPoint.x,soldPoint.y)
 await expect(summary(page)).toContainText('1 of 2 selected')

 const point=await hoverSeat(page,other!)
 await expect(page.getByTestId('seat-tooltip')).toContainText('Best view')
 await page.mouse.click(point.x,point.y)
 await expect(summary(page)).toContainText('2 of 2 selected')
 await expect(page.locator('.seat-inspector')).toContainText('Seat '+other)
 await page.getByRole('button',{name:twoD,exact:true}).click()
 await expect(pick(page,initial!)).toHaveAttribute('aria-pressed','true')
 await expect(pick(page,other!)).toHaveAttribute('aria-pressed','true')

 await page.getByRole('button',{name:'View From My Seat'}).click()
 const dialog=page.getByRole('dialog',{name:'View From My Seat'})
 await expect(dialog).toBeVisible()
 const pov=dialog.getByRole('region',{name:'First-person 3D seat preview'})
 await expect(pov).toHaveAttribute('data-ready','true')
 const firstView=await pov.locator('canvas').screenshot()
 await dialog.getByRole('combobox',{name:'Compare selected seats'}).selectOption(initial!)
 await expect(dialog.getByRole('heading',{name:'Seat '+initial,exact:true})).toBeVisible()
 await expect.poll(async()=>Buffer.compare(await pov.locator('canvas').screenshot(),firstView)).not.toBe(0)
 await page.keyboard.press('Escape')
 await expect(dialog).not.toBeVisible()

 await open3D(page)
 await page.getByRole('button',{name:'Top',exact:true}).click()
 const selectedPoint=await hoverSeat(page,other!)
 await page.mouse.click(selectedPoint.x,selectedPoint.y)
 await expect(summary(page)).toContainText('1 of 2 selected')
})

test('switching showtimes loads fresh inventory and clears the active selection',async({page})=>{
 await openSeatMap(page)
 await page.locator('.map-seat[data-state=available]').first().click()
 const originalSeats=await page.locator('.map-seat').evaluateAll(seats=>seats.map(seat=>seat.getAttribute('data-state')))
 const timeDropdown=page.getByRole('combobox',{name:'Showtime',exact:true})
 const current=await timeDropdown.inputValue()
 const other=await timeDropdown.locator('option').evaluateAll((options,current)=>options.map(option=>(option as HTMLOptionElement).value).find(id=>id!==current),current)
 if(other){
  await timeDropdown.selectOption(other)
  await expect(page).toHaveURL(new RegExp('/show/'+other+'/seats'))
 }else{
  const day=page.getByRole('combobox',{name:'Show date',exact:true})
  const anotherDate=await day.locator('option').nth(1).getAttribute('value')
  await day.selectOption(anotherDate!)
  await expect(day).toHaveValue(anotherDate!)
 }
 await expect(summary(page)).toContainText('0 of 2 selected')
 await expect(page.locator('.map-seat[data-state=selected]')).toHaveCount(0)
 expect(await page.locator('.map-seat').evaluateAll(seats=>seats.map(seat=>seat.getAttribute('data-state')))).not.toEqual(originalSeats)
})

test('mobile uses a responsive WebGL canvas, touch and keyboard selection, and a sticky checkout',async({page})=>{
 await page.setViewportSize({width:390,height:844})
 await openSeatMap(page)
 const touchSeat=await page.locator('.map-seat[data-best=true][data-state=available]').first().getAttribute('data-seat')
 await open3D(page)
 await page.getByRole('button',{name:'Top',exact:true}).tap()
 const tap=await projectedSeat(page,touchSeat!,'top')
 await page.touchscreen.tap(tap.x,tap.y)
 await expect(summary(page)).toContainText('1 of 2 selected')
 const find=page.getByRole('combobox',{name:'Find a seat by number'})
 const option=await find.locator('option').filter({hasText:/Available$/}).first().getAttribute('value')
 await find.selectOption(option!)
 await page.getByRole('button',{name:'Select seat',exact:true}).click()
 await expect(summary(page)).toContainText('2 of 2 selected')
 await expect(page.locator('.seat-mobile-checkout')).toBeVisible()
 await expect(page.locator('.seat-inspector')).not.toHaveAttribute('open','')
 await page.locator('.seat-inspector summary').click()
 await page.getByRole('button',{name:'View From My Seat'}).click()
 await expect(page.getByRole('region',{name:'First-person 3D seat preview'}).locator('canvas')).toBeVisible()
 expect(await page.evaluate(()=>document.documentElement.scrollWidth)).toBe(390)
})

test('WebGL failure offers a path back to the working 2D selection',async({page})=>{
 await page.addInitScript(()=>{
  const getContext=HTMLCanvasElement.prototype.getContext
  HTMLCanvasElement.prototype.getContext=function(type:string,...args:unknown[]){
   if(type.startsWith('webgl'))return null
   return Reflect.apply(getContext,this,[type,...args])
  } as typeof getContext
 })
 await openSeatMap(page)
 await page.locator('.map-seat[data-state=available]').first().click()
 await page.getByRole('button',{name:threeD,exact:true}).click()
 await expect(page.getByText('3D view is unavailable in this browser.')).toBeVisible()
 await page.getByRole('button',{name:'Return to 2D Map'}).click()
 await expect(page.locator('.map-seat[data-state=selected]')).toHaveCount(1)
})


test('walkthrough moves at eye level and lets guests dim the theatre',async({page})=>{
 test.setTimeout(65000)
 await page.setViewportSize({width:1360,height:1050})
 await openSeatMap(page)
 await page.locator('.map-seat[data-state=available]').first().click()
 await page.getByRole('button',{name:threeD,exact:true}).click()
 await expect(stage(page)).toHaveAttribute('data-ready','true',{timeout:20000})
 await expect(page.getByRole('button',{name:'Walkthrough',exact:true})).toHaveAttribute('aria-pressed','true')
 const canvas=stage(page).locator('canvas')
 await expect(canvas).toHaveAttribute('tabindex','0')
 await page.waitForLoadState('networkidle')
 await canvas.focus()
 const label=page.locator('.theatre-walk .scene-corner')
 await expect(label).toContainText('Rear entrance')
 await page.keyboard.down('w')
 try {
  await expect(label).toContainText(/Aisle · Row [A-J]/,{timeout:12000})
 }finally{await page.keyboard.up('w')}
 await page.getByRole('button',{name:'Back to entrance'}).click()
 await expect(label).toContainText('Rear entrance')
 await canvas.focus()
 const entrance=await canvas.screenshot()
 await page.getByRole('button',{name:'Showtime lights'}).click()
 await expect(page.getByRole('button',{name:'Showtime lights'})).toHaveAttribute('aria-pressed','true')
 await canvas.focus()
 await expect.poll(async()=>Buffer.compare(await canvas.screenshot(),entrance)).not.toBe(0)
 await expect(summary(page)).toContainText('1 of 2 selected')
})
