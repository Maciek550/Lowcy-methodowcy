'use strict';
const data=require('./archive-next.json');
const historical=require('./historical.cjs'),events=require('./historical-events.cjs');
function apply(db,store){
 const brzoze=events.apply(db,store,{events:data.events},'historical-2011-brzoze-male',1,37);
 const gp2012=historical.apply(db,store,{events:[],classifications:data.classifications},'historical-2012-gp-batch1',0,0,139);
 return {brzoze,gp2012};
}
function applyMarine(db,store){
 const batch=require('./archive-2012-marine.json');
 const state=events.apply(db,store,batch,'historical-2012-marine',1,20);
 if(state==='installed'){
  const e=batch.events[0];
  db.prepare("UPDATE pzw7_event_meta SET venue=?,notes=? WHERE event_id=? AND source_url=? AND venue='' AND notes=?")
   .run(e.venue,e.note,e.id,e.source_url,
    '8–9 czerwca 2012 r. Zachowano długość i punktację źródłową. Nie przeliczano długości na wagę. Warianty nazwisk zachowano bez niepotwierdzonego scalania.');
 }
 return state;
}
function applyGruntGP(db,store){return historical.apply(db,store,require('./archive-2012-grunt-gp.json'),'historical-2012-grunt-gp',0,0,37);}
function applyPartialGP(db,store){return historical.apply(db,store,require('./archive-2012-spin-partial.json'),'historical-2012-spin-partial3',0,0,40);}
// Source: published final classification, both rounds, 18 April 2026.
function applyWieliszew(db,store){
 const a=require('./archive-wieliszew-20260418.json'),assert=require('node:assert/strict');
 const get=(q,...p)=>db.prepare(q).get(...p),all=(q,...p)=>db.prepare(q).all(...p),run=(q,...p)=>db.prepare(q).run(...p);
 const key=(a,b)=>JSON.stringify([a,b].map(s=>s.normalize('NFC').trim().replace(/\s+/g,' ').toLocaleLowerCase('pl')));
 assert.equal(a.rows.length,11);assert.equal(new Set(a.rows.map(r=>key(r.first_name,r.last_name))).size,11);
 assert.deepEqual(a.rows.map(r=>r.placing),Array.from({length:11},(_,i)=>i+1));
 for(const k of ['T1','T2']){assert.deepEqual(a.rows.map(r=>r[k].placing).sort((a,b)=>a-b),Array.from({length:11},(_,i)=>i+1));assert.equal(new Set(a.rows.map(r=>r[k].station)).size,11);}
 assert.deepEqual([a.rows.reduce((s,r)=>s+r.T1.weight_g,0),a.rows.reduce((s,r)=>s+r.T2.weight_g,0),a.rows.reduce((s,r)=>s+r.total,0)],[7490,8200,15690]);
 for(const r of a.rows){assert.equal(r.total,r.T1.weight_g+r.T2.weight_g);assert.equal(r.points,r.T1.points+r.T2.points);}
 db.exec('BEGIN IMMEDIATE');
 try{
  if(get('SELECT id FROM pzw7_archive_migrations WHERE id=?',a.id)){db.exec('COMMIT');return 'installed';}
  if(get("SELECT e.id FROM pzw7_player_events e LEFT JOIN pzw7_event_meta m ON m.event_id=e.id WHERE e.id=? OR m.source_url=? OR (e.event_date=? AND lower(e.discipline) LIKE '%feeder%')",a.id,a.source_url,a.event_date)){db.exec('ROLLBACK');return 'conflict';}
  const index=new Map();
  for(const p of all('SELECT id,first_name,last_name FROM pzw7_players')){const k=key(p.first_name,p.last_name);index.set(k,[...(index.get(k)||[]),p.id]);}
  if(a.rows.some(r=>(index.get(key(r.first_name,r.last_name))||[]).length>1)){db.exec('ROLLBACK');return 'identity-conflict';}
  store.upsertEvent({id:a.id,title:a.title,event_date:a.event_date,discipline:a.discipline,status:'finished'});
  run('INSERT INTO pzw7_event_meta(event_id,venue,gp,source_url,notes) VALUES(?,?,?,?,?)',a.id,a.venue,0,a.source_url,'Wyniki obu tur ze źródła. Przynależność do GPx niepotwierdzona; nie naliczono punktów rocznych.');
  for(const p of a.rows){
   const id=(index.get(key(p.first_name,p.last_name))||[])[0]||store.addPlayer({first_name:p.first_name,last_name:p.last_name,historical:true}).id;
   for(const [round_key,r] of [['overall',{placing:p.placing,weight_g:p.total,station:'',points:p.points}],['T1',p.T1],['T2',p.T2]]){
    store.setResult({player_id:id,event_id:a.id,round_key,placing:r.placing,weight_g:r.weight_g,source_ref:a.source_url});
    run('INSERT INTO pzw7_result_detail VALUES(?,?,?,?,?)',id,a.id,round_key,r.station,r.points);
   }
  }
  assert.equal(get('SELECT count(*) n FROM pzw7_player_results WHERE event_id=?',a.id).n,33);
  assert.equal(get("SELECT sum(weight_g) n FROM pzw7_player_results WHERE event_id=? AND round_key='overall'",a.id).n,15690);
  run('INSERT INTO pzw7_archive_migrations(id) VALUES(?)',a.id);
  db.exec('COMMIT');return 'installed';
 }catch(e){db.exec('ROLLBACK');throw e;}
}

// Correct the approved ordinal in both existing and newly imported databases.
function correctGrzegorzewice2019(db){
 const id='archive-2019-08-25-grzegorzewice',source='https://pzw7.ompzw.pl/artykul/25-08-2019-grzegorzewice-karpie';
 const oldNote="Źródło podaje dwukrotnie miejsce 4; nie zmieniano. Bez identyfikacji: 12. <no name> – 1270 pkt. Dalszy zapis źródłowy: „14-19. Bez ryby 5 zawodników.”",newNote="Skorygowano pomyłkę numeracji: Rafał Pykało – 5. miejsce (15 670 pkt). Bez identyfikacji: 12. <no name> – 1270 pkt. Dalszy zapis źródłowy: „14-19. Bez ryby 5 zawodników.”";
 const get=(q,...p)=>db.prepare(q).get(...p),run=(q,...p)=>db.prepare(q).run(...p);
 const m=get('SELECT source_url,notes FROM pzw7_event_meta WHERE event_id=?',id);
 if(!m||m.source_url!==source)return;
 const r=get(`SELECT a.player_id,a.section_seq,a.seq,a.cells_json,v.placing,h.points
 FROM pzw7_archive_section_rows a JOIN pzw7_player_results v ON v.event_id=a.event_id AND v.player_id=a.player_id AND v.round_key=a.round_key
 JOIN pzw7_historical_result h ON h.event_id=a.event_id AND h.player_id=a.player_id AND h.round_key=a.round_key
 WHERE a.event_id=? AND a.round_key='overall' AND h.source_name=?`,id,'Rafał Pykało');
 if(!r||r.points!==15670||![4,5].includes(r.placing))return;
 const cells=JSON.parse(r.cells_json);if(!['4','5'].includes(cells[0]))return;
 if(r.placing===5&&cells[0]==='5'&&m.notes!==oldNote)return;
 db.exec('BEGIN IMMEDIATE');
 try{
  run("UPDATE pzw7_player_results SET placing=5 WHERE event_id=? AND player_id=? AND round_key='overall' AND placing=4",id,r.player_id);
  cells[0]='5';run('UPDATE pzw7_archive_section_rows SET cells_json=? WHERE event_id=? AND section_seq=? AND seq=?',JSON.stringify(cells),id,r.section_seq,r.seq);
  run('UPDATE pzw7_event_meta SET notes=? WHERE event_id=? AND notes=?',newNote,id,oldNote);
  db.exec('COMMIT');
 }catch(e){db.exec('ROLLBACK');throw e;}
}


function correctZegrze2015(db){
 const id="archive-2015-06-21-zegrze-mk",source="https://pzw7.ompzw.pl/artykul/2105-spinningowe-mk-21-06-2015",oldNote="Seniorzy: kompletny opublikowany protokół dwóch tur, z miejscami końcowymi zachowanymi według źródła. Przy sumie 38 miejsc kolejność Joński/Domagała wymaga wyjaśnienia. Juniorzy: opis potwierdza wyłącznie zwycięzcę, bez wyniku punktowego.",newNote="Seniorzy: kompletny opublikowany protokół dwóch tur, z miejscami końcowymi według źródła, z zatwierdzoną korektą: przy sumie 38 miejsc Ernest Domagała (980 pkt) zajmuje 8. miejsce, Grzegorz Joński (760 pkt) – 9. Juniorzy: opis potwierdza wyłącznie zwycięzcę, bez wyniku punktowego.";
 const get=(q,...p)=>db.prepare(q).get(...p),run=(q,...p)=>db.prepare(q).run(...p);
 const m=get('SELECT source_url,notes FROM pzw7_event_meta WHERE event_id=?',id);
 if(!m||m.source_url!==source)return;
 const q=`SELECT a.player_id,a.section_seq,a.seq,a.cells_json,v.placing,h.points
 FROM pzw7_archive_section_rows a JOIN pzw7_player_results v ON v.event_id=a.event_id AND v.player_id=a.player_id AND v.round_key=a.round_key
 JOIN pzw7_historical_result h ON h.event_id=a.event_id AND h.player_id=a.player_id AND h.round_key=a.round_key
 WHERE a.event_id=? AND a.round_key='overall' AND h.source_name=?`;
 const j=get(q,id,'Joński Grzegorz'),d=get(q,id,'Domagała Ernest');
 if(!j||!d||j.points!==760||d.points!==980||j.section_seq!==d.section_seq)return;
 const jc=JSON.parse(j.cells_json),dc=JSON.parse(d.cells_json);
 if(jc[7]!=='38'||dc[7]!=='38')return;
 if(j.placing===9&&d.placing===8&&jc[0]==='9'&&dc[0]==='8'&&jc[8]==='9'&&dc[8]==='8'&&d.seq<j.seq)return;
 if(j.placing!==8||d.placing!==9||jc[8]!=='8'||dc[8]!=='9'||jc[0]!=='8'||dc[0]!=='9'||j.seq+1!==d.seq)return;
 const temp=get('SELECT max(seq) n FROM pzw7_archive_section_rows WHERE event_id=? AND section_seq=?',id,j.section_seq).n+1;
 db.exec('BEGIN IMMEDIATE');
 try{
  run("UPDATE pzw7_player_results SET placing=9 WHERE event_id=? AND player_id=? AND round_key='overall'",id,j.player_id);
  run("UPDATE pzw7_player_results SET placing=8 WHERE event_id=? AND player_id=? AND round_key='overall'",id,d.player_id);
  jc[0]=jc[8]='9';dc[0]=dc[8]='8';
  const sql='UPDATE pzw7_archive_section_rows SET seq=?,cells_json=? WHERE event_id=? AND section_seq=? AND seq=?';
  run(sql,temp,JSON.stringify(jc),id,j.section_seq,j.seq);
  run(sql,j.seq,JSON.stringify(dc),id,d.section_seq,d.seq);
  run(sql,d.seq,JSON.stringify(jc),id,j.section_seq,temp);
  run('UPDATE pzw7_event_meta SET notes=? WHERE event_id=? AND notes=?',newNote,id,oldNote);
  db.exec('COMMIT');
 }catch(e){db.exec('ROLLBACK');throw e;}
}


// Add only the user-confirmed missing rank to an already imported championship.
function addMatuszewski2013(db,store){
 const id='archive-2013-05-04-zegrze-mk',mig=id+'-matuszewski-19-v1';
 const get=(q,...p)=>db.prepare(q).get(...p),all=(q,...p)=>db.prepare(q).all(...p),run=(q,...p)=>db.prepare(q).run(...p);
 const e=require('./archive-2022-2025-batch2.json').events.find(e=>e.id===id),r=e.sections[0].rows.find(r=>r.placing===19);
 const m=get('SELECT source_url,notes FROM pzw7_event_meta WHERE event_id=?',id);
 if(!m||m.source_url!==e.source_url)return;
 db.exec('BEGIN IMMEDIATE');
 try{
  if(get('SELECT id FROM pzw7_archive_migrations WHERE id=?',mig)){db.exec('COMMIT');return;}
  const ps=all('SELECT id FROM pzw7_players WHERE first_name=? AND last_name=?',r.first_name,r.last_name);
  if(ps.length!==1)throw Error('MATUSZEWSKI_2013_IDENTITY_CONFLICT');
  const pid=ps[0].id;
  const existing=get("SELECT placing FROM pzw7_player_results WHERE event_id=? AND player_id=? AND round_key='overall'",id,pid);
  if(existing){if(existing.placing!==19)throw Error('MATUSZEWSKI_2013_PLACE_CONFLICT');}
  else{
   const sr=all('SELECT seq,cells_json FROM pzw7_archive_section_rows WHERE event_id=? AND section_seq=0 ORDER BY seq',id);
   if(sr.length!==45||JSON.parse(sr[18].cells_json)[0]!=='20'||sr.some(x=>JSON.parse(x.cells_json)[0]==='19'))throw Error('MATUSZEWSKI_2013_SECTION_CONFLICT');
   for(const x of sr.slice(18).reverse())run('UPDATE pzw7_archive_section_rows SET seq=? WHERE event_id=? AND section_seq=0 AND seq=?',x.seq+1,id,x.seq);
   store.setResult({player_id:pid,event_id:id,round_key:'overall',placing:19,weight_g:null,source_ref:e.source_url,allowFractionalPlace:true});
   run("INSERT INTO pzw7_historical_result VALUES(?,?,'overall',?,NULL,NULL,?)",pid,id,r.source,r.note);
   run("INSERT INTO pzw7_archive_section_rows VALUES(?,0,18,?,'overall',?)",id,pid,JSON.stringify(r.cells));
  }
  run('UPDATE pzw7_event_meta SET notes=? WHERE event_id=? AND notes=?',e.note,id,"Wstępny odczyt klasyfikacji końcowej z dwustronicowego rękopisu (https://pzw7.ompzw.pl/files/filesfile/1/file-2460.pdf). Nazwiska dopasowano do archiwum; miejsca 19 i 39 seniorów wymagają identyfikacji. Punktacja i wyniki tur wymagają weryfikacji, nie uzupełniano ich zgadywanymi wartościami. Przynależność do GP niezweryfikowana.");
  run('INSERT INTO pzw7_archive_migrations(id) VALUES(?)',mig);db.exec('COMMIT');
 }catch(err){db.exec('ROLLBACK');throw err;}
}


function addSzolucha2013(db,store){
 const id='archive-2013-05-04-zegrze-mk',mig=id+'-szolucha-39-v1';
 const get=(q,...p)=>db.prepare(q).get(...p),all=(q,...p)=>db.prepare(q).all(...p),run=(q,...p)=>db.prepare(q).run(...p);
 const e=require('./archive-2022-2025-batch2.json').events.find(e=>e.id===id),r=e.sections[0].rows.find(r=>r.placing===39);
 const m=get('SELECT source_url FROM pzw7_event_meta WHERE event_id=?',id);
 if(!m||m.source_url!==e.source_url)return;
 db.exec('BEGIN IMMEDIATE');
 try{
  if(get('SELECT id FROM pzw7_archive_migrations WHERE id=?',mig)){db.exec('COMMIT');return;}
  const ps=all('SELECT id FROM pzw7_players WHERE first_name=? AND last_name=?',r.first_name,r.last_name);
  if(ps.length!==1)throw Error('SZOLUCHA_2013_IDENTITY_CONFLICT');
  const pid=ps[0].id;
  const existing=get("SELECT placing FROM pzw7_player_results WHERE event_id=? AND player_id=? AND round_key='overall'",id,pid);
  if(existing){if(existing.placing!==39)throw Error('SZOLUCHA_2013_PLACE_CONFLICT');}
  else{
   const sr=all('SELECT seq,cells_json FROM pzw7_archive_section_rows WHERE event_id=? AND section_seq=0 ORDER BY seq',id);
   if(sr.length!==46||JSON.parse(sr[38].cells_json)[0]!=='40'||sr.some(x=>JSON.parse(x.cells_json)[0]==='39'))throw Error('SZOLUCHA_2013_SECTION_CONFLICT');
   for(const x of sr.slice(38).reverse())run('UPDATE pzw7_archive_section_rows SET seq=? WHERE event_id=? AND section_seq=0 AND seq=?',x.seq+1,id,x.seq);
   store.setResult({player_id:pid,event_id:id,round_key:'overall',placing:39,weight_g:null,source_ref:e.source_url,allowFractionalPlace:true});
   run("INSERT INTO pzw7_historical_result VALUES(?,?,'overall',?,?,?,?)",pid,id,r.source,r.points,r.point_label,r.note);
   run("INSERT INTO pzw7_archive_section_rows VALUES(?,0,38,?,'overall',?)",id,pid,JSON.stringify(r.cells));
  }
  run('UPDATE pzw7_archive_sections SET label=? WHERE event_id=? AND seq=0 AND label=?',e.sections[0].label,id,'Seniorzy – odczyt miejsc (niepełny protokół)');
  run('UPDATE pzw7_event_meta SET notes=? WHERE event_id=? AND notes=?',e.note,id,"Wstępny odczyt klasyfikacji końcowej z dwustronicowego rękopisu (https://pzw7.ompzw.pl/files/filesfile/1/file-2460.pdf). Nazwiska dopasowano do archiwum; miejsce 19 seniorów potwierdzone przez użytkownika; miejsce 39 wymaga identyfikacji. Punktacja i wyniki tur wymagają weryfikacji, nie uzupełniano ich zgadywanymi wartościami. Przynależność do GP niezweryfikowana.");
  run('INSERT INTO pzw7_archive_migrations(id) VALUES(?)',mig);db.exec('COMMIT');
 }catch(err){db.exec('ROLLBACK');throw err;}
}

// Signed club protocol, file-2460.pdf, pp. 1–2. Rows follow official final order:
// seniors 1–47, then juniors 1–2. Triples of rounds are I, II, final, each
// with fish points, sector points, number of fish, longest fish (cm).
const zegrze2013Proof=[
  [[3000,1,8,60.0],[560,12,4,26.2],[3560,13,12,60.0]],
  [[650,19,3,31.4],[2440,2,4,77.2],[2440,21,7,77.2]],
  [[850,14,1,52.0],[830,8,5,32.9],[1680,22,6,52.0]],
  [[880,13,8,24.6],[780,9,4,28.1],[1660,22,12,28.1]],
  [[1590,4,6,54.1],[350,20,3,22.5],[1940,24,9,54.1]],
  [[1150,8,5,28.7],[480,16,4,25.2],[1630,24,9,28.7]],
  [[700,17,4,25.7],[880,7,6,26.2],[1580,24,10,26.2]],
  [[1340,7,8,32.8],[330,22,3,21.2],[1670,29,11,32.8]],
  [[670,18,5,23.4],[560,11,4,27.0],[1230,29,9,27.0]],
  [[490,25,3,26.2],[990,6,7,24.6],[1480,31,10,26.2]],
  [[260,32,2,24.5],[2460,1,16,33.7],[2720,33,18,33.7]],
  [[300,31,2,23.6],[1320,3,5,52.5],[1620,34,7,52.5]],
  [[1520,5,8,31.8],[200,30,2,21.8],[1720,35,10,31.8]],
  [[1130,9,7,27.2],[280,27,2,25.8],[1410,36,9,27.2]],
  [[550,21,3,25.1],[480,15,4,25.5],[1030,36,7,25.5]],
  [[200,34,2,21.7],[1000,5,8,26.6],[1200,39,10,26.6]],
  [[400,29,2,27.7],[570,10,5,23.1],[970,39,7,27.7]],
  [[930,12,5,27.4],[250,28,1,27.8],[1180,40,6,27.8]],
  [[2360,2,9,56.6],[90,40,1,19.6],[2450,42,10,56.6]],
  [[2310,3,6,62.5],[110,39,1,20.2],[2420,42,7,62.5]],
  [[1350,6,4,53.0],[150,36,1,22.3],[1500,42,5,53.0]],
  [[480,26,4,23.4],[470,17,3,25.4],[950,43,7,25.4]],
  [[530,22,3,29.6],[330,21,3,22.4],[860,43,6,29.6]],
  [[770,15,5,28.8],[240,29,2,23.9],[1010,44,7,28.8]],
  [[1010,11,5,32.1],[150,34,1,22.8],[1160,45,6,32.1]],
  [[110,42,1,20.1],[1230,4,4,50.6],[1340,46,5,50.6]],
  [[520,23,4,26.6],[300,24,2,23.8],[820,47,6,26.6]],
  [[520,24,4,25.2],[300,23,2,26.3],[820,47,6,26.3]],
  [[250,33,3,19.7],[520,14,2,35.1],[770,47,5,35.1]],
  [[440,27,2,33.2],[300,25,2,22.8],[740,52,4,33.2]],
  [[110,40,1,20.7],[540,13,4,23.8],[650,53,5,23.8]],
  [[170,36,1,23.5],[410,18,3,23.2],[580,54,4,23.5]],
  [[190,35,1,24.2],[370,19,3,26.2],[580,54,4,26.2]],
  [[1100,10,4,32.1],[0,48,0,0],[1100,58,4,32.1]],
  [[720,16,4,26.8],[0,48,0,0],[720,64,4,26.8]],
  [[400,28,2,29.2],[110,37,1,20.8],[510,65,3,29.2]],
  [[110,41,1,20.4],[290,26,3,21.1],[400,67,4,21.1]],
  [[590,20,3,27.2],[0,48,0,0],[590,68,3,27.2]],
  [[150,37,1,22.6],[190,32,1,24.8],[340,69,2,24.8]],
  [[380,30,2,28.1],[90,41,1,19.3],[470,71,3,28.1]],
  [[110,39,1,20.8],[170,33,1,23.3],[280,72,2,23.3]],
  [[150,38,1,22.4],[150,35,1,22.4],[300,73,2,22.4]],
  [[0,48,0,0],[200,31,2,21.2],[200,79,2,21.2]],
  [[0,48,0,0],[110,38,1,20.3],[110,86,1,20.3]],
  [[90,43,1,19.5],[0,48,0,0],[90,91,1,19.5]],
  [[70,44,1,18.1],[0,48,0,0],[70,92,1,18.1]],
  [[0,48,0,0],[0,48,0,0],[0,96,0,0]],
  [[440,1,2,26.8],[130,1,1,21.8],[570,2,3,26.8]],
  [[70,2,1,18.6],[0,2,0,0],[7,4,1,18.6]]
 ];

const zegrze2013Fields=['Zawodnik','Pkt za ryby','Pkt sektorowe','Ryby [szt.]','Najdłuższa ryba [cm]'];
const zegrze2013Cells=(name,[p,s,n,l],place)=>[String(place),name,String(p),String(s),String(n),l.toFixed(1).replace('.',',')];
function withZegrze2013Points(e){
 const final=[],rounds=[];
 for(const [g,[from,group]] of [[0,'Seniorzy'],[47,'Juniorzy']].entries()){
  const entries=e.sections[g].rows.map((r,j)=>({r,v:zegrze2013Proof[from+j]}));
  final.push({label:group+' – klasyfikacja końcowa',headers:['Miejsce',...zegrze2013Fields],
   rows:entries.map(({r,v})=>({...r,cells:zegrze2013Cells(r.source,v[2],r.placing)}))});
  for(const [t,roman] of ['I','II'].entries()){
   const sorted=[...entries].sort((a,b)=>a.v[t][1]-b.v[t][1]);
   rounds.push({label:group+' – Tura '+roman,headers:['Miejsce w turze',...zegrze2013Fields],
    rows:sorted.map(({r,v})=>({...r,placing:null,round_key:'T'+(t+1),cells:zegrze2013Cells(r.source,v[t],'—')}))});
  }
 }
 return {...e,sections:[...final,...rounds]};
}

function addZegrze2013Points(db,store,e){
 const id=e.id,migration=id+'-verified-fish-and-sector-points-v1';
 const pdf='https://ompzw.pl/files/filesfile/1/file-2460.pdf';
 const proof=zegrze2013Proof,projected=withZegrze2013Points(e).sections;
 const get=(q,...a)=>db.prepare(q).get(...a),all=(q,...a)=>db.prepare(q).all(...a),run=(q,...a)=>db.prepare(q).run(...a);
 const assert=require('node:assert/strict');
 db.exec('BEGIN IMMEDIATE');
 try{
  if(get('SELECT 1 FROM pzw7_archive_migrations WHERE id=?',migration)){db.exec('COMMIT');return;}
  const meta=get('SELECT source_url,gp FROM pzw7_event_meta WHERE event_id=?',id);
  if(!meta){db.exec('COMMIT');return;}
  assert.equal(meta.source_url,e.source_url);assert.equal(meta.gp,0);
  assert.equal(get('SELECT event_date FROM pzw7_player_events WHERE id=?',id).event_date,'2013-05-04');
  const sections=all('SELECT seq,label,headers_json FROM pzw7_archive_sections WHERE event_id=? ORDER BY seq',id);
  assert.deepEqual(sections.map(s=>[s.seq,s.label,s.headers_json]),e.sections.map((s,i)=>[i,s.label,JSON.stringify(s.headers)]));
  const rows=all(`SELECT a.player_id,a.section_seq,a.seq,a.cells_json,a.round_key,r.placing,r.weight_g,h.points,h.source_name
    FROM pzw7_archive_section_rows a JOIN pzw7_player_results r USING(event_id,player_id,round_key)
    JOIN pzw7_historical_result h USING(event_id,player_id,round_key)
    WHERE a.event_id=? ORDER BY a.section_seq,a.seq`,id);
  assert.equal(rows.length,49);assert.equal(proof.length,49);
  assert.equal(get('SELECT count(*) n FROM pzw7_player_results WHERE event_id=?',id).n,49);
  assert.equal(get('SELECT count(*) n FROM pzw7_result_detail WHERE event_id=?',id).n,0);
  const noteByIndex={1:'W finale wpisano 2440 pkt za ryby; suma dwóch tur to 3090 pkt.',32:'W finale wpisano 580 pkt za ryby; suma dwóch tur to 560 pkt.',48:'W finale wpisano 7 pkt za ryby; suma dwóch tur to 70 pkt.'};
  const source=i=>pdf+'#page='+(i<25?1:2);
  const fishLabel='Punkty za ryby';
  for(const [i,r] of rows.entries()){
   const j=i<47?0:1,k=i<47?i:i-47,f=e.sections[j].rows[k];
   assert.deepEqual([r.section_seq,r.seq,r.round_key,r.placing,r.source_name,r.cells_json,r.weight_g,r.points],
    [j,k,'overall',k+1,f.source,JSON.stringify(f.cells),null,f.points]);
   const [t1,t2,v]=proof[i];
   assert.equal(t1[1]+t2[1],v[1]);assert.equal(t1[2]+t2[2],v[2]);assert.equal(Math.max(t1[3],t2[3]),v[3]);
   assert.equal(t1[0]+t2[0]!==v[0],Object.hasOwn(noteByIndex,i));
   run("UPDATE pzw7_player_results SET source_ref=? WHERE event_id=? AND player_id=? AND round_key='overall'",source(i),id,r.player_id);
   run("UPDATE pzw7_historical_result SET points=?,point_label=?,note=? WHERE event_id=? AND player_id=? AND round_key='overall'",v[0],fishLabel,noteByIndex[i]||'',id,r.player_id);
   run("INSERT INTO pzw7_result_detail(player_id,event_id,round_key,station,sector_points) VALUES(?,?,'overall','',?)",r.player_id,id,v[1]);
   run('UPDATE pzw7_archive_section_rows SET cells_json=? WHERE event_id=? AND section_seq=? AND seq=?',JSON.stringify(projected[j].rows[k].cells),id,j,k);
  }
  for(const [g,[from,to,group]] of [[0,47,'Seniorzy'],[47,49,'Juniorzy']].entries()){
   run('UPDATE pzw7_archive_sections SET label=?,headers_json=? WHERE event_id=? AND seq=?',projected[g].label,JSON.stringify(projected[g].headers),id,g);
   const participants=rows.slice(from,to).map((r,k)=>({r,i:from+k}));
   for(const [t,roman] of ['I','II'].entries()){
    const s=2+g*2+t,key='T'+(t+1);
    run('INSERT INTO pzw7_archive_sections VALUES(?,?,?,?)',id,s,projected[s].label,JSON.stringify(projected[s].headers));
    const sorted=[...participants].sort((a,b)=>proof[a.i][t][1]-proof[b.i][t][1]);
    for(const [j,{r,i}] of sorted.entries()){
     const v=proof[i][t];
     store.setResult({player_id:r.player_id,event_id:id,round_key:key,placing:null,weight_g:null,source_ref:source(i)});
     run('INSERT INTO pzw7_historical_result VALUES(?,?,?,?,?,?,?)',r.player_id,id,key,r.source_name,v[0],fishLabel,'Protokół podaje punkty sektorowe, ale nie odrębne miejsce w turze.');
     run("INSERT INTO pzw7_result_detail(player_id,event_id,round_key,station,sector_points) VALUES(?,?,?,'',?)",r.player_id,id,key,v[1]);
     run('INSERT INTO pzw7_archive_section_rows VALUES(?,?,?,?,?,?)',id,s,j,r.player_id,key,JSON.stringify(projected[s].rows[j].cells));
    }
   }
  }
  assert.equal(get('SELECT count(*) n FROM pzw7_player_results WHERE event_id=?',id).n,147);
  run('UPDATE pzw7_event_meta SET notes=? WHERE event_id=?',
    '47 seniorów i 2 juniorów. Protokół podaje punkty za ryby, punkty sektorowe, liczbę i długość ryb, bez wag i bez odrębnych miejsc w turach. W finale zachowano zapis z protokołu, także w trzech przypadkach, gdzie punkty za ryby nie sumują się z tur: Sebastian Skwarski (2440 zamiast sumy 3090), Wiktor Korniluk (580 zamiast 560) i Eryk Szczęsny (7 zamiast 70).',id);
  run('INSERT INTO pzw7_archive_migrations(id) VALUES(?)',migration);
  db.exec('COMMIT');
 }catch(err){db.exec('ROLLBACK');throw err;}
}

