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
 if(process.argv[2]==='live'){await verify('https://pzw7.lowcymethodowcy.smallhost.pl');return console.log('PASS production: 92 documented crew/round results, 10 existing cards');}
 const app=createApp({dbFile:':memory:',secure:false,importArchive:true,importNext:true,importMarine:true,importGruntGP:true,importPartialGP:true,importWieliszew:true,import2022to2025:true});
 let browser;
 try{
  await new Promise(r=>app.server.listen(0,'127.0.0.1',r));
  const root='http://127.0.0.1:'+app.server.address().port;
  await verify(root);
  browser=await chromium.launch(process.env.PZW7_TEST_CHROMIUM?{executablePath:process.env.PZW7_TEST_CHROMIUM,args:['--no-sandbox']}:{});
  for(const width of [320,390,1024,1200,1366]){
   const page=await browser.newPage({viewport:{width,height:820}});
   await page.goto(root+'/?wyniki=archive-2024-10-26-okreg-team');
   await page.getByText('Numer startowy',{exact:true}).first().waitFor({state:'attached'});
   const metrics=await page.locator('.result-detail .result-table-fit').evaluateAll(ns=>ns.map(n=>[n.scrollWidth,n.clientWidth,n.getBoundingClientRect().right,innerWidth]));assert(metrics.length===6&&metrics.every(([s,c,r,w])=>s<=c+1&&r<=w),JSON.stringify(metrics));
   await page.close();
  }
  console.log('PASS district team rounds: 92 verified crew/round results, no extra rows, finals unchanged, phone and desktop');
 }finally{
  await browser?.close();
  await new Promise(r=>app.server.close(r));app.db.close();
 }
})().catch(err=>{console.error(err);process.exitCode=1;});
