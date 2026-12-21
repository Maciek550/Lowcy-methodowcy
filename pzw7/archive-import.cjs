'use strict';
const assert=require('node:assert/strict');
const data=require('./archive-lasomin-20260905.json');
const key=(a,b)=>[a,b].map(s=>s.trim().toLocaleLowerCase('pl').normalize('NFD').replace(/\p{M}/gu,'').replace(/ł/g,'l')).join('|');
function schema(db){
  db.exec(`CREATE TABLE IF NOT EXISTS pzw7_result_detail (
    player_id TEXT NOT NULL,event_id TEXT NOT NULL,round_key TEXT NOT NULL,
    station TEXT NOT NULL DEFAULT '',sector_points REAL NOT NULL CHECK(sector_points>=0),
    PRIMARY KEY(player_id,event_id,round_key),
    FOREIGN KEY(player_id,event_id,round_key) REFERENCES pzw7_player_results(player_id,event_id,round_key) ON DELETE CASCADE
  );
  CREATE TABLE IF NOT EXISTS pzw7_archive_migrations(id TEXT PRIMARY KEY,imported_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP);`);
}
function validate(d){
  assert.equal(d.rows.length,28);assert.equal(new Set(d.rows.map(r=>key(r.first_name,r.last_name))).size,28);
  assert.equal(d.event_date,'2026-09-05');
  assert.equal(d.rows.reduce((s,r)=>s+r.total,0),1335028);
  assert.equal(d.rows.reduce((s,r)=>s+r.T1.weight_g,0),530590);
  assert.equal(d.rows.reduce((s,r)=>s+r.T2.weight_g,0),804438);
  for(const name of ['overall','T1','T2']){
    const places=d.rows.map(r=>name==='overall'?r.placing:r[name].placing).sort((a,b)=>a-b);
    assert.deepEqual(places,Array.from({length:28},(_,i)=>i+1));
    if(name!=='overall'){
      assert.equal(new Set(d.rows.map(r=>r[name].station)).size,28);
      for(const sector of ['A','B','C','D']){
        const rr=d.rows.filter(r=>r[name].station.startsWith(sector)).map(r=>r[name].points).sort((a,b)=>a-b);
        assert.deepEqual(rr,[1,2,3,4,5,6,7]);
      }
    }
  }
  for(const r of d.rows){assert.equal(r.total,r.T1.weight_g+r.T2.weight_g);assert.equal(r.points,r.T1.points+r.T2.points);}
}
function applyArchive(db,store){
  validate(data);
  const get=(q,...a)=>db.prepare(q).get(...a),all=(q,...a)=>db.prepare(q).all(...a),run=(q,...a)=>db.prepare(q).run(...a);
  db.exec('BEGIN IMMEDIATE');
  try{
    if(get('SELECT id FROM pzw7_archive_migrations WHERE id=?',data.id)){db.exec('COMMIT');return {status:'installed'};}
    const same=get(`SELECT e.id FROM pzw7_player_events e LEFT JOIN pzw7_event_meta m ON m.event_id=e.id WHERE e.id=? OR m.source_url=? OR (e.event_date=? AND lower(e.discipline)=lower(?) AND lower(COALESCE(m.venue,'')) LIKE '%lasomin%')`,data.id,data.source_url,data.event_date,data.discipline);
    const names=new Set(all('SELECT first_name,last_name FROM pzw7_players').map(p=>key(p.first_name,p.last_name)));
    if(same||data.rows.some(p=>names.has(key(p.first_name,p.last_name)))){
      db.exec('ROLLBACK');return {status:'conflict'};
    }
    store.upsertEvent({id:data.id,title:data.title,event_date:data.event_date,discipline:data.discipline,status:'finished'});
    run('INSERT INTO pzw7_event_meta(event_id,venue,gp,source_url,notes) VALUES(?,?,?,?,?)',data.id,data.venue,1,data.source_url,'Archiwalne wyniki obu tur. Punkty sektorowe nie są punktami rocznej klasyfikacji GPx.');
    for(const p of data.rows){
      const id=store.addPlayer({first_name:p.first_name,last_name:p.last_name,historical:true}).id;
      for(const [round_key,r] of [['overall',{placing:p.placing,weight_g:p.total,station:'',points:p.points}],['T1',p.T1],['T2',p.T2]]){
        store.setResult({player_id:id,event_id:data.id,round_key,placing:r.placing,weight_g:r.weight_g,source_ref:data.source_url});
        run('INSERT INTO pzw7_result_detail VALUES(?,?,?,?,?)',id,data.id,round_key,r.station,r.points);
      }
    }
    assert.equal(get('SELECT count(*) n FROM pzw7_player_results WHERE event_id=?',data.id).n,84);
    assert.equal(get("SELECT sum(weight_g) n FROM pzw7_player_results WHERE event_id=? AND round_key='overall'",data.id).n,1335028);
    run('INSERT INTO pzw7_archive_migrations(id) VALUES(?)',data.id);
    db.exec('COMMIT');return {status:'installed'};
  }catch(e){try{db.exec('ROLLBACK')}catch{}throw e;}
}
module.exports={schema,applyArchive,validate,data};
