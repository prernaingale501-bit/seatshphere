export function createApiClient(baseUrl:string,fetcher:typeof fetch=fetch){
 if(!baseUrl.trim())throw new Error('VITE_API_BASE_URL is required before creating a live API client.')
 let parsed:URL
 try{parsed=new URL(baseUrl)}catch{throw new Error('The live API base URL must be an absolute URL.')}
 if(parsed.protocol!=='https:'&&parsed.hostname!=='localhost'&&parsed.hostname!=='127.0.0.1')throw new Error('The live API must use HTTPS outside localhost.')
 const base=parsed.toString().replace(/\/+$/,'')
 async function request<T>(path:string,init:RequestInit={}):Promise<T>{
  const headers=new Headers(init.headers)
  headers.set('Accept','application/json')
  if(init.body!==undefined&&!headers.has('Content-Type'))headers.set('Content-Type','application/json')
  const response=await fetcher(base+path,{...init,credentials:'include',headers})
  if(!response.ok){
   const detail=await response.text()
   throw new Error(`SeatSphere API ${response.status}: ${detail||response.statusText}`)
  }
  if(response.status===204)return undefined as T
  return response.json() as Promise<T>
 }
 return {request}
}
