'use strict';
const {registry,adminApi}=require('./player-registry.cjs');
const {DatabaseSync}=require('node:sqlite');
const {chromium}=require('playwright');
const {createServer}=require('node:http');
const {readFileSync}=require('node:fs');
const {join}=require('node:path');
const assert=require('node:assert/strict');
(async()=>{
  const db=new DatabaseSync(':memory:'),store=registry(db);
  const a=store.addPlayer({first_name:'Łukasz',last_name:'Testowy'});
  const b=store.addPlayer({first_name:'Anna',last_name:'Inna'});
  store.setActive(b.id,false);
  const h=store.addPlayer({first_name:'Jan',last_name:'Archiwalny',historical:true});
  store.upsertEvent({id:'arch',title:'Archiwalny Puchar',event_date:'2025-01-01',discipline:'Spławik',status:'finished'});
  store.upsertEvent({id:'next',title:'Nowe zawody',event_date:'2027-01-01',discipline:'Method feeder',status:'open'});
  store.setResult({player_id:a.id,event_id:'arch',round_key:'T1',placing:2,weight_g:8000});
  store.setRegistration({player_id:a.id,event_id:'next',status:'confirmed'});
  const api=adminApi(store,req=>req.headers.cookie==='pzw7_test=admin');
  const server=createServer(async(req,res)=>{
    if(await api(req,res))return;
    if(req.url==='/favicon.ico'){res.writeHead(204);res.end();return;}
    if(['/admin-players.js','/discipline-labels.mjs'].includes(req.url)){
      res.writeHead(200,{'Content-Type':'text/javascript'});res.end(readFileSync(join(__dirname,req.url.slice(1))));return;
    }
    if(req.url==='/'){
      res.writeHead(200,{'Content-Type':'text/html; charset=utf-8','Set-Cookie':'pzw7_test=admin; HttpOnly; SameSite=Strict; Path=/'});
      res.end('<!doctype html><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><main id="root"></main><script type="module">import {mountAdminPlayers} from "/admin-players.js";mountAdminPlayers(document.getElementById("root"));</script>');return;
    }
    res.writeHead(404);res.end();
  });
  await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
  let browser;
  try{
    const url='http://127.0.0.1:'+server.address().port;
    const unauthorized=await fetch(url+'/api/admin/players');assert.equal(unauthorized.status,403);
    browser=await chromium.launch({headless:true});
    const page=await browser.newPage({viewport:{width:1280,height:800}});
    const errors=[];page.on('pageerror',e=>errors.push(e.message));page.on('console',m=>{if(m.type()==='error')errors.push(m.text())});
    await page.goto(url);
    await page.getByRole('button',{name:'Testowy Łukasz'}).waitFor();
    await page.getByRole('button',{name:'Inna Anna'}).waitFor();
    await page.getByRole('button',{name:'Archiwalny Jan'}).waitFor();
    assert.match(await page.getByRole('row').filter({hasText:'Archiwalny Jan'}).innerText(),/Historyczny/);
    await page.getByRole('checkbox').check();
    await page.getByText('Zawodnicy: 1',{exact:true}).waitFor();
    assert.equal(await page.getByRole('button',{name:'Inna Anna'}).count(),0);
    assert.equal(await page.getByRole('button',{name:'Archiwalny Jan'}).count(),0);
    store.setStatus(h.id,'active');
    await page.getByRole('checkbox').uncheck();await page.getByRole('button',{name:'Archiwalny Jan'}).waitFor();
    await page.getByRole('checkbox').check();await page.getByText('Zawodnicy: 2',{exact:true}).waitFor();
    assert.match(await page.getByRole('row').filter({hasText:'Archiwalny Jan'}).innerText(),/Aktywny/);
    await page.getByRole('searchbox').fill('lukasz testowy');
    await page.getByRole('button',{name:'Testowy Łukasz'}).click();
    await page.getByRole('heading',{name:'Łukasz Testowy'}).waitFor();
    await page.getByRole('heading',{name:'Aktualne zapisy (1)'}).waitFor();
    await page.getByRole('heading',{name:'Pełna historia (2 zawodów)'}).waitFor();
    await page.getByText('Archiwalny Puchar',{exact:false}).first().waitFor();
    await page.getByText(/8[\s\u00a0\u202f]?000 g/).waitFor();
    await page.getByText('Potwierdzony',{exact:true}).first().waitFor();
    await page.setViewportSize({width:390,height:844});
    assert(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
    await page.reload();await page.getByRole('button',{name:'Testowy Łukasz'}).click();
    await page.getByRole('heading',{name:'Pełna historia (2 zawodów)'}).waitFor();
    assert.deepEqual(errors,[]);
    console.log('PASS: rzeczywisty Chromium — lista, filtr, kliknięcie, zapisy, historia, telefon, ponowne odczytanie, konsola');
  }finally{if(browser)await browser.close();await new Promise(resolve=>server.close(resolve));db.close();}
})().catch(e=>{console.error(e);process.exitCode=1});
