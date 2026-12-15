const assert=require('node:assert/strict'),fs=require('fs'),os=require('os'),path=require('path');
const {chromium}=require('playwright'),{createApp}=require('./server.cjs');
const dir=fs.mkdtempSync(path.join(os.tmpdir(),'pzw7-weight-')),dbFile=path.join(dir,'test.sqlite'),adminPassword='test-weights-admin-123';
const setup=()=>createApp({dbFile,adminPassword,secure:false,importArchive:true,importNext:true,importMarine:true,importGruntGP:true,importPartialGP:true,importWieliszew:true,import2022to2025:true});
const id='archive-2026-05-23-halinow-okreg-method', float='archive-2025-10-04-kobialka-okreg-splawik';
(async()=>{let app,browser;try{
 app=setup();
 const weights=()=>app.db.prepare('select placing,weight_g from pzw7_player_results where event_id=? order by placing').all(id).map(r=>[r.placing,r.weight_g]);
 assert.deepEqual(weights(),[[3,36485],[32,8500],[50,11935]]);
 const june25=app.db.prepare("select placing,weight_g from pzw7_player_results where event_id='archive-2025-06-28-halinow-okreg-method' order by placing").all();
 assert.deepEqual(june25.map(r=>[r.placing,r.weight_g]),[[8,12560],[10,8540]]);
 const mo=app.db.prepare("select round_key,placing,weight_g from pzw7_player_results where event_id='archive-2026-06-27-halinow-okreg-method' order by round_key,placing").all();
 assert.deepEqual(mo.map(r=>[r.round_key,r.placing,r.weight_g]),[['T1',18,22710],['T1',20,16460],['T1',38,18195],['T1',58,14740],['T2',8,31995],['T2',39,13140],['T2',48,9245],['overall',7,54705],['overall',28,29600],['overall',53,23985],['overall',62,18195]]);

 const pid=app.db.prepare("select id from pzw7_players where first_name='Maciej' and last_name='Fabisiak'").get().id;
 app.db.prepare('update pzw7_player_results set weight_g=1 where player_id=? and event_id=?').run(pid,id);
 app.db.close();app=setup();assert.deepEqual(weights(),[[3,36485],[32,1],[50,11935]]);
 app.db.prepare('update pzw7_player_results set weight_g=null where player_id=? and event_id=?').run(pid,id);
 app.db.close();app=setup();assert.deepEqual(weights(),[[3,36485],[32,8500],[50,11935]]);
 await new Promise(r=>app.server.listen(0,'127.0.0.1',r));const base='http://127.0.0.1:'+app.server.address().port;
 const post=(route,data,cookie)=>fetch(base+route,{method:'POST',headers:{'content-type':'application/json',...(cookie?{cookie}:{})},body:JSON.stringify(data)});
 const admin=(await post('/api/login',{login:'admin',password:adminPassword})).headers.get('set-cookie').split(';')[0];
 assert.equal((await post('/api/admin/account',{player_id:pid,login:'only.local.test',password:'Va92'},admin)).status,200);
 assert.equal((await fetch(base+'/api/me')).status,403);assert.equal((await fetch(base+'/api/me',{headers:{cookie:admin}})).status,403);
 browser=await chromium.launch(process.env.PZW7_TEST_CHROMIUM?{executablePath:process.env.PZW7_TEST_CHROMIUM,args:['--no-sandbox']}:undefined);
 for(const viewport of [{width:360,height:720},{width:1366,height:900}]){
  const page=await browser.newPage({viewport});
  const errors=[];page.on('pageerror',e=>errors.push(e.message));
  assert.equal((await page.request.post(base+'/api/login',{data:{login:'only.local.test',password:'Va92'}})).status(),200);
  const api=await page.request.get(base+'/api/me');assert.equal(api.headers()['cache-control'],'no-store');
  const data=await api.json();assert(!('account_id' in data.profile));
  assert.deepEqual(data.history.find(e=>e.id===id).results.map(r=>[r.placing,r.weight_g]),[[32,8500]]);
  const r=data.history.find(e=>e.id===float).results[0];assert.equal(r.weight_g,null);assert.equal(r.historical_points,4990);
  await page.goto(base);await page.locator('[data-view=profile]').click();
  const may=page.locator('.card').filter({has:page.getByRole('heading',{name:/23\.05\.2026.*Halinów/})});await may.getByRole('cell',{name:/8\s?500 g/}).waitFor();await may.getByRole('columnheader',{name:'Waga',exact:true}).waitFor();
  const october=page.locator('.card').filter({has:page.getByRole('heading',{name:/04\.10\.2025.*Kobiałka/})});await october.getByRole('cell',{name:/Punkty za ryby: 4\s?990/}).waitFor();
  assert.equal(await october.getByRole('columnheader',{name:'Waga',exact:true}).count(),0);
  assert(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
  assert.deepEqual(errors,[]);await page.close();
 }
 console.log('PASS 16 evidence-based weights; preserved edits; private-only account, no cache; both layouts and point fallback');
}finally{await browser?.close();if(app?.server.listening)await new Promise(r=>app.server.close(r));app?.db.close();fs.rmSync(dir,{recursive:true,force:true})}})().catch(e=>{console.error(e);process.exitCode=1});
