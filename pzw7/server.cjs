'use strict';
const {isMethodDiscipline,disciplineLabel,displayedCompetition}=require('./discipline-labels.mjs');
const http=require('node:http');
const {gzip}=require('node:zlib');
const {DatabaseSync}=require('node:sqlite');
const {randomBytes,randomInt,randomUUID,scryptSync,timingSafeEqual,createHash}=require('node:crypto');
const fs=require('node:fs'),path=require('node:path');
const {registry,eventDiscipline}=require('./player-registry.cjs');
const archiveImport=require('./archive-import.cjs');
const historical=require('./historical.cjs');
const historicalEvents=require('./historical-events.cjs');
const archiveNext=require('./archive-next.cjs');
const VERSION='PZW7 0.1.38';
const eventScopes=new Set(['club','district','national','international']);
const tamarack=require('./archive-international.json').events.find(e=>e.id==='archive-2025-02-15-international-podlodowe-tamarack');
// These side classifications use the same competitors as the first two
// championship rounds. They do not add starts, change the finals or award GPx.
const memorialCards=new Map([
  ['archive-2022-06-18-grunwaldzki',{size:15,winner:'Maciej Fabisiak',url:'https://pzw7.ompzw.pl/artykul/18-19-06-2022-kanal-grunwaldzki-splawikowe-mistrzostwa-kola-7',photos:['articlephoto/49/photo-253307.jpg','articlephoto/49/photo-253305.jpg']}],
  ['archive-2023-05-27-miodunski-memorial-kujanka',{size:11,winner:'Jacek Dorant',url:'https://pzw7.ompzw.pl/news/mistrzostwa-kola-nr-7-w-splawiku-27-28-maja-kanal-miodunski',roundsId:'archive-2023-05-27-miodunski-splawik-mk',photos:['newsphoto/103/photo-268424.jpg']}],
  ['archive-2024-05-25-miodunski-mk',{size:10,winner:'Artur Kaliszewski',url:'https://pzw7.ompzw.pl/news/splawikowe-mistrzostwa-kola-nr-7-kanal-miodunski',photos:['newsphoto/119/photo-291569.jpg','newsphoto/119/photo-291570.jpg']}],
  ['archive-2025-05-24-miodunski-mk',{size:10,winner:'Maciej Fabisiak',url:'https://pzw7.ompzw.pl/news/mistrzostwa-kola-w-splawiku',photos:['newsphoto/133/photo-314328.jpg']}],
]);
function memorialTable(first,second,{size,winner}){
  if(first?.rows.length!==size||second?.rows.length!==size)return null;
  const weightIndex=t=>t.headers.indexOf('Waga [g]');
  function read(t){
    const weight=weightIndex(t);
    if(weight<0)return null;
    const rows=new Map();
    for(const r of t.rows){
      const name=(r.display_cells||r.cells)[1],grams=String(r.cells[weight]??'');
      if(!r.player_id||!name||rows.has(r.player_id)||!Number.isFinite(r.placing)||r.placing<1||!/^\d+$/.test(grams))return null;
      rows.set(r.player_id,{name,place:r.placing,grams:Number(grams)});
    }
    return rows;
  }
  const a=read(first),b=read(second);if(!a||!b)return null;
  const standings=[];
  for(const [id,x] of a){
    const y=b.get(id);if(!y||x.name!==y.name)return null;
    standings.push({id,name:x.name,first:x.place,second:y.place,points:x.place+y.place,grams:x.grams+y.grams});
  }
  standings.sort((a,b)=>a.points-b.points||b.grams-a.grams||a.name.localeCompare(b.name,'pl'));
  if(standings[0].name!==winner)return null;
  let placing=0;
  const rows=standings.map((s,i)=>{
    const prev=standings[i-1];
    if(!prev||prev.points!==s.points||prev.grams!==s.grams)placing=i+1;
    return {player_id:s.id,placing,cells:[String(placing),s.name,String(s.first),String(s.second),String(s.points),String(s.grams)]};
  });
  return {memorial_summary:true,label:'Memoriał Michejasza Kujanka – klasyfikacja po dwóch turach',headers:['Miejsce','Zawodnik','I tura','II tura','Suma pkt','Waga [g]'],rows};
}
function inferScope(e){
  const id=String(e.id||''),title=String(e.title||'');
  if(/(?:^|[-_])international(?:[-_]|$)/i.test(id))return 'international';
  // The archival identifier marks the competition level even when a district organizes it.
  if(/(?:^|[-_])national(?:[-_]|$)/i.test(id))return 'national';
  if(/(?:^|[-_])(?:okreg|district)(?:[-_]|$)/i.test(id)||/\b(?:mistrzostw\S*|gpx?|puchar\S*|zawod\S*|eliminacj\S*)\s+(?:okręgu|OM\b)/i.test(title))return 'district';
  if(/ogólnopolsk\S*|\b(?:mistrzostw\S*|gpx?|grand prix|puchar\S*)\s+polski\b/i.test(title))return 'national';
  return 'club';
}
const hash=v=>createHash('sha256').update(v).digest('hex');
const fail=(message,status=400)=>{throw Object.assign(new Error(message),{status})};
const str=(v,max=200,required=true)=>{
  if(typeof v!=='string'||v.length>max||(required&&!v.trim()))fail('Nieprawidłowe dane tekstowe.');
  return v.trim();
};
const num=(v,min=0)=>{if(!Number.isSafeInteger(v)||v<min)fail('Nieprawidłowa liczba.');return v;};
const passwordHash=(p,salt=randomBytes(16).toString('hex'))=>salt+':'+scryptSync(p,salt,64).toString('hex');
function passwordOK(p,stored){
  if(typeof p!=='string'||p.length>200||!stored)return false;
  const [salt,h]=stored.split(':');if(!salt||!h||h.length!==128)return false;
  return timingSafeEqual(Buffer.from(h,'hex'),Buffer.from(passwordHash(p,salt).split(':')[1],'hex'));
}
const namedAdminLogins=['admin1','admin2','admin3','admin4'];
const reservedLogin=login=>login.toLowerCase()==='admin'||namedAdminLogins.includes(login.toLowerCase());
const validPlayerPassword=p=>p.length>=4&&p.length<=6;
function createApp({dbFile,adminPassword,namedAdminPassword='',secure=true,importArchive=false,importHistorical=importArchive,importHistoricalEvents=importHistorical,importNext=false,importMarine=false,importGruntGP=false,importPartialGP=false,importWieliszew=false,import2022to2025=false}){
  const db=new DatabaseSync(dbFile);db.exec('PRAGMA foreign_keys=ON; PRAGMA journal_mode=WAL; PRAGMA busy_timeout=5000');
  const store=registry(db);
  const all=(q,...a)=>db.prepare(q).all(...a),get=(q,...a)=>db.prepare(q).get(...a),run=(q,...a)=>db.prepare(q).run(...a);
  db.exec(`CREATE TABLE IF NOT EXISTS pzw7_event_meta (
    event_id TEXT PRIMARY KEY REFERENCES pzw7_player_events(id),
    venue TEXT NOT NULL DEFAULT '', gp INTEGER NOT NULL DEFAULT 0 CHECK(gp IN(0,1)),
    source_url TEXT NOT NULL DEFAULT '', notes TEXT NOT NULL DEFAULT ''
  );
  CREATE TABLE IF NOT EXISTS pzw7_event_scope (
    event_id TEXT PRIMARY KEY REFERENCES pzw7_player_events(id),
    scope TEXT NOT NULL CHECK(scope IN('club','district','national','international'))
  );
  CREATE TABLE IF NOT EXISTS pzw7_draw_drafts (
    event_id TEXT NOT NULL REFERENCES pzw7_player_events(id),
    round INTEGER NOT NULL CHECK(round IN(1,2)),
    round_count INTEGER NOT NULL CHECK(round_count IN(1,2)),
    layout TEXT NOT NULL, lineup_json TEXT NOT NULL, assignments_json TEXT NOT NULL,
    created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
    PRIMARY KEY(event_id,round)
  );
  CREATE TABLE IF NOT EXISTS pzw7_weighing_drafts (
    event_id TEXT NOT NULL, round INTEGER NOT NULL,
    player_id TEXT NOT NULL REFERENCES pzw7_players(id),
    weight_g INTEGER NOT NULL CHECK(weight_g BETWEEN 0 AND 10000000),
    FOREIGN KEY(event_id,round) REFERENCES pzw7_draw_drafts(event_id,round),
    PRIMARY KEY(event_id,round,player_id)
  );
  CREATE TABLE IF NOT EXISTS pzw7_gp_rules(
    year INTEGER NOT NULL, discipline TEXT NOT NULL, direction TEXT NOT NULL CHECK(direction IN('asc','desc')),
    PRIMARY KEY(year,discipline)
  );
  CREATE TABLE IF NOT EXISTS pzw7_gp_points (
    event_id TEXT NOT NULL REFERENCES pzw7_player_events(id),player_id TEXT NOT NULL REFERENCES pzw7_players(id),
    points REAL NOT NULL, PRIMARY KEY(event_id,player_id)
  );
  CREATE TABLE IF NOT EXISTS pzw7_accounts(
    id TEXT PRIMARY KEY, login TEXT NOT NULL UNIQUE COLLATE NOCASE,password_hash TEXT NOT NULL
  );
  CREATE TABLE IF NOT EXISTS pzw7_account_requests(
    id TEXT PRIMARY KEY, login TEXT NOT NULL UNIQUE COLLATE NOCASE,
    first_name TEXT NOT NULL,last_name TEXT NOT NULL,password_hash TEXT NOT NULL,
    status TEXT NOT NULL DEFAULT 'pending' CHECK(status IN('pending','approved','rejected')),
    created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
  );
  CREATE TABLE IF NOT EXISTS pzw7_sessions(
    token_hash TEXT PRIMARY KEY, role TEXT NOT NULL, account_id TEXT, expires INTEGER NOT NULL
  );
  CREATE TABLE IF NOT EXISTS pzw7_named_admin_credentials(
    login TEXT PRIMARY KEY CHECK(login='admin1'), password_hash TEXT NOT NULL
  );
  CREATE TABLE IF NOT EXISTS pzw7_signup_requests(
    id TEXT PRIMARY KEY,event_id TEXT NOT NULL REFERENCES pzw7_player_events(id),
    name TEXT NOT NULL,contact TEXT NOT NULL,status TEXT NOT NULL DEFAULT 'pending',
    player_id TEXT REFERENCES pzw7_players(id),created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
  );`);
  // Older databases have a three-value CHECK constraint. Keep every stored scope.
  db.exec('BEGIN IMMEDIATE');
  try{
    if(!get("SELECT sql FROM sqlite_master WHERE name='pzw7_event_scope'").sql.includes("'international'")){
      db.exec(`CREATE TABLE pzw7_event_scope_upgrade (
        event_id TEXT PRIMARY KEY REFERENCES pzw7_player_events(id),
        scope TEXT NOT NULL CHECK(scope IN('club','district','national','international'))
      );
      INSERT INTO pzw7_event_scope_upgrade SELECT event_id,scope FROM pzw7_event_scope;
      DROP TABLE pzw7_event_scope;
      ALTER TABLE pzw7_event_scope_upgrade RENAME TO pzw7_event_scope;`);
    }
    db.exec('COMMIT');
  }catch(e){db.exec('ROLLBACK');throw e;}
  archiveImport.schema(db);
  const archiveStatus=importArchive?archiveImport.applyArchive(db,store).status:null;
  historical.schema(db);
  const historicalStatus=importHistorical&&archiveStatus==='installed'?historical.apply(db,store):null;
  historicalEvents.schema(db);
  const historicalEventsStatus=importHistoricalEvents&&historicalStatus==='installed'?historicalEvents.apply(db,store):null;
  const merklerStatus=historicalEventsStatus==='installed'?historicalEvents.correctMerkler(db):null;
  const archiveNextStatus=importNext&&merklerStatus==='corrected'?archiveNext.apply(db,store):null;
  const marineStatus=importMarine&&archiveNextStatus?.brzoze==='installed'&&archiveNextStatus?.gp2012==='installed'?archiveNext.applyMarine(db,store):null;
  const gruntGPStatus=importGruntGP&&marineStatus==='installed'?archiveNext.applyGruntGP(db,store):null;
  const partialGPStatus=importPartialGP&&gruntGPStatus==='installed'?archiveNext.applyPartialGP(db,store):null;
  const wieliszewStatus=importWieliszew?archiveNext.applyWieliszew(db,store):null;
  const modernArchiveStatus=import2022to2025?archiveNext.apply2022to2025(db,store):null;
  if(modernArchiveStatus)historical.apply(db,store,
    {events:[],classifications:[require('./archive-2011.json').oldSiteIceInterim]},
    'historical-2011-ice-interim-old-site-v1',0,0,33);
  const kobialkaArchive=require('./archive-2015-kobialka-interclub.json').events[0];
  if(modernArchiveStatus)db.prepare('UPDATE pzw7_event_meta SET notes=? WHERE event_id IN (SELECT id FROM pzw7_player_events WHERE id=? AND event_date=?) AND source_url=? AND notes=?')
    .run(kobialkaArchive.note,kobialkaArchive.id,kobialkaArchive.event_date,kobialkaArchive.source_url,kobialkaArchive.prior_note);
  // The regional organiser’s post-event report confirms the venue omitted by the score sheet.
  if(modernArchiveStatus)db.prepare('UPDATE pzw7_event_meta SET venue=?,notes=notes||? WHERE event_id IN (SELECT id FROM pzw7_player_events WHERE id=? AND event_date=?) AND source_url=? AND venue=?')
    .run('Kanał Żerański – Kobiałka',' Miejsce potwierdzone w relacji Okręgu: https://om.pzw.pl/szczegoly-artykulu/mistrzostwa-szkolek-okregu-mazowieckiego-pzw-16052026r-kobialka_uXO7sZjQ5gKIZ8kc0y6K','archive-2026-05-16-szkolki-okreg-splawik','2026-05-16','https://om.pzw.pl/brepo/panel_repo/2026/05/18/nkkgbm/calosc-merged-10.pdf','Nie podano w protokole');
  const zimniewiczStatus=historicalEvents.correctZimniewicz(db);
  const approvedNamesStatus=historicalEvents.correctApprovedNames(db);
  if(modernArchiveStatus)modernArchiveStatus.confirmedNames=require('./archive-club-recovered.json').events.filter(e=>archiveNext.confirmedRows(e).length).map(e=>({id:e.id,status:archiveNext.addConfirmedNameResults(db,store,e)}));
  // One-time classification of legacy archive-only cards whose active status was imported implicitly.
  // Preserve linked accounts, explicit inactive status, current registrations and non-archive starts.
  db.exec('BEGIN IMMEDIATE');
  try {
    const migration='player-historical-status-v1';
    if(!get('SELECT id FROM pzw7_archive_migrations WHERE id=?',migration)){
      run(`UPDATE pzw7_players SET active=0,historical=1
        WHERE active=1 AND historical=0 AND account_id IS NULL
        AND (EXISTS (SELECT 1 FROM pzw7_player_results r WHERE r.player_id=pzw7_players.id AND (r.event_id LIKE 'archive-%' OR r.event_id LIKE 'pzw7-archive-%'))
          OR EXISTS (SELECT 1 FROM pzw7_historical_gp_rows g WHERE g.player_id=pzw7_players.id))
        AND NOT EXISTS (SELECT 1 FROM pzw7_player_results r WHERE r.player_id=pzw7_players.id AND r.event_id NOT LIKE 'archive-%' AND r.event_id NOT LIKE 'pzw7-archive-%')
        AND NOT EXISTS (SELECT 1 FROM pzw7_player_registrations r JOIN pzw7_player_events e ON e.id=r.event_id WHERE r.player_id=pzw7_players.id AND r.status IN ('pending','confirmed','reserve') AND e.status IN ('planned','open','closed'))`);
      run('INSERT INTO pzw7_archive_migrations(id) VALUES(?)',migration);
    }
    db.exec('COMMIT');
  }catch(e){db.exec('ROLLBACK');throw e;}
  // Reclassify existing non-GPx club records in place, keeping IDs and result rows.
  db.exec('BEGIN IMMEDIATE');
  try{
    const categoryMigration='trout-mixed-competitions-v1';
    if(!get('SELECT id FROM pzw7_archive_migrations WHERE id=?',categoryMigration)){
      const candidates=all(`SELECT e.*, s.scope FROM pzw7_player_events e
        LEFT JOIN pzw7_event_meta m ON m.event_id=e.id
        LEFT JOIN pzw7_event_scope s ON s.event_id=e.id
        WHERE COALESCE(m.gp,0)=0`);
      for(const row of candidates){
        if((row.scope||inferScope(row))!=='club')continue;
        const category=eventDiscipline(row.title,row.discipline);
        if(category!==row.discipline)run('UPDATE pzw7_player_events SET discipline=? WHERE id=?',category,row.id);
      }
      run('INSERT INTO pzw7_archive_migrations(id) VALUES(?)',categoryMigration);
    }
    db.exec('COMMIT');
  }catch(e){db.exec('ROLLBACK');throw e;}
  const legionowo=archiveNext.legionowo2011;
  // Do not delete either imported record. Show the dated original once, only
  // if the stored duplicate introduces no unique athlete, catch, or placing in
  // the final and has no separate registrations or GP.
  const legionowoUnified=(()=>{
    if(!modernArchiveStatus)return false;
    const source=(id,date,url)=>get(`SELECT 1 FROM pzw7_player_events e
      JOIN pzw7_event_meta m ON m.event_id=e.id LEFT JOIN pzw7_event_scope s ON s.event_id=e.id
      WHERE e.id=? AND e.event_date=? AND e.status='finished' AND e.discipline='Spinning'
      AND m.venue='Narew – Pogorzelec, Serock i Zegrze' AND m.gp=0 AND m.source_url=? AND COALESCE(s.scope,'district')='district'`,id,date,url);
    if(!source(legionowo.id,'2011-06-18','https://pzw7.ompzw.pl/files/filesfile/1/file-2446.xls')
      ||!source(legionowo.oldId,'2011-06-11','https://pzw7.ompzw.pl/artykul/2011-okregowe-spinningowe'))return false;
    if(['pzw7_player_registrations','pzw7_signup_requests','pzw7_gp_points'].some(table=>get('SELECT 1 FROM '+table+' WHERE event_id=?',legionowo.oldId)))return false;
    const same=get(`SELECT count(*) n FROM pzw7_player_results o JOIN pzw7_player_results k
      ON k.event_id=? AND k.player_id=o.player_id AND k.round_key=o.round_key
      JOIN pzw7_historical_result a ON a.event_id=o.event_id AND a.player_id=o.player_id AND a.round_key=o.round_key
      JOIN pzw7_historical_result b ON b.event_id=k.event_id AND b.player_id=k.player_id AND b.round_key=k.round_key
      WHERE o.event_id=? AND o.weight_g IS k.weight_g AND a.points IS b.points
      AND (o.round_key<>'overall' OR o.placing IS k.placing)`,legionowo.id,legionowo.oldId).n;
    return same===46&&get('SELECT count(*) n FROM pzw7_player_results WHERE event_id=?',legionowo.oldId).n===same;
  })();
  const isVisibleEvent=e=>!legionowoUnified||e.id!==legionowo.oldId;
  const playerCard=id=>{
    const c=store.card(id);
    if(!legionowoUnified)return {...c,historical_gp:historical.history(db,id)};
    const results=c.results.filter(isVisibleEvent);
    return {...c,history:c.history.filter(isVisibleEvent),results,starts:new Set(results.map(r=>r.id)).size,historical_gp:historical.history(db,id)};
  };
  const transaction=fn=>{db.exec('BEGIN IMMEDIATE');try{const v=fn();db.exec('COMMIT');return v}catch(e){db.exec('ROLLBACK');throw e}};
  const withScope=e=>({...e,scope:get('SELECT scope FROM pzw7_event_scope WHERE event_id=?',e.id)?.scope||inferScope(e)});
  const event=(id)=>{const e=get('SELECT e.*,m.venue,m.gp,m.source_url,m.notes FROM pzw7_player_events e LEFT JOIN pzw7_event_meta m ON m.event_id=e.id WHERE e.id=?',id);if(!e)fail('Nie znaleziono zawodów.',404);return withScope(e);};
  const calendarKinds=new Map(['Zebranie','Wydarzenie','Zarybienie'].map(k=>[k.toLocaleLowerCase('pl'),k]));
  const calendarKind=d=>calendarKinds.get(d?.trim().toLocaleLowerCase('pl'))||'';
  const competitionEvent=id=>{const e=event(id);if(calendarKind(e.discipline))fail('To wydarzenie nie jest zawodami.',409);return e;};
  const organizerAvailable=e=>!calendarKind(e.discipline)&&e.scope==='club'&&!/^(?:pzw7-)?archive-/.test(e.id)&&!['finished','cancelled'].includes(e.status);
  const drawDrafts=id=>all('SELECT * FROM pzw7_draw_drafts WHERE event_id=? ORDER BY round',id)
    .map(x=>({round:x.round,round_count:x.round_count,layout:x.layout,lineup:JSON.parse(x.lineup_json),assignments:JSON.parse(x.assignments_json),created_at:x.created_at}));
  const weighingAllowed=e=>isMethodDiscipline(e.discipline);
  const weighingDrafts=id=>all('SELECT round,player_id,weight_g FROM pzw7_weighing_drafts WHERE event_id=? ORDER BY round,player_id',id);
  function saveWeighingDraft(b){
    const id=str(b.event_id,100),e=event(id);
    if(!organizerAvailable(e)||!weighingAllowed(e)||e.status!=='closed')fail('Ważenie robocze jest dostępne w zamkniętych zawodach Method Feeder Koła.',409);
    const round=num(b.round,1),player_id=str(b.player_id,100),weight_g=num(b.weight_g===null||b.weight_g===''?0:b.weight_g);
    if(round>2||weight_g>10000000)fail('Nieprawidłowa tura lub waga.');
    const draft=drawDrafts(id).find(x=>x.round===round);
    if(!draft?.assignments.some(x=>x.player_id===player_id))fail('Zawodnik nie ma stanowiska w tej turze.',409);
    const currentIds=drawLineup(id).map(x=>x.player_id);
    if(JSON.stringify(draft.lineup)!==JSON.stringify(currentIds))fail('Lista startowa zmieniła się od losowania. Nie zapisano wagi.',409);
    const old=get('SELECT weight_g FROM pzw7_weighing_drafts WHERE event_id=? AND round=? AND player_id=?',id,round,player_id)?.weight_g??null;
    if(b.previous_weight_g!==old)fail('Ktoś zmienił ten wpis. Odśwież panel przed ponownym zapisem.',409);
    run(`INSERT INTO pzw7_weighing_drafts VALUES(?,?,?,?)
      ON CONFLICT(event_id,round,player_id) DO UPDATE SET weight_g=excluded.weight_g`,id,round,player_id,weight_g);
    return {weight_g};
  }
  const drawLineup=id=>all(`SELECT r.player_id,p.first_name,p.last_name FROM pzw7_player_registrations r
    JOIN pzw7_players p ON p.id=r.player_id WHERE r.event_id=? AND r.status='confirmed' ORDER BY r.player_id`,id);
  function drawSlots(text,twoRounds){
    const labels=new Set(),numbers=new Set(),banks=new Set(),slots=[];
    let bank=null;
    for(const line of text.split(/\r?\n/).map(x=>x.trim()).filter(Boolean)){
      const header=/^Brzeg\s+([12])\s*:?$/i.exec(line);
      if(header){
        bank=Number(header[1]);
        if(banks.has(bank))fail('Powtórzony nagłówek: Brzeg '+bank+'.');
        banks.add(bank);continue;
      }
      if(twoRounds&&bank===null)fail('Przy dwóch turach dodaj nagłówek „Brzeg 1” nad sektorami, a przy drugim brzegu „Brzeg 2”.',409);
      const m=/^([A-Z][A-Z0-9]{0,5})\s*:\s*(.+)$/i.exec(line);
      if(!m)fail('Wpisz każdy sektor w osobnym wierszu, np. A: 1–8.');
      const sector=m[1].toUpperCase();
      if(labels.has(sector))fail('Powtórzony sektor: '+sector+'.');
      labels.add(sector);
      const seen=new Set();
      for(const token of m[2].split(',')){
        const n=/^\s*([1-9]\d{0,3})(?:\s*[-–]\s*([1-9]\d{0,3}))?\s*$/.exec(token);
        if(!n)fail('Nieprawidłowe stanowisko w sektorze '+sector+'.');
        const lo=Number(n[1]),hi=Number(n[2]??n[1]);
        if(hi<lo||slots.length+hi-lo+1>300)fail('Nieprawidłowy zakres lub więcej niż 300 stanowisk.');
        for(let i=lo;i<=hi;i++){
          if(seen.has(i))fail('Powtórzone stanowisko: '+sector+'-'+i+'.');
          if(twoRounds&&numbers.has(i))fail('Przy dwóch turach numer stanowiska nie może się powtarzać: '+i+'.');
          seen.add(i);numbers.add(i);slots.push({sector,stand:i,bank});
        }
      }
    }
    if([...banks].some(b=>!slots.some(x=>x.bank===b)))fail('Pod każdym nagłówkiem brzegu wpisz przynajmniej jeden sektor.');
    if(twoRounds&&!banks.has(1))fail('Zacznij od „Brzeg 1”.',409);
    return slots;
  }
  function shuffled(list){
    const out=list.slice();
    for(let i=out.length-1;i>0;i--){const j=randomInt(i+1);[out[i],out[j]]=[out[j],out[i]];}
    return out;
  }
  // Match the Łowcy Methodowcy rule on each physical bank. Halves and edges
  // are based on active positions; minimum displacement uses the stand numbers.
  function roundTwoMap(slots,randomize){
    const order=list=>randomize?shuffled(list):list;
    const result=new Map();
    for(const bank of [1,2]){
      const group=slots.filter(s=>s.bank===bank).sort((a,b)=>a.stand-b.stand);
      const n=group.length;
      if(!n)continue;
      const middle=Math.ceil(n/2);
      const candidates=group.map((origin,i)=>{
        const pos=i+1;
        const lo=n%2===0?(pos<=middle?middle+1:1):
          bank===1?(pos<=middle?middle:1):(pos<middle?middle+1:1);
        const hi=n%2===0?(pos<=middle?n:middle):
          bank===1?(pos<=middle?n:middle-1):(pos<middle?n:middle);
        return order(group.filter((s,j)=>j+1>=lo&&j+1<=hi&&Math.abs(s.stand-origin.stand)>=2&&
          !((i===0||i===n-1)&&(j===0||j===n-1))));
      });
      const byTarget=new Map();
      function assign(i,seen){
        for(const target of candidates[i]){
          if(seen.has(target.stand))continue;
          seen.add(target.stand);
          if(!byTarget.has(target.stand)||assign(byTarget.get(target.stand),seen)){
            byTarget.set(target.stand,i);return true;
          }
        }
        return false;
      }
      const indices=order(group.map((_,i)=>i)).sort((a,b)=>candidates[a].length-candidates[b].length);
      if(indices.some(i=>!assign(i,new Set())))fail('Brzeg '+bank+': nie da się zamienić wszystkich stanowisk według zasad II tury. Sprawdź liczbę i numery czynnych stanowisk oraz skrajne miejsca.',409);
      for(const target of group)result.set(group[byTarget.get(target.stand)].stand,target);
    }
    return result;
  }
  function prepareDraw(b,save){
    const id=str(b.event_id,100), e=event(id);
    if(!organizerAvailable(e)||e.status!=='closed')fail('Losowanie robocze jest dostępne w zawodach Koła po zamknięciu zapisów.',409);
    const round=num(b.round,1),round_count=num(b.round_count,1);
    if(round_count>2||round>round_count)fail('Wybierz jedną lub dwie tury.');
    const layout=str(b.layout,3000),slots=drawSlots(layout,round_count===2),lineup=drawLineup(id),prev=drawDrafts(id);
    if(!lineup.length||slots.length!==lineup.length)fail('Potwierdzeni: '+lineup.length+' · dostępne stanowiska: '+slots.length+'. Liczby muszą być równe.',409);
    const ids=lineup.map(x=>x.player_id);
    if(prev.some(x=>x.round===round))fail('Tura '+round+' ma już szkic. Nie nadpisano losowania.',409);
    if(round===2&&!prev.some(x=>x.round===1))fail('Najpierw zapisz szkic I tury.',409);
    if(prev.some(x=>x.layout!==layout||x.round_count!==round_count||JSON.stringify(x.lineup)!==JSON.stringify(ids)))fail('Od I tury zmieniła się lista startowa lub konfiguracja. Nie zapisano szkicu.',409);
    const rotate=round_count===2?roundTwoMap(slots,save&&round===2):null;
    const first=prev.find(x=>x.round===1);
    const prior=new Map(first?.assignments.map(s=>[s.player_id,s.stand])||[]);
    if(round===2&&(prior.size!==ids.length||new Set(prior.values()).size!==ids.length||ids.some(x=>!rotate.has(prior.get(x)))))
      fail('Szkic I tury nie pasuje do układu brzegów. Nie zapisano II tury.',409);
    const check=hash(JSON.stringify(['lowcy-rotation',id,round,round_count,layout,ids]));
    if(!save)return {check,round,stand_count:slots.length,confirmed:lineup.length,sectors:[...new Set(slots.map(x=>x.sector))]};
    if(b.check!==check)fail('Lista lub stanowiska zmieniły się od sprawdzenia. Sprawdź ponownie.',409);
    const ordered=round===1?shuffled(slots):lineup.map(p=>rotate.get(prior.get(p.player_id)));
    const assignments=lineup.map((p,i)=>({...p,...ordered[i]})).sort((a,b)=>a.sector.localeCompare(b.sector,'pl',{numeric:true})||a.stand-b.stand);
    run('INSERT INTO pzw7_draw_drafts(event_id,round,round_count,layout,lineup_json,assignments_json) VALUES(?,?,?,?,?,?)',id,round,round_count,layout,JSON.stringify(ids),JSON.stringify(assignments));
    return {ok:true,round};
  }
  const events=()=>all('SELECT e.*,COALESCE(m.venue,\'\') venue,COALESCE(m.gp,0) gp,COALESCE(m.source_url,\'\') source_url,COALESCE(m.notes,\'\') notes FROM pzw7_player_events e LEFT JOIN pzw7_event_meta m ON m.event_id=e.id ORDER BY event_date DESC,e.id').filter(isVisibleEvent).map(withScope);
  const players=(options)=>{
    const rows=store.list(options);
    if(!legionowoUnified)return rows;
    const affected=new Set(all('SELECT DISTINCT player_id FROM pzw7_player_results WHERE event_id=?',legionowo.oldId).map(r=>r.player_id));
    return rows.map(p=>affected.has(p.id)?{...p,starts:p.starts-1}:p);
  };
  // Authenticated, transactional result import. No name-based automatic linking.
  const importKey=(first,last)=>JSON.stringify([first.normalize('NFC').trim().replace(/\s+/g,' ').toLocaleLowerCase('pl'),last.normalize('NFC').trim().replace(/\s+/g,' ').toLocaleLowerCase('pl')]);
  function batchResults(b,commit){
    const ev=competitionEvent(str(b.event_id,100));
    if(ev.status==='cancelled')fail('Nie można importować wyników odwołanych zawodów.');
    if(!Array.isArray(b.rows)||!b.rows.length||b.rows.length>1000)fail('Wymagane 1–1000 wierszy.');
    const groups=new Map();
    for(const row of b.rows){
      if(!row||typeof row!=='object')fail('Nieprawidłowy wiersz.');
      const first=str(row.first_name,80),last=str(row.last_name,100),round=str(row.round_key,100);
      const placing=row.placing===null?null:num(row.placing,1),weight_g=row.weight_g===null?null:num(row.weight_g);
      if(placing===null&&weight_g===null)fail('Brak miejsca i wagi.');
      const key=importKey(first,last);
      if(!groups.has(key))groups.set(key,{key,first_name:first,last_name:last,rows:[]});
      const g=groups.get(key);
      if(g.rows.some(r=>r.round_key===round))fail('Powtórzony zawodnik w tej samej turze: '+first+' '+last+'. Sprawdź tożsamość.');
      g.rows.push({round_key:round,placing,weight_g});
    }
    const roster=all('SELECT id,first_name,last_name,active FROM pzw7_players');
    const ids=new Set(roster.map(p=>p.id));
    for(const g of groups.values())g.matches=roster.filter(p=>importKey(p.first_name,p.last_name)===g.key);
    const summary={participants:groups.size,rows:b.rows.length,rounds:[...new Set(b.rows.map(r=>r.round_key))]};
    if(!commit)return {...summary,event:{id:ev.id,title:ev.title},groups:[...groups.values()],roster};
    if(b.confirm!==true||!Array.isArray(b.mappings)||b.mappings.length!==groups.size)fail('Potwierdź wszystkie powiązania.');
    const map=new Map();
    for(const m of b.mappings){
      if(!m||typeof m.key!=='string'||!groups.has(m.key)||map.has(m.key))fail('Nieprawidłowe powiązania.');
      map.set(m.key,m);
    }
    const used=new Set();let created=0,inserted=0,unchanged=0;
    for(const g of groups.values()){
      const m=map.get(g.key);let id;
      if(m.create===true){
        if(g.matches.length)fail('Istnieje karta o tym imieniu i nazwisku. Wskaż zawodnika: '+g.first_name+' '+g.last_name,409);
        id=store.addPlayer({first_name:g.first_name,last_name:g.last_name}).id;created++;
      }else{
        id=str(m.player_id,100);
        if(!ids.has(id))fail('Wybrana karta nie istnieje.',409);
      }
      if(used.has(id))fail('Dwa wpisy wskazują tę samą kartę.',409);
      used.add(id);
      for(const row of g.rows){
        const prev=get('SELECT placing,weight_g FROM pzw7_player_results WHERE player_id=? AND event_id=? AND round_key=?',id,ev.id,row.round_key);
        if(prev){
          if(prev.placing!==row.placing||prev.weight_g!==row.weight_g)fail('Konflikt wyniku: '+g.first_name+' '+g.last_name+' / '+row.round_key+'. Nic nie nadpisano.',409);
          unchanged++;continue;
        }
        store.setResult({...row,player_id:id,event_id:ev.id,source_ref:ev.source_url||null});inserted++;
      }
    }
    return {...summary,created,inserted,unchanged};
  }

  const session=req=>{
    const token=(req.headers.cookie||'').split(';').map(s=>s.trim()).find(s=>s.startsWith('pzw7_session='))?.slice(13);
    return token&&/^[a-f0-9]{64}$/.test(token)?get('SELECT * FROM pzw7_sessions WHERE token_hash=? AND expires>?',hash(token),Date.now()):null;
  };
  const cookie=(v,maxAge)=>'pzw7_session='+v+'; Path=/; HttpOnly; SameSite=Strict; Max-Age='+maxAge+(secure?'; Secure':'');
  const createSession=(res,role,accountId=null)=>{
    const token=randomBytes(32).toString('hex');
    run('DELETE FROM pzw7_sessions WHERE expires<=?',Date.now());
    run('INSERT INTO pzw7_sessions VALUES(?,?,?,?)',hash(token),role,accountId,Date.now()+12*3600*1000);
    res.setHeader('Set-Cookie',cookie(token,43200));
  };
  const adminHash=adminPassword&&adminPassword.length>=12?passwordHash(adminPassword):null;
  // Do not shadow any pre-existing player account or pending registration.
  const namedAdminConflict=namedAdminLogins.some(login=>get('SELECT id FROM pzw7_accounts WHERE login=?',login)||get("SELECT id FROM pzw7_account_requests WHERE login=? AND status='pending'",login));
  const namedAdminHash=!namedAdminConflict&&typeof namedAdminPassword==='string'&&validPlayerPassword(namedAdminPassword)?passwordHash(namedAdminPassword):null;
  const admin1SessionId='admin:admin1';
  const admin1PasswordHash=()=>namedAdminConflict?null:
    (get("SELECT password_hash FROM pzw7_named_admin_credentials WHERE login='admin1'")?.password_hash??namedAdminHash);
  const loginAttempts=new Map();
  function limit(req,key,limit=8,period=600000){
    const ip=req.socket.remoteAddress||'unknown';const k=key+':'+ip,now=Date.now();
    for(const [id,v] of loginAttempts)if(v.until<=now)loginAttempts.delete(id);
    const v=loginAttempts.get(k)||{count:0,until:now+period};
    if(v.count>=limit)fail('Zbyt wiele prób. Spróbuj później.',429);
    v.count++;loginAttempts.set(k,v);
  }
  async function body(req){
    if(!/^application\/json(?:;|$)/i.test(req.headers['content-type']||''))fail('Wymagany JSON.',415);
    if(req.headers['sec-fetch-site']==='cross-site')fail('Nieprawidłowe źródło.',403);
    if(req.headers.origin){let origin;try{origin=new URL(req.headers.origin)}catch{fail('Nieprawidłowe źródło.',403)}if(origin.host!==req.headers.host)fail('Nieprawidłowe źródło.',403);}
    let size=0;const chunks=[];for await(const chunk of req){size+=chunk.length;if(size>262144)fail('Za duże żądanie.',413);chunks.push(chunk)}
    let b;try{b=JSON.parse(Buffer.concat(chunks).toString('utf8'))}catch{fail('Nieprawidłowy JSON.')}
    if(!b||typeof b!=='object'||Array.isArray(b))fail('Nieprawidłowy JSON.');return b;
  }
  const supplementals=require('./archive-2024-2025-klub-mucha-spinning.json');
  const trailingArchiveSections={...supplementals.old2019Unlinked,...supplementals.verifiedFly2014Team,...supplementals.legacyDistrictTeams,...supplementals.nationalIceTeamSections};
  const spin2016Interim=require('./archive-club-recovered.json').events.find(x=>x.id==='archive-2016-okreg-spinning-gpx-po-i-eliminacji');
  if(spin2016Interim)trailingArchiveSections[spin2016Interim.id]=spin2016Interim.supplemental_sections;
  for(const [id,sections] of Object.entries(archiveNext.officialIceSupplementalSections))
    if(modernArchiveStatus?.archivedIceStatus?.some(s=>s.id===id&&s.status==='installed'))trailingArchiveSections[id]=sections;
  for(const x of archiveNext.verifiedNationalSpinningCompletions)
    if(modernArchiveStatus?.nationalSpinningRoundsStatus?.some(s=>s.id===x.id&&s.status==='installed')&&x.supplemental_sections)
      trailingArchiveSections[x.id]=x.supplemental_sections;
  for(const x of require('./archive-national-sector-place-proofs.json').verifiedArchivedFlyCompletions)
    if(modernArchiveStatus?.archivedFlyStatus?.some(s=>s.id===x.id&&s.status==='installed')&&x.supplemental_sections)
      trailingArchiveSections[x.id]=x.supplemental_sections;
  for(const x of require('./archive-2017-2021-okreg-mucha-seasons.json').events)if(x.supplemental_sections)trailingArchiveSections[x.id]=x.supplemental_sections;
  for(const x of [...require('./archive-2013-2016-okreg-splawik-snapshots.json').events,...require('./archive-2023-2025-okreg-spinning-team-snapshots.json').events,...require('./archive-2017-2025-okreg-spinning-snapshots.json').events])if(x.supplemental_sections)trailingArchiveSections[x.id]=x.supplemental_sections;
  for(const x of require('./archive-2019-2023-okreg-gpx-extra-snapshots.json').events)if(x.supplemental_sections)trailingArchiveSections[x.id]=x.supplemental_sections;
  for(const x of require('./archive-2017-2022-okreg-spinning-roczna-snapshots.json').events)if(x.supplemental_sections)trailingArchiveSections[x.id]=x.supplemental_sections;
  for(const x of require('./archive-2009-2012-okreg-klasyfikacje-xls.json').events)if(x.supplemental_sections)trailingArchiveSections[x.id]=x.supplemental_sections;
  const openClubResults=new Map([...require('./archive-2024-2025-klub-mucha-spinning.json').events,...require('./archive-2024-2025-lasomin-miodunski.json').events,...require('./archive-2024-2025-klub-miodunski-zeranski-wieliszew.json').events,...require('./archive-2023-2024-klub-wiosna-dodatki.json').events,...require('./archive-2024-wiosna-klub.json').events,...require('./archive-2014-2016-okreg-morskie-gpx.json').events,...require('./archive-2014-plock-puchar-wisly.json').events,...require('./archive-2026-club.json').events,...require('./archive-club-recovered.json').events,...require('./archive-2015-kobialka-interclub.json').events,...require('./archive-zegrze-open-teams.json').events,...require('./archive-2026-om-team.json').events,...require('./archive-national-spinning-legacy.json').events,...require('./archive-national-spinning-2017.json').events,...require('./archive-national-spinning-2014.json').events,...require('./archive-national-spinning-2013.json').events,...require('./archive-national-spinning-2012.json').events,...require('./archive-national-spinning-2014-extras.json').events,...require('./archive-national-spinning-2015-extras.json').events,...require('./archive-2024-okreg-mucha-seasons.json').events,...require('./archive-2022-2023-okreg-mucha-seasons.json').events,...require('./archive-2014-2017-okreg-podlodowe-seasons.json').events,...require('./archive-2010-2011-okreg-podlodowe-seasons.json').events,...archiveNext.iceSeason2018.events,...archiveNext.iceSeason2012.events].filter(e=>e.open_sections).map(e=>[e.id,e.open_sections]));
   if(modernArchiveStatus?.grebow19FullStatus==='installed'){
    const e=require('./archive-2024-2025-klub-mucha-spinning.json').grebow19Full;
    openClubResults.set(e.id,e.open_sections);
  }
  if(modernArchiveStatus?.jeruzalMarch23CompletionStatus==='installed'){
     const e=require('./archive-2024-2025-klub-mucha-spinning.json').jeruzalMarch23Completion;
     openClubResults.set(e.id,e.open_sections);
   }
  if(modernArchiveStatus)for(const q of archiveNext.qualifiers2016)if(q.open_sections&&modernArchiveStatus.qualified2016?.some(r=>r.id===q.id&&r.status==='installed'))openClubResults.set(q.id,q.open_sections);
  if(modernArchiveStatus)for(const q of archiveNext.qualifiers2017)if(q.open_sections&&modernArchiveStatus.qualified2017?.some(r=>r.id===q.id&&r.status==='installed'))openClubResults.set(q.id,q.open_sections);
  if(modernArchiveStatus)for(const [eventId,sections] of Object.entries({...archiveNext.districtIceTeamProjections,...archiveNext.districtSpinningProjections,...archiveNext.districtSupplementalTeamProjections}))openClubResults.set(eventId,sections);
  if(modernArchiveStatus)for(const [eventId,sections] of Object.entries(require('./archive-2026-om-team.json').teamProjections))openClubResults.set(eventId,sections);
  const spin2019Final=require('./archive-2019-okreg-spinning-season-final.json');
  if(modernArchiveStatus?.wladyslawowo2013==='installed')openClubResults.set(archiveNext.marine2013.id,(modernArchiveStatus?.marine2013RoundsStatus==='installed'?archiveNext.verifiedMarine2013:archiveNext.marine2013).open_sections);
  if(modernArchiveStatus?.darlowo2016==='installed')openClubResults.set(archiveNext.darlowo2016.id,archiveNext.darlowo2016.open_sections);
  if(modernArchiveStatus?.darlowek2015==='installed')openClubResults.set(archiveNext.darlowek2015.id,archiveNext.darlowek2015.open_sections);
  for(const key of ['wladyslawowo2015','darlowo2016autumn','zegrze2018october'])if(modernArchiveStatus?.[key]==='installed')openClubResults.set(archiveNext[key].id,archiveNext[key].open_sections);
  if(modernArchiveStatus?.lipkaStatus==='installed')for(const [id,e] of archiveNext.lipkaSources)openClubResults.set(id,archiveNext.lipkaOtherSections(e));
  const verifiedSpinDetails=new Set(modernArchiveStatus?.nationalSpinningDetailStatuses?.filter(x=>x.status==='installed').map(x=>x.id)??[]);
  for(const year of ['2016','2017'])for(const e of require('./archive-national-spinning-'+year+'.json').events){
    if(verifiedSpinDetails.has(e.id)&&e.open_sections)openClubResults.set(e.id,archiveNext.projectNationalSpinningDetails(e).open_sections);
  }
  const compactHistoricalTeamCards = new Set([
    ...Object.keys(archiveNext.qualifierFishCounts),
    'archive-2014-04-05-miedzykolowe-splawik',
    'archive-2024-11-08-wda-mucha-klub',
    'archive-2025-11-08-wda-mucha-klub',
    'archive-2014-09-05-zegrze-national-spinning-gpp',
    'archive-2012-05-11-national-spinning-gpp-san',
    'archive-2012-06-09-national-spinning-gpp-dolna-wisla',
    'archive-2012-08-04-national-spinning-gpp-odra',
    'archive-2012-09-08-national-spinning-gpp-turawa',
    'archive-2012-09-22-national-spinning-gpp-szczecinek',
    'archive-2012-08-17-national-spinning-klubowe-mp-bronislawow',
    'archive-2013-05-25-national-spinning-lajkonika',
    'archive-2013-national-spinning-gpp-final',
    'archive-2013-05-11-national-spinning-gpp-olsztyn',
    'archive-2013-06-08-national-spinning-gpp-turawa',
    'archive-2013-08-17-national-spinning-gpp-slubice',
    'archive-2013-09-21-national-spinning-gpp-uraz',
  ]);
  const recentProofCards=new Map(require('./archive-zegrze-open-teams.json').events.map(e=>[e.id,e.source_url]));
  recentProofCards.set('archive-2016-okreg-spinning-dwuletnia-przejsciowa', 'https://ompzw.pl/files/filesfile/1/file-726.pdf');
  recentProofCards.set('archive-2016-okreg-spinning-dwuletnia-po-mo', 'https://ompzw.pl/files/filesfile/1/file-724.pdf');
  recentProofCards.set('archive-2016-okreg-spinning-gpx-po-i-eliminacji', 'https://ompzw.pl/files/filesfile/1/file-725.pdf');
  recentProofCards.set('archive-2015-okreg-spinning-dwuletnia-po-i-eliminacji', 'https://ompzw.pl/files/filesfile/1/file-718.pdf');
  recentProofCards.set('archive-2015-okreg-spinning-gpx-po-mo', 'https://ompzw.pl/files/filesfile/1/file-719.pdf');
  recentProofCards.set('archive-2015-okreg-spinning-dwuletnia-po-mo', 'https://ompzw.pl/files/filesfile/1/file-721.pdf');
  recentProofCards.set('archive-2014-okreg-spinning-gpx-po-mo', 'https://ompzw.pl/files/filesfile/1/file-715.pdf');
  recentProofCards.set('archive-2013-okreg-spinning-gpx-po-mo', 'https://ompzw.pl/files/filesfile/1/file-710.pdf');
  recentProofCards.set('archive-morskie-okreg-gpx-2017-2018-po-mo', 'https://ompzw.pl/files/filesfile/1/file-4163.pdf');
  recentProofCards.set('archive-2011-09-24-national-spinning-gpp-puchar-katowic', 'https://katowice.pzw.pl/brepo/panel_repo/2023/05/26/mo2rjg/46395-pliki-zawody-gpx-spinning-puchar-katowic-201.pdf');
  compactHistoricalTeamCards.add('archive-2011-09-24-national-spinning-gpp-puchar-katowic');
  // The club and district scored the same catches, but their placings are distinct.
  const pairedFlyCards=new Map([
    ['archive-2023-10-15-lupawa-mucha-gpx-k7',['archive-2023-10-15-okreg-mucha',7520,2]],
    ['archive-2024-05-30-san-mk',['archive-2024-05-30-okreg-mucha',7974,4]],
    ['archive-2024-11-08-wda-mucha-klub',['archive-2024-11-08-okreg-mucha',8246,2]],
    ['archive-2025-11-08-wda-mucha-klub',['archive-2025-11-08-okreg-mucha',8832,2]]
  ]);
  function pairedFlyDetails(e,club){
    const pair=pairedFlyCards.get(e.id);
    if(!pair||!club?.rows.length||e.scope!=='club')return null;
    const [districtId,pdf,expectedRounds]=pair;
    const url='https://ompzw.pl/files/filesfile/1/file-'+pdf+'.pdf';
    const meta=get('SELECT m.source_url,t.event_date FROM pzw7_event_meta m JOIN pzw7_player_events t ON t.id=m.event_id WHERE m.event_id=?',districtId);
    if(meta?.source_url!==url||meta.event_date!==e.event_date)return null;
    const official=historicalEvents.sections(db,districtId);
    const final=official.find(t=>t.label==='Klasyfikacja końcowa – reprezentanci Koła 7');
    const rounds=official.filter(t=>/^Tura [1-4] – wyniki sektorowe$/.test(t.label));
    if(!final||rounds.length!==expectedRounds)return null;
    const from=(t,key,r)=>r?.cells[t.headers.indexOf(key)]??'—';
    const fields=['Punkty za ryby','Ryby [szt.]','Najdłuższa ryba [cm]'];
    const label='Klasyfikacja Koła nr 7 – wyniki połowu z protokołu Okręgu';
    const byId=t=>new Map(t.rows.filter(r=>r.player_id).map(r=>[r.player_id,r]));
    const standings=byId(final);
    if(!club.rows.some(r=>standings.has(r.player_id)))return null;
    const finalTable={label,headers:['Miejsce w Kole','Zawodnik',...fields,'Pkt sektorowe Okręgu'],
      rows:club.rows.map(r=>{
        const match=standings.get(r.player_id);
        return {placing:r.placing,player_id:r.player_id,cells:[...r.cells.slice(0,2),...fields.map(k=>from(final,k,match)),from(final,'Pkt sektorowe',match)]};
      })};
    const roundTables=rounds.map((t,i)=>{
      const matches=byId(t),metrics=['Miejsce w sektorze','Sektor',...fields];
      return {label:'Tura '+(i+1)+' – wyniki z protokołu Okręgu',headers:['Zawodnik',...metrics],
        rows:club.rows.flatMap(r=>{
          const match=matches.get(r.player_id);
          return match?[{placing:match.placing,player_id:r.player_id,cells:[r.cells[1],...metrics.map(k=>from(t,k,match))]}]:[];
        }).sort((a,b)=>(a.placing??Infinity)-(b.placing??Infinity))};
    });
    return {url,sections:[finalTable,...roundTables.filter(t=>t.rows.length)]};
  }
  // The annual PDF includes individual columns explicitly labelled MO, not
  // annual placements. Match the podium by existing profile IDs and keep the
  // other championship places unknown.
  function zegrze2017Details(e,team,podium){
    const annualId='archive-2017-okreg-spinning-roczna-3818';
    const url='https://ompzw.pl/files/filesfile/1/file-3818.pdf';
    const meta=get('SELECT source_url FROM pzw7_event_meta WHERE event_id=?',annualId);
    if(e.source_url!=='https://ompzw.pl/files/filesfile/1/file-3718.pdf#page=7'||e.event_date!=='2017-06-03'||meta?.source_url!==url)return null;
    const source=historicalEvents.sections(db,annualId);
    const teamStandings=trailingArchiveSections[annualId]?.find(t=>t.label==='Klasyfikacja drużynowa – Koło nr 7');
    const scoring=teamStandings?.rows.find(r=>r.cells[1]==='Koło 7 Warszawa Ochota')?.cells[2]?.split(' / ');
    if(!team?.rows.length||scoring?.length!==3||Number(scoring[2].replace(',','.'))!==team.rows[0].placing)return null;
    const sections=[{...team,headers:[...team.headers,'Punkty za ryby','Punkty sektorowe'],
      rows:team.rows.map(r=>({...r,cells:[...r.cells,...scoring.slice(0,2)]}))}];
    const rounds=[[],[],[]],part=['I','II','III'];
    const numeric=s=>/^\d+(?:,\d+)?$/.test(s)?Number(s.replace(',','.')):null;
    for(const category of ['Seniorzy','Juniorzy']){
      const original=source.find(t=>t.label===category+' – Koło nr 7');
      const medal=podium.find(t=>t.label.startsWith(category))?.rows??[];
      const indices=part.map(roman=>original?.headers.indexOf('MO · '+roman+' tura')??-1);
      if(!original||indices.includes(-1)||!medal.every(r=>original.rows.some(x=>x.player_id===r.player_id)))return null;
      const rows=original.rows.map(r=>{
        const partial=indices.map(i=>r.cells[i].split(' / '));
        if(partial.some(x=>x.length!==3||x.every(v=>numeric(v)===null)))return null;
        const name=(r.display_cells||r.cells)[1],place=medal.find(x=>x.player_id===r.player_id)?.placing??null;
        partial.forEach(([length,fish,sector],j)=>rounds[j].push({placing:null,player_id:r.player_id,cells:['—',name,category,length,fish,sector]}));
        const values=j=>partial.map(v=>numeric(v[j]));
        const sum=j=>values(j).every(x=>x!==null)?String(values(j).reduce((a,b)=>a+b,0)).replace('.',','):'—';
        const length=values(0).every(x=>x!==null)?Math.max(...values(0)).toFixed(1).replace('.',','):'—';
        return {placing:place,player_id:r.player_id,cells:[place===null?'—':String(place),name,length,sum(1),sum(2)]};
      });
      if(rows.includes(null))return null;
      rows.sort((a,b)=>(a.placing??Infinity)-(b.placing??Infinity));
      sections.push({label:category+' – klasyfikacja mistrzostw',headers:['Miejsce','Zawodnik','Najdłuższa ryba [cm]','Punkty za ryby','Punkty sektorowe'],rows});
    }
    rounds.forEach((rows,i)=>sections.push({label:'Tura '+(i+1)+' – wyniki Koła 7',headers:['Miejsce w turze','Zawodnik','Kategoria','Najdłuższa ryba [cm]','Punkty za ryby','Punkty sektorowe'],rows}));
    return {url,sections};
  }
  function publicResult(id){
    if(id==='archive-2015-national-morskie-gpp-roczna'&&modernArchiveStatus?.marineGpp2015Status==='installed')id='archive-2015-national-morskie-gpp';
    if(legionowoUnified&&id===legionowo.oldId)id=legionowo.id;
    const e=event(id);if(e.status!=='finished')fail('Wyniki nie są opublikowane.',404);
    const showLegionowo=legionowoUnified&&id===legionowo.id;
    if(showLegionowo)e.notes+=legionowo.note;
    const savedSections=historicalEvents.sections(db,id);
    const linkedSections=showLegionowo?archiveNext.legionowo2011Sections(savedSections):savedSections;
    // Keep source-only standings visible without attaching them to member profiles.
    const finalSeason=spin2019Final[id];
    const confirmedFinalSeason=finalSeason&&e.source_url===finalSeason.source_url;
    const openSections=(confirmedFinalSeason&&finalSeason.open_sections)||openClubResults.get(id);
    const supplemental=showLegionowo?trailingArchiveSections[legionowo.oldId]:(modernArchiveStatus&&Object.hasOwn(trailingArchiveSections,id))?trailingArchiveSections[id]:[];
    const worldIce=id===tamarack.id&&linkedSections.length===3;
    const sections=[...(openSections??[]),...linkedSections,...supplemental,
      ...(worldIce?tamarack.supplemental_sections:[])];
    const districtTeamRounds=savedSections.some(s=>s.headers[0]==='Miejsce'&&s.headers.includes('Ryby [szt.]')&&(s.headers.includes('Numer startowy')||(id==='archive-2026-09-19-okreg-team'&&s.headers.includes('Najdłuższa [cm]'))));
    const kobialka15=id===kobialkaArchive.id;
    const interclub=kobialka15&&openSections?.length&&linkedSections.length===1
      ?[...openSections,{...linkedSections[0],label:'Klasyfikacja indywidualna – pierwsza szóstka',source_url:kobialkaArchive.organizer_source_url,
          rows:[...kobialkaArchive.external_finishers,...linkedSections[0].rows].sort((a,b)=>a.placing-b.placing)}]
      :historicalEvents.interclubSections(id,linkedSections,db);
    // Compare the representation recorded for this particular start, not current
    // membership or the destination of a historical player link.
    const interclubSources=new Set(['archive-2019-okreg-spinning-gpx','archive-2019-10-19-okreg-spinning-ii-gpx-zegrze','archive-2024-11-10-national-spinning-puchar-zegrze','archive-2019-05-11-okreg-splawik-puchar-prezesa-zo-halinow','archive-2012-03-31-petla-miedzykolowe','archive-2013-02-16-miedzykolowe','archive-2014-04-05-miedzykolowe-splawik','archive-2017-03-25-krolewski-miedzykolowe','archive-2018-08-26-serock-miedzykolowe','archive-2016-okreg-spinning-gpx-po-i-eliminacji','archive-2015-okreg-spinning-gpx-po-mo','archive-2014-okreg-spinning-gpx-po-mo','archive-2013-okreg-spinning-gpx-po-mo']);
    const club7Rows=(interclubSources.has(id)||(kobialka15&&interclub))?(interclub??sections).map(section=>{
      const column=section.headers.findIndex(h=>/^(?:Koło|Nr koła|PZW nr|Drużyna|Koło \/ klub)$/i.test(h));
      if(id==='archive-2019-okreg-spinning-gpx'&&confirmedFinalSeason||id==='archive-2019-10-19-okreg-spinning-ii-gpx-zegrze'||id==='archive-2016-okreg-spinning-gpx-po-i-eliminacji'||id==='archive-2015-okreg-spinning-gpx-po-mo'||id==='archive-2013-okreg-spinning-gpx-po-mo')return section.rows.flatMap((row,i)=>/^Koło 7 Warszawa Ochota(?:\s|$)/.test(String(row.cells[column]??''))?[i]:[]);
      if(id==='archive-2014-okreg-spinning-gpx-po-mo')return section.rows.flatMap((row,i)=>/^(?:Koło 7|Team Gunki 7) Warszawa Ochota(?:\s|$)/.test(String(row.cells[column]??''))?[i]:[]);
      if(id==='archive-2019-05-11-okreg-splawik-puchar-prezesa-zo-halinow')return section.rows.flatMap((row,i)=>row.cells[column]==='Koło 7 Warszawa Ochota'?[i]:[]);
      return column<0?[]:section.rows.flatMap((row,i)=>/^\s*(?:(?:koło\s+)?(?:pzw\s+)?nr\.?\s+)?7(?:\s|$)/i.test(String(row.cells[column]??''))?[i]:[]);
    }):null;
    const result={event:e,sections,...(club7Rows?{club7_rows:club7Rows}:{}),...(kobialka15?{interclub_excerpt:true,interclub_organizer_source:kobialkaArchive.organizer_source_url}:{}),...((compactHistoricalTeamCards.has(id)||id==='archive-2012-06-09-national-spinning-gpp-dolna-wisla')?{fit_compact_tables:true}:{}),...(districtTeamRounds?{district_team_rounds:true}:{}),...(verifiedSpinDetails.has(id)||compactHistoricalTeamCards.has(id)||districtTeamRounds||['archive-2023-11-11-miedzykolowe-spinning-puchar-zegrze','archive-2011-06-11-national-spinning-gpp-dolna-wisla','archive-2010-national-spinning-gpp-roczna','archive-2012-06-09-national-spinning-gpp-dolna-wisla'].includes(id)?{fit_result_tables:true}:{}),interclub_sections:interclub,rows:all(`SELECT p.id AS player_id,p.first_name,p.last_name,r.round_key,r.placing,r.weight_g,d.station,d.sector_points,h.points AS historical_points,h.point_label,h.note AS historical_note,h.source_name
      FROM pzw7_player_results r JOIN pzw7_players p ON p.id=r.player_id LEFT JOIN pzw7_result_detail d ON d.player_id=r.player_id AND d.event_id=r.event_id AND d.round_key=r.round_key LEFT JOIN pzw7_historical_result h ON h.player_id=r.player_id AND h.event_id=r.event_id AND h.round_key=r.round_key WHERE r.event_id=?
      ORDER BY CASE WHEN r.round_key='overall' THEN 0 ELSE 1 END,r.round_key,r.placing IS NULL,r.placing,p.last_name,p.first_name`,id).map(r=>({...r,display_name:r.source_name?historicalEvents.approvedDisplay([r.source_name],r.first_name,r.last_name)?.[0]:null}))};
    if(id==='archive-2017-06-03-zegrze-okreg-spinning-mo'){
      const expanded=zegrze2017Details(e,sections.find(t=>t.label==='Klasyfikacja drużynowa – Koło nr 7'),linkedSections);
      if(expanded){
        result.linked_score_sections=expanded.sections;
        result.fit_result_tables=true;
        result.fit_compact_tables=true;
        result.event.notes='Miejsca mistrzostw pochodzą z relacji Okręgu. Dane o połowie i punkty sektorowe przepisano z kolumn trzech tur Mistrzostw Okręgu w klasyfikacji rocznej. Nie użyto miejsc rocznych jako miejsc w zawodach ani punktów sektorowych jako miejsc w turze. Sumy indywidualne podano tylko przy komplecie danych.';
        result.evidence=[{label:'Relacja Okręgu i podium (PDF)',url:e.source_url},{label:'Protokół z wynikami trzech tur (PDF)',url:expanded.url}];
      }
    }
    const pairedFly=pairedFlyDetails(e,linkedSections[0]);
    if(pairedFly){
      result.linked_score_sections=pairedFly.sections;
      result.fit_result_tables=true;
      result.fit_compact_tables=true;
      result.event.notes='Miejsca końcowe według klasyfikacji Koła nr 7. Dane o połowie oraz miejsca i punktacja sektorowa tur pochodzą z protokołu zawodów Okręgu rozegranych wspólnie z Kołem. Nie są odrębnymi miejscami Koła w turach.';
      result.evidence=[{label:'Klasyfikacja Koła nr 7',url:e.source_url},{label:'Protokół Okręgu (PDF)',url:pairedFly.url}];
    }
    if(recentProofCards.has(id)){
      const url=recentProofCards.get(id);
      if(/^https:\/\/(?:ompzw\.pl|xtramarlin\.pl|katowice\.pzw\.pl)\//.test(url))result.evidence=[{label:'Źródło wyników (PDF)',url}];
      if(id==='archive-2019-10-19-okreg-spinning-ii-gpx-zegrze'||id==='archive-morskie-okreg-gpx-2017-2018-po-mo'||/^archive-\d{4}-okreg-spinning-/.test(id))result.fit_result_tables=true;
    }
    if(id==='archive-2026-okreg-splawik-klasyfikacja-roczna'&&e.source_url==='https://om.pzw.pl/brepo/panel_repo/2026/09/21/iwafgi/klasyfikacja-senior-2026.pdf'){result.fit_result_tables=true;result.evidence=[{label:'Klasyfikacja seniorów (PDF)',url:e.source_url},{label:'Klasyfikacja kadetów U15 (PDF)',url:'https://om.pzw.pl/brepo/panel_repo/2026/09/21/ywj25c/klasyfikacja-u15-2026.pdf'}];}
    if(id==='archive-2019-03-10-pieciomecz-splawikowy-aleksandrow'&&e.source_url==='https://pzw7.ompzw.pl/galeria/10-03-2019-pieciomecz-splawikowy-kanal-zeranski-aleksandrow'){result.fit_result_tables=true;result.club7_rows=sections.map(section=>section.rows.map((_,i)=>i));result.evidence=[{label:'Relacja i galeria Koła nr 7',url:e.source_url}];}
    if(id==='archive-2023-04-02-zeranski-splawik-gpx-k7-k6'&&e.source_url==='https://pzw7.ompzw.pl/news/2023-04-02-splawikowe-grand-prix-kanal-zeranski'){result.fit_result_tables=true;result.club7_rows=sections.map(section=>section.rows.flatMap((row,i)=>row.cells[2]==='7'?[i]:[]));result.evidence=[{label:'Relacja Koła nr 7',url:e.source_url},{label:'Protokół obu kół',url:'https://pzw7.ompzw.pl/photos/w800/newsphoto/98/photo-261408.jpg'},{label:'Protokół Koła nr 7',url:'https://pzw7.ompzw.pl/photos/w800/newsphoto/98/photo-261407.jpg'}];}
    if(id==='archive-2023-05-27-miodunski-splawik-mk'&&e.source_url==='https://pzw7.ompzw.pl/news/mistrzostwa-kola-nr-7-w-splawiku-27-28-maja-kanal-miodunski'){result.fit_result_tables=true;result.evidence=[{label:'Relacja Koła nr 7',url:e.source_url},{label:'Protokół trzech tur i finału',url:'https://pzw7.ompzw.pl/photos/w800/newsphoto/103/photo-268424.jpg'}];}
    if(["archive-2018-06-01-san-mucha-mk-k7","archive-2023-10-15-lupawa-mucha-gpx-k7","archive-2023-05-27-miodunski-memorial-kujanka"].includes(id)){result.fit_result_tables=true;result.evidence=[{label:'Relacja Koła nr 7',url:e.source_url}];}
    if(pairedFly&&!result.evidence.some(x=>x.url===pairedFly.url))result.evidence.push({label:'Protokół Okręgu (PDF)',url:pairedFly.url});
    const memorial=memorialCards.get(id);
    if(memorial&&e.source_url===memorial.url){
      const roundSections=memorial.roundsId?historicalEvents.sections(db,memorial.roundsId):linkedSections;
      const first=roundSections.find(t=>t.label==='I tura'||t.label==='Tura 1');
      const second=roundSections.find(t=>t.label==='II tura'||t.label==='Tura 2');
      const table=memorialTable(first,second,memorial);
      if(table){
        result.evidence=[{label:'Relacja Koła nr 7',url:memorial.url},...memorial.photos.map((p,i)=>({
          label:memorial.photos.length===1?'Protokół z wynikami tur':i===0?'Protokół I tury':'Protokół II tury',
          url:'https://pzw7.ompzw.pl/photos/w800/'+p,
        }))];
        const description='Klasyfikacja memoriału odtworzona z I i II tury: najpierw suma miejsc, przy remisie decyduje większa łączna waga.';
        if(memorial.roundsId){
          result.event.notes=description;
          result.sections=[first,second,table];
        }else{
          result.event.notes=[result.event.notes,description].filter(Boolean).join(' ');
          result.sections=[...sections.filter(t=>!t.label.startsWith('Memoriał Michejasza Kujanka – podium')),table];
        }
      }
    }
    if(id==='archive-2016-09-03-plock-puchar'){
      const source=[["1","115","BŁAŻEJEWSKI Paweł","4","3670"],["2","7","FABISIAK Maciej","5","3050"],["3","14","SUŁEK Mariusz","9","1380"],["4","7","ZIMIEWICZ Piotr","8","1250"],["5","115","KĄKOL Maciej","16","770"],["6","7","WILK Paweł","6","530"],["7","115","MACKIEWICZ Tomasz","13","510"],["8","7","CZARNOCKI Marcin","14","360"],["9","115","JASTRZĘBSKI Henryk","7","340"],["10","114","PIASECKI Mirosław","12","290"],["11","7","KOMAR Marek","15","200"],["12","114","SKIERA Dawid","10","120"],["13","114","OLECKI Dorian","11","110"]];
      const full=source.map(([place,club,name,station,weight])=>{
        const linked=club==='7'?result.rows.find(r=>r.placing===+place&&r.weight_g===+weight):null;
        const cells=[place,name,club,station,weight];
        return {placing:+place,player_id:linked?.player_id??null,cells,...(linked?{display_cells:[place,linked.first_name+' '+linked.last_name,club,station,weight]}:{})};
      });
      result.interclub_sections=[{label:'Klasyfikacja wszystkich zawodników',headers:['Miejsce','Zawodnik','Koło','Stanowisko','Waga [g]'],rows:full},...linkedSections];
      result.club7_rows=[full.flatMap((r,i)=>r.cells[2]==='7'?[i]:[]),linkedSections[0].rows.map((_,i)=>i)];
      result.fit_result_tables=true;
      result.evidence=[{label:'Protokół zawodów wszystkich kół',url:e.source_url}];
    }
    if(id==='archive-2013-11-10-brzoze'){
      result.interclub_sections=[...linkedSections,...[{"label":"Klasyfikacja drużynowa","headers":["Miejsce","Koło","Waga wg źródła","Punkty"],"rows":[{"placing":1,"player_id":null,"cells":["1","Koło PZW nr 7 Warszawa Ochota","2725","107"]},{"placing":2,"player_id":null,"cells":["2","Koło PZW nr 70 Przasnysz","2720","134"]}]},{"label":"Seniorzy – Koło 70","headers":["Miejsce","Zawodnik","Waga wg źródła"],"rows":[{"placing":1,"player_id":null,"cells":["1","Zadrożny Robert","700"]},{"placing":2,"player_id":null,"cells":["2","Palczewski Stefan","620"]},{"placing":3,"player_id":null,"cells":["3","Klejnik Stanisław","245"]},{"placing":4,"player_id":null,"cells":["4","Palczewski Cezary","190"]},{"placing":5,"player_id":null,"cells":["5","Strzyżewski Paweł","100"]}]},{"label":"Juniorzy – Koło 70","headers":["Miejsce","Zawodnik","Waga wg źródła"],"rows":[{"placing":8,"player_id":null,"cells":["8","Wiśniewski Kacper","865"]}]}]];
      result.club7_rows=[[...linkedSections[0].rows.keys()],[...linkedSections[1].rows.keys()],[0],[],[]];
      result.interclub_excerpt=true;
      result.fit_result_tables=true;
      result.event.notes='Archiwum Koła nr 7. Zachowano oryginalną kolejność i punktację. Junior Koła 7 nie ma podanego miejsca w ostatniej kolumnie. Zestawienia Koła 70 i drużyn przepisano z tego samego protokołu, bez powiązania zawodników Koła 70 z profilami.';
      result.evidence=[{label:'Protokół obu kół',url:e.source_url}];
    }
    if(/^archive-(?:2024-okreg-mucha-gpx-(?:po-orzycu|final)|202[23]-okreg-mucha-gpx-\d{4})$/.test(id)){
      result.fit_result_tables=true;
      result.club7_rows=sections.map((s,i)=>s.rows.flatMap((r,n)=>i===0?(/^K ?7(?:\/|$)/.test(r.cells[2])?[n]:[]):[n]));
      result.evidence=/(?:file-(?:8009|8247|7564)\.pdf)$/.test(e.source_url) ? [{label:'Klasyfikacja indywidualna (PDF)',url:e.source_url},{label:'Klasyfikacja drużynowa (PDF)',url:e.source_url+'#page=2'}] : [{label:'Klasyfikacja indywidualna i drużynowa (PDF)',url:e.source_url}];
    }
    if(/^archive-(?:2017|2019|2021)-okreg-mucha-gpx-(?:4082|5287|5984)$/.test(id)){
      result.fit_result_tables=true;
      result.evidence=[{label:'Klasyfikacja indywidualna (PDF)',url:e.source_url}];
    }
    if(/^archive-20(?:1[789]|2[125])-okreg-spinning-(?:ind-dwuletnia-\d{4}|team-gpx-8766)$/.test(id)){
      result.fit_result_tables=true;
      result.fit_compact_tables=true;
      result.evidence=id.endsWith('-8766')?[{label:'Główna klasyfikacja (PDF)',url:e.source_url},{label:'Wersja porównawcza (PDF)',url:'https://ompzw.pl/files/filesfile/1/file-8749.pdf'}]:[{label:'Klasyfikacja dwuletnia (PDF)',url:e.source_url}];
    }
    if(/^archive-(?:201[3-6]-okreg-splawik-gpx-|202[45]-okreg-spinning-dwuletnia-)(?:541|543|544|546|547|549|550|7950|8152|8649|8771)$/.test(id)){
      result.fit_result_tables=true;
      result.fit_compact_tables=true;
      result.evidence=[{label:'Klasyfikacja przejściowa (PDF)',url:e.source_url}];
    }
    if(/^archive-(?:2017|2018|202[234])-okreg-splawik-gpx-(?:3535|3570|4256|6473|7339|7896)$/.test(id)){
      result.fit_result_tables=true;
      result.evidence=[{label:'Klasyfikacja przejściowa (PDF)',url:e.source_url}];
    }
    if(/^archive-(?:2009|201[012])-okreg-(?:spinning|splawik)-gpx-xls-\d{3}$/.test(id)){
      result.fit_result_tables=true;
      result.fit_compact_tables=true;
      result.evidence=[{label:'Klasyfikacja Okręgu (XLS)',url:e.source_url}];
    }
    if(/^archive-(?:2017|2018|2021|2022)-okreg-spinning-roczna-(?:3818|4893|6184|6691|6851)$/.test(id)){
      result.fit_result_tables=true;
      result.fit_compact_tables=true;
      result.evidence=[{label:'Klasyfikacja na ten dzień (PDF)',url:e.source_url}];
    }
    if(id==='archive-2019-okreg-splawik-gpx-4992'||id==='archive-2023-okreg-spinning-team-gpx-7487'){
      result.fit_result_tables=true;
      result.fit_compact_tables=true;
      result.evidence=[{label:'Klasyfikacja przejściowa (PDF)',url:e.source_url}];
    }
    if(/^archive-201[01]-okreg-podlodowe-klasyfikacja-sezonu$/.test(id)){
      result.fit_result_tables=true;
      result.fit_compact_tables=true;
      result.club7_rows=sections.map(s=>s.rows.flatMap((r,n)=>s.label==='Klasyfikacja drużynowa sezonu'?(/^k-7\s/i.test(r.cells[1])?[n]:[]):[n]));
      result.evidence=[{label:'Klasyfikacja sezonu (XLS)',url:e.source_url}];
    }
    if(/^archive-201[47]-okreg-podlodowe-klasyfikacja-sezonu$/.test(id)){
      result.fit_result_tables=true;
      result.fit_compact_tables=true;
      result.club7_rows=sections.map((s,i)=>s.rows.flatMap((r,n)=>i===0?(/^Koło 7 /.test(r.cells[1])?[n]:[]):[n]));
      result.evidence=[{label:'Klasyfikacja indywidualna (PDF)',url:e.source_url},{label:'Klasyfikacja drużynowa (PDF)',url:e.source_url+(id.includes('-2014-')?'#page=7':'#page=5')}];
    }
    if(['archive-2012-06-23-national-mucha-puchar-romaniszyna', 'archive-2012-10-06-national-mucha-jesienny-lipien-sanu', 'archive-2012-08-24-national-mucha-mp-seniorow', 'archive-2012-national-mucha-gpp-final', 'archive-2014-08-29-national-mucha-mp-seniorow', 'archive-2014-national-mucha-gpp-final'].includes(id)){
      result.fit_result_tables=true;result.fit_compact_tables=true;
      result.evidence=[{label:'Klasyfikacja i wyniki (PDF)',url:e.source_url},{label:'Potwierdzenie startów w Kole 7',url:id.startsWith('archive-2012-')?'https://pzw7.ompzw.pl/artykul/2013-muchowe-mo-i-mk-31-05-01-06-2013':'https://pzw7.ompzw.pl/artykul/2014-zawody-muchowe-mk-mo'}];
      if(id==='archive-2014-08-29-national-mucha-mp-seniorow')result.evidence.push({label:'Protokół po II turach (PDF)',url:e.source_url.split('#')[0]+'#page=30'},{label:'III tura w klasyfikacji sezonu (PDF)',url:'https://gks.pzw.pl/brepo/panel_repo/2023/10/03/5rwnb1/17612-pliki-klasyfikacja-muchowa-gpx-2014.pdf#page=3'});
    }
    if(id==='archive-2013-06-22-national-spinning-gpp-nielisz'){
      result.fit_result_tables=true;result.fit_compact_tables=true;
      result.evidence=[{label:'Klasyfikacja indywidualna i tury (PDF)',url:e.source_url},{label:'Klasyfikacja drużynowa (PDF)',url:e.source_url.split('#')[0]+'#page=7'}];
    }
    if(id==='archive-2022-11-04-national-spinning-eliminacje-zegrze'){
      result.fit_result_tables=true;result.fit_compact_tables=true;
      result.evidence=[{label:'Klasyfikacja organizatora: 3 tury',url:e.source_url},{label:'Arkusz publikowany w GKS: 2 tury (rozbieżny)',url:'https://gks.pzw.pl/brepo/panel_repo/2023/11/08/abxotr/spinningowe-teamowe-zawody-eliminacyjne-do-grand-p.pdf'},{label:'Komunikat Okręgu',url:'https://ompzw.pl/files/filesfile/1/file-6702.pdf'}];
      result.event.notes+=' Arkusz GKS pod tym samym tytułem zawiera dwie tury i podaje inne wyniki; nie połączono tabeli organizatora z rozbieżnym arkuszem.';
    }
    if(id==='archive-2019-09-27-national-splawik-mp-odra-rogi'){
      result.event.notes=e.notes.replace('Kategoria OPEN według protokołu.', 'Spławikowe MP w kategorii osób z niepełnosprawnością narządu ruchu.');
      const source=e.source_url.split('#')[0];
      result.fit_result_tables=true;result.fit_compact_tables=true;
      result.evidence=[{label:'Klasyfikacja końcowa (PDF)',url:e.source_url},{label:'I tura',url:source+'#page=3'},{label:'II tura',url:source+'#page=6'},{label:'Udział w Kole 7',url:'https://pzw7.ompzw.pl/artykul/2017-relacja-z-splawikowych-mistrzostw-polski-osob-niepelnosprawnych-wykrot-22-23-04-2017r'}];
    }
    if(id==='archive-2025-02-28-national-podlodowe'){
      result.fit_result_tables=true;result.fit_compact_tables=true;
      result.evidence=[{label:'Klasyfikacja końcowa (PDF)',url:e.source_url},{label:'Oficjalny protokół I tury',url:'https://gks.pzw.pl/brepo/panel_repo/2025/03/03/azgqrt/1-turampp.pdf'},{label:'Oficjalny protokół II tury',url:'https://gks.pzw.pl/brepo/panel_repo/2025/03/03/stgn8e/2tura-mpp.pdf'}];
    }
    if(['archive-2025-11-08-national-feeder-kwalifikacje-aleksandrow','archive-2024-10-19-national-method-feeder-final-czestochowa','archive-2024-national-podlodowe-kadra-2019-2024'].includes(id)){
      result.fit_result_tables=true;result.fit_compact_tables=true;
      result.evidence=[{label:'Klasyfikacja (PDF)',url:e.source_url}];
      if(id==='archive-2025-11-08-national-feeder-kwalifikacje-aleksandrow'){
        const source=e.source_url.split('#')[0];
        result.evidence.push({label:'I tura',url:source+'#page=5'},{label:'II tura',url:source+'#page=11'},{label:'Relacja GKS z łowiska',url:'https://gks.pzw.pl/szczegoly-artykulu/eliminacyjne-zawody-feederowe-do-gpx-polski-2026-7-9-listopada-2025-r-relacja_ikGGtx9wByBFoh8S2PKu'});
      }
    }
    if(id==='archive-2025-08-16-national-method-feeder-jaraczewo'){
      const source=e.source_url.split('#')[0];
      result.fit_result_tables=true;result.fit_compact_tables=true;
      result.evidence=[{label:'Klasyfikacja końcowa (PDF)',url:e.source_url},{label:'I tura',url:source+'#page=3'},{label:'II tura',url:source+'#page=6'}];
    }
    if(id==='archive-2019-05-17-national-spinning-eliminacje-nogat'||id==='archive-2024-national-spinning-team-gpp-dwuletnia-2023-2024'){
      result.fit_result_tables=true;result.fit_compact_tables=true;
      result.evidence=[{label:'Klasyfikacja końcowa (PDF)',url:e.source_url}];
      if(id==='archive-2019-05-17-national-spinning-eliminacje-nogat'){
        const source=e.source_url.split('#')[0];
        result.evidence.push({label:'I tura',url:source+'#page=1'},{label:'II tura',url:source+'#page=3'},{label:'III tura',url:source+'#page=5'},{label:'Potwierdzenie uczestnictwa w Kole 7',url:'https://pzw7.ompzw.pl/artykul/2017-spinningowe-gpx-1-06-05-2017-r'});
      }
    }
    if(id==='archive-2019-national-morskie-gpp-dwuletnia'){
      result.fit_result_tables=true;result.fit_compact_tables=true;
      result.evidence=[{label:'Klasyfikacja dwuletnia (PDF)',url:e.source_url}];
    }
    if(id==='archive-2013-05-04-zegrze-mk'){
      result.fit_result_tables=true;
      result.evidence=[{label:'Protokół obu tur i finału (PDF)',url:'https://ompzw.pl/files/filesfile/1/file-2460.pdf'}];
    }
    if(id==='archive-2013-okreg-podlodowe-klasyfikacja-sezonu'){result.fit_result_tables=true;result.evidence=[{label:'Klasyfikacja sezonu (XLS)',url:e.source_url},{label:'Mistrzostwa Okręgu – 09.02 (XLS)',url:'https://pzw7.ompzw.pl/files/filesfile/1/file-2455.xls'},{label:'Zawody GPx – 10.02 (XLS)',url:'https://pzw7.ompzw.pl/files/filesfile/1/file-2453.xls'}];}
    if(id==='archive-2016-05-21-serock-mk'){
      result.sections=[...sections,require('./archive-2016-serock-signed.json')];
      result.event.notes+=' Podpisany skan (dwie strony) pokazuje także liczby i długości ryb. Dla miejsc 18–21 jego kolejność i punktacja miejscami różnią się od poprzedniego zapisu. Zestawienie podpisanego protokołu pokazano oddzielnie; nie zmienia historii zawodników ani GPx.';
      result.fit_result_tables=true;
      result.evidence=[{label:'Podpisany protokół (str. 1)',url:'https://pzw7.ompzw.pl/files/filesfile/1/file-2465.pdf'},{label:'Podpisany protokół (str. 2)',url:'https://pzw7.ompzw.pl/files/filesfile/1/file-2466.pdf'}];
    }
    if(id==='archive-2017-11-25-okreg-morskie-gpx-darlowo'||id==='archive-2017-10-05-okreg-mucha-iii-gpx-san')result.fit_result_tables=true;
    if(id==='archive-2017-11-25-okreg-morskie-gpx-darlowo')result.evidence=[{label:'Relacja Okręgu (PDF)',url:'https://ompzw.pl/files/filesfile/1/file-4166.pdf#page=3'},{label:'Wyniki w klasyfikacji dwuletniej (PDF)',url:'https://ompzw.pl/files/filesfile/1/file-4163.pdf'}];
    if(id==='archive-2019-06-09-zeranski-okreg-mucha'&&e.source_url==='https://ompzw.pl/files/filesfile/1/file-5055.pdf'){result.fit_result_tables=true;result.evidence=[{label:'Protokół zawodów (PDF)',url:e.source_url}];}
    if(id==='archive-2018-09-08-zlota-luska-szczesliwice'&&e.source_url==='https://pzw7.ompzw.pl/photos/w800/galleryphoto/53/photo-199713.jpg'){result.fit_result_tables=true;result.evidence=[{label:'Zdjęcie protokołu',url:e.source_url},{label:'Galeria Koła nr 7',url:'https://pzw7.ompzw.pl/galeria/zlota-luska-szczesliwic-09-09-2018r'}];}
    if(confirmedFinalSeason){result.fit_result_tables=true;result.evidence=[{label:'Klasyfikacja końcowa (PDF)',url:finalSeason.source_url}];}
    if(worldIce){
      result.fit_result_tables=true;
      result.fit_compact_tables=true;
      result.evidence=tamarack.sections.map(s=>({label:s.label.split(' · ')[0]+' (PDF)',url:s.source_url}));
    }
    if(id===archiveImport.data.id){
      // The club's published ten-person table for 05.09.2026 only.
      // Reuse the open result rows; do not attach new starts, change profiles, or award GPx.
      const published=[
        ['Henryk','Lipski'],['Przemysław','Kuligowski'],['Kamil','Bieńczak'],
        ['Marcin','Czarnocki'],['Jacek','Zabielski'],['Maciej','Fabisiak'],
        ['Stanisław','Styczek'],['Jacek','Dorant'],['Kamil','Burczyński'],['Franek','Śliwiński']
      ];
      const selected=published.map(([first,last])=>{
        const matches=result.rows.filter(x=>x.first_name===first&&x.last_name===last);
        if(matches.length!==3||new Set(matches.map(x=>x.player_id)).size!==1)return null;
        const [r,t1,t2]=['overall','T1','T2'].map(round=>matches.find(x=>x.round_key===round));
        if(!r||!t1||!t2||!Number.isInteger(r.placing))return null;
        if(![r,t1,t2].every(x=>Number.isFinite(x.sector_points)&&Number.isFinite(x.weight_g)))return null;
        if(t1.sector_points+t2.sector_points!==r.sector_points||t1.weight_g+t2.weight_g!==r.weight_g)return null;
        return {player_id:r.player_id,first_name:r.first_name,last_name:r.last_name,open_placing:r.placing,
          round1_points:t1.sector_points,round2_points:t2.sector_points,sector_points:r.sector_points,weight_g:r.weight_g};
      });
      const ranked=selected.filter(Boolean).sort((a,b)=>a.sector_points-b.sector_points||b.weight_g-a.weight_g);
      const complete=ranked.length===published.length&&ranked.every((r,i)=>r.first_name===published[i][0]&&r.last_name===published[i][1]);
      // Do not publish a renumbered partial classification if any underlying result disagrees.
      const rows=(complete?ranked:selected.slice(0,3)).flatMap((r,i)=>r?[{...r,placing:i+1}]:[]);
      result.club_classification={complete,source_url:'https://pzw7.pzw.pl/szczegoly-artykulu/wyniki-zawodow-gpx-kola-nr-7-method-feeder_G2FHmL17fnYqiiC1eakb',rows};
    }
    return result;
  }
  function gp(year,inputDiscipline){
    const method=isMethodDiscipline(inputDiscipline);
    const discipline=disciplineLabel(inputDiscipline);
    const filter=method?'lower(trim(e.discipline)) IN (?,?,?)':'e.discipline=?';
    const keys=method?['karp','karpiowe','method feeder']:[inputDiscipline];
    const rounds=all(`SELECT e.id,e.title,e.event_date FROM pzw7_player_events e JOIN pzw7_event_meta m ON m.event_id=e.id
      WHERE m.gp=1 AND e.status='finished' AND substr(e.event_date,1,4)=? AND ${filter} ORDER BY e.event_date`,String(year),...keys).map(e=>({...e,title:displayedCompetition({...e,scope:'club',discipline}).title}));
    const archive=method?historical.seasons(db).filter(s=>s.year===year&&isMethodDiscipline(s.discipline)).flatMap(s=>historical.classifications(db,year,s.discipline)):historical.classifications(db,year,inputDiscipline);
    const interim=archive.find(c=>c.id==='archive-gp-2011-lod-stan-posredni');
    if(interim)interim.source_url=require('./archive-2011.json').oldSiteIceInterim.source_url;
    if(year<2027)return {year,discipline,rule:null,rounds,rows:[],archive};
    const directions=method?all('SELECT DISTINCT direction FROM pzw7_gp_rules WHERE year=? AND lower(trim(discipline)) IN (?,?,?)',year,...keys):all('SELECT direction FROM pzw7_gp_rules WHERE year=? AND discipline=?',year,inputDiscipline);
    const rule=directions.length===1?directions[0]:null;
    const rows=all(`SELECT p.id AS player_id,p.first_name,p.last_name,SUM(g.points) points,COUNT(*) starts
       FROM pzw7_gp_points g JOIN pzw7_players p ON p.id=g.player_id JOIN pzw7_player_events e ON e.id=g.event_id
       JOIN pzw7_event_meta m ON m.event_id=e.id WHERE m.gp=1 AND e.status='finished' AND substr(e.event_date,1,4)=? AND ${filter}
       GROUP BY p.id,p.first_name,p.last_name ORDER BY p.last_name,p.first_name`,String(year),...keys);

    if(rule){rows.sort((a,b)=>(rule.direction==='asc'?1:-1)*(a.points-b.points)||a.last_name.localeCompare(b.last_name,'pl'));let last=null,place=0;rows.forEach((r,i)=>{if(last!==r.points){place=i+1;last=r.points}r.placing=place})}
    return {year,discipline,rule,rounds,rows,archive};
  }
  const staticFiles={'/':['index.html','text/html; charset=utf-8'],'/app.js':['app.js','text/javascript; charset=utf-8'],'/discipline-labels.mjs':['discipline-labels.mjs','text/javascript; charset=utf-8'],'/style.css':['style.css','text/css; charset=utf-8'],'/pzw7-title-serif.woff2':['pzw7-title-serif.woff2','font/woff2'],'/pzw7-title-font-OFL.txt':['pzw7-title-font-OFL.txt','text/plain; charset=utf-8'],'/admin-players.js':['admin-players.js','text/javascript; charset=utf-8'],'/icon.svg':['icon.svg','image/svg+xml'],'/logo.avif':['logo.avif','image/avif'],'/favicon.ico':['logo.avif','image/avif'],'/manifest.webmanifest':['manifest.webmanifest','application/manifest+json; charset=utf-8'],'/pwa-192.png':['pwa-192.png','image/png'],'/pwa-512.png':['pwa-512.png','image/png'],'/pwa-maskable-512.png':['pwa-maskable-512.png','image/png'],'/sw.js':['sw.js','text/javascript; charset=utf-8'],'/pwa-install.js':['pwa-install.js','text/javascript; charset=utf-8']};
  // These responses are public and identical with or without a session.
  // Never compress account, admin, login or other private responses here.
  const compressedPublicJSON=new Set(['/api/events','/api/results','/api/gp','/api/gp-seasons','/api/champions']);
  const acceptsGzip=header=>String(header||'').split(',').some(entry=>{
    const [encoding,...params]=entry.trim().toLowerCase().split(';');
    if(encoding.trim()!=='gzip')return false;
    const quality=params.find(x=>/^q\s*=/.test(x.trim()));
    if(quality===undefined)return true;
    const q=Number(quality.split('=')[1]);return q>0&&q<=1;
  });
  const reply=(req,res,status,headers,payload,publicText)=>{
    const finish=(head,data)=>{if(res.destroyed)return;res.writeHead(status,head);res.end(data);};
    if(!publicText)return finish(headers,payload);
    headers.Vary='Accept-Encoding';
    if(Buffer.byteLength(payload)<1024||!acceptsGzip(req.headers['accept-encoding']))return finish(headers,payload);
    gzip(payload,(err,encoded)=>err||encoded.length>=Buffer.byteLength(payload)
      ?finish(headers,payload):finish({...headers,'Content-Encoding':'gzip'},encoded));
  };
  const handler=async(req,res)=>{
    res.setHeader('X-Content-Type-Options','nosniff');res.setHeader('Referrer-Policy','no-referrer');
    res.setHeader('X-Frame-Options','DENY');res.setHeader('Content-Security-Policy',"default-src 'self'; style-src 'self'; script-src 'self'; img-src 'self'; object-src 'none'; base-uri 'none'; frame-ancestors 'none'; form-action 'self'");
    let p;
    const send=(status,value)=>reply(req,res,status,{'Content-Type':'application/json; charset=utf-8','Cache-Control':'no-store'},
      JSON.stringify(value),status===200&&req.method==='GET'&&compressedPublicJSON.has(p));
    try{
      const url=new URL(req.url,'http://localhost'),m=req.method;p=url.pathname;
      if(m==='GET'&&Object.hasOwn(staticFiles,p)){
        const [file,type]=staticFiles[p];
        return reply(req,res,200,{'Content-Type':type,'Cache-Control':'no-cache'},fs.readFileSync(path.join(__dirname,file)),
          /^(?:text\/|application\/manifest\+json|image\/svg\+xml)/.test(type));
      }
      if(p==='/favicon.ico'){res.writeHead(204);res.end();return;}
      if(m==='GET'&&p==='/health')return send(200,{ok:true,version:VERSION,adminConfigured:!!adminHash,namedAdminsConfigured:!!namedAdminHash,archiveStatus,historicalStatus,historicalEventsStatus,merklerStatus,archiveNextStatus,marineStatus,gruntGPStatus,partialGPStatus,wieliszewStatus,modernArchiveStatus,zimniewiczStatus,approvedNamesStatus});
      const s=session(req);
      const admin=()=>{if(s?.role!=='admin')fail('Brak uprawnień administratora.',403)};
      if(m==='GET'&&p==='/api/session'){
        if(!s)return send(200,{role:'guest'});
        if(s.role==='admin')return send(200,s.account_id===admin1SessionId?{role:'admin',canChangeAdmin1Password:true}:{role:'admin'});
        const pl=get('SELECT id,first_name,last_name,active FROM pzw7_players WHERE account_id=?',s.account_id);
        return send(200,pl?.active?{role:'player',player:pl}:{role:'guest'});
      }
      if(m==='POST'&&p==='/api/register'){
        limit(req,'account-register',8);
        const b=await body(req),login=str(b.login,100),pw=str(b.password,200),first=str(b.first_name,80),last=str(b.last_name,100);
        if(reservedLogin(login)||!/^[a-zA-Z0-9._@+-]{3,100}$/.test(login)||!validPlayerPassword(pw))fail('Login bez spacji, minimum 3 znaki, nie może być loginem administratora. Hasło od 4 do 6 znaków.');
        transaction(()=>{
          if(get('SELECT id FROM pzw7_accounts WHERE login=?',login)||get('SELECT id FROM pzw7_account_requests WHERE login=?',login))fail('Login jest zajęty lub oczekuje na zatwierdzenie.',409);
          run('INSERT INTO pzw7_account_requests(id,login,first_name,last_name,password_hash) VALUES(?,?,?,?,?)',randomUUID(),login,first,last,passwordHash(pw));
        });
        return send(201,{ok:true,message:'Zgłoszenie konta przyjęte. Administrator musi powiązać je z kartą zawodnika.'});
      }
      if(m==='POST'&&p==='/api/player/password'){
        if(s?.role!=='player')fail('Zaloguj się.',403);
        limit(req,'password-change',8);
        const b=await body(req),old=str(b.old_password,200),pw=str(b.password,200);
        if(!validPlayerPassword(pw))fail('Hasło od 4 do 6 znaków.');
        const acc=get('SELECT a.* FROM pzw7_accounts a JOIN pzw7_players p ON p.account_id=a.id WHERE a.id=? AND p.active=1',s.account_id);
        if(!acc||!passwordOK(old,acc.password_hash))fail('Nieprawidłowe aktualne hasło.',401);
        transaction(()=>{run('UPDATE pzw7_accounts SET password_hash=? WHERE id=?',passwordHash(pw),acc.id);run('DELETE FROM pzw7_sessions WHERE account_id=?',acc.id);});
        res.setHeader('Set-Cookie',cookie('',0));return send(200,{ok:true});
      }
      if(m==='POST'&&p==='/api/admin/password'){
        if(s?.role!=='admin'||s.account_id!==admin1SessionId)fail('Zaloguj się jako Admin1.',403);
        limit(req,'admin1-password-change',8);
        const b=await body(req),old=str(b.old_password,200),pw=str(b.password,128);
        if(pw.length<12)fail('Nowe hasło musi mieć co najmniej 12 znaków.');
        transaction(()=>{
          const active=session(req);
          if(active?.role!=='admin'||active.account_id!==admin1SessionId)fail('Zaloguj się jako Admin1.',403);
          if(!passwordOK(old,admin1PasswordHash()))fail('Nieprawidłowe aktualne hasło.',401);
          if(pw===old)fail('Nowe hasło musi być inne niż dotychczasowe.');
          run("INSERT INTO pzw7_named_admin_credentials(login,password_hash) VALUES('admin1',?) ON CONFLICT(login) DO UPDATE SET password_hash=excluded.password_hash",passwordHash(pw));
          // Pre-upgrade admin sessions had no identity and cannot be distinguished
          // from a session authenticated with the old Admin1 password.
          run("DELETE FROM pzw7_sessions WHERE role='admin' AND (account_id=? OR account_id IS NULL)",admin1SessionId);
        });
        res.setHeader('Set-Cookie',cookie('',0));return send(200,{ok:true});
      }
      if(m==='POST'&&p==='/api/login'){
        limit(req,'login',30);const b=await body(req);const login=str(b.login,100),pw=str(b.password,200);
        if(login.toLowerCase()==='admin'){
          if(!passwordOK(pw,adminHash))fail('Nieprawidłowy login lub hasło.',401);
          createSession(res,'admin','admin:primary');return send(200,{role:'admin'});
        }
        const normalizedLogin=login.toLowerCase();
        if(!namedAdminConflict&&namedAdminLogins.includes(normalizedLogin)){
          limit(req,'named-admin-login',8);
          const expectedHash=normalizedLogin==='admin1'?admin1PasswordHash():namedAdminHash;
          if(!passwordOK(pw,expectedHash))fail('Nieprawidłowy login lub hasło.',401);
          createSession(res,'admin','admin:'+normalizedLogin);return send(200,{role:'admin'});
        }
        const acc=get('SELECT a.*,p.id player_id FROM pzw7_accounts a JOIN pzw7_players p ON p.account_id=a.id WHERE a.login=? AND p.active=1',login);
        if(!acc||!passwordOK(pw,acc.password_hash))fail('Nieprawidłowy login lub hasło.',401);
        createSession(res,'player',acc.id);return send(200,{role:'player'});
      }
      if(m==='POST'&&p==='/api/logout'){await body(req);if(s)run('DELETE FROM pzw7_sessions WHERE token_hash=?',s.token_hash);res.setHeader('Set-Cookie',cookie('',0));return send(200,{ok:true});}
      if(m==='GET'&&p==='/api/events')return send(200,events().map(e=>
        e.status==='finished'&&memorialCards.get(e.id)?.url===e.source_url
          ?{...e,result_alias:'Memoriał Michejasza Kujanka'}:e));
      if(m==='GET'&&p==='/api/champions')return send(200,require('./champions.cjs').list(events(),publicResult));
      if(m==='GET'&&p==='/api/results')return send(200,publicResult(str(url.searchParams.get('event'),100)));
      if(m==='GET'&&p==='/api/gp-seasons')return send(200,historical.seasons(db));
      if(m==='GET'&&p==='/api/gp-rules')return send(200,[...new Map(all(
        'SELECT year, discipline, direction FROM pzw7_gp_rules WHERE year>=2027 ORDER BY year DESC, discipline COLLATE NOCASE').map(r=>{const d=disciplineLabel(r.discipline);return [[r.year,d,r.direction].join('|'),{...r,discipline:d}]})).values()]);
      if(m==='GET'&&p==='/api/gp')return send(200,gp(num(Number(url.searchParams.get('year')),1900),str(url.searchParams.get('discipline'),100)));
      if(m==='GET'&&p==='/api/me'){
        if(s?.role!=='player')fail('Zaloguj się.',403);
        const pl=get('SELECT id FROM pzw7_players WHERE account_id=? AND active=1',s.account_id);if(!pl)fail('Brak aktywnego konta.',403);
        const c=playerCard(pl.id);delete c.profile.account_id;
        const eventMeta=new Map(all(`SELECT e.id event_id,m.venue,m.source_url,s.scope FROM pzw7_player_events e
          LEFT JOIN pzw7_event_meta m ON m.event_id=e.id LEFT JOIN pzw7_event_scope s ON s.event_id=e.id
          WHERE e.id IN (SELECT event_id FROM pzw7_player_results WHERE player_id=?
          UNION SELECT event_id FROM pzw7_player_registrations WHERE player_id=?)`,pl.id,pl.id).map(m=>[m.event_id,m]));
        const byEvent=new Map();
        for(const h of all(`SELECT r.event_id,r.round_key,d.sector_points,d.station,h.points,h.point_label
          FROM pzw7_player_results r LEFT JOIN pzw7_result_detail d USING(player_id,event_id,round_key)
          LEFT JOIN pzw7_historical_result h USING(player_id,event_id,round_key)
          WHERE r.player_id=? AND (d.sector_points IS NOT NULL OR d.station<>'' OR (h.points IS NOT NULL AND h.point_label IS NOT NULL))`,pl.id)){
          if(!byEvent.has(h.event_id))byEvent.set(h.event_id,new Map());
          byEvent.get(h.event_id).set(h.round_key,h);
        }
        const placementByEvent=new Map(),sectorByEvent=new Map(),stationByEvent=new Map();
        const numberInArchiveCell=raw=>/^(?:\d+|\d{1,3}(?:[ \u00a0\u202f]\d{3})+)(?:[,.]\d+)?$/.test(raw)
          ?Number(raw.replace(/\s/g,'').replace(',','.')):NaN;
        const isSectorField=label=>/^(?:(?:punkty|pkt\.?)\s+sekt(?:orowe)?\.?|suma\s+(?:punktów|pkt\.?|miejsc)\s+sekt(?:orowych)?\.?)$/i.test(String(label??'').trim());
        function remember(target,eventId,roundKey,value){
          if(!target.has(eventId))target.set(eventId,new Map());
          const rounds=target.get(eventId);
          if(!rounds.has(roundKey))rounds.set(roundKey,new Set());
          rounds.get(roundKey).add(value);
        }
        for(const src of all(`SELECT r.event_id,r.round_key,r.placing,s.headers_json,a.cells_json
          FROM pzw7_player_results r JOIN pzw7_archive_section_rows a USING(player_id,event_id,round_key)
          JOIN pzw7_archive_sections s ON s.event_id=a.event_id AND s.seq=a.section_seq
          WHERE r.player_id=?`,pl.id)){
          let cells,headers;
          try{cells=JSON.parse(src.cells_json);headers=JSON.parse(src.headers_json);}catch{continue;}
          if(!Array.isArray(cells)||!Array.isArray(headers))continue;
          // The same numeral can be both a whole-round placing and a sector placing.
          // In a table explicitly printing both, the documented whole-round column owns the result.
          const explicitRoundPlace=headers.some((h,i)=>/^miejsce w turze$/i.test(String(h).trim())&&
            numberInArchiveCell(String(cells[i]??'').trim())===src.placing);
          for(const [i,header] of headers.entries()){
            const raw=String(cells[i]??'').trim();
            const h=String(header).trim().toLowerCase();
            if(src.round_key!=='overall'&&/^(?:(?:nr\.?|numer) stanowiska|stanowisko)$/.test(h)&&raw.length<=30&&/\d/.test(raw))
              remember(stationByEvent,src.event_id,src.round_key,raw);
            const value=numberInArchiveCell(raw);
            if(!Number.isFinite(value))continue;
            if(isSectorField(header)||(legionowoUnified&&src.event_id===legionowo.id&&/^T[1-3]$/.test(src.round_key)&&h==='miejsce w sektorze'))
              remember(sectorByEvent,src.event_id,src.round_key,value);
            if(src.round_key==='overall'||value!==src.placing)continue;
            const scope=/^miejsce w podsektorze$/.test(h)?'podsektor':
              /^(?:miejsce w sektorze|miejsce sektorowe)$/.test(h)?'sektor':
              /^miejsce w turze$/.test(h)?'w turze':
              /^(?:zajęte )?miejsce(?: (?:ogólne|końcowe))?$/.test(h)?'ogólne':null;
            if(scope&&(!explicitRoundPlace||!['sektor','podsektor'].includes(scope)))remember(placementByEvent,src.event_id,src.round_key,scope);
          }
        }
        for(const e of c.history){
          const m=eventMeta.get(e.id);
          e.scope=m?.scope||inferScope(e);
          e.venue=m?.venue??'';
          e.source_url=m?.source_url??'';
          for(const r of e.results){
            const h=byEvent.get(e.id)?.get(r.round_key);
            const fromStations=stationByEvent.get(e.id)?.get(r.round_key);
            const station=h?.station?.trim()||(fromStations?.size===1?[...fromStations][0]:null);
            if(station)r.station=station;
            const sectorLabel=isSectorField(h?.point_label);
            const fromSource=sectorByEvent.get(e.id)?.get(r.round_key);
            const sectorPoints=h?.sector_points??(sectorLabel?h?.points:null)??(fromSource?.size===1?[...fromSource][0]:null);
            if(sectorPoints!=null)r.sector_points=sectorPoints;
            if(h?.points!=null&&h.point_label&&(!sectorLabel||h.points!==sectorPoints)&&
              !(r.weight_g!=null&&h.points===r.weight_g&&/^(?:punkty za ryby|waga \(wartość źródłowa\))$/i.test(h.point_label))){
              r.historical_points=h.points;r.historical_point_label=h.point_label;
            }
            const scope=placementByEvent.get(e.id)?.get(r.round_key);
            if(legionowoUnified&&e.id===legionowo.id&&/^T[1-3]$/.test(r.round_key)&&r.placing!=null)r.placing_scope='w turze';
            else if(scope?.size===1&&!scope.has('ogólne'))r.placing_scope=[...scope][0];
          }
        }
        return send(200,c);
      }
      if(m==='POST'&&p==='/api/signup'){
        limit(req,'signup',30);const b=await body(req),id=str(b.event_id,100);if(competitionEvent(id).status!=='open')fail('Zapisy nie są otwarte.');
        if(s?.role==='player'){const pl=get('SELECT id FROM pzw7_players WHERE account_id=? AND active=1',s.account_id);if(!pl)fail('Brak aktywnego konta.',403);const old=get('SELECT status FROM pzw7_player_registrations WHERE player_id=? AND event_id=?',pl.id,id);
          if(!old||old.status==='withdrawn')store.setRegistration({player_id:pl.id,event_id:id,status:'pending'});
          return send(200,{ok:true,message:'Zapis przyjęty.'});
        }
        const name=str(b.name,150),contact=str(b.contact,150);
        if(get("SELECT id FROM pzw7_signup_requests WHERE event_id=? AND lower(name)=lower(?) AND contact=? AND status='pending'",id,name,contact))return send(200,{ok:true,message:'Zgłoszenie oczekuje na potwierdzenie.'});
        run('INSERT INTO pzw7_signup_requests(id,event_id,name,contact) VALUES(?,?,?,?)',randomUUID(),id,name,contact);return send(201,{ok:true,message:'Zgłoszenie oczekuje na potwierdzenie.'});
      }
      if(p.startsWith('/api/admin/')){
        admin();
        if(m==='GET'&&p==='/api/admin/account-requests')return send(200,all("SELECT id,login,first_name,last_name,status,created_at FROM pzw7_account_requests WHERE status='pending' ORDER BY created_at,id"));
        if(m==='GET'&&p==='/api/admin/players')return send(200,players({search:url.searchParams.get('q')||'',activeOnly:url.searchParams.get('active')==='1'}));
        if(m==='GET'&&/^\/api\/admin\/players\/[^/]+$/.test(p))return send(200,playerCard(decodeURIComponent(p.split('/')[4])));
        if(m==='GET'&&p==='/api/admin/events')return send(200,events());
        if(m==='GET'&&p==='/api/admin/event'){
          const id=str(url.searchParams.get('event'),100);
          const e=event(id);
          return send(200,{event:e,draw_drafts:organizerAvailable(e)?drawDrafts(id):[],weighing_drafts:organizerAvailable(e)&&weighingAllowed(e)?weighingDrafts(id):[],registrations:all('SELECT r.*,p.first_name,p.last_name FROM pzw7_player_registrations r JOIN pzw7_players p ON p.id=r.player_id WHERE event_id=? ORDER BY p.last_name',id),results:all('SELECT r.*,p.first_name,p.last_name,g.points FROM pzw7_player_results r JOIN pzw7_players p ON p.id=r.player_id LEFT JOIN pzw7_gp_points g ON g.event_id=r.event_id AND g.player_id=r.player_id WHERE r.event_id=? ORDER BY r.round_key,r.placing',id),requests:all('SELECT * FROM pzw7_signup_requests WHERE event_id=? ORDER BY created_at',id)});
        }
        if(m==='POST'){
          const b=await body(req);
          if(p==='/api/admin/weighing-draft')return send(200,transaction(()=>saveWeighingDraft(b)));
          if(p==='/api/admin/draw-draft/check')return send(200,prepareDraw(b,false));
          if(p==='/api/admin/draw-draft/save')return send(201,transaction(()=>prepareDraw(b,true)));
          if(p==='/api/admin/import-results/preview')return send(200,batchResults(b,false));
          if(p==='/api/admin/import-results/commit')return send(200,transaction(()=>batchResults(b,true)));
          if(p==='/api/admin/players')return send(201,store.addPlayer({first_name:str(b.first_name,80),last_name:str(b.last_name,100)}));
          if(p==='/api/admin/player-status')return send(200,b.status===undefined?store.setActive(str(b.player_id,100),b.active):store.setStatus(str(b.player_id,100),b.status));
          if(p==='/api/admin/account-request'){
            const rid=str(b.request_id,100);
            transaction(()=>{
              const r=get("SELECT * FROM pzw7_account_requests WHERE id=? AND status='pending'",rid);
              if(!r)fail('Zgłoszenie już rozpatrzone.',409);
              if(b.reject===true){run("UPDATE pzw7_account_requests SET status='rejected',password_hash='' WHERE id=?",rid);return;}
              const pid=str(b.player_id,100),pl=store.card(pid).profile;
              if((!pl.active&&!pl.historical)||pl.account_id)fail('Karta jest nieaktywna lub ma już konto.',409);
              if(get('SELECT id FROM pzw7_accounts WHERE login=?',r.login))fail('Login jest zajęty.',409);
              const aid=randomUUID();run('INSERT INTO pzw7_accounts VALUES(?,?,?)',aid,r.login,r.password_hash);store.linkAccount(pid,aid);
              if(pl.historical)store.setStatus(pid,'active');
              run("UPDATE pzw7_account_requests SET status='approved',password_hash='' WHERE id=?",rid);
            });
            return send(200,{ok:true});
          }
          if(p==='/api/admin/account'){
            const pid=str(b.player_id,100),login=str(b.login,100),pw=str(b.password,200);
            if(reservedLogin(login)||!/^[a-zA-Z0-9._@+-]{3,100}$/.test(login)||!validPlayerPassword(pw))fail('Login bez spacji, nie może być loginem administratora. Hasło od 4 do 6 znaków.');
            const pl=store.card(pid).profile;
            if(get("SELECT id FROM pzw7_account_requests WHERE login=? AND status='pending'",login))fail('Login oczekuje na zatwierdzenie w zgłoszeniach kont.',409);
            transaction(()=>{if(pl.account_id){run('UPDATE pzw7_accounts SET login=?,password_hash=? WHERE id=?',login,passwordHash(pw),pl.account_id);run('DELETE FROM pzw7_sessions WHERE account_id=?',pl.account_id);}
              else {const aid=randomUUID();run('INSERT INTO pzw7_accounts VALUES(?,?,?)',aid,login,passwordHash(pw));store.linkAccount(pid,aid);}
              if(pl.historical)store.setStatus(pid,'active');});
            return send(200,{ok:true});
          }
          if(p==='/api/admin/event'){
            const id=b.id?str(b.id,100):randomUUID(),status=str(b.status,20),date=str(b.event_date,10),title=str(b.title),discipline=str(b.discipline,100),venue=str(b.venue??'',150,false),source=str(b.source_url??'',500,false),notes=str(b.notes??'',1000,false);
            if(source){let u;try{u=new URL(source)}catch{fail('Nieprawidłowy adres źródła.')}if(u.protocol!=='https:'&&u.protocol!=='http:')fail('Nieprawidłowy adres źródła.');}
            const kind=calendarKind(discipline);
            const old=get('SELECT discipline FROM pzw7_player_events WHERE id=?',id);
            if(old&&calendarKind(old.discipline)!==kind)fail('Nie można zmienić rodzaju zapisanego wydarzenia.',409);
            if(typeof b.gp!=='boolean')fail('Wskaż, czy zawody są do GP.');
            const scope=b.scope??get('SELECT scope FROM pzw7_event_scope WHERE event_id=?',id)?.scope??inferScope({id,title});
            if(!eventScopes.has(scope))fail('Nieprawidłowy poziom zawodów.');
            if(scope!=='club'&&b.gp)fail('Do GPx Koła można zaliczać tylko zawody PZW7.');
            if(kind&&(scope!=='club'||b.gp||!['planned','cancelled'].includes(status)))fail('To wydarzenie jest kołowe i nie ma zapisów ani punktacji GPx.');
            const fresh=displayedCompetition({title,discipline,scope});
            transaction(()=>{store.upsertEvent({id,title:b.id?title:fresh.title,event_date:date,discipline:kind||(b.id?discipline:fresh.discipline),status,allowYearOnly:!!get('SELECT id FROM pzw7_player_events WHERE id=? AND event_date=? AND length(event_date)=4',id,date)});run(`INSERT INTO pzw7_event_meta VALUES(?,?,?,?,?)
              ON CONFLICT(event_id) DO UPDATE SET venue=excluded.venue,gp=excluded.gp,source_url=excluded.source_url,notes=excluded.notes`,id,venue,Number(b.gp),source,notes);run('INSERT INTO pzw7_event_scope(event_id,scope) VALUES(?,?) ON CONFLICT(event_id) DO UPDATE SET scope=excluded.scope',id,scope);});
            return send(200,event(id));
          }
          if(p==='/api/admin/registration'){const e=competitionEvent(str(b.event_id,100));store.setRegistration({player_id:str(b.player_id,100),event_id:e.id,status:str(b.status,20)});return send(200,{ok:true});}
          if(p==='/api/admin/request'){
            const r=get('SELECT * FROM pzw7_signup_requests WHERE id=?',str(b.request_id,100));if(!r||r.status!=='pending')fail('Zgłoszenie już rozpatrzone.');
            transaction(()=>{if(b.reject===true){run("UPDATE pzw7_signup_requests SET status='rejected' WHERE id=?",r.id);}
              else{const pid=str(b.player_id,100);store.setRegistration({player_id:pid,event_id:r.event_id,status:'confirmed'});run("UPDATE pzw7_signup_requests SET status='approved',player_id=? WHERE id=?",pid,r.id);}});
            return send(200,{ok:true});
          }
          if(p==='/api/admin/result'){
            const id=str(b.event_id,100),pid=str(b.player_id,100),round=str(b.round_key,100);
            const e=competitionEvent(id);
            if(b.points!=null&&(!e.gp||round!=='overall'||typeof b.points!=='number'||!Number.isFinite(b.points)||b.points<0))fail('Punkty GP tylko dla klasyfikacji końcowej zawodów GP.');
            transaction(()=>{store.setResult({player_id:pid,event_id:id,round_key:round,placing:b.placing==null?null:num(b.placing,1),weight_g:b.weight_g==null?null:num(b.weight_g),source_ref:str(b.source_ref??'',500,false)});
              if(b.points!=null)run('INSERT INTO pzw7_gp_points VALUES(?,?,?) ON CONFLICT(event_id,player_id) DO UPDATE SET points=excluded.points',id,pid,b.points);
              if(b.clear_points===true&&round==='overall')run('DELETE FROM pzw7_gp_points WHERE event_id=? AND player_id=?',id,pid);});
            return send(200,{ok:true});
          }
          if(p==='/api/admin/gp-rule'){
            const year=num(b.year,2027),discipline=disciplineLabel(str(b.discipline,100)),direction=str(b.direction,4);
            if(!['asc','desc'].includes(direction))fail('Wybierz kierunek punktacji.');
            run('INSERT INTO pzw7_gp_rules VALUES(?,?,?) ON CONFLICT(year,discipline) DO UPDATE SET direction=excluded.direction',year,discipline,direction);return send(200,{ok:true});
          }
        }
      }
      return send(404,{error:'Nie znaleziono.'});
    }catch(e){if(!res.headersSent){const constraint=String(e.code||'').includes('SQLITE_CONSTRAINT')||/constraint failed/i.test(e.message);send(e.status||(constraint?409:400),{error:e.status?e.message:constraint?'Dane są sprzeczne z istniejącymi wpisami.':'Nie można wykonać operacji. Sprawdź dane.'});}else res.end();}
  };
  return {server:http.createServer(handler),db,store};
}
function start(){
  const home=process.env.PZW7_DATA_DIR||path.join(process.env.HOME||__dirname,'pzw7-independent','data');
  fs.mkdirSync(home,{recursive:true,mode:0o700});
  const passFile=path.join(home,'admin-password');
  const adminPassword=process.env.PZW7_ADMIN_PASSWORD||(fs.existsSync(passFile)?fs.readFileSync(passFile,'utf8').trim():'');
  const namedPassFile=path.join(home,'named-admin-password');
  const namedAdminPassword=process.env.PZW7_NAMED_ADMIN_PASSWORD||(fs.existsSync(namedPassFile)?fs.readFileSync(namedPassFile,'utf8').trim():'');
  const {server}=createApp({dbFile:path.join(home,'pzw7.sqlite'),adminPassword,namedAdminPassword,secure:process.env.PZW7_INSECURE_LOCAL!=='1',importArchive:true,importNext:true,importMarine:true,importGruntGP:true,importPartialGP:true,importWieliszew:true,import2022to2025:true});
  return server.listen(process.env.PORT||3000);
}
module.exports={createApp,VERSION,start};
if(require.main===module)start();