// Extend the organizer's 2019 protocol in-place on databases that already have
// the earlier one-row extract. Keep the existing event and participant IDs.
function completeDarlowo2019(db,store,e){
 const get=(q,...a)=>db.prepare(q).get(...a),all=(q,...a)=>db.prepare(q).all(...a),run=(q,...a)=>db.prepare(q).run(...a);
 const id=e.id,mig=id+'-complete-protocol-v1',legacy='https://ompzw.pl/files/filesfile/1/file-5127.pdf#page=5';
 db.exec('BEGIN IMMEDIATE');
 try{
  const meta=get('SELECT * FROM pzw7_event_meta WHERE event_id=?',id);
  if(!meta||meta.source_url===e.source_url||get('SELECT 1 FROM pzw7_archive_migrations WHERE id=?',mig)){db.exec('COMMIT');return;}
  if(meta.source_url!==legacy||meta.gp!==0)throw Error('DARLOWO_2019_SOURCE_CONFLICT');
  const tables=all('SELECT * FROM pzw7_archive_sections WHERE event_id=?',id);
  const old=all(`SELECT s.player_id,s.round_key,s.cells_json,p.first_name,p.last_name,r.placing,r.weight_g,h.points
   FROM pzw7_archive_section_rows s JOIN pzw7_players p ON p.id=s.player_id
   JOIN pzw7_player_results r USING(player_id,event_id,round_key)
   JOIN pzw7_historical_result h USING(player_id,event_id,round_key) WHERE s.event_id=?`,id);
  if(tables.length!==1||tables[0].seq!==0||JSON.stringify(JSON.parse(tables[0].headers_json))!=='["Miejsce","Zawodnik","Uwagi"]'||old.length!==1||old[0].placing!==8||old[0].first_name!=='Marcin'||old[0].last_name!=='Seń'||old[0].round_key!=='overall'||old[0].weight_g!==null||old[0].points!==null||get('SELECT count(*) n FROM pzw7_player_results WHERE event_id=?',id).n!==1)throw Error('DARLOWO_2019_RESULT_CONFLICT');
  for(const [i,t] of e.sections.entries()){
   if(i===0)run('UPDATE pzw7_archive_sections SET label=?,headers_json=? WHERE event_id=? AND seq=0',t.label,JSON.stringify(t.headers),id);
   else run('INSERT INTO pzw7_archive_sections VALUES(?,?,?,?)',id,i,t.label,JSON.stringify(t.headers));
   for(const [j,r] of t.rows.entries()){
    const players=all('SELECT id FROM pzw7_players WHERE first_name=? AND last_name=?',r.first_name,r.last_name);
    if(players.length!==1||r.cells.length!==t.headers.length)throw Error('DARLOWO_2019_IDENTITY_CONFLICT');
    const pid=players[0].id;
    if(i===0&&j===0){
     if(pid!==old[0].player_id||r.placing!==8||r.cells.at(-1)!==JSON.parse(old[0].cells_json).at(-1))throw Error('DARLOWO_2019_RESULT_CONFLICT');
     run('UPDATE pzw7_historical_result SET points=?,point_label=?,note=? WHERE player_id=? AND event_id=? AND round_key=?',r.points,r.point_label,r.note,pid,id,r.round_key);
     run('UPDATE pzw7_archive_section_rows SET cells_json=? WHERE event_id=? AND section_seq=0 AND seq=0',JSON.stringify(r.cells),id);
    }else{
     store.setResult({player_id:pid,event_id:id,round_key:r.round_key,placing:r.placing,weight_g:r.weight_g,source_ref:e.source_url});
     run('INSERT INTO pzw7_historical_result VALUES(?,?,?,?,?,?,?)',pid,id,r.round_key,r.source,r.points,r.point_label,r.note);
    run('INSERT INTO pzw7_archive_section_rows VALUES(?,?,?,?,?,?)',id,i,j,pid,r.round_key,JSON.stringify(r.cells));
    }
   }
  }
  run('UPDATE pzw7_event_meta SET source_url=?,notes=? WHERE event_id=?',e.source_url,e.note,id);
  run('INSERT INTO pzw7_archive_migrations(id) VALUES(?)',mig);
  db.exec('COMMIT');
 }catch(e){db.exec('ROLLBACK');if(!/^DARLOWO_2019_/.test(e.message))throw e;return e.message;}
}

// Confirmed by the club administrator on 2026-12-14. Keep the original
// protocol spelling in source and cells. No GP recalculation.
const confirmedNames={
 '2011-05-28-okreg-eliminacje-spinning':[[1,'Artur Prokopowicz','Pokropowicz Artur','overall',12,null,0,'ryby',['12','Artur Pokropowicz','Koło 7 Warszawa Ochota','I','—','0','—','0']]],
 '2011-05-29-okreg-eliminacje-spinning':[[1,'Artur Prokopowicz','Pokropowicz Artur','overall',11,null,0,'ryby',['11','Artur Pokropowicz','Koło 7 Warszawa Ochota','I','—','0','—','0']]],
 '2011-06-18-zegrze-okreg-spinning':[[4,'Artur Prokopowicz','POKROPOWICZ Artur','overall',11,null,70,'ryby',['11','Artur Pokropowicz','I','1','18,5','70']]],
 '2011-03-26-baltyk-okreg-morskie-mo':[
  [1,'Andrzej Soszka','Soska Andrzej','T1',55,null,0,'ryby',['55','Andrzej Soska','Koło nr 7','0','0','0','0','13']],
  [2,'Andrzej Soszka','Soska Andrzej','T2',38,null,52,'ryby',['38','Andrzej Soska','Koło nr 7','1','42','41,4','52','11']]],
 '2014-04-12-okreg-wykrot-splawik':[[0,'Piotr Zimniewicz','Piotr Ziemniewicz','T2',5,null,null,null,['5','Piotr Ziemniewicz','C','—']]],
 '2016-09-24-okreg-darlowko-morskie-gpx':[[3,'Zenon Walecki','Walewski Zenek','T2',3,null,null,null,['3','Walewski Zenek']]],
 '2018-03-03-okreg-podlodowe':[
  [0,'Jan Frąckiewicz','FRONCKIEWICZ Jan','overall',76,35,48.5,'suma',['76','Jan Fronckiewicz','Koło 7 Warszawa Ochota Id','C / C','35','48,5']],
  [1,'Jan Frąckiewicz','FRONCKIEWICZ Jan','T1',69,35,23,'sektor',['69','Jan Fronckiewicz','Koło 7 Warszawa Ochota Id','C','35','23,0']],
  [2,'Jan Frąckiewicz','FRONCKIEWICZ Jan','T2',null,null,25.5,'sektor',['NK','Jan Fronckiewicz','Koło 7 Warszawa Ochota Id','C','—','25,5']]],
 '2023-10-15-okreg-mucha':[
  [0,'Uladzimir Leuchyk','Leuchik Uladimir','overall',2,null,4390,'ryby',['2','Uladimir Leuchik','K-7/1','4','34,0','4 390','2']],
  [1,'Uladzimir Leuchyk','Leuchik Uladimir','T1',1,null,2210,'ryby',['1','Uladimir Leuchik','K-7/1','B','2','34,0','2 210']],
  [2,'Uladzimir Leuchyk','Leuchik Uladimir','T2',1,null,2180,'ryby',['1','Uladimir Leuchik','K-7/1','A','2','32,8','2 180']]],
 '2023-11-10-okreg-mucha':[
  [0,'Uladzimir Leuchyk','Leuchik Uladimir','overall',2,null,14460,'ryby',['2','Uladimir Leuchik','K-7/1','12','39,7','14 460','3']],
  [1,'Uladzimir Leuchyk','Leuchik Uladimir','T1',2,null,4750,'ryby',['2','Uladimir Leuchik','K-7/1','A','4','38,6','4 750']],
  [2,'Uladzimir Leuchyk','Leuchik Uladimir','T2',1,null,9710,'ryby',['1','Uladimir Leuchik','K-7/1','B','8','39,7','9 710']]],
 '2025-05-11-okreg-mucha':[[0,'Andrei Anpilau','Anppilau Andrei','overall',null,null,0,'ryby',['NK','Andrei Anppilau','ind','A','0','0,0','0','14']]],
 '2025-06-19-okreg-mucha':[
  [0,'Andrei Anpilau','Anpilau Andrei','overall',8,null,5730,'ryby',['8','Andrei Anpilau','K-7/2','6','33,0','5 730','8']],
  [1,'Andrei Anpilau','Anpilau Andrei','T1',2,null,1970,'ryby',['2','Andrei Anpilau','K-7/2','C','2','30,0','1 970']],
  [2,'Andrei Anpilau','Anpilau Andrei','T2',4,null,1090,'ryby',['4','Andrei Anpilau','K-7/2','A','1','33,0','1 090']],
  [3,'Andrei Anpilau','Anpilau Andrei','T3',2,null,2670,'ryby',['2','Andrei Anpilau','K-7/2','B','3','26,3','2 670']]],
 '2025-09-07-okreg-mucha':[[0,'Andrei Anpilau','Anpilau Andrei','overall',9,null,20,'ryby',['9','Andrei Anpilau','K-7/2','A','2','0,0','20','9']]],
 '2025-09-21-okreg-mucha':[[0,'Andrei Anpilau','Anpilau Andrei','overall',4,null,830,'ryby',['4','Andrei Anpilau','ind','A','9','28,4','830','4']]],
 '2025-10-19-okreg-mucha':[[0,'Andrei Anpilau','Anpilau Andrei','overall',null,null,0,'ryby',['NK','Andrei Anpilau','K-7/3','A','0','0,0','0','10']]],
 '2025-11-08-okreg-mucha':[
  [0,'Andrei Anpilau','Andrei Anpilau','overall',6,null,8110,'ryby',['6','Andrei Anpilau','K-7/3','7','43,0','8 110','10']],
  [1,'Andrei Anpilau','Andrei Anpilau','T1',1,null,8110,'ryby',['1','Andrei Anpilau','K-7/3','B','7','43,0','8 110']],
  [2,'Andrei Anpilau','Andrei Anpilau','T2',9,null,0,'ryby',['9','Andrei Anpilau','K-7/3','A','0','0,0','0']]]
};
const confirmedRows=e=>confirmedNames[e.id.slice('archive-'.length)]||[];
function sectionsWithConfirmedNames(e){
 if(e.completedMarineProtocol||e.completedDistrictFloatProtocol)return e.sections;
 return e.sections.map((s,i)=>({...s,rows:[...s.rows,...confirmedRows(e).filter(x=>x[0]===i).map(x=>({cells:x[8],placing:x[4]}))]}));
}

const confirmedNotes=notes=>notes.replace(/ (?:Jeden zapis nazwiska juniora|Dwa wpisy z odmienną pisownią nazwiska w arkuszach tur|Pozycję z wariantem nazwiska w relacji|Wpis z odmienną pisownią nazwiska w relacji|Jeden zapis nazwiska|Jeden wariant nazwiska|Wpis z inną pisownią nazwiska|Wpis juniora z inną pisownią nazwiska)[^.]*pozostawiono do weryfikacji[^.]*\./g,'')+' Uzupełniono wpis zawodnika po potwierdzeniu pisowni nazwiska.';
function addConfirmedNameResults(db,store,e){
 const patch=confirmedRows(e);if(!patch.length)return;
 const assert=require('node:assert/strict');
 const get=(q,...a)=>db.prepare(q).get(...a),all=(q,...a)=>db.prepare(q).all(...a),run=(q,...a)=>db.prepare(q).run(...a);
 const id=e.id,mig=id+'-confirmed-names-20261214-v1';
 db.exec('BEGIN IMMEDIATE');
 try{
  if(get('SELECT 1 FROM pzw7_archive_migrations WHERE id=?',mig)){db.exec('COMMIT');return 'installed';}
  const meta=get('SELECT * FROM pzw7_event_meta WHERE event_id=?',id);
  if(!meta||meta.source_url!==e.source_url||meta.gp!==0)throw Error('confirmed-name-source-conflict');
  for(const i of new Set(patch.map(r=>r[0]))){
   const t=e.sections[i],live=get('SELECT * FROM pzw7_archive_sections WHERE event_id=? AND seq=?',id,i);
   if(!live||live.label!==t.label||live.headers_json!==JSON.stringify(t.headers))throw Error('confirmed-name-section-conflict');
   const old=all('SELECT seq,cells_json FROM pzw7_archive_section_rows WHERE event_id=? AND section_seq=? ORDER BY seq',id,i);
   if(old.length!==t.rows.length||old.some((r,j)=>r.seq!==j||r.cells_json!==JSON.stringify(t.rows[j].cells)))throw Error('confirmed-name-section-conflict');
   let seq=old.length;
   for(const [,name,source,round,placing,weight,points,unit,cells] of patch.filter(r=>r[0]===i)){
    const [first,last]=name.split(' '),p=all('SELECT id FROM pzw7_players WHERE first_name=? AND last_name=?',first,last);
    if(p.length!==1||get('SELECT 1 FROM pzw7_player_results WHERE player_id=? AND event_id=? AND round_key=?',p[0].id,id,round))throw Error('confirmed-name-result-conflict');
    assert.equal(cells.length,t.headers.length);
    const pid=p[0].id,label={ryby:'Punkty za ryby',suma:'Suma punktów sektorowych',sektor:'Punkty sektorowe'}[unit]??null;
    store.setResult({player_id:pid,event_id:id,round_key:round,placing,weight_g:weight,source_ref:e.source_url,allowFractionalPlace:true});
    run('INSERT INTO pzw7_historical_result VALUES(?,?,?,?,?,?,?)',pid,id,round,source,points,label,'');
    run('INSERT INTO pzw7_archive_section_rows VALUES(?,?,?,?,?,?)',id,i,seq++,pid,round,JSON.stringify(cells));
   }
  }
  if(meta.notes===e.note){
   run('UPDATE pzw7_event_meta SET notes=? WHERE event_id=?',confirmedNotes(meta.notes),id);
  }
  run('INSERT INTO pzw7_archive_migrations(id) VALUES(?)',mig);db.exec('COMMIT');return 'installed';
 }catch(err){
  db.exec('ROLLBACK');if(/^confirmed-name-/.test(err.message))return err.message;throw err;
 }
}

const {wladyslawowo2013:marine2013,wladyslawowo2013Verified}=require('./archive-2026-om-team.json');
const verifiedMarine2013={
 ...marine2013,event_date:wladyslawowo2013Verified.event_date,note:wladyslawowo2013Verified.note,
 open_sections:[...wladyslawowo2013Verified.team_rounds,...marine2013.open_sections],
 sections:marine2013.sections.map((s,i)=>{
  if(i===0)return s;
  return {...s,label:`Tura ${i} – klasyfikacja indywidualna`,
   headers:['Miejsce',...s.headers.slice(1,4),'Stanowisko','Miejsce w sektorze',...s.headers.slice(4)],
   rows:s.rows.map(r=>{
    const [placing,station,sector_points]=wladyslawowo2013Verified.rounds[r.round_key][r.source];
    return {...r,placing,station:String(station),sector_points,cells:[String(placing),...r.cells.slice(1,4),String(station),String(sector_points),...r.cells.slice(4)]};
   }).sort((a,b)=>a.placing-b.placing)};
 })
};
function applyVerifiedMarine2013(db,e){
 const id=marine2013.id,mig=id+'-verified-rounds-and-date-v1';
 const get=(q,...a)=>db.prepare(q).get(...a),all=(q,...a)=>db.prepare(q).all(...a),run=(q,...a)=>db.prepare(q).run(...a);
 db.exec('BEGIN IMMEDIATE');
 try{
  if(get('SELECT 1 FROM pzw7_archive_migrations WHERE id=?',mig)){db.exec('COMMIT');return 'installed';}
  const head=get('SELECT e.event_date,m.source_url,m.notes FROM pzw7_player_events e JOIN pzw7_event_meta m ON m.event_id=e.id WHERE e.id=?',id);
  if(!head||head.event_date!==e.event_date||head.source_url!==marine2013.source_url||head.notes!==marine2013.note||
     get('SELECT 1 FROM pzw7_player_events WHERE id<>? AND event_date=? AND discipline=?',id,verifiedMarine2013.event_date,e.discipline))
   throw Error('marine-2013-rounds-event-conflict');
  for(const [i,s] of marine2013.sections.entries()){
   const q=get('SELECT label,headers_json FROM pzw7_archive_sections WHERE event_id=? AND seq=?',id,i);
   const rows=all(`SELECT a.player_id,a.seq,a.cells_json,a.round_key,p.first_name,p.last_name,r.placing,r.weight_g,h.points,h.source_name
    FROM pzw7_archive_section_rows a JOIN pzw7_players p ON p.id=a.player_id
    JOIN pzw7_player_results r USING(event_id,player_id,round_key)
    JOIN pzw7_historical_result h USING(event_id,player_id,round_key)
    WHERE a.event_id=? AND a.section_seq=? ORDER BY a.seq`,id,i);
   if(!q||q.label!==s.label||q.headers_json!==JSON.stringify(s.headers)||rows.length!==s.rows.length||
      !rows.every((r,j)=>{const a=s.rows[j];return r.seq===j&&r.cells_json===JSON.stringify(a.cells)&&r.round_key===a.round_key&&
       r.first_name===a.first_name&&r.last_name===a.last_name&&r.placing===a.placing&&r.weight_g===a.weight_g&&r.points===a.points;}))
    throw Error('marine-2013-rounds-result-conflict');
   if(i===0)continue; // Retain every existing final row.
   const replacement=verifiedMarine2013.sections[i];
   run('UPDATE pzw7_archive_sections SET label=?,headers_json=? WHERE event_id=? AND seq=?',replacement.label,JSON.stringify(replacement.headers),id,i);
   run('DELETE FROM pzw7_archive_section_rows WHERE event_id=? AND section_seq=?',id,i);
   for(const [j,newrow] of replacement.rows.entries()){
    const r=rows.find(x=>x.first_name===newrow.first_name&&x.last_name===newrow.last_name);
    if(!r||newrow.sector_points!==r.placing||
     run('UPDATE pzw7_player_results SET placing=? WHERE event_id=? AND player_id=? AND round_key=? AND placing=?',newrow.placing,id,r.player_id,r.round_key,r.placing).changes!==1)
     throw Error('marine-2013-rounds-place-conflict');
    const d=get('SELECT station,sector_points FROM pzw7_result_detail WHERE event_id=? AND round_key=? AND player_id=?',id,r.round_key,r.player_id);
    if(d&&(d.station&&d.station!==newrow.station||d.sector_points!=null&&d.sector_points!==newrow.sector_points))
     throw Error('marine-2013-rounds-detail-conflict');
    run(`INSERT INTO pzw7_result_detail(player_id,event_id,round_key,station,sector_points) VALUES(?,?,?,?,?)
      ON CONFLICT(player_id,event_id,round_key) DO UPDATE SET station=excluded.station,sector_points=excluded.sector_points`,
     r.player_id,id,r.round_key,newrow.station,newrow.sector_points);
    run('INSERT INTO pzw7_archive_section_rows VALUES(?,?,?,?,?,?)',id,i,j,r.player_id,r.round_key,JSON.stringify(newrow.cells));
   }
  }
  run('UPDATE pzw7_player_events SET event_date=? WHERE id=?',verifiedMarine2013.event_date,id);
  run('UPDATE pzw7_event_meta SET notes=? WHERE event_id=?',verifiedMarine2013.note,id);
  run('INSERT INTO pzw7_archive_migrations(id) VALUES(?)',mig);
  db.exec('COMMIT');return 'installed';
 }catch(err){
  db.exec('ROLLBACK');if(err.message.startsWith('marine-2013-rounds-'))return err.message;throw err;
 }
}
const marine2013Migration='archive-2013-marine-wladyslawowo-protocol-v1';
const darlowo2016=require('./archive-2026-om-team.json').darlowo2016;
const darlowek2015=require('./archive-2026-om-team.json').darlowek2015;
const wladyslawowo2015=require('./archive-2026-om-team.json').wladyslawowo2015;
const darlowo2016autumn=require('./archive-2026-om-team.json').darlowo2016autumn;
const zegrze2018october=require('./archive-2026-om-team.json').zegrze2018october;
const iceSeason2018=require('./archive-2018-okreg-podlodowe-season.json');
const iceSeason2012=require('./archive-2011-2013-okreg-podlodowe.json');
const districtFloatProtocols=require('./archive-2014-2015-okreg-splawik-protocols.json');
const earlyDistrictFloat=require('./archive-2011-2013-okreg-splawik.json');
const districtFloatIndividuals={...districtFloatProtocols.individual,...earlyDistrictFloat.individual};
const districtYouth2023to2025=require('./archive-2023-2025-okreg-szkolki.json');
const districtSupplementalTeamProjections={...districtYouth2023to2025.teams,...require('./archive-2013-okreg-morskie-teams.json'),...earlyDistrictFloat.teams,...districtFloatProtocols.teams,...require('./archive-2026-okreg-szkolki-team.json'),...require('./archive-2019-2024-okreg-muchowe-teams.json'),...require('./archive-2022-okreg-feeder-teams.json')};
const districtSpinningProjections={...require('./archive-2015-okreg-spinning-teams.json'),...require('./archive-2012-2013-okreg-spinning-teams.json'),...require('./archive-2014-okreg-spinning-teams.json'),...require('./archive-2016-okreg-spinning-teams.json'),...require('./archive-2017-2021-okreg-spinning-teams.json')};
const districtIceTeamProjections={...iceSeason2012.teamProjections,...require('./archive-2014-2017-okreg-podlodowe-teams.json'),...iceSeason2018.teamProjections};
const qualifiers2016=require('./archive-national-spinning-2016-qualifier-completions.json').events;
const qualifiers2017=require('./archive-national-spinning-2017-qualifier-completions.json').events;
// Each pair gives the number recorded and the PDF page of the round classification.
const qualifierFishCounts={
  "archive-2016-05-06-national-spinning-eliminacje": {
    "Remigiusz Tyszkiewicz": [[6, 3], [8, 9]],
    "Jan Frąckiewicz": [[3, 3], [5, 10]],
    "Paweł Kucharczuk": [[3, 3], [4, 10]],
    "Adam Dąbrowski": [[5, 3], [1, 10]]
  },
  "archive-2016-06-10-national-spinning-eliminacje": {
    "Paweł Kucharczuk": [[2, 4], [1, 10]],
    "Jan Frąckiewicz": [[1, 4], [1, 10]],
    "Remigiusz Tyszkiewicz": [[0, 4], [0, 10]],
    "Adam Dąbrowski": [[0, 5], [0, 10]]
  },
  "archive-2016-10-01-national-spinning-eliminacje": {
    "Paweł Kucharczuk": [[2, 3], [1, 7]],
    "Jan Frąckiewicz": [[0, 3], [0, 7]]
  },
  "archive-2017-05-19-national-spinning-eliminacje": {
    "Adam Dąbrowski": [[5, 3], [5, 8]],
    "Remigiusz Tyszkiewicz": [[1, 3], [0, 8]],
    "Jan Frąckiewicz": [[0, 4], [0, 9]]
  },
  "archive-2017-06-09-national-spinning-eliminacje": {
    "Jan Frąckiewicz": [[2, 3], [2, 8]],
    "Adam Dąbrowski": [[1, 3], [1, 8]],
    "Remigiusz Tyszkiewicz": [[0, 4], [1, 8]]
  },
  "archive-2017-09-30-national-spinning-eliminacje": {
    "Jan Frąckiewicz": [[10, 3], [11, 7]],
    "Adam Dąbrowski": [[8, 3], [10, 7]]
  }
};
function withQualifierFishCounts(event){
 const proof=qualifierFishCounts[event.id];
 if(!proof)return event;
 const assert=require('node:assert/strict');
 assert.equal(event.sections.length,3,event.id);
 const pages=Array.from(new Set(Object.values(proof).flatMap(rounds=>rounds.map(([,page])=>page)))).sort((a,b)=>a-b);
 return {...event,note:event.note+' Liczba ryb pochodzi z protokołów tur (str. '+pages.join(', ')+'); w finale podano sumę obu tur. NK oznacza brak klasyfikacji, również przy potwierdzonych zerach.',
  sections:event.sections.map((s,i)=>({
   ...s,headers:[...s.headers,'Ryby [szt.]'],
   rows:s.rows.map(r=>{
    const rounds=proof[r.first_name+' '+r.last_name];
    assert.equal(r.round_key,i===0?'overall':'T'+i,event.id);
    assert(rounds?.length===2&&rounds.every(([n,page])=>Number.isInteger(n)&&n>=0&&Number.isInteger(page)&&page>0),event.id+' '+r.source);
    const count=i===0?rounds[0][0]+rounds[1][0]:rounds[i-1][0];
    assert.equal(count===0,r.points===0,event.id+' '+r.source);
    return {...r,cells:[...r.cells,String(count)]};
   })
  }))
 };
}

const fullMiodunski24=require('./archive-2024-2025-lasomin-miodunski.json').miodunski;
const san24Completion=require('./archive-2024-2025-klub-mucha-spinning.json').san24Completion;
const jeruzalMarch23Completion=require('./archive-2024-2025-klub-mucha-spinning.json').jeruzalMarch23Completion;
const grebow21Full=require('./archive-2024-2025-klub-mucha-spinning.json').grebow21Full;
const serock21Full=require('./archive-2024-2025-klub-mucha-spinning.json').serock21Full;
const grebow19Full=require('./archive-2024-2025-klub-mucha-spinning.json').grebow19Full;
const flyDistrict23Completions=require('./archive-2024-2025-klub-mucha-spinning.json').flyDistrict23Completions;
function completeMarineProtocol(db,store,e,protocol,expectedRows,migrationSuffix='-complete-protocol-v1'){
 const assert=require('node:assert/strict');
 const {id}=protocol, migration=id+migrationSuffix,legacy=e.sections;
 const sameExistingProfile=(actual,expected)=>
  actual.first_name===expected.first_name&&actual.last_name===expected.last_name||
  protocol.verifiedExistingProfileAliases?.some(x=>x.first_name===expected.first_name&&x.last_name===expected.last_name&&
    x.canonical_first_name===actual.first_name&&x.canonical_last_name===actual.last_name);
 const patch=confirmedRows(e);
 if(patch.length&&addConfirmedNameResults(db,store,e)!=='installed')return 'marine-protocol-confirmed-conflict';
 const expected=legacy.flatMap((t,i)=>[...t.rows,...patch.filter(x=>x[0]===i).map(([,name,source,round_key,placing,weight_g,points,unit,cells])=>{
  const [first_name,last_name]=name.split(' ');const point_label={ryby:'Punkty za ryby',suma:'Suma punktów sektorowych',sektor:'Punkty sektorowe'}[unit]??null;
  return {first_name,last_name,source,round_key,placing,weight_g,points,point_label,cells,note:''};
 })].map((r,j)=>({r,i,j})));
 const get=(q,...a)=>db.prepare(q).get(...a),all=(q,...a)=>db.prepare(q).all(...a),run=(q,...a)=>db.prepare(q).run(...a);
 db.exec('BEGIN IMMEDIATE');
 try {
  if(get('SELECT 1 FROM pzw7_archive_migrations WHERE id=?',migration)){db.exec('COMMIT');return 'installed';}
  const meta=get('SELECT * FROM pzw7_event_meta WHERE event_id=?',id);
  const event=get('SELECT * FROM pzw7_player_events WHERE id=?',id);
  const headings=all('SELECT * FROM pzw7_archive_sections WHERE event_id=? ORDER BY seq',id);
  const prior=all(`SELECT s.player_id,s.round_key,s.section_seq,s.seq,s.cells_json,p.first_name,p.last_name,r.placing,r.weight_g,r.source_ref,
   h.source_name,h.points,h.point_label,h.note FROM pzw7_archive_section_rows s JOIN pzw7_players p ON p.id=s.player_id
   JOIN pzw7_player_results r USING(player_id,event_id,round_key) JOIN pzw7_historical_result h USING(player_id,event_id,round_key)
   WHERE s.event_id=? ORDER BY s.section_seq,s.seq`,id);
  if(!meta||meta.source_url!==e.source_url||meta.notes!==(patch.length?confirmedNotes(e.note):e.note)||meta.gp!==0||event?.event_date!==e.event_date||headings.length!==legacy.length||
   !headings.every((x,i)=>x.seq===i&&x.label===legacy[i].label&&x.headers_json===JSON.stringify(legacy[i].headers))||
   prior.length!==expected.length||get('SELECT count(*) n FROM pzw7_player_results WHERE event_id=?',id).n!==prior.length||
   !prior.every((r,i)=>{
    const {r:l,i:section,j:seq}=expected[i];return r.section_seq===section&&r.seq===seq&&r.cells_json===JSON.stringify(l.cells)&&r.source_ref===e.source_url&&
    sameExistingProfile(r,l)&&r.round_key===l.round_key&&r.placing===l.placing&&r.weight_g===l.weight_g&&
    r.points===l.points&&r.point_label===l.point_label&&r.note===l.note&&r.source_name===l.source;
   }))throw Error('marine-protocol-legacy-conflict');
  if(protocol.adoptSourceVenue===true&&meta.venue!==e.venue)throw Error('marine-protocol-venue-conflict');
  run('DELETE FROM pzw7_archive_section_rows WHERE event_id=?',id);
  run('DELETE FROM pzw7_archive_sections WHERE event_id=?',id);
  for(const [i,t] of protocol.sections.entries()){
   run('INSERT INTO pzw7_archive_sections VALUES(?,?,?,?)',id,i,t.label,JSON.stringify(t.headers));
   for(const [j,r] of t.rows.entries()){
    const preserved=prior.find(x=>x.round_key===r.round_key&&sameExistingProfile(x,r));
    const players=preserved?[{id:preserved.player_id}]:all('SELECT id FROM pzw7_players WHERE first_name=? AND last_name=?',r.first_name,r.last_name);
    // Only a named, documented archival competitor may receive a new unlinked
    // historical card; an existing name variant must still be reviewed.
    if(!players.length&&protocol.verifiedNewProfiles?.some(([first,last])=>first===r.first_name&&last===r.last_name)&&
       !all('SELECT 1 FROM pzw7_players WHERE last_name=? COLLATE NOCASE',r.last_name).length){
      players.push(store.addPlayer({first_name:r.first_name,last_name:r.last_name,historical:true}));
    }
    if(players.length!==1||r.cells.length!==t.headers.length)throw Error('marine-protocol-player-or-row-conflict');
    const pid=players[0].id;
    const existing=prior.find(x=>x.player_id===pid&&x.round_key===r.round_key);
    if(existing){
     const fillKnownPlace=existing.placing===null&&Number.isInteger(r.placing)&&r.placing>0&&(
      protocol.allowVerifiedRoundPlaces===true&&/^T[12]$/.test(r.round_key)||
      protocol.allowVerifiedOverallPlace===true&&r.round_key==='overall');
     const canFill=protocol.fillVerifiedStatistics===true&&existing.weight_g===null&&existing.points===null&&(Number.isFinite(r.weight_g)||(protocol.fillVerifiedFishPointsWithoutWeight===true&&r.weight_g===null))&&Number.isFinite(r.points);
     const correctPrintedPlace=protocol.verifiedRoundPlacementCorrections?.some(c=>c.round_key===r.round_key&&/^T[1-9]$/.test(r.round_key)&&c.first_name===r.first_name&&c.last_name===r.last_name&&
       Number.isInteger(c.verified)&&c.verified>0&&c.verified===r.placing&&c.previous===existing.placing);
     // A printed interim table is not the final. Accept a different final only when the
     // exact former values and independently sourced final values match this row's proof.
     const correctPrintedOverall=r.round_key==='overall'&&protocol.verifiedOverallCorrections?.some(c=>
      c.first_name===r.first_name&&c.last_name===r.last_name&&c.previous_placing===existing.placing&&c.previous_points===existing.points&&
      c.verified_placing===r.placing&&c.verified_points===r.points&&Number.isFinite(r.points)&&
      (r.placing===null||Number.isInteger(r.placing)&&r.placing>0)&&r.source_ref===c.source_ref&&
      typeof c.source_ref==='string'&&c.source_ref.startsWith(protocol.source_url+'#page=')&&
      r.point_label===existing.point_label&&r.weight_g===existing.weight_g);
     if((existing.placing!==r.placing&&!fillKnownPlace&&!correctPrintedPlace&&!correctPrintedOverall)||(!canFill&&existing.weight_g!==r.weight_g)||
      (existing.points!==null&&existing.points!==r.points&&!correctPrintedOverall))throw Error('marine-protocol-source-conflict');
     if(correctPrintedOverall){
      if(run('UPDATE pzw7_player_results SET placing=? WHERE event_id=? AND player_id=? AND round_key=? AND placing IS ?',
       r.placing,id,pid,r.round_key,existing.placing).changes!==1||
       run('UPDATE pzw7_historical_result SET points=? WHERE event_id=? AND player_id=? AND round_key=? AND points IS ?',
        r.points,id,pid,r.round_key,existing.points).changes!==1)throw Error('marine-protocol-source-conflict');
     }
     if(canFill){
      run('UPDATE pzw7_player_results SET weight_g=?,source_ref=? WHERE event_id=? AND player_id=? AND round_key=?',r.weight_g,r.source_ref??protocol.source_url,id,pid,r.round_key);
      run('UPDATE pzw7_historical_result SET points=?,point_label=?,note=? WHERE event_id=? AND player_id=? AND round_key=?',r.points,r.point_label,r.note,id,pid,r.round_key);
     }
     if(fillKnownPlace&&run('UPDATE pzw7_player_results SET placing=? WHERE event_id=? AND player_id=? AND round_key=? AND placing IS NULL',
      r.placing,id,pid,r.round_key).changes!==1)throw Error('marine-protocol-source-conflict');
     if(protocol.verifiedResultSourceRefs===true&&r.source_ref){
      run('UPDATE pzw7_player_results SET source_ref=? WHERE event_id=? AND player_id=? AND round_key=?',r.source_ref,id,pid,r.round_key);
      run('UPDATE pzw7_historical_result SET note=? WHERE event_id=? AND player_id=? AND round_key=?',r.note,id,pid,r.round_key);
     }
     if(correctPrintedPlace&&run('UPDATE pzw7_player_results SET placing=? WHERE event_id=? AND player_id=? AND round_key=? AND placing=?',r.placing,id,pid,r.round_key,existing.placing).changes!==1)
      throw Error('marine-protocol-source-conflict');
    }else{
     store.setResult({player_id:pid,event_id:id,round_key:r.round_key,placing:r.placing,weight_g:r.weight_g,source_ref:(protocol.fillVerifiedStatistics||protocol.verifiedResultSourceRefs)?(r.source_ref??protocol.source_url):protocol.source_url});
     run('INSERT INTO pzw7_historical_result VALUES(?,?,?,?,?,?,?)',pid,id,r.round_key,r.source,r.points,r.point_label,r.note);
    }
    if(protocol.includeVerifiedSectorPoints===true){
     if(!Number.isFinite(r.sector_points))throw Error('marine-protocol-sector-source-conflict');
     const detail=get('SELECT sector_points FROM pzw7_result_detail WHERE event_id=? AND player_id=? AND round_key=?',id,pid,r.round_key);
     if(detail?.sector_points!=null&&detail.sector_points!==r.sector_points)throw Error('marine-protocol-sector-source-conflict');
     run("INSERT INTO pzw7_result_detail(player_id,event_id,round_key,station,sector_points) VALUES(?,?,?,'',?) ON CONFLICT(player_id,event_id,round_key) DO UPDATE SET sector_points=excluded.sector_points WHERE pzw7_result_detail.sector_points IS NULL",pid,id,r.round_key,r.sector_points);
    }
    run('INSERT INTO pzw7_archive_section_rows VALUES(?,?,?,?,?,?)',id,i,j,pid,r.round_key,JSON.stringify(r.cells));
   }
  }
  assert.equal(get('SELECT count(*) n FROM pzw7_player_results WHERE event_id=?',id).n,expectedRows);
  run('UPDATE pzw7_event_meta SET source_url=?,notes=? WHERE event_id=?',protocol.source_url,protocol.note,id);
  if(protocol.adoptSourceVenue===true)run('UPDATE pzw7_event_meta SET venue=? WHERE event_id=?',protocol.venue,id);
  if(protocol.adoptVerifiedEventDate===true){
   if(!/^\d{4}$/.test(e.event_date)||!/^\d{4}-\d{2}-\d{2}$/.test(protocol.event_date)||!protocol.event_date.startsWith(e.event_date+'-')||
    event.title!==e.title||typeof protocol.title!=='string'||!protocol.title||
    get('SELECT 1 FROM pzw7_player_events WHERE id<>? AND event_date=? AND discipline=?',id,protocol.event_date,e.discipline))
    throw Error('marine-protocol-date-conflict');
   if(run('UPDATE pzw7_player_events SET event_date=?,title=? WHERE id=? AND event_date=? AND title=?',
    protocol.event_date,protocol.title,id,e.event_date,e.title).changes!==1)throw Error('marine-protocol-date-conflict');
  }
  run('INSERT INTO pzw7_archive_migrations(id) VALUES(?)',migration);
  db.exec('COMMIT');return 'installed';
 }catch(err){
  db.exec('ROLLBACK');if(/^marine-protocol-/.test(err.message))return err.message;throw err;
 }
}

