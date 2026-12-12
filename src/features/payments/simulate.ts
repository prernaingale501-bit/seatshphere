import type { PaymentRepository } from '../../services/api/contracts'
export const paymentRepo:PaymentRepository={simulate:async (_method,outcome)=>{
 await new Promise(resolve=>setTimeout(resolve,650))
 return outcome
}}
