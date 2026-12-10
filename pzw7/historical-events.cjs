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
   if(get('SELECT id FROM pzw7_player_events WHERE id=? OR (event_date=? AND discipline=?)',e.id,e.event_date,e.discipline))throw Error('Konflikt zawodów archiwalnych');
   store.upsertEvent({id:e.id,title:e.title,event_date:e.event_date,discipline:e.discipline,status:'finished'});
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
 return db.prepare('SELECT seq,label,headers_json FROM pzw7_archive_sections WHERE event_id=? ORDER BY seq').all(id).map(t=>({label:t.label,headers:JSON.parse(t.headers_json),rows:db.prepare('SELECT r.player_id,r.cells_json,p.first_name,p.last_name FROM pzw7_archive_section_rows r JOIN pzw7_players p ON p.id=r.player_id WHERE r.event_id=? AND r.section_seq=? ORDER BY r.seq').all(id,t.seq).map(r=>{const cells=JSON.parse(r.cells_json),zim=zimCells(cells,r.first_name,r.last_name);return {player_id:r.player_id,cells,...(zim?{display_cells:zim}:{}),...(id==='archive-2011-szczesliwice'&&cells[1]==='Mekler Mariusz'&&r.first_name==='Mariusz'&&r.last_name==='Merkler'?{display_cells:cells.map((c,i)=>i===1?'Merkler Mariusz':c)}:{})}})}));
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
module.exports={schema,apply,sections,correctMerkler,correctZimniewicz,zimCells};