// Direct tournament protocols (not the annual standings). A null means NK,
// not the sector penalty printed in the points column.
const teamRoundPlaces={
 'archive-2021-05-22-national-spinning-gpp':[5,19],
 'archive-2021-06-25-national-spinning-gpp':[27,8],
 'archive-2021-09-03-national-spinning-gpp':[6,2],
 'archive-2021-09-16-national-spinning-mp':[13,null,36],
 'archive-2022-05-13-national-spinning-gpp':[20,15],
 // The organizer's round protocol: https://ompzw.pl/files/filesfile/1/file-6776.pdf
 'archive-2022-10-13-national-spinning-mp':[1,14,34],
 // Standalone round PDFs: https://xtramarlin.pl/wyniki/pdf/wyniki<ID>.pdf .
 // Each round lists [place, archived fish points] for the two verified crews.
 'archive-2023-06-15-national-spinning-mp':[
  [[71,820],[48,1700]],      // 278
  [[12,5230],[49,2540]],    // 279
  [[33,2210],[22,3320]]     // 280
 ],
 'archive-2023-09-01-national-spinning-gpp':[
  [[29,2740],[59,120]],     // 299
  [[21,2830],[59,null]]     // 300: no catch; leave archived fish-points null
 ],
 'archive-2023-09-15-national-spinning-gpp':[
  [[38,1070],[47,400]],     // 304
  [[45,620],[52,null]]      // 305: shared 52nd place, distinct from 59 sector points
 ],
 'archive-2023-10-13-national-spinning-gpp':[
  [[10,4590],[54,280]],     // 316
  [[3,6520],[43,600]]       // 317
 ]
};
const verifiedCrews=[
 ['Daniel Sobczak','Adam Dąbrowski'],
 ['Paweł Kucharczuk','Sebastian Skwarski']
];
// Individual all-sector round protocols, not their sector points or row numbers.
const individualRoundPlaces={
 'archive-2015-05-08-national-spinning-gpp':[[null,null],[23,4900]],
 'archive-2015-06-20-national-spinning-gpp':[[60,1310],[43,1930]],
 'archive-2015-07-03-national-spinning-gpp':[[36,290],[56,290]],
 'archive-2015-08-08-national-spinning-gpp':[[null,null],[null,null]],
 'archive-2015-09-04-national-spinning-gpp':[[57,900],[20,1040]],
 'archive-2015-10-01-national-spinning-mp':[[null,0],[99,150],[104,110]]
};
const spin2012SectorPlaces=require('./archive-national-spinning-2012-round-places.json').events;
function withVerified2012SectorPlaces(event,source){
 const assert=require('node:assert/strict');
 const evidence=new Map(source.map(([round,name,sector,points,printed])=>[round+'|'+name,{sector,points,printed}]));
 assert.equal(evidence.size,source.length,event.id);
 const sections=event.sections.map(s=>{
  if(s.rows.every(r=>r.round_key==='overall'))return s;
  assert.equal(s.headers[0],'Miejsce',event.id);
  return {...s,headers:['Miejsce w sektorze',...s.headers.slice(1)],rows:s.rows.map(r=>{
   const key=r.round_key+'|'+r.first_name+' '+r.last_name,x=evidence.get(key);
   assert(x&&/^T[1-3]$/.test(r.round_key)&&r.placing===null&&r.cells[0]===''&&r.cells[6]===x.sector&&r.cells[3]===x.points&&r.cells[4]===x.printed,event.id+' '+key);
   evidence.delete(key);
   assert.equal(r.points,x.points?Number(x.points.replace(/ /g,'')):null,event.id+' '+key);
   // The original final protocol prints a sector-place number for scored catches.
   // For zero catches, its assigned penalty remains in the points column only.
   const placing=x.points?Number(x.printed.replace(',','.')):null;
   assert(placing===null||(Number.isFinite(placing)&&placing>0),event.id+' '+key);
   return {...r,placing,cells:[placing===null?'—':String(placing).replace('.',','),...r.cells.slice(1)]};
  })};
 });
 assert.equal(evidence.size,0,event.id);
 return {...event,sections};
}
const wisla2012Id='archive-2012-06-09-national-spinning-gpp-dolna-wisla';
const wisla2012RoundPdf='https://www.skala-grudziadz.pl/osagrudziadz/spinning/pliki/wyniki/2012_II.pdf';
// Whole-round places from page 5; bib, boat where printed and fish counts
// from the signed sector tables (pages 1 and 3).
const wisla2012SecondRound=[
 ['Jan','Frąckiewicz','A',1,1,'2 840','69,7',54,null,8,1],
 ['Remigiusz','Tyszkiewicz','B',7,14,'1 110','54,5',49,19,2,3]
];
function withWisla2012Round(e){
 const assert=require('node:assert/strict');
 const corrections=[];
 const sections=e.sections.map(s=>{
  if(!s.rows.some(r=>r.round_key==='T2'))return s;
  assert.equal(s.headers[0],'Miejsce w sektorze');
  assert.equal(s.rows.length,wisla2012SecondRound.length);
  return {...s,headers:[...s.headers,'Miejsce w turze','Numer startowy','Numer łodzi','Ryby [szt.]'],
   rows:s.rows.map(r=>{
    const checked=wisla2012SecondRound.find(([f,l])=>r.first_name===f&&r.last_name===l);
    assert(checked&&r.round_key==='T2'&&r.weight_g===null);
    const [first_name,last_name,sector,previous,verified,fishPts,max,bib,boat,fish,page]=checked;
    assert.deepEqual([r.placing,r.cells[2],r.cells[3],r.cells[5],r.cells[6]],[previous,'WKS SIÓDEMKA Warszawa',fishPts,max,sector]);
    const source_ref=wisla2012RoundPdf+'#page='+page;
    corrections.push({first_name,last_name,round_key:'T2',previous,verified});
    return {...r,placing:verified,source_ref,
     note:'II tura: miejsce '+verified+' w całej turze, '+previous+' w sektorze '+sector+'. Nr startowy '+bib+(boat===null?'':', łódź '+boat)+', ryb '+fish+'. Protokół sektorowy: '+source_ref+'. Klasyfikacja tury: '+wisla2012RoundPdf+'#page=5.',
     cells:[...r.cells,String(verified),String(bib),boat===null?'—':String(boat),String(fish)]};
   })};
 });
 assert.equal(corrections.length,2);
 return {...e,sections,note:'Wyciąg Koła 7. Punkty za ryby nie są wagą. Dla II tury z 10 czerwca rozdzielono miejsca w całej turze i w sektorze; I tura jest dostępna tylko z miejscami sektorowymi. Protokół II tury: '+wisla2012RoundPdf+'#page=5.',
  verifiedRoundPlacementCorrections:corrections,verifiedResultSourceRefs:true};
}
const historicalSectorPlaceProofs=require('./archive-national-sector-place-proofs.json').events;
function withVerifiedHistoricalSectorPlaces(event,source){
 const assert=require('node:assert/strict');
 const evidence=new Map(source.map(([round,name,station,points,printed,placing])=>[round+'|'+name,{station,points,printed,placing}]));
 assert.equal(evidence.size,source.length,event.id);
 const sections=event.sections.map(s=>{
  if(s.rows.every(r=>r.round_key==='overall'))return s;
  const hasPlace=s.headers[0]==='Miejsce',n=s.headers.indexOf('Zawodnik'),w=s.headers.indexOf('Punkty za ryby'),p=s.headers.indexOf('Punkty sektorowe');
  const place=s.headers.indexOf('Stanowisko')>=0?s.headers.indexOf('Stanowisko'):s.headers.indexOf('Sektor');
  assert(n>=0&&w>=0&&p>=0&&place>=0,event.id);
  return {...s,headers:['Miejsce w sektorze',...s.headers.slice(hasPlace?1:0)],rows:s.rows.map(r=>{
   const key=r.round_key+'|'+r.first_name+' '+r.last_name,x=evidence.get(key);
   assert(x&&/^T[1-3]$/.test(r.round_key)&&r.placing===null&&(!hasPlace||r.cells[0]==='')&&r.cells[n]===r.first_name+' '+r.last_name&&
    r.cells[place]===x.station&&r.cells[w]===x.points&&r.cells[p]===x.printed,event.id+' '+key);
   evidence.delete(key);
   const placing=x.placing;
   if(placing!==null)assert(Number.isFinite(placing)&&placing>0&&Number(x.printed.replace(',','.'))===placing&&r.points>0,event.id+' '+key);
   else assert(r.points==null||r.points===0,event.id+' '+key);
   return {...r,placing,cells:[placing===null?'—':String(placing).replace('.',','),...r.cells.slice(hasPlace?1:0)]};
  })};
 });
 assert.equal(evidence.size,0,event.id);
 return {...event,sections};
}
// Printed senior rankings of each round (not the final or subsector rankings).
const districtFloatRoundProofs={
 'archive-2022-04-09-kobialka-okreg-splawik':[[6471,15,9,'C1 6',3880,2],[6472,15,10,'D1 14',2925,2]],
 'archive-2023-04-15-kobialka-okreg-splawik':[[7102,13,10,'E2 15',2665,2],[7103,13,25,'D1 8',4030,5]],
 'archive-2024-04-27-kobialka-okreg-splawik':[[7885,13,20,'A1 10',1400,4],[7893,13,29,'C2 17',1020,5]]
};
const districtFloat2026Id='archive-2026-04-25-kobialka-okreg-splawik';
const districtFloat2026Proof={
 2:{name:['Maciej','Fabisiak'],station:['D1','1'],fish:1090,sector:2,place:11,page:5},
 3:{name:['Maciej','Fabisiak'],station:['E2','13'],fish:2560,sector:3,place:null},
 4:{name:['Szymon','Bielecki'],station:['I2','25'],fish:430,sector:10,place:19,page:1}
};
const hasDistrictFloatRoundProof=id=>id===districtFloat2026Id||Boolean(districtFloatRoundProofs[id]);
function withVerifiedDistrictFloat2026(event){
 const assert=require('node:assert/strict');
 assert.equal(event.sections.length,5,event.id);
 const first='https://om.pzw.pl/brepo/panel_repo/2026/04/25/umouxt/komunikat-nr-4.pdf';
 const reschedule='https://om.pzw.pl/brepo/panel_repo/2026/04/26/z3kfh2/komunikat-nr-5.pdf';
 const note='I tura: 25.04.2026. II tura: 17.05.2026. Komunikat nr 5 potwierdza przełożenie II tury z 26.04 z powodu pogody. Nagłówek protokołu końcowego zachował pierwotny termin. W komunikacie nr 4 podano miejsca w I turze. Dla II tury protokół końcowy podaje punkty sektorowe, lecz nie miejsce w całej turze. Punkty za ryby nie są wagą.';
 return {...event,note,sections:event.sections.map((s,i)=>{
  if(i<2)return s; // Both final rankings and totals are unchanged.
  const x=districtFloat2026Proof[i],r=s.rows[0];
  assert.equal(s.rows.length,1,event.id);
  assert.deepEqual(s.headers,['Zawodnik','Sektor','Stanowisko','Pkt za ryby','Miejsce w sektorze'],event.id);
  assert.deepEqual([r.first_name,r.last_name,r.round_key,r.placing,r.weight_g,r.points,...r.cells.slice(1,3)],
   [...x.name,i===3?'T2':'T1',x.sector,null,x.fish,...x.station],event.id);
  const source_ref=x.page?first+'#page='+x.page:event.source_url;
  const roundNote=x.page?'Miejsce w całej I turze z komunikatu nr 4. Protokół: '+source_ref:
   'II tura odbyła się 17.05.2026. Protokół końcowy nie podaje miejsca w całej II turze. Zachowano punkty sektorowe. Komunikat o przełożeniu: '+reschedule;
  return {...s,headers:['Miejsce w turze','Zawodnik','Sektor','Stanowisko','Pkt za ryby','Pkt sektorowe'],
   rows:[{...r,placing:x.place,source_ref,note:roundNote,cells:[x.place==null?'—':String(x.place),...r.cells]}]};
 })};
}
function withVerifiedDistrictFloatRoundPlaces(event,proof){
 const assert=require('node:assert/strict');
 assert.equal(event.sections.length,3,event.id);
 const suffix=' Oba protokoły tur rozróżniają miejsce w całej turze, miejsce w podsektorze i punkty sektorowe.';
 return {...event,note:event.note.trimEnd()+suffix,sections:event.sections.map((s,i)=>{
  if(!i)return s; // Preserve the published overall standings.
  const [file,page,placing,station,weight,subsectorPlace]=proof[i-1];
  assert.deepEqual(s.headers,['Zawodnik','Podsektor / stan.','Waga [g]','Miejsce w podsektorze'],event.id);
  assert.equal(s.rows.length,1,event.id);
  const [r]=s.rows;
  assert.deepEqual([r.first_name,r.last_name,r.round_key,r.placing,r.weight_g,r.points,r.cells[1]],
   ['Maciej','Fabisiak','T'+i,subsectorPlace,weight,subsectorPlace,station],event.id);
  const source_ref='https://ompzw.pl/files/filesfile/1/file-'+file+'.pdf#page='+page;
  return {...s,headers:['Miejsce w turze','Zawodnik','Stanowisko','Waga [g]','Miejsce w podsektorze','Pkt sektorowe'],
   rows:[{...r,placing,source_ref,note:'Miejsce w turze: '+placing+'. Miejsce w podsektorze: '+subsectorPlace+'. Protokół: '+source_ref,
    cells:[String(placing),...r.cells.slice(0,3),String(subsectorPlace),r.cells[3]]}]};
 })};
}
// Official GKS final print includes the two sector places, not overall round rankings.
const wlf2025Id='archive-2025-08-30-national-method-feeder-eliminacje-wlf';
function withWlf2025SectorPlaces(event){
 const assert=require('node:assert/strict');
 assert.equal(event.sections.length,3,event.id);
 return {...event,sections:event.sections.map((s,i)=>{
  if(i===0)return s;
  const [place,station,weight]=[[1,'A-6',47700],[8,'B-13',36120]][i-1];
  assert.deepEqual(s.headers,['Miejsce w turze','Zawodnik','Stanowisko','Waga [g]','Punkty sektorowe']);
  assert.equal(s.rows.length,1);
  const [r]=s.rows;
  assert.deepEqual([r.first_name,r.last_name,r.round_key,r.placing,r.weight_g,r.points,r.cells[0],r.cells[2]],
    ['Maciej','Fabisiak','T'+i,null,weight,place,'—',station]);
  return {...s,headers:['Miejsce w sektorze',...s.headers.slice(1)],rows:[{...r,placing:place,cells:[String(place),...r.cells.slice(1)]}]};
 })};
}
// Complete Koło 7 protocols reviewed against the original photos.
const auditedClubSectorPlaces={
 'archive-2019-04-28-zeranski-feeder-mk':{rows:[16,16],classified:[16,16],photo:'photo-208708.jpg'},
 'archive-2019-05-04-serock-mk':{rows:[27,27,3,3],classified:[16,17,0,3],photo:'photo-209450.jpg'},
 'archive-2021-05-29-serock':{rows:[18,18],classified:[17,18],photo:'photo-234557.jpg'}
};
function withAuditedClubSectorPlaces(event,proof){
 const assert=require('node:assert/strict');
 let k=0;
 const sections=event.sections.map(s=>{
  if(s.rows.every(r=>r.round_key==='overall'))return s;
  assert.equal(s.rows.length,proof.rows[k],event.id);
  const old=s.headers[0]==='Miejsce w turze',col=s.headers.findIndex(h=>/^(?:punkty|pkt) sektorowe$/i.test(h));
  assert(col>=0,event.id);
  const distributed=s.rows.map(r=>{
   assert(r.placing===null&&/^T[12]$/.test(r.round_key)&&(!old||r.cells[0]==='—'),event.id);
   const p=Number(r.cells[col]),hasCatch=(r.weight_g??r.points??0)>0;
   assert(Number.isInteger(p)&&p>=1&&p<=s.rows.length,event.id);
   return hasCatch?p:null;
  });
  const classified=distributed.filter(n=>n!==null).sort((a,b)=>a-b);
  assert.equal(classified.length,proof.classified[k++],event.id);
  // One common ranking per category/round; ties keep the printed shared rank.
  for(const [i,n] of classified.entries())assert.equal(n,classified.indexOf(n)+1,event.id+' '+s.label+' '+i);
  if(event.id===serock21Full.id)assert(s.rows.every(r=>r.source_ref?.endsWith('/'+proof.photo)),event.id);
  return {...s,headers:['Miejsce w sektorze',...s.headers.slice(old?1:0)],rows:s.rows.map((r,j)=>{
   const placing=distributed[j];return {...r,placing,cells:[placing===null?'—':String(placing),...r.cells.slice(old?1:0)]};
  })};
 });
 assert.equal(k,proof.rows.length,event.id);
 return {...event,sections};
}
// These season/final tables explicitly label the column as place in sector.
const districtFly2013Id='archive-2013-08-23-national-mucha-mp';
const printedFlySectorPlaces={
 'archive-2012-06-23-national-mucha-puchar-romaniszyna':{
  'T1|Leszek Mularczyk':[1600,27],'T2|Leszek Mularczyk':[1420,15],'T3|Leszek Mularczyk':[680,23.5]
 },
 'archive-2012-10-06-national-mucha-jesienny-lipien-sanu':{
  'T1|Leszek Mularczyk':[600,27]
 },
 'archive-2012-08-24-national-mucha-mp-seniorow':{
  'T1|Robert Mularczyk':[2400,30],'T2|Robert Mularczyk':[2800,26],'T3|Robert Mularczyk':[620,40]
 },
 [districtFly2013Id]:{
  'T1|Leszek Mularczyk':[600,33.5],'T2|Leszek Mularczyk':[1340,40]
 }
};
const printedSectorPlaces={
 ...printedFlySectorPlaces,
 'archive-2013-06-22-national-spinning-gpp-nielisz':{
  'T2|Remigiusz Tyszkiewicz':[1000,6]
 },
 'archive-2015-national-morskie-gpp-leba':{
  'T1|Piotr Nowakowski':[304,3],'T1|Bartłomiej Szostakiewicz':[279,4],
  'T1|Piotr Kozak':[213,5],'T1|Witold Janiak':[107,12],
  'T1|Michejasz Kujanek':[109,13],'T1|Jacek Dorant':[56,14],
  'T2|Witold Janiak':[161,8],'T2|Bartłomiej Szostakiewicz':[53,12],
  'T2|Jacek Dorant':[52,13]
 }
};
const leba2015Id='archive-2015-national-morskie-gpp-leba';
function withPrintedSectorPlaces(event,proof){
 const assert=require('node:assert/strict');
 const pending=new Map(Object.entries(proof));
 const sections=event.sections.map(s=>{
  if(!s.rows.some(r=>pending.has(r.round_key+'|'+r.first_name+' '+r.last_name)))return s;
  const col=s.headers.indexOf('Punkty sektorowe');
  assert(col>=0&&['Miejsce','Miejsce w turze'].includes(s.headers[0]),event.id);
  return {...s,headers:['Miejsce w sektorze',...s.headers.slice(1)],rows:s.rows.map(r=>{
   const k=r.round_key+'|'+r.first_name+' '+r.last_name, p=pending.get(k);
   assert(r.placing===null&&r.cells[0]==='—',event.id+' '+k);
   if(!p)return r;
   const [points,placing]=p;
   assert(r.points===points&&Number(r.cells[col].replace(',','.'))===placing,event.id+' '+k);
   pending.delete(k);
   return {...r,placing,cells:[String(placing).replace('.',','),...r.cells.slice(1)]};
  })};
 });
 assert.equal(pending.size,0,event.id);
 const note=event.id===districtFly2013Id?event.note.replace(' Wyciąg z opublikowanego protokołu, bez dopisywania miejsc sektorowych, jeśli protokół podaje wyłącznie punkty.','').replace('Protokół końcowy podaje punkty w każdej turze, ale nie odrębne miejsca drużyny ani zawodnika; nie zastępowano ich punktacją sektorową.','Protokół końcowy podaje miejsca zawodnika w sektorze w I i II turze, bez klasyfikacji całej tury i bez miejsc drużyn w turach. W III turze brak punktów za ryby.') : event.note;
 return {...event,sections,note};
}
function withVerifiedRoundPlaces(event){
 if(event.id===wlf2025Id)return withWlf2025SectorPlaces(event);
 if(auditedClubSectorPlaces[event.id])return withAuditedClubSectorPlaces(event,auditedClubSectorPlaces[event.id]);
 if(printedSectorPlaces[event.id]&&(event.id!==districtFly2013Id||event.sections[1].headers[0]==='Miejsce w turze'))return withPrintedSectorPlaces(event,printedSectorPlaces[event.id]);
 if(event.id===districtFloat2026Id)return withVerifiedDistrictFloat2026(event);
 if(districtFloatRoundProofs[event.id])return withVerifiedDistrictFloatRoundPlaces(event,districtFloatRoundProofs[event.id]);
 if(historicalSectorPlaceProofs[event.id])return withVerifiedHistoricalSectorPlaces(event,historicalSectorPlaceProofs[event.id]);
 if(spin2012SectorPlaces[event.id])return withVerified2012SectorPlaces(event,spin2012SectorPlaces[event.id]);
 const individual=individualRoundPlaces[event.id], ranks=individual??teamRoundPlaces[event.id];
 if(!ranks)return event;
 const assert=require('node:assert/strict');
 assert.equal(event.sections.length,ranks.length+1,event.id);
 return {...event,sections:event.sections.map((s,i)=>{
  if(!i)return s; // Final classification remains verbatim.
  const rank=ranks[i-1],multi=!individual&&Array.isArray(rank);
  assert(!s.headers.includes('Miejsce')&&s.rows.length===(individual?1:multi?4:2),event.id);
  const seen=new Set(),partnerIndex=s.headers.indexOf('Partner');
  return {...s,headers:['Miejsce',...s.headers],rows:s.rows.map(r=>{
   assert(r.round_key==='T'+i&&r.placing===null,event.id);
   let placing=rank;
   if(individual){
    assert(r.first_name==='Remigiusz'&&r.last_name==='Tyszkiewicz',event.id);
    [placing]=rank;assert.equal(r.points,rank[1],event.id);
   }else if(multi){
    const name=r.first_name+' '+r.last_name;
    const j=verifiedCrews.findIndex(names=>names.includes(name)&&names.find(n=>n!==name)===r.cells[partnerIndex]);
    assert(j>=0&&!seen.has(name),event.id);seen.add(name);
    [placing]=rank[j];assert.equal(r.points,rank[j][1],event.id);
   }
   assert(placing===null||(Number.isInteger(placing)&&placing>0),event.id);
   return {...r,placing,cells:[placing===null?'NK':String(placing),...r.cells]};
  })};
 })};
}
function applyVerifiedRoundPlaces(db,event){
 const complete=withVerifiedRoundPlaces(event);
 if(complete===event)return 'not-required';
 const {id}=event,migration=id+'-verified-round-places-v1';
 const get=(q,...a)=>db.prepare(q).get(...a),all=(q,...a)=>db.prepare(q).all(...a),run=(q,...a)=>db.prepare(q).run(...a);
 db.exec('BEGIN IMMEDIATE');
 try{
  if(get('SELECT 1 FROM pzw7_archive_migrations WHERE id=?',migration)){db.exec('COMMIT');return 'installed';}
  const meta=get('SELECT * FROM pzw7_event_meta WHERE event_id=?',id);
  const stored=get('SELECT * FROM pzw7_player_events WHERE id=?',id);
  const headings=all('SELECT * FROM pzw7_archive_sections WHERE event_id=? ORDER BY seq',id);
  const prior=all(`SELECT s.player_id,s.round_key,s.section_seq,s.seq,s.cells_json,p.first_name,p.last_name,r.placing,r.weight_g,r.source_ref,
   h.source_name,h.points,h.point_label,h.note FROM pzw7_archive_section_rows s JOIN pzw7_players p ON p.id=s.player_id
   JOIN pzw7_player_results r USING(player_id,event_id,round_key) JOIN pzw7_historical_result h USING(player_id,event_id,round_key)
   WHERE s.event_id=? ORDER BY s.section_seq,s.seq`,id);
  const expected=event.sections.flatMap((s,i)=>s.rows.map((r,j)=>({r,i,j})));
  if(!meta||meta.source_url!==event.source_url||meta.notes!==event.note||meta.gp!==0||stored?.event_date!==event.event_date||headings.length!==event.sections.length||
   !headings.every((s,i)=>s.seq===i&&s.label===event.sections[i].label&&s.headers_json===JSON.stringify(event.sections[i].headers))||
   prior.length!==expected.length||get('SELECT count(*) n FROM pzw7_player_results WHERE event_id=?',id).n!==expected.length||
   !prior.every((x,k)=>{
    const {r,i,j}=expected[k];
    return x.section_seq===i&&x.seq===j&&x.cells_json===JSON.stringify(r.cells)&&x.first_name===r.first_name&&x.last_name===r.last_name&&
     (x.source_name===r.source||(id===serock21Full.id&&r.round_key==='overall'&&x.source_name===r.first_name+' '+r.last_name))&&
     x.source_ref===(id===serock21Full.id?(r.source_ref??event.source_url):event.source_url)&&x.round_key===r.round_key&&x.placing===r.placing&&x.weight_g===r.weight_g&&
     x.points===r.points&&x.point_label===r.point_label&&x.note===r.note;
   })){db.exec('ROLLBACK');return 'round-places-legacy-conflict';}
  for(const [i,s] of complete.sections.entries()){
   if(s===event.sections[i])continue;
   run('UPDATE pzw7_archive_sections SET headers_json=? WHERE event_id=? AND seq=?',JSON.stringify(s.headers),id,i);
   for(const [j,r] of s.rows.entries()){
    const x=prior.find(x=>x.section_seq===i&&x.seq===j);
    if(hasDistrictFloatRoundProof(id)){
     if(run('UPDATE pzw7_player_results SET placing=?,source_ref=? WHERE event_id=? AND player_id=? AND round_key=? AND placing=?',
      r.placing,r.source_ref,id,x.player_id,x.round_key,x.placing).changes!==1)throw Error('district-float-round-place-conflict');
     run('UPDATE pzw7_historical_result SET note=? WHERE event_id=? AND player_id=? AND round_key=?',r.note,id,x.player_id,x.round_key);
    }else if(r.placing!==null)run('UPDATE pzw7_player_results SET placing=? WHERE event_id=? AND player_id=? AND round_key=?',r.placing,id,x.player_id,x.round_key);
    run('UPDATE pzw7_archive_section_rows SET cells_json=? WHERE event_id=? AND section_seq=? AND seq=?',JSON.stringify(r.cells),id,i,j);
   }
  }
  if(complete.note!==event.note)run('UPDATE pzw7_event_meta SET notes=? WHERE event_id=?',complete.note,id);
  run('INSERT INTO pzw7_archive_migrations(id) VALUES(?)',migration);
  db.exec('COMMIT');return 'installed';
 }catch(err){
  db.exec('ROLLBACK');throw err;
 }
}

