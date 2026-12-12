import { money } from '../../utils/format'
import type { quote } from '../offers/quote'

export function BookingTotals({total}:{total:ReturnType<typeof quote>}){
 return <div className="total-lines"><div><span>Ticket subtotal</span><span>{money(total.subtotal)}</span></div><div><span>Convenience fee</span><span>{money(total.fee)}</span></div><div><span>Taxes</span><span>{money(total.tax)}</span></div><div><span>Discount</span><span className="success">−{money(total.discount)}</span></div><div><span>Total payable</span><span className="gold">{money(total.total)}</span></div></div>
}
