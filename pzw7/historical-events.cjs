'use strict';
const assert=require('node:assert/strict');
const data=require('./archive-2011-events.json');
const key=(a,b)=>[a,b].map(s=>s.normalize('NFC').trim().toLocaleLowerCase('pl').replace(/\s+/g,' ')).join('|');
const migration='historical-2011-batch2';
function schema(db){
 db.exec("CREATE TABLE IF NOT EXISTS pzw7_archive_sections (event_id TEXT NOT NULL REFERENCES pzw7_player_events(id),seq INTEGER NOT NULL,label TEXT NOT NULL,headers_json TEXT NOT NULL,PRIMARY KEY(event_id,seq)); CREATE TABLE IF NOT EXISTS pzw7_archive_section_rows (event_id TEXT NOT NULL,section_seq INTEGER NOT NULL,seq INTEGER NOT NULL,player_id TEXT NOT NULL,round_key TEXT NOT NULL,cells_json TEXT NOT NULL,PRIMARY KEY(event_id,section_seq,seq),FOREIGN KEY(event_id,section_seq) REFERENCES pzw7_archive_sections(event_id,seq),FOREIGN KEY(player_id,event_id,round_key) REFERENCES pzw7_player_results(player_id,event_id,round_key));");
}
function apply(db,store,batch=data,batchId=migration,expectedEvents=12,expectedRows=354){
 const get=(q,...a)=>db.prepare(q).get(...a),all=(q,...a)=>db.prepare(q).all(...a),run=(q,...a)=>db.prepare(q).run(...a);
 assert.equal(batch.events.length,expectedEvents);assert.equal(batch.events.reduce((s,e)=>s+e.sections.reduce((n,t)=>n+t.rows.length,0),0),expectedRows);
 db.exec('BEGIN IMMEDIATE');
 try{
  if(get('SELECT id FROM pzw7_archive_migrations WHERE id=?',batchId)){db.exec('COMMIT');return 'installed';}
  const index=new Map();
  for(const p of all('SELECT id,first_name,last_name FROM pzw7_players')){
   const k=key(p.first_name,p.last_name);if(!index.has(k))index.set(k,[]);index.get(k).push(p.id);
  }
  function player(r){
   const k=key(r.first_name,r.last_name),matches=index.get(k)||[];
   if(matches.length>1)throw Error('Niejednoznaczna tożsamość w archiwum: '+r.source);
   if(matches.length===1)return matches[0];
   const p=store.addPlayer({first_name:r.first_name,last_name:r.last_name,historical:true});
   index.set(k,[p.id]);return p.id;
  }
  for(const e of batch.events){
   const conflicts=db.prepare('SELECT id FROM pzw7_player_events WHERE id=? OR (length(?)=10 AND event_date=? AND discipline=?)').all(e.id,e.event_date,e.event_date,e.discipline);
   // Only documented pairs on the same day and discipline may coexist.
   const documentedSeparateEvents={
    // The undated import formerly mislabeled 11 June is retained reversibly;
    // the separate national competition is dated 11 June by its own protocols.
    '2011-06-11|Spinning':new Set(['archive-2011-06-11-zegrze-okreg-spinning','archive-2011-06-11-national-spinning-gpp-dolna-wisla']),
    // Distinct published protocols: district at Zegrze, national elimination at
    // Paprocany–Dziećkowice, and national GPP at Nielisz.
    '2013-06-22|Spinning':new Set(['archive-2013-06-22-zegrze-okreg-spinning-mo','archive-2013-06-22-national-spinning-puchar-katowic','archive-2013-06-22-national-spinning-gpp-nielisz']),
    '2022-04-09|Spławik':new Set(['archive-2022-04-09-zeranski','archive-2022-04-09-kobialka-okreg-splawik']),
    '2021-06-25|Mucha':new Set(['archive-2021-06-25-national-mucha-mp-juniorzy','archive-2021-06-25-national-mucha-mp-seniorzy']),
    // Wda: the club's published podium is distinct from the Okręg results.
    '2025-11-08|Mucha':new Set(['archive-2025-11-08-wda-mucha-klub','archive-2025-11-08-okreg-mucha']),
    '2024-11-08|Mucha':new Set(['archive-2024-11-08-wda-mucha-klub','archive-2024-11-08-okreg-mucha']),
    '2024-05-30|Mucha':new Set(['archive-2024-05-30-san-mk','archive-2024-05-30-okreg-mucha']),
    '2018-06-01|Mucha':new Set(['archive-2018-06-01-san-mucha-mk-k7','archive-2018-06-01-san-okreg-mucha-mo']),
    '2023-10-15|Mucha':new Set(['archive-2023-10-15-lupawa-mucha-gpx-k7','archive-2023-10-15-okreg-mucha']),
    '2023-05-27|Spławik':new Set(['archive-2023-05-27-miodunski-memorial-kujanka','archive-2023-05-27-miodunski-splawik-mk']),
    '2014-06-21|Mucha':new Set(['archive-2014-06-21-muchowe-mk','archive-2014-06-21-muchowe-okreg-mo']),
    '2016-09-03|Spławik':new Set(['archive-2016-09-03-plock-puchar','archive-2016-09-03-szczesliwickie-dzieci']),
    '2012-02-05|Podlodowe':new Set(['archive-2012-02-05-puchaly','archive-2012-02-05-brajniki-okreg-gpx']),
    '2013-02-10|Podlodowe':new Set(['archive-2013-02-10-dziekanow-gp','archive-2013-02-10-brajniki-okreg-eliminacje'])
   }[e.event_date+'|'+e.discipline];
   if(conflicts.some(x=>x.id===e.id||!(documentedSeparateEvents?.has(e.id)&&documentedSeparateEvents.has(x.id))))throw Error('Konflikt zawodów archiwalnych');
   store.upsertEvent({id:e.id,title:e.title,event_date:e.event_date,discipline:e.discipline,status:'finished',allowYearOnly:true});
   run('INSERT INTO pzw7_event_meta(event_id,venue,gp,source_url,notes) VALUES(?,?,?,?,?)',e.id,e.venue,Number(e.gp),e.source_url,e.note||'');
   for(const [i,t] of e.sections.entries()){
    run('INSERT INTO pzw7_archive_sections VALUES(?,?,?,?)',e.id,i,t.label,JSON.stringify(t.headers));
    for(const [j,r] of t.rows.entries()){
     assert.equal(r.cells.length,t.headers.length);
     const id=player(r);
     if(get('SELECT 1 FROM pzw7_player_results WHERE player_id=? AND event_id=? AND round_key=?',id,e.id,r.round_key))throw Error('Powtórzony wynik: '+e.id+' '+r.source);
     store.setResult({player_id:id,event_id:e.id,round_key:r.round_key,placing:r.placing,weight_g:r.weight_g,source_ref:e.source_url,allowFractionalPlace:true});
     run('INSERT INTO pzw7_historical_result VALUES(?,?,?,?,?,?,?)',id,e.id,r.round_key,r.source,r.points??null,r.point_label??null,r.note||'');
     run('INSERT INTO pzw7_archive_section_rows VALUES(?,?,?,?,?,?)',e.id,i,j,id,r.round_key,JSON.stringify(r.cells));
    }
   }
  }
  assert.equal(batch.events.reduce((s,e)=>s+get('SELECT count(*) n FROM pzw7_archive_section_rows WHERE event_id=?',e.id).n,0),expectedRows);
  run('INSERT INTO pzw7_archive_migrations(id) VALUES(?)',batchId);db.exec('COMMIT');return 'installed';
 }catch(e){try{db.exec('ROLLBACK')}catch{}throw e;}
}
function sections(db,id){
 return db.prepare('SELECT seq,label,headers_json FROM pzw7_archive_sections WHERE event_id=? ORDER BY seq').all(id).map(t=>({label:t.label,headers:JSON.parse(t.headers_json),rows:db.prepare('SELECT r.player_id,r.cells_json,p.first_name,p.last_name,v.placing FROM pzw7_archive_section_rows r JOIN pzw7_players p ON p.id=r.player_id JOIN pzw7_player_results v ON v.player_id=r.player_id AND v.event_id=r.event_id AND v.round_key=r.round_key WHERE r.event_id=? AND r.section_seq=? ORDER BY r.seq').all(id,t.seq).map(r=>{const cells=JSON.parse(r.cells_json),zim=approvedDisplay(cells,r.first_name,r.last_name);return {player_id:r.player_id,placing:r.placing,cells,...(zim?{display_cells:zim}:{}),...(id==='archive-2011-szczesliwice'&&cells[1]==='Mekler Mariusz'&&r.first_name==='Mariusz'&&r.last_name==='Merkler'?{display_cells:cells.map((c,i)=>i===1?'Merkler Mariusz':c)}:{})}})}));
}

