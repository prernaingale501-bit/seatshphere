import { coupons } from './coupons'
export const offers = coupons.map((coupon,i)=>({...coupon,kind:['Movie promotion','First booking','Demo bank offer','Weekend deal'][i]}))