// Team rounds from the organizer PDFs. Fields: crew, bib, printed rank, fish, longest cm, fish points, sector points.
const districtTeamRoundProtocols={
 'archive-2021-08-21-okreg-team':[
  [6061,[
   [['Daniel Sobczak','Adam Dąbrowski'],19,1,11,'54,6',3690,'1,0'],
   [['Paweł Kucharczuk','Piotr Kozak'],27,35,7,'21,1',680,'35,0'],
  ]],
  [6061,[
   [['Paweł Kucharczuk','Piotr Kozak'],27,6,15,'45,2',2350,'6,0'],
   [['Daniel Sobczak','Adam Dąbrowski'],19,33,4,'25,8',620,'33,0'],
  ]],
 ],
 'archive-2022-08-27-okreg-team':[
  [6716,[
   [['Daniel Sobczak','Adam Dąbrowski'],8,2,12,'76,4',3600,'2,0'],
   [['Piotr Kozak','Monika Urbańska'],10,14,8,'49,2',1960,'14,0'],
   [['Paweł Kucharczuk','Sebastian Skwarski'],9,16,12,'45,9',1930,'16,0'],
  ]],
  [6716,[
   [['Piotr Kozak','Monika Urbańska'],10,2,15,'75,1',4520,'2,0'],
   [['Daniel Sobczak','Adam Dąbrowski'],8,27,7,'22,7',760,'27,0'],
   [['Paweł Kucharczuk','Sebastian Skwarski'],9,34,2,'21,5',220,'34,0'],
  ]],
 ],
 'archive-2026-09-19-okreg-team':[
  ['https://om.pzw.pl/brepo/panel_repo/2026/09/21/eijswy/i-zawody-spinningowe-teamow-gpx-okregu-1-tura.pdf',[
   [['Daniel Sobczak','Adam Dąbrowski'],null,1,6,'70,7',6030,'1'],
   [['Piotr Kozak','Monika Urbańska'],null,14,8,'68,3',2700,'14'],
   [['Piotr Anasik','Jan Okolus'],null,46,0,'',0,'50'],
  ]],
  ['https://om.pzw.pl/brepo/panel_repo/2026/09/21/bqpuuk/i-zawody-spinningowe-teamow-gpx-okregu-2-tura.pdf',[
   [['Daniel Sobczak','Adam Dąbrowski'],null,5,5,'64,2',5200,'5'],
   [['Piotr Kozak','Monika Urbańska'],null,13,15,'54,2',3240,'13'],
   [['Piotr Anasik','Jan Okolus'],null,44,0,'',0,'50'],
  ]],
 ],

 "archive-2023-05-06-okreg-team":[
  [7144,[
   [["Daniel Sobczak","Adam Dąbrowski"],26,2,5,"69,3",4550,"2,0"],
   [["Paweł Kucharczuk","Piotr Anasik"],33,17,6,"27,4",960,"17,0"],
   [["Remigiusz Tyszkiewicz","Jan Okolus"],13,7,2,"62,1",2750,"7,0"],
   [["Piotr Kozak","Monika Urbańska"],28,40,1,"24,8",200,"40,0"],
   [["Paweł Elert","Michał Kozłowski"],19,47,0,"",0,"50,0"],
  ]],
  [7146,[
   [["Daniel Sobczak","Adam Dąbrowski"],26,1,8,"81,6",10120,"1,0"],
   [["Paweł Kucharczuk","Piotr Anasik"],33,7,2,"68,3",2800,"7,0"],
   [["Remigiusz Tyszkiewicz","Jan Okolus"],13,39,1,"20,1",120,"39,5"],
   [["Piotr Kozak","Monika Urbańska"],28,9,2,"53,7",1900,"9,0"],
   [["Paweł Elert","Michał Kozłowski"],19,42,0,"",0,"50,0"],
  ]],
 ],
 "archive-2023-10-28-okreg-team":[
  [7533,[
   [["Daniel Sobczak","Adam Dąbrowski"],35,1,7,"75,2",7600,"1,0"],
   [["Piotr Kozak","Monika Urbańska"],31,7,7,"69,3",3540,"7,0"],
   [["Paweł Kucharczuk","Sebastian Skwarski"],7,23,2,"46,3",840,"23,0"],
   [["Jan Frąckiewicz","Remigiusz Tyszkiewicz"],15,33,1,"21,5",140,"33,0"],
  ]],
  [7533,[
   [["Daniel Sobczak","Adam Dąbrowski"],35,2,4,"56,3",4050,"2,0"],
   [["Piotr Kozak","Monika Urbańska"],31,28,2,"28,1",400,"28,0"],
   [["Paweł Kucharczuk","Sebastian Skwarski"],7,19,5,"48,6",1240,"19,0"],
   [["Jan Frąckiewicz","Remigiusz Tyszkiewicz"],15,34,0,"",0,"37,0"],
  ]],
 ],
 "archive-2024-05-04-okreg-team":[
  [7911,[
   [["Daniel Sobczak","Adam Dąbrowski"],56,5,5,"73,3",5940,"5,0"],
   [["Paweł Elert","Tomasz Kordys"],47,14,5,"60,0",3910,"14,0"],
   [["Piotr Anasik","Jan Okolus"],10,12,3,"80,3",4160,"12,0"],
   [["Piotr Kozak","Monika Urbańska"],41,6,6,"74,8",5680,"6,0"],
   [["Jan Frąckiewicz","Remigiusz Tyszkiewicz"],29,45,4,"26,9",800,"45,0"],
  ]],
  [7911,[
   [["Daniel Sobczak","Adam Dąbrowski"],56,3,7,"90,1",5630,"3,0"],
   [["Paweł Elert","Tomasz Kordys"],47,9,11,"59,9",4340,"9,0"],
   [["Piotr Anasik","Jan Okolus"],10,16,8,"61,0",3270,"16,0"],
   [["Piotr Kozak","Monika Urbańska"],41,38,6,"32,5",1520,"38,0"],
   [["Jan Frąckiewicz","Remigiusz Tyszkiewicz"],29,24,4,"78,3",2700,"24,0"],
  ]],
 ],
 "archive-2024-09-28-okreg-team":[
  [8167,[
   [["Daniel Sobczak","Adam Dąbrowski"],9,7,6,"60,1",5600,"7,0"],
   [["Paweł Elert","Tomasz Kordys"],42,4,11,"58,0",7310,"4,0"],
   [["Piotr Kozak","Monika Urbańska"],5,20,4,"64,0",3000,"20,0"],
   [["Piotr Anasik","Jan Okolus"],18,16,5,"61,0",3440,"16,0"],
   [["Jan Frąckiewicz","Remigiusz Tyszkiewicz"],8,42,4,"34,4",800,"42,0"],
  ]],
  [8167,[
   [["Daniel Sobczak","Adam Dąbrowski"],9,3,11,"53,1",7430,"3,0"],
   [["Paweł Elert","Tomasz Kordys"],42,35,2,"45,2",690,"35,0"],
   [["Piotr Kozak","Monika Urbańska"],5,20,5,"56,2",2320,"20,0"],
   [["Piotr Anasik","Jan Okolus"],18,37,1,"47,4",650,"37,0"],
   [["Jan Frąckiewicz","Remigiusz Tyszkiewicz"],8,17,7,"53,3",2540,"17,0"],
  ]],
 ],
 "archive-2024-10-26-okreg-team":[
  [8213,[
   [["Piotr Kozak","Monika Urbańska"],21,1,7,"75,1",7900,"1,0"],
   [["Daniel Sobczak","Adam Dąbrowski"],15,7,6,"58,2",5350,"7,0"],
   [["Paweł Elert","Tomasz Kordys"],16,15,6,"52,3",3540,"15,0"],
   [["Piotr Anasik","Jan Okolus"],14,32,2,"49,0",1250,"32,0"],
   [["Jan Frąckiewicz","Remigiusz Tyszkiewicz"],20,40,1,"24,8",200,"40,0"],
  ]],
  [8213,[
   [["Piotr Kozak","Monika Urbańska"],21,6,5,"66,2",3700,"6,0"],
   [["Daniel Sobczak","Adam Dąbrowski"],15,2,4,"67,2",4950,"2,0"],
   [["Paweł Elert","Tomasz Kordys"],16,17,3,"53,1",1880,"17,0"],
   [["Piotr Anasik","Jan Okolus"],14,23,1,"58,3",1200,"23,0"],
   [["Jan Frąckiewicz","Remigiusz Tyszkiewicz"],20,37,0,"",0,"42,0"],
  ]],
 ],
 "archive-2025-09-27-okreg-team":[
  [8703,[
   [["Daniel Sobczak","Adam Dąbrowski"],26,5,8,"63,7",7100,"5,0"],
   [["Paweł Elert","Tomasz Kordys"],10,26,4,"59,0",2490,"26,0"],
   [["Piotr Kozak","Monika Urbańska"],29,20,8,"50,5",3270,"20,0"],
   [["Piotr Anasik","Jan Okolus"],16,44,1,"53,7",950,"44,0"],
  ]],
  [8704,[
   [["Daniel Sobczak","Adam Dąbrowski"],26,6,7,"60,5",5210,"6,0"],
   [["Paweł Elert","Tomasz Kordys"],10,7,8,"67,3",4750,"7,0"],
   [["Piotr Kozak","Monika Urbańska"],29,33,6,"45,6",1620,"33,0"],
   [["Piotr Anasik","Jan Okolus"],16,11,7,"56,2",4240,"11,0"],
  ]],
 ],
 "archive-2025-10-25-okreg-team":[
  [8788,[
   [["Daniel Sobczak","Adam Dąbrowski"],44,27,1,"49,8",750,"27,0"],
   [["Piotr Kozak","Monika Urbańska"],26,26,1,"50,5",800,"26,0"],
   [["Piotr Anasik","Jan Okolus"],22,35,0,"",0,"44,0"],
   [["Paweł Elert","Tomasz Kordys"],15,35,0,"",0,"44,0"],
  ]],
  [8789,[
   [["Daniel Sobczak","Adam Dąbrowski"],44,1,6,"87,7",8480,"1,0"],
   [["Piotr Kozak","Monika Urbańska"],26,3,4,"73,9",5030,"3,0"],
   [["Piotr Anasik","Jan Okolus"],22,34,0,"",0,"44,0"],
   [["Paweł Elert","Tomasz Kordys"],15,34,0,"",0,"44,0"],
  ]],
 ],
 "archive-2023-09-30-okreg-team":[
  [7465,[
   [["Daniel Sobczak","Adam Dąbrowski"],40,5,9,"55,3",4150,"5"],
   [["Piotr Kozak","Monika Urbańska"],12,7,8,"53,7",3350,"7"],
   [["Jan Frąckiewicz","Remigiusz Tyszkiewicz"],27,33,3,"47,5",970,"33"],
   [["Paweł Kucharczuk","Sebastian Skwarski"],26,40,3,"27,3",580,"40"],
  ]],
  [7466,[
   [["Daniel Sobczak","Adam Dąbrowski"],40,1,6,"67,0",5680,"1"],
   [["Piotr Kozak","Monika Urbańska"],12,19,4,"57,2",1690,"19"],
   [["Jan Frąckiewicz","Remigiusz Tyszkiewicz"],27,38,6,"23,4",840,"38"],
   [["Paweł Kucharczuk","Sebastian Skwarski"],26,48,1,"24,4",200,"48"],
  ]],
 ],
 "archive-2025-05-03-okreg-team":[
  [8462,[
   [["Piotr Kozak","Monika Urbańska"],2,12,12,"45,1",2690,"12"],
   [["Daniel Sobczak","Adam Dąbrowski"],6,4,3,"78,7",4000,"4"],
   [["Paweł Elert","Tomasz Kordys"],48,24,2,"63,7",1630,"24"],
   [["Paweł Kucharczuk","Michał Kozłowski"],29,35,2,"49,3",870,"35"],
   [["Piotr Anasik","Jan Okolus"],34,53,0,"",0,"60"],
  ]],
  [8462,[
   [["Piotr Kozak","Monika Urbańska"],2,19,9,"32,4",2060,"19"],
   [["Daniel Sobczak","Adam Dąbrowski"],6,40,3,"30,9",840,"40"],
   [["Paweł Elert","Tomasz Kordys"],48,20,3,"55,0",1820,"20"],
   [["Paweł Kucharczuk","Michał Kozłowski"],29,12,2,"63,5",2500,"12"],
   [["Piotr Anasik","Jan Okolus"],34,56,0,"",0,"60"],
  ]],
 ],
 "archive-2026-05-09-okreg-team":[
  ["https://xtramarlin.pl/wyniki/pdf/wyniki638.pdf",[
   [["Piotr Kozak","Monika Urbańska"],15,27,6,"23,2",860,"27,0"],
   [["Piotr Anasik","Jan Okolus"],38,51,0,"",0,"62,0"],
   [["Daniel Sobczak","Adam Dąbrowski"],19,33,2,"28,3",500,"33,0"],
   [["Jan Frąckiewicz","Remigiusz Tyszkiewicz"],59,41,1,"23,7",180,"41,0"],
   [["Piotr Nowakowski","Robert Zieliński"],37,51,0,"",0,"62,0"],
  ]],
  ["https://xtramarlin.pl/wyniki/pdf/wyniki639.pdf",[
   [["Piotr Kozak","Monika Urbańska"],15,33,2,"23,1",280,"33,0"],
   [["Piotr Anasik","Jan Okolus"],38,1,2,"74,8",3350,"1,0"],
   [["Daniel Sobczak","Adam Dąbrowski"],19,32,2,"22,3",300,"32,0"],
   [["Jan Frąckiewicz","Remigiusz Tyszkiewicz"],59,47,0,"",0,"62,0"],
   [["Piotr Nowakowski","Robert Zieliński"],37,47,0,"",0,"62,0"],
  ]],
 ],
};

function withDistrictTeamRounds(e){
 const proof=districtTeamRoundProtocols[e.id];
 if(!proof)return e;
 const assert=require('node:assert/strict');
 const number=s=>Number(s.replace(',','.'));
 const sourceLink=file=>typeof file==='string'?file:'https://ompzw.pl/files/filesfile/1/file-'+file+'.pdf';
 const pages=[...new Set(proof.map(([file])=>sourceLink(file)))];
 const noBib=proof.every(([,crews])=>crews.every(([,bib])=>bib==null));
 const note=e.note.replace(' W turach protokół podaje punkty sektorowe, zachowane również jako ranking tury zgodnie z konwencją archiwum.','');
 return {...e,note:note+(noBib?' Długości najdłuższych ryb z protokołów obu tur: ':' Miejsca w turach, numery startowe, liczba i długość ryb: ')+pages.join(', ')+'. Klasyfikacja końcowa bez zmian.',
  sections:e.sections.map((s,i)=>{
   if(!i){
    const j=s.headers.findIndex(h=>h==='Pkt sektorowe'||h==='Pkt rankingowe');
    return {...s,rows:s.rows.map(r=>({...r,sector_points:number(j<0?r.cells.at(-1):r.cells[j])}))};
   }
   const partner=s.headers.indexOf('Partner');
   const [file,crews]=proof[i-1];
   assert.equal(crews.length*2,s.rows.length,e.id);
   return {...s,headers:['Miejsce',...s.headers.slice(partner-2,partner+1),...(noBib?[]:['Numer startowy']),'Ryby [szt.]','Najdłuższa [cm]','Punkty za ryby','Punkty sektorowe'],
    rows:s.rows.map(r=>{
     const name=r.first_name+' '+r.last_name;
     const checked=crews.find(([names])=>names.includes(name)&&names.includes(r.cells[partner])&&name!==r.cells[partner]);
     assert(checked,e.id+' '+name);
     const [,bib,placing,fish,max,points,sector]=checked;
     assert(r.round_key==='T'+i&&r.points===points&&number(r.cells.at(-1))===number(sector),e.id+' '+name);
     const source_ref=sourceLink(file);
     return {...r,placing,sector_points:number(sector),source_ref,
      note:r.note+(noBib?'':' Numer startowy: '+bib+'.')+' Ryby: '+fish+'. Protokół tury: '+source_ref,
      cells:[String(placing),...r.cells.slice(partner-2,partner+1),...(noBib?[]:[String(bib)]),String(fish),max,String(points),sector]};
    })};
  })};
}
function applyDistrictTeamRounds(db,e){
 const proof=withDistrictTeamRounds(e),{id}=e,mig=id+'-verified-district-team-rounds-v1';
 const get=(q,...a)=>db.prepare(q).get(...a),all=(q,...a)=>db.prepare(q).all(...a),run=(q,...a)=>db.prepare(q).run(...a);
 db.exec('BEGIN IMMEDIATE');
 try{
  if(get('SELECT 1 FROM pzw7_archive_migrations WHERE id=?',mig)){db.exec('COMMIT');return 'installed';}
  const head=get('SELECT source_url,notes,gp FROM pzw7_event_meta WHERE event_id=?',id);
  if(!head||head.source_url!==e.source_url||head.notes!==e.note||head.gp!==0||
   (wksDistrictTeams[id]&&!get('SELECT 1 FROM pzw7_archive_migrations WHERE id=?',id+'-verified-wks-team-v1')))throw Error('district-team-base');
  for(const [i,s] of e.sections.entries()){
   const q=get('SELECT label,headers_json FROM pzw7_archive_sections WHERE event_id=? AND seq=?',id,i);
   const rows=all(`SELECT a.player_id,a.seq,a.cells_json,a.round_key,p.first_name,p.last_name,r.placing,r.weight_g,r.source_ref,h.points,h.note,h.source_name,
    d.station,d.sector_points FROM pzw7_archive_section_rows a JOIN pzw7_players p ON p.id=a.player_id
    JOIN pzw7_player_results r USING(event_id,player_id,round_key)
    JOIN pzw7_historical_result h USING(event_id,player_id,round_key)
    LEFT JOIN pzw7_result_detail d USING(event_id,player_id,round_key)
    WHERE a.event_id=? AND a.section_seq=? ORDER BY a.seq`,id,i);
   if(!q||q.label!==s.label||q.headers_json!==JSON.stringify(s.headers)||rows.length!==s.rows.length)throw Error('district-team-base');
   if(i)run('UPDATE pzw7_archive_sections SET headers_json=? WHERE event_id=? AND seq=?',JSON.stringify(proof.sections[i].headers),id,i);
   for(const [j,x] of rows.entries()){
    const r=s.rows[j],p=proof.sections[i].rows[j];
    if(x.seq!==j||x.cells_json!==JSON.stringify(r.cells)||x.round_key!==r.round_key||
     x.first_name!==r.first_name||x.last_name!==r.last_name||x.source_name!==r.source||x.placing!==r.placing||
     x.weight_g!==r.weight_g||x.points!==r.points||x.note!==r.note||x.source_ref!==e.source_url||
     (x.sector_points!=null&&x.sector_points!==p.sector_points))throw Error('district-team-base');
    if(i){
     run('UPDATE pzw7_player_results SET placing=?,source_ref=? WHERE event_id=? AND player_id=? AND round_key=?',p.placing,p.source_ref,id,x.player_id,x.round_key);
     run('UPDATE pzw7_historical_result SET note=? WHERE event_id=? AND player_id=? AND round_key=?',p.note,id,x.player_id,x.round_key);
     run('UPDATE pzw7_archive_section_rows SET cells_json=? WHERE event_id=? AND section_seq=? AND seq=?',JSON.stringify(p.cells),id,i,j);
    }
    run(`INSERT INTO pzw7_result_detail(player_id,event_id,round_key,station,sector_points) VALUES(?,?,?,'',?)
     ON CONFLICT(player_id,event_id,round_key) DO UPDATE SET sector_points=excluded.sector_points`,x.player_id,id,x.round_key,p.sector_points);
   }
  }
  run('UPDATE pzw7_event_meta SET notes=? WHERE event_id=?',proof.note,id);
  run('INSERT INTO pzw7_archive_migrations(id) VALUES(?)',mig);
  db.exec('COMMIT');return 'installed';
 }catch(err){
  db.exec('ROLLBACK');if(err.message==='district-team-base')return err.message;throw err;
 }
}

const wksDistrictTeams={...require('./archive-2023-2025-wks-team.json').events,...require('./archive-2026-wks-team.json').events};
const wksMissingRoundPlaces=new Set(['archive-2025-05-03-okreg-team','archive-2026-05-09-okreg-team']);
const wksSections=(e,original=false)=>{
 const x=wksDistrictTeams[e.id];
 if(!x)return [];
 const order=[['overall','klasyfikacja końcowa'],['T1','I tura'],['T2','II tura']];
 const ptsFmt=new Intl.NumberFormat('pl-PL',{minimumFractionDigits:1,maximumFractionDigits:1,useGrouping:false});
 const headers=['Miejsce','Drużyna','Zawodnik','Partner','Najdłuższa ryba [cm]','Punkty za ryby','Pkt sektorowe'];
 return order.map(([round_key,stage])=>{
  const [place,points,sector_points,max,roundFile,roundPage]=x[round_key];
  const legacy=original&&wksMissingRoundPlaces.has(e.id)&&round_key!=='overall';
  const [placing,file,page]=legacy?[null,x.overall[4],x.overall[5]]:[place,roundFile,roundPage];
  const source_ref=(typeof file==='number'?'https://ompzw.pl/files/filesfile/1/file-'+file+'.pdf':file)+'#page='+page;
  return {label:'WKS Siódemka – '+stage,headers,rows:x.crew.map((name,i)=>{
   const [first_name,last_name]=name.split(' ');
   return {first_name,last_name,round_key,placing,weight_g:null,points,sector_points,source_ref,
    source:name,point_label:'Wspólne punkty teamu za ryby',note:'Wspólny wynik teamu, nie sumować podwójnie. Protokół: '+source_ref+(x.printed_name?' (zapis w protokole: '+x.printed_name+')':''),
    cells:[placing==null?'—':String(placing),'WKS Siódemka',name,x.crew[1-i],max,String(points),ptsFmt.format(sector_points)]};
  })};
 });
};
// Source-checked round bib and fish count for the separately entered WKS crew.
const wksCatchDetails={
 'archive-2023-05-06-okreg-team':[[9,2],[9,4]],        // 7144 / 7146
 'archive-2023-09-30-okreg-team':[[29,7],[29,9]],      // 7465 / 7466
 'archive-2023-10-28-okreg-team':[[25,4],[25,6]],      // 7533
 'archive-2024-05-04-okreg-team':[[46,6],[46,9]],      // 7911
 'archive-2024-09-28-okreg-team':[[37,2],[37,1]],      // 8167
 'archive-2024-10-26-okreg-team':[[26,5],[26,5]],      // 8213
 'archive-2025-05-03-okreg-team':[[3,2],[3,1]],        // 8462, both rounds
 'archive-2025-09-27-okreg-team':[[20,9],[20,4]],      // 8703 / 8704
 'archive-2025-10-25-okreg-team':[[12,1],[12,2]],      // 8788 / 8789
 'archive-2026-05-09-okreg-team':[[61,0],[61,0]],      // xTraMarlin 638 / 639
 'archive-2026-09-19-okreg-team':[[null,1],[null,4]],   // Okręg I and II round PDFs
};
function withWKSCatchDetails(e){
 const proof=wksCatchDetails[e.id];
 return wksSections(e).map((s,i)=>{
  if(!i||!proof)return s;
  const [bib,fish]=proof[i-1];
  return {...s,headers:[...s.headers,...(bib==null?[]:['Numer startowy']),'Ryby [szt.]'],
   rows:s.rows.map(r=>({...r,note:r.note+(bib==null?'':' Numer startowy: '+bib+'.')+' Ryby: '+fish+'.',
    cells:[...r.cells,...(bib==null?[]:[String(bib)]),String(fish)]}))};
 });
}
function applyWKSCatchDetails(db,e){
 const base=wksSections(e),expected=withWKSCatchDetails(e),id=e.id,mig=id+'-verified-wks-catch-detail-v1';
 const get=(q,...a)=>db.prepare(q).get(...a),all=(q,...a)=>db.prepare(q).all(...a),run=(q,...a)=>db.prepare(q).run(...a);
 db.exec('BEGIN IMMEDIATE');
 try{
  if(get('SELECT 1 FROM pzw7_archive_migrations WHERE id=?',mig)){db.exec('COMMIT');return;}
  if(!get('SELECT 1 FROM pzw7_archive_migrations WHERE id=?',id+'-verified-wks-team-v1'))throw Error('wks-catch-base');
  for(const [i,s] of base.entries()){
   if(!i)continue;
   const q=get('SELECT seq,headers_json FROM pzw7_archive_sections WHERE event_id=? AND label=?',id,s.label);
   if(!q||q.headers_json!==JSON.stringify(s.headers))throw Error('wks-catch-base');
   const rows=all(`SELECT a.player_id,a.seq,a.cells_json,a.round_key,p.first_name,p.last_name,r.placing,r.weight_g,r.source_ref,h.points,h.note,h.source_name,d.sector_points
    FROM pzw7_archive_section_rows a JOIN pzw7_players p ON p.id=a.player_id
    JOIN pzw7_player_results r USING(event_id,player_id,round_key)
    JOIN pzw7_historical_result h USING(event_id,player_id,round_key)
    JOIN pzw7_result_detail d USING(event_id,player_id,round_key)
    WHERE a.event_id=? AND a.section_seq=? ORDER BY a.seq`,id,q.seq);
   if(rows.length!==s.rows.length)throw Error('wks-catch-base');
   for(const [j,x] of rows.entries()){
    const a=s.rows[j],b=expected[i].rows[j];
    if(x.seq!==j||x.cells_json!==JSON.stringify(a.cells)||x.round_key!==a.round_key||
     x.first_name!==a.first_name||x.last_name!==a.last_name||x.source_name!==a.source||x.placing!==a.placing||
     x.weight_g!==null||x.points!==a.points||x.note!==a.note||x.source_ref!==a.source_ref||x.sector_points!==a.sector_points)throw Error('wks-catch-base');
    run('UPDATE pzw7_archive_section_rows SET cells_json=? WHERE event_id=? AND section_seq=? AND seq=?',JSON.stringify(b.cells),id,q.seq,j);
    run('UPDATE pzw7_historical_result SET note=? WHERE event_id=? AND player_id=? AND round_key=?',b.note,id,x.player_id,x.round_key);
   }
   run('UPDATE pzw7_archive_sections SET headers_json=? WHERE event_id=? AND seq=?',JSON.stringify(expected[i].headers),id,q.seq);
  }
  run('INSERT INTO pzw7_archive_migrations(id) VALUES(?)',mig);
  db.exec('COMMIT');
 }catch(err){
  db.exec('ROLLBACK');if(err.message!=='wks-catch-base')throw err;
 }
}
function applyVerifiedWKSTeams(db,store,e){
 const patch=wksSections(e,true),id=e.id,migration=id+'-verified-wks-team-v1';
 const get=(q,...a)=>db.prepare(q).get(...a),all=(q,...a)=>db.prepare(q).all(...a),run=(q,...a)=>db.prepare(q).run(...a);
 db.exec('BEGIN IMMEDIATE');
 try{
  if(get('SELECT 1 FROM pzw7_archive_migrations WHERE id=?',migration)){db.exec('COMMIT');return 'installed';}
  const meta=get('SELECT source_url,gp FROM pzw7_event_meta WHERE event_id=?',id);
  const event=get('SELECT event_date,status FROM pzw7_player_events WHERE id=?',id);
  const heads=all('SELECT seq,label,headers_json FROM pzw7_archive_sections WHERE event_id=? ORDER BY seq',id);
  const sourceCount=e.sections.reduce((sum,t)=>sum+t.rows.length,0);
  if(!meta||meta.gp!==0||meta.source_url!==e.source_url||event?.event_date!==e.event_date||event?.status!=='finished'||
   heads.length!==e.sections.length||!heads.every((h,i)=>h.seq===i&&h.label===e.sections[i].label&&h.headers_json===JSON.stringify(e.sections[i].headers))||
   get('SELECT count(*) n FROM pzw7_player_results WHERE event_id=?',id).n!==sourceCount||
   get('SELECT count(*) n FROM pzw7_archive_section_rows WHERE event_id=?',id).n!==sourceCount){
   db.exec('ROLLBACK');return 'legacy-conflict';
  }
  for(const [i,t] of patch.entries()){
   const seq=heads.length+i;
   run('INSERT INTO pzw7_archive_sections VALUES(?,?,?,?)',id,seq,t.label,JSON.stringify(t.headers));
   for(const [j,r] of t.rows.entries()){
    const players=all('SELECT id FROM pzw7_players WHERE first_name=? AND last_name=?',r.first_name,r.last_name);
    if(players.length!==1||get('SELECT 1 FROM pzw7_player_results WHERE event_id=? AND player_id=? AND round_key=?',id,players[0]?.id??'',r.round_key)){
     db.exec('ROLLBACK');return 'player-or-row-conflict';
    }
    const pid=players[0].id;
    store.setResult({player_id:pid,event_id:id,round_key:r.round_key,placing:r.placing,weight_g:null,source_ref:r.source_ref});
    run('INSERT INTO pzw7_historical_result VALUES(?,?,?,?,?,?,?)',pid,id,r.round_key,r.source,r.points,r.point_label,r.note);
    run('INSERT INTO pzw7_result_detail(player_id,event_id,round_key,station,sector_points) VALUES(?,?,?,?,?)',pid,id,r.round_key,'',r.sector_points);
    run('INSERT INTO pzw7_archive_section_rows VALUES(?,?,?,?,?,?)',id,seq,j,pid,r.round_key,JSON.stringify(r.cells));
   }
  }
  run('INSERT INTO pzw7_archive_migrations(id) VALUES(?)',migration);
  db.exec('COMMIT');return 'installed';
 }catch(err){
  db.exec('ROLLBACK');throw err;
 }
}


