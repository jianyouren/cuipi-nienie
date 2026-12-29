// This worker is scoped to the published game directory. Never cache
// other pages, user navigation parameters or requests outside the game.
const prefix='cuipi-grip-page-'
const key=prefix+'a339aacc39d0'
const root=self.registration.scope
const page=new URL(root)
const icon=new URL('icon.png',root).href
const manifest=new URL('app.webmanifest',root).href
self.addEventListener('install',e=>e.waitUntil((async()=>{
  const cache=await caches.open(key)
  const response=await fetch(root,{cache:'no-cache'})
  if(!response.ok||!response.headers.get('content-type')?.includes('text/html')||
    !(await response.clone().text()).includes('id="grips"'))throw Error('Not the game')
  await cache.put(root,response)
  await self.skipWaiting()
})()))
self.addEventListener('activate',e=>e.waitUntil((async()=>{
  await self.clients.claim()
  for(const k of await caches.keys())if(k.startsWith(prefix)&&k!==key)await caches.delete(k)
  const cache=await caches.open(key)
  await Promise.allSettled([cache.add(icon),cache.add(manifest)])
})()))
self.addEventListener('fetch',e=>{
  const url=new URL(e.request.url)
  if(e.request.method!=='GET'||url.origin!==page.origin)return
  const isHome=e.request.mode==='navigate'&&
    (url.pathname===page.pathname||url.pathname===page.pathname+'index.html')
  if(!isHome&&url.href!==icon&&url.href!==manifest)return
  e.respondWith((async()=>{
    try{
      const response=await(await caches.open(key)).match(isHome?root:url.href)
      if(response)return response
    }catch{}
    return fetch(e.request)
  })())
})
