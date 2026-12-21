'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),os=require('node:os');
const {chromium}=require('playwright'),{createApp,VERSION}=require('./server.cjs'),source=require('./archive-wieliszew-20260418.json');
(async()=>{const dir=fs.mkdtempSync(path.join(os.tmpdir(),'pzw7-wieliszew-')),dbFile=path.join(dir,'db'),pw='test-wieliszew-admin-123';let app,browser;
 const opts={dbFile,adminPassword:pw,secure:false,importArchive:true,importNext:true,importMarine:true,importGruntGP:true,importPartialGP:true,importWieliszew:true};
 try{
  app=createApp({...opts,importWieliszew:false});const before=app.store.list(),match=before.find(p=>p.first_name==='Maciej'&&p.last_name==='Fabisiak');assert(match);app.store.setActive(match.id,true);app.db.close();
  app=createApp(opts);assert.equal(app.db.prepare('SELECT count(*) n FROM pzw7_player_results').get().n,585);assert.equal(app.store.card(match.id).profile.active,1);
  assert.equal(app.store.list().filter(p=>p.first_name==='Maciej'&&p.last_name==='Fabisiak').length,1);
  await new Promise(r=>app.server.listen(0,'127.0.0.1',r));const base='http://127.0.0.1:'+app.server.address().port;
  const get=async p=>{const r=await fetch(base+p);assert.equal(r.status,200);return r.json();};
  assert.equal((await get('/health')).wieliszewStatus,'installed');const v=await get('/api/results?event='+source.id);assert.equal(v.rows.length,33);assert.equal(v.event.gp,0);
  for(const p of source.rows){const pair=require('./historical-events.cjs').approvedNames.find(([,bad])=>bad[0]===p.first_name&&bad[1]===p.last_name),[first,last]=pair?pair[0]:[p.first_name,p.last_name];const rr=v.rows.filter(r=>r.first_name===first&&r.last_name===last);assert.equal(rr.length,3);for(const k of ['T1','T2']){const r=rr.find(r=>r.round_key===k);assert.equal(r.station,p[k].station);assert.equal(r.weight_g,p[k].weight_g);assert.equal(r.sector_points,p[k].points);}const r=rr.find(r=>r.round_key==='overall');assert.equal(r.placing,p.placing);assert.equal(r.weight_g,p.total);assert.equal(r.sector_points,p.points);}
  browser=await chromium.launch();const page=await browser.newPage({viewport:{width:390,height:844}});const errors=[];page.on('pageerror',e=>errors.push(e.message));
  await page.goto(base);assert.equal(await page.title(),VERSION);await page.getByRole('button',{name:/^Wyniki 2009-\d{4}$/}).click();
  await page.locator('select[name=year]').selectOption('2026');await page.locator('select[name=discipline]').selectOption('Feeder');
  const requested=[];
  page.on('request',r=>{const u=new URL(r.url());if(u.origin===base&&u.pathname.startsWith('/api/'))requested.push(u.pathname)});
  await page.getByRole('button',{name:'Otwórz wyniki',exact:true}).click();
  await page.getByRole('heading',{name:'Klasyfikacja końcowa',exact:true}).waitFor();
  assert.deepEqual(requested,['/api/results']);
  assert.equal(await page.locator('main tbody tr').count(),33);
  assert(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
  // A brand-new tab and reload of a share link must not request the 830-event catalogue.
  const direct=await browser.newPage({viewport:{width:320,height:680}});
  const directRequests=[];
  direct.on('request',r=>{const u=new URL(r.url());if(u.origin===base&&u.pathname.startsWith('/api/'))directRequests.push(u.pathname)});
  direct.on('pageerror',e=>errors.push(e.message));
  const link=base+'/?wyniki='+source.id;
  await direct.goto(link);await direct.getByRole('heading',{name:'Klasyfikacja końcowa',exact:true}).waitFor();
  assert.deepEqual(directRequests,['/api/session','/api/results']);
  assert.equal(await direct.locator('main tbody tr').count(),33);
  directRequests.length=0;await direct.reload();await direct.getByRole('heading',{name:'Klasyfikacja końcowa',exact:true}).waitFor();
  assert.deepEqual(directRequests,['/api/session','/api/results']);
  await direct.getByRole('button',{name:/Powrót do listy zawodów/}).click();
  await direct.getByRole('button',{name:'Otwórz wyniki',exact:true}).waitFor();
  assert.deepEqual(directRequests,['/api/session','/api/results','/api/events']);
  assert.equal(await direct.locator('select[name=year]').inputValue(),'2026');
  assert.equal(await direct.locator('select[name=discipline]').inputValue(),'Feeder');
  await direct.close();assert.deepEqual(errors,[]);
  await browser.close();browser=null;await new Promise(r=>app.server.close(r));app.db.close();app=createApp(opts);assert.equal(app.db.prepare('SELECT count(*) n FROM pzw7_player_results').get().n,585);
  console.log('PASS Wieliszew 2026: 11 zawodników, 33 wyniki, dokładne wagi, punkty i stanowiska, zachowanie identyfikatorów i statusów, Chromium, ponowny import');
 }finally{if(browser)await browser.close();if(app){if(app.server.listening)await new Promise(r=>app.server.close(r));try{app.db.close()}catch{}}fs.rmSync(dir,{recursive:true,force:true});}
})().catch(e=>{console.error(e);process.exitCode=1;});
