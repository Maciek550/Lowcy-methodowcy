'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),os=require('node:os');
const {chromium}=require('playwright'),{createApp}=require('./server.cjs'),data=require('./archive-next.json');
(async()=>{const dir=fs.mkdtempSync(path.join(os.tmpdir(),'pzw7-next-')),dbFile=path.join(dir,'db'),pw='test-archive-next-admin-123';let app,browser;
try{
 app=createApp({dbFile,adminPassword:pw,secure:false,importArchive:true,importNext:true});
 assert.equal(app.db.prepare('SELECT count(*) n FROM pzw7_player_results').get().n,532);
 assert.equal(app.db.prepare('SELECT count(*) n FROM pzw7_historical_gp_rows').get().n,268);
 const p=app.db.prepare("SELECT id FROM pzw7_players WHERE first_name='Mariusz' AND last_name='Merkler'").all();assert.equal(p.length,1);assert.equal(app.store.card(p[0].id).starts,12);
 await new Promise(r=>app.server.listen(0,'127.0.0.1',r));const base='http://127.0.0.1:'+app.server.address().port;
 const get=async p=>{const r=await fetch(base+p);assert.equal(r.status,200);return r.json();};
 const e=await get('/api/results?event=archive-2011-brzoze-male');assert.equal(e.rows.length,37);
 assert.deepEqual(e.sections.map(t=>t.rows.map(r=>r.cells)),data.events[0].sections.map(t=>t.rows.map(r=>r.cells)));
 assert.equal(e.rows.find(r=>r.first_name==='Mariusz'&&r.last_name==='Merkler').player_id,p[0].id);
 for(const d of ['Spławik','Spinning','Podlodowe']){const g=await get('/api/gp?year=2012&discipline='+encodeURIComponent(d));for(const t of g.archive){const s=data.classifications.find(x=>x.id===t.id);assert.deepEqual(t.rows.map(x=>x.cells),s.rows.map(x=>x.cells));}}
 browser=await chromium.launch();const page=await browser.newPage({viewport:{width:390,height:844}});const errors=[];page.on('pageerror',e=>errors.push(e.message));
 await page.goto(base);await page.getByRole('button',{name:/^Wyniki 2009-\d{4}$/}).click();
 await page.locator('select[name=year]').selectOption('2011');await page.locator('select[name=discipline]').selectOption('Spinning');
 await page.getByRole('button',{name:'Spinning – Brzóze Małe',exact:true}).click();
 await page.getByRole('heading',{name:'Juniorzy',exact:true}).waitFor();assert.equal(await page.locator('main tbody tr').count(),37);assert(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
 await page.getByRole('button',{name:'GPx Koła',exact:true}).click();await page.locator('select[name=year]').selectOption('2012');await page.locator('select[name=discipline]').selectOption('Spinning');
 await page.waitForFunction(()=>document.querySelectorAll('main tbody tr').length===59);
 assert.match(await page.locator('main tbody tr').first().innerText(),/Merkler Mariusz/);
 assert.deepEqual(errors,[]);
 await browser.close();browser=null;await new Promise(r=>app.server.close(r));app.db.close();app=createApp({dbFile,adminPassword:pw,secure:false,importArchive:true,importNext:true});
 assert.equal(app.db.prepare('SELECT count(*) n FROM pzw7_player_results').get().n,532);assert.equal(app.db.prepare('SELECT count(*) n FROM pzw7_historical_gp_rows').get().n,268);
 console.log('PASS next archive: 37 competition rows and 139 GP, source cells, correct identity, mobile, persistent and idempotent');
}finally{if(browser)await browser.close();if(app){if(app.server.listening)await new Promise(r=>app.server.close(r));try{app.db.close()}catch{}}fs.rmSync(dir,{recursive:true,force:true});}})().catch(e=>{console.error(e);process.exitCode=1});
