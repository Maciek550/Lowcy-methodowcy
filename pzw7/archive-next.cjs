'use strict';
const data=require('./archive-next.json');
const historical=require('./historical.cjs'),events=require('./historical-events.cjs');
function apply(db,store){
 const brzoze=events.apply(db,store,{events:data.events},'historical-2011-brzoze-male',1,37);
 const gp2012=historical.apply(db,store,{events:[],classifications:data.classifications},'historical-2012-gp-batch1',0,0,139);
 return {brzoze,gp2012};
}
function applyMarine(db,store){return events.apply(db,store,require('./archive-2012-marine.json'),'historical-2012-marine',1,20);}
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

function apply2022to2025(db,store){
 const first=require('./archive-2022-2025-batch1.json'),second=require('./archive-2022-2025-batch2.json'),next=require('./archive-2017-2018.json'),last=require('./archive-2019-2021.json');
 const a={events:[...first.events,...second.events,...next.events,...last.events,...require('./archive-2012-club.json').events,...require('./archive-2026-om-team.json').events,...require('./archive-2026-club.json').events,...require('./archive-club-recovered.json').events,...require('./archive-national.json').events],classifications:[...first.classifications,...second.classifications,...next.classifications,...last.classifications]};
 const attempt=f=>{try{return f()}catch(e){if(/Konflikt zawodów archiwalnych|Niejednoznaczna tożsamość w archiwum/.test(e.message))return e.message;throw e;}};
 const results=a.events.map(e=>({id:e.id,status:attempt(()=>events.apply(db,store,{events:[e]},e.id+'-source-v1',1,e.sections.reduce((n,t)=>n+t.rows.length,0)))}));
 // Source describes Brzóze as a friendly event after GP had ended.
 db.prepare('UPDATE pzw7_event_meta SET gp=0 WHERE event_id=? AND source_url=? AND gp=1').run('archive-2015-11-14-brzoze','https://pzw7.ompzw.pl/artykul/2015-spinning-brzoze-14-11-2015');
 const gp=a.classifications.map(c=>({id:c.id,status:attempt(()=>historical.apply(db,store,{events:[],classifications:[c]},c.id+'-source-v1',0,0,c.rows.length))}));
 correctGrzegorzewice2019(db);
 correctZegrze2015(db);
 addMatuszewski2013(db,store);
 addSzolucha2013(db,store);
 const marine2019=completeDarlowo2019(db,store,a.events.find(e=>e.id==='archive-2019-05-09-national-morskie-mp'));
 return {results,gp,...(marine2019?{marine2019}:{})};
}
module.exports={apply,applyMarine,applyGruntGP,applyPartialGP,applyWieliszew,apply2022to2025};
