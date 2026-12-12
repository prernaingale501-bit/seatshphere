import { expect,test,type Page } from '@playwright/test'

async function pickPair(page:Page){
 await page.getByRole('link',{name:'Select seats',exact:true}).click()
 await page.getByRole('button',{name:'Find Best Seats'}).click()
 await page.getByRole('button',{name:'Select recommended seats'}).click()
 await expect(page.getByText('2 of 2 selected')).toBeVisible()
 await page.getByRole('button',{name:'Continue to checkout'}).click()
}
async function pay(page:Page){
 await page.getByRole('button',{name:/Pay ₹.+\(demo\)/}).click()
 await expect(page.getByRole('heading',{name:/Your Demo Booking Is Confirmed|Your Digital Ticket/})).toBeVisible()
 await expect(page.getByText('Booking ID', {exact:false}).first()).toContainText('SS-')
}

test('A · homepage through city-wide comparison and demo booking',async({page})=>{
 await page.goto('/')
 await expect(page.getByRole('heading',{name:'Lowest Ticket Prices in Mumbai'})).toBeVisible()
 await page.getByRole('link',{name:'Explore movie',exact:true}).click()
 await page.getByRole('link',{name:'Compare all cinemas'}).click()
 await expect(page.getByText('Lowest Price in Mumbai',{exact:true}).first()).toBeVisible()
 await page.getByRole('link',{name:'Book cheapest show'}).click()
 await pickPair(page)
 await pay(page)
 await page.reload()
 await expect(page.getByText('Booking ID',{exact:false}).first()).toContainText('SS-')
})

test('B · locality to cinema showtime and booking',async({page})=>{
 await page.goto('/mumbai/cinemas')
 await page.getByLabel('Search cinemas or areas').fill('Vashi')
 await expect(page.getByText('2 cinemas',{exact:true})).toBeVisible()
 await page.getByRole('link',{name:'View details'}).first().click()
 await page.getByRole('combobox',{name:'Movie',exact:true}).selectOption('the-last-horizon')
 await page.locator('.showtime').first().click()
 await pickPair(page)
 await pay(page)
})

test('C · recalculate cheapest eligible show with date and language filters',async({page})=>{
 await page.goto('/compare?movie=the-last-horizon')
 const initial=await page.getByRole('link',{name:'Book cheapest show'}).getAttribute('href')
 await page.locator('.date-strip button').nth(1).click()
 await expect(page).toHaveURL(/date=\d{4}-\d{2}-\d{2}/)
 await page.getByRole('combobox',{name:'Language',exact:true}).selectOption('Hindi')
 await expect(page.locator('.compare-row').first()).toContainText('Hindi')
 await expect(page.getByRole('link',{name:'Book cheapest show'})).not.toHaveAttribute('href',initial!)
 await expect(page.locator('.compare-row').first()).toContainText('Lowest Price in Mumbai')
 await page.getByRole('link',{name:'Book cheapest show'}).click()
 await expect(page.getByRole('heading',{name:'Confirm Showtime'})).toBeVisible()
})

test('D · login, booking history and downloadable PDF',async({page})=>{
 await page.goto('/login')
 await page.getByRole('button',{name:'Continue as demo guest'}).click()
 await page.getByRole('link',{name:'Booking history'}).click()
 await page.getByRole('button',{name:'Completed',exact:true}).click()
 await page.getByRole('link',{name:'View ticket'}).click()
 const download=page.waitForEvent('download')
 await page.getByRole('button',{name:'Download ticket as PDF'}).click()
 expect((await download).suggestedFilename()).toBe('SS-DEMO-PAST.pdf')
 await page.getByRole('button',{name:'Hide QR code'}).click()
 await expect(page.getByRole('button',{name:'View QR code'})).toBeVisible()
})

test('E · adjacent seats, coupon, failed and pending payment, retry',async({page})=>{
 await page.goto('/compare?movie=the-last-horizon')
 await page.locator('.date-strip button').nth(1).click()
 await expect(page).toHaveURL(/date=\d{4}-\d{2}-\d{2}/)
 await page.getByRole('link',{name:'Book cheapest show'}).click()
 await pickPair(page)
 const before=await page.locator('.total-lines > div').last().textContent()
 await page.getByLabel('Coupon code').fill('MOVIE10')
 await page.getByRole('button',{name:'Apply',exact:true}).click()
 await expect(page.getByText('MOVIE10 applied.')).toBeVisible()
 await expect(page.locator('.total-lines > div').last()).not.toHaveText(before!)
 await page.getByRole('combobox',{name:'Simulated payment outcome'}).selectOption('failed')
 await page.getByRole('button',{name:/Pay ₹.+\(demo\)/}).click()
 await expect(page.getByRole('alert')).toContainText('Demo payment failed')
 await page.getByRole('combobox',{name:'Simulated payment outcome'}).selectOption('pending')
 await page.getByRole('button',{name:'Retry demo payment'}).click()
 await expect(page.getByRole('alert')).toContainText('Demo payment pending')
 await page.getByRole('combobox',{name:'Simulated payment outcome'}).selectOption('successful')
 await page.getByRole('button',{name:'Retry demo payment'}).click()
 await expect(page.getByRole('heading',{name:'Your Demo Booking Is Confirmed'})).toBeVisible()
})

test('mobile · responsive navigation and rendered artwork',async({page})=>{
 await page.setViewportSize({width:390,height:844})
 await page.goto('/')
 await expect(page.getByRole('navigation',{name:'Mobile navigation'})).toBeVisible()
 await expect(page.getByRole('heading',{name:'The Last Horizon'})).toBeVisible()
 await expect(page.locator('.movie-art img').first()).toBeVisible()
 expect(await page.evaluate(()=>document.documentElement.scrollWidth)).toBe(390)
 await page.getByRole('navigation',{name:'Mobile navigation'}).getByRole('link',{name:'Compare'}).click()
 await expect(page.getByRole('heading',{name:'Compare Ticket Prices'})).toBeVisible()
 expect(await page.evaluate(()=>document.documentElement.scrollWidth)).toBe(390)
})

test('price engine · full metro scan excludes sold-out low prices and reserved seats',async({page})=>{
 await page.goto('/')
 const snapshot=await page.evaluate(async()=>{
  const repositories='/src/services/repositories/index.ts'
  const formats='/src/utils/format.ts'
  const {priceRepo,showRepo,seatRepo}=await import(repositories) as typeof import('../src/services/repositories')
  const {today}=await import(formats) as typeof import('../src/utils/format')
  const filter={city:'Mumbai' as const,date:today,movieId:'the-last-horizon'}
  const matching=showRepo.list(filter)
  const baseline=priceRepo.compare(filter)
  const best=baseline[0]
  const available=seatRepo.list(best.show).filter(s=>s.state==='available')
  const reserved=priceRepo.compare(filter,[{id:'test',show:best.show,seats:available,total:0,status:'confirmed',payment:'successful',created:today}])
  const prices=matching.flatMap(show=>seatRepo.list(show).filter(s=>s.state==='available').map(s=>s.price))
  return {price:best.price,min:Math.min(...prices),cinemas:new Set(baseline.map(r=>r.cinema.id)).size,
   soldOut:matching.some(show=>show.base<best.price&&!seatRepo.list(show).some(s=>s.state==='available')),
   reservedRemoved:!reserved.some(r=>r.show.id===best.show.id)}
 })
 expect(snapshot.price).toBe(snapshot.min)
 expect(snapshot.cinemas).toBe(32)
 expect(snapshot.soldOut).toBe(true)
 expect(snapshot.reservedRemoved).toBe(true)
})
