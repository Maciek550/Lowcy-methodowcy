'use strict';
// PZW7 0.1.18 – network-first, no personal data or API cache.
self.addEventListener('install',event=>event.waitUntil(self.skipWaiting()));
self.addEventListener('activate',event=>event.waitUntil(self.clients.claim()));
self.addEventListener('fetch',event=>{
  const request=event.request;
  if(request.method!=='GET'||new URL(request.url).origin!==self.location.origin||request.mode!=='navigate')return;
  event.respondWith(fetch(request,{cache:'no-store'}).catch(()=>new Response(
    '<!doctype html><html lang="pl"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>PZW7 – brak połączenia</title></head><body><main><h1>PZW7</h1><h2>Brak połączenia z internetem</h2><p>Połącz się z siecią, aby odczytać aktualne wyniki, zapisy i swoje konto.</p><p><a href="/">Spróbuj ponownie</a></p></main></body></html>',
    {status:200,headers:{'Content-Type':'text/html; charset=utf-8','Cache-Control':'no-store','Content-Security-Policy':"default-src 'none'; base-uri 'none'; frame-ancestors 'none'"}})));
});
