'use strict';
const fs=require('node:fs'),os=require('node:os'),path=require('node:path');
const assert=require('node:assert/strict');
const {chromium}=require('playwright');
const {createApp}=require('./server.cjs');
const {edition}=require('./champions.cjs');
const entry={id:'fixture',scope:'club',status:'finished',title:'Mistrzostwa Koła nr 7 (12–13.06.2029)',event_date:'2029-06-12',venue:'Łowisko testowe',discipline:'Spławik'};
const r=(placing,name)=>({placing,cells:[String(placing),name]});
const section=(label,rows)=>({label,rows,headers:['Miejsce','Zawodnik']});
const sample={rows:[],sections:[
  section('Seniorzy – klasyfikacja końcowa',[r(1,'Ola Pierwsza'),r(2,'Jan Drugi'),r(2,'Ada Druga'),r(4,'Jan Czwarty')]),
  section('Juniorzy – klasyfikacja końcowa',[r(1,'Ala Juniorka')]),
  section('I tura',[r(1,'Nie z tury')]),section('Memoriał – klasyfikacja końcowa',[r(1,'Nie z memoriału')])
]};
const filtered=edition(entry,sample);
assert.equal(filtered.date_label,'12–13.06.2029');
assert.deepEqual(filtered.podia.map(x=>[x.label,x.complete,x.rows.map(y=>y.place)]),[['Seniorzy',true,[1,2,2,3]],['Juniorzy',false,[1]]]);
assert.equal(filtered.podia[0].rows[3].source_place,4);
assert.deepEqual(edition(entry,{rows:[],sections:[section('Klasyfikacja końcowa',[r(1,'Ola Pierwsza'),r(3,'Piotr Trzeci'),r(4,'Jan Czwarty')])]}).podia[0].rows.map(x=>x.place),[1,3]);
assert.equal(edition({...entry,status:'planned'},sample),null);
assert.equal(edition({...entry,scope:'district'},sample),null);
assert.equal(edition({...entry,title:'Mistrzostwa Koła nr 22'},sample),null);
assert.equal(edition({...entry,title:'GPx Koła nr 7'},sample),null);
assert.equal(edition(entry,{rows:[{round_key:'T1',placing:1,first_name:'Iga',last_name:'Tura'}],sections:[]}),null);
const resultsFixture=[
  {id:'pzw7-archive-20260418-wieliszew',title:'Feederowe Mistrzostwa Koła',year:'2026',discipline:'Feeder',date_label:'18.04.2026',venue:'Zalew Zegrzyński – Wieliszew',podia:[{label:'',team:false,complete:true,rows:[{place:1,name:'Maciej Fabisiak'},{place:2,name:'Piotr Machalski'},{place:3,name:'Tomasz Mackiewicz'}]}]},
  {...filtered,id:'fixture-2',discipline:'Spławik',venue:'Łowisko Lasomin'}
];
(async()=>{
 const dir=fs.mkdtempSync(path.join(os.tmpdir(),'pzw7-champions-'));
 const app=createApp({dbFile:path.join(dir,'archive.sqlite'),secure:false,importArchive:true,importNext:true,importMarine:true,importGruntGP:true,importPartialGP:true,importWieliszew:true,import2022to2025:true});
 let browser;
 try{
  await new Promise(resolve=>app.server.listen(0,'127.0.0.1',resolve));
  const base='http://127.0.0.1:'+app.server.address().port;
  const response=await fetch(base+'/api/champions');
  assert.equal(response.status,200);
  const api=await response.json();
  assert.ok(api.length>30);
  assert.ok(api.every(x=>!(/^(?:karp(?:iowe)?|gruntowe)$/i.test(x.discipline))));
  assert.equal(api.filter(x=>x.discipline==='Method feeder').length,6);
  const grebow=api.find(x=>x.id==='archive-2019-06-29-grebow');
  assert.match(grebow?.title,/^Mistrzostwa Koła nr 7 w Method feederze/);
  assert.equal(grebow.date_label,'29–30.06.2019');
  assert.equal(grebow.podia.length,1);
  assert.deepEqual(grebow.podia[0].rows.map(x=>[x.place,x.name]),[[1,'Maciej Fabisiak'],[2,'Marcin Czarnocki'],[3,'Ireneusz Grunke']]);
  assert.ok(!api.some(x=>x.id==='archive-2021-06-25-grebow'));
  const grebowProtocol=await (await fetch(base+'/api/results?event='+grebow.id)).json();
  assert.equal(grebowProtocol.event.gp,0);
  assert.deepEqual(grebowProtocol.sections.slice(0,4).map(s=>s.rows.length),[21,21,21,21]);
  assert.equal(api.filter(x=>x.discipline==='Feeder').length,13);
  const kania=api.find(x=>x.id==='archive-2018-06-30-kania-mk');
  assert.equal(kania?.discipline,'Feeder');assert.match(kania?.title,/^Feederowe Mistrzostwa Koła/);
  for(const id of ['archive-2024-karpiowe-mistrzostwa-kola','archive-2023-06-24-sokolow','archive-2021-07-03-halinow-mk-karp','archive-2026-06-20-halinow-mk-method']){
   const e=api.find(x=>x.id===id);
   assert.equal(e?.discipline,'Method feeder');assert.doesNotMatch(e.title,/karpiowe/i);
  }
  const lasomin=api.find(x=>x.id==='archive-2024-karpiowe-mistrzostwa-kola');
  assert.equal(lasomin?.venue,'Lasomin');
  assert.equal(lasomin.date_label,'08.06.2024');
  const lasominResults=await (await fetch(base+'/api/results?event='+lasomin.id)).json();
  assert.equal(lasominResults.event.event_date,'2024-06-08');
  assert.equal(lasominResults.event.gp,0);
  assert.deepEqual(lasomin.podia[0].rows.map(x=>[x.place,x.name]),[[1,'Przemysław Kuligowski'],[2,'Maciej Fabisiak'],[3,'Marcin Czarnocki']]);
  const wieliszew2025=api.find(x=>x.id==='archive-2025-04-12-wieliszew-feeder-mk');
  assert.deepEqual(wieliszew2025?.podia[0].rows.map(x=>[x.place,x.name,x.source_place]),[[1,'Maciej Fabisiak',undefined],[2,'Paweł Grzegorczyk',undefined],[2,'Piotr Kozak',undefined],[3,'Michał Sulej',4]]);
  const raw=await (await fetch(base+'/api/results?event=archive-2023-06-24-sokolow')).json();
  assert.equal(raw.event.discipline,'Karp');
  assert.deepEqual(raw.rows.filter(x=>x.round_key==='overall'&&x.placing<=3).map(x=>[x.placing,x.last_name]),[[1,'Radoń'],[2,'Wilk'],[3,'Czarnocki']]);
  for(const season of [2023,2025]){
   const read=async d=>(await fetch(base+'/api/gp?year='+season+'&discipline='+encodeURIComponent(d))).json();
   const merged=await read('Method feeder');
   assert.equal(merged.rule,null);assert.deepEqual(merged.rows,[]);
   assert.deepEqual(await read('Karpiowe'),merged);
  }

  const wieliszew=api.find(x=>x.id==='pzw7-archive-20260418-wieliszew');
  assert.ok(wieliszew);assert.equal(wieliszew.podia[0].rows[0].name,'Maciej Fabisiak');
  assert.equal(wieliszew.venue,'Zalew Zegrzyński – Wieliszew');
  assert.ok(!api.some(x=>x.id==='archive-2022-05-07-serock-spinning-mk'));
  browser=await chromium.launch({headless:true,...(process.env.PZW_CHROMIUM?{executablePath:process.env.PZW_CHROMIUM}:{})});
  for(const [width,role] of [[320,'guest'],[390,'player'],[1280,'guest']]){
   const page=await browser.newPage({viewport:{width,height:820}});
   await page.route('**/api/champions',route=>route.fulfill({json:resultsFixture}));
   if(role==='player')await page.route('**/api/session',route=>route.fulfill({json:{role:'player',player:{id:1,first_name:'Jan',last_name:'Testowy'}}}));
   await page.goto(base);
   await page.locator('#navigation button[data-view=champions]').click();
   await page.getByRole('heading',{name:'Historia Mistrzów Koła',exact:true}).waitFor();
   assert.match(page.url(),/mistrzowie=1/);
   assert.equal(await page.locator('.champion-card').count(),2);
   assert.equal(await page.locator('.champion-card').first().getByText('18.04.2026').count(),1);
   assert.deepEqual((await page.locator('.champion-meta span').allTextContents()).sort(),['Lasomin','Zalew Zegrzyński – Wieliszew']);
   assert.equal(await page.locator('.medal-1').count(),3);
   assert.equal(await page.locator('.champion-place-2').count(),3);
   await page.getByText('2. miejsce ex aequo.',{exact:true}).waitFor();
   await page.getByText('4. miejsce w protokole',{exact:true}).waitFor();
   assert.notEqual(await page.locator('.champion-place-1 td').first().evaluate(x=>getComputedStyle(x).backgroundColor),await page.locator('.champion-place-3 td').first().evaluate(x=>getComputedStyle(x).backgroundColor));
   assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
   assert.ok(await page.locator('.champion-podium').evaluateAll(nodes=>nodes.every(x=>x.scrollWidth<=x.clientWidth+1)));
   await page.getByLabel('Dyscyplina',{exact:true}).selectOption('Feeder');
   await page.getByLabel('Rok',{exact:true}).selectOption('2026');
   assert.equal(await page.locator('.champion-card').count(),1);
   await page.getByRole('link',{name:'Pełne wyniki'}).click();
   await page.waitForURL(/wyniki=pzw7-archive-20260418-wieliszew/);
   await page.goto(base+'/?mistrzowie=1');
   await page.getByRole('heading',{name:'Historia Mistrzów Koła',exact:true}).waitFor();
   await page.close();
  }
  console.log('PZW7_CHAMPIONS_OK',api.length);
 }finally{
  await browser?.close();
  await new Promise(resolve=>app.server.close(resolve));
  app.db.close();fs.rmSync(dir,{recursive:true,force:true});
 }
})().catch(err=>{console.error(err);process.exitCode=1;});