function correctMerkler(db){
 const get=(q,...a)=>db.prepare(q).get(...a),all=(q,...a)=>db.prepare(q).all(...a),run=(q,...a)=>db.prepare(q).run(...a);
 const migration='2011-szczesliwice-merkler-confirmed-v1',event='archive-2011-szczesliwice',round='overall';
 db.exec('BEGIN IMMEDIATE');
 try{
  if(get('SELECT id FROM pzw7_archive_migrations WHERE id=?',migration)){db.exec('COMMIT');return 'corrected';}
  const good=all("SELECT * FROM pzw7_players WHERE first_name='Mariusz' AND last_name='Merkler'"),bad=all("SELECT * FROM pzw7_players WHERE first_name='Mariusz' AND last_name='Mekler'");
  if(good.length!==1||bad.length!==1)throw Error('MERKLER_IDENTITY_CONFLICT');
  const target=good[0],source=bad[0];
  const r=get('SELECT * FROM pzw7_player_results WHERE player_id=? AND event_id=? AND round_key=?',source.id,event,round);
  const h=get('SELECT * FROM pzw7_historical_result WHERE player_id=? AND event_id=? AND round_key=?',source.id,event,round);
  const sections=all('SELECT * FROM pzw7_archive_section_rows WHERE player_id=?',source.id);
  if(!r||!h||r.placing!==8||r.weight_g!==null||h.points!==1300||h.source_name!=='Mekler Mariusz'||sections.length!==1||sections[0].event_id!==event||JSON.parse(sections[0].cells_json)[1]!=='Mekler Mariusz')throw Error('MERKLER_SOURCE_CONFLICT');
  if(get('SELECT count(*) n FROM pzw7_player_results WHERE player_id=?',source.id).n!==1||get('SELECT 1 FROM pzw7_player_results WHERE player_id=? AND event_id=? AND round_key=?',target.id,event,round)||get('SELECT 1 FROM pzw7_player_registrations WHERE player_id=?',source.id)||get('SELECT 1 FROM pzw7_gp_points WHERE player_id=?',source.id)||get('SELECT 1 FROM pzw7_historical_gp_rows WHERE player_id=?',source.id)||get('SELECT 1 FROM pzw7_result_detail WHERE player_id=?',source.id)||get('SELECT 1 FROM pzw7_signup_requests WHERE player_id=?',source.id)||(source.account_id&&target.account_id))throw Error('MERKLER_ADDITIONAL_DATA_CONFLICT');
  db.exec('PRAGMA defer_foreign_keys=ON');
  // The participant was explicitly confirmed by the user. Preserve original
  // source cells and source_name; transfer only the exact identified start.
  run('UPDATE pzw7_player_results SET player_id=? WHERE player_id=? AND event_id=? AND round_key=?',target.id,source.id,event,round);
  run('UPDATE pzw7_historical_result SET player_id=? WHERE player_id=? AND event_id=? AND round_key=?',target.id,source.id,event,round);
  run('UPDATE pzw7_archive_section_rows SET player_id=? WHERE player_id=? AND event_id=? AND round_key=?',target.id,source.id,event,round);
  if(source.account_id){run('UPDATE pzw7_players SET account_id=NULL WHERE id=?',source.id);run('UPDATE pzw7_players SET account_id=? WHERE id=?',source.account_id,target.id);}
  run('DELETE FROM pzw7_players WHERE id=?',source.id);
  assert.equal(get('SELECT count(*) n FROM pzw7_player_results WHERE player_id=? AND event_id=? AND round_key=?',target.id,event,round).n,1);
  assert.equal(all('PRAGMA foreign_key_check').length,0);
  run('INSERT INTO pzw7_archive_migrations(id) VALUES(?)',migration);
  db.exec('COMMIT');return 'corrected';
 }catch(e){db.exec('ROLLBACK');if(/^MERKLER_/.test(e.message))return e.message;throw e;}
}

