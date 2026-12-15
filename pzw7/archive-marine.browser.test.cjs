'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),os=require('node:os');
const {chromium}=require('playwright'),{createApp}=require('./server.cjs'),source=require('./archive-2012-marine.json').events[0];
(async()=>{const dir=fs.mkdtempSync(path.join(os.tmpdir(),'pzw7-marine-')),dbFile=path.join(dir,'db'),pw='test-marine-admin-123';let app,browser;
try{
 app=createApp({dbFile,adminPassword:pw,secure:false,importArchive:true,importNext:true,importMarine:true});
 assert.equal(app.db.prepare('SELECT count(*) n FROM pzw7_player_results').get().n,552);
 assert.equal(app.db.prepare('SELECT count(*) n FROM pzw7_historical_gp_rows').get().n,268);
 await new Promise(r=>app.server.listen(0,'127.0.0.1',r));const base='http://127.0.0.1:'+app.server.address().port;
 const res=await fetch(base+'/api/results?event='+source.id);assert.equal(res.status,200);const data=await res.json();
 assert.equal(data.rows.length,20);assert(data.rows.every(x=>x.weight_g===null));assert.deepEqual(data.sections[0].rows.map(x=>x.cells),source.sections[0].rows.map(x=>x.cells));
 assert.equal(data.rows[0].first_name,'Marcin');assert.equal(data.rows[0].last_name,'Lisowski');assert.equal(data.rows[0].placing,1);assert.equal(data.rows[0].historical_points,5);
 browser=await chromium.launch();const page=await browser.newPage({viewport:{width:390,height:844}});const errors=[];page.on('pageerror',e=>errors.push(e.message));
 await page.goto(base);await page.getByRole('button',{name:/^Wyniki 2009-\d{4}$/}).click();
 await page.locator('select[name=year]').selectOption('2012');await page.locator('select[name=discipline]').selectOption('Morskie');await page.getByRole('button',{name:'Morskie Mistrzostwa Koła',exact:true}).click();
 await page.getByRole('columnheader',{name:'Najdłuższa ryba',exact:true}).waitFor();assert.equal(await page.locator('main tbody tr').count(),20);
 assert.match(await page.locator('main tbody tr').first().innerText(),/Lisowski Marcin/);
 assert.equal(await page.locator('main th').filter({hasText:'Waga'}).count(),0);
 const measure=()=>page.locator('.ranking-table').evaluate(t=>{
  const r=t.getBoundingClientRect(),w=t.parentElement.getBoundingClientRect(),c=t.closest('.card').getBoundingClientRect();
  const cells=[...t.rows].flatMap(r=>[...r.cells]);
  return {centerError:Math.abs(w.left+w.width/2-c.left-c.width/2),table:r.width,wrapper:w.width,card:c.width,row:t.tBodies[0].rows[0].getBoundingClientRect().height,bodyFont:getComputedStyle(t.tBodies[0].rows[0].cells[0]).fontSize,headFont:getComputedStyle(t.tHead.rows[0].cells[0]).fontSize,clipped:cells.some(x=>x.scrollWidth>x.clientWidth+1),scroll:t.parentElement.scrollWidth,client:t.parentElement.clientWidth,pageOverflow:document.documentElement.scrollWidth>innerWidth};
 });
 for(const width of [1536,1024,390,320]){
  await page.setViewportSize({width,height:844});const m=await measure();
  assert(m.centerError<=1,JSON.stringify(m));assert(m.row<=34,JSON.stringify(m));assert(!m.clipped&&!m.pageOverflow,JSON.stringify(m));
  assert.equal(m.bodyFont,width<=600?'14px':'15px');assert.equal(m.headFont,width<=600?'12px':'13px');
  if(width>=1024){assert(m.table<850&&m.wrapper<m.card*.9,JSON.stringify(m));}
  else {assert(m.scroll>m.client,JSON.stringify(m));const moved=await page.locator('.ranking-scroll').evaluate(e=>{e.scrollLeft=e.scrollWidth;return e.scrollLeft});assert(moved>0);}
  console.log('COMPACT_MARINE',width,JSON.stringify(m));
 }
 await page.setViewportSize({width:1536,height:844});
 await page.getByRole('button',{name:'← Powrót do listy zawodów',exact:true}).click();
 await page.locator('select[name=year]').selectOption('2011');await page.locator('select[name=discipline]').selectOption('Podlodowe');
 await page.getByRole('button',{name:'Zawody podlodowe – Dziekanów',exact:true}).click();
 await page.locator('.ranking-table tbody tr').first().waitFor();
 const ice=await measure();assert(ice.centerError<=1&&ice.table<550&&ice.row<=34&&!ice.clipped,JSON.stringify(ice));
 console.log('CENTERED_DZIEKANOW',JSON.stringify(ice));
 await page.getByRole('button',{name:'GPx Koła',exact:true}).click();
 await page.locator('select[name=year]').selectOption('2012');await page.locator('select[name=discipline]').selectOption('Spinning');
 await page.waitForFunction(()=>document.querySelectorAll('main tbody tr').length===59);
 const gp=await measure();assert(gp.centerError<=1&&gp.table<650&&gp.row<=34&&!gp.clipped,JSON.stringify(gp));
 await page.setViewportSize({width:390,height:844});const gm=await measure();assert(!gm.pageOverflow&&gm.centerError<=1,JSON.stringify(gm));
 console.log('CENTERED_GP',JSON.stringify(gp));
 assert.deepEqual(errors,[]);
 await browser.close();browser=null;await new Promise(r=>app.server.close(r));app.db.close();app=createApp({dbFile,adminPassword:pw,secure:false,importArchive:true,importNext:true,importMarine:true});
 assert.equal(app.db.prepare('SELECT count(*) n FROM pzw7_player_results').get().n,552);
 console.log('PASS marine 2012: 20 rows, source columns, no invented weights, mobile, idempotency');
}finally{if(browser)await browser.close();if(app){if(app.server.listening)await new Promise(r=>app.server.close(r));try{app.db.close()}catch{}}fs.rmSync(dir,{recursive:true,force:true});}})().catch(e=>{console.error(e);process.exitCode=1});
