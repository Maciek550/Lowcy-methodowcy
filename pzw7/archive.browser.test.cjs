'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),os=require('node:os');
const {chromium}=require('playwright');
const {createApp}=require('./server.cjs');
const {data,validate}=require('./archive-import.cjs');
(async()=>{
  validate(data);
  const dir=fs.mkdtempSync(path.join(os.tmpdir(),'pzw7-archive-')),dbFile=path.join(dir,'archive.sqlite'),pw='test-archive-admin-123';
  let app,browser;
  try{
    app=createApp({dbFile,adminPassword:pw,secure:false,importArchive:true,importHistorical:false});
    const roster=app.store.list();assert.equal(roster.length,28);assert(roster.every(p=>p.starts===1&&p.account_id===null&&p.historical===1&&p.active===0));assert.equal(app.store.list({activeOnly:true}).length,0);
    await new Promise(resolve=>app.server.listen(0,'127.0.0.1',resolve));
    const base='http://127.0.0.1:'+app.server.address().port;
    const get=async p=>{const res=await fetch(base+p);assert.equal(res.status,200);return res.json();};
    assert.equal((await get('/health')).archiveStatus,'installed');
    const events=await get('/api/events');assert.equal(events.length,1);assert.equal(events[0].gp,1);
    const result=await get('/api/results?event='+data.id);assert.equal(result.rows.length,84);
    const overall=result.rows.filter(x=>x.round_key==='overall');assert.equal(overall.length,28);assert.equal(overall.reduce((s,r)=>s+r.weight_g,0),1335028);
    assert.equal(result.club_classification.complete,true);
    assert.deepEqual(result.club_classification.rows.map(x=>[x.first_name,x.last_name,x.placing,x.open_placing,x.round1_points,x.round2_points,x.sector_points,x.weight_g]),[
      ['Henryk','Lipski',1,1,1,1,2,55390],
      ['Przemysław','Kuligowski',2,4,4,1,5,85320],
      ['Kamil','Bieńczak',3,6,1,4,5,68880],
      ['Marcin','Czarnocki',4,10,6,1,7,77570],
      ['Jacek','Zabielski',5,11,4,3,7,61120],
      ['Maciej','Fabisiak',6,15,5,3,8,49980],
      ['Stanisław','Styczek',7,18,4,4,8,40458],
      ['Jacek','Dorant',8,22,5,6,11,36100],
      ['Kamil','Burczyński',9,26,7,6,13,19370],
      ['Franek','Śliwiński',10,27,6,7,13,15330]
    ]);
    assert(result.club_classification.rows.every(x=>overall.some(r=>r.player_id===x.player_id)));
    assert.equal(overall[0].sector_points,2);assert.equal(overall[0].weight_g,55390);
    for(const p of data.rows){const pair=require('./historical-events.cjs').approvedNames.find(([,bad])=>bad[0]===p.first_name&&bad[1]===p.last_name),[first,last]=pair?pair[0]:[p.first_name,p.last_name];const rr=result.rows.filter(x=>x.first_name===first&&x.last_name===last);assert.equal(rr.length,3);for(const k of ['T1','T2']){const r=rr.find(x=>x.round_key===k);assert.equal(r.station,p[k].station);assert.equal(r.sector_points,p[k].points);assert.equal(r.weight_g,p[k].weight_g);assert.equal(r.placing,p[k].placing);}}
    const gp=await get('/api/gp?year=2026&discipline=Method%20feeder');assert.equal(gp.rows.length,0);assert.equal(gp.rounds.length,1);
    browser=await chromium.launch({headless:true});const page=await browser.newPage({viewport:{width:390,height:844}});const errors=[];page.on('pageerror',e=>errors.push(e.message));
    await page.goto(base);await page.getByRole('button',{name:/^Wyniki 2009-\d{4}$/}).click();await page.getByRole('button',{name:'Otwórz wyniki',exact:true}).click();
    await page.getByRole('heading',{name:'Klasyfikacja końcowa – otwarta',exact:true}).waitFor();await page.getByRole('heading',{name:'Klasyfikacja Koła nr 7',exact:true}).waitFor();await page.getByRole('columnheader',{name:'Suma pkt',exact:true}).last().waitFor();
    assert.equal(await page.locator('main tbody tr').count(),94);
    const clubTable=page.locator('.result-section').filter({has:page.getByRole('heading',{name:'Klasyfikacja Koła nr 7',exact:true})});
    assert.equal(await clubTable.locator('tbody tr').count(),10);
    assert.equal(await clubTable.locator('.place-medal').count(),3);
    assert.match(await clubTable.locator('tbody tr').last().innerText(),/Franek Śliwiński/);
    assert(!(await page.locator('main').innerText()).includes('Klasyfikacja niepełna'));
    await page.setViewportSize({width:1280,height:800});assert(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));await page.setViewportSize({width:390,height:844});
    assert.equal(await page.locator('main a[href*="zawody.pro"]').count(),0);
    assert(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
    const pid=overall[0].player_id;
    const post=async(p,b,cookie)=>{const res=await fetch(base+p,{method:'POST',headers:{'content-type':'application/json',...(cookie?{cookie}:{})},body:JSON.stringify(b)});assert.equal(res.status,200);return res;};
    const admin=await post('/api/login',{login:'admin',password:pw});const cookie=admin.headers.get('set-cookie').split(';')[0];
    await post('/api/admin/account',{player_id:pid,login:'archive-test-player',password:'arC123'},cookie);
    await page.getByRole('button',{name:'Zaloguj się',exact:true}).click();
    await page.getByLabel('Login',{exact:true}).fill('archive-test-player');await page.getByLabel('Hasło',{exact:true}).fill('arC123');await page.getByRole('button',{name:'Zaloguj',exact:true}).last().click();
    await page.getByRole('button',{name:/^Wyniki 2009-\d{4}$/}).click();await page.getByRole('button',{name:'Otwórz wyniki',exact:true}).click();await page.locator('tr.mine').first().waitFor();
    assert.equal(await page.locator('tr.mine').count(),4);assert.deepEqual(errors,[]);
    // Simulate the legacy 0.1.20 imported active flags. Account and explicit inactive status survive migration.
    const legacy=roster.find(p=>p.id!==pid),inactive=roster.find(p=>p.id!==pid&&p.id!==legacy.id);
    app.store.setActive(legacy.id,true);app.store.setActive(inactive.id,false);
    app.db.prepare('DELETE FROM pzw7_archive_migrations WHERE id=?').run('player-historical-status-v1');
    await browser.close();browser=null;await new Promise(resolve=>app.server.close(resolve));app.db.close();
    app=createApp({dbFile,adminPassword:pw,secure:false,importArchive:true,importHistorical:false});assert.equal(app.store.list().length,28);assert.equal(app.store.card(pid).starts,1);assert(app.store.card(pid).profile.account_id);
    assert.equal(app.store.card(pid).profile.active,1);assert.equal(app.store.card(legacy.id).profile.historical,1);assert.equal(app.store.card(legacy.id).profile.active,0);assert.equal(app.store.card(inactive.id).profile.historical,0);assert.equal(app.store.card(inactive.id).profile.active,0);
    app.store.setStatus(legacy.id,'active');app.db.close();
    app=createApp({dbFile,adminPassword:pw,secure:false,importArchive:true,importHistorical:false});assert.equal(app.store.card(legacy.id).profile.active,1);assert.equal(app.store.card(legacy.id).profile.historical,0);assert.equal(app.store.list().length,28);
    app.db.close();app=null;
    const conflictFile=path.join(dir,'conflict.sqlite');app=createApp({dbFile:conflictFile,adminPassword:pw,secure:false});
    app.store.addPlayer({first_name:data.rows[0].first_name,last_name:data.rows[0].last_name});app.db.close();
    app=createApp({dbFile:conflictFile,adminPassword:pw,secure:false,importArchive:true,importHistorical:false});
    assert.equal(app.store.list().length,1);assert.equal(app.db.prepare('SELECT count(*) n FROM pzw7_player_events').get().n,0);
    console.log('PASS: open 28 participants and 84 results unchanged; exact 10-person club classification, GP, account linkage and highlight');
  }finally{if(browser)await browser.close();if(app){if(app.server.listening)await new Promise(resolve=>app.server.close(resolve));try{app.db.close()}catch{}}fs.rmSync(dir,{recursive:true,force:true});}
})().catch(e=>{console.error(e);process.exitCode=1});
