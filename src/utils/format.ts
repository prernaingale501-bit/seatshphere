import { addDays, format, parseISO } from 'date-fns'
export const today = new Intl.DateTimeFormat('en-CA',{timeZone:'Asia/Kolkata',year:'numeric',month:'2-digit',day:'2-digit'}).format(new Date())
export const day = (offset:number) => format(addDays(parseISO(today),offset),'yyyy-MM-dd')
export const dateLabel = (date:string) => format(parseISO(date),'EEE, d MMM')
export const timeLabel = (time:string) => format(parseISO('2000-01-01T'+time),'h:mm a')
export const money = (amount:number) => '₹'+amount.toLocaleString('en-IN',{maximumFractionDigits:2})
export const durationLabel = (n:number) => Math.floor(n/60)+'h '+n%60+'m'
export const periods = [['Morning','00:00','11:59'],['Afternoon','12:00','16:59'],['Evening','17:00','20:59'],['Night','21:00','23:59']] as const
