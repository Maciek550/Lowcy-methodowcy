// PZW7: isolated player registry. Integrate with the application's authenticated admin router.
// No production data is created automatically. The caller supplies its database and authorization.
'use strict';
const { randomUUID } = require('node:crypto');
const { DatabaseSync } = require('node:sqlite');
// This mixed trout competition keeps its own category. A venue alone never
// determines the discipline: Nowodwory can also host Method Feeder events.
function eventDiscipline(title,discipline){
  const key=String(discipline).normalize('NFC').trim().toLocaleLowerCase('pl');
  return ['towarzyskie','spinning','mucha','spinning / mucha','spinning kontra mucha'].includes(key)&&/\bspinn?ing\s+kontra\s+mucha\b/i.test(title)
    ? 'Pstrągi' : discipline;
}
function registry(db) {
  db.exec(`PRAGMA foreign_keys=ON;
    CREATE TABLE IF NOT EXISTS pzw7_players (
      id TEXT PRIMARY KEY, first_name TEXT NOT NULL, last_name TEXT NOT NULL,
      active INTEGER NOT NULL DEFAULT 1 CHECK(active IN(0,1)),
      historical INTEGER NOT NULL DEFAULT 0 CHECK(historical IN(0,1)),
      account_id TEXT UNIQUE, created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
    );
    CREATE TABLE IF NOT EXISTS pzw7_player_events (
      id TEXT PRIMARY KEY, title TEXT NOT NULL, event_date TEXT NOT NULL,
      discipline TEXT NOT NULL, status TEXT NOT NULL CHECK(status IN('planned','open','closed','finished','cancelled'))
    );
    CREATE TABLE IF NOT EXISTS pzw7_player_registrations (
      player_id TEXT NOT NULL REFERENCES pzw7_players(id), event_id TEXT NOT NULL REFERENCES pzw7_player_events(id),
      status TEXT NOT NULL CHECK(status IN('pending','confirmed','withdrawn','reserve')),
      PRIMARY KEY(player_id,event_id)
    );
    CREATE TABLE IF NOT EXISTS pzw7_player_results (
      player_id TEXT NOT NULL REFERENCES pzw7_players(id), event_id TEXT NOT NULL REFERENCES pzw7_player_events(id),
      round_key TEXT NOT NULL, placing INTEGER CHECK(placing>0), weight_g INTEGER CHECK(weight_g>=0),
      source_ref TEXT, PRIMARY KEY(player_id,event_id,round_key)
    );
    CREATE INDEX IF NOT EXISTS pzw7_reg_event ON pzw7_player_registrations(event_id);
    CREATE INDEX IF NOT EXISTS pzw7_results_event ON pzw7_player_results(event_id);
  `);
  // Additive schema upgrade; preserve existing IDs, results, accounts and explicit inactive status.
  if(!db.prepare('PRAGMA table_info(pzw7_players)').all().some(c=>c.name==='historical')){
    db.exec('ALTER TABLE pzw7_players ADD COLUMN historical INTEGER NOT NULL DEFAULT 0 CHECK(historical IN(0,1))');
  }
  const query = (s,...a) => db.prepare(s).all(...a);
  const run = (s,...a) => db.prepare(s).run(...a);
  const get = (s,...a) => db.prepare(s).get(...a);
  const required = (v,label) => {
    if(typeof v !== 'string' || !v.trim() || v.length>500) throw new Error('Nieprawidłowe pole: '+label);
    return v.trim();
  };
  const cleanId = v => required(v,'identyfikator');
  const player = id => {
    const row=get('SELECT * FROM pzw7_players WHERE id=?',cleanId(id));
    if(!row) throw new Error('Nie znaleziono zawodnika');
    return row;
  };
  const fold = s => String(s).toLocaleLowerCase('pl').normalize('NFD').replace(/\p{M}/gu,'').replace(/ł/g,'l');
  return {
    addPlayer({first_name,last_name,id=randomUUID(),historical=false}) {
      if(typeof historical!=='boolean') throw new Error('Nieprawidłowy status');
      run('INSERT INTO pzw7_players(id,first_name,last_name,active,historical) VALUES(?,?,?,?,?)',cleanId(id),required(first_name,'imię'),required(last_name,'nazwisko'),Number(!historical),Number(historical));
      return player(id);
    },
    setActive(id,active) {
      player(id);
      if(typeof active!=='boolean') throw new Error('Nieprawidłowy status');
      run('UPDATE pzw7_players SET active=?,historical=0 WHERE id=?',Number(active),id);
      return player(id);
    },
    setStatus(id,status) {
      player(id);
      if(!['active','inactive','historical'].includes(status)) throw new Error('Nieprawidłowy status');
      run('UPDATE pzw7_players SET active=?,historical=? WHERE id=?',Number(status==='active'),Number(status==='historical'),id);
      return player(id);
    },
    linkAccount(id,accountId) {
      const row=player(id);
      accountId=cleanId(accountId);
      if(row.account_id && row.account_id!==accountId) throw new Error('Zawodnik ma już powiązane konto');
      run('UPDATE pzw7_players SET account_id=? WHERE id=?',accountId,id);
      return player(id);
    },
    list({search='',activeOnly=false}={}) {
      const rows=query(`SELECT p.*,
        (SELECT COUNT(DISTINCT r.event_id) FROM pzw7_player_results r WHERE r.player_id=p.id) AS starts,
        (SELECT COUNT(*) FROM pzw7_player_registrations r JOIN pzw7_player_events e ON e.id=r.event_id
          WHERE r.player_id=p.id AND r.status IN ('pending','confirmed','reserve') AND e.status IN ('planned','open','closed')) AS current_registrations
        FROM pzw7_players p WHERE (?=0 OR p.active=1)`,Number(Boolean(activeOnly)));
      const term=fold(search).trim();
      return rows.filter(r=>!term || fold(r.first_name+' '+r.last_name+' '+r.last_name+' '+r.first_name).includes(term))
        .sort((a,b)=>a.last_name.localeCompare(b.last_name,'pl')||a.first_name.localeCompare(b.first_name,'pl')||a.id.localeCompare(b.id));
    },
    upsertEvent({id,title,event_date,discipline,status,allowYearOnly=false}) {
      const historicalYear=allowYearOnly===true&&status==='finished'&&/^archive-/.test(id)&&/^\d{4}$/.test(event_date)&&Number(event_date)>=1900&&Number(event_date)<2027;
      if(!historicalYear&&(!/^\d{4}-\d{2}-\d{2}$/.test(event_date)||Number.isNaN(Date.parse(event_date))||new Date(event_date).toISOString().slice(0,10)!==event_date)) throw new Error('Nieprawidłowa data');
      run(`INSERT INTO pzw7_player_events VALUES(?,?,?,?,?)
        ON CONFLICT(id) DO UPDATE SET title=excluded.title,event_date=excluded.event_date,discipline=excluded.discipline,status=excluded.status`,
        cleanId(id),required(title,'nazwa'),event_date,eventDiscipline(title,required(discipline,'dyscyplina')),status);
    },
    setRegistration({player_id,event_id,status}) {
      player(player_id);
      run(`INSERT INTO pzw7_player_registrations VALUES(?,?,?) ON CONFLICT(player_id,event_id) DO UPDATE SET status=excluded.status`,player_id,cleanId(event_id),status);
    },
    setResult({player_id,event_id,round_key='overall',placing=null,weight_g=null,source_ref=null,allowFractionalPlace=false}) {
      player(player_id);
      if(placing!==null && (typeof placing!=='number'||placing<1||!(Number.isSafeInteger(placing)||(allowFractionalPlace&&Number.isSafeInteger(placing*2))))) throw new Error('Nieprawidłowe miejsce');
      if(weight_g!==null && (!Number.isSafeInteger(weight_g)||weight_g<0)) throw new Error('Nieprawidłowa waga');
      run(`INSERT INTO pzw7_player_results VALUES(?,?,?,?,?,?)
        ON CONFLICT(player_id,event_id,round_key) DO UPDATE SET placing=excluded.placing,weight_g=excluded.weight_g,source_ref=excluded.source_ref`,
        player_id,cleanId(event_id),required(round_key,'tura'),placing,weight_g,source_ref);
    },
    card(id) {
      const profile=player(id);
      const registrations=query(`SELECT e.*,r.status AS registration_status FROM pzw7_player_registrations r
        JOIN pzw7_player_events e ON e.id=r.event_id WHERE r.player_id=? ORDER BY event_date DESC,e.id`,id);
      const results=query(`SELECT e.*,r.round_key,r.placing,r.weight_g,r.source_ref FROM pzw7_player_results r
        JOIN pzw7_player_events e ON e.id=r.event_id WHERE r.player_id=? ORDER BY event_date DESC,e.id,r.round_key`,id);
      const current=registrations.filter(r=>['planned','open','closed'].includes(r.status)&&['pending','confirmed','reserve'].includes(r.registration_status));
      const history=Object.values([...registrations,...results].reduce((acc,r)=>{
        const entry=acc[r.id]??={id:r.id,title:r.title,event_date:r.event_date,discipline:r.discipline,status:r.status,registration_status:null,results:[]};
        if(r.registration_status) entry.registration_status=r.registration_status;
        if(r.round_key) entry.results.push({round_key:r.round_key,placing:r.placing,weight_g:r.weight_g,source_ref:r.source_ref});
        return acc;
      },Object.create(null))).sort((a,b)=>b.event_date.localeCompare(a.event_date)||a.id.localeCompare(b.id));
      return {profile,current_registrations:current,history,results,starts:new Set(results.map(r=>r.id)).size};
    }
  };
}
// Admin-only read API. Authorization is mandatory and supplied by the existing application;
// failure, missing session or rejected authorization all fail closed.
function adminApi(store, authorizeAdmin) {
  if(typeof authorizeAdmin!=='function') throw new Error('Wymagana kontrola uprawnień administratora');
  return async function(req,res) {
    const url=new URL(req.url,'http://localhost');
    if(!/^\/api\/admin\/players(?:\/[^/]+)?$/.test(url.pathname)) return false;
    const send=(status,body)=>{res.writeHead(status,{'Content-Type':'application/json; charset=utf-8','Cache-Control':'no-store'});res.end(JSON.stringify(body));return true;};
    let allowed=false;
    try{allowed=(await authorizeAdmin(req))===true;}catch{}
    if(!allowed) return send(403,{error:'Brak uprawnień'});
    if(req.method!=='GET') return send(405,{error:'Niedozwolona metoda'});
    try{
      const id=url.pathname.split('/')[4];
      return send(200,id?store.card(decodeURIComponent(id)):store.list({search:url.searchParams.get('q')||'',activeOnly:url.searchParams.get('active')==='1'}));
    }catch(e){return send(e.message==='Nie znaleziono zawodnika'?404:400,{error:'Nie można odczytać danych zawodnika'});}
  };
}
module.exports={registry,adminApi,eventDiscipline};
if(require.main===module) {
  const assert=require('node:assert/strict');
  const fs=require('node:fs'),os=require('node:os'),path=require('node:path');
  const dir=fs.mkdtempSync(path.join(os.tmpdir(),'pzw7-registry-'));
  const file=path.join(dir,'test.sqlite');
  async function test(){
    let db=new DatabaseSync(file);
    let s=registry(db);
    const a=s.addPlayer({first_name:'Łukasz',last_name:'Testowy'});
    const b=s.addPlayer({first_name:'Łukasz',last_name:'Testowy'});
    assert.notEqual(a.id,b.id); assert.equal(s.list({search:'lukasz testowy'}).length,2);
    s.linkAccount(a.id,'account-A');
    assert.throws(()=>s.linkAccount(b.id,'account-A'));
    assert.throws(()=>s.linkAccount(a.id,'account-B'));
    s.upsertEvent({id:'old',title:'Archiwum',event_date:'2025-01-01',discipline:'Spławik',status:'finished'});
    s.upsertEvent({id:'new',title:'Nowe zawody',event_date:'2027-01-01',discipline:'Method feeder',status:'open'});
    s.setRegistration({player_id:a.id,event_id:'new',status:'confirmed'});
    s.setRegistration({player_id:b.id,event_id:'new',status:'withdrawn'});
    s.setResult({player_id:a.id,event_id:'old',round_key:'T1',placing:1,weight_g:8000});
    s.setResult({player_id:a.id,event_id:'old',round_key:'T2',placing:2,weight_g:5000});
    s.setResult({player_id:a.id,event_id:'old',placing:1,weight_g:13000,source_ref:'test-source'});
    assert.throws(()=>s.setResult({player_id:b.id,event_id:'missing',placing:1}));
    assert.throws(()=>s.setResult({player_id:b.id,event_id:'old',weight_g:-1}));
    assert.equal(s.card(a.id).starts,1); assert.equal(s.card(a.id).history.length,2);
    assert.equal(s.card(a.id).current_registrations.length,1);
    assert.equal(s.card(b.id).current_registrations.length,0); assert.equal(s.card(b.id).starts,0);
    s.setActive(a.id,false); assert.equal(s.list({activeOnly:true}).length,1);
    db.close(); db=new DatabaseSync(file);s=registry(db);
    assert.equal(s.card(a.id).results.length,3); assert.equal(s.card(a.id).profile.account_id,'account-A');
    assert.equal(s.list().length,2);
    const mock=()=>({writeHead(n){this.status=n},end(v){this.body=JSON.parse(v)}});
    const route=adminApi(s,req=>req.admin===true);
    let res=mock(); await route({url:'/api/admin/players',method:'GET'},res);assert.equal(res.status,403);
    res=mock();await route({url:'/api/admin/players/'+a.id,method:'GET',admin:true},res);assert.equal(res.status,200);assert.equal(res.body.starts,1);
    res=mock();await route({url:'/api/admin/players/missing',method:'GET',admin:true},res);assert.equal(res.status,404);
    s.upsertEvent({id:'new',title:'Nowe zawody',event_date:'2027-01-01',discipline:'Method feeder',status:'finished'});
    assert.equal(s.card(a.id).current_registrations.length,0);assert.equal(s.card(a.id).history.length,2);
    db.close(); console.log('PASS: identity, account uniqueness, registrations, rounds, history, persistence, search, authorization');
  }
  test().catch(e=>{console.error(e);process.exitCode=1}).finally(()=>fs.rmSync(dir,{recursive:true,force:true}));
}
