import type { Category } from '../../types'

export const categories: readonly Category[] = ['Silver','Gold','Platinum','Recliner','VIP']
export const rowCategories: readonly Category[] = [
 'Silver','Silver','Gold','Gold','Platinum','Platinum','Platinum','Recliner','Recliner','VIP',
]

export function categoryFromValue(value:unknown):Category|undefined {
 if(value==='Normal')return 'Silver'
 if(value==='Executive')return 'Gold'
 if(value==='Premium')return 'Platinum'
 return categories.find(category=>category===value)
}