function fillDocumentedWKSRoundPlaces(db,e){
 const id=e.id;
 if(!wksMissingRoundPlaces.has(id))return 'not-required';
 const migration=id+'-verified-wks-round-places-v2';
 const previous=wksSections(e,true).slice(1),verified=wksSections(e).slice(1);
 const get=(q,...a)=>db.prepare(q).get(...a),all=(q,...a)=>db.prepare(q).all(...a),run=(q,...a)=>db.prepare(q).run(...a);
 db.exec('BEGIN IMMEDIATE');
 try{
  if(get('SELECT 1 FROM pzw7_archive_migrations WHERE id=?',migration)){db.exec('COMMIT');return 'installed';}
  if(!get('SELECT 1 FROM pzw7_archive_migrations WHERE id=?',id+'-verified-wks-team-v1')){db.exec('ROLLBACK');return 'base-not-installed';}
  const edits=[];
  for(const [i,t] of verified.entries())for(const [j,r] of t.rows.entries()){
   const old=previous[i].rows[j];
   const matched=all(`SELECT a.player_id,a.section_seq,a.seq,a.cells_json,v.placing,v.weight_g,v.source_ref,h.source_name,h.points,h.point_label,h.note,d.sector_points
      FROM pzw7_archive_section_rows a
      JOIN pzw7_archive_sections s ON s.event_id=a.event_id AND s.seq=a.section_seq
      JOIN pzw7_players p ON p.id=a.player_id
      JOIN pzw7_player_results v ON v.event_id=a.event_id AND v.player_id=a.player_id AND v.round_key=a.round_key
      JOIN pzw7_historical_result h ON h.event_id=a.event_id AND h.player_id=a.player_id AND h.round_key=a.round_key
      JOIN pzw7_result_detail d ON d.event_id=a.event_id AND d.player_id=a.player_id AND d.round_key=a.round_key
      WHERE a.event_id=? AND a.round_key=? AND s.label=? AND s.headers_json=? AND p.first_name=? AND p.last_name=?`,
      id,r.round_key,t.label,JSON.stringify(t.headers),r.first_name,r.last_name);
   const v=matched[0];
   if(matched.length!==1||v.weight_g!==null||v.source_name!==old.source||v.points!==old.points||v.point_label!==old.point_label||v.sector_points!==old.sector_points||
      v.placing!==null||v.source_ref!==old.source_ref||v.note!==old.note||v.cells_json!==JSON.stringify(old.cells)){
    db.exec('ROLLBACK');return 'legacy-conflict';
   }
   edits.push({v,r});
  }
  for(const {v,r} of edits){
   run('UPDATE pzw7_player_results SET placing=?,source_ref=? WHERE event_id=? AND player_id=? AND round_key=? AND placing IS NULL',r.placing,r.source_ref,id,v.player_id,r.round_key);
   run('UPDATE pzw7_archive_section_rows SET cells_json=? WHERE event_id=? AND section_seq=? AND seq=?',JSON.stringify(r.cells),id,v.section_seq,v.seq);
   run('UPDATE pzw7_historical_result SET note=? WHERE event_id=? AND player_id=? AND round_key=?',r.note,id,v.player_id,r.round_key);
  }
  run('INSERT INTO pzw7_archive_migrations(id) VALUES(?)',migration);
  db.exec('COMMIT');return 'installed';
 }catch(err){db.exec('ROLLBACK');throw err;}
}

function enrichDistrictFloatProtocol(db,store,e,protocol){
 const id=e.id,migration=id+'-verified-district-protocol-v1',legacy=e.sections;
 const patch=confirmedRows(e);
 if(patch.length&&addConfirmedNameResults(db,store,e)!=='installed')return 'legacy-confirmed-name-conflict';
 const old=legacy.flatMap((s,i)=>[...s.rows,...patch.filter(x=>x[0]===i).map(([,name,source,round_key,placing,weight_g,points,_unit,cells])=>{
  const [first_name,last_name]=name.split(' ');return {first_name,last_name,source,round_key,placing,weight_g,points,point_label:null,note:'',cells};
 })].map((r,j)=>({r,i,j})));
 const get=(q,...a)=>db.prepare(q).get(...a),all=(q,...a)=>db.prepare(q).all(...a),run=(q,...a)=>db.prepare(q).run(...a);
 const rows=protocol.sections.flatMap(s=>s.rows),key=r=>[r.first_name,r.last_name,r.round_key].join('|');
 db.exec('BEGIN IMMEDIATE');
 try{
  if(get('SELECT 1 FROM pzw7_archive_migrations WHERE id=?',migration)){db.exec('COMMIT');return 'installed';}
  const meta=get('SELECT * FROM pzw7_event_meta WHERE event_id=?',id);
  const event=get('SELECT * FROM pzw7_player_events WHERE id=?',id);
  const sections=all('SELECT * FROM pzw7_archive_sections WHERE event_id=? ORDER BY seq',id);
  const matches=all(`SELECT a.player_id,a.round_key,a.section_seq,a.seq,a.cells_json,p.first_name,p.last_name,r.placing,r.weight_g,r.source_ref,
   h.source_name,h.points,h.point_label,h.note,d.player_id AS detailed
   FROM pzw7_archive_section_rows a JOIN pzw7_players p ON p.id=a.player_id
   JOIN pzw7_player_results r USING(player_id,event_id,round_key)
   JOIN pzw7_historical_result h USING(player_id,event_id,round_key)
   LEFT JOIN pzw7_result_detail d USING(player_id,event_id,round_key)
   WHERE a.event_id=? ORDER BY a.section_seq,a.seq`,id);
  if(!meta||meta.source_url!==e.source_url||(protocol.venue&&meta.venue!==e.venue)||meta.notes!==(patch.length?confirmedNotes(e.note):e.note)||meta.gp!==0||
   event?.event_date!==e.event_date||sections.length!==legacy.length||!sections.every((s,i)=>s.seq===i&&s.label===legacy[i].label&&s.headers_json===JSON.stringify(legacy[i].headers))||
   matches.length!==old.length||matches.length+(protocol.additionalRows??0)!==rows.length||new Set(rows.map(key)).size!==rows.length||
   get('SELECT count(*) n FROM pzw7_player_results WHERE event_id=?',id).n!==matches.length||
   !matches.every((a,k)=>{const {r,i,j}=old[k];return a.section_seq===i&&a.seq===j&&a.cells_json===JSON.stringify(r.cells)&&key(a)===key(r)&&
    a.placing===r.placing&&a.weight_g===r.weight_g&&a.source_ref===e.source_url&&a.source_name===r.source&&
    a.points===r.points&&a.point_label===r.point_label&&a.note===r.note&&a.detailed===null;})){
   db.exec('ROLLBACK');return 'legacy-result-conflict';
  }
  const byKey=new Map(matches.map(a=>[key(a),a]));
  const newByKey=new Map(rows.map(r=>[key(r),r])),newIds=new Map();
  if(!matches.every(a=>{const r=newByKey.get(key(a));return r&&(a.weight_g===null||a.weight_g===r.weight_g);})){
   db.exec('ROLLBACK');return 'verified-source-conflict';
  }
  for(const r of rows.filter(r=>!byKey.has(key(r)))){
   const players=all('SELECT id FROM pzw7_players WHERE first_name=? AND last_name=?',r.first_name,r.last_name);
   if(players.length!==1||!r.source||!(r.weight_g>0)||get('SELECT 1 FROM pzw7_player_results WHERE player_id=? AND event_id=?',players[0]?.id??'',id)){
    db.exec('ROLLBACK');return 'new-individual-conflict';
   }
   newIds.set(key(r),players[0].id);
  }
  run('DELETE FROM pzw7_archive_section_rows WHERE event_id=?',id);
  run('DELETE FROM pzw7_archive_sections WHERE event_id=?',id);
  for(const [i,t] of protocol.sections.entries()){
   run('INSERT INTO pzw7_archive_sections VALUES(?,?,?,?)',id,i,t.label,JSON.stringify(t.headers));
   for(const [j,r] of t.rows.entries()){
    if(r.cells.length!==t.headers.length)throw Error('district-float-protocol-cell-count');
    const a=byKey.get(key(r)),pid=a?.player_id??newIds.get(key(r));
    if(a){
     run('UPDATE pzw7_player_results SET placing=?,weight_g=?,source_ref=? WHERE player_id=? AND event_id=? AND round_key=?',r.placing,r.weight_g,r.source_ref,pid,id,r.round_key);
     run('UPDATE pzw7_historical_result SET note=? WHERE player_id=? AND event_id=? AND round_key=?',r.note||'',pid,id,r.round_key);
    }else{
     store.setResult({player_id:pid,event_id:id,round_key:r.round_key,placing:r.placing,weight_g:r.weight_g,source_ref:r.source_ref,allowFractionalPlace:true});
     run('INSERT INTO pzw7_historical_result VALUES(?,?,?,?,?,?,?)',pid,id,r.round_key,r.source,null,null,r.note||'');
    }
    run('INSERT INTO pzw7_result_detail VALUES(?,?,?,?,?)',pid,id,r.round_key,r.station,r.sector_points);
    run('INSERT INTO pzw7_archive_section_rows VALUES(?,?,?,?,?,?)',id,i,j,pid,r.round_key,JSON.stringify(r.cells));
   }
  }
  run('UPDATE pzw7_event_meta SET source_url=?,notes=?,venue=? WHERE event_id=?',protocol.source_url,protocol.note,protocol.venue??meta.venue,id);
  run('INSERT INTO pzw7_archive_migrations(id) VALUES(?)',migration);
  db.exec('COMMIT');return 'installed';
 }catch(err){db.exec('ROLLBACK');throw err;}
}

// PZW7 owner confirmed the spelling; only previously source-only rows with
// this exact identity are attached. Neither existing player ID is merged.
const lipkaFirst='Mirosław',lipkaLast='Lipka Kozanka',lipkaName=lipkaFirst+' '+lipkaLast;
const lipkaSources=new Map([darlowo2016,...require('./archive-2014-2016-okreg-morskie-gpx.json').events]
 .filter(e=>e.open_sections?.some(s=>s.rows.some(r=>r.cells.includes(lipkaName))))
 .map(e=>[e.id,e]));
function lipkaLinkedSections(base){
 const sourceOnly=base.open_sections.find(t=>t.rows.some(r=>r.cells.includes(lipkaName)));
 if(!sourceOnly||!sourceOnly.rows.every(r=>r.player_id===null&&r.cells.includes(lipkaName)))throw Error('lipka-unlinked-source-mismatch');
 const darlowo=base.id===darlowo2016.id;
 const page=[18,4,11],round=['overall','T1','T2'];
 return base.sections.map((s,i)=>{
  const raw=sourceOnly.rows[i];
  if(!raw)throw Error('lipka-protocol-round-mismatch');
  const c=raw.cells;
  let cells,sector_points,note;
  if(darlowo){
   const [label,place,name,team,sector,fish,length,longest,points,sum]=c;
   if(label!==['Końcowa','Tura 1','Tura 2'][i]||Number(place)!==raw.placing)throw Error('lipka-darlowo-rank-mismatch');
   cells=i===0?[place,name,team,fish,length,longest,points,sum]:[place,name,team,sector,fish,length,longest,points,''];
   sector_points=i===0?Number(sum):raw.placing;
   note=i===0?'Morze Bałtyckie, Darłowo. Suma miejsc w sektorach: '+sum+'.':'Miejsce w sektorze '+sector+'.';
  }else{
   cells=c;sector_points=Number(c[7].replace(',','.'));
   note=c[2]+'. Suma miejsc w sektorach: '+c[7]+'. Wynik w punktach i centymetrach, nie w gramach.';
  }
  if(cells.length!==s.headers.length||!Number.isFinite(sector_points))throw Error('lipka-protocol-cell-mismatch');
  const r={first_name:lipkaFirst,last_name:lipkaLast,source:'LIPKA KOZANKA Mirosław',round_key:round[i],placing:raw.placing,weight_g:null,points:Number(c[darlowo?8:6].replace(/ /g,'')),point_label:'Punkty za ryby',note,cells,sector_points,
   source_ref:darlowo?base.source_url.split('#')[0]+'#page='+page[i]:base.source_url+'#page='+({'archive-morskie-okreg-gpx-2015-2016-po-mo':2,'archive-morskie-okreg-gpx-2015-2016-final':3,'archive-morskie-okreg-gpx-2016-roczna':3}[base.id])};
  const pos=s.rows.findIndex(x=>x.placing==null||x.placing>r.placing);
  const at=pos<0?s.rows.length:pos;
  return {...s,rows:[...s.rows.slice(0,at),r,...s.rows.slice(at)]};
 });
}
const lipkaOtherSections=base=>base.open_sections.filter(s=>!s.rows.some(r=>r.cells.includes(lipkaName)));
function linkLipkaArchive(db,store){
 const get=(q,...a)=>db.prepare(q).get(...a),all=(q,...a)=>db.prepare(q).all(...a),run=(q,...a)=>db.prepare(q).run(...a);
 const migration='pzw7-lipka-kozanka-confirmed-20261215-v1';
 db.exec('BEGIN IMMEDIATE');
 try{
  if(get('SELECT 1 FROM pzw7_archive_migrations WHERE id=?',migration)){db.exec('COMMIT');return 'installed';}
  const known=all('SELECT id FROM pzw7_players WHERE first_name=? AND last_name=?',lipkaFirst,lipkaLast);
  if(known.length!==1){db.exec('ROLLBACK');return 'profile-conflict';}
  const pid=known[0].id;
  for(const [id,base] of lipkaSources){
   const meta=get('SELECT source_url,notes FROM pzw7_event_meta WHERE event_id=?',id);
   if(!meta||meta.source_url!==base.source_url||meta.notes!==base.note)throw Error('lipka-existing-source-conflict');
   const previousCount=base.sections.reduce((n,t)=>n+t.rows.length,0);
   if(get('SELECT count(*) n FROM pzw7_player_results WHERE event_id=?',id).n!==previousCount||
    get(`SELECT 1 FROM pzw7_player_results r JOIN pzw7_players p ON p.id=r.player_id WHERE r.event_id=? AND p.first_name=? AND replace(p.last_name,'-',' ')=?`,id,lipkaFirst,lipkaLast))
    throw Error('lipka-existing-result-conflict');
   for(const [i,t] of lipkaLinkedSections(base).entries()){
    const s=base.sections[i],live=all('SELECT seq,cells_json FROM pzw7_archive_section_rows WHERE event_id=? AND section_seq=? ORDER BY seq',id,i);
    const heading=get('SELECT headers_json,label FROM pzw7_archive_sections WHERE event_id=? AND seq=?',id,i);
    if(!heading||heading.label!==s.label||heading.headers_json!==JSON.stringify(s.headers)||
     live.length!==s.rows.length||live.some((x,j)=>x.seq!==j||x.cells_json!==JSON.stringify(s.rows[j].cells)))throw Error('lipka-existing-section-conflict');
    const j=t.rows.findIndex(x=>x.first_name===lipkaFirst&&x.last_name===lipkaLast),r=t.rows[j];
    if(!r||!Number.isFinite(r.points))throw Error('lipka-source-row-conflict');
    run('UPDATE pzw7_archive_section_rows SET seq=seq+10000 WHERE event_id=? AND section_seq=? AND seq>=?',id,i,j);
    run('UPDATE pzw7_archive_section_rows SET seq=seq-9999 WHERE event_id=? AND section_seq=? AND seq>=10000',id,i);
    store.setResult({player_id:pid,event_id:id,round_key:r.round_key,placing:r.placing,weight_g:null,source_ref:r.source_ref});
    run('INSERT INTO pzw7_historical_result VALUES(?,?,?,?,?,?,?)',pid,id,r.round_key,r.source,r.points,r.point_label,r.note);
    run('INSERT INTO pzw7_result_detail VALUES(?,?,?,?,?)',pid,id,r.round_key,'',r.sector_points);
    run('INSERT INTO pzw7_archive_section_rows VALUES(?,?,?,?,?,?)',id,i,j,pid,r.round_key,JSON.stringify(r.cells));
   }
   if(id===darlowo2016.id)run('UPDATE pzw7_event_meta SET notes=? WHERE event_id=?',base.note.replace(' Jeden wynik pozostawiono bez powiązania z profilem zawodnika.',''),id);
  }
  run('INSERT INTO pzw7_archive_migrations(id) VALUES(?)',migration);
  db.exec('COMMIT');return 'installed';
 }catch(err){
  db.exec('ROLLBACK');
  if(/^lipka-existing-/.test(err.message))return err.message;
  throw err;
 }
}

const seasonMarine13='archive-2013-okreg-darlowko-morskie-gpx-roczna';
const seasonMarine13PDF='https://ompzw.pl/files/filesfile/1/file-898.pdf#page=1';
const seasonMarine13OriginalNote='Lokaty roczne i składy drużyn zgodne z relacją Koła; niezależne od klasyfikacji samych zawodów w Darłówku.';
const seasonMarine13Note=seasonMarine13OriginalNote+' Pięć zgodnych miejsc uzupełniono o dane z protokołu Okręgu: '+seasonMarine13PDF+'. Relacja Koła podaje 16. miejsce Jacka Doranta, a protokół Okręgu 15. miejsce. Do wyjaśnienia pozostawiono cytowane wcześniej miejsce bez przypisywania dodatkowych statystyk.';
const seasonMarine13Headers=['Miejsce','Zawodnik','Drużyna','Ryby [szt.]','Łączna długość [cm]','Najdłuższa ryba [cm]','Punkty za ryby','Suma miejsc sektorowych'];
// Full name and existing rank must both match; native measures are centimeters and points, not weight.
const seasonMarine13Data=[
 ['Piotr','Kozak',5,'I','39','1 684','54,2','2 074','20,0'],
 ['Piotr','Nowakowski',9,'II','33','1 445','54,7','1 775','23,0'],
 ['Bartłomiej','Szostakiewicz',10,'II','41','1 820','58,2','2 230','25,0'],
 ['Michejasz','Kujanek',11,'I','56','2 441','54,3','3 001','27,0'],
 ['Paweł','Zdanewicz',22,'II','41','1 783','50,2','2 193','40,0']
];
function seasonMarine13Sections(base){
 const [annual,...rest]=base.sections;
 const rows=annual.rows.map(r=>{
  const [first,last,rank,team,...stats]=seasonMarine13Data.find(x=>r.first_name===x[0]&&r.last_name===x[1]&&r.placing===x[2])??[];
  if(!first)return {...r,cells:[...r.cells,'','','','','','']};
  const cells=[...r.cells,'Koło 7 Warszawa Ochota '+team,...stats];
  return {...r,cells,source_ref:seasonMarine13PDF,points:Number(stats[3].replace(/ /g,'')),point_label:'Punkty za ryby',sector_points:Number(stats[4].replace(',','.')),note:'Dane roczne z protokołu Okręgu, bez przeliczania. Długości są w centymetrach.'};
 });
 return [{...annual,headers:seasonMarine13Headers,rows},...rest];
}
function enrichSeasonMarine13(db,base){
 const get=(q,...a)=>db.prepare(q).get(...a),all=(q,...a)=>db.prepare(q).all(...a),run=(q,...a)=>db.prepare(q).run(...a);
 const id=seasonMarine13,migration=id+'-verified-statistics-20261215-v1';
 db.exec('BEGIN IMMEDIATE');
 try {
  if(get('SELECT 1 FROM pzw7_archive_migrations WHERE id=?',migration)){db.exec('COMMIT');return 'installed';}
  const meta=get('SELECT source_url,notes,gp FROM pzw7_event_meta WHERE event_id=?',id);
  const old=base.sections[0],planned=seasonMarine13Sections(base)[0];
  const head=get('SELECT label,headers_json FROM pzw7_archive_sections WHERE event_id=? AND seq=0',id);
  const have=all(`SELECT s.player_id,s.round_key,s.seq,s.cells_json,p.first_name,p.last_name,r.placing,r.weight_g,r.source_ref,h.points,h.point_label,h.note,d.sector_points
      FROM pzw7_archive_section_rows s JOIN pzw7_players p ON p.id=s.player_id JOIN pzw7_player_results r USING(player_id,event_id,round_key)
      JOIN pzw7_historical_result h USING(player_id,event_id,round_key) LEFT JOIN pzw7_result_detail d USING(player_id,event_id,round_key)
      WHERE s.event_id=? AND s.section_seq=0 ORDER BY s.seq`,id);
  if(!meta||meta.gp!==0||meta.source_url!==base.source_url||meta.notes!==seasonMarine13OriginalNote||
     !head||head.label!==old.label||head.headers_json!==JSON.stringify(old.headers)||have.length!==6||
     planned.rows.filter(r=>r.source_ref===seasonMarine13PDF).length!==5||
     have.some((r,i)=>{const a=old.rows[i];return r.seq!==i||r.round_key!=='overall'||r.first_name!==a.first_name||r.last_name!==a.last_name||r.placing!==a.placing||
       r.cells_json!==JSON.stringify(a.cells)||r.weight_g!==null||r.points!==null||r.point_label!==a.point_label||r.sector_points!==null||r.note!==a.note||r.source_ref!==base.source_url;})){
    db.exec('ROLLBACK');return 'existing-source-conflict';
  }
  run('UPDATE pzw7_archive_sections SET headers_json=? WHERE event_id=? AND seq=0',JSON.stringify(planned.headers),id);
  for(const [i,r] of planned.rows.entries()){
   const pid=have[i].player_id;
   run('UPDATE pzw7_archive_section_rows SET cells_json=? WHERE event_id=? AND section_seq=0 AND seq=?',JSON.stringify(r.cells),id,i);
   if(r.source_ref!==seasonMarine13PDF)continue;
   run("UPDATE pzw7_player_results SET source_ref=? WHERE player_id=? AND event_id=? AND round_key='overall'",r.source_ref,pid,id);
   run("UPDATE pzw7_historical_result SET points=?,point_label=?,note=? WHERE player_id=? AND event_id=? AND round_key='overall'",r.points,r.point_label,r.note,pid,id);
   run('INSERT INTO pzw7_result_detail VALUES(?,?,?,?,?)',pid,id,'overall','',r.sector_points);
  }
  run('UPDATE pzw7_event_meta SET notes=? WHERE event_id=?',seasonMarine13Note,id);
  run('INSERT INTO pzw7_archive_migrations(id) VALUES(?)',migration);
  db.exec('COMMIT');return 'installed';
 }catch(e){db.exec('ROLLBACK');throw e;}
}

const fly2013DistrictSchedule=require('./archive-2024-2025-klub-mucha-spinning.json').verifiedFly2013DistrictSchedule;
function applyVerifiedFly2013DistrictSchedule(db,e){
 const patch=fly2013DistrictSchedule,id=patch.id;
 const get=(q,...p)=>db.prepare(q).get(...p),run=(q,...p)=>db.prepare(q).run(...p);
 if(!e||!patch)return 'missing-source';
 db.exec('BEGIN IMMEDIATE');
 try{
  const header=get('SELECT e.id,e.title,e.event_date,e.discipline,m.venue,m.source_url,m.notes,s.scope FROM pzw7_player_events e JOIN pzw7_event_meta m ON e.id=m.event_id LEFT JOIN pzw7_event_scope s ON e.id=s.event_id WHERE e.id=?',id);
  if(header?.event_date===patch.event_date&&header.title===patch.title&&header.venue===patch.venue&&header.source_url===e.source_url){
   if(header.notes===patch.note.replace('file-3642.pdf#page=56','file-3642.pdf#page=57'))run('UPDATE pzw7_event_meta SET notes=? WHERE event_id=?',patch.note,id);
   else if(header.notes!==patch.note)throw Error('fly-2013-district-event-conflict');
   db.exec('COMMIT');return 'installed';
  }
  if(!header||header.title!==e.title||header.event_date!==e.event_date||header.discipline!==e.discipline||header.venue!==e.venue||
    header.source_url!==e.source_url||header.notes!==e.note||
    get('SELECT 1 FROM pzw7_player_events WHERE id<>? AND event_date=? AND discipline=?',id,patch.event_date,e.discipline))
   throw Error('fly-2013-district-event-conflict');
  const current=db.prepare('SELECT p.first_name,p.last_name,r.placing FROM pzw7_player_results r JOIN pzw7_players p ON r.player_id=p.id WHERE r.event_id=? ORDER BY r.placing').all(id);
  if(JSON.stringify(current)!==JSON.stringify(e.sections[0].rows.map(({first_name,last_name,placing})=>({first_name,last_name,placing}))))
   throw Error('fly-2013-district-result-conflict');
  run('UPDATE pzw7_player_events SET title=?,event_date=? WHERE id=?',patch.title,patch.event_date,id);
  run('UPDATE pzw7_event_meta SET venue=?,notes=? WHERE event_id=?',patch.venue,patch.note,id);
  db.exec('COMMIT');return 'installed';
 }catch(err){db.exec('ROLLBACK');if(/^fly-2013-district-/.test(err.message))return err.message;throw err;}
}
const mysliborz2022Verified=require('./archive-national-team-2022-gaps.json').mysliborz2022Verified;
const zegrze2026Rounds=require('./archive-national-2026-team-aggregates.json').zegrze2026RoundCompletion;
const nationalMethodFeeder26Completions=require('./archive-2024-2025-klub-mucha-spinning.json').nationalMethodFeeder26Completions;
const verifiedArchivedFeederCompletions=require('./archive-national-sector-place-proofs.json').verifiedArchivedFeederCompletions;
const verifiedArchivedFlyCompletions=require('./archive-national-sector-place-proofs.json').verifiedArchivedFlyCompletions;
const verifiedArchivedIceCompletions=require('./archive-national-sector-place-proofs.json').verifiedArchivedIceCompletions;
const verifiedDistrictSpinningRoundCompletions=require('./archive-national-sector-place-proofs.json').verifiedDistrictSpinningRoundCompletions;
const verifiedNationalSpinningCompletions=require('./archive-national-sector-place-proofs.json').verifiedNationalSpinningCompletions;
const ice2025ParticipantId='archive-2025-02-28-national-podlodowe';
const ice2025MainSource='https://gks.pzw.pl/brepo/panel_repo/2025/03/03/fvvjal/calosc.pdf';
const ice2025RoundSources=['https://gks.pzw.pl/brepo/panel_repo/2025/03/03/azgqrt/1-turampp.pdf','https://gks.pzw.pl/brepo/panel_repo/2025/03/03/stgn8e/2tura-mpp.pdf'];
const ice2025ZimniewiczRows=[
 {round_key:'overall',placing:29,weight_g:3715,points:20,source_ref:ice2025MainSource+'#page=1',cells:['29','Piotr Zimniewicz','A / C','3715','20']},
 {round_key:'T1',placing:5,weight_g:3265,points:2,source_ref:ice2025RoundSources[0]+'#page=4',cells:['5','Piotr Zimniewicz','A','2','11','3265','2']},
 {round_key:'T2',placing:52,weight_g:450,points:18,source_ref:ice2025RoundSources[1]+'#page=5',cells:['52','Piotr Zimniewicz','C','18','11','450','18']},
].map((r,i)=>({...r,first_name:'Piotr',last_name:'Zimniewicz',source:'ZIMNIEWICZ Piotr',point_label:i?'Punkty sektorowe':'Suma punktów sektorowych',
 note:i?'Miejsce w całej turze: '+r.placing+'. Miejsce w sektorze '+r.cells[2]+': '+r.points+'. Numer startowy 11.':'Reprezentacja wg protokołu: Zimpio Fishing Team, Okręg Mazowiecki PZW w Warszawie.',sector_points:r.points}));
