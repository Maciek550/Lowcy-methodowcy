const assert=require('node:assert/strict'),fs=require('fs'),os=require('os'),path=require('path');
const {chromium}=require('playwright'),{createApp}=require('./server.cjs');
const dir=fs.mkdtempSync(path.join(os.tmpdir(),'pzw7-weight-')),dbFile=path.join(dir,'test.sqlite'),adminPassword='test-weights-admin-123';
const setup=()=>createApp({dbFile,adminPassword,secure:false,importArchive:true,importNext:true,importMarine:true,importGruntGP:true,importPartialGP:true,importWieliszew:true,import2022to2025:true});
const id='archive-2026-05-23-halinow-okreg-method', float='archive-2025-10-04-kobialka-okreg-splawik';
(async()=>{let app,browser;try{
 app=setup();
 // Validate that every recorded row, not just the overall result, reaches the matching profile's history.
 const byPlayer=new Map(), profileKey=(event,round,placing,weight)=>JSON.stringify([event,round,placing,weight]);
 for(const x of app.db.prepare('select player_id,event_id,round_key,placing,weight_g from pzw7_player_results').all()){
  if(!byPlayer.has(x.player_id))byPlayer.set(x.player_id,[]);
  byPlayer.get(x.player_id).push(profileKey(x.event_id,x.round_key,x.placing,x.weight_g));
 }
 for(const [id,expected] of byPlayer){
  const card=app.store.card(id);
  const actual=card.history.flatMap(e=>e.results.map(r=>profileKey(e.id,r.round_key,r.placing,r.weight_g)));
  assert.deepEqual(actual.sort(),expected.sort(),id);
 }
 console.log('History row audit passed for '+byPlayer.size+' archived player profiles');
 const weights=()=>app.db.prepare('select placing,weight_g from pzw7_player_results where event_id=? order by placing').all(id).map(r=>[r.placing,r.weight_g]);
 assert.deepEqual(weights(),[[3,36485],[32,8500],[50,11935]]);
 const june25=app.db.prepare("select placing,weight_g from pzw7_player_results where event_id='archive-2025-06-28-halinow-okreg-method' order by placing").all();
 assert.deepEqual(june25.map(r=>[r.placing,r.weight_g]),[[8,12560],[10,8540]]);
 const mo=app.db.prepare("select round_key,placing,weight_g from pzw7_player_results where event_id='archive-2026-06-27-halinow-okreg-method' order by round_key,placing").all();
 assert.deepEqual(mo.map(r=>[r.round_key,r.placing,r.weight_g]),[['T1',18,22710],['T1',20,16460],['T1',38,18195],['T1',58,14740],['T2',8,31995],['T2',39,13140],['T2',48,9245],['overall',7,54705],['overall',28,29600],['overall',53,23985],['overall',62,18195]]);

 const pid=app.db.prepare("select id from pzw7_players where first_name='Maciej' and last_name='Fabisiak'").get().id;
 const otherId=app.db.prepare("select id from pzw7_players where first_name='Paweł' and last_name='Wilk'").get().id;
 const wlf='archive-2025-08-30-national-method-feeder-eliminacje-wlf';
 const szyman='archive-2026-09-11-national-method-feeder-eliminacje';
 const float24='archive-2024-04-27-kobialka-okreg-splawik';
 const ice18='archive-2018-03-03-okreg-podlodowe';
 app.db.prepare('update pzw7_player_results set weight_g=1 where player_id=? and event_id=?').run(pid,id);
 app.db.close();app=setup();assert.deepEqual(weights(),[[3,36485],[32,1],[50,11935]]);
 app.db.prepare('update pzw7_player_results set weight_g=null where player_id=? and event_id=?').run(pid,id);
 app.db.close();app=setup();assert.deepEqual(weights(),[[3,36485],[32,8500],[50,11935]]);
 await new Promise(r=>app.server.listen(0,'127.0.0.1',r));const base='http://127.0.0.1:'+app.server.address().port;
 const post=(route,data,cookie)=>fetch(base+route,{method:'POST',headers:{'content-type':'application/json',...(cookie?{cookie}:{})},body:JSON.stringify(data)});
 const admin=(await post('/api/login',{login:'admin',password:adminPassword})).headers.get('set-cookie').split(';')[0];
 assert.equal((await post('/api/admin/account',{player_id:pid,login:'only.local.test',password:'Va92'},admin)).status,200);
 assert.equal((await post('/api/admin/account',{player_id:otherId,login:'other.local.test',password:'Vp93'},admin)).status,200);
 const other=(await post('/api/login',{login:'other.local.test',password:'Vp93'})).headers.get('set-cookie').split(';')[0];
 const otherCard=await (await fetch(base+'/api/me',{headers:{cookie:other}})).json();
 assert(!otherCard.history.some(e=>e.id===float24));
 assert.deepEqual(otherCard.history.find(e=>e.id===id).results.map(r=>[r.placing,r.weight_g]),[[3,36485]]);
 assert.equal((await fetch(base+'/api/me')).status,403);assert.equal((await fetch(base+'/api/me',{headers:{cookie:admin}})).status,403);
 browser=await chromium.launch(process.env.PZW7_TEST_CHROMIUM?{executablePath:process.env.PZW7_TEST_CHROMIUM,args:['--no-sandbox']}:undefined);
 for(const viewport of [{width:393,height:852},{width:360,height:780},{width:320,height:780},{width:1366,height:900}]){
  const page=await browser.newPage({viewport});
  const errors=[];page.on('pageerror',e=>errors.push(e.message));
  assert.equal((await page.request.post(base+'/api/login',{data:{login:'only.local.test',password:'Va92'}})).status(),200);
  const api=await page.request.get(base+'/api/me');assert.equal(api.headers()['cache-control'],'no-store');
  const data=await api.json();assert(!('account_id' in data.profile));
  assert.equal(data.history.find(e=>e.id===szyman).scope,'national');
  assert.deepEqual(data.history.find(e=>e.id===wlf).results.map(r=>[r.round_key,r.placing,r.placing_scope??null,r.station??null,r.weight_g,r.sector_points]),[
    ['T1',1,'sektor','A-6',47700,1],['T2',8,'sektor','B-13',36120,8],['overall',14,null,null,83820,9]]);

  assert.equal(data.history.find(e=>e.id===float24).scope,'district');
  assert.equal(data.history.find(e=>e.id==='archive-2023-07-22-u-sokolow-gruntowe').scope,'club');
  for(const [id,expected] of [
   ['archive-2024-01-26-national-podlodowe',[['T1',19,2590,'w turze',7],['T2',1,2675,'w turze',1],['overall',7,5265,null,8]]],
   ['archive-2025-02-28-national-podlodowe',[['T1',11,2365,'w turze',4],['T2',30,770,'w turze',10],['overall',14,3135,null,14]]]
  ])assert.deepEqual(data.history.find(e=>e.id===id).results.map(r=>[r.round_key,r.placing,r.weight_g,r.placing_scope??null,r.sector_points]),expected);
  const qualifier=data.history.find(e=>e.id===szyman);
  assert.equal(qualifier.event_date,'2026-09-11');
  assert.equal(qualifier.venue,'Zalew Szymanowice – Klimontów');
  assert.match(qualifier.source_url,/gks\.pzw\.pl\/.*wydruk-koncowy\.pdf$/);
  assert.deepEqual(qualifier.results.map(r=>[r.round_key,r.placing,r.placing_scope??null,r.station??null,r.weight_g,r.sector_points]),[
    ['T1',8,'sektor','B-4',1200,8],['T2',5,'sektor','B-7',2760,5],['T3',3,'sektor','A-2',3020,3],['overall',11,null,null,6980,16]]);
  assert(!otherCard.history.some(e=>e.id===szyman));
  assert.deepEqual(data.history.find(e=>e.id===id).results.map(r=>[r.placing,r.weight_g,r.sector_points]),[[32,8500,5]]);
  assert.deepEqual(data.history.find(e=>e.id===float24).results.map(r=>[r.round_key,r.placing,r.weight_g,r.placing_scope??null,r.sector_points]),
    [['T1',20,1400,'w turze',4],['T2',29,1020,'w turze',5],['overall',25,2420,null,9]]);
  assert.deepEqual(data.history.find(e=>e.id==='archive-2026-04-25-kobialka-okreg-splawik').results.map(r=>
    [r.round_key,r.placing,r.placing_scope??null,r.weight_g,r.historical_points,r.sector_points]),
    [['T1',11,'w turze',null,1090,2],['T2',null,null,null,2560,3],['overall',7,null,null,3650,5]]);
  assert.deepEqual(data.history.find(e=>e.id===ice18).results.map(r=>[r.round_key,r.placing,r.weight_g,r.placing_scope??null,r.sector_points]),
    [['T1',3,865,'w turze',1],['T2',4,1005,'w turze',2],['overall',3,1870,null,3]]);
  assert.deepEqual(data.history.find(e=>e.id==='archive-2026-06-27-halinow-okreg-method').results.map(r=>[r.round_key,r.placing,r.weight_g,r.sector_points]),
    [['T1',18,22710,3],['T2',8,31995,2],['overall',7,54705,5]]);
  const r=data.history.find(e=>e.id===float).results[0];assert.equal(r.weight_g,null);assert.equal(r.historical_points,4990);
  await page.goto(base);await page.locator('[data-view=profile]').click();
  const szymanowice=page.locator('.card').filter({has:page.getByRole('heading',{name:/Kwalifikacje do Grand Prix Polski 2027/})});
  await szymanowice.getByText('Method feeder · Zalew Szymanowice – Klimontów',{exact:true}).waitFor();
  await szymanowice.getByRole('columnheader',{name:'Stanowisko',exact:true}).waitFor();
  await szymanowice.getByRole('cell',{name:'8 + 5 + 3 = 16',exact:true}).waitFor();
  await szymanowice.getByRole('cell',{name:'B-4',exact:true}).waitFor();
  assert.equal(await szymanowice.getByRole('link',{name:'Źródło wyników'}).getAttribute('href'),qualifier.source_url);
  const may=page.locator('.card').filter({has:page.getByRole('heading',{name:/23\.05\.2026.*Halinów/})});await may.getByRole('cell',{name:/8\s?500 g/}).waitFor();await may.getByRole('columnheader',{name:'Waga',exact:true}).waitFor();
  const halinow=page.locator('.card').filter({has:page.getByRole('heading',{name:/27\.06\.2026.*Halinów/})});
  await halinow.getByRole('cell',{name:'3 + 2 = 5',exact:true}).waitFor();
  const april=page.locator('.card').filter({has:page.getByRole('heading',{name:/27\.04\.2024.*Kobiałka/})});
  await april.getByRole('cell',{name:'Tura 2',exact:true}).waitFor();
  async function cells(card){return card.locator('tbody tr').evaluateAll(rows=>rows.map(tr=>[...tr.cells].map(td=>td.textContent.replace(/\s+/g,' '))));}
  const czorsztyn=page.locator('[data-profile-event="archive-2011-02-18-czorsztyn-national-podlodowe"]');
  await czorsztyn.getByRole('columnheader',{name:'Klasyfikacja',exact:true}).waitFor();
  assert.deepEqual(await cells(czorsztyn),[['Tura 1','5 (sektor)','1350 g'],['Tura 2','7 (sektor)','—'],['Czorsztyn ogółem','8','—'],['Całe MP','1','—']]);
  const wlfCard=page.locator('[data-profile-event="'+wlf+'"]');
  assert.deepEqual(await cells(wlfCard),[['Tura 1','1 (sektor)','A-6','1','47 700 g'],['Tura 2','8 (sektor)','B-13','8','36 120 g'],['Końcowa','14','—','1 + 8 = 9','83 820 g']]);
  assert.deepEqual(await cells(april),[['Tura 1','20 (w turze)','A1 10','4','1400 g'],['Tura 2','29 (w turze)','C2 17','5','1020 g'],['Końcowa','25','—','4 + 5 = 9','2420 g']]);
  for(const [id,p1,p2,tot] of [
   ['archive-2024-01-26-national-podlodowe','19 (w turze)','1 (w turze)','7 + 1 = 8'],
   ['archive-2025-02-28-national-podlodowe','11 (w turze)','30 (w turze)','4 + 10 = 14']
  ]){
   const el=page.locator('[data-profile-event="'+id+'"]');
   await el.getByRole('cell',{name:p1,exact:true}).waitFor();
   await el.getByRole('cell',{name:p2,exact:true}).waitFor();
   await el.getByRole('cell',{name:tot,exact:true}).waitFor();
  }
  const march=page.locator('.card').filter({has:page.getByRole('heading',{name:/03\.03\.2018.*XIII Podlodowe Mistrzostwa/})});
  await march.getByRole('columnheader',{name:'Pkt sektorowe',exact:true}).waitFor();
  assert.deepEqual(await cells(march),[['Tura 1','3 (w turze)','1','865 g'],['Tura 2','4 (w turze)','2','1005 g'],['Końcowa','3','1 + 2 = 3','1870 g']]);
  const sep24=page.locator('.card').filter({has:page.getByRole('heading',{name:/24\.09\.2017.*IV Spławikowe GPx/})});
  await sep24.getByRole('cell',{name:'F2-19',exact:true}).waitFor();
  assert.deepEqual(await cells(sep24),[['Tura 1','11','F2-19','2','1465 g']]);
  // The actual card from the mobile report: labels and gram values have to fit on one line.
  const tamarack=page.locator('[data-profile-event="archive-2025-02-15-international-podlodowe-tamarack"]');
  assert.deepEqual(await cells(tamarack),[['Tura 1','40 (w turze)','D-3','8','2377 g'],['Tura 2','2 (w turze)','C-3','1','4579 g'],['Końcowa','16','—','8 + 1 = 9','6956 g']]);
  const wrapped=await tamarack.locator('td').evaluateAll(cells=>cells.filter(td=>/^(Tura|Waga)$/.test(td.dataset.caption)||td.dataset.caption==='Miejsce'&&innerWidth>=360).flatMap(td=>{
    const rects=[...td.childNodes].flatMap(node=>{const r=document.createRange();r.selectNodeContents(node);return [...r.getClientRects()];}).filter(r=>r.width>0);
    return rects.some((r,i)=>i>0&&r.top>rects[0].bottom-2)?[td.textContent]:[];
  }));
  assert.deepEqual(wrapped,[],JSON.stringify({viewport,wrapped}));
  if(viewport.width===393){
    await tamarack.locator('th').evaluateAll(cells=>cells.forEach(th=>th.style.paddingInline='22px'));
    await page.setViewportSize({width:392,height:viewport.height});
    const adaptive=tamarack.locator('.profile-table.profile-fit-grid');
    await adaptive.waitFor();
    assert(await adaptive.evaluate(el=>el.scrollWidth<=el.clientWidth+1));
    await tamarack.locator('th').evaluateAll(cells=>cells.forEach(th=>th.style.removeProperty('padding-inline')));
    await page.setViewportSize(viewport);
  }

  if(viewport.width<=393){
    const checked=await page.locator('main[data-view=profile] .scroll').evaluateAll(tables=>tables.map(el=>{
      const wrapper=el.getBoundingClientRect();
      let worst=null;
      for(const td of el.querySelectorAll('th,td')){
        const clips=Array.from(td.childNodes).filter(node=>node.nodeType===Node.TEXT_NODE||node.textContent.trim()).flatMap(node=>{
          const range=document.createRange();range.selectNodeContents(node);return [...range.getClientRects()];
        });
        if(td.closest('thead')&&getComputedStyle(td.closest('thead')).position==='absolute')continue;
        if(clips.some(r=>r.left<wrapper.left-1||r.right>wrapper.right+1)){worst=td.textContent;break;}
      }
      return {scroll:el.scrollWidth-el.clientWidth,worst,table:el.closest('.card')?.querySelector('h3')?.textContent};
    }).filter(r=>r.scroll>1||r.worst));
    assert.deepEqual(checked,[],JSON.stringify({viewport,issues:checked.slice(0,8)}));
    const columns=await sep24.locator('thead th').allTextContents();
    assert.deepEqual(columns,['Tura','Miejsce','Stanowisko','Pkt sektorowe','Waga']);
  }
  const october=page.locator('.card').filter({has:page.getByRole('heading',{name:/04\.10\.2025.*Kobiałka/})});await october.getByRole('cell',{name:/Punkty za ryby: 4\s?990/}).waitFor();
  assert.equal(await october.getByRole('columnheader',{name:'Waga',exact:true}).count(),0);
  assert(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
  await page.evaluate(()=>window.scrollTo(0,850));
  await page.waitForFunction(()=>window.scrollY>100);
  const pinned=await page.locator('.masthead').evaluate(el=>{
    const rect=el.getBoundingClientRect(),nav=el.querySelector('[data-view=profile]').getBoundingClientRect();
    const hit=document.elementFromPoint(nav.left+nav.width/2,nav.top+nav.height/2);
    return {top:rect.top,height:rect.height,usable:hit?.closest('header')===el,padding:parseFloat(getComputedStyle(document.documentElement).scrollPaddingTop)};
  });
  assert(Math.abs(pinned.top)<=1&&pinned.usable&&pinned.height<=viewport.height*.28&&pinned.padding>pinned.height,JSON.stringify(pinned));
  await march.evaluate(el=>el.scrollIntoView({block:'start'}));
  assert(await march.evaluate(el=>el.getBoundingClientRect().top>=document.querySelector('.masthead').getBoundingClientRect().bottom-1));
  const filters=page.getByRole('group',{name:'Filtry historii startów'});
  const year=filters.getByLabel('Rok'),discipline=filters.getByLabel('Dyscyplina'),rank=filters.getByLabel('Ranga zawodów');
  for(const picker of [year,discipline,rank]){
    const fit=await picker.evaluate(el=>{
      const css=getComputedStyle(el),ctx=document.createElement('canvas').getContext('2d');
      ctx.font=css.fontWeight+' '+css.fontSize+' '+css.fontFamily;
      const label=el.selectedOptions[0].textContent;
      const needed=ctx.measureText(label).width+parseFloat(css.paddingLeft)+Math.max(20,parseFloat(css.paddingRight));
      return {field:el.name,label,needed,available:el.clientWidth,window:innerWidth};
    });
    assert(fit.needed<=fit.available,JSON.stringify(fit));
  }
  const shown=()=>page.locator('.profile-history-card').evaluateAll(cards=>cards.map(x=>x.dataset.profileEvent));
  const expectShown=async (y,d,r)=>
    assert.deepEqual(await shown(),data.history.filter(e=>(!y||e.event_date.startsWith(y))&&(!d||e.discipline===d)&&(!r||e.scope===r)).map(e=>e.id));
  const puchaly='archive-2010-12-18-puchaly';
  await year.selectOption('2010');await expectShown('2010','','');
  const puchalyCard=page.locator('[data-profile-event="'+puchaly+'"]');
  const localLink=puchalyCard.getByRole('link',{name:'Wyniki na PZW7',exact:true});
  await localLink.waitFor();
  assert.equal(await localLink.getAttribute('href'),'/?wyniki='+puchaly);
  assert.equal(await puchalyCard.getByRole('link',{name:'Źródło wyników',exact:true}).getAttribute('href'),'https://pzw7.pl.tl/Wyniki-dyscyplina-podlodowa.htm');
  assert(await puchalyCard.locator('.profile-result-links').evaluate(e=>{
    const a=e.getBoundingClientRect();return [...e.querySelectorAll('a')].every(l=>{const b=l.getBoundingClientRect();return b.left>=a.left&&b.right<=a.right;});
  }));
  await localLink.click();
  await page.getByRole('heading',{name:/Żwirownia Puchały.*18\.12\.2010/}).waitFor();
  await page.locator('.result-detail .result-section').first().waitFor();
  assert.equal(new URL(page.url()).searchParams.get('wyniki'),puchaly);
  await page.getByRole('button',{name:'← Wróć do moich startów',exact:true}).click();
  await localLink.waitFor();
  assert.equal(await year.inputValue(),'2010');
  await page.waitForFunction(()=>document.activeElement?.textContent==='Wyniki na PZW7');
  assert.equal(new URL(page.url()).searchParams.has('wyniki'),false);
  if(viewport.width===393){
    const guest=await browser.newPage({viewport});
    assert.equal((await guest.request.get(base+'/api/me')).status(),403);
    await guest.goto(base+'/?wyniki='+puchaly);
    await guest.getByRole('heading',{name:/Żwirownia Puchały.*18\.12\.2010/}).waitFor();
    await guest.locator('.result-detail .result-section').first().waitFor();
    await guest.reload();
    await guest.getByRole('heading',{name:/Żwirownia Puchały.*18\.12\.2010/}).waitFor();
    assert.equal(await guest.locator('[data-view=profile]').isVisible(),false);
    await guest.close();
  }

  await year.selectOption('2017');await expectShown('2017','','');
  await discipline.selectOption('Spławik');await expectShown('2017','Spławik','');
  await rank.selectOption('district');await expectShown('2017','Spławik','district');
  assert((await shown()).includes('archive-2017-09-24-okreg-splawik-seniorzy'));
  await rank.selectOption('club');await expectShown('2017','Spławik','club');
  assert(!(await shown()).includes('archive-2017-09-24-okreg-splawik-seniorzy'));
  await page.getByRole('button',{name:'Wyczyść filtry'}).click();await expectShown('','','');
  const grouped=[['Method feeder',['Karp','Karpiowe','Method Feeder','Method feeder']]];
  for(const [label,variants] of grouped){
    const choices=await discipline.locator('option').allTextContents();
    assert.equal(choices.filter(x=>variants.includes(x)).length,1);
    const wanted=data.history.filter(e=>variants.includes(e.discipline));
    assert.deepEqual(new Set(wanted.map(e=>e.discipline)),new Set(variants),'The real archive carries both spellings: '+label);
    await discipline.selectOption(label);assert.deepEqual(await shown(),wanted.map(e=>e.id));
    await rank.selectOption('club');assert.deepEqual(await shown(),wanted.filter(e=>e.scope==='club').map(e=>e.id));
    await rank.selectOption('');
  }
  await page.getByRole('button',{name:/^Wyniki 2009-\d{4}$/}).click();
  const resultDisc=page.locator('select[name=discipline]');
  await resultDisc.waitFor();
  const choices=await resultDisc.locator('option').allTextContents();
  for(const [label,variants] of [...grouped,['Mucha',['Mucha','Muchowe']]])
    assert.deepEqual(choices.filter(x=>variants.includes(x)),[label]);
  assert(choices.includes('Spinning')&&choices.includes('Spinning teamowy')&&choices.includes('Pstrągi'));
  assert(choices.includes('Feeder')&&choices.includes('Gruntowe'));
  await page.locator('select[name=year]').selectOption('2021');
  await resultDisc.selectOption('Method feeder');
  const publicEvents=await (await page.request.get(base+'/api/events')).json();
  const wanted2021=publicEvents.filter(e=>e.status==='finished'&&e.event_date.startsWith('2021')&&['Karp','Karpiowe','Method Feeder','Method feeder'].includes(e.discipline));
  assert.deepEqual(new Set(wanted2021.map(e=>e.discipline)),new Set(['Karp','Karpiowe']));
  assert.deepEqual(await page.locator('.event button[data-result-id]').evaluateAll(xs=>xs.map(e=>e.dataset.resultId)),wanted2021.map(e=>e.id));
  await page.locator('.event button[data-result-id]').first().click();
  await page.locator('.result-detail').waitFor();
  await page.goBack();
  assert.equal(await page.locator('select[name=discipline]').inputValue(),'Method feeder');
  assert.equal(await page.locator('select[name=year]').inputValue(),'2021');

  assert.deepEqual(errors,[]);await page.close();
 }
 console.log('PASS 16 evidence-based weights; preserved edits; private-only account, no cache; both layouts and point fallback');
}finally{await browser?.close();if(app?.server.listening)await new Promise(r=>app.server.close(r));app?.db.close();fs.rmSync(dir,{recursive:true,force:true})}})().catch(e=>{console.error(e);process.exitCode=1});
