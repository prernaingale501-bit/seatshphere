import type { Category, Show } from '../../types'

const premiums:Record<Category,number> = {Silver:0,Gold:40,Platinum:85,Recliner:165,VIP:240}
export const formatPremiums = {'2D':0,'3D':45,IMAX:110,'4DX':155}

export function seatPrice(show:Show,category:Category) {
 return show.categoryPrices?.[category] ?? show.base+premiums[category]
}
