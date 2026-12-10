'use strict';
const assert=require('node:assert/strict');
const data=require('./archive-2011.json');
const {approvedDisplay}=require('./historical-events.cjs');
const key=(a,b)=>[a,b].map(s=>s.normalize('NFC').trim().toLocaleLowerCase('pl').replace(/\s+/g,' ')).join('|');
function schema(db){
 db.exec(`CREATE TABLE IF NOT EXISTS pzw7_historical_result (
 player_id TEXT NOT NULL,event_id TEXT NOT NULL,round_key TEXT NOT NULL,source_name TEXT NOT NULL,points REAL,point_label TEXT,note TEXT NOT NULL DEFAULT '',
 PRIMARY KEY(player_id,event_id,round_key),FOREIGN KEY(player_id,event_id,round_key) REFERENCES pzw7_player_results(player_id,event_id,round_key));
 CREATE TABLE IF NOT EXISTS pzw7_historical_gp (
 id TEXT PRIMARY KEY,year INTEGER NOT NULL,discipline TEXT NOT NULL,category TEXT NOT NULL,source_url TEXT NOT NULL,headers_json TEXT NOT NULL,note TEXT NOT NULL,place_label TEXT NOT NULL);
 CREATE TABLE IF NOT EXISTS pzw7_historical_gp_rows (
 gp_id TEXT NOT NULL REFERENCES pzw7_historical_gp(id),seq INTEGER NOT NULL,player_id TEXT NOT NULL REFERENCES pzw7_players(id),source_name TEXT NOT NULL,placing INTEGER NOT NULL,points REAL NOT NULL,cells_json TEXT NOT NULL,
 PRIMARY KEY(gp_id,seq),UNIQUE(gp_id,player_id));
 CREATE TABLE IF NOT EXISTS pzw7_historical_gp_unlinked_rows (
 gp_id TEXT NOT NULL REFERENCES pzw7_historical_gp(id),seq INTEGER NOT NULL,source_name TEXT NOT NULL,placing INTEGER NOT NULL,points REAL NOT NULL,cells_json TEXT NOT NULL,PRIMARY KEY(gp_id,seq));
 CREATE TABLE IF NOT EXISTS pzw7_historical_gp_rank_only_rows (
 gp_id TEXT NOT NULL REFERENCES pzw7_historical_gp(id),seq INTEGER NOT NULL,player_id TEXT NOT NULL REFERENCES pzw7_players(id),source_name TEXT NOT NULL,placing INTEGER NOT NULL,cells_json TEXT NOT NULL,PRIMARY KEY(gp_id,seq),UNIQUE(gp_id,player_id));`);
}
function apply(db,store,batch=data,batchId='historical-2011-batch1',expectedEvents=3,expectedResults=57,expectedGP=129){
 const get=(q,...a)=>db.prepare(q).get(...a),all=(q,...a)=>db.prepare(q).all(...a),run=(q,...a)=>db.prepare(q).run(...a);
 assert.equal(batch.events.length,expectedEvents);assert.equal(batch.events.reduce((s,e)=>s+e.rows.length,0),expectedResults);
 assert.equal(batch.classifications.reduce((s,c)=>s+c.rows.length,0),expectedGP);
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
   run('INSERT INTO pzw7_event_meta(event_id,venue,gp,source_url,notes) VALUES(?,?,?,?,?)',e.id,e.venue,0,e.source_url,'Archiwalny wynik źródłowy. GP roczny zachowany osobno.');
   for(const r of e.rows){
    const id=player(r);
    store.setResult({player_id:id,event_id:e.id,round_key:'overall',placing:r.placing,weight_g:r.weight_g,source_ref:e.source_url});
    run('INSERT INTO pzw7_historical_result VALUES(?,?,?,?,?,?,?)',id,e.id,'overall',r.source,r.points??null,e.pointLabel,r.note||'');
   }
  }
  for(const c of batch.classifications){
   run('INSERT INTO pzw7_historical_gp VALUES(?,?,?,?,?,?,?,?)',c.id,c.year,c.discipline,c.category,c.source_url,JSON.stringify(c.headers),c.note,c.placeLabel);
   for(const [i,r] of c.rows.entries()){
    assert.equal(r.cells.length,c.headers.length);
    if(r.placeOnly===true){
     assert.equal(r.points,null);run('INSERT INTO pzw7_historical_gp_rank_only_rows VALUES(?,?,?,?,?,?)',c.id,i,player(r),r.source,r.placing,JSON.stringify(r.cells));
    }else if(r.unlinked===true){
     assert(r.source&&!r.first_name&&!r.last_name);
     run('INSERT INTO pzw7_historical_gp_unlinked_rows VALUES(?,?,?,?,?,?)',c.id,i,r.source,r.placing,r.points,JSON.stringify(r.cells));
    }else run('INSERT INTO pzw7_historical_gp_rows VALUES(?,?,?,?,?,?,?)',c.id,i,player(r),r.source,r.placing,r.points,JSON.stringify(r.cells));
   }
  }
  assert.equal(batch.events.reduce((s,e)=>s+get('SELECT count(*) n FROM pzw7_historical_result WHERE event_id=?',e.id).n,0),expectedResults);
  assert.equal(batch.classifications.reduce((s,c)=>s+get('SELECT count(*) n FROM pzw7_historical_gp_rows WHERE gp_id=?',c.id).n+get('SELECT count(*) n FROM pzw7_historical_gp_unlinked_rows WHERE gp_id=?',c.id).n+get('SELECT count(*) n FROM pzw7_historical_gp_rank_only_rows WHERE gp_id=?',c.id).n,0),expectedGP);
  run('INSERT INTO pzw7_archive_migrations(id) VALUES(?)',batchId);db.exec('COMMIT');return 'installed';
 }catch(e){try{db.exec('ROLLBACK')}catch{}throw e;}
}
function seasons(db){return db.prepare('SELECT DISTINCT year,discipline FROM pzw7_historical_gp ORDER BY year DESC,discipline').all();}
function classifications(db,year,discipline){
 const groups=db.prepare('SELECT id,category,headers_json,note FROM pzw7_historical_gp WHERE year=? AND discipline=? ORDER BY CASE WHEN category LIKE \'Seniorzy%\' THEN 0 WHEN category=\'Juniorzy\' THEN 1 ELSE 2 END,id').all(year,discipline);
 const players=new Map(db.prepare('SELECT id,first_name,last_name FROM pzw7_players').all().map(p=>[p.id,p]));
 return groups.map(g=>({id:g.id,category:g.category,headers:JSON.parse(g.headers_json),note:g.note,rows:db.prepare('SELECT player_id,cells_json,seq,placing FROM pzw7_historical_gp_rows WHERE gp_id=? UNION ALL SELECT NULL AS player_id,cells_json,seq,placing FROM pzw7_historical_gp_unlinked_rows WHERE gp_id=? UNION ALL SELECT player_id,cells_json,seq,placing FROM pzw7_historical_gp_rank_only_rows WHERE gp_id=? ORDER BY seq').all(g.id,g.id,g.id).map(r=>{const cells=JSON.parse(r.cells_json),p=players.get(r.player_id),display=p?approvedDisplay(cells,p.first_name,p.last_name):null;return {player_id:r.player_id,placing:r.placing,cells,...(display?{display_cells:display}:{})}})}));
}
function history(db,id){return db.prepare('SELECT g.year,g.discipline,g.category,g.place_label,r.placing,r.points FROM pzw7_historical_gp_rows r JOIN pzw7_historical_gp g ON g.id=r.gp_id WHERE r.player_id=? UNION ALL SELECT g.year,g.discipline,g.category,g.place_label,r.placing,NULL AS points FROM pzw7_historical_gp_rank_only_rows r JOIN pzw7_historical_gp g ON g.id=r.gp_id WHERE r.player_id=? ORDER BY year DESC,discipline,category').all(id,id);}
module.exports={schema,apply,seasons,classifications,history};
