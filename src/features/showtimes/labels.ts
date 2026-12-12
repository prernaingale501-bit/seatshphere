import type { Show } from '../../types'
import { dateLabel,timeLabel } from '../../utils/format'
export function showLabel(show:Show){
 return [dateLabel(show.date),timeLabel(show.time),show.language,show.format,'Screen '+show.screen].join(' · ')
}
