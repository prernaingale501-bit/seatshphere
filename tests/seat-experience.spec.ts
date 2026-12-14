import { expect,test,type Page } from '@playwright/test'

test.use({
 hasTouch:true,
 launchOptions:{
  executablePath:process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE,
  args:['--use-angle=swiftshader','--enable-unsafe-swiftshader'],
 },
})

const twoD='2D Map'
const threeD='3D View'
const summary=(page:Page)=>page.getByRole('region',{name:'Booking summary'})
const pick=(page:Page,id:string)=>page.locator('.map-seat[data-seat="'+id+'"]')
const stage=(page:Page)=>page.getByRole('region',{name:'Interactive 3D auditorium'})

async function openBooking(page:Page) {
 await page.goto('/compare?movie=the-last-horizon')
 await page.getByRole('link',{name:'Book cheapest show'}).click()
 await page.getByRole('link',{name:'Select seats',exact:true}).click()
}

async function openSeatMap(page:Page) {
 await openBooking(page)
 await page.getByRole('button',{name:twoD,exact:true}).click()
}

async function open3D(page:Page){
 await page.getByRole('button',{name:threeD,exact:true}).click()
 await expect(stage(page)).toHaveAttribute('data-ready','true',{timeout:15000})
 await expect(stage(page).locator('canvas')).toBeVisible()
}

async function projectedSeat(page:Page,seatId:string){
 await stage(page).scrollIntoViewIfNeeded()
 return stage(page).locator('canvas').evaluate(async(canvas,seatId)=>{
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
  const {target,position}=auditoriumCamera(hall,aspect)
  const back=position.clone().sub(target).normalize()
  const right=position.clone().set(0,1,0).cross(back).normalize()
  const up=back.clone().cross(right)
  const point=position.clone().set(seat.position.x,seat.position.y+1.05,seat.position.z+.025).sub(position)
  const scale=-point.dot(back)*Math.tan(46*Math.PI/360)
  return {
   x:rect.x+(1+point.dot(right)/(scale*aspect))*rect.width/2,
   y:rect.y+(1-point.dot(up)/scale)*rect.height/2,
  }
 },seatId)
}

async function cameraPose(page:Page,seatId?:string){
 return stage(page).locator('canvas').evaluate(async(canvas,id)=>{
  const fiberUrl=performance.getEntriesByType('resource').map(entry=>entry.name)
   .find(url=>new URL(url).pathname.endsWith('/@react-three_fiber.js'))!
  const {_roots}=await import(fiberUrl) as typeof import('@react-three/fiber')
  const camera=_roots.get(canvas as HTMLCanvasElement)!.store.getState().camera
  const actual=camera.position.toArray()
  const direction=camera.getWorldDirection(camera.position.clone()).toArray()
  if(!id)return {actual,direction}
  const repoPath='/src/services/repositories/index.ts'
  const hallPath='/src/features/seat-selection/auditorium.ts'
  const scoringPath='/src/features/seat-selection/scoring.ts'
  const {showRepo,seatRepo}=await import(repoPath) as typeof import('../src/services/repositories')
  const {auditoriumFor}=await import(hallPath) as typeof import('../src/features/seat-selection/auditorium')
  const {seatMetrics}=await import(scoringPath) as typeof import('../src/features/seat-selection/scoring')
  const show=showRepo.get(location.pathname.split('/')[2])!
  const seat=seatRepo.list(show).find(place=>place.id===id)!
  const {eyeHeight,screenHeight}=seatMetrics(seat,auditoriumFor(show))
  const expected=[seat.position.x,eyeHeight,seat.position.z]
  const screenDirection=camera.position.clone().set(0,screenHeight,.04).sub(camera.position).normalize().toArray()
  return {actual,direction,expected,screenDirection}
 },seatId)
}

async function hoverSeat(page:Page,id:string){
 const point=await projectedSeat(page,id)
 await page.mouse.move(point.x,point.y)
 await expect(page.getByTestId('seat-tooltip').locator('strong')).toHaveText('Seat '+id)
 return point
}

