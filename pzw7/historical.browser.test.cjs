'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),os=require('node:os');
const {chromium}=require('playwright'),{createApp}=require('./server.cjs');
(async()=>{const dir=fs.mkdtempSync(path.join(os.tmpdir(),'pzw7-history-')),dbFile=path.join(dir,'db'),pw='test-historical-admin-123';let app,browser;
try{
 app=createApp({dbFile,adminPassword:pw,secure:false,importArchive:true,importHistoricalEvents:false});
 const db=app.db;assert.equal(db.prepare('SELECT count(*) n FROM pzw7_historical_result').get().n,57);assert.equal(db.prepare('SELECT count(*) n FROM pzw7_historical_gp_rows').get().n,129);
 const player=db.prepare("SELECT id FROM pzw7_players WHERE first_name='Henryk' AND last_name='Lipski'").all();assert.equal(player.length,1);const pid=player[0].id;
 assert.equal(db.prepare('SELECT count(*) n FROM pzw7_historical_gp_rows WHERE player_id=?').get(pid).n,3);
 assert.equal(app.store.card(pid).starts,4);
 await new Promise(r=>app.server.listen(0,'127.0.0.1',r));const base='http://127.0.0.1:'+app.server.address().port;
 const get=async p=>{const r=await fetch(base+p);assert.equal(r.status,200);return r.json();};
 const gp=await get('/api/gp?year=2011&discipline=Spinning');assert.deepEqual(gp.archive.map(c=>c.rows.length),[59,6]);
 const ice=await get('/api/results?event=archive-2011-dziekanow');assert.equal(ice.rows.length,19);assert.equal(ice.rows.find(x=>x.historical_note==='Dysf.').weight_g,null);
 browser=await chromium.launch();const page=await browser.newPage({viewport:{width:390,height:844}});const errors=[];page.on('pageerror',e=>errors.push(e.message));
 await page.goto(base);await page.getByRole('button',{name:'GPx Koła',exact:true}).click();
 await page.locator('select[name=year]').selectOption('2011');await page.locator('select[name=discipline]').selectOption('Spinning');
 await page.getByRole('heading',{name:'Seniorzy',exact:true}).waitFor();assert.equal(await page.locator('main tbody tr').count(),65);
 // The 2011 Spinning GP source uses Lp., not Miejsce. Both categories must show actual podium.
 for(let place=1;place<=3;place++){
   const medals=page.locator('main table .medal-'+place);assert.equal(await medals.count(),2);
   for(const m of await medals.all()){assert.equal(await m.innerText(),String(place));assert.notEqual(await m.evaluate(el=>getComputedStyle(el).backgroundColor),'rgba(0, 0, 0, 0)');assert.equal(await m.evaluate(el=>el.parentElement.cellIndex),0);}
 }
 assert.equal(await page.locator('main .place-medal').count(),6);
 assert(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
 const post=async(p,b,cookie)=>{const r=await fetch(base+p,{method:'POST',headers:{'content-type':'application/json',...(cookie?{cookie}:{})},body:JSON.stringify(b)});assert.equal(r.status,200);return r;};
 const login=await post('/api/login',{login:'admin',password:pw});await post('/api/admin/account',{player_id:pid,login:'historical-test',password:'hiS123'},login.headers.get('set-cookie').split(';')[0]);
 await page.getByRole('button',{name:'Zaloguj się',exact:true}).click();await page.getByLabel('Login',{exact:true}).fill('historical-test');await page.getByLabel('Hasło',{exact:true}).fill('hiS123');await page.getByRole('button',{name:'Zaloguj',exact:true}).last().click();
 await page.getByRole('button',{name:'GPx Koła',exact:true}).click();await page.locator('select[name=year]').selectOption('2011');await page.locator('select[name=discipline]').selectOption('Spinning');
 await page.locator('tr.mine').waitFor();assert.equal(await page.locator('tr.mine').count(),1);assert.match(await page.locator('tr.mine').innerText(),/LIPSKI\s+HENRYK/);
 assert.deepEqual(errors,[]);
 await browser.close();browser=null;await new Promise(r=>app.server.close(r));app.db.close();app=createApp({dbFile,adminPassword:pw,secure:false,importArchive:true,importHistoricalEvents:false});assert.equal(app.db.prepare('SELECT count(*) n FROM pzw7_historical_gp_rows').get().n,129);assert.equal(app.store.card(pid).starts,4);
 console.log('PASS historical 2011: 57 result records, 129 annual classifications, identity, replay, mobile, highlight');
}finally{if(browser)await browser.close();if(app){if(app.server.listening)await new Promise(r=>app.server.close(r));try{app.db.close()}catch{}}fs.rmSync(dir,{recursive:true,force:true});}})().catch(e=>{console.error(e);process.exitCode=1});
