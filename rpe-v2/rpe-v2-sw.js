const CACHE="ranova-rpe-v2-shell-v104";
const IMAGE_CACHE="ranova-rpe-v2-images-v2";
const MAX_IMAGES=200;
const BASE=new URL("./",self.location.href);
const resolve=path=>new URL(path,BASE).href;
const CORE=[
  "../all/fonts/inter-0.woff2",
  "../all/fonts/inter-1.woff2",
  "../all/fonts/inter-2.woff2",
  "../all/fonts/inter-3.woff2",
  "../all/fonts/inter-4.woff2",
  "../all/fonts/inter-5.woff2",
  "../all/fonts/inter-6.woff2",
  "../all/ranova-typography.css?v=20260930-7",
  "../all/ranova-typography.js?v=20260930-5",
  "./",
  "./index.html",
  "./offline-marketplace.json",
  "./app.js?v=20261115-original-card-behavior",
  "./config.js",
  "./design-system.css",
  "./customer-icon.svg",
  "./customer-icon-v2.svg",
  "./customer-icon-192.svg",
  "./customer-icon-512.svg",
  "./customer-icon-maskable.svg",
  "./customer-app.webmanifest",
  "./customer-pwa.js?v=20261005-v3a75",
  "./customer-pro.js?v=20261005-v3a75",
  "./product-gallery-preview.js?v=20261114-product-stability",
  "./product-gallery-preview.css?v=20261114-product-stability",
  "./customer-pro.css?v=20261103-checkout-layout",
  "./report-store.html",
  "./ranova-prime-store.html",
  "./admin.html",
  "./admin.js",
  "./admin-icon.svg",
  "./admin-icon-v2.svg",
  "./admin-app.webmanifest"
];


const STATIC_URLS=new Set(CORE.map(resolve));
const STATIC_PATHS=new Set([...STATIC_URLS].map(url=>new URL(url).pathname));
function isStatic(url){
  return url.origin===BASE.origin && STATIC_PATHS.has(url.pathname);
}
function isPublicImage(url){
  return url.protocol==="https:" && (url.origin===BASE.origin
    ? (url.pathname.startsWith(new URL("../all/images/",BASE).pathname)||STATIC_PATHS.has(url.pathname))
    : url.pathname.includes("/storage/v1/object/public/")) &&
    ![...url.searchParams.keys()].some(k=>/token|signature|credential|key|auth/i.test(k));
}
let imageWrites=Promise.resolve();
function storeImage(cache,request,response){
  const work=imageWrites.then(async()=>{
    await cache.put(request,response);
    const keys=await cache.keys();
    for(const key of keys.slice(0,Math.max(0,keys.length-MAX_IMAGES)))await cache.delete(key);
  });
  imageWrites=work.catch(()=>{});
  return work;
}
async function warmImages(urls){
  const cache=await caches.open(IMAGE_CACHE);
  const unique=[...new Set(urls)].filter(value=>{
    try{return isPublicImage(new URL(value,BASE));}catch{return false;}
  }).slice(0,140);
  for(let i=0;i<unique.length;i+=8){
    await Promise.allSettled(unique.slice(i,i+8).map(async value=>{
      const url=new URL(value,BASE);
      const req=new Request(url.href,{mode:url.origin===BASE.origin?"same-origin":"no-cors",credentials:"omit"});
      if(await cache.match(req))return;
      const res=await fetch(req);
      if(res.ok||res.type==="opaque")await storeImage(cache,req,res);
    }));
  }
}
self.addEventListener("install",event=>{
  event.waitUntil((async()=>{
    const cache=await caches.open(CACHE);
    try{
      await cache.addAll(CORE.map(url=>new Request(resolve(url),{cache:"reload",credentials:"omit"})));
    }catch(error){
      await caches.delete(CACHE);
      console.error("RANOVA shell installation failed",error);
      throw error;
    }
    // Image warming is optional and must not block a valid shell.
  })());
});
self.addEventListener("activate",event=>{
  event.waitUntil((async()=>{
    const keys=await caches.keys();
    await Promise.all(keys.filter(k=>
      (k.startsWith("ranova-rpe-v2-shell-")||k.startsWith("ranova-rpe-v2-images-"))&&k!==CACHE&&k!==IMAGE_CACHE
    ).map(k=>caches.delete(k)));
    await self.clients.claim();
    try{
      const cache=await caches.open(CACHE);
      const snap=await (await cache.match(resolve("./offline-marketplace.json"))).json();
      await warmImages([...(snap.products||[]).map(p=>p.primary_image_url),...(snap.stores||[]).flatMap(s=>[s.logo_url,s.banner_url])].filter(Boolean));
    }catch(error){console.warn("RANOVA optional image warming failed",error);}
  })());
});
async function networkFirst(request){
  const cache=await caches.open(CACHE);
  try{
    const fresh=await fetch(request,{cache:"no-store"});
    if(fresh.ok){
      if(STATIC_URLS.has(request.url)&&!/private|no-store/i.test(fresh.headers.get("Cache-Control")||"")){
        try{await cache.put(request,fresh.clone());}catch(error){console.warn("RANOVA cache write failed",error);}
      }
      return fresh;
    }
    if(fresh.status<500)return fresh;
    const fallback=await cache.match(request);
    return fallback||fresh;
  }catch(error){
    const cached=await cache.match(request);
    if(cached)return cached;
    const url=new URL(request.url);
    if(url.pathname===new URL("customer-pro.css",BASE).pathname){
      const css=await cache.match(resolve("./customer-pro.css?v=20261103-checkout-layout"));
      if(css)return css;
    }
    if(request.mode==="navigate" && [BASE.pathname,new URL("index.html",BASE).pathname].includes(url.pathname)){
      const fallback=await cache.match(resolve("./index.html"));
      if(fallback)return fallback;
    }
    throw error;
  }
}
async function imageCacheFirst(request){
  const cache=await caches.open(IMAGE_CACHE);
  const publicRequest=new Request(request.url,{mode:new URL(request.url).origin===BASE.origin?"same-origin":"no-cors",credentials:"omit"});
  const hit=await cache.match(publicRequest);
  if(hit)return hit;
  try{
    const fresh=await fetch(publicRequest);
    if(fresh.ok||fresh.type==="opaque"){
      try{await storeImage(cache,publicRequest,fresh.clone());}catch(error){console.warn("RANOVA image cache write failed",error);}
    }
    return fresh;
  }catch(error){
    return new Response('<svg xmlns="http://www.w3.org/2000/svg" width="400" height="400"><rect width="100%" height="100%" fill="#f1f1f1"/></svg>',{headers:{"Content-Type":"image/svg+xml"}});
  }
}
self.addEventListener("fetch",event=>{
  const req=event.request;
  if(req.method!=="GET"||req.headers.has("authorization")||req.headers.has("range"))return;
  const url=new URL(req.url);
  if(req.destination==="image"&&isPublicImage(url)){event.respondWith(imageCacheFirst(req));return;}
  if(isStatic(url))event.respondWith(networkFirst(req));
});
self.addEventListener("message",event=>{
  if(event.data?.type==="SKIP_WAITING"){event.waitUntil(self.skipWaiting());return;}
  if(event.data?.type==="CACHE_MARKET_IMAGES"&&Array.isArray(event.data.urls)){
    event.waitUntil(warmImages(event.data.urls.filter(x=>typeof x==="string")).catch(error=>console.warn("RANOVA image warming failed",error)));
  }
});