test('2D map, per-category pricing and aisle-safe recommendations feed the real checkout',async({page})=>{
 await openSeatMap(page)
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

test('WebGL picking updates Redux and transitions to distinct seat perspectives',async({page})=>{
 test.setTimeout(90000)
 await page.setViewportSize({width:1360,height:1080})
 await openBooking(page)
 await expect(page.getByRole('button',{name:threeD,exact:true})).toHaveAttribute('aria-pressed','true')
 const canvas=stage(page).locator('canvas')
 const shell=page.locator('.auditorium-shell')
 await expect(stage(page)).toHaveAttribute('data-ready','true',{timeout:18000})
 await expect(page.getByRole('button',{name:'Pause trailer',exact:true})).toBeVisible()
 await expect(page.getByRole('group',{name:'Walk controls'})).toHaveCount(0)
 await page.getByRole('button',{name:twoD,exact:true}).click()
 const available=page.locator('.map-seat[data-state=available]')
 const initial=(await available.first().getAttribute('data-seat'))!
 await available.first().click()
 const sold=(await page.locator('.map-seat[data-state=sold]').first().getAttribute('data-seat'))!
 const other=(await page.locator('.map-row[aria-label="Row J"] .map-seat[data-state=available]').last().getAttribute('data-seat'))!
 await open3D(page)

 const soldPoint=await hoverSeat(page,sold)
 await expect(page.getByTestId('seat-tooltip')).toContainText('Sold')
 await page.mouse.click(soldPoint.x,soldPoint.y)
 await expect(summary(page)).toContainText('1 of 2 selected')
 await expect(shell).toHaveAttribute('data-camera-seat','')

 const overview=await cameraPose(page)
 const rect=(await canvas.boundingBox())!
 await page.mouse.move(rect.x+rect.width/2,rect.y+rect.height/2)
 await page.mouse.wheel(0,-100)
 await expect.poll(()=>cameraPose(page)).not.toEqual(overview)
 await page.getByRole('button',{name:'Reset view'}).click()
 await expect.poll(()=>cameraPose(page)).toEqual(overview)

 const point=await hoverSeat(page,other)
 await page.mouse.click(point.x,point.y)
 await expect(shell).toHaveAttribute('data-camera-seat',other,{timeout:12000})
 await expect(summary(page)).toContainText('2 of 2 selected')
 await expect(page.locator('.seat-inspector')).toContainText('Seat '+other)
 const backPose=await cameraPose(page,other)
 expect(backPose.actual).toEqual(backPose.expected)
 expect(backPose.direction[0]).toBeCloseTo(backPose.screenDirection![0])
 const backView=await canvas.screenshot()
 await page.mouse.move(rect.x+rect.width/2,rect.y+rect.height/2)
 await page.mouse.down()
 await page.mouse.move(rect.x+rect.width/2+100,rect.y+rect.height/2+30,{steps:4})
 await page.mouse.up()
 await expect.poll(async()=>Buffer.compare(await canvas.screenshot(),backView)).not.toBe(0)
 await expect(summary(page)).toContainText('2 of 2 selected')
 expect((await cameraPose(page)).actual).toEqual(backPose.actual)

 await page.getByRole('button',{name:twoD,exact:true}).click()
 await expect(pick(page,initial)).toHaveAttribute('aria-pressed','true')
 await expect(pick(page,other)).toHaveAttribute('aria-pressed','true')
 await page.getByRole('button',{name:'Inspect seat '+initial,exact:true}).click()
 await page.getByRole('button',{name:'View From My Seat',exact:true}).click()
 await expect(shell).toHaveAttribute('data-camera-seat',initial,{timeout:18000})
 expect(Buffer.compare(await canvas.screenshot(),backView)).not.toBe(0)
 const frontPose=await cameraPose(page,initial)
 expect(frontPose.actual).toEqual(frontPose.expected)
 expect(frontPose.actual[2]).toBeLessThan(backPose.actual[2])
 const lookup=page.getByRole('combobox',{name:'Find a seat by number'})
 for(const id of ['E2','E8','E15']){
  await lookup.selectOption(id)
  await page.getByRole('button',{name:'View from this seat',exact:true}).click()
  await expect(shell).toHaveAttribute('data-camera-seat',id,{timeout:18000})
  const pose=await cameraPose(page,id)
  expect(pose.actual).toEqual(pose.expected)
  expect(pose.direction[0]).toBeCloseTo(pose.screenDirection![0])
 }
 await page.getByRole('button',{name:'Return to auditorium'}).click()
 await expect.poll(()=>cameraPose(page)).toEqual(overview)
 await expect(summary(page)).toContainText('2 of 2 selected')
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
 const tap=await projectedSeat(page,touchSeat!)
 await page.touchscreen.tap(tap.x,tap.y)
 await expect(summary(page)).toContainText('1 of 2 selected')
 const find=page.getByRole('combobox',{name:'Find a seat by number'})
 const option=await find.locator('option').filter({hasText:/Available$/}).first().getAttribute('value')
 expect(option).toMatch(/^A\d+$/)
 await find.selectOption(option!)
 await page.getByRole('button',{name:'Select seat',exact:true}).click()
 await expect(summary(page)).toContainText('2 of 2 selected')
 await expect(page.locator('.seat-mobile-checkout')).toBeVisible()
 await expect(page.locator('.seat-inspector')).not.toHaveAttribute('open','')
 await page.locator('.seat-inspector summary').click()
 await page.getByRole('button',{name:'View From My Seat'}).click()
 await expect(stage(page).locator('canvas')).toBeVisible()
 await expect(page.locator('.auditorium-shell')).not.toHaveAttribute('data-camera-seat','')
 const beforeDrag=await cameraPose(page)
 const bounds=(await stage(page).boundingBox())!
 const x=bounds.x+bounds.width/2,y=bounds.y+bounds.height/2
 const cdp=await page.context().newCDPSession(page)
 await cdp.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x,y}]})
 await cdp.send('Input.dispatchTouchEvent',{type:'touchMove',touchPoints:[{x:x+50,y:y+12}]})
 await cdp.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]})
 await expect.poll(async()=>(await cameraPose(page)).direction).not.toEqual(beforeDrag.direction)
 expect((await cameraPose(page)).actual).toEqual(beforeDrag.actual)
 await expect(summary(page)).toContainText('2 of 2 selected')
 await expect(page.locator('.auditorium-shell')).toHaveAttribute('data-camera-seat',option!)
 const beforeScroll=await page.evaluate(()=>window.scrollY)
 await cdp.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x,y}]})
 for(const distance of [20,45,75,110]){
  await cdp.send('Input.dispatchTouchEvent',{type:'touchMove',touchPoints:[{x,y:y-distance}]})
 }
 await cdp.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]})
 await expect.poll(()=>page.evaluate(()=>window.scrollY)).toBeGreaterThan(beforeScroll)
 const back=page.locator('.auditorium-shell').getByRole('button',{name:'Return to auditorium'})
 await back.tap()
 await expect(page.locator('.auditorium-shell')).toHaveAttribute('data-camera-seat','')
 await expect(summary(page)).toContainText('2 of 2 selected')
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