// Explicitly confirmed identity. Raw archival source cells are retained for audit.
const zimName='Piotr Zimniewicz';
function zimCells(cells,first,last){
 if(first!=='Piotr'||last!=='Zimniewicz')return null;
 const names=/^(?:piotr\s+zimn?iewicz|zimn?iewicz\s+piotr)$/i;
 return cells.some(c=>typeof c==='string'&&names.test(c.trim()))?cells.map(c=>typeof c==='string'&&names.test(c.trim())?zimName:c):null;
}
function correctZimniewicz(db){
 const get=(q,...a)=>db.prepare(q).get(...a),all=(q,...a)=>db.prepare(q).all(...a),run=(q,...a)=>db.prepare(q).run(...a);
 const event='archive-2013-01-20-puchaly',round='overall';
 db.exec('BEGIN IMMEDIATE');
 try{
  const good=all("SELECT * FROM pzw7_players WHERE first_name='Piotr' AND last_name='Zimniewicz'"),bad=all("SELECT * FROM pzw7_players WHERE first_name='Piotr' AND last_name='Zimiewicz'");
  const updateNote=()=>run("UPDATE pzw7_event_meta SET notes=replace(notes,?,?) WHERE event_id=?",'Pisownia Mekler, Zimiewicz i Henio zgodna ze źródłem; bez niepotwierdzonego scalania.','Pisownia Mekler i Henio zgodna ze źródłem; Piotr Zimniewicz – tożsamość potwierdzona przez administratora. Oryginał zachowany.',event);
  if(!bad.length){updateNote();db.exec('COMMIT');return 'corrected';}
  if(good.length!==1||bad.length!==1)throw Error('ZIMNIEWICZ_IDENTITY_CONFLICT');
  const target=good[0],source=bad[0];
  const r=get('SELECT * FROM pzw7_player_results WHERE player_id=? AND event_id=? AND round_key=?',source.id,event,round);
  const h=get('SELECT * FROM pzw7_historical_result WHERE player_id=? AND event_id=? AND round_key=?',source.id,event,round);
  const sections=all('SELECT * FROM pzw7_archive_section_rows WHERE player_id=?',source.id);
  if(!r||!h||r.placing!==6||r.weight_g!==750||h.source_name!=='Zimiewicz Piotr'||sections.length!==1||sections[0].event_id!==event||!JSON.parse(sections[0].cells_json).includes('Zimiewicz Piotr'))throw Error('ZIMNIEWICZ_SOURCE_CONFLICT');
  if(source.account_id||!source.historical||source.active||get('SELECT count(*) n FROM pzw7_player_results WHERE player_id=?',source.id).n!==1||get('SELECT 1 FROM pzw7_player_results WHERE player_id=? AND event_id=? AND round_key=?',target.id,event,round))throw Error('ZIMNIEWICZ_ADDITIONAL_DATA_CONFLICT');
  for(const table of ['pzw7_player_registrations','pzw7_gp_points','pzw7_historical_gp_rows','pzw7_historical_gp_rank_only_rows','pzw7_result_detail','pzw7_signup_requests'])if(get('SELECT 1 FROM '+table+' WHERE player_id=?',source.id))throw Error('ZIMNIEWICZ_ADDITIONAL_DATA_CONFLICT');
  db.exec('PRAGMA defer_foreign_keys=ON');
  for(const table of ['pzw7_player_results','pzw7_historical_result','pzw7_archive_section_rows'])run('UPDATE '+table+' SET player_id=? WHERE player_id=? AND event_id=? AND round_key=?',target.id,source.id,event,round);
  run('DELETE FROM pzw7_players WHERE id=?',source.id);
  assert.equal(get('SELECT count(*) n FROM pzw7_player_results WHERE player_id=? AND event_id=? AND round_key=?',target.id,event,round).n,1);
  assert.equal(all('PRAGMA foreign_key_check').length,0);
  updateNote();db.exec('COMMIT');return 'corrected';
 }catch(e){db.exec('ROLLBACK');if(/^ZIMNIEWICZ_/.test(e.message))return e.message;throw e;}
}
// Explicit administrator decisions of 2026-12-10; no fuzzy matching or unrelated merges.
const approvedNames=[
 [["Adam","Dąbrowski"],["Adam","Dabrowski"]],
 [["Cezary","Kwaśny"],["Cezary","Kwasny"]],
 [["Ryszard","Rączka"],["Ryszard","Raczka"]],
 [["Michał","Żołnierczyk"],["Michał","Zołnierczyk"]],
 [["Mariusz","Merkler"],["Mariusz","Mekler"]],
 [["Jacek","Dorant"],["Jacek","Dorand"]],
 [["Marek","Srebnik"],["Marek","Srebrnik"]],
 [["Mariusz","Cykała"],["Mariusz","Cykła"]],
 [["Konrad","Kwaśnik"],["Konra","Kwaśnik"]],
 [["Sebastian","Skwarski"],["Sebastian","Swarski"]],
 [["Leszek","Tarasow"],["Leszel","Tarasow"]],
 [["Zbigniew","Rentz"],["Zbigniew","Renz"]],
 [["Sylwia","Murasicka"],["Sylwia","Morasicka"]],
 [["Jan","Frąckiewicz"],["Jan","Frąckiewcz"]],
 [["Maciej","Piotrowski"],["Maciej","Piotrkowski"]],
 [["Karol","Traczewski"],["Karol","Treczewski"]],
 [["Paweł","Szulbiński"],["Paweł","Szubiński"]],
 [["Alicja","Bartosiak"],["Alicja","Batrtosiak"]],
 [["Krystian","Pruszczyński"],["Krystian","Prószczyński"]],
 [["Artur","Gurtat"],["Atrur","Gurtat"]],
 [["Robert","Balikowski"],["Rbrt","Balikowski"]],
 [["Artur","Prokopowicz"],["Artur","Propokowicz"]],
 [["Maciej","Fabisiak"],["Maciek","Fabisiak"]],
 [["Henryk","Lipski"],["Henio","Lipski"]],
 [["Marcin","Błażejewski"],["Marcinek","Błażejewski"]],
 [["Grzegorz","Kochan"],["Grzesiek","Kochan"]],
 [["Antonina","Sztyma"],["Tosia","Sztyma"]],
 [["Aleksandra","Lipska"],["Ola","Lipska"]],
 [["Dariusz","Łuzdowski"],["Mariusz","Łuzdowski"]],
 [["Paweł","Kucharczuk"],["Paweł","Kucharczyk"]],
 [["Piotr","Apanasewicz"],["Piotr","Apanasiewicz"]],
 [["Maciej","Kruszewski"],["Maciej","Kraszewski"]],
 [["Mieczysław","Kaźmierczak"],["Mieczysław","Kazimierczak"]],
 [["Tomasz","Kosiński"],["Tomasz","Kociński"]],
 [["Michejasz","Kujanek"],["Michał","Kujanek"]],
 // Explicit variants for the protocols settled on 2026-12-14.
 [["Artur","Prokopowicz"],["Artur","Pokropowicz"]],
 [["Andrzej","Soszka"],["Andrzej","Soska"]],
 [["Piotr","Zimniewicz"],["Piotr","Ziemniewicz"]],
 [["Zenon","Walecki"],["Zenek","Walewski"]],
 [["Jan","Frąckiewicz"],["Jan","Fronckiewicz"]],
 [["Uladzimir","Leuchyk"],["Uladimir","Leuchik"]],
 [["Andrei","Anpilau"],["Andrei","Anppilau"]]
];
const nameNorm=s=>String(s).normalize('NFC').trim().replace(/\s+/g,' ').toLocaleLowerCase('pl');
function approvedDisplay(cells,first,last){
 const z=zimCells(cells,first,last);if(z)return z;
 const pairs=approvedNames.filter(([a])=>nameNorm(a.join(' '))===nameNorm(first+' '+last));
 for(const pair of pairs){const out=displayPair(cells,pair);if(out)return out;}
 return null;
}
function displayPair(cells,pair){
 const [good,bad]=pair,forward=nameNorm(bad.join(' ')),reverse=nameNorm(bad.slice().reverse().join(' '));
 let changed=false;
 const out=cells.map(c=>{if(typeof c!=='string')return c;const n=nameNorm(c);if(n===forward){changed=true;return good.join(' ')}if(n===reverse){changed=true;return good.slice().reverse().join(' ')}return c});
 // Some protocols split surname and given name into neighboring columns.
 for(let i=0;i<out.length-1;i++){
  const a=nameNorm(out[i]),b=nameNorm(out[i+1]);
  if(a===nameNorm(bad[1])&&b===nameNorm(bad[0])){out[i]=good[1];out[i+1]=good[0];changed=true;}
  else if(a===nameNorm(bad[0])&&b===nameNorm(bad[1])){out[i]=good[0];out[i+1]=good[1];changed=true;}
 }
 return changed?out:null;
}
function correctApprovedNames(db){
 const get=(q,...a)=>db.prepare(q).get(...a),all=(q,...a)=>db.prepare(q).all(...a),run=(q,...a)=>db.prepare(q).run(...a);
 const refs=[['pzw7_player_results',['event_id','round_key']],['pzw7_player_registrations',['event_id']],['pzw7_gp_points',['event_id']],['pzw7_historical_gp_rows',['gp_id']],['pzw7_historical_gp_rank_only_rows',['gp_id']],['pzw7_historical_result',['event_id','round_key']],['pzw7_archive_section_rows',[]],['pzw7_result_detail',['event_id','round_key']],['pzw7_signup_requests',[]]];
 // Only these known tables may reference a card. FK validation additionally fails closed.
 const status=[];
 for(const [good,bad] of approvedNames){
  const [first,last]=good,[bf,bl]=bad;
  const entry={canonical:good.join(' '),alias:bad.join(' ')};
  db.exec('BEGIN IMMEDIATE');
  try{
   const players=all('SELECT * FROM pzw7_players');
   const find=parts=>players.filter(p=>nameNorm(p.first_name)===nameNorm(parts[0])&&nameNorm(p.last_name)===nameNorm(parts[1]));
   const target=find(good),source=find(bad);
   if(!source.length){db.exec('COMMIT');status.push({...entry,status:target.length?'already-canonical':'not-present'});continue;}
   if(source.length!==1||target.length>1)throw Error('multiple-cards');
   const s=source[0],t=target[0];
   if(!t){run('UPDATE pzw7_players SET first_name=?,last_name=? WHERE id=?',first,last,s.id);db.exec('COMMIT');status.push({...entry,status:'renamed'});continue;}
   if(s.account_id&&t.account_id)throw Error('two-accounts');
   if(!s.historical&&!t.historical&&s.active!==t.active)throw Error('different-explicit-status');
   for(const [table,keys] of refs)if(keys.length&&get('SELECT 1 FROM '+table+' a JOIN '+table+' b ON '+keys.map(k=>'a.'+k+'=b.'+k).join(' AND ')+' WHERE a.player_id=? AND b.player_id=?',s.id,t.id))throw Error('overlap:'+table);
   for(const [a,b] of [['pzw7_historical_gp_rows','pzw7_historical_gp_rank_only_rows'],['pzw7_historical_gp_rank_only_rows','pzw7_historical_gp_rows']])if(get('SELECT 1 FROM '+a+' a JOIN '+b+' b ON a.gp_id=b.gp_id WHERE a.player_id=? AND b.player_id=?',s.id,t.id))throw Error('overlap:gp-cross-table');
   const before=refs.map(([table])=>get('SELECT count(*) n FROM '+table).n);
   db.exec('PRAGMA defer_foreign_keys=ON');
   for(const [table] of refs)run('UPDATE '+table+' SET player_id=? WHERE player_id=?',t.id,s.id);
   if(s.account_id){run('UPDATE pzw7_players SET account_id=NULL WHERE id=?',s.id);run('UPDATE pzw7_players SET account_id=? WHERE id=?',s.account_id,t.id);}
   if(t.historical&&!s.historical)run('UPDATE pzw7_players SET active=?,historical=0 WHERE id=?',s.active,t.id);
   run('UPDATE pzw7_players SET first_name=?,last_name=? WHERE id=?',first,last,t.id);
   run('DELETE FROM pzw7_players WHERE id=?',s.id);
   assert.deepEqual(refs.map(([table])=>get('SELECT count(*) n FROM '+table).n),before);
   assert.equal(all('PRAGMA foreign_key_check').length,0);
   db.exec('COMMIT');status.push({...entry,status:'merged'});
  }catch(e){db.exec('ROLLBACK');if(!/^(multiple-cards|two-accounts|different-explicit-status|overlap:)/.test(e.message))throw e;status.push({...entry,status:'conflict',reason:e.message});}
 }
 return status;
}
module.exports={schema,apply,sections,correctMerkler,correctZimniewicz,zimCells,approvedNames,approvedDisplay,correctApprovedNames};