function withIce2025Zimniewicz(archiveIce){
 if(archiveIce.id!==ice2025ParticipantId)return archiveIce;
 return {...archiveIce,sections:archiveIce.sections.map((s,i)=>({...s,rows:[...s.rows,ice2025ZimniewiczRows[i]]}))};
}
function appendIce2025Zimniewicz(db,store){
 const id=ice2025ParticipantId,source=ice2025MainSource,old=verifiedArchivedIceCompletions.find(x=>x.id===id);
 const get=(q,...a)=>db.prepare(q).get(...a),all=(q,...a)=>db.prepare(q).all(...a),run=(q,...a)=>db.prepare(q).run(...a);
 const migration=id+'-verified-zimniewicz-v1';
 db.exec('BEGIN IMMEDIATE');
 try{
  if(get('SELECT 1 FROM pzw7_archive_migrations WHERE id=?',migration)){db.exec('COMMIT');return 'installed';}
  const meta=get('SELECT source_url,notes,gp FROM pzw7_event_meta WHERE event_id=?',id);
  const event=get('SELECT event_date,discipline FROM pzw7_player_events WHERE id=?',id);
  const players=all('SELECT id FROM pzw7_players WHERE first_name=? AND last_name=?','Piotr','Zimniewicz');
  const sections=all('SELECT seq,label,headers_json FROM pzw7_archive_sections WHERE event_id=? ORDER BY seq',id);
  const prior=all('SELECT section_seq,seq,cells_json FROM pzw7_archive_section_rows WHERE event_id=? ORDER BY section_seq,seq',id);
  if(meta?.source_url!==source||meta.notes!==old.note||meta.gp!==0||event?.event_date!=='2025-02-28'||event.discipline!=='Podlodowe'||players.length!==1||
     sections.length!==old.sections.length||prior.length!==9||get('SELECT count(*) n FROM pzw7_player_results WHERE event_id=?',id).n!==9||
     get('SELECT 1 FROM pzw7_player_results WHERE event_id=? AND player_id=?',id,players[0]?.id??'')||
     !old.sections.every((s,i)=>sections[i].seq===i&&sections[i].label===s.label&&sections[i].headers_json===JSON.stringify(s.headers)&&
       s.rows.every((r,j)=>prior.find(x=>x.section_seq===i&&x.seq===j)?.cells_json===JSON.stringify(r.cells)))){
   db.exec('ROLLBACK');return 'ice2025-baseline-conflict';
  }
  for(const [i,r] of ice2025ZimniewiczRows.entries()){
   const pid=players[0].id;
   store.setResult({player_id:pid,event_id:id,round_key:r.round_key,placing:r.placing,weight_g:r.weight_g,source_ref:r.source_ref});
   run('INSERT INTO pzw7_historical_result VALUES(?,?,?,?,?,?,?)',pid,id,r.round_key,r.source,r.points,r.point_label,r.note);
   run("INSERT INTO pzw7_result_detail(player_id,event_id,round_key,station,sector_points) VALUES(?,?,?,'',?)",pid,id,r.round_key,r.sector_points);
   run('INSERT INTO pzw7_archive_section_rows VALUES(?,?,?,?,?,?)',id,i,old.sections[i].rows.length,pid,r.round_key,JSON.stringify(r.cells));
  }
  run('INSERT INTO pzw7_archive_migrations(id) VALUES(?)',migration);
  db.exec('COMMIT');return 'installed';
 }catch(err){db.exec('ROLLBACK');throw err;}
}
const officialIceSupplementalSections=Object.fromEntries(verifiedArchivedIceCompletions.filter(x=>x.supplemental_sections).map(x=>[x.id,x.supplemental_sections]));
const cadre2025Id='archive-2024-national-spinning-kadra-2025';
function completedCadre2025(e){
 const rows=require('./archive-national.json').teamKadra2025Rows;
 return {...e,note:e.note.replace('Wyciąg obejmuje potwierdzony wynik WKS Siódemka Warszawa II.','Wyciąg obejmuje wyniki Robinson Team i WKS Siódemka Warszawa II według skorygowanego protokołu z 18 grudnia.'),sections:[{...e.sections[0],rows:[...rows,...e.sections[0].rows]}]};
}
const {marineDarlowoCompletions,marineAdditionalCompletions}=require('./archive-national.json');
const marineArchiveCompletions=[...marineDarlowoCompletions,...marineAdditionalCompletions];
const verifiedDarlowo2019RoundRanks=require('./archive-national.json').verifiedDarlowo2019RoundRanks;
function projectVerifiedDarlowo2019(e){
 return {...e,note:e.note+' W turach rozdzielono miejsca indywidualne i sektorowe. Wyciąg drużyn dotyczy tylko zespołów z udziałem zawodników Koła nr 7.',
  sections:e.sections.map((s,i)=>i===0?s:{...s,label:`Tura ${i} – klasyfikacja indywidualna`,
   headers:['Miejsce',...s.headers.slice(1,4),'Miejsce w sektorze',...s.headers.slice(4)],
   rows:s.rows.map(r=>{
    const placing=verifiedDarlowo2019RoundRanks[r.round_key][r.source];
    return {...r,placing,station:r.cells[3],sector_points:r.placing,cells:[String(placing),...r.cells.slice(1,4),r.cells[0],...r.cells.slice(4)]};
   }).sort((a,b)=>a.placing-b.placing)}),
  supplemental_sections:require('./archive-2024-2025-klub-mucha-spinning.json').nationalIceTeamSections[e.id]
 };
}
function applyVerifiedDarlowo2019Rounds(db,e){
 if(e.sections.length!==4)return 'base-unavailable';
 return applyVerifiedNationalMarineProjection(db,e,projectVerifiedDarlowo2019(e));
}
function applyVerifiedNationalMarineProjection(db,e,expected){
 const id=e.id,mig=id+'-verified-round-places-v1';
 const get=(q,...a)=>db.prepare(q).get(...a),all=(q,...a)=>db.prepare(q).all(...a),run=(q,...a)=>db.prepare(q).run(...a);
 db.exec('BEGIN IMMEDIATE');
 try{
  if(get('SELECT 1 FROM pzw7_archive_migrations WHERE id=?',mig)){db.exec('COMMIT');return 'installed';}
  const head=get('SELECT source_url,notes FROM pzw7_event_meta WHERE event_id=?',id);
  if(!head||head.source_url!==e.source_url||head.notes!==e.note)throw Error('national-marine-rounds-event-conflict');
  for(const [i,s] of e.sections.entries()){
   const q=get('SELECT label,headers_json FROM pzw7_archive_sections WHERE event_id=? AND seq=?',id,i);
   const rows=all(`SELECT a.player_id,a.seq,a.cells_json,a.round_key,p.first_name,p.last_name,r.placing,r.weight_g,h.points
    FROM pzw7_archive_section_rows a JOIN pzw7_players p ON p.id=a.player_id
    JOIN pzw7_player_results r USING(event_id,player_id,round_key)
    JOIN pzw7_historical_result h USING(event_id,player_id,round_key)
    WHERE a.event_id=? AND a.section_seq=? ORDER BY a.seq`,id,i);
   if(!q||q.label!==s.label||q.headers_json!==JSON.stringify(s.headers)||rows.length!==s.rows.length||
      !rows.every((r,j)=>{const a=s.rows[j];return r.seq===j&&r.cells_json===JSON.stringify(a.cells)&&r.round_key===a.round_key&&
       r.first_name===a.first_name&&r.last_name===a.last_name&&r.placing===a.placing&&r.weight_g===a.weight_g&&r.points===a.points;}))
    throw Error('national-marine-rounds-result-conflict');
   if(i===0)continue;
   const replacement=expected.sections[i];
   run('UPDATE pzw7_archive_sections SET label=?,headers_json=? WHERE event_id=? AND seq=?',replacement.label,JSON.stringify(replacement.headers),id,i);
   run('DELETE FROM pzw7_archive_section_rows WHERE event_id=? AND section_seq=?',id,i);
   for(const [j,newrow] of replacement.rows.entries()){
    const r=rows.find(x=>x.first_name===newrow.first_name&&x.last_name===newrow.last_name);
    if(!r||newrow.sector_points!==r.placing||
     run('UPDATE pzw7_player_results SET placing=? WHERE event_id=? AND player_id=? AND round_key=? AND placing=?',newrow.placing,id,r.player_id,r.round_key,r.placing).changes!==1)
      throw Error('national-marine-rounds-place-conflict');
    const d=get('SELECT station,sector_points FROM pzw7_result_detail WHERE event_id=? AND round_key=? AND player_id=?',id,r.round_key,r.player_id);
    if(d&&(d.station&&d.station!==newrow.station||d.sector_points!=null&&d.sector_points!==newrow.sector_points))
     throw Error('national-marine-rounds-detail-conflict');
    run(`INSERT INTO pzw7_result_detail(player_id,event_id,round_key,station,sector_points) VALUES(?,?,?,?,?)
      ON CONFLICT(player_id,event_id,round_key) DO UPDATE SET station=excluded.station,sector_points=excluded.sector_points`,
     r.player_id,id,r.round_key,newrow.station,newrow.sector_points);
    run('INSERT INTO pzw7_archive_section_rows VALUES(?,?,?,?,?,?)',id,i,j,r.player_id,r.round_key,JSON.stringify(newrow.cells));
   }
  }
  run('UPDATE pzw7_event_meta SET notes=? WHERE event_id=?',expected.note,id);
  run('INSERT INTO pzw7_archive_migrations(id) VALUES(?)',mig);
  db.exec('COMMIT');return 'installed';
 }catch(err){
  db.exec('ROLLBACK');if(err.message.startsWith('national-marine-rounds-'))return err.message;throw err;
 }
}
const verifiedNationalMarineRoundRows=require('./archive-national.json').verifiedNationalMarineRoundRows;
function projectVerifiedNationalMarineRounds(e){
 const proof=verifiedNationalMarineRoundRows[e.id].rounds;
 return {...e,note:e.note+' W protokołach tur rozdzielono miejsca indywidualne i lokalizację w sektorze. Pokazano też drużyny, w których startowali zawodnicy Koła nr 7.'+(verifiedNationalMarineRoundRows[e.id].extra_note??''),
  sections:e.sections.map((s,i)=>i===0?s:{...s,label:`Tura ${i} – klasyfikacja indywidualna`,
   headers:['Miejsce','Zawodnik','Reprezentacja',verifiedNationalMarineRoundRows[e.id].station_header??'Stanowisko','Miejsce w sektorze',...s.headers.slice(3)],
   rows:s.rows.map(r=>{
    const v=proof[r.round_key][r.source];
    if(!v||v.sector_points!==r.placing||(v.legacy_station??v.station)!==r.cells[2])throw Error('brak-zgodnego-protokołu-tury');
    return {...r,placing:v.placing,station:v.station,sector_points:v.sector_points,
     cells:[String(v.placing),r.cells[1],v.team,v.station,r.cells[0],...r.cells.slice(3)]};
   }).sort((a,b)=>a.placing-b.placing)}),
  supplemental_sections:require('./archive-2024-2025-klub-mucha-spinning.json').nationalIceTeamSections[e.id]
 };
}
const oldMarineGpp2015='archive-2015-national-morskie-gpp';
const duplicateMarineGpp2015=require('./archive-national.json').officialMarineGpp2015;
function officialMarine2015(e){
 return {...duplicateMarineGpp2015,id:e.id,title:e.title,
  note:duplicateMarineGpp2015.note+' Relacja Koła podaje 24. miejsce Piotra Kozaka, a końcowy protokół GKS 25. Przyjęto miejsce z protokołu GKS. Relacja Koła: '+e.source_url};
}
function unifyMarineGpp2015(db,store,e){
 const official=officialMarine2015(e),dup=duplicateMarineGpp2015,mig=e.id+'-one-official-season-v1';
 const get=(q,...a)=>db.prepare(q).get(...a),all=(q,...a)=>db.prepare(q).all(...a),run=(q,...a)=>db.prepare(q).run(...a);
 const check=(v)=>{if(!v)throw Error('marine-gpp-2015-source-conflict');};
 const snapshot=(x)=>{
  const event=get('SELECT * FROM pzw7_player_events WHERE id=?',x.id);
  const meta=get('SELECT * FROM pzw7_event_meta WHERE event_id=?',x.id);
  const table=all('SELECT * FROM pzw7_archive_sections WHERE event_id=?',x.id);
  const rows=all(`SELECT a.player_id,a.seq,a.section_seq,a.cells_json,p.first_name,p.last_name,r.round_key,r.placing,r.weight_g,r.source_ref,
    h.source_name,h.points,h.point_label,h.note FROM pzw7_archive_section_rows a JOIN pzw7_players p ON p.id=a.player_id
    JOIN pzw7_player_results r USING(event_id,player_id,round_key) JOIN pzw7_historical_result h USING(event_id,player_id,round_key)
    WHERE a.event_id=? ORDER BY a.seq`,x.id);
  const s=x.sections[0];
  check(event?.title===x.title&&event.event_date===x.event_date&&event.discipline===x.discipline&&event.status==='finished'&&
   meta?.source_url===x.source_url&&meta.venue===x.venue&&meta.notes===x.note&&meta.gp===0&&
   (get('SELECT scope FROM pzw7_event_scope WHERE event_id=?',x.id)?.scope??'national')==='national'&&
   table.length===1&&table[0].seq===0&&table[0].label===s.label&&table[0].headers_json===JSON.stringify(s.headers)&&
   rows.length===s.rows.length&&get('SELECT count(*) n FROM pzw7_player_results WHERE event_id=?',x.id).n===rows.length&&
   rows.every((r,i)=>{
    const a=s.rows[i];return r.seq===i&&r.section_seq===0&&r.cells_json===JSON.stringify(a.cells)&&r.source_ref===x.source_url&&
      r.first_name===a.first_name&&r.last_name===a.last_name&&r.round_key===a.round_key&&r.placing===a.placing&&r.weight_g===a.weight_g&&
      r.points===(a.points??null)&&r.point_label===(a.point_label??null)&&r.note===(a.note||'')&&r.source_name===a.source;
   }));
  return rows;
 };
 db.exec('BEGIN IMMEDIATE');
 try{
  if(get('SELECT 1 FROM pzw7_archive_migrations WHERE id=?',mig)){db.exec('COMMIT');return 'installed';}
  const before=snapshot(e);
  const duplicate=get('SELECT 1 FROM pzw7_player_events WHERE id=?',dup.id)?snapshot(dup):null;
  if(duplicate)for(const t of ['pzw7_player_registrations','pzw7_signup_requests','pzw7_gp_points','pzw7_result_detail'])
   check(!get('SELECT 1 FROM '+t+' WHERE event_id=?',dup.id));
  const table=official.sections[0];
  run('DELETE FROM pzw7_archive_section_rows WHERE event_id=?',e.id);
  check(run('UPDATE pzw7_archive_sections SET label=?,headers_json=? WHERE event_id=? AND seq=0',table.label,JSON.stringify(table.headers),e.id).changes===1);
  for(const [i,r] of table.rows.entries()){
   const matches=all('SELECT id FROM pzw7_players WHERE first_name=? AND last_name=?',r.first_name,r.last_name);
   check(matches.length===1);
   const id=matches[0].id,old=before.find(x=>x.player_id===id);
   if(duplicate)check(duplicate.some(x=>x.player_id===id));
   if(old){
    check(old.placing===r.placing||r.first_name==='Piotr'&&r.last_name==='Kozak'&&old.placing===24&&r.placing===25);
    check(run('UPDATE pzw7_player_results SET placing=?,source_ref=? WHERE event_id=? AND player_id=? AND round_key=?',r.placing,official.source_url,e.id,id,r.round_key).changes===1);
    check(run('UPDATE pzw7_historical_result SET source_name=?,points=?,point_label=?,note=? WHERE event_id=? AND player_id=? AND round_key=?',r.source,r.points,r.point_label,r.note,e.id,id,r.round_key).changes===1);
   }else{
    store.setResult({player_id:id,event_id:e.id,round_key:r.round_key,placing:r.placing,weight_g:r.weight_g,source_ref:official.source_url});
    run('INSERT INTO pzw7_historical_result VALUES(?,?,?,?,?,?,?)',id,e.id,r.round_key,r.source,r.points,r.point_label,r.note);
   }
   run('INSERT INTO pzw7_archive_section_rows VALUES(?,?,?,?,?,?)',e.id,0,i,id,r.round_key,JSON.stringify(r.cells));
  }
  check(run('UPDATE pzw7_event_meta SET venue=?,source_url=?,notes=? WHERE event_id=?',official.venue,official.source_url,official.note,e.id).changes===1);
  snapshot(official);
  if(duplicate){
   for(const t of ['pzw7_archive_section_rows','pzw7_archive_sections','pzw7_historical_result','pzw7_player_results','pzw7_event_meta','pzw7_event_scope'])
    run('DELETE FROM '+t+' WHERE event_id=?',dup.id);
   check(run('DELETE FROM pzw7_player_events WHERE id=?',dup.id).changes===1);
  }
  run('INSERT INTO pzw7_archive_migrations(id) VALUES(?)',mig);
  db.exec('COMMIT');return 'installed';
 }catch(err){
  db.exec('ROLLBACK');if(err.message==='marine-gpp-2015-source-conflict')return err.message;throw err;
 }
}

const marineVenueSourceNotes={
 'archive-2017-10-20-national-morskie-gpp':{
  venue:'Morze Bałtyckie – Władysławowo',
  note:' Miejscowość podaje terminarz PZW przy terminie 20–22.10, zgodnym z rozegranymi zawodami (https://pzw.org.pl/pliki/prezentacje/31/wiadomosci/143118/pliki/terminarz_imprez_miedzynarodowych_i_krajowych_na_rok_2017.pdf#page=4).'
 },
 'archive-2015-national-morskie-gpp-leba':{
  note:' Biuletyn Okręgu Wrocławskiego potwierdza rozegranie zawodów w marcu 2015 r. bez podania dni (https://pzw.org.pl/pliki/prezentacje/1562/cms/szablony/20124/pliki/biuletyn_2016.pdf#page=19).'
 }
};
function withMarineSourceNote(e){
 const extra=marineVenueSourceNotes[e.id];
 return extra?{...e,venue:extra.venue??e.venue,note:e.note+extra.note}:e;
}
const clubVenueEvidence={
 'archive-2014-06-21-muchowe-mk':{
  venue:'Lesko',
  note:' Miejscowość podaje sprawozdanie Okręgu (https://ompzw.pl/files/filesfile/1/file-3642.pdf#page=57), a relacja Koła potwierdza, że mistrzostwa kołowe rozegrano razem z okręgowymi.'
 },
 'archive-2014-06-21-muchowe-okreg-mo':{
  venue:'Lesko',
  note:' Miejscowość podaje sprawozdanie Okręgu (https://ompzw.pl/files/filesfile/1/file-3642.pdf#page=57). Dokument przy 3. miejscu Roberta Mularczyka podaje Koło nr 4; relacja Koła nr 7 wskazuje go jako zawodnika własnej drużyny. To rozbieżność źródeł; zachowano oryginalną tabelę i jej opis.'
 },
 'archive-2016-08-06-dogrywka-karpiowa':{
  venue:'Halinów',
  note:' Halinów potwierdza kołowy wykaz wyników (https://pzw7.ompzw.pl/artykul/2016-wyniki-gruntowe), który linkuje do protokołu z 6 sierpnia. Największego karpia o wadze 6 880 g złowił Łukasz Szczotek.'
 },
 'archive-2017-09-03-karpie':{
  note:' Największego karpia o wadze 7 600 g złowił Henryk Lipski. W relacji i kołowym wykazie nie podano łowiska.'
 },
 'archive-2009-club-splawik-gpx-wieliszew':{title:'Spławikowe GPx – Wieliszew (2009, biogram Piotra Kozaka)',note:' Biogram nie wskazuje Koła nr 7 jako organizatora; afiliacja w tych zawodach nie jest potwierdzona.'},
 'archive-2009-club-splawik-mk':{title:'Spławikowe Mistrzostwa Koła (2009, biogram Piotra Kozaka)',note:' Biogram nie wskazuje Koła nr 7 jako organizatora; afiliacja w tych zawodach nie jest potwierdzona.'},
 'archive-2009-club-morskie-mk-wladyslawowo':{title:'Morskie Mistrzostwa Koła – Władysławowo (2009, biogram Piotra Kozaka)',note:' Biogram nie wskazuje Koła nr 7 jako organizatora; afiliacja w tych zawodach nie jest potwierdzona.'},
 'archive-2009-okreg-podlodowe-mo':{note:' W biogramie podano skład, ale bez nazwy drużyny ani numeru koła.'},
 'archive-2026-10-10-serock-team':{
  note:' Z relacji Koła: 88 ryb (60 okoni i 28 szczupaków); największy szczupak miał 69,3 cm. Zwycięski team złowił 13 szczupaków, a drugi team 8 szczupaków i 1 okonia.'
 },
 'archive-2015-04-25-morskie-mk':{
  venue:'Morze Bałtyckie – Darłówek',
  note:' Miejscowość podaje kołowy wykaz podium (https://pzw7.ompzw.pl/artykul/podium-zawodow-mistrzowskich-i-gp); podium zgadza się z protokołem zawodów.'
 },
 'archive-2017-01-14-podlodowe-mk':{
  venue:'Jezioro Dziekanowskie',
  note:' Łowisko potwierdzają kołowy wykaz podium (https://pzw7.ompzw.pl/artykul/podium-zawodow-mistrzowskich-i-gp) i galeria z 14.01.2017 (https://pzw7.ompzw.pl/galeria/2017-mk-lod-dziekanow-14-01-2017).'
 }
};
function withClubVenueEvidence(e){
 const proof=clubVenueEvidence[e.id];
 return proof?{...e,title:proof.title??e.title,venue:proof.venue??e.venue,note:e.note+proof.note}:e;
}
const legionowo2011={
 id:'archive-2011-06-18-zegrze-okreg-spinning',
 oldId:'archive-2011-06-11-zegrze-okreg-spinning',
 note:' Protokoły sektorowe podają daty 18–19.06.2011. Starszy wpis z datą 11–12.06.2011 przedstawiał te same zawody.'
};
// Sector sheets of 2445.xls, 2447.xls and 2446.xls, in that order.
const legionowoBibBoat={
 1:{
  "Daniel Sobczak":["20","12"],
  "Remigiusz Tyszkiewicz":["19","1"],
  "Marcin Lisowski":["18","17"],
  "Adam Dąbrowski":["13","8"],
  "Ireneusz Salonek":["14","13"],
  "Michejasz Kujanek":["20","16"],
  "Bartłomiej Majewski":["18","8"],
  "Henryk Lipski":["28","14"],
  "Michał Fijałkowski":["8","8"],
  "Jan Frąckiewicz":["7","15"],
  "Halina Michalska":["25","3"]
 },
 2:{
  "Remigiusz Tyszkiewicz":["24","9"],
  "Michejasz Kujanek":["11","5"],
  "Marcin Lisowski":["5","11"],
  "Daniel Sobczak":["16","5"],
  "Henryk Lipski":["35","16"],
  "Adam Dąbrowski":["28","14"],
  "Jan Frąckiewicz":["4","10"],
  "Bartłomiej Majewski":["26","14"],
  "Michał Fijałkowski":["7","3"],
  "Ireneusz Salonek":["15","2"],
  "Halina Michalska":["29","14"]
 },
 3:{
  "Marcin Lisowski":["6","17"],
  "Halina Michalska":["30","3"],
  "Ireneusz Salonek":["25","14"],
  "Daniel Sobczak":["1","12"],
  "Jan Frąckiewicz":["6","8"],
  "Adam Dąbrowski":["36","6"],
  "Bartłomiej Majewski":["23","1"],
  "Michejasz Kujanek":["10","18"],
  "Michał Fijałkowski":["32","15"],
  "Henryk Lipski":["11","1"],
  "Remigiusz Tyszkiewicz":["29","12"]
 }
};
function legionowo2011Sections(sections){
 return sections.map(s=>{
  const round=s.label.match(/^Tura ([1-3]) – seniorzy$/)?.[1];
  if(!round)return s;
  const cells=c=>[...c.slice(0,4),...(legionowoBibBoat[round][c[1]]??['—','—']),...c.slice(4)];
  return {...s,headers:['Miejsce w turze',...s.headers.slice(1,4),'Numer startowy','Numer łodzi',...s.headers.slice(4).map(h=>h==='Punkty'?'Punkty za ryby':h)],
   rows:s.rows.map(r=>({...r,cells:cells(r.cells),...(r.display_cells?{display_cells:cells(r.display_cells)}:{})}))};
 });
}
const legacyCatchSourceIds=['archive-2011-rozan-okreg-spinning','archive-2010-okreg-splawik-roczna'];
function legacyCatchSourceProjection(e){
 if(e.id===legacyCatchSourceIds[0]){
  const sections=e.sections.map(t=>t.label==='Seniorzy – sektor B'?{...t,headers:[...t.headers,'Informacja z relacji'],
   rows:[...t.rows.map(r=>({...r,cells:[...r.cells,'—']})),{
    first_name:'Adam',last_name:'Dąbrowski',source:'Dąbrowski Adam',round_key:'T1',placing:null,weight_g:null,
    points:null,point_label:'',note:'Bez ryby; relacja nie podaje miejsca.',cells:['—','Adam Dąbrowski','Bez ryby'] }]}:t);
  return {...e,sections,note:'Wyciąg z opublikowanej relacji Koła nr 7: miejsca seniorów w sektorach i klasyfikacja juniorów. Relacja potwierdza start Adama Dąbrowskiego bez ryby, ale nie podaje jego miejsca, dziennej daty zawodów ani wag.'};
 }
 if(e.id===legacyCatchSourceIds[1]){
  const captions=['I – Kanał Żerański','II – łowisko niepotwierdzone','III – Zalew Wykrot','V – Kanał Żerański'];
  const sections=e.sections.map(t=>({...t,headers:[...t.headers.slice(0,2),
   ...captions.flatMap(x=>[x+' [g]',x+' – miejsce w sektorze']),...t.headers.slice(-2)]}));
  return {...e,sections,note:e.note+' Opisy pierwszych trzech startów sprawdzono w arkuszach po II i III eliminacjach (https://ompzw.pl/files/filesfile/1/file-530.xls i https://ompzw.pl/files/filesfile/1/file-531.xls). Karta końcowa mylnie przesuwa nazwy II i III o jeden start; ostatni ujęty start ma numer V. Arkusze nie wskazują łowiska II eliminacji. Nie dopisano wyniku IV eliminacji.'};
 }
 return null;
}
const spin2019Final=require('./archive-2019-okreg-spinning-season-final.json');
const serock20Id='archive-2020-10-10-national-serockowe-lowy';
function withXtraMarlinSerock20(serock20Base){
 // XtraMarlin's published 2020 final, p. 2: add the two confirmed profiles
 // in the same team. Jan Frąckiewicz appears for two crews; do not link either.
 const serock20Report='https://xtramarlin.pl/wyniki/pdf/wyniki67.pdf';
 const serock20Section=serock20Base.sections[0];
 const serock20Entries=[['Piotr','Nowakowski','Jacek Dorant'],['Jacek','Dorant','Piotr Nowakowski']].map(([first_name,last_name,partner])=>({
  first_name,last_name,source:last_name.toLocaleUpperCase('pl')+' '+first_name.toLocaleUpperCase('pl'),round_key:'overall',placing:54,weight_g:null,points:55,
  point_label:'Punkty za ryby',source_ref:serock20Report,note:'Wspólny wynik teamu Niezniszczalni, nie sumować podwójnie.',
  cells:['54','NIEZNISZCZALNI',first_name+' '+last_name,partner,'25','55','1','54,3','0']
 }));
 const serock20Rows=[...serock20Section.rows,...serock20Entries].sort((a,b)=>a.placing-b.placing);
 return {...serock20Base,verifiedResultSourceRefs:true,
  note:serock20Base.note+' Uzupełnienie teamu Niezniszczalni: '+serock20Report+'.',
  sections:[{...serock20Section,rows:serock20Rows}]};
}

const serock20Jan={
 first_name:'Jan',last_name:'Frąckiewicz',source:'FRĄCKIEWICZ JAN',round_key:'overall',placing:62,weight_g:null,points:21,
 point_label:'Punkty za ryby',source_ref:'https://xtramarlin.pl/wyniki/pdf/wyniki67.pdf#page=2',
 note:'Potwierdzony skład OLD BOY’S TEAM: Jan Frąckiewicz i Wojciech Szubierajski. Drugi zapis z protokołu nie został przypisany Janowi.',
 cells:['62',"OLD BOY'S TEAM",'Jan Frąckiewicz','Wojciech Szubierajski','29','21','1','20,1','0']
};
function withConfirmedSerock20Jan(e){
 const [s]=e.sections;
 return {...e,note:e.note+' Potwierdzono wynik Jana Frąckiewicza w OLD BOY’S TEAM (62. miejsce).',
  sections:[{...s,rows:[...s.rows,serock20Jan].sort((a,b)=>a.placing-b.placing)}]};
}
function applyConfirmedSerock20Jan(db,store,e){
 const id=e.id,mig=id+'-confirmed-old-boys-crew-v1',r=serock20Jan,patch=withConfirmedSerock20Jan(e);
 const get=(q,...a)=>db.prepare(q).get(...a),all=(q,...a)=>db.prepare(q).all(...a),run=(q,...a)=>db.prepare(q).run(...a);
 db.exec('BEGIN IMMEDIATE');
 try{
  if(get('SELECT 1 FROM pzw7_archive_migrations WHERE id=?',mig)){db.exec('COMMIT');return;}
  const meta=get('SELECT source_url,notes,gp FROM pzw7_event_meta WHERE event_id=?',id);
  const section=get('SELECT label,headers_json FROM pzw7_archive_sections WHERE event_id=? AND seq=0',id);
  const prior=all('SELECT seq,cells_json,round_key,player_id FROM pzw7_archive_section_rows WHERE event_id=? AND section_seq=0 ORDER BY seq',id);
  const names=all('SELECT id FROM pzw7_players WHERE first_name=? AND last_name=?',r.first_name,r.last_name);
  const [s]=e.sections;
  const idx=patch.sections[0].rows.indexOf(r);
  if(!get('SELECT 1 FROM pzw7_archive_migrations WHERE id=?',id+'-verified-niezniszczalni-v1')||
     meta?.source_url!==e.source_url||meta.notes!==e.note||meta.gp!==0||
     section?.label!==s.label||section.headers_json!==JSON.stringify(s.headers)||
     prior.length!==9||s.rows.length!==9||idx!==8||
     get('SELECT count(*) n FROM pzw7_player_results WHERE event_id=?',id).n!==prior.length||
     prior.some((p,i)=>p.seq!==i||p.round_key!=='overall'||p.cells_json!==JSON.stringify(s.rows[i].cells))||
     names.length!==1||get('SELECT 1 FROM pzw7_player_results WHERE event_id=? AND player_id=?',id,names[0].id)){
   db.exec('ROLLBACK');return;
  }
  const pid=names[0].id,karol=s.rows[8];
  store.setResult({player_id:pid,event_id:id,round_key:r.round_key,placing:r.placing,weight_g:null,source_ref:r.source_ref});
  run('INSERT INTO pzw7_historical_result VALUES(?,?,?,?,?,?,?)',pid,id,r.round_key,r.source,r.points,r.point_label,r.note);
  run('UPDATE pzw7_archive_section_rows SET seq=9 WHERE event_id=? AND section_seq=0 AND seq=8',id);
  run('INSERT INTO pzw7_archive_section_rows VALUES(?,?,?,?,?,?)',id,0,idx,pid,r.round_key,JSON.stringify(r.cells));
  run('UPDATE pzw7_historical_result SET note=? WHERE event_id=? AND player_id=? AND round_key=? AND note=?',
   'Wynik Karola Mazurka zachowano według protokołu. Figuruje w nim również nazwisko Jana Frąckiewicza, ale tego wiersza nie przypisano Janowi.',id,prior[8].player_id,karol.round_key,karol.note);
  run('UPDATE pzw7_event_meta SET notes=? WHERE event_id=?',patch.note,id);
  run('INSERT INTO pzw7_archive_migrations(id) VALUES(?)',mig);
  db.exec('COMMIT');
 }catch(err){db.exec('ROLLBACK');throw err;}
}

const legionowo2024TeamId='archive-2024-11-23-okreg-spinning-puchar-prezesa-legionowo';
function withConfirmedLegionowo2024Team(e){
 const [section]=e.sections;
 return {...e,note:e.note.replace('Nazwa drużyny i pole składu podają różne imiona partnera, dlatego wynik powiązano tylko z Danielem Sobczakiem.','Potwierdzony skład: Daniel Sobczak i Rafał Stankiewicz. Punkty i miejsce są wspólnym wynikiem drużyny.'),
  sections:[{...section,label:'Klasyfikacja końcowa – wynik drużyny',headers:[...section.headers,'Partner'],
   rows:section.rows.map(r=>({...r,cells:[...r.cells,'Rafał Stankiewicz']}))}]};
}
function expectedArchiveEvent(e){
 if(e.id==='archive-2013-05-04-zegrze-mk')return withZegrze2013Points(e);
 if(e.id===legionowo2024TeamId)return withConfirmedLegionowo2024Team(e);
 if(e.id===serock20Id)return withConfirmedSerock20Jan(withXtraMarlinSerock20(e));
 if(e.id==='archive-2016-05-21-serock-mk')return {...e,supplemental_sections:[...(e.supplemental_sections??[]),require('./archive-2016-serock-signed.json')]};
 if(spin2019Final[e.id])return {...e,...spin2019Final[e.id]};
 if(verifiedNationalTeamCatchCounts[e.id])return withVerifiedNationalTeamCatchCount(e);
 const legacy=legacyCatchSourceProjection(e);
 if(legacy)return legacy;
 if(e.id===legionowo2011.id)return {...e,sections:legionowo2011Sections(e.sections),
  supplemental_sections:require('./archive-2024-2025-klub-mucha-spinning.json').legacyDistrictTeams[legionowo2011.oldId]};
 if(e.id===turawa2013RoundOne.id)return withVerifiedTurawa2013StartNumbers(withVerifiedRoundPlaces(e));
 return withClubVenueEvidence(expectedArchiveProjection(e));
}