test('the auditorium switches between direct video, a projected YouTube player, and artwork',async({page})=>{
 test.setTimeout(90000)
 await page.setViewportSize({width:1360,height:1080})
 await page.goto('/compare')
 const webm=await page.evaluate(async()=>{
  const canvas=document.createElement('canvas')
  canvas.width=160
  canvas.height=90
  const ctx=canvas.getContext('2d')!
  const stream=canvas.captureStream(15)
  const recorder=new MediaRecorder(stream,{mimeType:'video/webm;codecs=vp8'})
  const chunks:Blob[]=[]
  const done=new Promise<Blob>(resolve=>{
   recorder.ondataavailable=event=>chunks.push(event.data)
   recorder.onstop=()=>resolve(new Blob(chunks,{type:'video/webm'}))
  })
  let frame=0
  recorder.start()
  const timer=setInterval(()=>{
   ctx.fillStyle=frame++%5?'#ea2191':'#30ace0'
   ctx.fillRect(0,0,160,90)
   if(frame===48){clearInterval(timer);recorder.stop()}
  },65)
  const blob=await done
  stream.getTracks().forEach(track=>track.stop())
  return Array.from(new Uint8Array(await blob.arrayBuffer()))
 })
 await page.route('https://media.example.test/trailer.webm',route=>route.fulfill({
  contentType:'video/webm',body:Buffer.from(webm),headers:{'access-control-allow-origin':'*'},
 }))
 await page.route('https://www.youtube.com/iframe_api',route=>route.fulfill({
  contentType:'text/javascript',
  body:`
   window.YT = {Player: class {
    constructor(element, {events}) {
     this.element=element;
     this.events=events;
     this.time=0;
     queueMicrotask(()=>events.onReady({target:this}));
    }
    playVideo() { this.events.onStateChange({target:this,data:1}); }
    pauseVideo() { this.events.onStateChange({target:this,data:2}); }
    mute() { this.muted=true; }
    unMute() { this.muted=false; }
    isMuted() { return this.muted; }
    getDuration() { return 90; }
    getCurrentTime() { return this.time; }
    seekTo(value) { this.time=value; }
    destroy() { this.element.remove(); }
   }};
   window.onYouTubeIframeAPIReady();
  `,
 }))
 await page.route('https://www.youtube.com/embed/**',route=>route.fulfill({
  contentType:'text/html',body:'<body style="background:#18bce4">YouTube integration fixture</body>',
 }))
 const fallbackUrl=await page.getByRole('link',{name:'Book cheapest show'}).getAttribute('href')
 await page.evaluate(async showId=>{
  const path='/src/services/repositories/index.ts'
  const {showRepo,movieRepo}=await import(path) as typeof import('../src/services/repositories')
  const show=showRepo.get(showId)!
  const movie=movieRepo.get(show.movieId)!
  const sources=[
   {id:'direct-trailer-test',title:'Direct trailer test',trailerUrl:'https://media.example.test/trailer.webm'},
   {id:'youtube-trailer-test',title:'YouTube trailer test',trailerUrl:'https://youtu.be/abcdefghijk'},
   {id:'missing-trailer-test',title:'Missing trailer test',trailerUrl:undefined},
  ]
  const saved=JSON.parse(localStorage.getItem('seatsphere-v1')??'{}')
  localStorage.setItem('seatsphere-v1',JSON.stringify({...saved,
   managedMovies:sources.map(source=>({...movie,...source})),
   managedShows:sources.map(source=>({...show,id:source.id,movieId:source.id})),
  }))
 },fallbackUrl!.split('/')[2].split('?')[0])
 await page.addInitScript(()=>{
  const play=HTMLMediaElement.prototype.play
  const blocked=new WeakSet<HTMLMediaElement>()
  HTMLMediaElement.prototype.play=function(){
   if(this.getAttribute('src')?.includes('media.example.test'))this.loop=true
   if(this.getAttribute('src')?.includes('/trailers/')&&!this.muted&&!blocked.has(this)){
    blocked.add(this)
    return Promise.reject(new DOMException('Sound requires a tap','NotAllowedError'))
   }
   return play.call(this)
  }
 })
 await page.goto('/show/direct-trailer-test/seats')
 const shell=page.locator('.auditorium-shell')
 await expect(stage(page)).toHaveAttribute('data-ready','true',{timeout:18000})
 await expect(shell).toHaveAttribute('data-screen-media','video')
 const video=page.locator('video.cinema-video-source')
 await expect.poll(()=>video.evaluate(element=>(element as HTMLVideoElement).currentTime)).toBeGreaterThan(0)
 await page.getByRole('button',{name:'Pause trailer',exact:true}).click()
 await expect.poll(()=>video.evaluate(element=>(element as HTMLVideoElement).paused)).toBe(true)
 await expect(page.getByRole('button',{name:'Resume trailer'})).toBeVisible()

 await page.goto('/show/youtube-trailer-test/seats')
 await expect(stage(page)).toHaveAttribute('data-ready','true',{timeout:18000})
 await expect(shell).toHaveAttribute('data-screen-media','youtube')
 const iframe=stage(page).locator('iframe')
 await expect(iframe).toHaveAttribute('src',/embed\/abcdefghijk\?enablejsapi=1&origin=/)
 await expect(page.getByRole('button',{name:'Pause trailer',exact:true})).toBeEnabled()
 await stage(page).scrollIntoViewIfNeeded()
 const frameBox=(await iframe.boundingBox())!
 const stageBox=(await stage(page).boundingBox())!
 const projected=await stage(page).screenshot({scale:'css'})
 const pixel=await page.evaluate(async({png,x,y})=>{
  const image=await createImageBitmap(await (await fetch('data:image/png;base64,'+png)).blob())
  const canvas=new OffscreenCanvas(image.width,image.height)
  const ctx=canvas.getContext('2d')!
  ctx.drawImage(image,0,0)
  return Array.from(ctx.getImageData(x,y,1,1).data)
 },{png:projected.toString('base64'),x:frameBox.x+frameBox.width/2-stageBox.x,y:frameBox.y+frameBox.height/2-stageBox.y})
 expect(pixel.slice(0,3)).toEqual([24,188,228])
 const overviewWidth=frameBox.width
 const lookup=page.getByRole('combobox',{name:'Find a seat by number'})
 const seat=(await lookup.locator('option').filter({hasText:/^A\d+.*Available$/}).first().getAttribute('value'))!
 await lookup.selectOption(seat)
 await page.getByRole('button',{name:'Select seat',exact:true}).click()
 await expect(shell).toHaveAttribute('data-camera-seat',seat,{timeout:15000})
 expect((await iframe.boundingBox())!.width).toBeGreaterThan(overviewWidth)
 await expect(summary(page)).toContainText('1 of 2 selected')
 await page.getByRole('button',{name:'Pause trailer',exact:true}).click()
 await expect(page.getByRole('button',{name:'Resume trailer',exact:true})).toBeEnabled()
 await page.goto(fallbackUrl!.split('?')[0]+'/seats')
 await expect(shell).toHaveAttribute('data-screen-media','video')
 const bundled=page.locator('video.cinema-video-source')
 await expect.poll(()=>bundled.evaluate(element=>{
  const video=element as HTMLVideoElement&{captureStream():MediaStream}
  return video.captureStream().getAudioTracks().length
 })).toBeGreaterThan(0)
 const sound=page.getByRole('button',{name:'Enable sound',exact:true})
 await expect(sound).toBeVisible()
 await page.getByRole('button',{name:'Pause trailer',exact:true}).click()
 await expect.poll(()=>bundled.evaluate(element=>(element as HTMLVideoElement).paused)).toBe(true)
 await sound.click()
 await expect.poll(()=>bundled.evaluate(element=>(element as HTMLVideoElement).muted)).toBe(false)
 await expect(page.getByRole('button',{name:'Mute trailer',exact:true})).toBeVisible()
 await page.getByRole('button',{name:'Pause trailer',exact:true}).click()
 await expect.poll(()=>bundled.evaluate(element=>(element as HTMLVideoElement).paused)).toBe(true)
 await page.goto('/show/missing-trailer-test/seats')
 await expect(page.getByText('Trailer unavailable',{exact:true})).toBeVisible()
 await expect(shell).toHaveAttribute('data-screen-media','poster')
})
