'use strict';
const assert=require('node:assert/strict');
const data=require('./archive-2011-events.json');
const key=(a,b)=>[a,b].map(s=>s.normalize('NFC').trim().toLocaleLowerCase('pl').replace(/\s+/g,' ')).join('|');
const migration='historical-2011-batch2';
function schema(db){
 db.exec("CREATE TABLE IF NOT EXISTS pzw7_archive_sections (event_id TEXT NOT NULL REFERENCES pzw7_player_events(id),seq INTEGER NOT NULL,label TEXT NOT NULL,headers_json TEXT NOT NULL,PRIMARY KEY(event_id,seq)); CREATE TABLE IF NOT EXISTS pzw7_archive_section_rows (event_id TEXT NOT NULL,section_seq INTEGER NOT NULL,seq INTEGER NOT NULL,player_id TEXT NOT NULL,round_key TEXT NOT NULL,cells_json TEXT NOT NULL,PRIMARY KEY(event_id,section_seq,seq),FOREIGN KEY(event_id,section_seq) REFERENCES pzw7_archive_sections(event_id,seq),FOREIGN KEY(player_id,event_id,round_key) REFERENCES pzw7_player_results(player_id,event_id,round_key));");
}
function apply(db,store){
 const get=(q,...a)=>db.prepare(q).get(...a),all=(q,...a)=>db.prepare(q).all(...a),run=(q,...a)=>db.prepare(q).run(...a);
 assert.equal(data.events.length,12);assert.equal(data.events.reduce((s,e)=>s+e.sections.reduce((n,t)=>n+t.rows.length,0),0),354);
 db.exec('BEGIN IMMEDIATE');
 try{
  if(get('SELECT id FROM pzw7_archive_migrations WHERE id=?',migration)){db.exec('COMMIT');return 'installed';}
  const index=new Map();
  for(const p of all('SELECT id,first_name,last_name FROM pzw7_players')){
   const k=key(p.first_name,p.last_name);if(!index.has(k))index.set(k,[]);index.get(k).push(p.id);
  }
  function player(r){
   const k=key(r.first_name,r.last_name),matches=index.get(k)||[];
   if(matches.length>1)throw Error('Niejednoznaczna tożsamość w archiwum: '+r.source);
   if(matches.length===1)return matches[0];
   const p=store.addPlayer({first_name:r.first_name,last_name:r.last_name});
   index.set(k,[p.id]);return p.id;
  }
  for(const e of data.events){
   if(get('SELECT id FROM pzw7_player_events WHERE id=? OR (event_date=? AND discipline=?)',e.id,e.event_date,e.discipline))throw Error('Konflikt zawodów archiwalnych');
   store.upsertEvent({id:e.id,title:e.title,event_date:e.event_date,discipline:e.discipline,status:'finished'});
   run('INSERT INTO pzw7_event_meta(event_id,venue,gp,source_url,notes) VALUES(?,?,?,?,?)',e.id,e.venue,Number(e.gp),e.source_url,e.note||'');
   for(const [i,t] of e.sections.entries()){
    run('INSERT INTO pzw7_archive_sections VALUES(?,?,?,?)',e.id,i,t.label,JSON.stringify(t.headers));
    for(const [j,r] of t.rows.entries()){
     assert.equal(r.cells.length,t.headers.length);
     const id=player(r);
     if(get('SELECT 1 FROM pzw7_player_results WHERE player_id=? AND event_id=? AND round_key=?',id,e.id,r.round_key))throw Error('Powtórzony wynik: '+e.id+' '+r.source);
     store.setResult({player_id:id,event_id:e.id,round_key:r.round_key,placing:r.placing,weight_g:r.weight_g,source_ref:e.source_url});
     run('INSERT INTO pzw7_historical_result VALUES(?,?,?,?,?,?,?)',id,e.id,r.round_key,r.source,r.points??null,r.point_label??null,r.note||'');
     run('INSERT INTO pzw7_archive_section_rows VALUES(?,?,?,?,?,?)',e.id,i,j,id,r.round_key,JSON.stringify(r.cells));
    }
   }
  }
  assert.equal(get('SELECT count(*) n FROM pzw7_archive_section_rows').n,354);
  run('INSERT INTO pzw7_archive_migrations(id) VALUES(?)',migration);db.exec('COMMIT');return 'installed';
 }catch(e){try{db.exec('ROLLBACK')}catch{}throw e;}
}
function sections(db,id){
 return db.prepare('SELECT seq,label,headers_json FROM pzw7_archive_sections WHERE event_id=? ORDER BY seq').all(id).map(t=>({label:t.label,headers:JSON.parse(t.headers_json),rows:db.prepare('SELECT player_id,cells_json FROM pzw7_archive_section_rows WHERE event_id=? AND section_seq=? ORDER BY seq').all(id,t.seq).map(r=>({player_id:r.player_id,cells:JSON.parse(r.cells_json)}))}));
}
module.exports={schema,apply,sections};