const nationalSpinningDetailedRounds={
 "archive-2016-05-13-national-spinning-gpp-san":{"T1|Daniel Sobczak":[27,13,2],"T2|Daniel Sobczak":[27,11,7]},
 "archive-2016-07-01-national-spinning-gpp-tresta":{"T1|Daniel Sobczak":[46,6,2],"T2|Daniel Sobczak":[46,6,10]},
 "archive-2016-08-05-national-spinning-gpp-olsztyn":{"T1|Daniel Sobczak":[42,41,2],"T2|Daniel Sobczak":[42,41,7]},
 "archive-2016-08-19-national-spinning-gpp-gorzow":{"T1|Daniel Sobczak":[47,12,1],"T2|Daniel Sobczak":[47,12,8]},
 "archive-2016-09-23-national-spinning-gpp-nogat":{"T1|Daniel Sobczak":[47,4,4],"T2|Daniel Sobczak":[47,4,11]},
 "archive-2016-10-13-national-spinning-mp-zegrze":{"T1|Daniel Sobczak":[5,16,3],"T2|Daniel Sobczak":[5,9,13],"T3|Daniel Sobczak":[5,6,19]},
 "archive-2017-04-28-national-spinning-gpp-san":{"T1|Paweł Kucharczuk":[15,46,1],"T1|Daniel Sobczak":[9,31,2],"T2|Daniel Sobczak":[9,11,7],"T2|Paweł Kucharczuk":[15,5,8]},
 "archive-2017-05-12-national-spinning-gpp-nogat":{"T2|Daniel Sobczak":[19,18,1],"T2|Paweł Kucharczuk":[92,6,4],"T1|Paweł Kucharczuk":[92,6,1],"T1|Daniel Sobczak":[19,18,3]},
 "archive-2017-06-23-national-spinning-gpp-orzysz":{"T1|Daniel Sobczak":[75,22,1],"T2|Daniel Sobczak":[75,22,8]},
 "archive-2017-07-14-national-spinning-gpp-zabkowice":{"T1|Paweł Kucharczuk":[77,16,1],"T1|Daniel Sobczak":[22,10,4],"T2|Daniel Sobczak":[22,10,10],"T2|Paweł Kucharczuk":[77,16,12]},
 "archive-2017-09-15-national-spinning-gpp-barlinek":{"T1|Daniel Sobczak":[40,20,1],"T1|Paweł Kucharczuk":[41,16,2],"T2|Paweł Kucharczuk":[41,16,7],"T2|Daniel Sobczak":[40,20,8]},
 "archive-2017-10-05-national-spinning-mp-sulejowski":{"T1|Daniel Sobczak":[71,19,2],"T1|Paweł Kucharczuk":[123,14,2],"T2|Paweł Kucharczuk":[123,5,11],"T2|Daniel Sobczak":[71,19,12],"T3|Daniel Sobczak":[71,1,24],"T3|Paweł Kucharczuk":[123,2,25]}
};
const nogat2017Round1='https://www.pzwelblag.pl/images/pdf/2017/sport/sgpp/Spinningowe%20Grand%20Prix%20Polski%20Puchar%20Nogatu%202017%20_%20I%20Tura.pdf';
const earlyNationalSpinningNumbers={
 "archive-2015-05-08-national-spinning-gpp":{"T1|Remigiusz Tyszkiewicz":[1,10,1,"podsektora"],"T2|Remigiusz Tyszkiewicz":[1,19,8,"podsektora"]},
 "archive-2015-06-20-national-spinning-gpp":{"T1|Remigiusz Tyszkiewicz":[94,35,2,"łodzi"],"T2|Remigiusz Tyszkiewicz":[94,35,6,"łodzi"]},
 "archive-2015-07-03-national-spinning-gpp":{"T1|Remigiusz Tyszkiewicz":[81,46,2,"łodzi"],"T2|Remigiusz Tyszkiewicz":[81,46,8,"łodzi"]},
 "archive-2015-08-08-national-spinning-gpp":{"T1|Remigiusz Tyszkiewicz":[93,30,4,"łodzi"],"T2|Remigiusz Tyszkiewicz":[93,30,11,"łodzi"]},
 "archive-2015-09-04-national-spinning-gpp":{"T1|Remigiusz Tyszkiewicz":[44,5,2,"łodzi"],"T2|Remigiusz Tyszkiewicz":[44,5,18,"łodzi"]},
 "archive-2015-10-01-national-spinning-mp":{"T1|Remigiusz Tyszkiewicz":[67,15,2,"łodzi"],"T2|Remigiusz Tyszkiewicz":[67,17,9,"łodzi"],"T3|Remigiusz Tyszkiewicz":[67,17,13,"łodzi"]},
 "archive-2015-05-15-national-spinning-elim-lajkonika":{"T1|Jan Frąckiewicz":[4,9,1,"podsektora"],"T1|Daniel Sobczak":[54,9,2,"podsektora"],"T1|Adam Dąbrowski":[52,3,2,"podsektora"],"T2|Daniel Sobczak":[54,7,7,"podsektora"],"T2|Adam Dąbrowski":[52,10,7,"podsektora"],"T2|Jan Frąckiewicz":[4,2,8,"podsektora"]},
 "archive-2015-05-29-national-spinning-elim-elblaga":{"T1|Daniel Sobczak":[14,16,1,"łodzi"],"T1|Jan Frąckiewicz":[4,5,1,"łodzi"],"T1|Adam Dąbrowski":[55,20,2,"łodzi"],"T2|Adam Dąbrowski":[55,20,7,"łodzi"],"T2|Daniel Sobczak":[14,7,8,"łodzi"],"T2|Jan Frąckiewicz":[4,5,8,"łodzi"]},
 "archive-2015-09-11-national-spinning-elim-czestochowy":{"T1|Jan Frąckiewicz":[42,6,1,"łodzi"],"T1|Daniel Sobczak":[47,2,2,"łodzi"],"T2|Daniel Sobczak":[47,2,6,"łodzi"],"T2|Jan Frąckiewicz":[42,6,7,"łodzi"]},
 "archive-2014-05-09-national-spinning-gpp-san":{"T1|Remigiusz Tyszkiewicz":[49,null,1,"łodzi"],"T1|Jan Frąckiewicz":[3,null,2,"łodzi"],"T2|Jan Frąckiewicz":[6,null,6,"łodzi"],"T2|Remigiusz Tyszkiewicz":[49,null,7,"łodzi"]},
 "archive-2014-06-20-national-spinning-gpp-dadaj":{"T1|Jan Frąckiewicz":[30,15,1,"łodzi"],"T1|Remigiusz Tyszkiewicz":[81,16,2,"łodzi"],"T2|Remigiusz Tyszkiewicz":[32,18,7,"łodzi"],"T2|Jan Frąckiewicz":[30,21,8,"łodzi"]},
 "archive-2014-07-04-national-spinning-gpp-mietkow":{"T1|Remigiusz Tyszkiewicz":[13,4,1,"łodzi"],"T1|Jan Frąckiewicz":[93,4,2,"łodzi"],"T2|Jan Frąckiewicz":[93,22,8,"łodzi"],"T2|Remigiusz Tyszkiewicz":[13,5,9,"łodzi"]},
 "archive-2014-08-16-national-spinning-gpp-slawa":{"T1|Remigiusz Tyszkiewicz":[41,8,2,"łodzi"],"T1|Jan Frąckiewicz":[35,12,4,"łodzi"],"T2|Jan Frąckiewicz":[35,24,8,"łodzi"],"T2|Remigiusz Tyszkiewicz":[41,9,11,"łodzi"]},
 "archive-2014-09-26-national-spinning-mp-przeczyce-paprocany-dzieckowice":{"T1|Jan Frąckiewicz":[57,4,2,"łodzi"],"T1|Remigiusz Tyszkiewicz":[94,13,3,"łodzi"],"T2|Jan Frąckiewicz":[57,12,9,"łodzi"],"T2|Remigiusz Tyszkiewicz":[94,3,10,"łodzi"],"T3|Remigiusz Tyszkiewicz":[94,11,20,"łodzi"],"T3|Jan Frąckiewicz":[57,6,22,"łodzi"]},
 "archive-2014-05-03-national-spinning-elim-lajkonika":{"T1|Adam Dąbrowski":[38,6,1,"podsektora"],"T1|Daniel Sobczak":[1,7,2,"podsektora"],"T2|Daniel Sobczak":[1,1,7,"podsektora"],"T2|Adam Dąbrowski":[38,6,8,"podsektora"]},
 "archive-2014-07-12-national-spinning-elim-sandacz-turawy":{"T1|Adam Dąbrowski":[16,7,1,"łodzi"],"T1|Daniel Sobczak":[31,13,2,"łodzi"]},
 "archive-2014-08-08-national-spinning-klubowe-mp-grudziadz":{"T1|Daniel Sobczak":[22,null,1,"łodzi"],"T1|Marcin Lisowski":[26,null,2,"podsektora"],"T1|Remigiusz Tyszkiewicz":[26,null,3,"łodzi"],"T2|Remigiusz Tyszkiewicz":[3,null,9,"łodzi"],"T2|Daniel Sobczak":[27,null,10,"podsektora"],"T2|Marcin Lisowski":[6,null,11,"łodzi"],"T3|Marcin Lisowski":[10,null,23,"łodzi"],"T3|Remigiusz Tyszkiewicz":[25,null,24,"podsektora"],"T3|Daniel Sobczak":[3,null,25,"łodzi"]}
};
function projectEarlyNationalSpinningDetails(e,proof){
 const sections=e.sections.map(s=>{
  if(!s.rows.some(r=>/^T[1-3]$/.test(r.round_key)))return s;
  const header=s.headers.findIndex(h=>h==='Stanowisko lub sektor'||/^Sektor/.test(h));
  if(header<0)throw Error('spinning-early-sector-column');
  const matched=s.rows.map(r=>{
   const values=proof[r.round_key+'|'+r.cells[1]];
   if(!values)throw Error('spinning-early-round-details-proof-missing');
   return values;
  });
  const kinds=[...new Set(matched.filter(([,n])=>n!=null).map(a=>a[3]))];
  if(kinds.length>1)throw Error('spinning-early-round-heterogenous');
  const location=kinds[0];
  return {...s,headers:['Miejsce w turze',...s.headers.slice(1).map((h,i)=>i+1===header?'Sektor':h),
     'Numer startowy',...(location?['Numer '+location]:[])],
   rows:s.rows.map((r,i)=>{
    const [bib,num]=matched[i],c=[...r.cells];
    const sector=c[header].match(/^([A-F])(?:[ -]?(\d+))?$/);
    if(!sector||sector[2]&&Number(sector[2])!==num)throw Error('spinning-early-location-conflict');
    c[header]=sector[1];
    return {...r,cells:[...c,String(bib),...(location?[num==null?'—':String(num)]:[])]};
   })};
 });
 return {...e,sections,note:e.note+' Numery startowe oraz numery łodzi i podsektorów pokazano tam, gdzie odpowiedni protokół je podaje.'};
}
function projectNationalSpinningDetails(e){
 const early=earlyNationalSpinningNumbers[e.id];
 if(early)return projectEarlyNationalSpinningDetails(withVerifiedRoundPlaces(e),early);
 const proof=nationalSpinningDetailedRounds[e.id];
 if(!proof)return null;
 const shore=e.id.endsWith('-gpp-san'),nogat=e.id==='archive-2017-05-12-national-spinning-gpp-nogat';
 const note=(nogat?e.note.replace(' Dla pierwszej tury Nogatu końcowy protokół podaje wynik i punkty sektorowe, ale nie miejsce w całej turze.','')+
  ' Indywidualne miejsca i liczbę ryb z I tury uzupełniono z osobnego protokołu organizatora: '+nogat2017Round1+'#page=6.':e.note)+
  ' Numery startowe i '+(shore?'numery stanowisk':'numery łodzi')+' przepisano z protokołów sektorowych.';
 const sections=e.sections.map(s=>{
  if(!s.rows.some(r=>/^T[1-3]$/.test(r.round_key)))return s;
  return {...s,headers:['Miejsce w turze',...s.headers.slice(1),'Numer startowy',shore?'Numer stanowiska':'Numer łodzi'],
   rows:s.rows.map(r=>{
    const numbers=proof[r.round_key+'|'+r.cells[1]];
    if(!numbers)throw Error('spinning-round-details-proof-missing');
    const [bib,boat]=numbers;
    const fishN=nogat&&r.round_key==='T1'?r.first_name==='Daniel'?[73,'2']:r.first_name==='Paweł'?[68,'3']:null:null;
    const cells=[...r.cells,String(bib),String(boat)];
    if(!fishN)return {...r,cells};
    cells[0]=String(fishN[0]);cells[6]=fishN[1];
    return {...r,placing:fishN[0],source_ref:nogat2017Round1+'#page=6',cells};
   }).sort((a,b)=>(a.placing??Infinity)-(b.placing??Infinity))};
 });
 const open=nogat?[...e.open_sections,{
  label:'Tura 1 – klasyfikacja drużynowa Koła nr 7',
  headers:['Miejsce','Drużyna','Punkty za ryby','Punkty sektorowe','Najdłuższa ryba [cm]'],
  rows:[{placing:34,player_id:null,cells:['34','WKS Siódemka Warszawa Ochota','590','71','24,0']}],
  source_url:nogat2017Round1+'#page=9'
 }]:e.open_sections;
 return {...e,note,sections,...(open?{open_sections:open}:{}),...(nogat?{allowVerifiedRoundPlaces:true,verifiedResultSourceRefs:true}:{})};
}
// Signed GKS sector and round protocols give the numbers of fish, not weights.
const officialSpinningFishCounts={
 'archive-2015-06-20-national-spinning-gpp':{T1:13,T2:15},
 'archive-2015-07-03-national-spinning-gpp':{T1:1,T2:1},
 'archive-2015-09-04-national-spinning-gpp':{T1:1,T2:4},
 'archive-2015-10-01-national-spinning-mp':{T1:0,T2:1,T3:1},
};
const san2015CatchId='archive-2015-05-08-national-spinning-gpp';
const verifiedSpinningFinalFishCounts={
 'archive-2017-05-12-national-spinning-gpp-nogat':{'Daniel Sobczak':[2,3],'Paweł Kucharczuk':[3,2]},
 'archive-2016-05-13-national-spinning-gpp-san':{"Daniel Sobczak":[5,0]},
 'archive-2016-07-01-national-spinning-gpp-tresta':{"Daniel Sobczak":[5,2]},
 'archive-2016-08-05-national-spinning-gpp-olsztyn':{"Daniel Sobczak":[7,15]},
 'archive-2016-08-19-national-spinning-gpp-gorzow':{"Daniel Sobczak":[5,5]},
 'archive-2016-09-23-national-spinning-gpp-nogat':{"Daniel Sobczak":[6,6]},
 'archive-2016-10-13-national-spinning-mp-zegrze':{"Daniel Sobczak":[3,10,7]},
 'archive-2017-04-28-national-spinning-gpp-san':{"Daniel Sobczak":[9,4],"Paweł Kucharczuk":[0,4]},
 'archive-2017-06-23-national-spinning-gpp-orzysz':{"Daniel Sobczak":[6,9]},
 'archive-2017-07-14-national-spinning-gpp-zabkowice':{"Daniel Sobczak":[3,15],"Paweł Kucharczuk":[11,8]},
 'archive-2017-09-15-national-spinning-gpp-barlinek':{"Daniel Sobczak":[15,1],"Paweł Kucharczuk":[3,15]},
 'archive-2017-10-05-national-spinning-mp-sulejowski':{"Daniel Sobczak":[7,3,7],"Paweł Kucharczuk":[2,4,2]},
 'archive-2014-06-20-national-spinning-gpp-dadaj':{'Jan Frąckiewicz':[7,1],'Remigiusz Tyszkiewicz':[8,6]},
 'archive-2015-05-29-national-spinning-elim-elblaga':{'Daniel Sobczak':[5,6],'Jan Frąckiewicz':[5,4]},
 'archive-2014-08-16-national-spinning-gpp-slawa':{'Jan Frąckiewicz':[1,1]},
 'archive-2014-08-08-national-spinning-klubowe-mp-grudziadz':{'Daniel Sobczak':[6,3,1],'Remigiusz Tyszkiewicz':[4,1,5],'Marcin Lisowski':[3,3,1]},
 'archive-2015-05-15-national-spinning-elim-lajkonika':{'Daniel Sobczak':[1,1]},
 'archive-2014-05-09-national-spinning-gpp-san':{'Jan Frąckiewicz':[1,2]},
 'archive-2014-07-04-national-spinning-gpp-mietkow':{'Jan Frąckiewicz':[6,4]},
 'archive-2014-09-26-national-spinning-mp-przeczyce-paprocany-dzieckowice':{'Remigiusz Tyszkiewicz':[18,1,3]},
};
const hasOfficialSpinningFishCounts=id=>officialSpinningFishCounts[id]||id===san2015CatchId||verifiedSpinningFinalFishCounts[id];
function withOfficialSpinningFishCounts(event){
 if(event.id===san2015CatchId){
  // The GKS report has a blank count beside NK in the first round.
  return {...event,note:event.note+' Protokół GKS potwierdza 7 ryb w II turze. W I nie podaje liczby ryb; nie obliczano sumy.',
   sections:event.sections.map(t=>({...t,headers:[...t.headers,'Ryby [szt.]'],
    rows:t.rows.map(r=>({...r,cells:[...r.cells,r.round_key==='T2'?'7':'—']}))}))};
 }
 const finalFish=verifiedSpinningFinalFishCounts[event.id];
 if(finalFish){
  const assert=require('node:assert/strict');
  const sums=new Map();
  for(const [name,counts] of Object.entries(finalFish)){
   for(const [i,count] of counts.entries()){
    const section=event.sections.find(t=>t.rows.some(r=>r.round_key==='T'+(i+1)));
    const row=section.rows.find(r=>r.first_name+' '+r.last_name===name);
    assert.equal(row.cells[section.headers.indexOf('Ryby [szt.]')],String(count),event.id+' '+name);
   }
   sums.set(name,counts.reduce((sum,n)=>sum+n,0));
  }
  return {...event,note:event.note+(/^archive-201[67]-/.test(event.id)?' W finale pokazano sumy liczby ryb z protokołów poszczególnych tur.':' W finale pokazano sumy liczby ryb z obu protokołów turowych.'),
   sections:event.sections.map(t=>({...t,rows:t.rows.map(r=>{
    const name=r.first_name+' '+r.last_name;
    if(r.round_key!=='overall'||!sums.has(name))return r;
    const cells=[...r.cells],i=t.headers.indexOf('Ryby [szt.]');
    assert.equal(cells[i],'');
    cells[i]=String(sums.get(name));
    return {...r,cells};
   })}))};
 }
 const counts=officialSpinningFishCounts[event.id];
 if(!counts)return event;
 const assert=require('node:assert/strict');
 return {...event,note:event.note+' Liczbę ryb w turach podano z protokołów GKS; w finale pokazano sumę '+(counts.T3===undefined?'obu tur.':'trzech tur.'),
  sections:event.sections.map(t=>({...t,headers:[...t.headers,'Ryby [szt.]'],
   rows:t.rows.map(r=>{
    assert.equal(r.first_name+' '+r.last_name,'Remigiusz Tyszkiewicz');
    assert.equal(r.weight_g,null);
    const count=r.round_key==='overall'?Object.values(counts).reduce((sum,n)=>sum+n,0):counts[r.round_key];
    assert(Number.isInteger(count)&&count>=0);
    return {...r,cells:[...r.cells,String(count)]};
   })}))};
}
function expectedArchiveProjection(e){
 if(e.id===wisla2012Id)return withWisla2012Round(withVerifiedRoundPlaces(e));
 const detailed=projectNationalSpinningDetails(e);
 if(detailed)return withOfficialSpinningFishCounts(detailed);
 if(e.id===oldMarineGpp2015)return officialMarine2015(e);
 if(verifiedNationalMarineRoundRows[e.id])return withMarineSourceNote(projectVerifiedNationalMarineRounds(e));
 if(e.id==='archive-2019-05-09-national-morskie-mp')return projectVerifiedDarlowo2019(e);
 const marineDarlowo=marineArchiveCompletions.find(x=>x.id===e.id);
 if(marineDarlowo){
  const {nationalIceTeamSections,legacyDistrictTeams}=require('./archive-2024-2025-klub-mucha-spinning.json');
  const supplemental=nationalIceTeamSections[e.id]??legacyDistrictTeams[e.id];
  const projection=withMarineSourceNote({...e,...marineDarlowo,completedMarineProtocol:true,...(supplemental?{supplemental_sections:supplemental}:{})});
  return e.id===leba2015Id?withVerifiedRoundPlaces(projection):projection;
 }
 if(e.id===marine2013.id)return {...e,...verifiedMarine2013,completedMarineProtocol:true};
 if(e.id===cadre2025Id)return completedCadre2025(e);
 if(e.id===mysliborz2022Verified.id)return {...e,...mysliborz2022Verified,completedNationalTeamProtocol:true};
 if(e.id===zegrze2026Rounds.id)return {...e,...zegrze2026Rounds,completedNationalTeamProtocol:true};
 const archiveFly=verifiedArchivedFlyCompletions.find(x=>x.id===e.id);
 if(archiveFly){const projection={...e,...archiveFly,completedMarineProtocol:true};return e.id===districtFly2013Id?withVerifiedRoundPlaces(projection):projection;}
 const archiveIce=verifiedArchivedIceCompletions.find(x=>x.id===e.id);
 if(archiveIce){
  const supplemental=archiveIce.supplemental_sections??require('./archive-2024-2025-klub-mucha-spinning.json').nationalIceTeamSections[e.id];
  const open=districtIceTeamProjections[e.id];
  return {...e,...withIce2025Zimniewicz(archiveIce),completedMarineProtocol:true,...(supplemental?{supplemental_sections:supplemental}:{}),...(open?{open_sections:open}:{})};
 }
 const districtSpin=verifiedDistrictSpinningRoundCompletions.find(x=>x.id===e.id);
 if(districtSpin)return {...e,...districtSpin,completedMarineProtocol:true,open_sections:districtSpinningProjections[e.id]};
 const nationalSpin=verifiedNationalSpinningCompletions.find(x=>x.id===e.id);
 if(nationalSpin)return {...e,...withVerifiedWarsaw2014FinalCounts(nationalSpin),completedMarineProtocol:true};
 const archiveFeeder=verifiedArchivedFeederCompletions.find(x=>x.id===e.id);
 if(archiveFeeder)return {...e,...archiveFeeder,completedMarineProtocol:true};
 const mf26=nationalMethodFeeder26Completions.find(x=>x.id===e.id);
 if(mf26)return {...e,...mf26,completedMarineProtocol:true};
 if(e.id===fly2013DistrictSchedule.id)return {...e,...fly2013DistrictSchedule,source_url:e.source_url};
 if(e.id===fullMiodunski24.id)return {...e,...fullMiodunski24,completedMarineProtocol:true};
 if(e.id===san24Completion.id)return {...e,...san24Completion,completedMarineProtocol:true};
 if(e.id===jeruzalMarch23Completion.id)return {...e,...jeruzalMarch23Completion,completedMarineProtocol:true};
 if(e.id===grebow21Full.id)return {...e,...grebow21Full,completedMarineProtocol:true};
 if(e.id===serock21Full.id)return {...withVerifiedRoundPlaces({...e,...serock21Full}),completedMarineProtocol:true};
 if(e.id===grebow19Full.id)return {...e,...grebow19Full,completedMarineProtocol:true};
 const fly2023=flyDistrict23Completions.find(x=>x.id===e.id);
 if(fly2023)return {...e,...fly2023,completedMarineProtocol:true,completedDistrictMucha:true,open_sections:districtSupplementalTeamProjections[e.id]};
 if(e.id===seasonMarine13)return {...e,sections:seasonMarine13Sections(e),open_sections:districtSupplementalTeamProjections[e.id],note:seasonMarine13Note};

 const lipka=lipkaSources.get(e.id);
 if(lipka)return {...e,sections:lipkaLinkedSections(lipka),open_sections:lipkaOtherSections(lipka),completedMarineProtocol:e.id===darlowo2016.id};

 if(wksDistrictTeams[e.id]){
  const base=withDistrictTeamRounds(e);
  return {...base,sections:[...base.sections,...withWKSCatchDetails(e)]};
 }
 if(districtTeamRoundProtocols[e.id])return withDistrictTeamRounds(e);
 const qualifier=[...qualifiers2016,...qualifiers2017].find(x=>x.id===e.id);
 if(qualifier){const projected=withQualifierFishCounts(qualifier);return {...e,sections:projected.sections,...(projected.open_sections?{open_sections:projected.open_sections}:{}),note:projected.note};}
 const full=[marine2013,darlowo2016,darlowek2015,wladyslawowo2015,darlowo2016autumn,zegrze2018october].find(x=>x.id===e.id);
 const open=districtSupplementalTeamProjections[e.id]??districtSpinningProjections[e.id]??districtIceTeamProjections[e.id]??require('./archive-2026-om-team.json').teamProjections[e.id];
 const districtFloat=districtFloatIndividuals[e.id];
 if(districtFloat)return {...e,...districtFloat,...(open?{open_sections:open}:{}),completedDistrictFloatProtocol:true};
 const historicFly=require('./archive-2024-2025-klub-mucha-spinning.json');
 const supplemental=historicFly.old2019Unlinked[e.id]??historicFly.verifiedFly2014Team[e.id]??historicFly.legacyDistrictTeams[e.id]??historicFly.nationalIceTeamSections[e.id];
 if(supplemental)return {...withVerifiedRoundPlaces(e),supplemental_sections:supplemental};
 return full?{...e,sections:full.sections,open_sections:full.open_sections,completedMarineProtocol:true}:open?{...e,open_sections:open}:withVerifiedRoundPlaces(e);
}
function completeWladyslawowo2013(db,store,e){
 const assert=require('node:assert/strict');
 const get=(q,...a)=>db.prepare(q).get(...a),all=(q,...a)=>db.prepare(q).all(...a),run=(q,...a)=>db.prepare(q).run(...a);
 const id=marine2013.id,legacy=e.sections[0];
 db.exec('BEGIN IMMEDIATE');
 try{
  if(get('SELECT 1 FROM pzw7_archive_migrations WHERE id=?',marine2013Migration)){db.exec('COMMIT');return 'installed';}
  const meta=get('SELECT * FROM pzw7_event_meta WHERE event_id=?',id);
  if(!meta||meta.source_url!==e.source_url||meta.notes!==e.note||meta.gp!==0)throw Error('wladyslawowo-2013-source-conflict');
  const sections=all('SELECT * FROM pzw7_archive_sections WHERE event_id=?',id);
  const old=all(`SELECT s.player_id,s.round_key,s.section_seq,s.seq,s.cells_json,p.first_name,p.last_name,r.placing,r.weight_g,h.points
   FROM pzw7_archive_section_rows s JOIN pzw7_players p ON p.id=s.player_id
   JOIN pzw7_player_results r USING(player_id,event_id,round_key)
   JOIN pzw7_historical_result h USING(player_id,event_id,round_key) WHERE s.event_id=?`,id);
  if(sections.length!==1||sections[0].seq!==0||sections[0].label!==legacy.label||sections[0].headers_json!==JSON.stringify(legacy.headers)||
     old.length!==1||old[0].section_seq!==0||old[0].seq!==0||old[0].cells_json!==JSON.stringify(legacy.rows[0].cells)||old[0].round_key!=='overall'||
     old[0].first_name!=='Piotr'||old[0].last_name!=='Nowakowski'||old[0].placing!==2||old[0].weight_g!==null||old[0].points!==null||
     get('SELECT count(*) n FROM pzw7_player_results WHERE event_id=?',id).n!==1)throw Error('wladyslawowo-2013-result-conflict');
  for(const [i,t] of marine2013.sections.entries()){
   if(i===0)run('UPDATE pzw7_archive_sections SET label=?,headers_json=? WHERE event_id=? AND seq=0',t.label,JSON.stringify(t.headers),id);
   else run('INSERT INTO pzw7_archive_sections VALUES(?,?,?,?)',id,i,t.label,JSON.stringify(t.headers));
   for(const [j,r] of t.rows.entries()){
    const players=all('SELECT id FROM pzw7_players WHERE first_name=? AND last_name=?',r.first_name,r.last_name);
    if(players.length!==1||r.cells.length!==t.headers.length)throw Error('wladyslawowo-2013-player-conflict');
    const pid=players[0].id;
    if(i===0&&j===0){
     if(pid!==old[0].player_id||r.placing!==2||r.round_key!=='overall'||r.weight_g!==null)throw Error('wladyslawowo-2013-player-conflict');
     run('UPDATE pzw7_historical_result SET points=?,point_label=? WHERE player_id=? AND event_id=? AND round_key=?',r.points,r.point_label,pid,id,r.round_key);
     run('UPDATE pzw7_archive_section_rows SET cells_json=? WHERE event_id=? AND section_seq=0 AND seq=0',JSON.stringify(r.cells),id);
    }else{
     store.setResult({player_id:pid,event_id:id,round_key:r.round_key,placing:r.placing,weight_g:r.weight_g,source_ref:marine2013.source_url});
     run('INSERT INTO pzw7_historical_result VALUES(?,?,?,?,?,?,?)',pid,id,r.round_key,r.source,r.points,r.point_label,r.note);
     run('INSERT INTO pzw7_archive_section_rows VALUES(?,?,?,?,?,?)',id,i,j,pid,r.round_key,JSON.stringify(r.cells));
    }
   }
  }
  assert.equal(get('SELECT count(*) n FROM pzw7_player_results WHERE event_id=?',id).n,18);
  run('UPDATE pzw7_event_meta SET source_url=?,notes=? WHERE event_id=?',marine2013.source_url,marine2013.note,id);
  run('INSERT INTO pzw7_archive_migrations(id) VALUES(?)',marine2013Migration);
  db.exec('COMMIT');return 'installed';
 }catch(err){db.exec('ROLLBACK');if(/^wladyslawowo-2013-/.test(err.message))return err.message;throw err;}
}

// Halinów Method Feeder 2026: ZOSW part 13 XII.1 (1 fish-weight point = 1 g).
// GPx: 25 May results PDF, final & sectors. MO: 29 June and 30 August
// round protocols report zero penalties; 31 August final matches their sums.
// Preserve original source cells, places and every previously stored weight.
// Halinów 28.06.2025: event notice file-8492 applies the then-current PZW
// Method Feeder rule XII.1. The original signed file-8535 p.1 has no penalties on either row.
const verifiedHalinowWeights={
 'archive-2025-06-28-halinow-okreg-method':{
  'overall/Lipski Henryk':12560,'overall/Fabisiak Maciej':8540
 },
 'archive-2026-05-23-halinow-okreg-method':{
  'overall/Wilk Paweł':36485,'overall/Fabisiak Maciej':8500,'overall/Lipski Henryk':11935
 },
 'archive-2026-06-27-halinow-okreg-method':{
  'overall/Fabisiak Maciej':54705,'overall/Lipski Henryk':29600,'overall/Wilk Paweł':23985,'overall/Lech Grzegorz':18195,
  'T1/Fabisiak Maciej':22710,'T1/Lipski Henryk':16460,'T1/Lech Grzegorz':18195,'T1/Wilk Paweł':14740,
  'T2/Fabisiak Maciej':31995,'T2/Lipski Henryk':13140,'T2/Wilk Paweł':9245
 }
};
function applyVerifiedHalinowWeights(db,events){
 const patch=db.prepare(`UPDATE pzw7_player_results AS r SET weight_g=?
  WHERE event_id=? AND round_key=? AND r.placing=? AND weight_g IS NULL AND source_ref=?
  AND EXISTS(SELECT 1 FROM pzw7_historical_result h JOIN pzw7_players p ON p.id=h.player_id
    WHERE h.event_id=r.event_id AND h.player_id=r.player_id AND h.round_key=r.round_key
    AND h.source_name=? AND h.point_label='Punkty za ryby' AND h.points=?
    AND p.first_name=? AND p.last_name=?)
  AND (SELECT count(*) FROM pzw7_players p WHERE p.first_name=? AND p.last_name=?)=1`);
 db.exec('BEGIN IMMEDIATE');
 try{
  for(const [id,expected] of Object.entries(verifiedHalinowWeights)){
   const event=events.find(e=>e.id===id);
   if(!event)continue;
   const rows=event.sections.flatMap(s=>s.rows);
   if(rows.length!==Object.keys(expected).length||new Set(rows.map(r=>r.round_key+'/'+r.source)).size!==rows.length||
      !rows.every(r=>expected[r.round_key+'/'+r.source]===r.points&&Number.isSafeInteger(r.placing)&&r.placing>0))continue;
   for(const r of rows)patch.run(r.points,id,r.round_key,r.placing,event.source_url,r.source,r.points,r.first_name,r.last_name,r.first_name,r.last_name);
  }
  db.exec('COMMIT');
 }catch(e){db.exec('ROLLBACK');throw e;}
}