// Complete published interclub protocol; external names are retained as source records,
// not automatically merged with local members of the same name.
const interclub2017={"source_url":"https://pzw7.ompzw.pl/artykul/2017-wyniki-splawikowe-miedzykolowe-25-03-2017r","headers":["Nr stan.","PZW nr","Imię i nazwisko","Waga [g]","Miejsce w sektorze","Miejsca 1–6 jedynki","1","13","14","22","7","4","Suma wag (drużyna)"],"rows":[["1.","1","Mariusz Matraszek","2410","3","","3","","","","","",""],["2.","13","Piotr Zimniewicz","1760","6","","","6","","","","",""],["3.","14","Tomasz Goll","3540","1","1","","","1","","","",""],["4.","22","Mateusz Brodzik","2110","5","","","","","5","","",""],["5.","7","Paweł Wilk","2200","4","","","","","","4","",""],["6.","4","Kamil Ziętek","2720","2","","","","","","","2",""],["7.","1","Jan Bartczak","3430","1","3","1","","","","","",""],["8.","13","Zygmunt Zimniewicz","770","6","","","6","","","","",""],["9.","14","Mariusz Fortuna","1820","4","","","","4","","","",""],["10.","22","Maciej Grzybowski","2200","3","","","","","3","","",""],["11.","7","Jacek Dorant","2350","2","","","","","","2","",""],["12.","4","Jakub Rzepczyński","1560","5","","","","","","","5",""],["13.","1","Piotr Pytkowski","2070","3","","3","","","","","",""],["14.","13","Tomasz Kwiatkowski","1060","6","","","6","","","","",""],["15.","14","Marcin Szubierajski","1870","4","","","","4","","","",""],["16.","22","Mateusz Suszczyński","2100","2","","","","","2","","",""],["17.","7","Marcin Czarnocki","1820","5","","","","","","5","",""],["18.","4","Roman Kubicki","2160","1","6","","","","","","1",""],["19.","1","Mateusz Durajczyk","3840","1","1","1","","","","","",""],["20.","13","Kamil Okrzeja","1560","5","","","5","","","","",""],["21.","14","Grzegorz Paciorek","2690","3","","","","3","","","",""],["22.","22","Sławomir Urbaniak","1150","6","","","","","6","","",""],["23.","7","Maciek Fabisiak","2900","2","","","","","","2","",""],["24.","4","Arkadiusz Szczepaniak","1850","4","","","","","","","4",""],["25.","1","Robert Woźniel","2000","3","","3","","","","","",""],["26.","13","Marcin Mroczkowski","1900","4","","","4","","","","",""],["27.","14","Joanna Piotrowska","920","6","","","","6","","","",""],["28.","22","Jarosław Antonowicz","2290","2","","","","","2","","",""],["29.","7","Marek Komar","2770","1","5","","","","","1","",""],["30.","4","Emil Sulak","1290","5","","","","","","","5",""],["31.","1","Paweł Kotlarski","1990","4","","4","","","","","","15740"],["32.","13","Paweł Bondarenko","1100","6","","","6","","","","","8150"],["33.","14","Mariusz Kurek","3040","2","","","","2","","","","13880"],["34.","22","Sławomir Basaj","3250","1","4","","","","1","","","13100"],["35.","7","Marek Lipiński","1810","5","","","","","","5","","13850"],["36.","4","Konrad Kowalczuk","2750","3","","","","","","","3","12330"]],"team":[["1","Koło nr 1","6","15","15740"],["2","Koło nr 7","6","19","13850"],["3","Koło nr 22","6","19","13100"],["4","Koło nr 14","6","20","13880"],["5","Koło nr 4","6","20","12330"],["6","Koło nr 13","6","33","8150"]]};
const interclub2018={"source_url":"https://pzw7.ompzw.pl/artykul/towarzyskie-zawody-spinningowe-26-08-2018","source_tables":[[["Lp.","Nazwisko Imię","Nr. Koła","Razem ryb (sztuk)","Najdłuższa ryba (cm)","Punkty za ryby","Zajęte miejsce"],["1","Bondarenko Paweł","13","19","76,1","4520","1"],["2","Tosiak Tomasz"],["3","Ratyński Roman","13","28","26,8","3200","2"],["4","Sołtys Przemysław"],["5","Jankowski Adam","7","17","25,5","2150","3"],["6","Domagała Ernest"],["7","Dzięcioł Piotr","29","20","25,5","2140","4"],["8","Dzięcioł Tomasz"],["9","Mamaj Piotr","6","15","29,5","2130","5"],["10","Malinowski Krzysztof"],["11","Stępień Piotr","20","15","26,3","2090","6"],["12","Kosecki Dariusz"],["13","Ziółkowski Piotr","6","15","28,1","1990","7"],["14","Andrasik Robert"],["15","Włodarczyk Maciej","6","17","28,5","1850","8"],["16","Markiewicz Artur"],["17","Lupa Józef","13","15","26,1","1750","9"],["18","Kostrzewa Krzysztof"],["19","Jankowski Michał","29","12","25,1","1300","10"],["20","Królik Krzysztof"],["21","Pieńkosz Maciej","20","11","25,2","1170","11"],["22","Krawczyk Arek"],["23","Sobczak Daniel","7","10","25,4","1100","12"],["24","Kucharczuk Paweł"],["25","Chmiel Piotr","29","11","26,2","1060","13"],["26","Chmiel Paweł"],["27","Banasiak Paweł","20","4","23,7","440","14"],["28","Wiśniewski Daniel"],["29","Frąckiewicz Jan","7","3","24,5","410","15"],["30","Mazurek Karol"]],[["Nr. Koła","Razem ryb (sztuk)","Najdłuższa ryba (cm)","Punkty za ryby","Punkty za sektor","Zajęte miejsce"],["KOŁO PZW NR. 13","62","76,1","9470","12","1"],["KOŁO PZW NR. 6","47","29,5","5970","20","2"],["KOŁO PZW NR. 29","43","26,5","4500","27","3"],["KOŁO PZW NR. 7","30","25,5","3660","30","4"],["KOŁO PZW NR. 20","30","26,3","3700","31","5"]]],"pairs":[{"sourceRows":["1","2"],"cells":["1","Bondarenko Paweł","Tosiak Tomasz","13","19","76,1","4520"]},{"sourceRows":["3","4"],"cells":["2","Ratyński Roman","Sołtys Przemysław","13","28","26,8","3200"]},{"sourceRows":["5","6"],"cells":["3","Jankowski Adam","Domagała Ernest","7","17","25,5","2150"]},{"sourceRows":["7","8"],"cells":["4","Dzięcioł Piotr","Dzięcioł Tomasz","29","20","25,5","2140"]},{"sourceRows":["9","10"],"cells":["5","Mamaj Piotr","Malinowski Krzysztof","6","15","29,5","2130"]},{"sourceRows":["11","12"],"cells":["6","Stępień Piotr","Kosecki Dariusz","20","15","26,3","2090"]},{"sourceRows":["13","14"],"cells":["7","Ziółkowski Piotr","Andrasik Robert","6","15","28,1","1990"]},{"sourceRows":["15","16"],"cells":["8","Włodarczyk Maciej","Markiewicz Artur","6","17","28,5","1850"]},{"sourceRows":["17","18"],"cells":["9","Lupa Józef","Kostrzewa Krzysztof","13","15","26,1","1750"]},{"sourceRows":["19","20"],"cells":["10","Jankowski Michał","Królik Krzysztof","29","12","25,1","1300"]},{"sourceRows":["21","22"],"cells":["11","Pieńkosz Maciej","Krawczyk Arek","20","11","25,2","1170"]},{"sourceRows":["23","24"],"cells":["12","Sobczak Daniel","Kucharczuk Paweł","7","10","25,4","1100"]},{"sourceRows":["25","26"],"cells":["13","Chmiel Piotr","Chmiel Paweł","29","11","26,2","1060"]},{"sourceRows":["27","28"],"cells":["14","Banasiak Paweł","Wiśniewski Daniel","20","4","23,7","440"]},{"sourceRows":["29","30"],"cells":["15","Frąckiewicz Jan","Mazurek Karol","7","3","24,5","410"]}],"team":[["1","KOŁO PZW NR. 13","62","76,1","9470","12"],["2","KOŁO PZW NR. 6","47","29,5","5970","20"],["3","KOŁO PZW NR. 29","43","26,5","4500","27"],["4","KOŁO PZW NR. 7","30","25,5","3660","30"],["5","KOŁO PZW NR. 20","30","26,3","3700","31"]]};
const interclub2013={"source_url":"https://pzw7.ompzw.pl/artykul/2013-wyniki-zawodow-miedzykolowych-16-02-2013","source_tables":[[["Lp.","Zawodnik","Koło","Sektor","Waga","","Miejsce"],["1.","Tomasz Krupiński","Nr 75 Ożarów Mazowiecki","A","2880","","1"],["2.","Jacek Wysocki","Nr 28 Łochów","A","2810","","2"],["3.","Kamil Ziętek","Nr 4 Praga PŁD","A","2115","","3"],["4.","Stefaniak Wojciech","Nr 6 Wola","A","1500","","4"],["5.","Tokarski Robert","Nr 2 Żoliborz","A","1160","","5"],["6.","Wilk Paweł","Nr 7 Ochota","A","970","","6"],["","","","","","",""],["7.","Mirosław Jarosławski","Nr 28 Łochów","B","2950","","1"],["8.","Roman Kubicki","Nr 4 Praga PŁD","B","2880","","2"],["9.","Damian Pisarski","Nr 75 Ożarów   Mazowiecki","B","2405","","3"],["10.","Dorant Andrzej","Nr 7 Ochota","B","1830","","4"],["11.","Zieliński Adam","Nr 6 Wola","B","1495","","5"],["12.","Liberacki Krzysztof","Nr 2 Żoliborz","B","730","","6"],["","","","","","",""],["13.","Zimniewicz Piotr","Nr 7 Ochota","C","3300","","1"],["14.","Dariusz Bogucki","Nr 4 Praga PŁD","C","1995","","2"],["15.","Grzegorz Lenart","Nr 75 Ożarów   Mazowiecki","C","1870","","3"],["16.","Nargiełło Stefan","Nr 2 Żoliborz","C","1580","","4"],["17.","Jarosław Walicki","Nr 28 Łochów","C","1010","","5"],["18.","Grzelak Piotr","Nr 6 Wola","C","1005","","6"],["","","","","","",""],["19.","Komar Marek","Nr 6 Wola","D","2405","","1"],["20.","Sylwester Dawidziuk","Nr 28 Łochów","D","1640","","2"],["21.","Dariusz Puścion","Nr 75 Ożarów   Mazowiecki","D","1635","","3"],["22.","Gałaj Paweł","Nr 7 Ochota","D","1435","","4"],["23.","Jaworski Leszek","Nr 2 Żoliborz","D","1210","","5"],["24.","Adrian Kubicki","Nr 4 Praga PŁD","D","735","","6"],["","","","","","",""],["25.","Łukasz Gałązka","Nr 28 Łochów","E","2200","","1"],["26.","Dąbrowski Adam","Nr 7 Ochota","E","1030","","2"],["27.","Marian Włodarski","Nr 75 Ożarów   Mazowiecki","E","1005","","3"],["28.","Kąkol Maciej","Nr 6 Wola","E","995","","4"],["29.","Liberacki Kamil","Nr 2 Żoliborz","E","675","","5"],["30.","Krzysztof Borowiecki","Nr 4 Praga PŁD","E","665","","6"]],[["L.p.","Koło   PZW","Suma   punktów sektorowych","Suma   wag","Zajęte   miejsce"],["1.","Nr 28 Łochów","11","10610","1."],["2.","Nr 75 Ożarów   Mazowiecki","13","9795","2."],["3.","Nr 7 Ochota","17","8565","3."],["4.","Nr 4   Praga PŁD","19","8390","4."],["5.","Nr 6   Wola","20","7400","5."],["6.","Nr 2   Żoliborz","25","5355","6."]]],"rows":[["1.","Tomasz Krupiński","Nr 75 Ożarów Mazowiecki","A","2880","1"],["2.","Jacek Wysocki","Nr 28 Łochów","A","2810","2"],["3.","Kamil Ziętek","Nr 4 Praga PŁD","A","2115","3"],["4.","Stefaniak Wojciech","Nr 6 Wola","A","1500","4"],["5.","Tokarski Robert","Nr 2 Żoliborz","A","1160","5"],["6.","Wilk Paweł","Nr 7 Ochota","A","970","6"],["7.","Mirosław Jarosławski","Nr 28 Łochów","B","2950","1"],["8.","Roman Kubicki","Nr 4 Praga PŁD","B","2880","2"],["9.","Damian Pisarski","Nr 75 Ożarów Mazowiecki","B","2405","3"],["10.","Dorant Andrzej","Nr 7 Ochota","B","1830","4"],["11.","Zieliński Adam","Nr 6 Wola","B","1495","5"],["12.","Liberacki Krzysztof","Nr 2 Żoliborz","B","730","6"],["13.","Zimniewicz Piotr","Nr 7 Ochota","C","3300","1"],["14.","Dariusz Bogucki","Nr 4 Praga PŁD","C","1995","2"],["15.","Grzegorz Lenart","Nr 75 Ożarów Mazowiecki","C","1870","3"],["16.","Nargiełło Stefan","Nr 2 Żoliborz","C","1580","4"],["17.","Jarosław Walicki","Nr 28 Łochów","C","1010","5"],["18.","Grzelak Piotr","Nr 6 Wola","C","1005","6"],["19.","Komar Marek","Nr 6 Wola","D","2405","1"],["20.","Sylwester Dawidziuk","Nr 28 Łochów","D","1640","2"],["21.","Dariusz Puścion","Nr 75 Ożarów Mazowiecki","D","1635","3"],["22.","Gałaj Paweł","Nr 7 Ochota","D","1435","4"],["23.","Jaworski Leszek","Nr 2 Żoliborz","D","1210","5"],["24.","Adrian Kubicki","Nr 4 Praga PŁD","D","735","6"],["25.","Łukasz Gałązka","Nr 28 Łochów","E","2200","1"],["26.","Dąbrowski Adam","Nr 7 Ochota","E","1030","2"],["27.","Marian Włodarski","Nr 75 Ożarów Mazowiecki","E","1005","3"],["28.","Kąkol Maciej","Nr 6 Wola","E","995","4"],["29.","Liberacki Kamil","Nr 2 Żoliborz","E","675","5"],["30.","Krzysztof Borowiecki","Nr 4 Praga PŁD","E","665","6"]],"team":[["1","Nr 28 Łochów","11","10610"],["2","Nr 75 Ożarów Mazowiecki","13","9795"],["3","Nr 7 Ochota","17","8565"],["4","Nr 4 Praga PŁD","19","8390"],["5","Nr 6 Wola","20","7400"],["6","Nr 2 Żoliborz","25","5355"]]};
const interclub2012={"rows":[["1","Zieliński Adam","6","A","490","14","3"],["2","Mackiewicz Tomasz","SPEC","A","495","13","2"],["3","Szabelski Mateusz","7","A","175","27","6"],["4","Zielony Grzegorz","1","A","295","25","5"],["5","Kubicki Roman","4","A","1300","1","1"],["6","Ratyński Roman","13","A","405","20","4"],["7","Stefaniak Wojciech","6","B","930","3","1"],["8","Dorant Jacek","SPEC","B","485","15","4"],["9","Cykała Mariusz","7","B","550","10","3"],["10","Goszczyński Marek","1","B","670","7","2"],["11","Kosakowski Piotr","4","B","405","20","5"],["12","Konopka Filip","13","B","55","35","6"],["13","Glinka Mateusz","6","C","645","9","2"],["14","Lipski Henryk","SPEC","C","230","26","5"],["15","Prokopowicz Artur","7","C","440","16","4"],["16","Paciorkowski Marcin","1","C","650","8","1"],["17","Kubicki Adrian","4","C","515","11","3"],["18","Bandyk Wojciech","13","C","60","34","6"],["19","Kamiński Wojciech","6","D","725","6","2"],["20","Kordzi Piotr","SPEC","D","440","16","3"],["21","Wroniewicz Krzysztof","7","D","320","24","5"],["22","Ambroziak Andrzej","1","D","420","18","4"],["23","Bartosiewicz Ewelina","4","D","1000","2","1"],["24","Zimiewicz Zygmut","13","D","155","28","6"],["25","Urbaniak Sławomir","6","E","515","11","1"],["26","Dorant Andrzej","SPEC","E","145","29","3"],["27","Strzelczyk Mariusz","7","E","385","22","2"],["28","Grzegorzewski Tomasz","1","E","85","32","5"],["29","Stępniewski Tomasz","4","E","75","33","6"],["30","Chmielewski Leszek","13","E","135","30","4"],["31","Niewiadomski Artur","6","F","795","4","1"],["32","Srebnik Marek","SPEC","F","30","36","6"],["33","Rączka Ryszard","7","F","410","19","3"],["34","Dejnacki Maciej","1","F","350","23","4"],["35","Ratajski Marek","4","F","785","5","2"],["36","Bandyk Robert","13","F","120","31","5"]],"team":[["1","Koło nr 6","6","10","4100"],["2","Koło nr 4","6","18","4080"],["3","Koło nr 1","6","21","2470"],["4","Koło nr 7","6","23","2280"],["5","Sekcja SPEC","6","23","1825"],["6","Koło nr 13","6","31","930"]]};
function rawInterclubSections(id,linked){
 if(!linked.length)return null;
 if(id==='archive-2012-03-31-petla-miedzykolowe'){
  const byStation=new Map(linked.flatMap(t=>t.rows).map(r=>[r.cells[0],r.player_id]));
  return [
   {label:'Klasyfikacja drużynowa – wszystkie koła',headers:['Miejsce','Koło','Liczba zawodników','Punkty sektorowe','Waga [g]'],rows:interclub2012.team.map(cells=>({cells,placing:Number(cells[0]),player_id:null}))},
   {label:'Pełna klasyfikacja indywidualna – wszystkie koła',headers:["Stanowisko","Nazwisko i imię","Koło","Sektor","Waga [g]","Miejsce indywidualne","Miejsce w sektorze"],rows:interclub2012.rows.map(cells=>({cells,placing:Number(cells[5]),player_id:byStation.get(cells[0])??null}))}
  ];
 }
 if(id==='archive-2013-02-16-miedzykolowe'){
  const byOrdinal=new Map(linked.flatMap(t=>t.rows).map(r=>[r.cells[0],r.player_id]));
  return [
   {label:'Klasyfikacja drużynowa – wszystkie koła',headers:['Miejsce','Koło','Punkty sektorowe','Waga [g]'],rows:interclub2013.team.map(cells=>({cells,placing:Number(cells[0]),player_id:null}))},
   {label:'Pełne wyniki sektorowe – wszystkie koła',headers:['Lp.','Zawodnik','Koło','Sektor','Waga [g]','Miejsce w sektorze'],rows:interclub2013.rows.map(cells=>({cells,placing:Number(cells[5]),player_id:/^Nr 7\b/.test(cells[2])?byOrdinal.get(cells[0])??null:null}))}
  ];
 }
 if(id==='archive-2018-08-26-serock-miedzykolowe'){
  const byOrdinal=new Map(linked.flatMap(t=>t.rows).map(r=>[r.cells[0],r.player_id]));
  return [
   {label:'Klasyfikacja drużynowa – wszystkie koła',headers:['Miejsce','Koło','Razem ryb (szt.)','Najdłuższa ryba (cm)','Punkty za ryby','Punkty za sektor'],rows:interclub2018.team.map(cells=>({cells,placing:Number(cells[0]),player_id:null}))},
   {label:'Pełna klasyfikacja teamów – 30 zawodników',headers:['Miejsce','Zawodnik','Partner','Nr koła','Razem ryb (szt.)','Najdłuższa ryba (cm)','Punkty za ryby'],rows:interclub2018.pairs.map(r=>({cells:r.cells,placing:Number(r.cells[0]),player_id:r.cells[3]==='7'?r.sourceRows.map(s=>byOrdinal.get(s)).filter(Boolean):null}))}
  ];
 }
 if(id!=='archive-2017-03-25-krolewski-miedzykolowe')return null;
 const byStation=new Map(linked.flatMap(t=>t.rows).map(r=>[r.cells[0],r]));
 return [
  {label:'Klasyfikacja drużynowa – wszystkie koła',headers:['Miejsce','Koło','Liczba zawodników','Punkty sektorowe','Waga [g]'],rows:interclub2017.team.map(cells=>({cells,placing:Number(cells[0]),player_id:null}))},
  {label:'Pełne wyniki sektorowe – wszystkie koła',headers:interclub2017.headers,rows:interclub2017.rows.map(cells=>{const local=cells[1]==='7'?byStation.get(cells[0]):null;return {cells,placing:Number(cells[4]),player_id:local?.player_id??null};})}
 ];
}

function interclubSections(id,linked,db){
 const sections=rawInterclubSections(id,linked);if(!sections||!db)return sections;
 const player=db.prepare('SELECT first_name,last_name FROM pzw7_players WHERE id=?');
 for(const section of sections)for(const r of section.rows){
  const ids=Array.isArray(r.player_id)?r.player_id:r.player_id?[r.player_id]:[];
  let display=r.cells;
  for(const pid of ids){const p=player.get(pid);if(p)display=approvedDisplay(display,p.first_name,p.last_name)||display;}
  if(display!==r.cells)r.display_cells=display;
 }
 return sections;
}
module.exports.interclubSections=interclubSections;
