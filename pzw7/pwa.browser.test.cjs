'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),os=require('node:os'),path=require('node:path');
const {chromium}=require('playwright'),{createApp,VERSION}=require('./server.cjs');
(async()=>{
 const dir=fs.mkdtempSync(path.join(os.tmpdir(),'pzw7-pwa-'));let browser,app;
 try{
  app=createApp({dbFile:path.join(dir,'test.sqlite'),adminPassword:'test-pwa-admin-only-123',secure:false});
  await new Promise(resolve=>app.server.listen(0,'127.0.0.1',resolve));
  const base='http://127.0.0.1:'+app.server.address().port;
  browser=await chromium.launch();const context=await browser.newContext({viewport:{width:390,height:844},serviceWorkers:'allow'}),page=await context.newPage(),errors=[];
  page.on('pageerror',e=>errors.push(e.message));page.on('console',m=>{if(m.type()==='error')errors.push(m.text())});
  await page.goto(base);await page.locator('.hero-logo').waitFor();
  assert.equal(await page.title(),VERSION);assert.equal(await page.locator('footer').innerText().then(t=>t.includes(VERSION)),true);
  const manifestResponse=await page.request.get(base+'/manifest.webmanifest');assert.equal(manifestResponse.status(),200);assert.match(manifestResponse.headers()['content-type'],/application\/manifest\+json/);
  const manifest=await manifestResponse.json();assert.equal(manifest.id,'/');assert.equal(manifest.start_url,'/');assert.equal(manifest.scope,'/');assert.equal(manifest.display,'standalone');assert.equal(manifest.short_name,'PZW7');
  for(const i of manifest.icons){
   const response=await page.request.get(base+i.src);assert.equal(response.status(),200);assert.equal(response.headers()['content-type'],'image/png');
   const actual=await page.evaluate(async src=>{const im=new Image();im.src=src;await im.decode();return [im.naturalWidth,im.naturalHeight]},i.src);
   assert.equal(actual.join('x'),i.sizes);
   // Regression test: the dark emblem must fill the icon, while maskable
   // artwork stays inside Android's safe 80%-diameter circle.
   const bounds=await page.evaluate(async src=>{
    const im=new Image();im.src=src;await im.decode();
    const c=document.createElement('canvas');c.width=im.naturalWidth;c.height=im.naturalHeight;
    const ctx=c.getContext('2d');ctx.drawImage(im,0,0);
    const w=c.width,h=c.height,p=ctx.getImageData(0,0,w,h).data;
    let x0=w,x1=-1,y0=h,y1=-1,r=0;
    for(let y=0;y<h;y++)for(let x=0;x<w;x++){
     const i=4*(y*w+x);if(p[i+3]>128&&Math.max(p[i],p[i+1],p[i+2])<180){
      x0=Math.min(x0,x);x1=Math.max(x1,x);y0=Math.min(y0,y);y1=Math.max(y1,y);
      r=Math.max(r,Math.hypot(x+.5-w/2,y+.5-h/2)/w);
     }
    }
    return {width:(x1-x0+1)/w,height:(y1-y0+1)/h,r,centerX:(x0+x1+1)/(2*w),centerY:(y0+y1+1)/(2*h)};
   },i.src);
   const mask=i.purpose==='maskable';
   assert(bounds.width>=(mask ? .74 : .89)&&bounds.width<=(mask ? .80 : .97),JSON.stringify({icon:i.src,bounds}));
   assert(bounds.height>=(mask ? .72 : .87)&&bounds.height<=(mask ? .80 : .97),JSON.stringify({icon:i.src,bounds}));
   assert(Math.abs(bounds.centerX-.5)<.025&&Math.abs(bounds.centerY-.5)<.025);
   if(mask)assert(bounds.r<=.405,JSON.stringify({icon:i.src,bounds}));
   console.log('PWA_ICON_BOUNDS',i.src,JSON.stringify(bounds));
  }
  await page.waitForFunction(()=>navigator.serviceWorker.controller?.scriptURL.endsWith('/sw.js'));
  const client=await context.newCDPSession(page);const result=await client.send('Page.getInstallabilityErrors');
  assert.deepEqual(result.installabilityErrors,[]);
  // Simulate prompt delivery to verify the app's UI wiring; actual OS installation is not simulated.
  await page.evaluate(()=>{const e=new Event('beforeinstallprompt',{cancelable:true});e.prompt=async()=>{window.__pwaPromptCalled=true};e.userChoice=Promise.resolve({outcome:'accepted'});window.dispatchEvent(e)});
  await page.getByRole('button',{name:'Zainstaluj PZW7',exact:true}).click();
  assert.equal(await page.evaluate(()=>window.__pwaPromptCalled),true);assert.equal(await page.locator('#pwa-install').isVisible(),false);
  assert.deepEqual(await page.evaluate(()=>caches.keys()),[]);
  assert.deepEqual(errors,[]);
  await context.setOffline(true);await page.reload();await page.getByRole('heading',{name:'Brak połączenia z internetem'}).waitFor();
  assert.equal(await page.locator('a').getAttribute('href'),'/');
  await context.setOffline(false);await page.getByRole('link',{name:'Spróbuj ponownie'}).click();await page.locator('.hero-logo').waitFor();
  assert.equal(await page.title(),VERSION);
  console.log('PASS PWA: manifest, PNG dimensions, active service worker, Chromium installability errors=0, install button, offline recovery, no cache');
 }finally{if(browser)await browser.close();if(app){await new Promise(r=>app.server.close(r));app.db.close()}fs.rmSync(dir,{recursive:true,force:true});}
})().catch(e=>{console.error(e);process.exitCode=1});
