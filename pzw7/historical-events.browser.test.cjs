'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),os=require('node:os');
const {chromium}=require('playwright'),{createApp}=require('./server.cjs'),data=require('./archive-2011-events.json');
(async()=>{const dir=fs.mkdtempSync(path.join(os.tmpdir(),'pzw7-2011-batch2-')),dbFile=path.join(dir,'db'),pw='test-historical-admin-123';let app,browser;
try{
 app=createApp({dbFile,adminPassword:pw,secure:false,importArchive:true});const db=app.db;
 assert.equal(db.prepare('SELECT count(*) n FROM pzw7_archive_section_rows').get().n,354);
 assert.equal(db.prepare("SELECT count(*) n FROM pzw7_player_events WHERE event_date LIKE '2011-%'").get().n,15);
 await new Promise(r=>app.server.listen(0,'127.0.0.1',r));const base='http://127.0.0.1:'+app.server.address().port;
 for(const e of data.events){const r=await fetch(base+'/api/results?event='+e.id);assert.equal(r.status,200);const v=await r.json();assert.equal(v.sections.length,e.sections.length);for(let i=0;i<e.sections.length;i++){assert.deepEqual(v.sections[i].headers,e.sections[i].headers);assert.deepEqual(v.sections[i].rows.map(x=>x.cells),e.sections[i].rows.map(x=>x.cells));assert(v.sections[i].rows.every(x=>x.player_id));}}
 browser=await chromium.launch();const page=await browser.newPage({viewport:{width:390,height:844}});const errors=[];page.on('pageerror',e=>errors.push(e.message));page.on('console',m=>{if(m.type()==='error')errors.push(m.text())});
 await page.goto(base);await page.getByRole('button',{name:'Wyniki',exact:true}).click();await page.locator('select[name=year]').selectOption('2011');await page.locator('select[name=discipline]').selectOption('Spławik');
 assert.equal(await page.locator('.result-list .event').count(),6);
 await page.locator('.result-list .event').last().getByRole('button',{name:'Otwórz wyniki',exact:true}).click();
 await page.locator('.result-detail table').first().waitFor();assert.equal(await page.locator('.result-list').count(),0);
 assert.equal(await page.evaluate(()=>window.scrollY),0);assert(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
 await page.getByRole('button',{name:'← Powrót do listy zawodów',exact:true}).click();
 assert.equal(await page.locator('select[name=year]').inputValue(),'2011');assert.equal(await page.locator('select[name=discipline]').inputValue(),'Spławik');assert.equal(await page.locator('.result-list .event').count(),6);
 await page.getByRole('button',{name:'Mistrzostwa Koła – Kanał Mioduński (3 tury)',exact:true}).click();
 await page.getByRole('heading',{name:'Tura 3 – wyniki sektorowe',exact:true}).waitFor();assert.equal(await page.locator('main tbody tr').count(),101);assert.equal(await page.locator('.result-list').count(),0);
 await page.getByRole('button',{name:'← Powrót do listy zawodów',exact:true}).click();
 await page.setViewportSize({width:1280,height:800});
 await page.locator('.result-list .event').first().getByRole('button',{name:'Otwórz wyniki',exact:true}).click();await page.locator('.result-detail table').first().waitFor();assert.equal(await page.evaluate(()=>window.scrollY),0);assert.deepEqual(errors,[]);
 await browser.close();browser=null;await new Promise(r=>app.server.close(r));app.db.close();app=createApp({dbFile,adminPassword:pw,secure:false,importArchive:true});assert.equal(app.db.prepare('SELECT count(*) n FROM pzw7_archive_section_rows').get().n,354);
 console.log('PASS 2011 batch 2: 12 events, 354 rows, all source cells, dedicated results screen, retained filters, mobile and desktop, replay');
}finally{if(browser)await browser.close();if(app){if(app.server.listening)await new Promise(r=>app.server.close(r));try{app.db.close()}catch{}}fs.rmSync(dir,{recursive:true,force:true});}})().catch(e=>{console.error(e);process.exitCode=1});
