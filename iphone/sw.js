// This worker is scoped to the published game directory. Never cache
// other pages, user navigation parameters or requests outside the game.
const prefix='cuipi-grip-page-'
const version='1d9580d2d7a3'
const key=prefix+version
const root=self.registration.scope
const page=new URL(root)
const icon=new URL('icon.png',root).href
const manifest=new URL('app.webmanifest',root).href
self.addEventListener('install',e=>e.waitUntil((async()=>{
  // Reuse the document already delivered to the phone. On updates,
  // a CDN may have the new worker but still return the previous HTML.
  const matches=async r=>r.ok&&r.headers.get('content-type')?.includes('text/html')&&
    (await r.clone().text()).trimEnd().endsWith('<!--cuipi:'+version+'-->')
  let response=await fetch(root,{cache:'force-cache'})
  if(!await matches(response)){
    response=await fetch(root+'?build='+version,{cache:'no-store'})
    if(!await matches(response))throw Error('Incomplete game update')
  }
  const cache=await caches.open(key)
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
