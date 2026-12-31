const C='plan-5',A=['./','index.html','manifest.webmanifest','icon-192.png','icon-180.png','widget-iphone.js','widget-card.json','widget-data.json','facts.json'];
self.addEventListener('install',e=>e.waitUntil(caches.open(C).then(c=>c.addAll(A)).then(()=>self.skipWaiting())));
self.addEventListener('activate',e=>e.waitUntil(caches.keys().then(k=>Promise.all(k.filter(x=>x.startsWith('plan-')&&x!==C).map(x=>caches.delete(x)))).then(()=>self.clients.claim())));
self.addEventListener('fetch',e=>{const u=new URL(e.request.url);if(e.request.method!=='GET'||!(u.origin===location.origin||/^fonts\./.test(u.hostname)))return;
 e.respondWith(fetch(e.request).then(r=>{if(r.ok||r.type==='opaque'){const k=r.clone();e.waitUntil(caches.open(C).then(c=>c.put(e.request,k)))}return r}).catch(()=>caches.match(e.request,{ignoreSearch:true}).then(m=>m||(e.request.mode==='navigate'?caches.match('./'):Response.error()))))});
self.addEventListener('notificationclick',e=>{e.notification.close();e.waitUntil(self.clients.matchAll({type:'window'}).then(w=>w[0]?w[0].focus():self.clients.openWindow('./')))});

/* ---------- Панель виджетов Windows 11 (Edge) ---------- */
const two=n=>String(n).padStart(2,'0'),hm=m=>two(Math.floor(m/60)%24)+':'+two(m%60);
function view(p,n=new Date()){const k=n.getFullYear()+'-'+two(n.getMonth()+1)+'-'+two(n.getDate()),L=p?.d?.[k],m=n.getHours()*60+n.getMinutes();
 if(!L)return{head:'Todaylist',sub:'Открой приложение, чтобы обновить план',items:[]};
 const a=L.map(x=>({title:p.t[x[0]],s:x[1],e:x[1]+x[2]})),c=a.filter(x=>x.s<=m&&x.e>m).pop(),N=a.filter(x=>x.s>m);
 return{head:c?c.title:N[0]?'Свободно':'На сегодня всё',sub:c?'до '+hm(c.e):N[0]?'до '+hm(N[0].s):'Можно отдохнуть',items:N.slice(0,3).map(x=>({time:hm(x.s),title:x.title}))}}
async function paint(){if(!self.widgets)return;const w=await self.widgets.getByTag('plan');if(!w)return;const r=await(await caches.open('wd')).match('widget-plan'),p=r?await r.json():null,t=await caches.match('widget-card.json')||await fetch('widget-card.json');await self.widgets.updateByTag('plan',{template:await t.text(),data:JSON.stringify(view(p))})}
self.addEventListener('message',e=>{if(e.data==='widget')e.waitUntil(paint())});
self.addEventListener('widgetinstall',e=>e.waitUntil((async()=>{await paint();try{await self.registration.periodicSync.register('plan',{minInterval:900000})}catch{}})()));
self.addEventListener('widgetuninstall',e=>e.waitUntil((async()=>{try{await self.registration.periodicSync.unregister('plan')}catch{}})()));
self.addEventListener('widgetresume',e=>e.waitUntil(paint()));
self.addEventListener('periodicsync',e=>{if(e.tag==='plan')e.waitUntil(paint())});
self.addEventListener('widgetclick',e=>{e.waitUntil(e.action==='open'?self.clients.matchAll({type:'window'}).then(w=>w[0]?w[0].focus():self.clients.openWindow('./')):paint())});
