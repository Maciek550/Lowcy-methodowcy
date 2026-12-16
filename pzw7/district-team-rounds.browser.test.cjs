'use strict';

const assert=require('node:assert/strict');
const {chromium}=require('playwright');
const {createApp}=require('./server.cjs');
const source=[...require('./archive-2022-2025-batch2.json').events,...require('./archive-2026-om-team.json').events];
const rounds={
 '2023-05-06':[7144,7146,'Elert',47,42,50],
 '2023-09-30':[7465,7466,'Sobczak',5,1,1],
 '2023-10-28':[7533,7533,'Frąckiewicz',33,34,37],
 '2024-05-04':[7911,7911,'Sobczak',5,3,3],
 '2024-09-28':[8167,8167,'Sobczak',7,3,3],
 '2024-10-26':[8213,8213,'Frąckiewicz',40,37,42],
 '2025-05-03':[8462,8462,'Anasik',53,56,60],
 '2025-09-27':[8703,8704,'Sobczak',5,6,6],
 '2025-10-25':[8788,8789,'Anasik',35,34,44],
 '2026-05-09':['wyniki638.pdf','wyniki639.pdf','Nowakowski',51,47,62]
};

async function verifyCatchDetails(root){
 const wks={
  '2023-05-06':[9,2,4],'2023-09-30':[29,7,9],'2023-10-28':[25,4,6],
  '2024-05-04':[46,6,9],'2024-09-28':[37,2,1],'2024-10-26':[26,5,5],
  '2025-05-03':[3,2,1],'2025-09-27':[20,9,4],'2025-10-25':[12,1,2],
  '2026-05-09':[61,0,0],'2026-09-19':[null,1,4]
 };
 const older={
  '2021-08-21':[[['Daniel Sobczak',19,11,1],['Paweł Kucharczuk',27,7,35]],[['Paweł Kucharczuk',27,15,6],['Daniel Sobczak',19,4,33]]],
  '2022-08-27':[[['Daniel Sobczak',8,12,2],['Piotr Kozak',10,8,14],['Paweł Kucharczuk',9,12,16]],[['Piotr Kozak',10,15,2],['Daniel Sobczak',8,7,27],['Paweł Kucharczuk',9,2,34]]]
 };
 const get=async date=>{
  const r=await fetch(root+'/api/results?event=archive-'+date+'-okreg-team',{signal:AbortSignal.timeout(20000)});
  assert(r.ok,date);return r.json();
 };
 for(const [date,[bib,c1,c2]] of Object.entries(wks)){
  const v=await get(date);
  const ts=v.sections.filter(s=>/^WKS Siódemka – (I|II) tura$/.test(s.label));
  assert.equal(ts.length,2,date);
  for(const [i,s] of ts.entries()){
   assert.equal(s.headers.at(-1),'Ryby [szt.]',date);
   assert.equal(s.headers.includes('Numer startowy'),bib!==null,date);
   assert.equal(s.rows.length,2,date);
   for(const a of s.rows){
    const count=String([c1,c2][i]);
    assert.deepEqual(a.cells.slice(bib===null?-1:-2),bib===null?[count]:[String(bib),count],date);
    const row=v.rows.find(r=>r.player_id===a.player_id&&r.round_key==='T'+(i+1));
    assert(row&&row.historical_note.endsWith('Ryby: '+count+'.'),date);
   }
  }
  if(date==='2026-09-19'){
   assert.deepEqual(v.sections.slice(1,3).map(s=>s.rows.filter((_,k)=>k%2===0).map(r=>r.cells[5])),
    [['70,7','68,3',''],['64,2','54,2','']]);
   assert.deepEqual(v.sections.slice(1,3).map(s=>s.rows.find(r=>r.cells[2]==='Piotr Anasik').cells.slice(-3)),[['','0','50'],['','0','50']]);
  }
 }
 for(const [date,ts] of Object.entries(older)){
  const v=await get(date);
  const old=source.find(e=>e.id===v.event.id);
  assert(v.fit_result_tables&&v.event.gp===0,date);
  assert.deepEqual(v.sections[0].rows.map(r=>r.cells),old.sections[0].rows.map(r=>r.cells),date);
  assert.equal(v.rows.length,date.startsWith('2021')?12:18,date);
  assert.equal(v.sections.length,3,date);
  for(const [i,s] of v.sections.slice(1).entries()){
   const actual=s.rows.filter((_,k)=>k%2===0).map(r=>[r.cells[2],Number(r.cells[4]),Number(r.cells[5]),r.placing]);
   assert.deepEqual(actual,ts[i],date);
  }
 }
}
async function verify(root){
 const results=await Promise.all(Object.entries(rounds).map(async ([date,[doc1,doc2,surname,p1,p2,sector2]])=>{
  const id='archive-'+date+'-okreg-team',prior=source.find(e=>e.id===id);
  const response=await fetch(root+'/api/results?event='+id,{signal:AbortSignal.timeout(20000)});
  assert(response.ok,id);
  const v=await response.json();
  assert(v.fit_result_tables,id);
  assert.equal(v.rows.length,prior.sections.reduce((n,t)=>n+t.rows.length,0)+6,id);
  assert.equal(v.event.gp,0,id);
  assert.equal(v.event.source_url,prior.source_url,id);
  assert.deepEqual(v.sections[0].rows.map(r=>r.cells),prior.sections[0].rows.map(r=>r.cells),id);
  assert(v.rows.every(r=>r.weight_g===null),id);
  const r=v.rows.filter(r=>r.last_name===surname);
  assert.deepEqual(r.map(r=>[r.round_key,r.placing]),[['overall',prior.sections[0].rows.find(r=>r.last_name===surname).placing],['T1',p1],['T2',p2]],id);
  assert.equal(r[2].sector_points,sector2,id);
  assert(v.sections.slice(3).every(s=>s.label.startsWith('WKS Siódemka')&&s.rows.length===2),id);
  for(const [i,doc] of [doc1,doc2].entries()){
   const section=v.sections[i+1];
   assert.deepEqual(section.headers,['Miejsce',prior.sections[i+1].headers.includes('Team')?'Team':'Drużyna','Zawodnik','Partner','Numer startowy','Ryby [szt.]','Najdłuższa [cm]','Punkty za ryby','Punkty sektorowe'],id);
   for(const a of section.rows){
    const row=v.rows.find(r=>r.player_id===a.player_id&&r.round_key==='T'+(i+1));
    assert(row&&row.historical_note.includes(typeof doc==='number'?'file-'+doc+'.pdf':doc),id);
    assert.deepEqual([a.cells[0],a.cells[7],a.cells[8].replace(',','.')].map(Number),[row.placing,row.historical_points,row.sector_points],id);
    assert(Number(a.cells[4])>0&&Number(a.cells[5])>=0,id);
   }
  }
  return (v.sections[1].rows.length+v.sections[2].rows.length)/2;
 }));
 assert.equal(results.reduce((n,x)=>n+x,0),92);
}