function withVerifiedWarsaw2014FinalCounts(e){
 if(e.id!=='archive-2014-09-05-zegrze-national-spinning-gpp')return e;
 const assert=require('node:assert/strict');
 const proof={'Jan Frąckiewicz':[2,6],'Remigiusz Tyszkiewicz':[7,2]};
 const source='https://ompzw.pl/files/filesfile/1/file-691.pdf';
 assert.equal(e.source_url,source);
 for(const [name,counts] of Object.entries(proof))for(const [i,n] of counts.entries()){
  const t=e.sections.find(t=>t.rows.some(r=>r.round_key==='T'+(i+1)));
  const r=t.rows.find(r=>r.first_name+' '+r.last_name===name);
  assert.equal(r.cells[t.headers.indexOf('Ryby [szt.]')],String(n),name);
 }
 return {...e,note:e.note+' W finale zsumowano liczbę ryb z dwóch osobnych protokołów turowych.',
  sections:e.sections.map(t=>{
   if(!t.rows.every(r=>r.round_key==='overall'))return t;
   assert(!t.headers.includes('Ryby [szt.]'));
   return {...t,headers:[...t.headers,'Ryby [szt.]'],rows:t.rows.map(r=>{
    const counts=proof[r.first_name+' '+r.last_name];assert(counts);
    return {...r,cells:[...r.cells,String(counts[0]+counts[1])]};
   })};
  })};
}
function applyGuardedFinalCounts(db,e,patch,suffix='verified-final-counts-v1'){
 const {id}=e, migration=id+'-'+suffix;
 const get=(q,...a)=>db.prepare(q).get(...a),all=(q,...a)=>db.prepare(q).all(...a),run=(q,...a)=>db.prepare(q).run(...a);
 db.exec('BEGIN IMMEDIATE');
 try{
  if(get('SELECT 1 FROM pzw7_archive_migrations WHERE id=?',migration)){db.exec('COMMIT');return;}
  const [before]=e.sections,[after]=patch.sections, meta=get('SELECT source_url,notes FROM pzw7_event_meta WHERE event_id=?',id);
  const fields=get('SELECT * FROM pzw7_archive_sections WHERE event_id=? AND seq=0',id);
  const rows=all(`SELECT t.seq,t.player_id,t.round_key,t.cells_json,p.first_name,p.last_name,r.placing,r.weight_g,h.points
   FROM pzw7_archive_section_rows t JOIN pzw7_players p ON p.id=t.player_id
   JOIN pzw7_player_results r USING(player_id,event_id,round_key) JOIN pzw7_historical_result h USING(player_id,event_id,round_key)
   WHERE t.event_id=? AND t.section_seq=0 ORDER BY t.seq`,id);
  if(meta?.source_url!==e.source_url||meta.notes!==e.note||fields?.label!==before.label||fields.headers_json!==JSON.stringify(before.headers)||
     rows.length!==before.rows.length||!rows.every((r,i)=>{
      const x=before.rows[i];return r.seq===i&&r.first_name===x.first_name&&r.last_name===x.last_name&&r.round_key===x.round_key&&
       r.placing===x.placing&&r.weight_g===x.weight_g&&r.points===x.points&&r.cells_json===JSON.stringify(x.cells);
     })){db.exec('ROLLBACK');return;}
  run('UPDATE pzw7_archive_sections SET headers_json=? WHERE event_id=? AND seq=0',JSON.stringify(after.headers),id);
  if(id===legionowo2024TeamId&&after.label!==before.label)run('UPDATE pzw7_archive_sections SET label=? WHERE event_id=? AND seq=0',after.label,id);
  for(const [i,r] of after.rows.entries())run('UPDATE pzw7_archive_section_rows SET cells_json=? WHERE event_id=? AND section_seq=0 AND seq=?',
    JSON.stringify(r.cells),id,i);
  run('UPDATE pzw7_event_meta SET notes=? WHERE event_id=?',patch.note,id);
  run('INSERT INTO pzw7_archive_migrations(id) VALUES(?)',migration);
  db.exec('COMMIT');
 }catch(e){db.exec('ROLLBACK');throw e;}
}
// Official round tables list team fish counts even when the final protocol omits them.
const verifiedNationalTeamCatchCounts={
 'archive-2018-06-22-national-gpp-orzysz':[4,2],
 'archive-2018-07-07-national-gpp-martwa-wisla':[12,10],
 'archive-2018-09-14-national-gpp-sandacz-turawy':[0,0],
 'archive-2018-09-28-national-spinning-mp-zegrze':[13,9,10],
 'archive-2019-06-14-national-dragon-martwa-wisla':[9,12],
 'archive-2019-09-06-national-kongera-mysliborz':[2,3],
 'archive-2019-10-11-national-sandacz-turawy':[1,0],
 'archive-2019-09-19-national-spinning-mp-sulejow':[3,0,6]
};
function withVerifiedNationalTeamCatchCount(e){
 const assert=require('node:assert/strict');
 const [final,...rounds]=e.sections, counts=verifiedNationalTeamCatchCounts[e.id];
 const i=final.headers.indexOf('Ryby [szt.]');
 assert(i>=0&&counts.length===rounds.length&&final.rows.length===2);
 assert(final.rows.every(r=>r.round_key==='overall'&&r.cells[i]===''&&r.cells[1]==='WKS Siódemka Warszawa'));
 for(const [j,t] of rounds.entries()){
  const col=t.headers.indexOf('Ryby [szt.]');
  assert(col>=0&&t.rows.length===2&&t.rows.every(r=>r.round_key==='T'+(j+1)&&r.cells[col]===String(counts[j])));
 }
 const total=String(counts.reduce((sum,n)=>sum+n,0));
 return {...e,note:e.note.replace('W klasyfikacji końcowej nie podano liczby ryb.',
  'Liczba ryb w finale to suma z protokołów tur ('+counts.join(' + ')+' = '+total+').'),
  sections:[{...final,rows:final.rows.map(r=>({...r,cells:r.cells.map((c,j)=>j===i?total:c)}))},...rounds]};
}
const turawa2013RoundOne={id:'archive-2013-06-08-national-spinning-gpp-turawa',source:'https://www.yumpu.com/xx/document/view/36702949/sandacz-turawy-i-turapdf-59927-kb-pzw/2'};
function withVerifiedTurawa2013StartNumbers(event){
 const assert=require('node:assert/strict');
 const {id,source}=turawa2013RoundOne;
 assert.equal(event.id,id);
 const sections=event.sections.map(s=>{
  if(!s.rows.some(r=>r.round_key==='T1'))return s;
  assert.equal(s.rows.length,1,id);
  const [r]=s.rows;
  assert.deepEqual([r.first_name,r.last_name,r.placing,r.weight_g,r.points,...r.cells],
   ['Remigiusz','Tyszkiewicz',null,null,null,'—','Remigiusz Tyszkiewicz','Okręg Mazowiecki II','','48,0','','B'],id);
  assert.equal(s.headers[0],'Miejsce w sektorze',id);
  return {...s,headers:[...s.headers,'Numer startowy','Numer łodzi'],rows:[{...r,source_ref:source,
    note:'Numer startowy 9, numer łodzi 36. Protokół sektora B, I tura. Pole liczby ryb pozostaje puste.',
    cells:[...r.cells,'9','36']}]};
 });
 return {...event,verifiedResultSourceRefs:true,sections,
   note:event.note+' Numer startowy i numer łodzi w I turze: protokół sektora B z 8.06.2013, '+source+'.'};
}

function apply2022to2025(db,store){
 const first=require('./archive-2022-2025-batch1.json'),second=require('./archive-2022-2025-batch2.json'),next=require('./archive-2017-2018.json'),last=require('./archive-2019-2021.json');
 const a={events:[...first.events,...second.events,...next.events,...last.events,...require('./archive-2012-club.json').events,...require('./archive-2026-om-team.json').events,...require('./archive-2019-okreg-splawik-u20.json').events,...require('./archive-2025-okreg-splawik-early.json').events,...require('./archive-2017-2018-okreg-splawik-seniorzy.json').events,...require('./archive-2018-miodunski-towarzyskie.json').events,...require('./archive-2014-plock-puchar-wisly.json').events,...require('./archive-2024-wiosna-klub.json').events,...require('./archive-2023-2024-klub-wiosna-dodatki.json').events,...require('./archive-2024-2025-klub-miodunski-zeranski-wieliszew.json').events,...require('./archive-2024-2025-lasomin-miodunski.json').events,...require('./archive-2024-2025-klub-mucha-spinning.json').events,...require('./archive-2014-2016-okreg-morskie-gpx.json').events,...require('./archive-2026-okreg-method-gpx-season.json').events,...require('./archive-2024-okreg-mucha-seasons.json').events,...require('./archive-2022-2023-okreg-mucha-seasons.json').events,...require('./archive-2017-2021-okreg-mucha-seasons.json').events,...require('./archive-2014-2017-okreg-podlodowe-seasons.json').events,...require('./archive-2010-2011-okreg-podlodowe-seasons.json').events,...require('./archive-2019-2023-okreg-gpx-extra-snapshots.json').events,...require('./archive-2017-2022-okreg-spinning-roczna-snapshots.json').events,...require('./archive-2009-2012-okreg-klasyfikacje-xls.json').events,...require('./archive-2017-2024-okreg-splawik-snapshots.json').events,...require('./archive-2013-2016-okreg-splawik-snapshots.json').events,...require('./archive-2023-2025-okreg-spinning-team-snapshots.json').events,...require('./archive-2017-2025-okreg-spinning-snapshots.json').events,...earlyDistrictFloat.events,...require('./archive-2026-club.json').events,...require('./archive-club-recovered.json').events,...require('./archive-2015-kobialka-interclub.json').events,...require('./archive-zegrze-open-teams.json').events,...districtYouth2023to2025.events,...require('./archive-national.json').events,...require('./archive-international.json').events,...require('./archive-national-fly-qualifiers-2025.json').events,...require('./archive-national-fly-legacy.json').events,...require('./archive-national-2026-team-aggregates.json').events,...require('./archive-national-team-2018-2019.json').events,...require('./archive-national-team-2022-gaps.json').events,...require('./archive-national-team-2020-orzysz.json').events,...require('./archive-national-serock-lowy-2020-2025.json').events,...require('./archive-2022-club-serock-spinning-mk.json').events,...require('./archive-national-spinning-legacy.json').events,...require('./archive-national-spinning-2017.json').events,...require('./archive-national-spinning-2016.json').events,...require('./archive-national-spinning-2014.json').events,...require('./archive-national-spinning-2013.json').events,...require('./archive-national-spinning-2012.json').events,...require('./archive-national-spinning-2014-extras.json').events,...require('./archive-national-spinning-2015-extras.json').events,...iceSeason2018.events,...iceSeason2012.events],classifications:[...first.classifications,...second.classifications,...next.classifications,...last.classifications]};
 const attempt=f=>{try{return f()}catch(e){if(/Konflikt zawodów archiwalnych|Niejednoznaczna tożsamość w archiwum/.test(e.message))return e.message;throw e;}};
 const zeranski19='archive-2019-04-28-zeranski-feeder-mk';
 const results=a.events.map(e=>({id:e.id,status:attempt(()=>{
  if((e.id===zeranski19||e.id==='archive-2025-02-15-international-podlodowe-tamarack')&&!db.prepare('SELECT 1 FROM pzw7_archive_migrations WHERE id=?').get(e.id+'-source-v1')){
   const exact=db.prepare('SELECT count(*) n FROM pzw7_players WHERE first_name=? AND last_name=?');
   if(e.sections[0].rows.some(r=>exact.get(r.first_name,r.last_name).n!==1))
    throw Error('Niejednoznaczna tożsamość w archiwum: '+e.id);
  }
  return events.apply(db,store,{events:[e]},e.id+'-source-v1',1,e.sections.reduce((n,t)=>n+t.rows.length,0));
 })}));
 const legionowo2024Base=a.events.find(e=>e.id===legionowo2024TeamId);
 if(legionowo2024Base)applyGuardedFinalCounts(db,legionowo2024Base,withConfirmedLegionowo2024Team(legionowo2024Base),'confirmed-partner-v1');
 for(const id of legacyCatchSourceIds){
  const before=a.events.find(e=>e.id===id);
  const proof=legacyCatchSourceProjection(before);
  completeMarineProtocol(db,store,before,proof,proof.sections.reduce((n,t)=>n+t.rows.length,0));
 }
 const marineGpp2015Status=unifyMarineGpp2015(db,store,a.events.find(e=>e.id===oldMarineGpp2015));
 const fly2013DistrictScheduleStatus=applyVerifiedFly2013DistrictSchedule(db,a.events.find(e=>e.id===fly2013DistrictSchedule.id));
 applyVerifiedHalinowWeights(db,a.events);
 // Location explicitly confirmed by the Okręg's event gallery:
 // https://ompzw.pl/news/v-morskie-mistrzostwa-leba-26-27-03-2011r
 db.prepare('UPDATE pzw7_event_meta SET venue=? WHERE event_id=? AND source_url=? AND venue=?')
   .run('Łeba, Morze Bałtyckie','archive-2011-03-26-baltyk-okreg-morskie-mo',
     'https://pzw7.ompzw.pl/files/filesfile/1/file-2441.xls','Morze Bałtyckie');

 // The club confirmed the date and venue separately from the end-of-year podium source.
 const lasomin2024Id='archive-2024-karpiowe-mistrzostwa-kola';
 const lasomin2024Source='https://pzw7.ompzw.pl/artykul/karpiowe-i-feederowe-wyniki-gpx-i-mistrzostw-kola-2024';
 db.prepare(`UPDATE pzw7_event_meta SET venue=?,notes=?
   WHERE event_id=? AND source_url=? AND gp=0
   AND (COALESCE(venue,'')='' OR (venue='Lasomin' AND notes=?))
   AND EXISTS (SELECT 1 FROM pzw7_player_events e WHERE e.id=pzw7_event_meta.event_id AND e.event_date=? AND e.status='finished')`)
   .run('Lasomin','Oficjalne podsumowanie Koła nr 7 publikuje podium, ale nie podaje wag ani punktów. Data i łowisko potwierdzone przez Koło. To klasyfikacja mistrzostw, odrębna od rocznego GPx i od zawodów GPx w Lasominie.',
     lasomin2024Id,lasomin2024Source,'Oficjalne podsumowanie Koła nr 7 publikuje podium, ale nie podaje daty dziennej, wag ani punktów. Łowisko Lasomin potwierdzone przez Koło. To klasyfikacja mistrzostw, odrębna od rocznego GPx i od zawodów GPx w Lasominie.','2024');
 db.prepare(`UPDATE pzw7_player_events SET event_date=?
   WHERE id=? AND event_date=? AND status='finished'
   AND EXISTS (SELECT 1 FROM pzw7_event_meta m WHERE m.event_id=pzw7_player_events.id AND m.source_url=? AND m.venue=? AND m.gp=0)`)
   .run('2024-06-08',lasomin2024Id,'2024',lasomin2024Source,'Lasomin');

 // Source describes Brzóze as a friendly event after GP had ended.
 db.prepare('UPDATE pzw7_event_meta SET gp=0 WHERE event_id=? AND source_url=? AND gp=1').run('archive-2015-11-14-brzoze','https://pzw7.ompzw.pl/artykul/2015-spinning-brzoze-14-11-2015');
 const gp=a.classifications.map(c=>({id:c.id,status:attempt(()=>historical.apply(db,store,{events:[],classifications:[c]},c.id+'-source-v1',0,0,c.rows.length))}));
 correctGrzegorzewice2019(db);
 correctZegrze2015(db);
 addMatuszewski2013(db,store);
 addSzolucha2013(db,store);
 addZegrze2013Points(db,store,a.events.find(e=>e.id==='archive-2013-05-04-zegrze-mk'));
 const darlowo2019=a.events.find(e=>e.id==='archive-2019-05-09-national-morskie-mp');
 const marine2019=completeDarlowo2019(db,store,darlowo2019);
 const marine2019RoundsStatus=applyVerifiedDarlowo2019Rounds(db,darlowo2019);
 const marineNationalRoundStatuses=a.events.filter(e=>verifiedNationalMarineRoundRows[e.id]).map(e=>({id:e.id,status:applyVerifiedNationalMarineProjection(db,e,projectVerifiedNationalMarineRounds(e))}));
 const wladyslawowo2013=completeWladyslawowo2013(db,store,a.events.find(e=>e.id===marine2013.id));
 const marine2013RoundsStatus=wladyslawowo2013==='installed'?applyVerifiedMarine2013(db,a.events.find(e=>e.id===marine2013.id)):'base-unavailable';
 const darlowo2016status=completeMarineProtocol(db,store,a.events.find(e=>e.id===darlowo2016.id),darlowo2016,24);
 const darlowek2015status=completeMarineProtocol(db,store,a.events.find(e=>e.id===darlowek2015.id),darlowek2015,18);
 const wladyslawowo2015status=completeMarineProtocol(db,store,a.events.find(e=>e.id===wladyslawowo2015.id),wladyslawowo2015,27);
 const darlowo2016autumnstatus=completeMarineProtocol(db,store,a.events.find(e=>e.id===darlowo2016autumn.id),darlowo2016autumn,27);
 const zegrze2018octoberstatus=completeMarineProtocol(db,store,a.events.find(e=>e.id===zegrze2018october.id),zegrze2018october,14);
 const roundPlaces=a.events.filter(e=>e.id===wlf2025Id||(e.id!==serock21Full.id&&auditedClubSectorPlaces[e.id])||(e.id!==leba2015Id&&e.id!==districtFly2013Id&&printedSectorPlaces[e.id])||hasDistrictFloatRoundProof(e.id)||teamRoundPlaces[e.id]||individualRoundPlaces[e.id]||spin2012SectorPlaces[e.id]||historicalSectorPlaceProofs[e.id]).map(e=>({id:e.id,status:applyVerifiedRoundPlaces(db,e)}));
 const turawa2013Base=withVerifiedRoundPlaces(a.events.find(e=>e.id===turawa2013RoundOne.id));
 completeMarineProtocol(db,store,turawa2013Base,withVerifiedTurawa2013StartNumbers(turawa2013Base),3,'-verified-first-round-details-v1');
 const wisla2012=withVerifiedRoundPlaces(a.events.find(e=>e.id===wisla2012Id));
 completeMarineProtocol(db,store,wisla2012,withWisla2012Round(wisla2012),6);
 const qualified2016=qualifiers2016.map(q=>({id:q.id,status:completeMarineProtocol(db,store,a.events.find(e=>e.id===q.id),q,q.sections.reduce((n,t)=>n+t.rows.length,0))}));
 const qualified2017=qualifiers2017.map(q=>({id:q.id,status:completeMarineProtocol(db,store,a.events.find(e=>e.id===q.id),q,q.sections.reduce((n,t)=>n+t.rows.length,0))}));
 for(const q of [...qualifiers2016,...qualifiers2017].filter(q=>qualifierFishCounts[q.id])){
  completeMarineProtocol(db,store,q,withQualifierFishCounts(q),q.sections.reduce((n,t)=>n+t.rows.length,0),'-verified-qualifier-fish-counts-v1');
 }
 const wksDistrictStatus=a.events.filter(e=>wksDistrictTeams[e.id]).map(e=>({id:e.id,status:applyVerifiedWKSTeams(db,store,e),roundPlaces:fillDocumentedWKSRoundPlaces(db,e)}));
 for(const e of a.events.filter(e=>districtTeamRoundProtocols[e.id]))applyDistrictTeamRounds(db,e);
 for(const e of a.events.filter(e=>wksCatchDetails[e.id]))applyWKSCatchDetails(db,e);
 const districtFloatStatus=a.events.filter(e=>districtFloatIndividuals[e.id]).map(e=>({id:e.id,status:enrichDistrictFloatProtocol(db,store,e,districtFloatIndividuals[e.id])}));
 const lipkaStatus=darlowo2016status==='installed'?linkLipkaArchive(db,store):'base-unavailable';
 // This is a distinction, not a row with an invented finish position.
 if(lipkaStatus==='installed'){
  const previous=darlowo2016.note.replace(' Jeden wynik pozostawiono bez powiązania z profilem zawodnika.','');
  db.prepare('UPDATE pzw7_event_meta SET notes=? WHERE event_id=? AND source_url=? AND notes=?')
    .run(previous+' Nagrodę Fair Play otrzymał Łukasz Nowakowski z Koła nr 7 (relacja Okręgu: https://ompzw.pl/files/filesfile/1/file-1528.pdf#page=4).',
      darlowo2016.id,darlowo2016.source_url,previous);
 }

 const fullMiodunski24Status=completeMarineProtocol(db,store,a.events.find(e=>e.id===fullMiodunski24.id),fullMiodunski24,40);
 const san24CompletionStatus=completeMarineProtocol(db,store,a.events.find(e=>e.id===san24Completion.id),san24Completion,6);
 const jeruzalMarch23CompletionStatus=completeMarineProtocol(db,store,a.events.find(e=>e.id===jeruzalMarch23Completion.id),jeruzalMarch23Completion,8);
 const grebow21FullStatus=completeMarineProtocol(db,store,a.events.find(e=>e.id===grebow21Full.id),grebow21Full,52);
 const mysliborz2022Status=completeMarineProtocol(db,store,a.events.find(e=>e.id===mysliborz2022Verified.id),mysliborz2022Verified,6);
 const zegrze2026RoundStatus=completeMarineProtocol(db,store,a.events.find(e=>e.id===zegrze2026Rounds.id),zegrze2026Rounds,8);
 const archivedFlyStatus=verifiedArchivedFlyCompletions.map(x=>({id:x.id,status:completeMarineProtocol(db,store,withVerifiedRoundPlaces(a.events.find(e=>e.id===x.id)),x,x.sections.reduce((sum,s)=>sum+s.rows.length,0))}));
 if(archivedFlyStatus.some(x=>x.id===districtFly2013Id&&x.status==='installed')){
  const base=a.events.find(e=>e.id===districtFly2013Id);
  const proof=verifiedArchivedFlyCompletions.find(x=>x.id===districtFly2013Id);
  roundPlaces.push({id:base.id,status:applyVerifiedRoundPlaces(db,{...base,...proof})});
 }
 for(const q of Object.values(spin2019Final)){const e=a.events.find(e=>e.id===q.id);if(e)completeMarineProtocol(db,store,e,q,q.sections.reduce((n,s)=>n+s.rows.length,0),'-district-season-final-v1');}
 const archivedIceStatus=verifiedArchivedIceCompletions.map(x=>({id:x.id,status:completeMarineProtocol(db,store,withVerifiedRoundPlaces(a.events.find(e=>e.id===x.id)),x,x.sections.reduce((sum,s)=>sum+s.rows.length,0))}));
 appendIce2025Zimniewicz(db,store);
 const districtSpinningRoundsStatus=verifiedDistrictSpinningRoundCompletions.map(x=>({id:x.id,status:completeMarineProtocol(db,store,withVerifiedRoundPlaces(a.events.find(e=>e.id===x.id)),x,x.sections.reduce((sum,s)=>sum+s.rows.length,0))}));
 const nationalSpinningDetailStatuses=a.events.filter(e=>nationalSpinningDetailedRounds[e.id]||earlyNationalSpinningNumbers[e.id]).map(e=>{
  const proof=projectNationalSpinningDetails(e), baseline=earlyNationalSpinningNumbers[e.id]?withVerifiedRoundPlaces(e):e;
  const rowCount=proof.sections.reduce((n,t)=>n+t.rows.length,0);
  const status=completeMarineProtocol(db,store,baseline,proof,rowCount);
  if(status==='installed'&&hasOfficialSpinningFishCounts(e.id)){
   const final=withOfficialSpinningFishCounts(proof);
   if(e.id==='archive-2017-05-12-national-spinning-gpp-nogat'){
    // Preserve independent first-round links; only the final table gains totals.
    applyGuardedFinalCounts(db,proof,final);
    return {id:e.id,status};
   }
   return {id:e.id,status:completeMarineProtocol(db,store,proof,final,rowCount,'-fish-counts-v1')};
  }
  return {id:e.id,status};
 });
 const nationalSpinningRoundsStatus=verifiedNationalSpinningCompletions.map(x=>{
  const count=x.sections.reduce((sum,s)=>sum+s.rows.length,0);
  const status=completeMarineProtocol(db,store,withVerifiedRoundPlaces(a.events.find(e=>e.id===x.id)),x,count);
  if(status==='installed'&&x.id==='archive-2014-09-05-zegrze-national-spinning-gpp')applyGuardedFinalCounts(db,x,withVerifiedWarsaw2014FinalCounts(x));
  return {id:x.id,status};
 });
 for(const e of a.events.filter(e=>verifiedNationalTeamCatchCounts[e.id]))applyGuardedFinalCounts(db,e,withVerifiedNationalTeamCatchCount(e));
 const archivedFeederStatus=verifiedArchivedFeederCompletions.map(x=>({id:x.id,status:completeMarineProtocol(db,store,a.events.find(e=>e.id===x.id),x,x.sections.reduce((sum,s)=>sum+s.rows.length,0))}));
 const nationalMethodFeeder26Status=nationalMethodFeeder26Completions.map(x=>({id:x.id,status:completeMarineProtocol(db,store,a.events.find(e=>e.id===x.id),x,x.sections.reduce((sum,s)=>sum+s.rows.length,0))}));
 const serock20Base=a.events.find(e=>e.id===serock20Id);
 const serock20Now=withXtraMarlinSerock20(serock20Base);
 completeMarineProtocol(db,store,serock20Base,serock20Now,9,'-verified-niezniszczalni-v1');
 applyConfirmedSerock20Jan(db,store,serock20Now);
 const serock21Base=a.events.find(e=>e.id===serock21Full.id);
 const serock21FullStatus=completeMarineProtocol(db,store,serock21Base,serock21Full,54);
 if(serock21FullStatus==='installed')roundPlaces.push({id:serock21Full.id,status:applyVerifiedRoundPlaces(db,{...serock21Base,...serock21Full})});
 const grebow19FullStatus=completeMarineProtocol(db,store,a.events.find(e=>e.id===grebow19Full.id),grebow19Full,68);
 // Koło confirmed the event rank; keep the imported protocol, original source and GPx flag.
 if(grebow19FullStatus==='installed')db.prepare(`UPDATE pzw7_player_events SET title=?
   WHERE id=? AND event_date=? AND title=? AND status='finished'
   AND EXISTS (SELECT 1 FROM pzw7_event_meta m WHERE m.event_id=pzw7_player_events.id AND m.source_url=?)`)
   .run('Mistrzostwa Koła nr 7 w Method feederze – Przystanek Stawy, Grębów (29–30.06.2019)',
      grebow19Full.id,grebow19Full.event_date,grebow19Full.title,grebow19Full.source_url);
 const flyDistrict23CompletionStatus=flyDistrict23Completions.map(x=>({id:x.id,status:completeMarineProtocol(db,store,a.events.find(e=>e.id===x.id),x,x.sections.reduce((sum,s)=>sum+s.rows.length,0))}));
 const marineDarlowoStatus=marineArchiveCompletions.map(x=>({id:x.id,status:completeMarineProtocol(db,store,a.events.find(e=>e.id===x.id),x,x.sections.reduce((sum,s)=>sum+s.rows.length,0))}));
 // Add venue/month only after the respective source-backed result migrations have succeeded.
 for(const id of Object.keys(marineVenueSourceNotes)){
  const base=a.events.find(e=>e.id===id);
  const proof=verifiedNationalMarineRoundRows[id];
  const status=(proof?marineNationalRoundStatuses:marineDarlowoStatus).find(x=>x.id===id);
  if(!base||status?.status!=='installed')continue;
  const before=proof?projectVerifiedNationalMarineRounds(base):{...base,...marineArchiveCompletions.find(x=>x.id===id)};
  const after=withMarineSourceNote(before);
  db.prepare('UPDATE pzw7_event_meta SET venue=?,notes=? WHERE event_id=? AND source_url=? AND venue=? AND notes=?')
   .run(after.venue,after.note,id,before.source_url,before.venue,before.note);
  if(id===leba2015Id)roundPlaces.push({id,status:applyVerifiedRoundPlaces(db,after)});
 }
 for(const id of Object.keys(clubVenueEvidence)){
  const base=a.events.find(e=>e.id===id);
  if(!base)continue;
  const after=withClubVenueEvidence(base);
  db.exec('BEGIN IMMEDIATE');
  try{
   const head=db.prepare('SELECT title,event_date,discipline FROM pzw7_player_events WHERE id=?').get(id);
   if(head?.title===base.title&&head.event_date===base.event_date&&head.discipline===base.discipline){
    const changed=db.prepare('UPDATE pzw7_event_meta SET venue=?,notes=? WHERE event_id=? AND source_url=? AND gp=? AND venue=? AND notes=?')
     .run(after.venue,after.note,id,base.source_url,Number(base.gp),base.venue,base.note);
    if(changed.changes===1&&after.title!==base.title)
     db.prepare('UPDATE pzw7_player_events SET title=? WHERE id=? AND title=?').run(after.title,id,base.title);
   }
   db.exec('COMMIT');
  }catch(err){db.exec('ROLLBACK');throw err;}
 }
 const cadre2025Base=a.events.find(e=>e.id===cadre2025Id);
 const cadre2025Status=completeMarineProtocol(db,store,cadre2025Base,completedCadre2025(cadre2025Base),4);
 const marineSeason13Status=enrichSeasonMarine13(db,a.events.find(e=>e.id===seasonMarine13));
 return {results,gp,marineGpp2015Status,marineDarlowoStatus,marine2019RoundsStatus,marineNationalRoundStatuses,cadre2025Status,mysliborz2022Status,zegrze2026RoundStatus,nationalMethodFeeder26Status,archivedFeederStatus,archivedFlyStatus,archivedIceStatus,districtSpinningRoundsStatus,nationalSpinningDetailStatuses,nationalSpinningRoundsStatus,fly2013DistrictScheduleStatus,serock21FullStatus,grebow19FullStatus,grebow21FullStatus,flyDistrict23CompletionStatus,jeruzalMarch23CompletionStatus,san24CompletionStatus,fullMiodunski24Status,marineSeason13Status,lipkaStatus,roundPlaces,districtFloatStatus,qualified2016,qualified2017,wksDistrictStatus,zegrze2018october:zegrze2018octoberstatus,wladyslawowo2013,marine2013RoundsStatus,wladyslawowo2015:wladyslawowo2015status,darlowo2016autumn:darlowo2016autumnstatus,darlowo2016:darlowo2016status,darlowek2015:darlowek2015status,...(marine2019?{marine2019}:{})};
}
module.exports={projectNationalSpinningDetails,legionowo2011,legionowo2011Sections,verifiedNationalSpinningCompletions,officialIceSupplementalSections,lipkaSources,lipkaOtherSections,districtSupplementalTeamProjections,districtSpinningProjections,iceSeason2018,iceSeason2012,districtIceTeamProjections,qualifiers2016,qualifiers2017,qualifierFishCounts,marine2013,verifiedMarine2013,zegrze2018october,wladyslawowo2015,darlowo2016autumn,darlowo2016,darlowek2015,expectedArchiveEvent,completeWladyslawowo2013,confirmedRows,sectionsWithConfirmedNames,addConfirmedNameResults,apply,applyMarine,applyGruntGP,applyPartialGP,applyWieliszew,apply2022to2025};
