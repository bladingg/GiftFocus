// Guarda una copia de la app para que funcione sin internet.
// Con conexión siempre se usa la versión más nueva y se actualiza la copia.
var PREFIX='giftfocus-', CACHE=PREFIX+'v1', WAIT=3000;
var FILES=['./','manifest.webmanifest','icon-180.png','icon-192.png','icon-512.png',
  'fonts/nunito.woff2','fonts/mountains-of-christmas-700.woff2'];
var ROOT=new URL('./',self.location).href;

self.addEventListener('install',function(e){
  e.waitUntil(caches.open(CACHE).then(function(c){
    return c.addAll(FILES.map(function(f){return new Request(f,{cache:'reload'})}));
  }).then(function(){return self.skipWaiting()}));
});

// borra solo copias viejas de esta app: el dominio se comparte con otros proyectos
self.addEventListener('activate',function(e){
  e.waitUntil(caches.keys().then(function(ks){
    return Promise.all(ks.filter(function(k){return k.indexOf(PREFIX)===0&&k!==CACHE}).map(function(k){return caches.delete(k)}));
  }).then(function(){return self.clients.claim()}));
});

self.addEventListener('fetch',function(e){
  if(e.request.method!=='GET')return;
  var url=e.request.url.split(/[?#]/)[0];
  if(url===ROOT+'index.html')url=ROOT;
  if(!FILES.some(function(f){return new URL(f,ROOT).href===url}))return;

  var net=fetch(url,{cache:'no-cache'}).then(function(r){
    if(!r.ok)throw new Error('respuesta '+r.status);
    var copy=r.clone();
    return caches.open(CACHE).then(function(c){return c.put(url,copy)}).catch(function(){}).then(function(){return r});
  });
  e.waitUntil(net.catch(function(){}));

  // sin conexión, o si la red tarda más de 3 segundos, se usa la copia
  var late=new Promise(function(ok,no){setTimeout(no,WAIT)});
  e.respondWith(Promise.race([net,late]).catch(function(){
    return caches.match(url,{cacheName:CACHE}).then(function(r){return r||net});
  }));
});