(async()=>{
 if(process.argv[2]==='live'){await verify('https://pzw7.lowcymethodowcy.smallhost.pl');await verifyCatchDetails('https://pzw7.lowcymethodowcy.smallhost.pl');return console.log('PASS production: 38 catch/bib additions to 13 existing events and all previous source checks');}
 const app=createApp({dbFile:':memory:',secure:false,importArchive:true,importNext:true,importMarine:true,importGruntGP:true,importPartialGP:true,importWieliszew:true,import2022to2025:true});
 let browser;
 try{
  await new Promise(r=>app.server.listen(0,'127.0.0.1',r));
  const root='http://127.0.0.1:'+app.server.address().port;
  await verify(root);
  await verifyCatchDetails(root);
  browser=await chromium.launch(process.env.PZW7_TEST_CHROMIUM?{executablePath:process.env.PZW7_TEST_CHROMIUM,args:['--no-sandbox']}:{});
  for(const width of [320,390,1024,1200,1366]){
   const page=await browser.newPage({viewport:{width,height:820}});
   for(const [date,count] of [['2021-08-21',3],['2022-08-27',3],['2024-10-26',6],['2026-09-19',6]]){
    await page.goto(root+'/?wyniki=archive-'+date+'-okreg-team');
    await page.getByText('Ryby [szt.]',{exact:true}).first().waitFor({state:'attached'});
    const metrics=await page.locator('.result-detail .result-table-fit').evaluateAll(ns=>ns.map(n=>[n.scrollWidth,n.clientWidth,n.getBoundingClientRect().right,innerWidth]));
    assert(metrics.length===count&&metrics.every(([s,c,r,w])=>s<=c+1&&r<=w),date+'/'+width+': '+JSON.stringify(metrics));
   }
   await page.close();
  }
  console.log('PASS district team rounds: 92 verified crew/round results, no extra rows, finals unchanged, phone and desktop');
 }finally{
  await browser?.close();
  await new Promise(r=>app.server.close(r));app.db.close();
 }
})().catch(err=>{console.error(err);process.exitCode=1;});
