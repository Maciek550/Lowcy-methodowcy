'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),os=require('node:os');
const {chromium}=require('playwright'),{createApp,VERSION}=require('./server.cjs'),first=require('./archive-2022-2025-batch1.json'),second=require('./archive-2022-2025-batch2.json'),next=require('./archive-2017-2018.json'),last=require('./archive-2019-2021.json'),source={events:[...first.events,...second.events,...next.events,...last.events,...require('./archive-2012-club.json').events,...require('./archive-2026-om-team.json').events,...require('./archive-2019-okreg-splawik-u20.json').events,...require('./archive-2025-okreg-splawik-early.json').events,...require('./archive-2017-2018-okreg-splawik-seniorzy.json').events,...require('./archive-2018-miodunski-towarzyskie.json').events,...require('./archive-2014-plock-puchar-wisly.json').events,...require('./archive-2024-wiosna-klub.json').events,...require('./archive-2023-2024-klub-wiosna-dodatki.json').events,...require('./archive-2024-2025-klub-miodunski-zeranski-wieliszew.json').events,...require('./archive-2024-2025-lasomin-miodunski.json').events,...require('./archive-2024-2025-klub-mucha-spinning.json').events,...require('./archive-2014-2016-okreg-morskie-gpx.json').events,...require('./archive-2026-okreg-method-gpx-season.json').events,...require('./archive-2024-okreg-mucha-seasons.json').events,...require('./archive-2011-2013-okreg-splawik.json').events,...require('./archive-2026-club.json').events,...require('./archive-club-recovered.json').events,...require('./archive-2015-kobialka-interclub.json').events,...require('./archive-zegrze-open-teams.json').events,...require('./archive-2023-2025-okreg-szkolki.json').events,...require('./archive-national.json').events,...require('./archive-international.json').events,...require('./archive-national-fly-qualifiers-2025.json').events,...require('./archive-national-fly-legacy.json').events,...require('./archive-national-2026-team-aggregates.json').events,...require('./archive-national-team-2018-2019.json').events,...require('./archive-national-team-2022-gaps.json').events,...require('./archive-national-team-2020-orzysz.json').events,...require('./archive-national-serock-lowy-2020-2025.json').events,...require('./archive-2022-club-serock-spinning-mk.json').events,...require('./archive-national-spinning-legacy.json').events,...require('./archive-national-spinning-2017.json').events,...require('./archive-national-spinning-2016.json').events,...require('./archive-national-spinning-2014.json').events,...require('./archive-national-spinning-2013.json').events,...require('./archive-national-spinning-2012.json').events,...require('./archive-national-spinning-2014-extras.json').events,...require('./archive-national-spinning-2015-extras.json').events,...require('./archive-2018-okreg-podlodowe-season.json').events,...require('./archive-2011-2013-okreg-podlodowe.json').events],classifications:[...first.classifications,...next.classifications,...last.classifications]};
(async()=>{const dir=fs.mkdtempSync(path.join(os.tmpdir(),'pzw7-modern-')),dbFile=path.join(dir,'db');let app,browser;
const opts={dbFile,adminPassword:'test-modern-123',secure:false,importArchive:true,importNext:true,importMarine:true,importGruntGP:true,importPartialGP:true,importWieliszew:true,import2022to2025:true};
try{
// Reopen a legacy database and prove that the migration changes only the
// mixed trout event's category, not its results or another event at the same fishery.
const legacyScopeOpts={dbFile:path.join(dir,'scope-db'),adminPassword:opts.adminPassword,secure:false};
let legacyScopeApp=createApp(legacyScopeOpts);
legacyScopeApp.store.upsertEvent({id:'scope-fixture',title:'Zawody testowe',event_date:'2026-03-01',discipline:'Spławik',status:'finished'});
legacyScopeApp.db.exec("DROP TABLE pzw7_event_scope; CREATE TABLE pzw7_event_scope (event_id TEXT PRIMARY KEY REFERENCES pzw7_player_events(id),scope TEXT NOT NULL CHECK(scope IN('club','district','national'))); INSERT INTO pzw7_event_scope VALUES('scope-fixture','district');");
legacyScopeApp.db.close();
legacyScopeApp=createApp(legacyScopeOpts);
assert.equal(legacyScopeApp.db.prepare('SELECT scope FROM pzw7_event_scope').get().scope,'district');
legacyScopeApp.db.exec("UPDATE pzw7_event_scope SET scope='international' WHERE event_id='scope-fixture'");
assert.deepEqual(legacyScopeApp.db.prepare('PRAGMA foreign_key_check').all(),[]);
legacyScopeApp.db.close();
const migrationOpts={dbFile:path.join(dir,'trout-db'),adminPassword:opts.adminPassword,secure:false};
let troutLegacyApp=createApp(migrationOpts);
troutLegacyApp.store.upsertEvent({id:'trout-fixture',title:'Spinning kontra mucha – Nowodwory',event_date:'2026-12-01',discipline:'Towarzyskie',status:'finished'});
troutLegacyApp.store.upsertEvent({id:'method-fixture',title:'Zawody Method Feeder – Nowodwory',event_date:'2026-12-03',discipline:'Method Feeder',status:'finished'});
const fixture=troutLegacyApp.store.addPlayer({first_name:'Wzorcowy',last_name:'Zawodnik'});
troutLegacyApp.store.setResult({player_id:fixture.id,event_id:'trout-fixture',placing:4,weight_g:null});
troutLegacyApp.db.exec("UPDATE pzw7_player_events SET discipline='Towarzyskie' WHERE id='trout-fixture'; DELETE FROM pzw7_archive_migrations WHERE id='trout-mixed-competitions-v1';");
const previousResult=troutLegacyApp.db.prepare("SELECT * FROM pzw7_player_results WHERE event_id='trout-fixture'").get();
troutLegacyApp.db.close();
for(let i=0;i<2;i++){
 troutLegacyApp=createApp(migrationOpts);
 const eventCategory=id=>troutLegacyApp.db.prepare('SELECT discipline FROM pzw7_player_events WHERE id=?').get(id).discipline;
 assert.equal(eventCategory('trout-fixture'),'Pstrągi');
 assert.equal(eventCategory('method-fixture'),'Method Feeder');
 assert.deepEqual(troutLegacyApp.db.prepare("SELECT * FROM pzw7_player_results WHERE event_id='trout-fixture'").get(),previousResult);
 troutLegacyApp.db.close();
}
// Rebuild the previous release's one-row Darłowo extract, then upgrade
// twice. The original account link, exact source results and GPx must survive.
const darlowoSource=require('./archive-national.json').events.find(e=>e.id==='archive-2019-05-09-national-morskie-mp');
const darlowoOriginal=structuredClone(darlowoSource),upgradeOpts={...opts,dbFile:path.join(dir,'upgrade-db')};
const {sections:fullSections,source_url:fullURL,note:fullNote}=darlowoOriginal;
darlowoSource.source_url='https://ompzw.pl/files/filesfile/1/file-5127.pdf#page=5';
darlowoSource.note='Wyciąg z oficjalnej relacji OMPZW.';
const firstMarine=fullSections[0].rows[0];
darlowoSource.sections=[{label:fullSections[0].label,headers:['Miejsce','Zawodnik','Uwagi'],rows:[{...firstMarine,points:null,point_label:'',note:'',cells:['8','Marcin Seń',firstMarine.cells.at(-1)]}]}];
let darlowoPlayerId,upgradeGpCount;
try{
 app=createApp(upgradeOpts);
 darlowoPlayerId=app.db.prepare('SELECT player_id FROM pzw7_player_results WHERE event_id=?').get(darlowoSource.id).player_id;
 upgradeGpCount=app.db.prepare('SELECT count(*) n FROM pzw7_historical_gp_rows').get().n;
 assert.equal(app.db.prepare('SELECT count(*) n FROM pzw7_player_results WHERE event_id=?').get(darlowoSource.id).n,1);
 app.db.close();app=null;
}finally{Object.assign(darlowoSource,{sections:fullSections,source_url:fullURL,note:fullNote});}
for(let i=0;i<2;i++){
 app=createApp(upgradeOpts);
 const r=app.db.prepare('SELECT player_id,cells_json FROM pzw7_archive_section_rows WHERE event_id=? ORDER BY section_seq,seq').all(darlowoSource.id);
 assert.equal(r[0].player_id,darlowoPlayerId);
 assert.deepEqual(r.map(x=>JSON.parse(x.cells_json)),require('./archive-next.cjs').expectedArchiveEvent(darlowoOriginal).sections.flatMap(s=>s.rows.map(x=>x.cells)));
 assert.equal(app.db.prepare('SELECT count(*) n FROM pzw7_player_results WHERE event_id=?').get(darlowoSource.id).n,16);
 assert.equal(app.db.prepare('SELECT count(*) n FROM pzw7_historical_gp_rows').get().n,upgradeGpCount);
 assert.deepEqual(app.db.prepare('PRAGMA foreign_key_check').all(),[]);
 app.db.close();app=null;
}
// Production has already corrected Andrei's profile alias on this event.
const flyCompletions=require('./archive-2024-2025-klub-mucha-spinning.json').flyDistrict23Completions;
const orzycLegacyId='archive-2024-06-23-okreg-mucha';
const indexToRestore=flyCompletions.findIndex(e=>e.id===orzycLegacyId);
assert(indexToRestore>=0);
const orzycUpgradeOpts={...opts,dbFile:path.join(dir,'orzyc-existing-profile-db')};
const [orzycCompletion]=flyCompletions.splice(indexToRestore,1);
let andreiBefore;
try{
 app=createApp(orzycUpgradeOpts);
 andreiBefore=app.db.prepare("SELECT r.* FROM pzw7_player_results r JOIN pzw7_players p ON p.id=r.player_id WHERE r.event_id=? AND p.first_name='Andrei' AND p.last_name='Anpilau'").get(orzycLegacyId);
 assert(andreiBefore); app.db.close();app=null;
}finally{flyCompletions.splice(indexToRestore,0,orzycCompletion);}
for(let i=0;i<2;i++){
 app=createApp(orzycUpgradeOpts);
 assert.deepEqual(app.db.prepare('SELECT * FROM pzw7_player_results WHERE event_id=? AND player_id=?').get(orzycLegacyId,andreiBefore.player_id),andreiBefore);
 assert.equal(app.db.prepare("SELECT r.placing FROM pzw7_player_results r JOIN pzw7_players p ON p.id=r.player_id WHERE r.event_id=? AND p.first_name='Jarosław' AND p.last_name='Wierzbowski'").get(orzycLegacyId).placing,7);
 assert.equal(app.db.prepare('SELECT count(*) n FROM pzw7_player_results WHERE event_id=?').get(orzycLegacyId).n,8);
 app.db.close();app=null;
}
app=createApp(opts);assert.equal(app.db.prepare('SELECT count(*) n FROM pzw7_player_results').get().n,11884);
assert.equal(app.db.prepare('SELECT count(*) n FROM pzw7_historical_gp_rank_only_rows').get().n,48);
assert.equal(app.db.prepare('SELECT count(*) n FROM pzw7_player_results WHERE placing=20.5').get().n,4);
assert.equal(app.db.prepare('PRAGMA foreign_key_check').all().length,0);
await new Promise(r=>app.server.listen(0,'127.0.0.1',r));const base='http://127.0.0.1:'+app.server.address().port;
const {sectionsWithConfirmedNames,confirmedRows,expectedArchiveEvent,legionowo2011}=require('./archive-next.cjs');
source.events=source.events.filter(e=>e.id!==legionowo2011.oldId).map(expectedArchiveEvent);
const get=async p=>{const r=await fetch(base+p);assert(r.ok,p);return r.json()};
{
 const v=await get('/api/results?event=archive-2025-06-14-okreg-spinning-wyszogrod');
 assert.deepEqual([v.event.scope,v.event.event_date,v.event.venue,v.event.gp],['district','2025-06-14','Wisła – Wyszogród (Przystań Januszew)',0]);
 assert.deepEqual(v.sections.map(s=>s.rows.map(r=>r.cells[0])),[['17','17','44'],['5','5','24'],['5','5','21']]);
 assert.equal(v.rows.length,9);assert.equal(new Set(v.rows.map(r=>r.player_id)).size,3);
 assert(v.rows.every(r=>r.weight_g===null));
 const sobczak=v.rows.find(r=>r.first_name==='Daniel'&&r.last_name==='Sobczak'&&r.round_key==='overall');
 const prior=await get('/api/results?event=archive-2026-05-09-okreg-team');
 assert.equal(sobczak.player_id,prior.rows.find(r=>r.first_name==='Daniel'&&r.last_name==='Sobczak').player_id);
}
for(const [id,scope,name,places,points] of [
 ['archive-2024-11-23-okreg-spinning-puchar-prezesa-legionowo','district','Daniel Sobczak',[5],[4820]],
 ['archive-2024-08-24-national-mamry-cup','national','Artur Woźniak',[30,25,20],[null,null,null]],
 ['archive-2026-08-29-national-mamry-cup','national','Artur Woźniak',[13],[57410]],
 ['archive-2025-08-30-national-mamry-cup','national','Artur Woźniak',[12,9,15],[null,null,null]],
 ['archive-2022-06-18-national-spinning-mls-ilawa','national','Tomasz Kosiński',[10,15,8],[11746,3903,7843]]
]){
 const v=await get('/api/results?event='+id);
 assert.deepEqual([v.event.scope,v.event.gp],[scope,0]);
 assert.deepEqual(v.sections.map(s=>s.rows[0].placing),places);
 const ranks=new Map(v.rows.map(r=>[r.round_key,r]));
 const all=[ranks.get('overall'),...['T1','T2'].map(k=>ranks.get(k)).filter(Boolean)];
 assert.deepEqual(all.map(r=>r.historical_points),points);
 assert(all.every(r=>r.first_name+' '+r.last_name===name&&r.weight_g===null));
 assert.equal(new Set(all.map(r=>r.player_id)).size,1);
}
const mamry2024=await get('/api/results?event=archive-2024-08-24-national-mamry-cup');
assert.deepEqual(mamry2024.sections.map(s=>s.rows[0].cells.slice(3)),Array(3).fill(['Marcin Wzorek','2','0']));
const mamry2026=await get('/api/results?event=archive-2026-08-29-national-mamry-cup');
assert.deepEqual([mamry2026.event.venue,mamry2026.rows.length,mamry2026.rows[0].player_id],['Jezioro Mamry',1,mamry2024.rows[0].player_id]);
assert.deepEqual(mamry2026.sections[0].rows[0].cells,['13','Art Fishing Team','Artur Woźniak','10','16','78','57410','0']);
const legionowo2024=await get('/api/results?event=archive-2024-11-23-okreg-spinning-puchar-prezesa-legionowo');
assert.equal(legionowo2024.rows.length,1);
assert.equal(legionowo2024.sections[0].label,'Klasyfikacja końcowa – wynik drużyny');
assert.equal(legionowo2024.sections[0].headers.at(-1),'Partner');
assert.deepEqual(legionowo2024.sections[0].rows[0].cells,['5','Daniel Sobczak','13','2','51,2','4820','5','0','Rafał Stankiewicz']);
const oldIceGP=await get('/api/gp?year=2011&discipline=Podlodowe');
const oldIceSource=require('./archive-2011.json').oldSiteIceInterim;
const oldIceSnapshot=oldIceGP.archive.find(c=>c.id===oldIceSource.id);
assert.equal(oldIceGP.archive.find(c=>c.id==='archive-gp-2011-lod').rows.length,19);
assert.equal(oldIceSnapshot.source_url,oldIceSource.source_url);
assert.equal(oldIceSnapshot.rows.length,33);
assert.deepEqual(oldIceSnapshot.rows,oldIceSource.rows.map(r=>({placing:r.placing,player_id:null,cells:r.cells})));

const katowice2011=await get('/api/results?event=archive-2011-09-24-national-spinning-gpp-puchar-katowic');
assert.equal(katowice2011.event.scope,'national');
assert(katowice2011.fit_result_tables&&katowice2011.evidence[0].url.endsWith('gpx-spinning-puchar-katowic-201.pdf'));
const marine2018=await get('/api/results?event=archive-morskie-okreg-gpx-2017-2018-po-mo');
assert.equal(marine2018.event.scope,'district');
assert.equal(marine2018.event.gp,0);
assert.deepEqual(marine2018.rows.map(r=>[r.placing,r.weight_g,r.historical_points]),[[2,null,5227],[4,null,3944],[17,null,2427],[18,null,2042],[21,null,2678],[45,null,2347],[71,null,373]]);
assert.deepEqual(marine2018.sections[0].rows.map(r=>r.placing),[2,6,16]);
assert(marine2018.fit_result_tables&&marine2018.evidence[0].url.endsWith('file-4163.pdf'));
const zegrzeElim2019=await get('/api/results?event=archive-2019-10-19-okreg-spinning-ii-gpx-zegrze');
assert.equal(zegrzeElim2019.event.scope,'district');
assert.equal(zegrzeElim2019.event.event_date,'2019-10-19');
assert.deepEqual(zegrzeElim2019.rows.map(r=>r.placing),[4,5,9,19,22,32,36,37,58,85]);
assert(zegrzeElim2019.rows.every(r=>r.weight_g===null&&r.round_key==='overall'));
assert.deepEqual(zegrzeElim2019.sections[0].rows.map(r=>r.placing),[1,2,3,4,5,6,7,8,9]);
assert.deepEqual(zegrzeElim2019.club7_rows[0],[1,2]);
assert(zegrzeElim2019.fit_result_tables&&zegrzeElim2019.evidence[0].url.endsWith('file-5233.pdf'));
const darlowoNov17=await get('/api/results?event=archive-2017-11-25-okreg-morskie-gpx-darlowo');
assert.equal(darlowoNov17.event.scope,'district');
assert.equal(darlowoNov17.event.event_date,'2017-11-25');
assert.equal(darlowoNov17.rows.length,7);
assert(darlowoNov17.rows.every(r=>r.placing===null&&r.weight_g===null&&r.round_key==='overall'));
assert.deepEqual(darlowoNov17.sections[0].rows.map(r=>r.placing),[4,7,11]);
assert(darlowoNov17.fit_result_tables&&darlowoNov17.evidence.some(x=>x.url.endsWith('file-4163.pdf')));
const sanOct17=await get('/api/results?event=archive-2017-10-05-okreg-mucha-iii-gpx-san');
assert.equal(sanOct17.event.discipline,'Mucha');
assert.deepEqual(sanOct17.rows.map(r=>[r.first_name,r.last_name,r.placing,r.weight_g]),[['Jakub','Ludwiniak',3,null]]);
const canalFly19=await get('/api/results?event=archive-2019-06-09-zeranski-okreg-mucha');
assert.equal(canalFly19.event.source_url,'https://ompzw.pl/files/filesfile/1/file-5055.pdf');
assert.equal(canalFly19.event.event_date,'2019-06-09');
assert.deepEqual(canalFly19.rows.map(r=>[r.last_name,r.placing,r.historical_points,r.sector_points,r.weight_g]),[['Mularczyk',2,790,2,null],['Brych',13,0,0,null],['Krawiecki',13,0,0,null],['Ludwiniak',13,0,0,null]]);
assert(canalFly19.fit_result_tables&&canalFly19.rows.every(r=>r.round_key==='overall'));
assert.deepEqual(katowice2011.sections.slice(0,3).map(x=>x.rows[0].placing),[27,25,30]);
assert.deepEqual(katowice2011.rows.map(r=>[r.first_name,r.last_name,r.round_key,r.placing,r.historical_points,r.weight_g]),[['Daniel','Sobczak','overall',36,1170,null],['Jan','Frąckiewicz','overall',84,350,null],['Daniel','Sobczak','T1',26,890,null],['Jan','Frąckiewicz','T1',null,0,null],['Daniel','Sobczak','T2',14,280,null],['Jan','Frąckiewicz','T2',41,350,null]]);

const legionowo=await get('/api/results?event='+legionowo2011.id);
assert.deepEqual(await get('/api/results?event='+legionowo2011.oldId),legionowo);
assert.equal(legionowo.event.event_date,'2011-06-18');
assert.equal((await get('/api/events')).filter(e=>e.id===legionowo2011.id||e.id===legionowo2011.oldId).length,1);
assert.deepEqual(legionowo.rows.filter(r=>r.last_name==='Lisowski').map(r=>[r.round_key,r.placing,r.historical_points]),[['overall',4,2930],['T1',13,1110],['T2',17,560],['T3',10,1260]]);
assert.deepEqual(legionowo.sections[1].rows.find(r=>r.cells[1]==='Marcin Lisowski').cells.slice(3,6),['A','18','17']);
assert.deepEqual(legionowo.sections.find(t=>t.label==='Klasyfikacja końcowa – drużyny Koła nr 7').rows.map(r=>r.placing),[3,5,15]);
const legionowoPlayer=legionowo.rows.find(r=>r.last_name==='Lisowski').player_id;
const legionowoFixtureAccount='fixture-legionowo-2011';
const legionowoToken='2'.repeat(64),legionowoHash=require('node:crypto').createHash('sha256').update(legionowoToken).digest('hex');
const originalLegionowoPlayer=app.db.prepare('SELECT active,account_id FROM pzw7_players WHERE id=?').get(legionowoPlayer);
app.db.prepare('INSERT INTO pzw7_accounts VALUES(?,?,?)').run(legionowoFixtureAccount,legionowoFixtureAccount,'fixture-not-a-password-login');
app.db.prepare('UPDATE pzw7_players SET active=1,account_id=? WHERE id=?').run(legionowoFixtureAccount,legionowoPlayer);
app.db.prepare('INSERT INTO pzw7_sessions VALUES(?,?,?,?)').run(legionowoHash,'player',legionowoFixtureAccount,Date.now()+60000);
try{
 const response=await fetch(base+'/api/me',{headers:{cookie:'pzw7_session='+legionowoToken}});assert.equal(response.status,200);
 const profile=await response.json(),history=profile.history.filter(e=>e.id===legionowo2011.id||e.id===legionowo2011.oldId);
 assert.equal(history.length,1);assert.equal(history[0].id,legionowo2011.id);
 assert.deepEqual(history[0].results.filter(r=>r.round_key!=='overall').map(r=>[r.round_key,r.placing,r.placing_scope,r.sector_points]),[['T1',13,'w turze',5],['T2',17,'w turze',6],['T3',10,'w turze',4]]);
 assert.equal(profile.starts,app.store.card(legionowoPlayer).starts-1);
}finally{
 app.db.prepare('DELETE FROM pzw7_sessions WHERE token_hash=?').run(legionowoHash);
 app.db.prepare('UPDATE pzw7_players SET active=?,account_id=? WHERE id=?').run(originalLegionowoPlayer.active,originalLegionowoPlayer.account_id,legionowoPlayer);
 app.db.prepare('DELETE FROM pzw7_accounts WHERE id=?').run(legionowoFixtureAccount);
}
assert.equal(app.db.prepare('SELECT count(*) n FROM pzw7_player_results WHERE event_id=?').get(legionowo2011.oldId).n,46);
const worldIceId='archive-2025-02-15-international-podlodowe-tamarack';
const worldIce=await get('/api/results?event='+worldIceId);
assert.equal(worldIce.event.scope,'international');assert.equal(worldIce.event.gp,0);
assert.deepEqual(worldIce.rows.map(r=>[r.round_key,r.placing,r.weight_g,r.historical_points]),[['overall',16,6956,9],['T1',40,2377,8],['T2',2,4579,1]]);
assert.equal(new Set(worldIce.rows.map(r=>r.player_id)).size,1);
assert.deepEqual(worldIce.sections.at(-1).rows.map(r=>r.cells),[
 ['I tura','Polska','9','14697','40'],['II tura','Polska','2','16904','14'],['Finał','Polska','5','31601','54']
]);
assert.equal(new Set(worldIce.evidence.map(x=>new URL(x.url).pathname)).size,3);
const icePlayer=worldIce.rows[0].player_id,iceFixture='fixture-world-ice';
const iceToken='3'.repeat(64),iceHash=require('node:crypto').createHash('sha256').update(iceToken).digest('hex');
const originalIcePlayer=app.db.prepare('SELECT active,account_id FROM pzw7_players WHERE id=?').get(icePlayer);
app.db.prepare('INSERT INTO pzw7_accounts VALUES(?,?,?)').run(iceFixture,iceFixture,'fixture-not-a-password-login');
app.db.prepare('UPDATE pzw7_players SET active=1,account_id=? WHERE id=?').run(iceFixture,icePlayer);
app.db.prepare('INSERT INTO pzw7_sessions VALUES(?,?,?,?)').run(iceHash,'player',iceFixture,Date.now()+60000);
try{
 const response=await fetch(base+'/api/me',{headers:{cookie:'pzw7_session='+iceToken}});assert.equal(response.status,200);
 const profile=await response.json(),e=profile.history.find(e=>e.id===worldIceId);
 assert.equal(e.scope,'international');
 assert.deepEqual(e.results.filter(r=>r.round_key!=='overall').map(r=>[r.round_key,r.placing,r.placing_scope,r.station,r.sector_points]),
  [['T1',40,'w turze','D-3',8],['T2',2,'w turze','C-3',1]]);
 assert.equal(e.results.find(r=>r.round_key==='overall').sector_points,9);
}finally{
 app.db.prepare('DELETE FROM pzw7_sessions WHERE token_hash=?').run(iceHash);
 app.db.prepare('UPDATE pzw7_players SET active=?,account_id=? WHERE id=?').run(originalIcePlayer.active,originalIcePlayer.account_id,icePlayer);
 app.db.prepare('DELETE FROM pzw7_accounts WHERE id=?').run(iceFixture);
}
const rozan=await get('/api/results?event=archive-2011-rozan-okreg-spinning');
assert.equal(rozan.event.event_date,'2011');
const adamRozan=rozan.rows.find(r=>r.first_name==='Adam'&&r.last_name==='Dąbrowski');
assert.deepEqual([adamRozan.round_key,adamRozan.placing,adamRozan.weight_g,adamRozan.historical_points],['T1',null,null,null]);
assert.deepEqual(rozan.sections[1].rows.find(r=>r.player_id===adamRozan.player_id).cells,['—','Adam Dąbrowski','Bez ryby']);
const float2010=await get('/api/results?event=archive-2010-okreg-splawik-roczna');
assert.equal(float2010.event.event_date,'2010');
assert.deepEqual(float2010.sections[0].headers.slice(2,10).filter((_,i)=>i%2===0),['I – Kanał Żerański [g]','II – łowisko niepotwierdzone [g]','III – Zalew Wykrot [g]','V – Kanał Żerański [g]']);
assert.deepEqual(float2010.rows.map(r=>[r.placing,r.weight_g,r.historical_points]),[[18,4380,49]]);


for(const e of source.events){
 const v=await get('/api/results?event='+e.id);
 if(e.id.includes('-national-'))assert.equal(v.event.scope,'national',e.id);
 // The new presentation-only Memorial sections are checked independently below.
 if(e.id==='archive-2023-05-27-miodunski-memorial-kujanka'){
  assert.deepEqual(v.rows.map(r=>[r.round_key,r.placing,r.source_name]),[['overall',1,'Jacek Dorant']]);
  continue;
 }
 v.sections=v.sections.filter(x=>x.label!=='Memoriał Michejasza Kujanka – klasyfikacja po dwóch turach');
 const openSections=e.id==='archive-2025-05-24-miodunski-mk'?e.open_sections.filter(x=>!x.label.startsWith('Memoriał Michejasza Kujanka – podium')):e.open_sections;
 if(openSections){assert.deepEqual(v.sections.slice(0,openSections.length),openSections);v.sections=v.sections.slice(openSections.length);if(!e.sections.length)assert.deepEqual(v.rows,[]);}
 if(e.supplemental_sections){assert.deepEqual(v.sections.slice(-e.supplemental_sections.length),e.supplemental_sections);v.sections=v.sections.slice(0,-e.supplemental_sections.length);}
 assert.equal(v.sections.length,e.sections.length,e.id);
 for(let i=0;i<e.sections.length;i++){
  assert.deepEqual(v.sections[i].headers,e.sections[i].headers);
  assert.deepEqual(v.sections[i].rows.map(x=>x.cells),sectionsWithConfirmedNames(e)[i].rows.map(x=>x.cells));
  assert(v.sections[i].rows.every(x=>x.player_id&&Object.hasOwn(x,'placing')));
 }
}

for(const [id,player,expected] of [
 ['archive-2015-10-09-national-mucha-mp-seniorzy','Jakub Ludwiniak',[['overall',136,3120],['T1',111,1800],['T2',118,600],['T3',131,720]]],
 ['archive-2017-08-25-national-mucha-mp-seniorzy','Jakub Ludwiniak',[['overall',134,3500],['T1',127,1380],['T2',132,620],['T3',98,1500]]],
 ['archive-2018-06-29-national-mucha-mp-juniorzy','Andrzej Ołubiec',[['overall',23,1030],['T1',16,1030],['T2',null,0],['T3',null,0]]]
]){
 const v=await get('/api/results?event='+id);
 assert.equal(v.event.scope,'national');
 assert(v.rows.every(r=>r.first_name+' '+r.last_name===player&&r.weight_g===null));
 assert.deepEqual(v.rows.map(r=>[r.round_key,r.placing,r.historical_points]),expected);
}
const nationalFly2023=await get('/api/results?event=archive-2023-06-23-national-mucha-mp-seniorzy');
assert.equal(nationalFly2023.event.scope,'national');
assert(!nationalFly2023.rows.some(r=>r.round_key==='T1'));
assert.deepEqual(nationalFly2023.rows.filter(r=>r.last_name==='Ołubiec').map(r=>[r.round_key,r.placing,r.historical_points,r.weight_g]),[['overall',91,1240,null],['T2',60,1240,null],['T3',null,0,null]]);
assert.deepEqual(nationalFly2023.rows.filter(r=>r.last_name==='Krawiecki').map(r=>[r.round_key,r.placing]),[['overall',null],['T2',null],['T3',null]]);
for(const [id,expected] of [
 ['archive-2023-05-26-national-mucha-eliminacje-dynow',[['Krawiecki',33,1760],['Ludwiniak',38,880]]],
 ['archive-2023-07-07-national-mucha-eliminacje-raba',[['Ludwiniak',15,7540],['Krawiecki',42,1630]]],
 ['archive-2023-national-mucha-eliminacje-2024-klasyfikacja',[['Ludwiniak',29,8420],['Krawiecki',40,3390]]]
]){
 const v=await get('/api/results?event='+id);
 assert.equal(v.event.scope,'national');
 assert(v.rows.every(r=>r.weight_g===null));
 assert.deepEqual(v.rows.filter(r=>r.round_key==='overall').map(r=>[r.last_name,r.placing,r.historical_points]),expected);
}
const nationalFly2025=await get('/api/results?event=archive-2025-06-27-national-mucha-mp-seniorzy');
assert.equal(nationalFly2025.event.scope,'national');
assert(nationalFly2025.rows.every(r=>r.first_name==='Jakub'&&r.last_name==='Ludwiniak'&&r.weight_g===null));
assert.deepEqual(nationalFly2025.rows.map(r=>[r.round_key,r.placing,r.historical_points]),[['overall',95,6150],['T1',115,940],['T2',57,1120],['T3',76,4090]]);
for(const [id,n,expected] of [
 ['archive-2025-08-30-national-method-feeder-eliminacje-wlf','Maciej Fabisiak',[['overall',14,83820,9],['T1',1,47700,1],['T2',8,36120,8]]],
 ['archive-2025-09-13-national-method-feeder-eliminacje-piechota','Przemysław Kuligowski',[['overall',1,54675,3],['T1',4,19130,2],['T2',1,35545,1]]]
]){
 const v=await get('/api/results?event='+id);
 assert.equal(v.event.scope,'national');
 assert(v.rows.every(r=>r.first_name+' '+r.last_name===n));
 assert.deepEqual(v.rows.map(r=>[r.round_key,r.placing,r.weight_g,r.historical_points]),expected);
}
const qmf26=await get('/api/results?event=archive-2026-09-11-national-method-feeder-eliminacje');
assert.deepEqual(qmf26.rows.filter(r=>r.last_name==='Lech').map(r=>[r.round_key,r.placing,r.weight_g,r.historical_points]),[['overall',15,5240,19],['T1',6,1680,6],['T2',3,3560,3],['T3',13,0,10]]);
assert.deepEqual(qmf26.sections.slice(1).map(s=>s.rows.map(r=>r.cells.at(-1))),[['21','16'],['14','8'],['8','25']]);
const flyDistrict2013=await get('/api/results?event=archive-2013-okreg-mucha-mo');
assert.deepEqual([flyDistrict2013.event.event_date,flyDistrict2013.event.venue,flyDistrict2013.event.scope],['2013-05-31','Jezioro Myczkowskie i San – okolice Leska','district']);
assert.deepEqual(flyDistrict2013.rows.map(r=>r.placing),[2,3,5]);
assert.match(flyDistrict2013.event.notes,/file-3642[.]pdf#page=56/);
const flyDistrictTeam2014=await get('/api/results?event=archive-2014-06-21-muchowe-okreg-mo');
assert.deepEqual(flyDistrictTeam2014.rows.map(r=>r.placing),[3,6]);
assert.deepEqual(flyDistrictTeam2014.sections[1].rows.map(r=>r.cells),[['1','Koło nr 7 Warszawa Ochota','Janusz Jurak, Robert Mularczyk, Jakub Ludwiniak']]);
const ludwiniakMP=await get('/api/results?event=archive-2021-06-25-national-mucha-mp-seniorzy');
assert.deepEqual(ludwiniakMP.rows.map(r=>[r.round_key,r.placing,r.historical_points,r.weight_g]),[['overall',65,11570,null],['T1',22,7330,null],['T2',93,3180,null],['T3',100,1060,null]]);
assert(ludwiniakMP.rows.every(r=>r.first_name==='Jakub'&&r.last_name==='Ludwiniak'));
const serock21Full=await get('/api/results?event=archive-2021-05-29-serock');
assert.equal(serock21Full.event.venue,'Narew – Serock');assert.equal(serock21Full.event.gp,0);
assert.deepEqual(serock21Full.sections.map(t=>t.rows.length),[18,18,18]);
assert.deepEqual(serock21Full.rows.filter(r=>r.round_key==='overall').map(r=>r.placing),Array.from({length:18},(_,i)=>i+1));
assert(serock21Full.rows.every(r=>r.weight_g===null&&r.point_label==='Punkty za ryby'&&Number.isFinite(r.sector_points)));
assert.equal(serock21Full.rows.filter(r=>r.round_key!=='overall'&&r.placing!=null).length,35);
assert.deepEqual(serock21Full.rows.filter(r=>r.round_key!=='overall'&&r.placing===null).map(r=>[r.round_key,r.last_name]),[['T1','Sobczak']]);
assert.deepEqual(serock21Full.rows.filter(r=>r.last_name==='Domagała').map(r=>[r.round_key,r.historical_points,r.sector_points]),[['overall',1780,7],['T1',1040,2],['T2',740,5]]);
assert.deepEqual(serock21Full.rows.filter(r=>r.last_name==='Frąckiewicz').map(r=>[r.source_name,r.round_key,r.placing]),[['Fronckiewicz Jan','overall',17],['Fronckiewicz Jan','T1',16],['Fronckiewicz Jan','T2',14]]);
const feeder19=await get('/api/results?event=archive-2019-04-28-zeranski-feeder-mk');
assert.equal(feeder19.event.gp,0);
assert.deepEqual(feeder19.sections.map(s=>s.rows.length),[16,16,16]);

const serock19=await get('/api/results?event=archive-2019-05-04-serock-mk');
assert.equal(serock19.rows.filter(r=>r.round_key!=='overall'&&r.placing!=null).length,36);
assert.equal(serock19.rows.filter(r=>r.round_key==='T1'&&r.placing===14).length,2);
assert.deepEqual(feeder19.rows.filter(r=>r.first_name==='Maciej'&&r.last_name==='Fabisiak').map(r=>[r.round_key,r.weight_g,r.historical_points]),[['overall',6920,3],['T1',2565,1],['T2',4355,2]]);
for(const r of feeder19.rows.filter(r=>r.round_key==='overall')){
 const rounds=feeder19.rows.filter(x=>x.player_id===r.player_id&&x.round_key!=='overall');
 assert.equal(rounds.length,2);
 for(const key of ['weight_g','historical_points'])assert.equal(rounds.reduce((n,x)=>n+x[key],0),r[key]);
}
const sokol23=await get('/api/results?event=archive-2023-07-22-u-sokolow-gruntowe');
assert.deepEqual(sokol23.sections.map(s=>s.rows.length),[17,17,17,7,7,7]);
assert.deepEqual(sokol23.rows.filter(r=>r.first_name==='Maciej'&&r.last_name==='Fabisiak').map(r=>[r.round_key,r.placing,r.weight_g,r.historical_points]).sort(),[['T1',1,40570,1],['T2',1,55260,1],['overall',1,95830,2]]);
assert.deepEqual(sokol23.sections[2].rows.slice(14,16).map(r=>[r.placing,r.cells.at(-1)]),[[15,'5360'],[16,'5900']]);
const san23Club=await get('/api/results?event=archive-2023-06-07-okreg-mucha');
assert.deepEqual(san23Club.sections[1].rows.map(r=>r.cells),[['1','Jakub Ludwiniak'],['2','Uladzimir Leuchyk'],['3','Andrzej Ołubiec'],['4','Marek Krawiecki'],['5','Przemysław Bednarski']]);
const san24Completed=await get('/api/results?event=archive-2024-05-30-san-mk');
assert.deepEqual(san24Completed.sections[0].rows.map(r=>r.cells),[['1','Jakub Ludwiniak'],['2','Przemysław Bednarski'],['3','Uladzimir Leuchyk'],['4','Jarosław Wierzbowski'],['5','Sławomir Tomiak'],['6','Andrei Anpilau']]);
const wda25Club=await get('/api/results?event=archive-2025-11-08-okreg-mucha');
assert.deepEqual(wda25Club.sections[1].rows.map(r=>r.cells.slice(0,2)),[['1','Robert Mularczyk'],['2','Uladzimir Leuchyk'],['3','Andrei Anpilau'],['4','Marek Krawiecki'],['5','Mieszko Łabędziewski']]);
const jeruzalApr24=await get('/api/results?event=archive-2024-04-13-spinning-kontra-mucha');
assert.deepEqual(jeruzalApr24.sections.map(s=>s.rows.length),[17,8,9,2,13]);
assert.deepEqual(jeruzalApr24.sections[0].rows.filter(r=>r.placing===5).map(r=>r.cells[1]),['Michał Kozłowski','Uladzimir Leuchyk']);
const jeruzalNov24=await get('/api/results?event=archive-2024-11-23-spinning-kontra-mucha');
assert.deepEqual(jeruzalNov24.sections.map(s=>s.rows.length),[17,11,6,3,5,5,5,4]);
assert.equal(jeruzalNov24.sections[0].rows.filter(r=>r.placing===null).length,12);
const marchTrout23=await get('/api/results?event=archive-2023-03-18-spinning-kontra-mucha');
assert.deepEqual(marchTrout23.sections.map(s=>s.rows.length),[17,5,5,2,8]);
assert.deepEqual(marchTrout23.sections[0].rows.filter(r=>r.placing===null).map(r=>r.cells.slice(0,2)),[['1 w wydruku (sprzeczne)','Andrzej Stankiewicz'],['14 w wydruku (sprzeczne)','Przemysław Napiórkowski']]);
assert.equal(marchTrout23.rows.find(r=>r.last_name==='Okolus').historical_points,0);
const aprilTrout23=await get('/api/results?event=archive-2023-04-22-spinning-kontra-mucha');
assert.deepEqual(aprilTrout23.sections.map(s=>s.rows.length),[14,4,4,2]);
assert.deepEqual(aprilTrout23.sections[0].rows[0].cells,['1','Michał Wierzbicki','Mucha','59']);
assert.deepEqual(aprilTrout23.sections[3].rows.map(r=>r.cells),[['1','Mucha','113'],['2','Spinning','96']]);
assert.equal(aprilTrout23.event.discipline,'Pstrągi');assert.equal(aprilTrout23.event.gp,0);

const wda23=await get('/api/results?event=archive-2023-11-10-okreg-mucha');
assert.deepEqual(wda23.sections.map(s=>s.rows.length),[2,9,9,9,9]);
assert.deepEqual(wda23.rows.filter(r=>r.round_key==='overall'&&r.last_name==='Ołubiec').map(r=>[r.placing,r.historical_points]),[[10,3360]]);
assert.deepEqual(wda23.rows.filter(r=>r.first_name==='Leszek'&&r.last_name==='Mularczyk').map(r=>[r.round_key,r.placing,r.historical_points]).sort(),[['T1',6,1060],['T2',2,6930],['overall',6,7990]]);
const lupawa23=await get('/api/results?event=archive-2023-10-15-okreg-mucha');
assert.deepEqual(lupawa23.sections.map(s=>s.rows.length),[2,5,5,5]);
assert.deepEqual(lupawa23.rows.filter(r=>r.last_name==='Ołubiec').map(r=>[r.round_key,r.placing,r.historical_points]).sort(),[['T1',6,0],['T2',6,0],['overall',null,0]]);
const sanSep23=await get('/api/results?event=archive-2023-09-15-okreg-mucha');
assert.deepEqual(sanSep23.sections.map(s=>s.rows.length),[2,6,6,6]);
assert.deepEqual(sanSep23.rows.filter(r=>r.last_name==='Tomiak').map(r=>[r.round_key,r.placing,r.historical_points]).sort(),[['T1',5,0],['T2',5,0],['overall',null,0]]);

const omFlyGapRows=[
 ['2024-06-23','Jarosław','Wierzbowski',[['overall',7,470]]],
 ['2025-05-11','Jarosław','Wierzbowski',[['overall',8,140]]],
 ['2025-05-11','Artur','Załuga',[['overall',null,0]]],
 ['2025-06-19','Janusz','Jurak',[['T1',7,0],['T2',7,0],['T3',1,6540],['overall',15,6540]]],
 ['2025-09-07','Artur','Załuga',[['overall',null,0]]],
 ['2025-10-19','Dariusz','Sobiech',[['overall',null,0]]]
];
for(const [date,first,last,expected] of omFlyGapRows){
 const v=await get('/api/results?event=archive-'+date+'-okreg-mucha');
 assert.equal(v.event.scope,'district'); assert.equal(v.event.gp,0);
 assert.deepEqual(v.rows.filter(r=>r.first_name===first&&r.last_name===last).map(r=>[r.round_key,r.placing,r.historical_points]).sort(),expected);
}
const sobiechCard=app.db.prepare("SELECT historical,account_id FROM pzw7_players WHERE first_name='Dariusz' AND last_name='Sobiech'").all();
assert.equal(sobiechCard.length,1);assert.equal(sobiechCard[0].historical,1);assert.equal(sobiechCard[0].account_id,null);

const wda21=await get('/api/results?event=archive-2021-11-12-wda-okreg-mucha');
assert.deepEqual(wda21.sections.map(s=>s.rows.length),[2,4,4,4]);
assert.deepEqual(wda21.rows.filter(r=>r.round_key==='overall').map(r=>[r.last_name,r.placing,r.historical_points]),[['Lawrence',5,2300],['Ludwiniak',7,1180],['Krawiecki',null,null],['Ołubiec',null,null]]);
assert(wda21.rows.filter(r=>r.round_key!=='overall').every(r=>r.placing===null&&r.weight_g===null));
const raba22=await get('/api/results?event=archive-2022-05-20-okreg-mucha');
assert.deepEqual(raba22.sections.map(s=>s.rows.length),[1,5,5,5]);
assert.deepEqual(raba22.rows.filter(r=>r.last_name==='Ołubiec').map(r=>[r.round_key,r.placing,r.historical_points]).sort(),[['T1',9,0],['T2',3,1030],['overall',8,1030]]);
assert.deepEqual(raba22.rows.filter(r=>r.last_name==='Żebrowski').map(r=>[r.round_key,r.placing,r.historical_points]).sort(),[['T1',9,0],['T2',9,0],['overall',null,0]]);

const grebow21=await get('/api/results?event=archive-2021-06-25-grebow');
assert.deepEqual(grebow21.sections.map(s=>s.rows.length),[13,13,13,13]);
assert.deepEqual(grebow21.sections.slice(0,3).map(s=>s.rows.slice(-3).map(x=>x.placing)),[[12,12,12],[12,12,12],[12,12,12]]);
assert.deepEqual(grebow21.rows.filter(r=>r.first_name==='Maciej'&&r.last_name==='Fabisiak').map(r=>[r.round_key,r.placing,r.weight_g,r.historical_points]).sort(),[['T1',8,3460,8],['T2',1,13380,1],['T3',2,18790,2],['overall',2,35630,11]]);
assert.deepEqual(grebow21.sections[3].rows.slice(0,3).map(r=>r.cells),[['1','Michał Wilk','7','44300'],['2','Maciej Fabisiak','11','35630'],['3','Paweł Wilk','12','31900']]);
const float19=await get('/api/results?event=archive-2019-06-16-okreg-splawik-u20');
assert.equal(float19.event.scope,'district');assert.equal(float19.event.gp,0);
const facts19=new Map(float19.rows.map(r=>[r.round_key,[r.first_name,r.last_name,r.placing,r.weight_g,r.historical_points]]));
assert.deepEqual([...['T1','T2','T3','overall'].map(k=>facts19.get(k))],[['Łukasz','Pacholski',4,1535,2],['Łukasz','Pacholski',6,780,3],['Łukasz','Pacholski',13,300,7],['Łukasz','Pacholski',7,2615,12]]);
assert.deepEqual(float19.sections.slice(0,3).map(s=>s.rows[0].cells[2]),['G2-14','A1-1','C1-4']);
const float19Oct=await get('/api/results?event=archive-2019-10-06-okreg-splawik-u20');
assert.equal(float19Oct.event.scope,'district');assert.deepEqual(float19Oct.rows.map(r=>[r.player_id,r.placing,r.weight_g,r.historical_points]),[[float19.rows[0].player_id,8,905,4]]);
const float19Season=await get('/api/results?event=archive-2019-okreg-splawik-roczna');
assert.deepEqual(float19Season.rows.map(r=>[r.player_id,r.placing,r.weight_g,r.historical_points]),[[float19.rows[0].player_id,7,3520,16]]);
const float25Mar=await get('/api/results?event=archive-2025-03-29-okreg-splawik'),float25May=await get('/api/results?event=archive-2025-05-10-okreg-splawik');
assert.equal(float25Mar.event.scope,'district');assert.equal(float25May.event.scope,'district');assert.equal(float25May.event.gp,0);
const assessed25=v=>v.rows.map(r=>[r.last_name,r.round_key,r.placing,r.weight_g,r.historical_points]).sort();
assert.deepEqual(assessed25(float25Mar),[['Fabisiak','T1',30,null,3035],['Pacholski','T1',8,null,2625]].sort());
assert.deepEqual(assessed25(float25May),[['Fabisiak','T1',null,null,1930],['Fabisiak','T2',null,null,3190],['Fabisiak','overall',6,null,5120],['Pacholski','T1',null,null,385],['Pacholski','T2',null,null,300],['Pacholski','overall',6,null,685]].sort());
assert.deepEqual(float25May.sections.filter(s=>s.rows[0].placing==null).map(s=>s.rows[0].cells.slice(2)),[['E2-19','1930','2'],['F1-8','3190','1'],['H-1','385','6'],['H-3','300','6']]);
const float17=await get('/api/results?event=archive-2017-05-13-okreg-splawik-seniorzy');
assert.equal(float17.event.scope,'district');assert.equal(float17.event.gp,0);
assert.deepEqual(float17.sections.map(s=>s.rows.map(r=>r.placing)),[[11,75],[32,56],[12,69]]);
assert.deepEqual(float17.sections[2].rows.map(r=>r.cells.slice(2)),[['F1-12','1330','2','2'],['G1-14','570','12','12']]);
assert(!float17.rows.some(r=>r.round_key==='overall'));
const float18=await get('/api/results?event=archive-2018-05-06-okreg-splawik-seniorzy');
assert.equal(float18.event.venue,'Kanał Żerański – Kobiałka i Zalew Wykrot');
assert.deepEqual(float18.sections.map(s=>s.rows[0].cells),[['11','Maciej Fabisiak','E1-14','3570','2','2'],['18','Maciej Fabisiak','C1-16','6030','4','4'],['30','Maciej Fabisiak','F2-19','2130','6','6']]);
assert(!float18.rows.some(r=>r.round_key==='overall'));
const floatProtocol1415=require('./archive-2014-2015-okreg-splawik-protocols.json');
for(const [id,p] of Object.entries(floatProtocol1415.individual)){
 const a=await get('/api/results?event='+id);
 assert.equal(a.event.source_url,p.source_url); assert.equal(a.event.gp,0);
 assert.equal(a.rows.length,p.sections.flatMap(s=>s.rows).length);
 for(const r of p.sections.flatMap(s=>s.rows)){
  const v=a.rows.find(x=>x.first_name===r.first_name&&x.last_name===r.last_name&&x.round_key===r.round_key);
  assert.deepEqual([v.placing,v.weight_g,v.station,v.sector_points,v.historical_note],[r.placing,r.weight_g,r.station,r.sector_points,r.note],id+' '+r.last_name);
 }
}
for(const [id,sections] of Object.entries(floatProtocol1415.teams)){
 const a=await get('/api/results?event='+id);
 assert.deepEqual(a.sections.slice(0,sections.length),sections,id);
}
const officialCy=await get('/api/results?event=archive-2014-04-12-okreg-wykrot-splawik');
assert.deepEqual(officialCy.sections[1].rows.find(r=>r.cells[1]==='Mariusz Cykała').cells,['9','Mariusz Cykała','Młodzież U-23','E1-1','2470','5','5','3','2']);
const earlyDistrictFloat=require('./archive-2011-2013-okreg-splawik.json');
for(const [id,t] of Object.entries(earlyDistrictFloat.teams)){
 const a=await get('/api/results?event='+id);assert.deepEqual(a.sections.slice(0,t.length),t,id);
}
const last11=await get('/api/results?event=archive-2011-09-10-okreg-ostatnie-splawik');
assert.equal(last11.event.venue,'Kanał Żerański – Kobiałka');
assert.equal(last11.rows.length,7);
assert.deepEqual(last11.rows.filter(r=>r.round_key==='overall').map(r=>[r.last_name,r.placing,r.weight_g,r.sector_points]).sort(),[['Cykała',4,2825,2],['Fabisiak',32,2735,6]]);
const first11=await get('/api/results?event=archive-2011-04-02-okreg-kobialka-splawik');
assert.equal(first11.rows.length,8);assert.equal(first11.rows.find(r=>r.last_name==='Fabisiak').weight_g,5685);
const wars11=await get('/api/results?event=archive-2011-06-04-okreg-puchar-warsa-i-sawy-splawik');
assert.deepEqual(wars11.rows.filter(r=>r.last_name==='Pykało').map(r=>[r.placing,r.weight_g]),[[8.5,235]]);
const miod18=await get('/api/results?event=archive-2018-05-26-miodunski-towarzyskie');
assert.equal(miod18.event.scope,'club');assert.equal(miod18.event.gp,0);assert.equal(miod18.event.venue,'Kanał Mioduński – Zielony Gaj');
assert.deepEqual(miod18.sections.map(s=>s.rows.length),[15,15,15,15]);
assert.deepEqual(miod18.sections[3].rows.slice(0,3).map(r=>r.cells),[['1','Maciej Fabisiak','16320','6'],['2','Jacek Dorant','12460','8'],['3','Marek Komar','11000','12']]);
assert.deepEqual(miod18.rows.filter(r=>r.last_name==='Rentz'&&r.round_key==='T2').map(r=>[r.placing,r.weight_g,r.historical_points]),[[null,0,16]]);
assert.equal(new Set(miod18.rows.map(r=>r.player_id)).size,15);
const plock14=await get('/api/results?event=archive-2014-09-07-plock-puchar-wisly');
assert.equal(plock14.event.venue,'Wisła – Płock');
assert.equal(plock14.event.event_date,'2014-09-07');
assert.equal(plock14.event.scope,'club');
assert.equal(plock14.event.gp,1);
assert.deepEqual(plock14.sections.map(s=>s.rows.length),[17,17,17,10,10,10]);
assert.deepEqual(plock14.sections[2].rows.slice(0,3).map(r=>r.placing),[1,1,3]);
assert.equal(new Set(plock14.rows.map(r=>r.player_id)).size,10);
assert(!plock14.rows.some(r=>r.last_name==='Kowalski'));
const marchClub24=await get('/api/results?event=archive-2024-03-24-kanal-zeranski-gpx-open');
assert.equal(marchClub24.event.scope,'club');
assert.deepEqual(marchClub24.sections.map(t=>t.rows.length),[22,12]);
assert.deepEqual(marchClub24.sections[0].rows.slice(0,4).map(r=>[r.placing,r.cells[1],r.cells[2]]),[[1,'Piotr Machalski','7'],[2,'Piotr Kozak','7'],[3,'Artur Kaliszewski','7'],[4,'Robert Fabisiak','61']]);
assert(!marchClub24.rows.some(r=>r.first_name==='Robert'&&r.last_name==='Fabisiak'));
const aprilClub24=await get('/api/results?event=archive-2024-04-21-wieliszew-feeder-mk');
assert.equal(aprilClub24.event.venue,'Zalew Zegrzyński – Wieliszew');
assert.deepEqual(aprilClub24.sections.map(t=>t.rows.length),[11,11,11]);
assert.deepEqual(aprilClub24.rows.filter(r=>r.round_key==='T1'&&r.placing===7.5).map(r=>[r.last_name,r.weight_g]),[['Bieńczak',1170],['Kozak',1170]]);
assert.deepEqual(aprilClub24.rows.filter(r=>r.first_name==='Maciej'&&r.last_name==='Fabisiak').map(r=>[r.round_key,r.placing,r.weight_g,r.historical_points]),[['overall',1,7140,3],['T1',2,3800,2],['T2',1,3340,1]]);
const lasominSpring24=await get('/api/results?event=archive-2024-04-13-lasomin-karpiowe-gpx');
assert.equal(lasominSpring24.event.event_date,'2024-04-13');assert.equal(lasominSpring24.event.scope,'club');
assert.deepEqual(lasominSpring24.sections.map(s=>s.rows.length),[21,10]);
assert.deepEqual(lasominSpring24.sections[0].rows.slice(0,4).map(r=>r.cells),[['1','Maciej Fabisiak','1','1','124360'],['2','Sebastian Skwarski','1','2','72680'],['3','Paweł Wilk','2','1','65680'],['4','Adam Staszewski','4','2','46830']]);
assert(lasominSpring24.rows.every(r=>r.round_key==='overall'));
const carpMK24=await get("/api/results?event=archive-2024-karpiowe-mistrzostwa-kola"); assert.equal(carpMK24.event.discipline,"Karp"); assert.deepEqual(carpMK24.rows.map(r=>[r.placing,r.last_name]),[[1,"Kuligowski"],[2,"Fabisiak"],[3,"Czarnocki"]]);
const jagodno23=await get('/api/results?event=archive-2023-04-29-jagodno-feeder-mk');
assert.equal(jagodno23.event.scope,'club');assert.deepEqual(jagodno23.sections.map(s=>s.rows.length),[6,1,1]);
assert(jagodno23.rows.every(r=>r.weight_g===null&&r.historical_points===null));
const wda24Club=await get('/api/results?event=archive-2024-11-08-okreg-mucha');
assert.equal(wda24Club.rows.length,21);
assert.deepEqual(wda24Club.sections[1].rows.map(r=>r.cells.slice(0,3)),[['1','Robert Mularczyk','1'],['2','Jakub Ludwiniak','3'],['3','Uladzimir Leuchyk','6']]);
const miodClub25=await get('/api/results?event=archive-2025-05-24-miodunski-mk');
assert.deepEqual(miodClub25.sections.map(x=>x.rows.length),[10,10,10,10,10]);
assert.deepEqual(miodClub25.rows.filter(r=>r.first_name==='Maciej'&&r.last_name==='Fabisiak').map(r=>[r.round_key,r.placing,r.weight_g]),[['overall',1,22180],['T1',1,8580],['T2',2,6920],['T3',2,6680]]);
const aprilOpen24=await get('/api/results?event=archive-2024-04-07-kanal-zeranski-gpx-open');
assert.deepEqual(aprilOpen24.sections.map(x=>x.rows.length),[10,6]);
assert.deepEqual(aprilOpen24.sections[0].rows.filter(r=>r.cells[3]==='510').map(r=>r.placing),[7,8]);
const marchOpen25=await get('/api/results?event=archive-2025-03-23-kanal-zeranski-gpx-open');
assert.deepEqual(marchOpen25.sections.map(x=>x.rows.length),[11,9]);
assert.deepEqual(marchOpen25.sections[0].rows.slice(0,2).map(r=>r.cells),[['1','Adam Kryszczak','70','3740'],['2','Maciej Fabisiak','7','3320']]);
const aprilFeeder25=await get('/api/results?event=archive-2025-04-12-wieliszew-feeder-mk');
assert.deepEqual(aprilFeeder25.sections.map(x=>x.rows.length),[11,11,11]);
assert.deepEqual(aprilFeeder25.sections[2].rows.slice(0,4).map(r=>r.placing),[1,2,2,4]);
assert.deepEqual(aprilFeeder25.rows.filter(x=>x.round_key==='T1'&&x.placing===3.5).map(x=>x.last_name),['Grzegorczyk','Kozak']);
const fullMiod24=await get('/api/results?event=archive-2024-05-25-miodunski-mk');
assert.deepEqual(fullMiod24.sections.map(x=>x.rows.length),[10,10,10,10,10]);
assert.deepEqual(fullMiod24.rows.filter(r=>r.first_name==='Maciej'&&r.last_name==='Fabisiak').map(r=>[r.round_key,r.placing,r.weight_g]),[['overall',1,17970],['T1',5,3850],['T2',1,6980],['T3',1,7140]]);
const memorialLabel='Memoriał Michejasza Kujanka – klasyfikacja po dwóch turach';
const memorialCases=[
 ['archive-2022-06-18-grunwaldzki',15,[['1','Maciej Fabisiak','2','1','3','11645'],['2','Jacek Dorant','3','5','8','9610'],['3','Henryk Lipski','4','4','8','9580']]],
 ['archive-2023-05-27-miodunski-memorial-kujanka',11,[['1','Jacek Dorant','1','5','6','16290'],['2','Andrzej Dorant','4','2','6','16140'],['3','Maciej Fabisiak','3','3','6','15760']]],
 ['archive-2024-05-25-miodunski-mk',10,[['1','Artur Kaliszewski','1','2','3','10970'],['2','Maciej Fabisiak','5','1','6','10830'],['3','Andrzej Dorant','2','5','7','8100']]],
 ['archive-2025-05-24-miodunski-mk',10,[['1','Maciej Fabisiak','1','2','3','15500'],['2','Jacek Dorant','3','1','4','14910'],['3','Henryk Lipski','2','4','6','11870']]],
];
for(const [id,count,podium] of memorialCases){
 const card=await get('/api/results?event='+id),t=card.sections.at(-1);
 assert.equal(t.label,memorialLabel,id);
 assert.equal(t.rows.length,count,id);
 assert.deepEqual(t.rows.slice(0,3).map(x=>x.cells),podium,id);
 const rounds=card.sections.filter(x=>/^(?:I{1,2} tura|Tura [12])$/.test(x.label));
 assert.equal(rounds.length,2,id);
 const lookup=rounds.map(s=>new Map(s.rows.map(r=>[r.player_id,{weight:Number(r.cells[s.headers.indexOf('Waga [g]')]),place:r.placing}])));
 for(const {cells,player_id} of t.rows){
  const [a,b]=lookup.map(m=>m.get(player_id));
  assert.deepEqual(cells.slice(2).map(Number),[a.place,b.place,a.place+b.place,a.weight+b.weight],id);
 }
 if(id.includes('memorial-kujanka'))assert(!card.sections.some(s=>s.label==='III tura'),id);
}
const aprilLasomin25=await get('/api/results?event=archive-2025-04-26-lasomin-method-gpx');
assert.deepEqual(aprilLasomin25.sections.map(x=>x.rows.length),[26,26,20,20,20]);
assert(!aprilLasomin25.rows.some(r=>r.first_name==='Robert'&&r.last_name==='Fabisiak'));
const juneLasomin25=await get('/api/results?event=archive-2025-06-07-lasomin-method-mk');
assert.deepEqual(juneLasomin25.sections.map(x=>x.rows.length),[18,18,18]);
assert.deepEqual(juneLasomin25.sections[2].rows.slice(0,3).map(r=>[r.placing,r.cells[1],r.cells[5]]),[[1,'Przemysław Kuligowski','64380'],[2,'Kacper Nalepa','60580'],[3,'Kamil Bieńczak','54210']]);
const clubSan25=await get('/api/results?event=archive-2025-06-19-okreg-mucha');
assert.equal(clubSan25.rows.length,28);
assert.deepEqual(clubSan25.sections[1].rows.map(r=>r.cells),[['1','Andrei Anpilau'],['2','Jakub Ludwiniak'],['3','Uladzimir Leuchyk'],['4','Janusz Jurak'],['5','Leszek Mularczyk'],['6','Mieszko Łabędziewski']]);
const clubOrzyc25=await get('/api/results?event=archive-2025-05-11-okreg-mucha');
assert.equal(clubOrzyc25.rows.length,7);
assert.deepEqual(clubOrzyc25.sections[1].rows.map(r=>r.cells),[['1','Leszek Mularczyk'],['2','Uladzimir Leuchyk'],['3','Jarek Wierzbowski']]);
const clubOrzyc24=await get('/api/results?event=archive-2024-04-28-orzyc-mucha-klub');
assert.equal(clubOrzyc24.rows.length,3);assert.equal(clubOrzyc24.event.gp,1);
const clubSerock25=await get('/api/results?event=archive-2025-05-11-serock-spinning-team-mk');
assert.equal(clubSerock25.event.scope,'club');assert.deepEqual(clubSerock25.rows,[]);assert.deepEqual(clubSerock25.sections[0].rows[0].cells,['1','Paweł Elert','Tomasz Kordys']);
const friendlyMarch25=await get('/api/results?event=archive-2025-03-22-spinning-kontra-mucha');
assert.equal(friendlyMarch25.event.discipline,'Pstrągi');assert.equal(friendlyMarch25.event.gp,0);
assert.deepEqual(friendlyMarch25.rows,[]);assert.deepEqual(friendlyMarch25.sections.map(s=>s.rows.length),[3,3,2]);
const julyHalinow25=await get("/api/results?event=archive-2025-07-26-halinow-karp-gpx"); assert.equal(julyHalinow25.event.venue,"Łowisko Halinów – staw nr 2"); assert.deepEqual(julyHalinow25.sections.map(s=>s.rows.length),[16,16,16,12,12,12]); assert.deepEqual(julyHalinow25.rows.filter(r=>r.first_name==="Maciej"&&r.last_name==="Fabisiak").map(r=>[r.round_key,r.placing,r.weight_g]),[["overall",4,60750],["T1",2,26600],["T2",4,34150]]);





const seaFinal16=await get('/api/results?event=archive-morskie-okreg-gpx-2015-2016-final');
assert.equal(seaFinal16.event.scope,'district');
assert.equal(seaFinal16.event.event_date,'2016');
assert.deepEqual(seaFinal16.sections[0].rows.map(r=>r.placing),[2,3,17]);
assert.equal(seaFinal16.sections[1].rows.length,12);
assert.deepEqual(seaFinal16.rows.filter(x=>x.last_name==='Lipka Kozanka').map(x=>[x.placing,x.historical_points,x.sector_points]),[[78,994,129]]);
assert.deepEqual(seaFinal16.rows.filter(r=>r.placing===3).map(r=>[r.first_name,r.last_name,r.weight_g,r.historical_points]),[['Piotr','Nowakowski',null,4315]]);
const methodSeason26=await get('/api/results?event=archive-2026-okreg-method-feeder-gpx-sezon');
assert.equal(methodSeason26.event.scope,'district');
assert.equal(methodSeason26.event.venue,'Łowisko specjalne Halinów');
assert.deepEqual(methodSeason26.rows.map(r=>[r.placing,r.weight_g,r.historical_points]),[[7,63205,63205],[27,60470,60470],[29,41535,41535],[71,18195,18195]]);
assert(methodSeason26.rows.every(r=>r.round_key==='overall'));



const nationalSpin14=require('./archive-national-spinning-2014.json').events;
const spin14Ids=new Map();
for(const e of nationalSpin14){
 const v=await get('/api/results?event='+e.id);
 assert.equal(v.rows.length,e.sections.length*2);
 assert.equal(v.event.gp,0);
 for(const a of e.sections.flatMap(s=>s.rows)){
  const r=v.rows.find(r=>r.first_name===a.first_name&&r.last_name===a.last_name&&r.round_key===a.round_key);
  assert(r,e.id+' '+a.source);
  assert.deepEqual([r.placing,r.weight_g,r.historical_points,r.source_name],[a.placing,null,a.points,a.source]);
  if(spin14Ids.has(a.source))assert.equal(r.player_id,spin14Ids.get(a.source));
  spin14Ids.set(a.source,r.player_id);
 }
}
assert.equal(spin14Ids.size,2);
assert.deepEqual(nationalSpin14[1].open_sections.map(s=>s.rows[0].placing),[4,1,10]);
assert.deepEqual(nationalSpin14[2].sections[2].rows.find(r=>r.last_name==='Tyszkiewicz').cells,['Dys','Remigiusz Tyszkiewicz','WKS SIÓDEMKA Warszawa','','50,0','','','B']);
assert.deepEqual(nationalSpin14[5].sections[0].rows.map(r=>[r.placing,r.points]),[[76,10620],[95,9010]]);
const nationalSpin13=require('./archive-national-spinning-2013.json').events.map(expectedArchiveEvent);
const spin13Ids=new Map();
for(const e of nationalSpin13){
 const v=await get('/api/results?event='+e.id);
 assert.equal(v.rows.length,e.sections.reduce((n,s)=>n+s.rows.length,0));
 assert.equal(v.event.gp,0);
 for(const a of e.sections.flatMap(s=>s.rows)){
  const r=v.rows.find(r=>r.first_name===a.first_name&&r.last_name===a.last_name&&r.round_key===a.round_key);
  assert(r,e.id+' '+a.source);
  assert.deepEqual([r.placing,r.weight_g,r.historical_points,r.source_name],[a.placing,null,a.points,a.source]);
  if(spin13Ids.has(a.source))assert.equal(r.player_id,spin13Ids.get(a.source));
  spin13Ids.set(a.source,r.player_id);
 }
}
assert.equal(spin13Ids.size,4);
{
 const k=await get('/api/results?event=archive-2013-06-22-national-spinning-puchar-katowic');
 assert.equal(k.event.venue,'Zbiorniki Paprocany i Dziećkowice');
 assert.equal(k.event.scope,'national');
 assert.equal(k.rows.length,9);
 assert.deepEqual(k.sections.slice(0,3).map(s=>s.rows[0].cells),[
  ['21','WKS SIÓDEMKA Warszawa','260','95,0','23,4'],
  ['17','WKS SIÓDEMKA Warszawa','170','48,0','23,4'],
  ['21','WKS SIÓDEMKA Warszawa','90','47,0','19,4']
 ]);
 assert.deepEqual(k.sections.slice(3).map(s=>s.rows.map(r=>r.cells[0])),[['28','NK','NK'],['28','NK','NK'],['33','NK','NK']]);
 assert.deepEqual(k.sections.slice(4).map(s=>s.rows[0].cells.slice(5)),[['1','B','18','18','11'],['1','A','17','18','8']]);
 const jan=k.rows.filter(r=>r.first_name==='Jan'&&r.last_name==='Frąckiewicz');
 assert.equal(new Set(jan.map(r=>r.player_id)).size,1);
 assert.deepEqual(Object.fromEntries(jan.map(r=>[r.round_key,r.historical_points])),{overall:260,T1:170,T2:90});
}
{
 const season=await get('/api/results?event=archive-2013-national-spinning-gpp-final');
 assert.deepEqual(season.sections.filter(t=>t.rows[0].player_id===null).map(t=>t.rows[0].cells),[
  ['36','Okręg Mazowiecki II','4 800','715,0','155,5'],
  ['31','Okręg Mazowiecki II','1 210','127,0'],
 ]);
 assert.equal(season.rows.find(r=>r.round_key==='overall').placing,57);
}

assert.deepEqual(nationalSpin13.slice(5,8).map(e=>[e.sections[0].rows[0].placing,e.sections[0].rows[0].points]),[[57,5530],[59,12830],[66,16150]]);
assert.deepEqual((await get('/api/results?event='+nationalSpin13[1].id)).rows.map(r=>[r.placing,r.historical_points]),[[null,null],[null,null],[null,null]]);
const nationalSpin12=require('./archive-national-spinning-2012.json').events.map(expectedArchiveEvent);
const spin12Ids=new Map();
for(const e of nationalSpin12){
 const v=await get('/api/results?event='+e.id);
 assert.equal(v.rows.length,e.sections.reduce((n,s)=>n+s.rows.length,0));
 assert.equal(v.event.gp,0);
 for(const a of e.sections.flatMap(s=>s.rows)){
  const r=v.rows.find(r=>r.first_name===a.first_name&&r.last_name===a.last_name&&r.round_key===a.round_key);
  assert(r,e.id+' '+a.source);
  assert.deepEqual([r.placing,r.weight_g,r.historical_points,r.source_name],[a.placing,null,a.points,a.source]);
  const name=a.first_name+' '+a.last_name;
  if(spin12Ids.has(name))assert.equal(r.player_id,spin12Ids.get(name));
  spin12Ids.set(name,r.player_id);
 }
}
assert.equal(spin12Ids.size,4);
assert.deepEqual(nationalSpin12[6].sections[0].rows.map(r=>[r.placing,r.points]),[[15,2480],[80,760],[113,290]]);
assert.deepEqual(nationalSpin12[7].sections[0].rows.map(r=>[r.placing,r.points]),[[68,7300],[86,5160]]);
const spin14Extras=require('./archive-national-spinning-2014-extras.json').events;
const spin14ExtrasIds=new Map();
for(const e of spin14Extras){
 const v=await get('/api/results?event='+e.id);
 assert.equal(v.rows.length,e.sections.reduce((n,s)=>n+s.rows.length,0));
 assert.equal(v.event.gp,0);
 for(const a of e.sections.flatMap(s=>s.rows)){
  const r=v.rows.find(r=>r.first_name===a.first_name&&r.last_name===a.last_name&&r.round_key===a.round_key);
  assert(r,e.id+' '+a.source);
  assert.deepEqual([r.placing,r.weight_g,r.historical_points,r.source_name],[a.placing,null,a.points,a.source]);
  const name=a.first_name+' '+a.last_name;
  if(spin14ExtrasIds.has(name))assert.equal(r.player_id,spin14ExtrasIds.get(name));
  spin14ExtrasIds.set(name,r.player_id);
 }
}
assert.equal(spin14ExtrasIds.size,4);
assert(spin14Extras[0].sections.flatMap(s=>s.rows).every(r=>r.placing===null&&r.points===null));
assert.deepEqual(spin14Extras[1].sections.flatMap(s=>s.rows).map(r=>[r.round_key,r.placing]),[['T1',34],['T1',null]]);
assert.equal(spin14Extras[3].sections[3].rows.find(r=>r.last_name==='Sobczak').placing,66);
assert.equal(spin14Extras[3].open_sections[0].rows[0].cells[1],'Gunki Warszawa Ochota');
const qualifiers2015=require('./archive-national-spinning-2015-extras.json').events;
const qualifierIds=new Map();
for(const e of qualifiers2015){
 const v=await get('/api/results?event='+e.id);
 assert.equal(v.rows.length,e.sections.reduce((n,s)=>n+s.rows.length,0));
 assert.equal(v.event.gp,0);
 for(const a of e.sections.flatMap(s=>s.rows)){
  const r=v.rows.find(r=>r.first_name===a.first_name&&r.last_name===a.last_name&&r.round_key===a.round_key);
  assert(r,e.id+' '+a.source);
  assert.deepEqual([r.placing,r.weight_g,r.historical_points,r.source_name],[a.placing,null,a.points,a.source]);
  const name=a.first_name+' '+a.last_name;
  if(qualifierIds.has(name))assert.equal(r.player_id,qualifierIds.get(name));
  qualifierIds.set(name,r.player_id);
 }
}
assert.equal(qualifierIds.size,3);
assert.deepEqual(qualifiers2015[2].sections[0].rows.map(r=>[r.placing,r.points]),[[24,1590],[27,1220]]);
assert.deepEqual(qualifiers2015[3].sections[0].rows.map(r=>[r.placing,r.points]),[[8,3920],[41,2580],[70,340]]);
assert.equal(qualifiers2015[0].open_sections[0].rows[0].cells[0],'NK');
const k2016=require('./archive-national-spinning-2016-qualifier-completions.json').events;
const k2016actual=[];
for(const e of k2016){
 const v=await get('/api/results?event='+e.id);
 assert.equal(v.rows.length,e.sections.reduce((n,s)=>n+s.rows.length,0));
 assert.equal(v.event.gp,0);
 const pa=v.rows.filter(r=>r.first_name==='Paweł'&&r.last_name==='Kucharczuk');
 assert(pa.every(r=>r.player_id===pa[0].player_id&&r.weight_g===null&&r.source_name==='Paweł KUCHARCZUK'));
 for(const r of pa){
  k2016actual.push(r.player_id);
  const a=e.sections.flatMap(s=>s.rows).find(r2=>r2.source==='Paweł KUCHARCZUK'&&r2.round_key===r.round_key);
  assert.deepEqual([r.placing,r.historical_points],[a.placing,a.points]);
 }
}
assert.equal(new Set(k2016actual).size,1);
assert.deepEqual(k2016[2].sections.map(s=>s.rows[0].placing),[1,1,5]);
assert(k2016[3].note.includes('3 610')&&k2016[3].note.includes('5 160'));
const k2017=require('./archive-national-spinning-2017-qualifier-completions.json').events;
let k2017TeamCount=0,k2017RoundPlaces=0;
for(const e of k2017){
 const v=await get('/api/results?event='+e.id);
 assert.equal(v.rows.length,e.sections.reduce((n,s)=>n+s.rows.length,0));
 assert.equal(v.event.gp,0);
 for(const a of e.sections.flatMap(s=>s.rows)){
  const r=v.rows.find(r=>r.first_name===a.first_name&&r.last_name===a.last_name&&r.round_key===a.round_key);
  assert(r&&r.player_id&&r.weight_g===null);
  assert.deepEqual([r.placing,r.historical_points,r.source_name],[a.placing,a.points,a.source]);
  if(r.round_key!=='overall'&&r.placing!==null)k2017RoundPlaces++;
 }
 assert.deepEqual(v.sections.slice(0,e.open_sections.length),e.open_sections);
 k2017TeamCount+=e.open_sections.flatMap(t=>t.rows).length;
}
assert.deepEqual([k2017TeamCount,k2017RoundPlaces],[10,12]);
const qualifierCatchCounts=[
 [[14,8,7,6],[3,3,6,5],[8,5,4,1]],
 [[3,2,0,0],[2,1,0,0],[1,1,0,0]],
 [[3,0],[2,0],[1,0]],
 [[10,1,0],[5,1,0],[5,0,0]],
 [[4,2,1],[2,1,0],[2,1,1]],
 [[21,18],[10,8],[11,10]]
];
let qualifierCountIndex=0;
for(const e of [...k2016,...k2017].filter(e=>e.sections.length===3)){
 const v=await get('/api/results?event='+e.id);
 assert.deepEqual(e.sections.map(s=>{
  const section=v.sections.find(t=>t.rows.some(r=>r.player_id)&&t.label===s.label);
  assert.deepEqual(section.headers,[...s.headers,'Ryby [szt.]']);
  for(const [i,r] of section.rows.entries())assert.deepEqual(r.cells.slice(0,-1),s.rows[i].cells);
  return section.rows.map(r=>Number(r.cells.at(-1)));
 }),qualifierCatchCounts[qualifierCountIndex++]);
}
assert.equal(qualifierCountIndex,6);

assert.deepEqual(k2017[3].open_sections[0].rows[0].cells,['4','WKS SIÓDEMKA Warszawa','17','119','8','48','4','34','5','37']);
const confirmedIds=new Map();
let numberConfirmed=0;
for(const e of source.events.filter(e=>confirmedRows(e).length)){
 const v=await get('/api/results?event='+e.id);
 assert.equal(v.event.gp,0);
 for(const [section,name,original,round,placing,weight,points,,cells] of confirmedRows(e)){
  const [first,last]=name.split(' '),results=v.rows.filter(r=>r.first_name===first&&r.last_name===last&&r.round_key===round);
  assert.equal(results.length,1,e.id+' '+name);
  const r=results[0];
  const enriched=e.completedDistrictFloatProtocol&&e.sections.flatMap(s=>s.rows).find(x=>x.first_name===first&&x.last_name===last&&x.round_key===round);
  assert.deepEqual([r.placing,r.weight_g,r.historical_points,r.source_name],enriched?[enriched.placing,enriched.weight_g,points,original]:[placing,weight,points,original],e.id+' '+name);
  const row=enriched?v.sections.flatMap(s=>s.rows).find(t=>JSON.stringify(t.cells)===JSON.stringify(enriched.cells)):
   e.completedDistrictMucha?v.sections[section+e.open_sections.length].rows.find(r=>JSON.stringify(r.cells)===JSON.stringify(cells)):
   e.completedMarineProtocol?v.sections.find(x=>x.label.startsWith('Tura 2')).rows.find(row=>row.cells[1]===name):v.sections[section+(e.open_sections?.length??0)].rows.find(r=>JSON.stringify(r.cells)===JSON.stringify(cells));
  assert.equal(row?.player_id,r.player_id);
  assert((row.display_cells??row.cells).some(c=>c===name||c===name.split(' ').reverse().join(' ')),name);
  if(confirmedIds.has(name))assert.equal(confirmedIds.get(name),r.player_id);
  confirmedIds.set(name,r.player_id);numberConfirmed++;
 }
}
assert.equal(numberConfirmed,27);assert.equal(confirmedIds.size,7);
assert.equal(app.db.prepare("SELECT count(*) n FROM pzw7_players WHERE first_name='Andrei' AND last_name='Anppilau'").get().n,0);
assert.equal(require('./historical-events.cjs').approvedDisplay(['Piotr Ziniewicz'],'Piotr','Zimniewicz'),null);
for(const [date,places,weights] of [['2023-04-01',[42],[3040]],['2023-04-15',[15,10,25],[6695,2665,4030]],['2023-09-02',[29],[535]],['2024-04-06',[22],[1340]],['2024-04-27',[25,20,29],[2420,1400,1020]],['2024-09-14',[24],[1600]],['2025-10-04',[7],[null]]]){const v=await get('/api/results?event=archive-'+date+'-kobialka-okreg-splawik');assert.equal(v.event.gp,0);assert.deepEqual(v.rows.map(r=>r.placing),places);assert.deepEqual(v.rows.map(r=>r.weight_g),weights);assert(v.rows.every(r=>r.first_name==='Maciej'&&r.last_name==='Fabisiak'));assert.equal(new Set(v.rows.map(r=>r.player_id)).size,1);if(date==='2025-10-04')assert.equal(v.rows[0].historical_points,4990);}
const float22=await get('/api/results?event=archive-2022-04-09-kobialka-okreg-splawik');assert.equal(float22.event.gp,0);assert.equal(float22.rows.length,3);assert.deepEqual(float22.sections.map(s=>s.rows.map(r=>r.placing)),[[4],[9],[10]]);assert.equal(float22.rows.find(r=>r.round_key==='overall').weight_g,6805);assert.equal((await get('/api/results?event=archive-2022-04-09-zeranski')).rows.length,11);const wykrot26=await get('/api/results?event=archive-2026-09-20-wykrot-okreg-splawik');assert.equal(wykrot26.event.gp,0);assert.equal(wykrot26.rows.length,1);assert.equal(wykrot26.rows[0].round_key,'T1');assert.equal(wykrot26.rows[0].placing,6);assert.equal(wykrot26.rows[0].weight_g,1930);assert.equal((await get('/api/gp?year=2026&discipline='+encodeURIComponent('Spławik'))).rows.length,0);
for(const [date,places,subsectors,stations,weights,files,page] of [
 ['2022-04-09',[9,10],[2,2],['C1 6','D1 14'],[3880,2925],[6471,6472],15],
 ['2023-04-15',[10,25],[2,5],['E2 15','D1 8'],[2665,4030],[7102,7103],13],
 ['2024-04-27',[20,29],[4,5],['A1 10','C2 17'],[1400,1020],[7885,7893],13]
]){
 const url='/api/results?event=archive-'+date+'-kobialka-okreg-splawik',v=await get(url);
 assert.match(v.event.notes,/miejsce w całej turze, miejsce w podsektorze i punkty sektorowe/);
 assert.equal(v.rows.length,3);
 for(let i=0;i<2;i++){
  const t=v.sections[i+1],r=v.rows.find(x=>x.round_key==='T'+(i+1));
  assert.deepEqual(t.headers,['Miejsce w turze','Zawodnik','Stanowisko','Waga [g]','Miejsce w podsektorze','Pkt sektorowe']);
  assert.deepEqual(t.rows[0].cells,[String(places[i]),'FABISIAK Maciej',stations[i],String(weights[i]),String(subsectors[i]),subsectors[i]+',0']);
  assert.deepEqual([r.placing,r.weight_g,r.historical_points],[places[i],weights[i],subsectors[i]]);
  assert(r.historical_note.endsWith('file-'+files[i]+'.pdf#page='+page));
 }
}
for(const [id,date,venue,places,fish,sector] of [
 ['archive-2022-06-04-national-spinning-gpp-nielisz','2022-06-04','Zbiornik Nielisz',[5,18,7],[4500,1200,5700],[5,18,23]],
 ['archive-2022-11-04-national-spinning-eliminacje-zegrze','2022-11-04','Zalew Zegrzyński',[3,18,19,13],[3750,1450,820,6020],[3,18,19,40]],
 ['archive-2022-national-spinning-gpp-mysliborz','2022-09-10','Jezioro Myśliborskie',[21,18,17],[3020,3420,6440],[21,18,39]]
]){
 const v=await get('/api/results?event='+id);
 assert.deepEqual([v.event.scope,v.event.event_date,v.event.venue,v.event.gp],['national',date,venue,0]);
 assert.deepEqual(v.sections.map(s=>s.rows.map(r=>r.placing)),places.map(x=>[x,x]));
 assert.deepEqual(v.sections.map(s=>s.rows[0].cells.slice(5,7).map(Number)),fish.map((x,i)=>[x,sector[i]]));
 assert(v.rows.every(r=>r.weight_g===null));assert.equal(v.rows.length,fish.length*2);
 assert.equal(new Set(v.rows.map(r=>r.player_id)).size,2);
}
{
 const v=await get('/api/results?event=archive-2020-09-19-national-spinning-puchar-orzysza');
 assert.deepEqual([v.event.scope,v.event.event_date,v.event.venue,v.event.gp],['national','2020-09-19','Jezioro Orzysz',0]);
 assert.deepEqual(v.sections.map(s=>s.rows.map(r=>r.placing)),[[19,19],[35,35],[25,25]]);
 assert.deepEqual(v.sections.map(s=>s.rows[0].cells.slice(4)),[['13','2250','19','1','80','0'],['13','1100','35','1','56,7','0'],['13','3350','54','2','80','0']]);
 assert.equal(v.rows.length,6);assert(v.rows.every(r=>r.weight_g===null));
 assert.deepEqual([...new Set(v.rows.map(r=>r.first_name+' '+r.last_name))].sort(),['Karol Mazurek','Paweł Kucharczuk']);
 assert.equal(new Set(v.rows.map(r=>r.player_id)).size,2);assert(v.rows.every(r=>r.player_id));
}
for (const [date,ranks,totals] of [
 ['2020-10-10',[5,7,11,11,18,18,54,54,62,63],[395,374,319,319,254,254,55,55,21,0]],
 ['2021-10-16',[4,4,7,17,17],[397,397,379,189,189]],
 ['2022-10-22',[2,2,5,48,48],[392,392,341,47,47]],
 ['2023-10-21',[5,5,19,19,25,37,46],[305,305,181,181,138,58,0]],
 ['2024-10-12',[9,33,33],[452,136,136]],
 ['2025-10-18',[2,2,11,11,16,16],[330,330,139,139,65,65]]
]){
 const v=await get('/api/results?event=archive-'+date+'-national-serockowe-lowy');
 assert.deepEqual([v.event.scope,v.event.event_date,v.event.venue,v.event.gp],['national',date,'Zalew Zegrzyński – Serock',0]);
 assert.equal(v.sections.length,1);assert.deepEqual(v.sections[0].rows.map(r=>r.placing),ranks);
 assert.deepEqual(v.rows.map(r=>r.historical_points),totals);
 assert(v.rows.every(r=>r.round_key==='overall'&&r.weight_g===null&&r.player_id));
 assert.equal(new Set(v.rows.map(r=>r.player_id)).size,ranks.length);
 if(date==='2020-10-10'){
  const jan=v.rows.filter(r=>r.first_name==='Jan'&&r.last_name==='Frąckiewicz');
  assert.equal(jan.length,1);assert.deepEqual([jan[0].placing,jan[0].historical_points],[62,21]);
  assert.deepEqual(v.sections[0].rows.find(r=>r.player_id===jan[0].player_id).cells,['62',"OLD BOY'S TEAM",'Jan Frąckiewicz','Wojciech Szubierajski','29','21','1','20,1','0']);
 }
 if(date==='2025-10-18')assert(v.rows.some(r=>r.first_name==='Piotr'&&r.last_name==='Kozak'&&r.placing===11));
}
{
 const v=await get('/api/results?event=archive-2022-05-07-serock-spinning-mk');
 assert.deepEqual([v.event.scope,v.event.event_date,v.event.venue,v.event.gp],['club','2022-05-07','Serock',1]);
 assert.deepEqual(v.sections.map(s=>s.rows.length),[25,25,25]);
 assert.equal(v.rows.length,75);assert(v.rows.every(r=>r.weight_g===null&&r.player_id));
 assert.equal(new Set(v.rows.map(r=>r.player_id)).size,25);
 const final=v.sections[2].rows;
 assert.deepEqual(final.map(r=>r.placing),[...Array(23).fill(null),23,23]);
 assert.deepEqual(final.slice(23).map(x=>x.cells[1]),['Waldemar Kukuła','Witold Janiak']);
 const er=v.rows.filter(r=>r.first_name==='Ernest'&&r.last_name==='Domagała');
 assert.deepEqual(er.map(r=>[r.round_key,r.placing,r.historical_points]),[['overall',null,1110],['T1',3,1050],['T2',10,60]]);
 const wk=v.rows.filter(r=>r.first_name==='Wiktor'&&r.last_name==='Korniluk');
 assert.deepEqual(wk.map(r=>[r.round_key,r.placing,r.historical_points]),[['overall',null,900],['T1',27,0],['T2',4,900]]);
}
{
 const v=await get('/api/results?event=archive-2018-06-15-national-feeder-mp');
 assert.deepEqual([v.event.scope,v.event.event_date,v.event.venue,v.event.gp],['national','2018-06-15','Sicina – Pyrzyce',0]);
 assert.deepEqual(v.sections.map(s=>s.rows.map(r=>r.placing)),[[57],[42],[54]]);
 assert.deepEqual(v.sections.slice(1).map(s=>s.rows[0].cells.slice(2)),[['C-12','1725','11','11'],['D-2','1185','14','14']]);
 assert.deepEqual(v.rows.map(r=>[r.round_key,r.placing,r.weight_g,r.sector_points]),[['overall',57,2910,25],['T1',42,1725,11],['T2',54,1185,14]]);
 assert.equal(new Set(v.rows.map(r=>r.player_id)).size,1);assert(v.rows.every(r=>r.player_id&&r.first_name==='Maciej'&&r.last_name==='Fabisiak'));
}
{
 const v=await get('/api/results?event=archive-2024-10-17-national-mucha-mp');
 assert.deepEqual([v.event.scope,v.event.event_date,v.event.venue,v.event.gp],['national','2024-10-17','Rzeka Łupawa',0]);
 assert.deepEqual(v.sections.map(s=>s.rows.map(r=>r.placing)),[[36,133],[37,null],[15,null],[17,36],[36,38,36]]);
 assert.deepEqual(v.sections.slice(1,4).map(s=>s.rows.map(r=>r.cells.at(-1))),[['6','—'],['4','—'],['4','1']]);
 assert.equal(v.sections[1].headers[0],'Miejsce w turze');
 assert.deepEqual(v.sections.slice(2,4).map(s=>s.headers[0]),['Miejsce w sektorze','Miejsce w sektorze']);
 assert.equal(v.sections[1].rows[1].cells[0],'NK');assert.equal(v.sections[2].rows[1].cells[0],'NK');
 assert.deepEqual(v.sections[4].rows.map(r=>r.cells.slice(3)),[['6180','105'],['9970','212'],['14760','311']]);
 assert.deepEqual(v.rows.map(r=>r.sector_points),[45,128,13,46,15,46,17,36]);
 assert.equal(v.rows.length,8);assert(v.rows.every(r=>r.player_id&&r.weight_g===null));
}
{
 const v=await get('/api/results?event=archive-2022-10-06-national-mucha-mp');
 assert.deepEqual([v.event.scope,v.event.event_date,v.event.venue,v.event.gp],['national','2022-10-06','Zbiornik Myczkowce i rzeka San',0]);
 assert.deepEqual(v.sections.map(s=>s.rows.map(r=>r.placing)),[[131],[107],[null],[null],[36,39,34,38]]);
 assert.deepEqual(v.sections[1].rows[0].cells,['107','Marek Krawiecki','B 14','37','27,2','940','37','1']);
 assert.deepEqual(v.sections[4].rows.map(r=>r.cells.slice(3)),[['1910','113'],['850','129,5'],['3120','94,5'],['5880','337']]);
 assert(v.sections[4].rows.every(r=>r.player_id===null));
 assert.deepEqual(v.rows.map(r=>r.sector_points),[127,37,45,45]);
 assert.equal(v.rows.length,4);assert(v.rows.every(r=>r.player_id&&r.weight_g===null));
}
{
 const v=await get('/api/results?event=archive-2019-10-04-national-mucha-mp');
 assert.deepEqual([v.event.scope,v.event.event_date,v.event.venue,v.event.gp],['national','2019-10-04','Rzeka Łupawa',0]);
 assert.deepEqual(v.sections.map(s=>s.rows.map(r=>r.placing)),[[145],[115],[null],[96],[18],[16],[16],[16],[36,44,35,43]]);
 assert.deepEqual(v.sections.slice(1,4).map(s=>s.rows[0].cells.slice(2)),[
  ['C 29','39','2850','39','28,2','3'],['A 17','NK','0','54','—','0'],['B 39','32','1060','32','32','1']]);
 assert.deepEqual(v.sections.slice(5,8).map(s=>s.rows[0].cells.at(-1)),['6','5','3']);
 assert.deepEqual(v.sections[8].rows.map(r=>r.cells.slice(3)),[['10640','107,5'],['2580','138'],['3820','112'],['17040','357,5']]);
 assert(v.sections[8].rows.every(r=>r.player_id===null));
 assert.deepEqual(v.rows.filter(r=>r.last_name==='Krawiecki').map(r=>r.sector_points),[125,39,54,32]);
 assert.deepEqual(v.rows.filter(r=>r.last_name==='Lawrence').map(r=>r.sector_points),[48,16,16,16]);
 assert.equal(v.rows.length,8);assert(v.rows.every(r=>r.player_id&&r.weight_g===null));
}
for(const [date,id,places,ranks,scores] of [
 ['2015-10-09','archive-2015-10-09-national-mucha-mp-seniorzy',[136,111,118,131],[33,42,null,40,48],[['4960','106,5'],['3600','114,5'],['1740','135,5'],['8560','221'],['10300','356,5']]],
 ['2017-08-25','archive-2017-08-25-national-mucha-mp-seniorzy',[134,127,132,98],[42,35,36,43],[['4040','113'],['5140','105,5'],['3180','103'],['12360','321,5']]]
]){
 const v=await get('/api/results?event='+id);
 assert.deepEqual([v.event.scope,v.event.event_date,v.event.gp],['national',date,0]);
 assert.deepEqual(v.rows.map(r=>r.placing),places);assert.equal(v.sections.length,5);
 assert.deepEqual(v.sections[4].rows.map(r=>r.placing),ranks);
 assert.deepEqual(v.sections[4].rows.map(r=>r.cells.slice(3)),scores);
 assert(v.sections[4].rows.every(r=>r.player_id===null));
}
for(const [date,individual,team] of [
 ['2021-06-25',[65,22,93,100],[['Tura I',35,'10240','72'],['Tura II',41,'5210','88'],['Tura III',39,'5000','83'],['Finał',42,'20450','243']]],
 ['2023-06-23',[91,null,60,null,null,null],[['Tura II',33,'1240','110'],['Tura III',null,'—','135'],['Finał',38,'1240','245']]],
 ['2025-06-27',[95,115,57,76],[['Finał',27,'22990','226,5']]]
]){
 const v=await get('/api/results?event=archive-'+date+'-national-mucha-mp-seniorzy');
 assert.deepEqual([v.event.scope,v.event.event_date,v.event.gp],['national',date,0]);
 assert.deepEqual(v.rows.map(r=>r.placing),individual);
 assert.equal(v.sections.length,date.startsWith('2023')?4:5);
 const teamRows=v.sections.at(-1).rows;
 assert.deepEqual(teamRows.map(r=>[r.cells[0],r.placing,...r.cells.slice(3)]),team);
 assert(teamRows.every(r=>r.player_id===null));
 if(date.startsWith('2023'))assert.equal(teamRows[1].cells[1],'NK');
}
for(const [id,individual,team] of [
 ['archive-2023-05-26-national-mucha-eliminacje-dynow',[[33,38],[null,null],[9,null],[24,null]],[[null,'—','45'],[9,'1760','33'],[6,'3970','26'],[11,'1760','78'],[11,'5730','104']]],
 ['archive-2023-07-07-national-mucha-eliminacje-raba',[[15,42],[5,null],[35,null],[14,18]],[[3,'8030','21'],[9,'4570','34'],[1,'8050','12'],[5,'12600','55'],[3,'20650','67']]],
 ['archive-2023-national-mucha-eliminacje-2024-klasyfikacja',[[29,40]],[[11,'5730','104'],[3,'20650','67'],[7,'26380','171']]]
]){
 const v=await get('/api/results?event='+id);
 assert.deepEqual(v.sections.slice(0,-1).map(s=>s.rows.map(r=>r.placing)),individual);
 const t=v.sections.at(-1).rows;
 assert.deepEqual(t.map(r=>[r.placing,...r.cells.slice(3)]),team);
 assert(t.every(r=>r.player_id===null));
 assert(!v.rows.some(r=>r.last_name==='Zając'));
}
const jl25=await get('/api/results?event=archive-2025-06-27-national-mucha-mp-seniorzy');
const jl25Id=jl25.rows[0].player_id;
for(const [id,date,published,sector] of [
 ['archive-2025-06-13-national-mucha-eliminacje-raba','2025-06-13',[[20,15940],[2,7820],[9,4570],[13,3550]],['24','2','9','13']],
 ['archive-2025-07-19-national-mucha-eliminacje-dynow','2025-07-19',[[25,4120],[9,1180],[3,2940],[null,0]],['30','9','3','18']],
 ['archive-2025-national-mucha-eliminacje-2026-klasyfikacja','2025',[[21,20060]],['54']]
]){
 const v=await get('/api/results?event='+id);
 assert.deepEqual([v.event.scope,v.event.event_date,v.event.gp],['national',date,0]);
 assert.deepEqual(v.rows.map(r=>[r.placing,r.historical_points]),published);
 assert(v.rows.every(r=>r.weight_g===null&&r.player_id===jl25Id));
 assert.deepEqual(v.sections.map(s=>s.rows[0].cells[s.headers.indexOf('Punkty sektorowe')]),sector);
 assert(v.sections.slice(1).every(s=>s.headers[0]==='Miejsce w sektorze'));
 if(date==='2025-07-19')assert.equal(v.sections[3].rows[0].cells[0],'NK');
}
const flyMp13=await get('/api/results?event=archive-2013-08-23-national-mucha-mp');
assert.deepEqual(flyMp13.rows.map(r=>r.placing),[137,33.5,40,null]);
assert.deepEqual(flyMp13.sections.slice(1,4).map(s=>[s.headers[0],s.rows[0].cells[0]]),
 [['Miejsce w sektorze','33,5'],['Miejsce w sektorze','40'],['Miejsce w turze','—']]);
for(const [id,expected] of [
 ['archive-2012-06-23-national-mucha-puchar-romaniszyna',[27,15,23.5]],
 ['archive-2012-10-06-national-mucha-jesienny-lipien-sanu',[27,null,null]],
 ['archive-2012-08-24-national-mucha-mp-seniorow',[30,26,40]]
]){
 const v=await get('/api/results?event='+id),t=v.sections.slice(1);
 assert.deepEqual(t.map(s=>s.rows[0].placing),expected);
 assert(t.every((s,i)=>expected[i]===null||s.headers[0]==='Miejsce w sektorze'));
 assert(v.rows.filter(r=>r.round_key!=='overall').every(r=>r.weight_g===null));
}
assert.deepEqual(flyMp13.sections[4].rows.map(r=>[r.placing,...r.cells.slice(3)]),[[null,'2120','115,5'],[null,'1340','150'],[null,'920','146'],[47,'4380','411,5']]);
assert(flyMp13.sections[4].rows.every(r=>r.player_id===null));
const flyLegacy13=await get('/api/results?event=archive-2013-national-mucha-gpp-dwuletnia-2012-2013');
const flyAnnual13=await get('/api/results?event=archive-2013-national-mucha-gpp');
assert.deepEqual(flyLegacy13.rows.map(r=>[r.placing,r.historical_points,r.player_id,r.weight_g]),[[115,6240,flyAnnual13.rows[0].player_id,null]]);
assert.deepEqual(flyLegacy13.sections[0].rows[0].cells,['115','Leszek Mularczyk','4300','566,5','1940','579,5','6240','1146','35,2']);
assert.deepEqual(flyAnnual13.rows.map(r=>[r.placing,r.historical_points]),[[159,1940]]);
assert.deepEqual(flyAnnual13.sections[1].rows.map(r=>[r.placing,r.player_id,...r.cells.slice(2)]),[[47,null,'4380','1767,5','191']]);
for(const [id,venue,count,note] of [
 ['archive-2014-06-21-muchowe-mk','Lesko',3,'s. 57'],
 ['archive-2014-06-21-muchowe-okreg-mo','Lesko',2,'Koło nr 4'],
 ['archive-2016-08-06-dogrywka-karpiowa','Halinów',14,'6 880 g'],
 ['archive-2017-09-03-karpie','Nie podano w protokole',6,'7 600 g']
]){
 const v=await get('/api/results?event='+id);
 assert.equal(v.event.venue,venue);
 assert.equal(v.sections[0].rows.length,count);
 assert(v.event.notes.includes(note==='s. 57'?'#page=57':note));
}
const school22=await get('/api/results?event=archive-2022-09-10-szkolki-okreg-splawik');
const school23=await get('/api/results?event=archive-2023-09-03-szkolki-okreg-splawik');
assert.deepEqual([school22.event.scope,school22.event.event_date,school22.event.venue,school22.event.gp],['district','2022-09-10','Kanał Żerański – Kobiałka',0]);
assert.deepEqual(school22.rows.map(r=>[r.first_name,r.last_name,r.placing,r.weight_g,r.player_id]),[['Bartosz','Koper',1,null,school23.rows.find(r=>r.last_name==='Koper').player_id]]);
assert.deepEqual(school22.sections[0].rows[0].cells,['1','Bartosz Koper','—','—']);
assert(school22.event.notes.includes('file-6676.pdf#page=4'));
const zegrzeMp26=await get('/api/results?event=archive-2026-10-01-national-spinning-mp');
assert.equal(zegrzeMp26.event.scope,'national');assert.equal(zegrzeMp26.event.gp,0);
assert.deepEqual(zegrzeMp26.sections.map(s=>s.rows.map(r=>r.placing)),[[12,12],[15,15],[30,30],[8,8]]);
assert.deepEqual(zegrzeMp26.rows.map(r=>[r.round_key,r.placing,r.historical_points,r.sector_points]),[
 ['overall',8,17690,57],['overall',8,17690,57],['T1',12,6800,12],['T1',12,6800,12],
 ['T2',15,6190,15],['T2',15,6190,15],['T3',30,4700,30],['T3',30,4700,30]]);
assert(zegrzeMp26.rows.every(r=>r.weight_g===null));
assert.equal(zegrzeMp26.sections[1].headers.at(-1),'Pozycja w archiwum tury');
assert.equal(zegrzeMp26.sections[1].rows[0].cells.at(-1),'14');
assert(zegrzeMp26.rows.filter(r=>r.round_key==='T2').every(r=>r.historical_note.includes('https://xtramarlin.pl/v2/competition/744')));
const youth23=await get('/api/results?event=archive-2023-09-03-szkolki-okreg-splawik');
assert.equal(youth23.event.scope,'district');assert.equal(youth23.event.gp,0);assert.equal(youth23.rows.length,3);
assert.deepEqual(youth23.sections[0].rows.map(x=>[x.placing,x.cells[2],x.cells[3],x.cells[4],x.cells[5]]),
 [[1,'2','24','1775','1,0'],[null,'1','1','—','14,0'],[null,'1','3','—','14,0']]);
assert.deepEqual(youth23.rows.find(x=>x.last_name==='Zakrzewski').weight_g,1775);
assert(youth23.rows.filter(x=>x.placing===null).every(x=>x.weight_g===null));
const youthJune25=await get('/api/results?event=archive-2025-06-08-dzien-dziecka-okreg-splawik');
const youthSep25=await get('/api/results?event=archive-2025-09-06-szkolki-okreg-splawik');
for(const y of [youthJune25,youthSep25]){
 assert.equal(y.event.scope,'district');assert.equal(y.event.gp,0);assert.equal(y.event.venue,'Kanał Żerański – Kobiałka');
 assert(y.rows.every(r=>r.weight_g===null&&r.point_label==='Punkty za ryby'));
}
assert.deepEqual(youthJune25.rows.map(x=>[x.placing,x.historical_points]),[[7,95],[null,0]]);
assert.deepEqual(youthJune25.sections[0].rows[0].cells,['NK','Hubert Jabłoński','B','23','0','0','28,0']);
assert.deepEqual(youthJune25.sections[1].rows[0].cells,['7','Dawid Kiedrowski','D','23','95','0','7,5']);
assert.deepEqual(youthSep25.rows.map(x=>[x.last_name,x.placing,x.historical_points]),[['Przychodzki',8,775],['Dzięgielewski',14,490],['Kiedrowski',20,430],['Jabłoński',32,185],['Ślimkowski',32,100],['Mikołajczuk',37,65]]);
assert.deepEqual(youthSep25.sections[0].rows[0].cells,['18','Koło 7 Warszawa Ochota','Ignacy Ślimkowski, Mikołaj Mikołajczuk, Dawid Kiedrowski','595','46,0']);
assert.equal(youthSep25.sections[0].source_url,'https://ompzw.pl/files/filesfile/1/file-8671.pdf#page=2');
assert.equal(youthJune25.rows.find(x=>x.last_name==='Kiedrowski').player_id,youthSep25.rows.find(x=>x.last_name==='Kiedrowski').player_id);
assert.equal(youthJune25.rows.find(x=>x.last_name==='Jabłoński').player_id,youthSep25.rows.find(x=>x.last_name==='Jabłoński').player_id);
const float26=await get('/api/results?event=archive-2026-04-25-kobialka-okreg-splawik');assert.equal(float26.event.gp,0);assert.equal(float26.rows.length,5);assert.deepEqual(float26.sections.map(s=>s.rows.map(r=>r.placing)),[[7],[25],[11],[null],[19]]);assert(!float26.rows.some(r=>r.last_name==='Bielecki'&&r.round_key==='T2'));assert.equal(float26.rows.find(r=>r.last_name==='Fabisiak'&&r.round_key==='overall').historical_points,3650);assert.equal(float26.rows.find(r=>r.last_name==='Bielecki'&&r.round_key==='overall').historical_points,430);assert(float26.rows.every(r=>r.weight_g===null));
assert.match(float26.event.notes,/II tura: 17\.05\.2026/);
assert(float26.rows.find(r=>r.round_key==='T2').historical_note.endsWith('/z3kfh2/komunikat-nr-5.pdf'));
assert.deepEqual(float26.sections[2].rows[0].cells,['11','Fabisiak Maciej','D1','1','1090','2,0']);
assert.deepEqual(float26.sections[3].rows[0].cells,['—','Fabisiak Maciej','E2','13','2560','3,0']);
assert.deepEqual(float26.sections[4].rows[0].cells,['19','Bielecki Szymon','I2','25','430','10,0']);
assert(float26.rows.find(r=>r.round_key==='T1'&&r.last_name==='Fabisiak').historical_note.endsWith('komunikat-nr-4.pdf#page=5'));
assert(float26.rows.find(r=>r.round_key==='T1'&&r.last_name==='Bielecki').historical_note.endsWith('komunikat-nr-4.pdf#page=1'));
assert.equal((await get('/api/gp?year=2026&discipline='+encodeURIComponent('Spławik'))).rows.length,0);
const feeder22=await get('/api/results?event=archive-2022-04-02-wykrot-okreg-feeder');assert.equal(feeder22.event.gp,0);assert.equal(feeder22.rows.length,12);assert.deepEqual(feeder22.sections.slice(0,3),require('./archive-2022-okreg-feeder-teams.json')[feeder22.event.id]);assert.deepEqual(feeder22.sections.slice(3).map(s=>s.rows.map(r=>r.placing)),[[7,37,60,62],[20,21,46,51],[6,null,null,null]]);assert.equal(feeder22.rows.filter(r=>r.round_key==='T2'&&r.placing===null&&r.weight_g===null).length,3);assert.equal(feeder22.rows.find(r=>r.last_name==='Fabisiak'&&r.round_key==='overall').weight_g,1060);assert.equal(feeder22.rows.filter(r=>r.round_key==='overall').reduce((n,r)=>n+r.weight_g,0),1610);assert.equal((await get('/api/gp?year=2022&discipline=Feeder')).rows.length,0);
const methodMay=await get('/api/results?event=archive-2026-05-23-halinow-okreg-method');assert.equal(methodMay.event.gp,0);assert.deepEqual(methodMay.sections[0].rows.map(r=>r.placing),[3,32,50]);assert.equal(methodMay.rows.length,3);const methodMO=await get('/api/results?event=archive-2026-06-27-halinow-okreg-method');assert.equal(methodMO.event.gp,0);assert.equal(methodMO.rows.length,11);assert.deepEqual(methodMO.sections.map(s=>s.rows.map(r=>r.placing)),[[7,28,53,62],[18,20,38,58],[8,39,48]]);assert(!methodMO.rows.some(r=>r.last_name==='Lech'&&r.round_key==='T2'));assert.equal(methodMO.rows.find(r=>r.last_name==='Fabisiak'&&r.round_key==='overall').historical_points,54705);assert.equal((await get('/api/gp?year=2026&discipline=Method%20feeder')).rows.length,0);
const districtTeams2012=await get('/api/results?event=archive-2012-okreg-spinning-gpx');
assert.deepEqual(districtTeams2012.sections[0].rows.map(x=>x.placing),[2,3,7,9]);
const districtTeams2013=await get('/api/results?event=archive-2013-06-22-zegrze-okreg-spinning-mo');
assert.deepEqual(districtTeams2013.sections.slice(0,2).map(t=>t.rows.map(x=>x.placing)),[[2,6,9],[1,3,10]]);
assert.match(districtTeams2013.sections[1].label,/po dwóch turach/);
const districtOctober2013=await get('/api/results?event=archive-2013-10-12-nowy-dwor-okreg-spinning');
assert.deepEqual(districtOctober2013.sections[0].rows[2].cells.slice(2),['850','100,0','51,2']);
const districtAnnual2013=await get('/api/results?event=archive-2013-okreg-spinning-gpx');
assert.deepEqual(districtAnnual2013.sections[0].rows[2].cells.slice(4),['850 / 100,0 / 9,0','10040','403,0','33,0']);
const iceBrajnikiGP=await get('/api/results?event=archive-2011-02-05-brajniki-okreg-gpx');
const iceBrajnikiMO=await get('/api/results?event=archive-2011-02-06-brajniki-okreg-mo');
assert.deepEqual(iceBrajnikiGP.sections.map(t=>t.rows.length),[2,6,6]);
assert.deepEqual(iceBrajnikiMO.sections.map(t=>t.rows.length),[2,6,6,6]);
const ice12Season=await get("/api/results?event=archive-2012-okreg-podlodowe-klasyfikacja-sezonu");
assert.equal(ice12Season.event.scope,"district");assert.equal(ice12Season.event.gp,0);
assert.deepEqual(ice12Season.rows.map(r=>[r.last_name,r.placing,r.weight_g,r.historical_points]),[["Fabisiak",8,3945,16],["Pykało",15,3325,23],["Dorant",27,2050,39],["Cykała",56,0,64]]);
assert.deepEqual(ice12Season.sections[0].rows[0].cells,["5","Koło 7 Warszawa Ochota","8","3","9320","78","11"]);
assert.equal(iceBrajnikiMO.rows.find(r=>r.last_name==='Pykało'&&r.round_key==='T1').placing,9.5);
const iceDsq=iceBrajnikiMO.rows.find(r=>r.last_name==='Łuzdowski'&&r.round_key==='T2');
assert.equal(iceDsq.placing,null);assert.equal(iceDsq.weight_g,null);assert.equal(iceDsq.historical_points,40);
for(const c of source.classifications){const v=await get('/api/gp?year='+c.year+'&discipline='+encodeURIComponent(c.discipline)),t=v.archive.find(x=>x.id===c.id);assert(t,c.id);assert.deepEqual(t.rows.map(x=>x.cells),c.rows.map(x=>x.cells));assert(t.rows.every(x=>Object.hasOwn(x,'placing')));}
browser=await chromium.launch();const page=await browser.newPage({viewport:{width:390,height:844}}),errors=[];page.on('pageerror',e=>errors.push(e.message));
{
 const phone=await browser.newPage({viewport:{width:320,height:780}});
 try{
  await phone.goto(base+'/?wyniki=archive-2019-04-28-zeranski-feeder-mk');
  const tables=phone.locator('.result-feeder-compact');
  await tables.last().waitFor();
  assert.equal(await tables.count(),3);
  assert.deepEqual(await tables.locator('tbody').evaluateAll(xs=>xs.map(el=>el.rows.length)),[16,16,16]);
  for(const width of [320,360,390,430]){
   await phone.setViewportSize({width,height:780});
   const fits=await tables.evaluateAll(xs=>xs.every(el=>el.scrollWidth<=el.clientWidth+1&&el.getBoundingClientRect().right<=innerWidth&&
    [...el.querySelector('tbody tr').cells].every(c=>c.getBoundingClientRect().right<=el.getBoundingClientRect().right)));
   assert(fits,'Feeder 2019 protocol must fit at '+width+'px');
  }
  assert.deepEqual(await tables.first().locator('tbody tr').first().locator('td').allTextContents(),['1','Maciej Fabisiak','16','2565','1']);
 }finally{await phone.close()}
}

assert(feeder19.rows.every(r=>r.point_label&&(r.round_key==='overall'?r.placing===null:r.placing===r.historical_points)));

const cleanNotesId='archive-2025-national-spinning-gpp-roczna';
const cleanNotesResult=await get('/api/results?event='+cleanNotesId);
assert.match(cleanNotesResult.event.notes,/Przynależność Daniela Sobczaka/,'preserves archival evidence');
const cleanNotesPage=await browser.newPage({viewport:{width:390,height:844}});
await cleanNotesPage.goto(base+'/?wyniki='+cleanNotesId);
await cleanNotesPage.locator('.result-detail table tbody tr').first().waitFor();
const cleanNotesText=await cleanNotesPage.locator('.result-detail').innerText();
assert.doesNotMatch(cleanNotesText,/Przynależność|file-8150|Wynik teamu pokazano/iu);
assert.match(cleanNotesText,/Punkty za ryby to punktacja spinningowa/);
assert.match(cleanNotesText,/Daniel Sobczak/);
assert.match(cleanNotesText,/Adam Dąbrowski/);
assert.match(cleanNotesText,/Robinson Team/);
await cleanNotesPage.close();

for(const width of [320,390,1440]){
 await page.setViewportSize({width,height:844});
 for(const [id,count,podium] of memorialCases){
  await page.goto(base+'/?wyniki='+id);
  const section=page.locator('.result-section').filter({has:page.getByRole('heading',{name:memorialLabel,exact:true})});
  await section.waitFor();
  assert.equal(await section.locator('tbody tr').count(),count,id);
  assert((await section.locator('tbody tr').first().textContent()).includes(podium[0][1]),id);
  assert(await section.locator('.result-memorial-summary').evaluate(el=>el.scrollWidth<=el.clientWidth+1),id+' @ '+width);
 }
}
await page.setViewportSize({width:390,height:844});
const rangeYear=new Intl.DateTimeFormat('pl-PL',{timeZone:'Europe/Warsaw',year:'numeric'}).format(new Date());
for(const [id,links] of [
 ['archive-2026-04-25-kobialka-okreg-splawik',[['Wyniki I tury (PDF)','komunikat-nr-4.pdf'],['Komunikat o przełożeniu II tury (PDF)','komunikat-nr-5.pdf']]],
 ['archive-2026-05-16-szkolki-okreg-splawik',[['Relacja organizatora i potwierdzenie łowiska','kobialka_uXO7sZjQ5gKIZ8kc0y6K']]]
]){
 await page.goto(base+'/?wyniki='+id);
 for(const [label,suffix] of links){
  const a=page.getByRole('link',{name:label,exact:true});
  await a.waitFor({state:'visible'});
  assert((await a.getAttribute('href')).endsWith(suffix));
 }
}
await page.goto(base);
await page.getByRole('button',{name:'Wyniki 2009-'+rangeYear,exact:true}).click();
const checkedDates=[
 ['archive-2025-05-24-miodunski-mk','24–25.05.2025'],
 ['archive-2024-05-25-miodunski-mk','25–26.05.2024'],
 ['archive-2023-05-27-miodunski-memorial-kujanka','27.05.2023'],
 ['archive-2023-05-27-miodunski-splawik-mk','27–28.05.2023'],
 ['archive-2019-06-08-miodunski-mk','08–09.06.2019'],
];
for(const [id,expected] of checkedDates){
 await page.locator('select[name=year]').selectOption(expected.slice(-4));
 const card=page.locator('.result-list .event').filter({has:page.locator('[data-result-id='+id+']')});
 assert.equal(await card.locator('strong.result-card-date').textContent(),expected,id);
 assert(!/\([^()]*\d[^()]*\)$/.test(await card.locator('h3').textContent()),id);
 assert(await card.locator('strong.result-card-date').evaluate(el=>Number(getComputedStyle(el).fontWeight)>=700),id);
}
await page.locator('select[name=year]').selectOption('');
const memorialSearch=page.getByRole('searchbox',{name:'Szukaj po nazwie zawodów'});
await memorialSearch.fill('mem');
assert.deepEqual((await page.locator('[data-result-id]').evaluateAll(nodes=>nodes.map(node=>node.dataset.resultId))).sort(),memorialCases.map(([id])=>id).sort());
assert.equal(await page.getByText('Także: Memoriał Michejasza Kujanka',{exact:true}).count(),3);
await memorialSearch.fill('memorial kujanka 2022');
assert.equal(await page.locator('[data-result-id]').count(),1);
assert.equal(await page.locator('[data-result-id]').getAttribute('data-result-id'),memorialCases[0][0]);
await memorialSearch.fill('');
await page.locator('select[name=discipline]').selectOption('Pstrągi');
await page.locator('select[name=discipline]').selectOption('');
await page.locator('select[name=scope]').selectOption('international');
assert.equal(await page.locator('main .card.event').count(),1);
await page.locator('[data-result-id="'+worldIceId+'"]').click();
for(const link of worldIce.evidence){
 const a=page.getByRole('link',{name:link.label,exact:true});
 await a.waitFor({state:'visible'});assert.equal(await a.getAttribute('href'),link.url);
}
assert.equal(await page.locator('main .result-section').count(),4);
assert(await page.locator('main .result-section').last().innerText().then(s=>s.includes('Reprezentacja Polski')));
assert(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
await page.getByRole('button',{name:'← Powrót do listy zawodów'}).click();
await page.locator('select[name=scope]').selectOption('');
await page.locator('select[name=discipline]').selectOption('Pstrągi');
const troutCards=page.locator('main .card.event');
assert.equal(await troutCards.count(),5);
assert((await troutCards.allTextContents()).every(t=>t.includes('Spinning kontra mucha')&&t.includes('Pstrągi')));
await page.locator('select[name=discipline]').selectOption('');

for(const width of [320,390,730,1366]){
 await page.setViewportSize({width,height:844});await page.goto(base);
 const link=page.getByRole('button',{name:'Wyniki 2009-'+rangeYear,exact:true});
 await link.waitFor();assert.equal(await page.locator('.brand-tagline').innerText(),'PORTAL INFORMACYJNO - WYNIKOWY K7.');
 assert(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
 await link.click();await page.getByRole('heading',{name:'Wyniki 2009-'+rangeYear,exact:true}).waitFor();
}
for(const width of [320,390,1366]){
 const legionowoPage=await browser.newPage({viewport:{width,height:844}});
 await legionowoPage.goto(base);
 await legionowoPage.getByRole('button',{name:'Wyniki 2009-'+rangeYear,exact:true}).click();
 await legionowoPage.locator('select[name=year]').selectOption('2011');
 await legionowoPage.getByRole('button',{name:/Puchar Prezydenta Miasta Legionowa/}).click();
 const legionowoTables=legionowoPage.locator('.result-detail .result-table-fit');
 await legionowoTables.first().locator('tbody').waitFor();
 assert(await legionowoTables.evaluateAll(xs=>xs.every(e=>e.scrollWidth<=e.clientWidth+1&&e.getBoundingClientRect().right<=innerWidth)));
 assert.equal(await legionowoPage.locator('td[data-caption="Numer łodzi"]').count(),33);
 await legionowoPage.close();
}
await page.goto(base);await page.getByRole('button',{name:'GPx Koła',exact:true}).click();
await page.locator('select[name=year]').selectOption('2022');await page.locator('select[name=discipline]').selectOption('Spławik');
await page.getByRole('heading',{name:'Sezon 2022 · Spławik',exact:true}).waitFor();
const float2022=page.locator('main table').first();
assert.equal(await float2022.locator('thead th').first().innerText(),'Miejsce');
assert.deepEqual(await float2022.locator('tbody td:first-child').allTextContents(),['1','2','3','4','5','6','7','8','9','9','11','12','12','12','15','16','17','18','19','19','21','22','22']);
assert.equal(await float2022.locator('tbody td:first-child .place-medal').count(),3);
assert.equal(await float2022.locator('tbody td:nth-child(2) .place-medal').count(),0);
await page.setViewportSize({width:390,height:844});

await page.goto(base);assert.equal(await page.title(),VERSION);await page.getByRole('button',{name:/^Wyniki 2009-\d{4}$/}).click();
await page.locator('select[name=year]').selectOption('2026');
await page.getByRole('button',{name:'Lasomin – Method feeder, klasyfikacja otwarta',exact:true}).click();
await page.getByRole('heading',{name:'Klasyfikacja końcowa – otwarta',exact:true}).waitFor();
assert.equal(await page.locator('main tbody tr').count(),84);
assert.equal((await page.locator('main table').first().locator('tbody tr').nth(7).locator('td').nth(1).textContent()).trim(),'Marcin wims');
await page.goto(base);await page.getByRole('button',{name:/^Wyniki 2009-\d{4}$/}).click();
await page.locator('select[name=year]').selectOption('2016');
await page.locator('select[name=discipline]').selectOption('Spławik');
await page.getByRole('button',{name:'Dzień Dziecka – zawody spławikowe na Szczęśliwicach',exact:true}).click();
await page.getByRole('heading',{name:'Największa ryba',exact:true}).waitFor();
assert.equal(await page.locator('main tbody tr').count(),27);
assert.match(await page.locator('main table').first().textContent(),/Dębski Szynon/);
await page.goto(base);await page.getByRole('button',{name:/^Wyniki 2009-\d{4}$/}).click();
await page.locator('select[name=year]').selectOption('2022');await page.locator('select[name=discipline]').selectOption('Spławik');
const buttons=page.getByRole('button',{name:'Otwórz wyniki',exact:true});assert.equal(await buttons.count(),9);for(const id of ['archive-2022-03-27-okreg-splawik','archive-2022-09-10-szkolki-okreg-splawik','archive-2022-09-11-okreg-splawik','archive-2022-okreg-splawik-roczna'])assert.equal(await page.locator('[data-result-id='+id+']').count(),1);
const interim22=await get('/api/results?event=archive-2022-okreg-splawik-gpx-6473');assert.equal(interim22.event.scope,'district');assert.deepEqual(interim22.rows.map(r=>[r.first_name,r.last_name,r.placing,r.weight_g,r.historical_points]),[['Maciej','Fabisiak',2,12740,5]]);
const season22=await get('/api/results?event=archive-2022-okreg-splawik-roczna');
assert.equal(season22.event.scope,'district');assert.equal(season22.event.gp,0);assert.deepEqual(season22.rows.map(r=>[r.first_name,r.last_name,r.placing,r.weight_g,r.historical_points]),[['Maciej','Fabisiak',1,14100,6]]);
await page.getByRole('button',{name:'Spławikowe Mistrzostwa Koła nr 7 – Kanał Grunwaldzki',exact:true}).click();
await page.getByRole('heading',{name:'Tura 3',exact:true}).waitFor();assert.equal(await page.locator('main .result-section:not(:has(.result-memorial-summary)) tbody tr').count(),60);assert.equal(await page.locator('main .result-memorial-summary tbody tr').count(),15);
assert(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
for(const [year,disc,title,count] of [['2023','Method feeder','GPx Koła nr 7 w Method feederze – Wapnica',63],['2023','Method feeder','Mistrzostwa Koła w Method feederze – łowisko u Sokołów',63],['2024','Podlodowe','Podlodowe Mistrzostwa Koła – jezioro Brajnickie',30]]){
 await page.goto(base);await page.getByRole('button',{name:/^Wyniki 2009-\d{4}$/}).click();
 await page.locator('select[name=year]').selectOption(year);await page.locator('select[name=discipline]').selectOption(disc);
 await page.getByRole('button',{name:title,exact:true}).click();await page.getByRole('heading',{name:'Klasyfikacja końcowa',exact:true}).waitFor();assert.equal(await page.locator('main tbody tr').count(),count);
 assert(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
}
await page.goto(base);await page.getByRole('button',{name:/^Wyniki 2009-\d{4}$/}).click();
await page.locator('select[name=year]').selectOption('2026');await page.locator('select[name=discipline]').selectOption('Spinning teamowy');
await page.getByRole('button',{name:'Teamowe GPx Koła nr 7 – Serock',exact:true}).click();
await page.getByRole('heading',{name:'Klasyfikacja końcowa – wyniki teamów',exact:true}).waitFor();
assert.equal(await page.locator('main tbody tr').count(),18);
const team=await get('/api/results?event=archive-2026-10-10-serock-team');assert(team.event.notes.includes('88 ryb (60 okoni i 28 szczupaków)'));assert(team.event.notes.includes('69,3 cm'));assert.equal(team.rows.length,18);assert(team.rows.every(x=>x.weight_g===null));assert.equal(team.rows.filter(x=>x.placing===1&&x.historical_points===12250).length,2);
assert.equal((await get('/api/gp?year=2026&discipline=Spinning%20teamowy')).rows.length,0);
assert(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
for(const [year,disc,title,count] of [['2022','Feeder',"Feederowe Mistrzostwa Koła nr 7 – Zalew Wykrot",45],['2023','Spinning',"Spinningowe Indywidualne Mistrzostwa Koła nr 7 – Serock",66]]){
 await page.goto(base);await page.getByRole('button',{name:/^Wyniki 2009-\d{4}$/}).click();
 await page.locator('select[name=year]').selectOption(year);await page.locator('select[name=discipline]').selectOption(disc);
 await page.getByRole('button',{name:title,exact:true}).click();await page.getByRole('heading',{name:'Klasyfikacja końcowa',exact:true}).waitFor();assert.equal(await page.locator('main tbody tr').count(),count);
 assert(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
}
const wykrot=await get('/api/results?event=archive-2022-04-23-wykrot');assert.equal(wykrot.rows.length,45);assert.equal(wykrot.rows.filter(x=>x.round_key==='overall'&&x.placing===1&&x.weight_g===2060).length,1);assert.equal(wykrot.rows.filter(x=>x.round_key==='overall'&&x.placing===null&&x.weight_g===0).length,1);
const serock=await get('/api/results?event=archive-2023-06-25-serock');assert.equal(serock.rows.length,66);assert(serock.rows.every(x=>x.weight_g===null));assert.equal(serock.rows.filter(x=>x.round_key==='overall'&&x.placing===1&&x.historical_points===6020).length,1);
for(const [disc,title,id,count] of [['Spławik','Spławikowe zakończenie sezonu – Nieporęt','archive-2010-11-13-nieporet',15],['Spławik','Spławikowe rozpoczęcie sezonu – Nieporęt','archive-2010-04-10-nieporet',19],['Spinning','Spinningowe zakończenie sezonu – Zegrze','archive-2010-11-07-zegrze',23],['Spinning','Spinningowe zawody jesienne II – Serock','archive-2010-10-09-serock',22]]){
 await page.goto(base);await page.getByRole('button',{name:/^Wyniki 2009-\d{4}$/}).click();
 await page.locator('select[name=year]').selectOption('2010');await page.locator('select[name=discipline]').selectOption(disc);
 await page.getByRole('button',{name:title,exact:true}).click();await page.getByRole('heading',{name:'Seniorzy',exact:true}).waitFor();assert.equal(await page.locator('main tbody tr').count(),count);
 const v=await get('/api/results?event='+id);assert.equal(v.rows.length,count);assert(v.rows.every(r=>r.weight_g===null&&r.historical_points!==null));assert(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
}
const z=await get('/api/results?event=archive-2010-11-07-zegrze');assert.equal(z.rows.filter(r=>r.placing===21&&r.historical_points===0).length,10);assert.equal(z.rows.filter(r=>r.placing===9&&r.historical_points===75).length,2);
for(const [disc,title,id,count,heading] of [['Spławik','Spławikowe zawody towarzyskie V – Nieporęt','archive-2010-10-24-nieporet',14,'Seniorzy'],['Spławik','Spławikowy Puchar Wisły','archive-2010-10-17-wisla',19,'Seniorzy'],['Spławik','Złota Łuska Szczęśliwic','archive-2010-09-05-szczesliwice',24,'Seniorzy'],['Spinning','Spinningowe zawody towarzyskie II – Zegrze Rybaki','archive-2010-06-27-zegrze',22,'Seniorzy'],['Spinning','Spinningowe rozpoczęcie sezonu – Zegrze Rybaki','archive-2010-05-08-zegrze',33,'Seniorzy'],['Spinning','Spinningowe Mistrzostwa Koła – Strzyże','archive-2010-06-06-strzyze',87,'Seniorzy'],['Morskie','Morskie Mistrzostwa Koła – Gdańsk (21–22.08.2010)','archive-2010-08-21-gdansk',42,'Klasyfikacja końcowa'],['Podlodowe','Zawody podlodowe – Żwirownia Puchały','archive-2010-12-18-puchaly',16,'Klasyfikacja końcowa']]){
 await page.goto(base);await page.getByRole('button',{name:/^Wyniki 2009-\d{4}$/}).click();
 await page.locator('select[name=year]').selectOption('2010');await page.locator('select[name=discipline]').selectOption(disc);
 await page.getByRole('button',{name:title,exact:true}).click();await page.getByRole('heading',{name:heading,exact:true}).waitFor();assert.equal(await page.locator('main tbody tr').count(),count);
 const v=await get('/api/results?event='+id);assert.equal(v.rows.length,count);assert(v.rows.every(r=>r.weight_g===null&&r.historical_points!==null));assert(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
}
const opening=await get('/api/results?event=archive-2010-05-08-zegrze');assert.equal(opening.rows.filter(r=>r.placing===null&&r.first_name==='Bartłomiej'&&r.last_name==='Majewski').length,1);assert(opening.sections[0].rows.some(r=>r.cells[3]==='DYS'));
const strzyze=await get('/api/results?event=archive-2010-06-06-strzyze');assert.equal(strzyze.rows.filter(r=>r.round_key==='overall').length,29);assert.equal(strzyze.rows.filter(r=>r.round_key==='T1').length,29);assert.equal(strzyze.rows.filter(r=>r.round_key==='T2').length,29);assert(strzyze.rows.some(r=>r.round_key==='overall'&&r.last_name==='Dąbrowski'&&r.historical_points===260));
for(const [year,disc,title,count,heading] of [['2010','Podlodowe','Podlodowe zakończenie sezonu – Puchały',18,'Klasyfikacja końcowa'],['2010','Podlodowe','Podlodowe zawody towarzyskie – Puchały',13,'Klasyfikacja końcowa'],['2010','Podlodowe','Podlodowe Mistrzostwa Koła – jezioro Konik (16–17.01.2010)',16,'Klasyfikacja końcowa'],['2010','Podlodowe','Podlodowe rozpoczęcie sezonu – Szczęśliwice',20,'Klasyfikacja końcowa'],['2010','Spinning','Spinningowe zawody jesienne I – Strzyże',27,'Seniorzy'],['2010','Spinning','I eliminacje Mistrzostw Okręgu – Puchar Prezydenta Legionowa (wyniki Koła 7)',13,'Sektor A – Pogorzelec']]){
 await page.goto(base);await page.getByRole('button',{name:/^Wyniki 2009-\d{4}$/}).click();
 await page.locator('select[name=year]').selectOption(year);await page.locator('select[name=discipline]').selectOption(disc);
 await page.getByRole('button',{name:title,exact:true}).click();await page.getByRole('heading',{name:heading,exact:true}).waitFor();assert.equal(await page.locator('main tbody tr').count(),count);
 assert(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
}
await page.goto(base);await page.getByRole('button',{name:/^Wyniki 2009-\d{4}$/}).click();await page.locator('select[name=year]').selectOption('2009');await page.locator('select[name=discipline]').selectOption('Spinning');await page.getByRole('button',{name:'Spinning – Zegrze Rybaki (opublikowana czołówka)',exact:true}).first().click();await page.getByRole('heading',{name:'Seniorzy',exact:true}).waitFor();assert.equal(await page.locator('main tbody tr').count(),3);
const partial=await get('/api/results?event=archive-2009-11-08-rybaki');assert.equal(partial.rows.length,3);assert(partial.rows.every(r=>r.weight_g===null&&r.historical_points===null));
const gp2010=(await get('/api/gp?year=2010&discipline=Spinning')).archive;assert.equal(gp2010.reduce((n,t)=>n+t.rows.length,0),46);const gp2009=(await get('/api/gp?year=2009&discipline=Spinning')).archive;assert.equal(gp2009.reduce((n,t)=>n+t.rows.length,0),10);
for(const [year,disc,title,id,count,heading] of [['2018','Podlodowe','Podlodowe GPx Okręgu Mazowieckiego – reprezentanci Koła 7','archive-2018-03-04-okreg-podlodowe',18,'Klasyfikacja końcowa – reprezentanci Koła 7'],['2019','Spinning','Spinningowe Mistrzostwa Okręgu Mazowieckiego – reprezentanci Koła 7 (01–02.06.2019)','archive-2019-06-01-okreg-spinning',44,'Seniorzy – klasyfikacja końcowa'],['2023','Spinning teamowy','Teamowe Mistrzostwa Okręgu Mazowieckiego – reprezentanci Koła 7 (06–07.05.2023)','archive-2023-05-06-okreg-team',36,'Klasyfikacja końcowa – wyniki teamów Koła 7']]){
 await page.goto(base);await page.getByRole('button',{name:/^Wyniki 2009-\d{4}$/}).click();
 await page.locator('select[name=year]').selectOption(year);await page.locator('select[name=discipline]').selectOption(disc);
 await page.getByRole('button',{name:title,exact:true}).click();await page.getByRole('heading',{name:heading,exact:true}).waitFor();assert.equal(await page.locator('main tbody tr').count(),count+(id==='archive-2019-06-01-okreg-spinning'?8:id==='archive-2018-03-04-okreg-podlodowe'?6:0));
 const v=await get('/api/results?event='+id);assert.equal(v.rows.length,count);assert(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
 const events=await get('/api/events');assert(!events.find(e=>e.id===id).gp);
}
const ice=await get('/api/results?event=archive-2018-03-04-okreg-podlodowe');assert(ice.rows.some(r=>r.round_key==='overall'&&r.last_name==='Fabisiak'&&r.placing===1&&r.weight_g===2925));
assert.deepEqual(ice.rows.filter(r=>r.round_key==='T1').map(r=>[r.last_name,r.placing,r.sector_points,r.weight_g]),[['Fabisiak',1,1,1395],['Wilk',16,6,715],['Miłoński',24,8,295],['Frąckiewicz',33,11.5,225],['Pykało',39,13,210],['Kozak',40,14,205]]);
assert.deepEqual(ice.rows.filter(r=>r.round_key==='T2').map(r=>[r.last_name,r.placing,r.sector_points,r.weight_g]),[['Fabisiak',1,1,1530],['Miłoński',10,4,635],['Kozak',11,4,420],['Wilk',13,5,615],['Pykało',14,5,350],['Frąckiewicz',24,9,540]]);
assert.match(ice.event.venue,/Brajnickie.*Ciechomickie/);
const ice2018=require('./archive-2018-okreg-podlodowe-season.json');
const iceSeason=await get('/api/results?event='+ice2018.events[0].id);
assert.equal(iceSeason.event.scope,'district');assert.equal(iceSeason.event.gp,0);
assert.equal(iceSeason.rows.length,7);
assert.deepEqual(iceSeason.sections[0].rows.map(r=>r.placing),[1,6]);
const annualJan=iceSeason.rows.find(r=>r.first_name==='Jan'&&r.last_name==='Frąckiewicz');
assert.deepEqual([annualJan.placing,annualJan.source_name,annualJan.weight_g,annualJan.historical_points],[78,'FRONCKIEWICZ Jan',35,86.5]);
assert.deepEqual(ice.rows.filter(r=>r.round_key==='overall'&&r.player_id===annualJan.player_id).map(r=>[r.placing,r.weight_g]),[[28,765]]);
assert(iceSeason.rows.some(r=>r.first_name==='Maciej'&&r.last_name==='Fabisiak'&&r.placing===1&&r.weight_g===4795&&r.historical_points===5));
assert(iceSeason.rows.some(r=>r.last_name==='Czarnocki'&&r.placing===null&&r.weight_g===null&&r.historical_points===91));
for(const [id,sections] of Object.entries(ice2018.teamProjections)){
 const v=await get('/api/results?event='+id);
 assert.deepEqual(v.sections.slice(0,3),sections);
}
const sixmatch14=await get('/api/results?event=archive-2014-04-05-miedzykolowe-splawik');
assert.equal(sixmatch14.event.venue,'Nie podano w relacji Koła');
assert.deepEqual(sixmatch14.rows,[]);
assert.deepEqual(sixmatch14.sections.map(t=>t.rows.length),[6,36]);
assert.deepEqual(sixmatch14.sections[0].rows.map(r=>[r.placing,r.cells[2]]),[[1,'16'],[2,'18'],[3,'18'],[4,'21'],[5,'25'],[6,'26']]);
assert.equal(sixmatch14.sections[1].rows.filter(r=>r.cells[3]==='—').length,4);
assert(sixmatch14.sections.every(t=>t.rows.every(r=>r.player_id===null)));
const wda24club=await get('/api/results?event=archive-2024-11-08-wda-mucha-klub');
const wda24district=await get('/api/results?event=archive-2024-11-08-okreg-mucha');
assert.equal(wda24club.event.venue,'Rzeka Wda');
assert.notEqual(wda24club.event.scope,wda24district.event.scope);
assert.deepEqual(wda24club.sections[0].rows.map(r=>r.cells),[['1','Robert Mularczyk','24'],['2','Jakub Ludwiniak','—'],['3','Uladzimir Leuchyk','—']]);
assert(wda24club.rows.length===3&&wda24club.rows.every(r=>r.player_id&&r.round_key==='overall'&&r.weight_g===null));
const wda25club=await get('/api/results?event=archive-2025-11-08-wda-mucha-klub');
const wda25district=await get('/api/results?event=archive-2025-11-08-okreg-mucha');
assert.equal(wda25club.event.venue,'Rzeka Wda');
assert.notEqual(wda25club.event.scope,wda25district.event.scope);
assert.deepEqual(wda25club.sections[0].rows.map(r=>r.cells),[['1','Robert Mularczyk','—'],['2','Uladzimir Leuchyk','—'],['3','Andrei Anpilau','43'],['4','Marek Krawiecki','—'],['5','Mieszko Łabędziewski','—']]);
assert(wda25club.rows.length===5&&wda25club.rows.every(r=>r.player_id&&r.round_key==='overall'&&r.weight_g===null));
for(const [v,rounds,name,points,pdf] of [
 [san24Completed,4,'Jakub Ludwiniak','23 170',7974],
 [wda24club,2,'Robert Mularczyk','27060',8246],
 [wda25club,2,'Robert Mularczyk','14160',8832],
 [await get('/api/results?event=archive-2023-10-15-lupawa-mucha-gpx-k7'),2,'Jakub Ludwiniak','12 780',7520]
]){
 const [final,...tours]=v.linked_score_sections;
 assert.equal(tours.length,rounds);
 assert.deepEqual(final.rows.map(r=>r.cells.slice(0,2)),v.sections[0].rows.map(r=>r.cells.slice(0,2)));
 assert.equal(final.rows.find(r=>r.cells[1]===name).cells[2],points);
 assert(v.evidence.some(x=>x.url==='https://ompzw.pl/files/filesfile/1/file-'+pdf+'.pdf'));
 assert(tours.every(t=>t.headers.includes('Miejsce w sektorze')&&t.rows.some(r=>r.cells[0]===name)));
 assert(v.rows.every(r=>r.round_key==='overall'&&r.weight_g===null));
}

const spin=await get('/api/results?event=archive-2019-06-01-okreg-spinning');assert(spin.rows.every(r=>r.weight_g===null));assert(spin.rows.some(r=>r.round_key==='overall'&&r.last_name==='Brych'&&r.placing===2&&r.historical_points===1960));assert(spin.rows.some(r=>r.round_key==='T2'&&r.last_name==='Kozak'&&r.historical_points===null));
assert.deepEqual(spin.sections.slice(0,4).map(t=>t.rows.map(r=>r.cells.slice(2,4))),[[['9 400','145,0'],['6 520','169,0']],[['4 840','25,0'],['2 220','55,0']],[['1 980','62,0'],['2 220','76,0']],[['2 340','44,0'],['2 320','52,0']]]);
const zegrze17=await get('/api/results?event=archive-2017-06-03-zegrze-okreg-spinning-mo');
const z17=zegrze17.linked_score_sections;
assert.deepEqual(z17.map(t=>t.rows.length),[1,8,1,9,9,9]);
assert.deepEqual(z17[0].rows[0].cells,['2','Koło nr 7 Warszawa Ochota','6030','140,0']);
assert.deepEqual(z17[1].rows.find(r=>r.cells[1]==='Jan Frąckiewicz').cells,['3','Jan Frąckiewicz','28,4','1650','18']);
assert.deepEqual(z17[2].rows[0].cells,['3','Eryk Szmel','22,5','680','8']);
assert.deepEqual(z17[5].rows.find(r=>r.cells[1]==='Sylwia Murasicka').cells,['—','Sylwia Murasicka','Seniorzy','—','—','46,0']);
assert(z17.slice(3).every(t=>t.rows.every(r=>r.placing===null)));
assert(zegrze17.rows.length===2&&zegrze17.rows.every(r=>r.round_key==='overall'));
assert(zegrze17.evidence.some(x=>x.url==='https://ompzw.pl/files/filesfile/1/file-3818.pdf'));
const spin2019gp=await get('/api/results?event=archive-2019-okreg-spinning-gpx');
assert.equal(spin2019gp.event.source_url,'https://ompzw.pl/files/filesfile/1/file-5235.pdf');
assert.equal(spin2019gp.sections[0].rows.length,14);
assert.deepEqual(spin2019gp.sections[0].rows.slice(1,3).map(r=>r.cells.slice(2)),[['16 880','231,0','7'],['14 850','254,0','12']]);
assert.deepEqual(spin2019gp.club7_rows[0],[1,2]);
const duospin2019=await get('/api/results?event=archive-2019-okreg-spinning-dwuletnia');
assert.equal(duospin2019.event.source_url,'https://ompzw.pl/files/filesfile/1/file-5234.pdf');
assert.equal(duospin2019.rows.find(r=>r.last_name==='Sobczak').historical_points,10100);
assert.equal(spin2019gp.rows.find(r=>r.last_name==='Dąbrowski').historical_points,6180);
const oct2018=await get('/api/results?event=archive-2018-10-13-zegrze-okreg-spinning-gpx');
assert.deepEqual(oct2018.rows.filter(r=>r.round_key==='overall').map(r=>r.placing).sort((a,b)=>a-b),[1,4,34,39,49,52]);
assert.deepEqual(oct2018.rows.filter(r=>['Szmel','Wilkowski'].includes(r.last_name)).map(r=>[r.round_key,r.placing]).sort((a,b)=>a[1]-b[1]),[['T1',1],['T1',6]]);
assert(oct2018.rows.some(r=>r.round_key==='overall'&&r.last_name==='Mazurek'&&r.source_name==='Karol Mazurek'&&r.point_label==='Punkty'&&r.historical_points===3100));
const sept2018=await get('/api/results?event=archive-2018-09-22-warszawa-okreg-spinning-gpx');
assert.equal(sept2018.event.scope,'district');assert.equal(sept2018.rows.length,9);assert(sept2018.rows.every(x=>x.placing===null&&x.round_key==='T1'&&x.weight_g===null));
assert.deepEqual(sept2018.sections[0].rows.map(x=>x.placing),[1,5]);
const jun2018=await get('/api/results?event=archive-2018-06-02-zegrze-okreg-spinning-mo');
assert.deepEqual(jun2018.sections.slice(0,5).map(t=>t.rows.map(r=>r.placing)),[[3,7],[2,9],[3,10],[3,9],[3,11]]);
for(const [id,ranks] of [
 ['archive-2018-09-28-national-spinning-mp-zegrze',[15,5,49,36]],
 ['archive-2019-06-14-national-dragon-martwa-wisla',[25,27,27]],
 ['archive-2019-09-06-national-kongera-mysliborz',[51,56,38]],
 ['archive-2019-10-11-national-sandacz-turawy',[39,25,null]],
 ['archive-2019-09-19-national-spinning-mp-sulejow',[22,12,null,5]],
]){
 const v=await get('/api/results?event='+id);
 assert.equal(v.rows.length,ranks.length*2);
 assert.deepEqual(v.sections.map(t=>t.rows.map(r=>r.placing)),ranks.map(r=>[r,r]));
 assert(v.rows.every(r=>r.weight_g===null&&['Dąbrowski','Sobczak'].includes(r.last_name)));
 for(const t of v.sections.filter(t=>t.rows[0].placing===null))assert(t.rows.every(r=>r.cells[0]==='NK'));
}
for(const [id,ranks,sectors] of [
 ['archive-2018-national-spinning-team-gpp-roczna',[34],['340']],
 ['archive-2019-national-spinning-team-gpp-roczna',[38],['299']],
 ['archive-2019-national-spinning-team-gpp-dwuletnia',[32],['639']],
 ['archive-2018-06-22-national-gpp-orzysz',[34,12,56],['68','12','56']],
 ['archive-2018-07-07-national-gpp-martwa-wisla',[24,25,31],['56','25','31']],
 ['archive-2018-09-14-national-gpp-sandacz-turawy',[null,null,null],['126','63','63']],
]){
 const v=await get('/api/results?event='+id);
 assert.equal(v.rows.length,ranks.length*2);
 assert.deepEqual(v.sections.map(t=>t.rows.map(r=>r.placing)),ranks.map(r=>[r,r]));
 assert.deepEqual(v.sections.map(t=>t.rows.map(r=>r.cells[5])),sectors.map(r=>[r,r]));
 assert(v.rows.every(r=>r.weight_g===null&&['Dąbrowski','Sobczak'].includes(r.last_name)));
 for(const t of v.sections.filter(t=>t.rows[0].placing===null))assert(t.rows.every(r=>r.cells[0]==='NK'&&r.cells[6]===''));
}
for(const [id,counts] of [
 ['archive-2018-06-22-national-gpp-orzysz',[4,2]],
 ['archive-2018-07-07-national-gpp-martwa-wisla',[12,10]],
 ['archive-2018-09-14-national-gpp-sandacz-turawy',[0,0]],
 ['archive-2018-09-28-national-spinning-mp-zegrze',[13,9,10]],
 ['archive-2019-06-14-national-dragon-martwa-wisla',[9,12]],
 ['archive-2019-09-06-national-kongera-mysliborz',[2,3]],
 ['archive-2019-10-11-national-sandacz-turawy',[1,0]],
 ['archive-2019-09-19-national-spinning-mp-sulejow',[3,0,6]],
]){
 const v=await get('/api/results?event='+id), sums=[counts.reduce((sum,n)=>sum+n,0),...counts];
 assert.equal(v.sections.length,sums.length);
 v.sections.forEach((s,j)=>{
  const i=s.headers.indexOf('Ryby [szt.]');
  assert(i>=0);
  assert.deepEqual(s.rows.map(r=>r.cells[i]),[String(sums[j]),String(sums[j])]);
 });
}
{ const cup=await get('/api/results?event=archive-2024-11-10-national-spinning-puchar-zegrze');
 assert.equal(cup.event.scope,'national');
 assert.equal(cup.sections[0].rows.length,32);
 assert.deepEqual(cup.club7_rows,[[2],[]]);
 assert.deepEqual(cup.sections[0].rows.slice(-5).map(r=>r.placing),[28,28,28,28,28]);
 assert.deepEqual(cup.rows.map(r=>r.placing).sort((a,b)=>a-b),[3,3,4,14,14]);
 assert(cup.rows.every(r=>r.weight_g===null)); }
{ const c=await get('/api/results?event=archive-2019-05-11-okreg-splawik-puchar-prezesa-zo-halinow');
 assert.equal(c.event.scope,'district');
 assert.equal(c.sections[0].rows.length,27);
 assert.deepEqual(c.club7_rows,[[14],[0]]);
 assert.deepEqual(c.sections[0].rows.slice(-3).map(r=>r.placing),[25,25,25]);
 assert.deepEqual(c.rows.map(r=>[r.first_name,r.last_name,r.placing,r.weight_g]),[['Jerzy','Adamkiewicz',15,1525]]); }
{ const season=await get('/api/results?event=archive-2021-okreg-spinning-gpx-sezon');
 assert.equal(season.event.scope,'district');
 assert.deepEqual(season.sections[1].rows.map(r=>r.cells[0]),['1','2','25','83','90','NK']);
 assert.equal(season.sections[0].rows[0].placing,8);
 assert(season.rows.every(r=>r.player_id&&r.weight_g===null));
 const duo=await get('/api/results?event=archive-2021-okreg-spinning-dwuletnia-2019-2021');
 assert.equal(duo.event.scope,'district');
 assert.deepEqual(duo.sections[0].rows.map(r=>r.placing),[2,6,39,44,51,60,67,86,92]);
 assert(duo.rows.every(r=>r.player_id&&r.weight_g===null));
 const nextDuo=await get('/api/results?event=archive-2022-okreg-spinning-dwuletnia-2021-2022');
 assert.equal(nextDuo.event.scope,'district');
 assert.deepEqual(nextDuo.sections[0].rows.map(r=>r.placing),[1,8,21,36,37,46,57,66]);
 assert(nextDuo.rows.every(r=>r.player_id&&r.weight_g===null));
 assert.deepEqual(nextDuo.sections[0].rows[0].cells,['1','Paweł Kucharczuk','Koło 7 II','8 250','49,0','60,0']);
 assert.equal(nextDuo.evidence[0].url,'https://ompzw.pl/files/filesfile/1/file-6850.pdf');
 assert.equal(nextDuo.fit_result_tables,true);
 for(const [id,n,zero,score,url] of [
 ['archive-2023-okreg-spinning-team-roczna',10,66,36150,'file-7536.pdf'],
 ['archive-2024-okreg-spinning-team-roczna',12,null,34900,'file-8223.pdf'],
 ['archive-2024-okreg-spinning-team-dwuletnia-2023-2024',14,99,71050,'file-8230.pdf']]){
  const d=await get('/api/results?event='+id);
  assert.equal(d.event.scope,'district');
  assert.equal(d.sections.length,zero?2:1);
  if(zero)assert.equal(d.sections[0].rows[0].placing,zero);
  assert.equal(d.sections.at(-1).rows.length,n);
  assert.equal(d.rows.length,n);
  assert(d.rows.every(r=>r.player_id&&r.weight_g===null));
  assert.deepEqual(d.rows.filter(r=>r.placing===1).map(r=>[r.last_name,r.historical_points]).sort(),[['Dąbrowski',score],['Sobczak',score]]);
  assert(d.evidence[0].url.endsWith(url));
  assert.equal(d.fit_result_tables,true);
 }


}
{ const l=await get('/api/results?event=archive-2016-10-21-okreg-mucha-iii-gpx-san');
 assert.equal(l.event.event_date,'2016-10-21');
 assert.deepEqual(l.sections.map(s=>s.rows.map(r=>r.cells)),[[['1','Jakub Ludwiniak']]]);
 assert(l.sections[0].rows[0].player_id);
}
{ const l=await get('/api/results?event=archive-2017-09-08-okreg-mucha-ii-gpx-lupawa');
 assert.equal(l.event.event_date,'2017-09-08');
 assert.deepEqual(l.sections.map(s=>s.rows.map(r=>r.cells)),[[['2','Robert Mularczyk'],['3','Jakub Ludwiniak']]]);
 assert(l.sections[0].rows.every(r=>r.player_id));
}
{ const c=await get('/api/results?event=archive-2023-11-11-miedzykolowe-spinning-puchar-zegrze');
 assert.equal(c.sections[0].rows.length,42);
 assert.equal(c.fit_result_tables,true);
 assert.equal(c.sections[0].rows[5].placing,6);
 assert(c.sections[0].rows[5].cells[2].includes('Dąbowski Adam'));
 assert.deepEqual(c.rows.map(r=>r.last_name).sort(),['Sobczak','Woźniak']); }
for(const [id,final,rounds] of [
 ['archive-2021-05-22-national-spinning-gpp',6,[[5,4780],[19,3000]]],
 ['archive-2021-06-25-national-spinning-gpp',15,[[27,800],[8,3850]]],
 ['archive-2021-09-03-national-spinning-gpp',2,[[6,5750],[2,6330]]],
 ['archive-2021-09-16-national-spinning-mp',46,[[13,3800],[null,0],[36,1500]]],
 ['archive-2022-05-13-national-spinning-gpp',13,[[20,4150],[15,4400]]],
 ['archive-2022-10-13-national-spinning-mp',8,[[1,13080],[14,4270],[34,2350]]],
]){
 const v=await get('/api/results?event='+id);
 const orig=require('./archive-national.json').events.find(e=>e.id===id);
 assert.deepEqual(v.sections[0].rows.map(r=>r.cells),orig.sections[0].rows.map(r=>r.cells));
 assert.deepEqual(v.rows.filter(r=>r.round_key==='overall').map(r=>r.placing),[final,final]);
 for(const [i,[rank,points]] of rounds.entries()){
  const t=v.sections[i+1];
  assert.equal(t.headers[0],'Miejsce');
  assert.deepEqual(t.rows.map(r=>r.cells.slice(1)),orig.sections[i+1].rows.map(r=>r.cells));
  assert.deepEqual(t.rows.map(r=>[r.placing,r.cells[0]]),[[rank,rank===null?'NK':String(rank)],[rank,rank===null?'NK':String(rank)]]);
  assert.deepEqual(v.rows.filter(r=>r.round_key==='T'+(i+1)).map(r=>[r.placing,r.historical_points,r.weight_g]),[[rank,points,null],[rank,points,null]]);
 }
}
for(const [id,final,rounds] of [
 ['archive-2023-06-15-national-spinning-mp',[37,40],[[71,48],[12,49],[33,22]]],
 ['archive-2023-09-01-national-spinning-gpp',[22,59],[[29,59],[21,59]]],
 ['archive-2023-09-15-national-spinning-gpp',[46,55],[[38,47],[45,52]]],
 ['archive-2023-10-13-national-spinning-gpp',[3,54],[[10,54],[3,43]]],
]){
 const v=await get('/api/results?event='+id), orig=require('./archive-national.json').events.find(e=>e.id===id);
 assert.deepEqual(v.sections[0].rows.map(r=>r.cells),orig.sections[0].rows.map(r=>r.cells));
 assert.deepEqual(v.sections[0].rows.map(r=>r.placing),final.flatMap(r=>[r,r]));
 for(const [i,ranks] of rounds.entries()){
  const t=v.sections[i+1];
  assert.deepEqual(t.headers,['Miejsce',...orig.sections[i+1].headers]);
  assert.deepEqual(t.rows.map(r=>r.cells.slice(1)),orig.sections[i+1].rows.map(r=>r.cells));
  assert.deepEqual(t.rows.map(r=>r.placing),ranks.flatMap(r=>[r,r]));
  assert.deepEqual(t.rows.map(r=>r.cells[0]),ranks.flatMap(r=>[String(r),String(r)]));
 }
}
const spinSeason2010=await get('/api/results?event=archive-2010-national-spinning-gpp-roczna');
assert.deepEqual(spinSeason2010.rows.map(r=>[r.last_name,r.placing,r.historical_points,r.weight_g]),[['Sobczak',56,112,null],['Tyszkiewicz',87,56,null]]);
assert.deepEqual(spinSeason2010.sections[0].rows[0].cells.slice(-2),['116','659']);
assert.equal(spinSeason2010.sections[0].rows[0].placing,28);
assert.equal(spinSeason2010.fit_result_tables,true);
const wisla11=await get('/api/results?event=archive-2011-06-11-national-spinning-gpp-dolna-wisla');
assert.deepEqual([wisla11.event.event_date,wisla11.event.scope,wisla11.event.venue],['2011-06-11','national','Wisła – Grudziądz i Jezioro Wieczno – Ryńsk']);
assert.deepEqual(wisla11.rows.filter(r=>r.last_name==='Frąckiewicz').map(r=>[r.round_key,r.placing,r.historical_points,r.weight_g]),[['overall',14,3350,null],['T1',6,2290,null],['T2',25,1060,null]]);
assert(wisla11.rows.filter(r=>r.last_name==='Sobczak').every(r=>r.placing===null&&r.historical_points===null));
assert.deepEqual(wisla11.sections.slice(0,3).map(s=>s.rows[0].placing),[28,24,30]);
assert.deepEqual(wisla11.sections.slice(4).map(s=>s.headers[0]),['Miejsce w sektorze','Miejsce w sektorze']);
const san17=await get('/api/results?event=archive-2017-04-28-national-spinning-gpp-san');
assert.equal(san17.sections[0].rows[0].placing,12);
assert(san17.rows.some(r=>r.last_name==='Sobczak'&&r.round_key==='overall'&&r.placing===6&&r.historical_points===8050));
assert(san17.rows.some(r=>r.last_name==='Kucharczuk'&&r.round_key==='T1'&&r.placing===null&&r.historical_points===0));
const nogat17=await get('/api/results?event=archive-2017-05-12-national-spinning-gpp-nogat');
assert.equal(nogat17.sections[0].rows[0].placing,29);
assert.deepEqual(nogat17.rows.filter(r=>r.round_key==='T1').map(r=>[r.last_name,r.placing,r.historical_points]),[['Kucharczuk',68,310],['Sobczak',73,280]]);
assert.deepEqual(nogat17.sections[2].rows.map(r=>r.cells),[['34','WKS Siódemka Warszawa Ochota','590','71','24,0']]);
assert.deepEqual(nogat17.sections[4].rows.map(r=>[r.cells[6],...r.cells.slice(-2)]),[['3','92','6'],['2','19','18']]);
const nogat17Final=nogat17.sections.find(t=>t.rows[0].player_id&&t.label.startsWith('Klasyfikacja końcowa'));
assert.deepEqual(nogat17Final.rows.map(r=>[r.placing,r.cells[nogat17Final.headers.indexOf('Ryby [szt.]')]]),[[38,'5'],[90,'5']]);

assert.deepEqual(san17.sections[4].headers.slice(-2),['Numer startowy','Numer stanowiska']);
const spinByYear=[...require('./archive-national-spinning-2016.json').events,...require('./archive-national-spinning-2017.json').events].filter(e=>e.sections.some(s=>s.rows.some(r=>r.round_key==='T1')));
let roundNumberPairs=0;
for(const e of spinByYear){
 const v=await get('/api/results?event='+e.id);
 assert.equal(v.fit_result_tables,true);
 for(const section of v.sections.filter(t=>t.headers[0]==='Miejsce w turze')){
  assert.match(section.headers.at(-1),/^Numer (łodzi|stanowiska)$/);
  assert(section.rows.every(r=>r.cells.slice(-2).every(n=>/^\d+$/.test(n))));
  roundNumberPairs+=section.rows.length;
 }
}
assert.equal(roundNumberPairs,37);
const mp2017=await get('/api/results?event=archive-2017-10-05-national-spinning-mp-sulejowski');
assert.equal(mp2017.rows.length,8);
assert(mp2017.rows.some(r=>r.last_name==='Kucharczuk'&&r.round_key==='overall'&&r.placing===86&&r.historical_points===1360));
const annual2017=await get('/api/results?event=archive-2017-national-spinning-gpp-roczna');
assert.equal(annual2017.sections[0].rows[0].placing,30);
assert.deepEqual(annual2017.sections[1].rows.map(r=>r.placing),[24,85]);
for(const [id,ranks] of [
 ['archive-2016-05-13-national-spinning-gpp-san',[74,60,null]],
 ['archive-2016-07-01-national-spinning-gpp-tresta',[35,51,24]],
 ['archive-2016-08-05-national-spinning-gpp-olsztyn',[54,66,37]],
 ['archive-2016-08-19-national-spinning-gpp-gorzow',[20,32,21]],
 ['archive-2016-09-23-national-spinning-gpp-nogat',[55,60,40]],
 ['archive-2016-10-13-national-spinning-mp-zegrze',[73,104,24,73]],
 ['archive-2016-national-spinning-gpp-roczna',[57]],
]){
 const v=await get('/api/results?event='+id);
 assert.equal(v.rows.length,ranks.length);
 assert.deepEqual(v.sections.map(t=>t.rows[0].placing),ranks);
 assert(v.rows.every(r=>r.weight_g===null&&r.first_name==='Daniel'&&r.last_name==='Sobczak'));
}
for(const [id,ranks,points] of [
 ['archive-2015-05-08-national-spinning-gpp',[null,23],[null,4900]],
 ['archive-2015-06-20-national-spinning-gpp',[60,43],[1310,1930]],
 ['archive-2015-07-03-national-spinning-gpp',[36,56],[290,290]],
 ['archive-2015-08-08-national-spinning-gpp',[null,null],[null,null]],
 ['archive-2015-09-04-national-spinning-gpp',[57,20],[900,1040]],
 ['archive-2015-10-01-national-spinning-mp',[null,99,104],[0,150,110]],
]){
 const v=await get('/api/results?event='+id), old=require('./archive-national.json').events.find(e=>e.id===id);
 const fishCounts={
  'archive-2015-05-08-national-spinning-gpp':['—','—','7'],
  'archive-2015-06-20-national-spinning-gpp':[28,13,15],
  'archive-2015-07-03-national-spinning-gpp':[2,1,1],
  'archive-2015-09-04-national-spinning-gpp':[5,1,4],
  'archive-2015-10-01-national-spinning-mp':[2,0,1,1],
 }[id];
 if(fishCounts){
  assert(v.sections.every(t=>t.headers.at(-1)==='Ryby [szt.]'));
  assert.deepEqual(v.sections.map(t=>t.rows[0].cells.at(-1)),fishCounts.map(String));
 }
 assert.deepEqual(v.sections[0].rows.map(r=>[fishCounts?r.cells.slice(0,-1):r.cells,r.placing]),old.sections[0].rows.map(r=>[r.cells,r.placing]));
 for(const [j,rank] of ranks.entries()){
  const t=v.sections[j+1], r=v.rows.find(r=>r.round_key==='T'+(j+1));
  assert.deepEqual(t.headers.slice(0,6),['Miejsce w turze','Zawodnik','Sektor','Punkty za ryby','Punkty sektorowe','Najdłuższa ryba [cm]']);
  const oldCells=[...old.sections[j+1].rows[0].cells];oldCells[1]=oldCells[1][0];
  assert.deepEqual(t.rows.map(r=>r.cells.slice(0,6)),[[rank===null?'NK':String(rank),...oldCells]]);
  assert.equal(t.headers[6],'Numer startowy');assert.match(t.rows[0].cells[6],/^\d+$/);
  assert.deepEqual([r.placing,r.historical_points,r.weight_g],[rank,points[j],null]);
 }
}
const dadajCatch2014=await get('/api/results?event=archive-2014-06-20-national-spinning-gpp-dadaj');
const dadajFinal2014=dadajCatch2014.sections.find(t=>t.label==='Klasyfikacja końcowa – wyniki Koła nr 7');
assert.deepEqual(dadajFinal2014.rows.map(r=>[r.placing,r.cells[dadajFinal2014.headers.indexOf('Ryby [szt.]')]]),[[5,'14'],[25,'8']]);
for(const [id,expected] of [
 ['archive-2015-05-29-national-spinning-elim-elblaga',[[12,'11'],[33,'9'],[58,'']]],
 ['archive-2014-08-16-national-spinning-gpp-slawa',[[58,'2'],[91,'']]],
 ['archive-2014-08-08-national-spinning-klubowe-mp-grudziadz',[[22,'10'],[38,'10'],[40,'7']]],
 ['archive-2015-05-15-national-spinning-elim-lajkonika',[[13,'2'],[null,''],[null,'']]],
 ['archive-2014-05-09-national-spinning-gpp-san',[[82,'3'],[94,'']]],
 ['archive-2014-07-04-national-spinning-gpp-mietkow',[[61,''],[96,'10']]],
 ['archive-2014-09-26-national-spinning-mp-przeczyce-paprocany-dzieckowice',[[77,'22'],[131,'']]],
]){
 const v=await get('/api/results?event='+id);
 const t=v.sections.find(t=>t.label.startsWith('Klasyfikacja końcowa – wyniki'));
 assert.deepEqual(t.rows.map(r=>[r.placing,r.cells[t.headers.indexOf('Ryby [szt.]')]]),expected);
}
for(const [id,final,round1,round2,individual] of [
 ['archive-2013-05-11-national-spinning-gpp-olsztyn',['27','1 130','130,0'],['—','1 000','57,0'],['—','130','73,0'],30],
 ['archive-2013-06-08-national-spinning-gpp-turawa',['NK','—','192,0'],['NK','—','96,0'],['—','—','96,0'],null],
 ['archive-2013-08-17-national-spinning-gpp-slubice',['38','1 500','156,0'],['—','1 210','65,0'],['—','290','91,0'],88],
 ['archive-2013-09-21-national-spinning-gpp-uraz',['25','960','106,0'],['—','70','86,0'],['—','890','20,0'],55],
]){
 const v=await get('/api/results?event='+id);
 assert.equal(v.fit_result_tables,true);
 assert.equal(v.fit_compact_tables,true);
 const team=v.sections.filter(t=>t.rows[0].player_id===null);
 assert.deepEqual(team.map(t=>[0,2,3].map(i=>t.rows[0].cells[i])),[final,round1,round2]);
 assert(team.every((t,i)=>t.rows[0].cells[1]==='Okręg Mazowiecki II'&&(i===1&&id.endsWith('gpp-turawa')?t.source_url.includes('sandacz-turawy-i-turapdf'):t.source_url.endsWith('#page=7'))));
 if(id.endsWith('gpp-turawa')){
  const p1=v.sections.find(t=>t.label==='Tura 1 – wynik zawodnika Koła nr 7');
  const p2=v.sections.find(t=>t.label==='Tura 2 – wynik zawodnika Koła nr 7');
  assert.deepEqual(p1.headers.slice(-2),['Numer startowy','Numer łodzi']);
  assert.deepEqual(p1.rows[0].cells.slice(-2),['9','36']);
  assert.equal(p2.headers.includes('Numer łodzi'),false);
  assert(v.rows.find(r=>r.round_key==='T1').historical_note.includes('Numer startowy 9'));
 }
 assert.equal(v.rows.find(r=>r.round_key==='overall').placing,individual);
}
for(const [id,names] of Object.entries({
 "archive-2016-05-13-national-spinning-gpp-san": {
  "Daniel Sobczak": 5
 },
 "archive-2016-07-01-national-spinning-gpp-tresta": {
  "Daniel Sobczak": 7
 },
 "archive-2016-08-05-national-spinning-gpp-olsztyn": {
  "Daniel Sobczak": 22
 },
 "archive-2016-08-19-national-spinning-gpp-gorzow": {
  "Daniel Sobczak": 10
 },
 "archive-2016-09-23-national-spinning-gpp-nogat": {
  "Daniel Sobczak": 12
 },
 "archive-2016-10-13-national-spinning-mp-zegrze": {
  "Daniel Sobczak": 20
 },
 "archive-2017-04-28-national-spinning-gpp-san": {
  "Daniel Sobczak": 13,
  "Paweł Kucharczuk": 4
 },
 "archive-2017-06-23-national-spinning-gpp-orzysz": {
  "Daniel Sobczak": 15
 },
 "archive-2017-07-14-national-spinning-gpp-zabkowice": {
  "Daniel Sobczak": 18,
  "Paweł Kucharczuk": 19
 },
 "archive-2017-09-15-national-spinning-gpp-barlinek": {
  "Daniel Sobczak": 16,
  "Paweł Kucharczuk": 18
 },
 "archive-2017-10-05-national-spinning-mp-sulejowski": {
  "Daniel Sobczak": 17,
  "Paweł Kucharczuk": 8
 }
})){
 const result=await get('/api/results?event='+id);
 const final=result.sections.find(t=>t.rows.some(r=>r.player_id&&r.cells[1] in names)&&!t.label.toLowerCase().includes('tura'));
 assert(final,id);
 const count=final.headers.indexOf('Ryby [szt.]');
 assert(count>=0,id);
 for(const [name,n] of Object.entries(names))assert.equal(final.rows.find(r=>r.cells[1]===name).cells[count],String(n),id+' '+name);
}
const earlySpin=source.events.filter(e=>e.id.startsWith('archive-2014-')||e.id.startsWith('archive-2015-')).filter(e=>e.id.includes('national-spinning')&&e.sections.some(s=>s.headers.includes('Numer startowy'))&&e.id!=='archive-2014-09-05-zegrze-national-spinning-gpp');
assert.equal(earlySpin.length,17);
let earlyBib=0,earlyPositions=0;
for(const e of earlySpin){
 const payload=await get('/api/results?event='+e.id);assert.equal(payload.fit_result_tables,true);
 for(const section of payload.sections.filter(t=>t.headers[0]==='Miejsce w turze')){
  const i=section.headers.indexOf('Numer startowy');assert(i>0);
  assert(section.rows.every(r=>/^\d+$/.test(r.cells[i])));
  earlyBib+=section.rows.length;
  if(section.headers.length>i+1){
   assert.match(section.headers[i+1],/^Numer (łodzi|podsektora)$/);
   earlyPositions+=section.rows.filter(r=>/^\d+$/.test(r.cells[i+1])).length;
  }
 }
}
assert.deepEqual([earlyBib,earlyPositions],[66,53]);
const grudz14=await get('/api/results?event=archive-2014-08-08-national-spinning-klubowe-mp-grudziadz');
assert(grudz14.sections.filter(t=>t.headers[0]==='Miejsce w turze').every(t=>t.headers.at(-1)==='Numer startowy'));
const team23=await get('/api/results?event=archive-2023-05-06-okreg-team');assert.equal(team23.rows.filter(r=>r.round_key==='overall'&&r.placing===1&&r.historical_points===14670).length,2);assert(team23.rows.every(r=>r.weight_g===null));assert.equal(team23.rows.filter(r=>r.round_key==='overall'&&r.placing===48&&r.historical_points===0).length,2);
for(const [year,title,id,count] of [['2023','II Zawody Spinningowe Teamów GPx Okręgu – reprezentanci Koła 7 (28–29.10.2023)','archive-2023-10-28-okreg-team',24],['2024','I Zawody Spinningowe Teamów GPx Okręgu – reprezentanci Koła 7 (28–29.09.2024)','archive-2024-09-28-okreg-team',30],['2024','II Zawody Spinningowe Teamów GPx Okręgu – reprezentanci Koła 7 (26–27.10.2024)','archive-2024-10-26-okreg-team',30],['2025','I Zawody Spinningowe Teamów GPx Okręgu – reprezentanci Koła 7 (27–28.09.2025)','archive-2025-09-27-okreg-team',24],['2025','II Zawody Spinningowe Teamów GPx Okręgu – reprezentanci Koła 7 (25–26.10.2025)','archive-2025-10-25-okreg-team',24]]){
 await page.goto(base);await page.getByRole('button',{name:/^Wyniki 2009-\d{4}$/}).click();
 await page.locator('select[name=year]').selectOption(year);await page.locator('select[name=discipline]').selectOption('Spinning teamowy');
 await page.getByRole('button',{name:title,exact:true}).click();await page.getByRole('heading',{name:'Klasyfikacja końcowa – wyniki teamów Koła 7',exact:true}).waitFor();assert.equal(await page.locator('main tbody tr').count(),count+6);
 const v=await get('/api/results?event='+id);assert.equal(v.rows.length,count+6);assert(v.rows.every(r=>r.weight_g===null));assert.equal(v.rows.filter(r=>r.round_key==='overall').length,count/3+2);assert(!(await get('/api/events')).find(e=>e.id===id).gp);assert(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
}
const last25=await get('/api/results?event=archive-2025-10-25-okreg-team');assert.equal(last25.rows.filter(r=>r.round_key==='overall'&&r.placing===40&&r.historical_points===0).length,4);assert(last25.sections[0].rows.some(r=>r.cells[0]==='43'&&r.cells[1]==='40'));
for(const [year,disc,title,id,count,heading] of [['2022','Spinning','II Eliminacyjne Zawody Spinningowe Okręgu – reprezentanci Koła 7','archive-2022-10-29-okreg-spinning',8,'Klasyfikacja indywidualna seniorów – reprezentanci Koła 7'],['2024','Spinning teamowy','Teamowe Mistrzostwa Okręgu Mazowieckiego – reprezentanci Koła 7 (04–05.05.2024)','archive-2024-05-04-okreg-team',30,'Klasyfikacja końcowa – wyniki teamów Koła 7']]){
 await page.goto(base);await page.getByRole('button',{name:/^Wyniki 2009-\d{4}$/}).click();
 await page.locator('select[name=year]').selectOption(year);await page.locator('select[name=discipline]').selectOption(disc);
 await page.getByRole('button',{name:title,exact:true}).click();await page.getByRole('heading',{name:heading,exact:true}).waitFor();assert.equal(await page.locator('main tbody tr').count(),count+(id==='archive-2022-10-29-okreg-spinning'?2:6));
 const v=await get('/api/results?event='+id);assert.equal(v.rows.length,count+(id==='archive-2024-05-04-okreg-team'?6:0));assert(v.rows.every(r=>r.weight_g===null));assert(!(await get('/api/events')).find(e=>e.id===id).gp);assert(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
}
const wksEvents={...require('./archive-2023-2025-wks-team.json').events,...require('./archive-2026-wks-team.json').events};
for(const [id,spec] of Object.entries(wksEvents)){
 const data=await get('/api/results?event='+id);
 const found=data.sections.filter(s=>s.label.startsWith('WKS Siódemka –'));
 assert.equal(found.length,3,id);
 for(const [index,round] of ['overall','T1','T2'].entries()){
  const [place,fish,sector,max,file,page]=spec[round];
  assert.deepEqual(found[index].rows.map(r=>[r.placing,r.cells[2],r.cells[4]]),spec.crew.map(name=>[place,name,max]),id+' '+round);
  const filtered=data.rows.filter(r=>r.round_key===round&&spec.crew.includes(r.first_name+' '+r.last_name));
  assert.equal(filtered.length,2,id+' '+round);
  assert(filtered.every(r=>r.placing===place&&r.weight_g===null&&r.historical_points===fish&&r.sector_points===sector&&r.historical_note.includes((typeof file==='number'?'file-'+file+'.pdf':file)+'#page='+page)),id+' '+round);
 }
}
const indiv22=await get('/api/results?event=archive-2022-10-29-okreg-spinning');assert(indiv22.rows.some(r=>r.last_name==='Dąbrowski'&&r.placing===3&&r.historical_points===4390));assert(indiv22.rows.some(r=>r.last_name==='Skwarski'&&r.placing===37&&r.historical_points===1440));
const teamMay24=await get('/api/results?event=archive-2024-05-04-okreg-team');assert.equal(teamMay24.rows.filter(r=>r.round_key==='overall'&&r.placing===1&&r.historical_points===11570).length,2);assert(teamMay24.sections[2].rows.some(r=>r.cells.includes('90,1')));
const gp13Specs=[['Spławik',40],['Spinning',53],['Podlodowe',29],['Gruntowe',42],['Mucha',5]];
for(const [disc,count] of gp13Specs){const a=(await get('/api/gp?year=2013&discipline='+encodeURIComponent(disc))).archive;assert.equal(a.reduce((n,t)=>n+t.rows.length,0),count);assert(a.every(t=>t.rows.every(r=>r.player_id)));}
const gp13=(await get('/api/gp?year=2013&discipline=Sp%C5%82awik')).archive;
assert(gp13.find(t=>t.id==='archive-gp-2013-splawik-zawodowcy').rows.some(r=>r.cells[1]==='Fabisiak Maciej'&&r.cells[2]==='133,5'&&r.cells[4]==='147,5'));
assert(gp13.find(t=>t.id==='archive-gp-2013-splawik-amatorzy').rows.some(r=>r.cells[1]==='Murasicka Sylwia'&&r.cells[2]==='129'));
assert.equal(app.db.prepare("SELECT points FROM pzw7_historical_gp_rows WHERE gp_id=? AND source_name=?").get('archive-gp-2013-splawik-zawodowcy','Fabisiak Maciej').points,133.5);
for(const [disc,title,id,count,heading] of [['Podlodowe','Podlodowe Mistrzostwa Koła – Dziekanów','archive-2013-01-01-dziekanow-mk',60,'Klasyfikacja końcowa'],['Podlodowe','Podlodowe Grand Prix Koła – Puchały','archive-2013-01-20-puchaly',21,'Klasyfikacja końcowa'],['Podlodowe','Podlodowe Grand Prix Koła – Szczęśliwice','archive-2013-01-27-szczesliwice',16,'Klasyfikacja końcowa'],['Podlodowe','Podlodowe Grand Prix Koła – Dziekanów','archive-2013-02-10-dziekanow-gp',14,'Klasyfikacja końcowa'],['Podlodowe','Zawody międzykołowe – reprezentanci Koła 7','archive-2013-02-16-miedzykolowe',5,'Pełne wyniki sektorowe – wszystkie koła'],['Feeder','Feederowe Mistrzostwa Koła – Kania Nowa (06–07.07.2013)','archive-2013-07-06-kania-nowa',36,'Klasyfikacja końcowa'],['Gruntowe','Gruntowe Grand Prix Koła – Wieliszew (20–21.07.2013)','archive-2013-07-20-wieliszew',31,'Klasyfikacja końcowa']]){
 await page.goto(base);await page.getByRole('button',{name:/^Wyniki 2009-\d{4}$/}).click();
 await page.locator('select[name=year]').selectOption('2013');await page.locator('select[name=discipline]').selectOption(disc);
 await page.getByRole('button',{name:title,exact:true}).click();await page.getByRole('heading',{name:heading,exact:true}).waitFor();assert.equal(await page.locator('main tbody tr').count(),id==='archive-2013-02-16-miedzykolowe'?36:count);
 const v=await get('/api/results?event='+id);assert.equal(v.rows.length,count);assert(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
}
await page.goto(base);await page.getByRole('button',{name:/^Wyniki 2009-\d{4}$/}).click();
await page.locator('select[name=year]').selectOption('2019');await page.locator('select[name=discipline]').selectOption('Feeder');
await page.getByRole('button',{name:feeder19.event.title,exact:true}).click();
for(const t of feeder19.sections)await page.getByRole('heading',{name:t.label,exact:true}).waitFor();
assert.equal(await page.locator('main tbody tr').count(),48);
assert.equal(await page.locator('main .place-medal').count(),6);
assert(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
const inter13=await get('/api/results?event=archive-2013-02-16-miedzykolowe');const [clubs13,all13]=inter13.interclub_sections;assert.equal(all13.rows.length,30);assert.equal(all13.rows.filter(r=>r.player_id).length,5);assert.deepEqual(clubs13.rows.map(r=>r.cells),[["1","Nr 28 Łochów","11","10610"],["2","Nr 75 Ożarów Mazowiecki","13","9795"],["3","Nr 7 Ochota","17","8565"],["4","Nr 4 Praga PŁD","19","8390"],["5","Nr 6 Wola","20","7400"],["6","Nr 2 Żoliborz","25","5355"]]);
for(const team of clubs13.rows){const key=team.cells[1].match(/Nr\s+(\d+)/)[1],members=all13.rows.filter(r=>r.cells[2].match(/Nr\s+(\d+)/)[1]===key);assert.equal(members.length,5);assert.equal(members.reduce((n,r)=>n+Number(r.cells[4]),0),Number(team.cells[3]));assert.equal(members.reduce((n,r)=>n+r.placing,0),Number(team.cells[2]));}
await page.goto(base);await page.getByRole('button',{name:/^Wyniki 2009-\d{4}$/}).click();await page.locator('select[name=year]').selectOption('2013');await page.locator('select[name=discipline]').selectOption('Podlodowe');await page.getByRole('button',{name:'Zawody międzykołowe – reprezentanci Koła 7',exact:true}).click();await page.getByRole('heading',{name:'Pełne wyniki sektorowe – wszystkie koła',exact:true}).waitFor();assert.equal(await page.locator('main .place-medal').count(),18);assert.deepEqual(errors,[]);
const ice13=await get('/api/results?event=archive-2013-01-01-dziekanow-mk');assert(ice13.rows.some(r=>r.round_key==='overall'&&r.last_name==='Fabisiak'&&r.weight_g===3275&&r.placing===1));assert(ice13.rows.some(r=>r.round_key==='T1'&&r.placing===8.5));
const bug13=await get('/api/results?event=archive-2013-07-06-kania-nowa');assert.equal(bug13.rows.filter(r=>r.weight_g===null).length,2);assert(bug13.sections[0].rows.some(r=>r.cells.includes('Mackiewicz Tata')&&r.cells.includes('NK')));
for(const [disc,title,id,count,heading] of [['Spinning','Spinningowe GP IV – Różan','archive-2013-09-01-rozan',19,'Seniorzy'],['Spinning','Spinningowe GP IX – Brzóze','archive-2013-11-10-brzoze',20,'Seniorzy – Koło 7'],['Spławik','Spławikowe GP I – Głuchów','archive-2013-04-20-gluchow',34,'Seniorzy zawodowcy'],['Spławik','Spławikowe Mistrzostwa Koła – Kanał Mioduński (25–26.05.2013)','archive-2013-05-25-miodunski',108,'Zawodowcy – klasyfikacja końcowa'],['Spławik','Dzień Dziecka – zawody spławikowe','archive-2013-06-01-dzien-dziecka',13,'Kategoria 6–11 lat'],['Spławik','Złota Łuska – zawody dla dzieci','archive-2013-09-21-zlota-luska',11,'Kategoria 5–9 lat']]){
 await page.goto(base);await page.getByRole('button',{name:/^Wyniki 2009-\d{4}$/}).click();
 await page.locator('select[name=year]').selectOption('2013');await page.locator('select[name=discipline]').selectOption(disc);
 await page.getByRole('button',{name:title,exact:true}).click();await page.getByRole('heading',{name:heading,exact:true}).waitFor();assert.equal(await page.locator('main tbody tr').count(),id==='archive-2013-11-10-brzoze'?28:count);
 const v=await get('/api/results?event='+id);assert.equal(v.rows.length,count);assert(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
}
const mk13=await get('/api/results?event=archive-2013-05-25-miodunski');for(const k of ['overall','T1','T2','T3'])assert.equal(mk13.rows.filter(r=>r.round_key===k).length,27);
assert(mk13.rows.some(r=>r.round_key==='T2'&&r.last_name==='Fabisiak'&&r.placing===3.5&&r.weight_g===4270));
assert(mk13.rows.some(r=>r.round_key==='overall'&&r.last_name==='Fabisiak'&&r.historical_points===17490));
const b13=await get('/api/results?event=archive-2013-11-10-brzoze');assert(b13.rows.some(r=>r.last_name==='Szczęsny'&&r.placing===null&&r.historical_points===210));assert(b13.rows.every(r=>r.weight_g===null));
// Return to a long result list at exactly the same position, including after native Back.
await page.goto(base);await page.getByRole('button',{name:/^Wyniki 2009-\d{4}$/}).click();
await page.getByRole('heading',{name:/^Wyniki 2009-\d{4}$/}).waitFor();
await page.locator('select[name=year]').selectOption('');
await page.locator('select[name=discipline]').selectOption('');
const lastOpen=page.getByRole('button',{name:'Otwórz wyniki',exact:true}).last();
await lastOpen.scrollIntoViewIfNeeded();
const listPosition=await page.evaluate(()=>window.scrollY);
assert(listPosition>0);
await lastOpen.click();await page.locator('.result-detail h2').waitFor();
await page.goBack();await page.getByRole('heading',{name:/^Wyniki 2009-\d{4}$/}).waitFor();
await page.waitForFunction(y=>Math.abs(window.scrollY-y)<=3,listPosition);
assert.equal(await page.locator('select[name=year]').inputValue(),'');
assert.equal(await page.locator('select[name=discipline]').inputValue(),'');
assert(await page.evaluate(()=>document.activeElement?.hasAttribute('data-result-id')));
// Explicitly confirmed identity, including original evidence and canonical display.
const zim=app.db.prepare("SELECT id FROM pzw7_players WHERE first_name='Piotr' AND last_name='Zimniewicz'").all();assert.equal(zim.length,1);
const zid=zim[0].id,ze='archive-2013-01-20-puchaly';
assert.equal(app.db.prepare("SELECT count(*) n FROM pzw7_players WHERE first_name='Piotr' AND last_name='Zimiewicz'").get().n,0);
const puch=await get('/api/results?event='+ze);
assert(puch.rows.some(r=>r.player_id===zid&&r.placing===6&&r.weight_g===750));
assert(puch.sections[0].rows.some(r=>r.player_id===zid&&r.cells.includes('Zimiewicz Piotr')&&r.display_cells.includes('Piotr Zimniewicz')));
await page.goto(base);await page.getByRole('button',{name:/^Wyniki 2009-\d{4}$/}).click();
await page.locator('select[name=year]').selectOption('2013');await page.locator('select[name=discipline]').selectOption('Podlodowe');
await page.getByRole('button',{name:'Podlodowe Grand Prix Koła – Puchały',exact:true}).click();
await page.getByRole('cell',{name:'Piotr Zimniewicz',exact:true}).waitFor();assert.equal(await page.getByRole('cell',{name:'Zimiewicz Piotr',exact:true}).count(),0);
await page.getByRole('button',{name:'GPx Koła',exact:true}).click();await page.locator('select[name=year]').selectOption('2013');await page.locator('select[name=discipline]').selectOption('Podlodowe');
await page.getByRole('cell',{name:'Piotr Zimniewicz',exact:true}).waitFor();
for(const disc of ['Spławik','Spinning','Podlodowe','Gruntowe']){const g=(await get('/api/gp?year=2013&discipline='+encodeURIComponent(disc))).archive;assert(g.some(t=>t.rows.some(r=>r.player_id===zid&&r.display_cells.includes('Piotr Zimniewicz'))));}
// Reconstruct the prior release's stored alias on the temporary test DB.
const alias=app.store.addPlayer({first_name:'Piotr',last_name:'Zimiewicz',historical:true}).id;
app.db.exec('BEGIN IMMEDIATE; PRAGMA defer_foreign_keys=ON');
for(const t of ['pzw7_player_results','pzw7_historical_result','pzw7_archive_section_rows'])app.db.prepare('UPDATE '+t+' SET player_id=? WHERE player_id=? AND event_id=? AND round_key=?').run(alias,zid,ze,'overall');
app.db.exec('COMMIT');
const fix=require('./historical-events.cjs').correctZimniewicz;
app.db.prepare('UPDATE pzw7_players SET active=1,historical=0 WHERE id=?').run(alias);
assert.equal(fix(app.db),'ZIMNIEWICZ_ADDITIONAL_DATA_CONFLICT');
assert.equal(app.db.prepare('SELECT player_id FROM pzw7_player_results WHERE player_id=? AND event_id=?').get(alias,ze).player_id,alias);
app.db.prepare('UPDATE pzw7_players SET active=0,historical=1 WHERE id=?').run(alias);
assert.equal(fix(app.db),'corrected');assert.equal(fix(app.db),'corrected');
assert.equal(app.db.prepare('SELECT count(*) n FROM pzw7_players WHERE id=?').get(alias).n,0);
assert.equal(app.db.prepare('SELECT weight_g FROM pzw7_player_results WHERE player_id=? AND event_id=?').get(zid,ze).weight_g,750);
assert.equal(app.db.prepare('SELECT count(*) n FROM pzw7_player_results').get().n,11884);
assert.equal(app.db.prepare('PRAGMA foreign_key_check').all().length,0);
// Administrator-approved identity pairs, no loss of results or source evidence.
const names=require('./historical-events.cjs'),pairs=names.approvedNames;
assert.equal(pairs.length,42);
const health=await get('/health');assert.equal(health.approvedNamesStatus.length,42);
assert.deepEqual(health.approvedNamesStatus.filter(s=>s.status==='conflict'),[]);
for(const [good,bad] of pairs){
 const a=app.db.prepare('SELECT id FROM pzw7_players WHERE first_name=? AND last_name=?').all(...good);
 const b=app.db.prepare('SELECT id FROM pzw7_players WHERE first_name=? AND last_name=?').all(...bad);
 assert.equal(b.length,0,bad.join(' '));assert(a.length<=1,good.join(' '));
}
for(const last of ['Koper','Komar'])assert.equal(app.db.prepare("SELECT count(*) n FROM pzw7_players WHERE first_name='Marek' AND last_name=?").get(last).n,1);
for(const e of source.events){const v=await get('/api/results?event='+e.id);for(const section of v.sections)for(const r of section.rows){if(r.player_id===null){assert([...(e.open_sections??[]),...(e.supplemental_sections??[])].some(t=>t.label===section.label&&t.rows.some(x=>x.player_id===null&&JSON.stringify(x.cells)===JSON.stringify(r.cells))));assert.equal(r.display_cells,undefined);continue;}const p=app.db.prepare('SELECT first_name,last_name FROM pzw7_players WHERE id=?').get(r.player_id);const expected=names.approvedDisplay(r.cells,p.first_name,p.last_name);if(expected)assert.deepEqual(r.display_cells,expected);}}
for(const c of source.classifications){const v=await get('/api/gp?year='+c.year+'&discipline='+encodeURIComponent(c.discipline)),t=v.archive.find(x=>x.id===c.id);for(const r of t.rows){if(!r.player_id)continue;const p=app.db.prepare('SELECT first_name,last_name FROM pzw7_players WHERE id=?').get(r.player_id);const expected=names.approvedDisplay(r.cells,p.first_name,p.last_name);if(expected)assert.deepEqual(r.display_cells,expected);}}
const g=app.db.prepare("SELECT id FROM pzw7_players WHERE first_name='Marek' AND last_name='Srebnik'").get().id;
const old=app.db.prepare("SELECT * FROM pzw7_historical_result WHERE player_id=? AND source_name LIKE '%Srebrnik%' LIMIT 1").get(g);
assert(old);
const alt=app.store.addPlayer({first_name:'Marek',last_name:'Srebrnik',historical:true}).id;
app.db.exec('BEGIN IMMEDIATE; PRAGMA defer_foreign_keys=ON');
for(const t of ['pzw7_player_results','pzw7_historical_result','pzw7_archive_section_rows'])app.db.prepare('UPDATE '+t+' SET player_id=? WHERE player_id=? AND event_id=? AND round_key=?').run(alt,g,old.event_id,old.round_key);
app.db.exec('COMMIT');
// Create a real overlap on temporary data, prove rollback, then remove test row.
app.store.setResult({player_id:g,event_id:old.event_id,round_key:old.round_key,placing:1,weight_g:1});
assert(names.correctApprovedNames(app.db).some(s=>s.alias==='Marek Srebrnik'&&s.status==='conflict'));
assert(app.db.prepare('SELECT 1 FROM pzw7_players WHERE id=?').get(alt));
app.db.prepare('DELETE FROM pzw7_player_results WHERE player_id=? AND event_id=? AND round_key=?').run(g,old.event_id,old.round_key);
assert(names.correctApprovedNames(app.db).some(s=>s.alias==='Marek Srebrnik'&&s.status==='merged'));
assert(!app.db.prepare('SELECT 1 FROM pzw7_players WHERE id=?').get(alt));
assert.equal(app.db.prepare('SELECT source_name FROM pzw7_historical_result WHERE player_id=? AND event_id=? AND round_key=?').get(g,old.event_id,old.round_key).source_name,old.source_name);
assert.equal(app.db.prepare('SELECT count(*) n FROM pzw7_player_results').get().n,11884);
assert.equal(app.db.prepare('PRAGMA foreign_key_check').all().length,0);
// 2014 GP from the official club archive; preserve missing positions and source values.
for(const [disc,count] of [['Spławik',36],['Spinning',53],['Podlodowe',29],['Gruntowe',28]]){
 const v=await get('/api/gp?year=2014&discipline='+encodeURIComponent(disc));assert.equal(v.archive.reduce((s,t)=>s+t.rows.length,0),count);
 assert(v.archive.every(t=>t.rows.every(r=>r.player_id)));
}
const s14=(await get('/api/gp?year=2014&discipline=Spinning')).archive[0];assert.equal(s14.rows[7].cells[0],'9.');assert.equal(s14.rows[8].cells[0],'8.');assert.equal(s14.rows.at(-1).cells[0],'56.');
assert(s14.rows.some(r=>r.cells[1]==='Kucharczyk Paweł'&&r.display_cells[1]==='Kucharczuk Paweł'));
const gr14=(await get('/api/gp?year=2014&discipline=Gruntowe')).archive[0];assert(!gr14.rows.some(r=>['9','26'].includes(r.cells[0])));
await page.goto(base);await page.getByRole('button',{name:'GPx Koła',exact:true}).click();
await page.locator('select[name=year]').selectOption('2014');await page.locator('select[name=discipline]').selectOption('Spinning');
await page.getByRole('cell',{name:'Piotr Zimniewicz',exact:true}).waitFor();await page.getByRole('cell',{name:'Kucharczuk Paweł',exact:true}).waitFor();
assert.equal(await page.locator('main tbody tr').count(),53);assert(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
// Check imported 2014 event totals, round details, guests and zero/unknown results.
for(const [disc,title,id,count] of [['Podlodowe','Podlodowe Mistrzostwa Koła – Dziekanów','archive-2014-02-09-dziekanow-mk',81],['Spinning','Spinningowe Mistrzostwa Koła – Zegrze','archive-2014-06-01-zegrze-mk',138],['Spławik','Spławikowe Mistrzostwa Koła – Kanał Mioduński (24–25.05.2014)','archive-2014-05-24-miodunski-mk',80],['Morskie','Morskie Grand Prix – Władysławowo (08–09.11.2014)','archive-2014-11-08-wladyslawowo',63]]){
 await page.goto(base);await page.getByRole('button',{name:/^Wyniki 2009-\d{4}$/}).click();
 await page.locator('select[name=year]').selectOption('2014');await page.locator('select[name=discipline]').selectOption(disc);
 await page.getByRole('button',{name:title,exact:true}).click();await page.locator('main tbody tr').first().waitFor();
 assert.equal(await page.locator('main tbody tr').count(),count);
 assert.equal((await get('/api/results?event='+id)).rows.length,count);
 assert(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
}
const ice14=await get('/api/results?event=archive-2014-02-09-dziekanow-mk');
assert(ice14.rows.some(r=>r.last_name==='Fabisiak'&&r.round_key==='overall'&&r.placing===1&&r.weight_g===1395));
assert(ice14.rows.some(r=>r.last_name==='Gałaj'&&r.round_key==='T1'&&r.placing===3.5&&r.weight_g===775));
const spin14=await get('/api/results?event=archive-2014-06-01-zegrze-mk');
assert.equal(spin14.rows.filter(r=>r.round_key==='overall').length,46);
assert(spin14.rows.every(r=>r.weight_g===null));assert(spin14.rows.some(r=>r.last_name==='Soszka'&&r.round_key==='overall'&&r.placing===1&&r.historical_points===1590));
const spl14=await get('/api/results?event=archive-2014-05-24-miodunski-mk');
for(const k of ['overall','T1','T2','T3'])assert.equal(spl14.rows.filter(r=>r.round_key===k).length,20);
assert(spl14.rows.some(r=>r.last_name==='Fabisiak'&&r.round_key==='overall'&&r.weight_g===22170));
const guest14=await get('/api/results?event=archive-2014-07-05-wieliszew-mk');assert.equal(guest14.rows.filter(r=>r.placing===null).length,2);
const serock14=await get('/api/results?event=archive-2014-10-05-serock');assert(serock14.rows.some(r=>r.last_name==='Gontarczyk'&&r.placing===null&&r.historical_points===null));
const zegrze14=await get('/api/results?event=archive-2014-08-31-zegrze');assert(zegrze14.sections[0].rows.some(r=>r.cells[1]==='Srebrnik'&&r.cells[2]==='Marek'&&r.display_cells[1]==='Srebnik'));
assert.equal(app.db.prepare("SELECT count(*) n FROM pzw7_players WHERE first_name='Tosia' AND last_name='Sztyma'").get().n,0);
assert.deepEqual(errors,[]);

const mk15=await get('/api/results?event=archive-2015-06-13-miodunski-mk');for(const k of ['overall','T1','T2','T3'])assert.equal(mk15.rows.filter(r=>r.round_key===k).length,23);
assert(mk15.rows.some(r=>r.round_key==='T3'&&r.last_name==='Dorant'&&r.first_name==='Andrzej'&&r.weight_g===null));
assert(!(await get('/api/events')).find(e=>e.id==='archive-2015-11-14-brzoze').gp);
for(const [d,n] of [['Spławik',36],['Spinning',49],['Gruntowe',34]])assert.equal((await get('/api/gp?year=2015&discipline='+encodeURIComponent(d))).archive.reduce((s,c)=>s+c.rows.length,0),n);
const marine15=await get('/api/results?event=archive-2015-04-25-morskie-mk');assert.equal(marine15.event.venue,'Morze Bałtyckie – Darłówek');assert(marine15.event.notes.includes('opis podaje 26–27 kwietnia'));
const ice17mk=await get('/api/results?event=archive-2017-01-14-podlodowe-mk');
assert.equal(ice17mk.event.venue,'Jezioro Dziekanowskie');assert.equal(ice17mk.event.event_date,'2017-01-14');
assert(ice17mk.event.notes.includes('galeria z 14.01.2017'));
assert.deepEqual(ice17mk.rows.filter(r=>r.last_name==='Fabisiak').map(r=>[r.round_key,r.placing,r.weight_g,r.historical_points]),[['overall',1,null,2585],['T1',1,null,1990],['T2',3,null,595]]);
assert.equal(marine15.rows.length,51);assert(marine15.rows.every(r=>r.weight_g===null));
const m16=await get('/api/results?event=archive-2016-04-16-darlowek-mk');for(const k of ['overall','T1','T2'])assert.equal(m16.rows.filter(r=>r.round_key===k).length,17);assert(m16.rows.every(r=>r.weight_g===null));for(const [d,n] of [['Spławik',36],['Spinning',38],['Gruntowe',33]])assert.equal((await get('/api/gp?year=2016&discipline='+encodeURIComponent(d))).archive.reduce((s,c)=>s+c.rows.length,0),n);assert((await get('/api/gp?year=2016&discipline=Sp%C5%82awik')).archive.flatMap(c=>c.rows).some(r=>r.cells.includes('90,5')));
for(const [id,rounds,count] of [['archive-2016-05-28-miodunski-mk',['overall','T1','T2','T3'],21],['archive-2016-05-21-serock-mk',['overall','T1','T2'],34],['archive-2016-01-23-dziekanow-mk',['overall','T1','T2'],22]]){const v=await get('/api/results?event='+id);for(const k of rounds)assert.equal(v.rows.filter(r=>r.round_key===k).length,count);}const serockSigned=await get('/api/results?event=archive-2016-05-21-serock-mk');assert.deepEqual(serockSigned.evidence.map(x=>x.url),['https://pzw7.ompzw.pl/files/filesfile/1/file-2465.pdf','https://pzw7.ompzw.pl/files/filesfile/1/file-2466.pdf']);assert.deepEqual(serockSigned.sections.at(-1).rows[20].cells,['21','Domagała Ernest','3 / 21,2','1 / 18,7','4 / 21,2','41']);const ice16=await get('/api/results?event=archive-2016-01-23-dziekanow-mk');assert.equal(ice16.rows.filter(r=>r.round_key==='T1'&&r.placing===12.5).length,2);const mk16=await get('/api/results?event=archive-2016-05-28-miodunski-mk');assert.equal(mk16.rows.filter(r=>r.round_key==='T3'&&r.placing===2.5).length,2);const bug16=await get('/api/results?event=archive-2016-07-01-bug-mk');assert.equal(bug16.rows.find(r=>r.first_name==='Maciej'&&r.last_name==='Fabisiak').weight_g,17460);const plock16=await get('/api/results?event=archive-2016-09-03-plock-puchar');assert.equal(plock16.rows.length,5);
for(const [id,count] of [['archive-2017-01-14-podlodowe-mk',17],['archive-2017-05-13-morskie-mk',18],['archive-2017-05-27-zegrze-mk',35]]){const v=await get('/api/results?event='+id);for(const k of ['overall','T1','T2'])assert.equal(v.rows.filter(r=>r.round_key===k).length,count);}const gp17=await get('/api/gp?year=2017&discipline=Sp%C5%82awik');assert.equal(gp17.archive.reduce((s,c)=>s+c.rows.length,0),28);assert.equal(gp17.archive.flatMap(c=>c.rows).filter(r=>r.player_id===null).length,2);const f17=await get('/api/gp?year=2017&discipline=Gruntowe');assert.equal(f17.archive[0].rows.length,20);assert.equal(f17.archive[0].rows.filter(r=>r.player_id===null).length,1);const s17=await get('/api/results?event=archive-2017-05-06-serock');assert.equal(s17.rows.filter(r=>r.placing===null).length,18);
const inter17=await get('/api/results?event=archive-2017-03-25-krolewski-miedzykolowe');assert.equal(inter17.rows.length,6);assert(inter17.rows.every(r=>r.placing===null));assert.equal(inter17.rows.reduce((s,r)=>s+r.weight_g,0),13850);
const [teams17,all17]=inter17.interclub_sections;assert.equal(all17.rows.length,36);assert.equal(all17.rows.filter(r=>r.player_id).length,6);assert.deepEqual(teams17.rows.map(r=>r.cells),[["1","Koło nr 1","6","15","15740"],["2","Koło nr 7","6","19","13850"],["3","Koło nr 22","6","19","13100"],["4","Koło nr 14","6","20","13880"],["5","Koło nr 4","6","20","12330"],["6","Koło nr 13","6","33","8150"]]);
for(const team of teams17.rows){const club=team.cells[1].split(' ').at(-1),members=all17.rows.filter(r=>r.cells[1]===club);assert.equal(members.length,6);assert.equal(members.reduce((n,r)=>n+Number(r.cells[3]),0),Number(team.cells[4]));assert.equal(members.reduce((n,r)=>n+Number(r.cells[4]),0),Number(team.cells[3]));}
await page.goto(base);await page.getByRole('button',{name:/^Wyniki 2009-\d{4}$/}).click();await page.locator('select[name=year]').selectOption('2017');await page.locator('select[name=discipline]').selectOption('Spławik');await page.getByRole('button',{name:'Międzykołowe zawody spławikowe – Kanał Królewski (Koło 7)',exact:true}).click();
await page.getByRole('heading',{name:'Pełne wyniki sektorowe – wszystkie koła',exact:true}).waitFor();assert.equal(await page.locator('main tbody tr').count(),42);assert.equal(await page.locator('main table').first().locator('.place-medal').count(),3);assert.equal(await page.locator('main table').last().locator('.place-medal').count(),18);assert(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));assert.deepEqual(errors,[]);
const carp17=await get('/api/results?event=archive-2017-07-07-calowanie');assert.equal(carp17.rows.length,14);assert(carp17.rows.some(r=>r.first_name==='Ireneusz'&&r.last_name==='G.'&&r.placing===3));const club16=await get('/api/results?event=archive-2016-06-18-siodemka-wisla');assert.equal(club16.rows.length,10);assert(club16.rows.every(r=>r.weight_g===null));
const m17=await get('/api/results?event=archive-2017-06-10-miodunski-mk');for(const k of ['overall','T1','T2','T3'])assert.equal(m17.rows.filter(r=>r.round_key===k).length,21);assert.equal(m17.rows.filter(r=>r.round_key==='T1'&&r.placing===6.5).length,2);assert.equal(m17.rows.find(r=>r.round_key==='overall'&&r.first_name==='Maciej'&&r.last_name==='Fabisiak').weight_g,21750);const i18=await get('/api/results?event=archive-2018-03-11-szczesliwice-mk');for(const k of ['overall','T1','T2'])assert.equal(i18.rows.filter(r=>r.round_key===k).length,18);assert.equal(i18.rows.find(r=>r.round_key==='overall'&&r.first_name==='Rafał'&&r.last_name==='Pykało').weight_g,3915);const g18=await get('/api/gp?year=2018&discipline=Sp%C5%82awik');assert.equal(g18.archive[0].rows.length,25);assert.equal(g18.archive[0].rows.filter(r=>r.player_id===null).length,1);assert.equal((await get('/api/gp?year=2018&discipline=Spinning')).archive[0].rows.length,30);
// Result detail: date after title, no duplicated metadata date, unchanged table and navigation.
for(const viewport of [{width:1440,height:900},{width:390,height:844}]){
 await page.setViewportSize(viewport);await page.goto(base);await page.getByRole('button',{name:/^Wyniki 2009-\d{4}$/}).click();
 await page.locator('select[name=year]').selectOption('2017');await page.locator('select[name=discipline]').selectOption('Podlodowe');
 await page.getByRole('button',{name:'Podlodowe Mistrzostwa Koła',exact:true}).click();
 await page.getByRole('heading',{name:'Podlodowe Mistrzostwa Koła · 14.01.2017',exact:true}).waitFor();
 await page.getByRole('heading',{name:'Klasyfikacja końcowa',exact:true}).waitFor();
 assert.equal(await page.locator('.result-detail .card > p.muted').first().textContent(),'Podlodowe · Jezioro Dziekanowskie');
 assert.equal(await page.locator('.result-detail tbody tr').count(),51);
 const geometry=await page.locator('.result-rounds > .result-section').evaluateAll(sections=>sections.map(s=>{
   const h=s.querySelector('h3').getBoundingClientRect(),t=s.querySelector('.scroll').getBoundingClientRect();
   return {title:s.querySelector('h3').textContent,x:t.x,y:t.y,right:t.right,bottom:t.bottom,headingCenter:h.x+h.width/2,tableCenter:t.x+t.width/2,headingBottom:h.bottom,tableWidth:t.width};
 }));
 assert.equal(geometry.length,2);assert.deepEqual(geometry.map(g=>g.title),['I tura','II tura']);
 for(const g of geometry){assert(Math.abs(g.headingCenter-g.tableCenter)<2);assert(g.headingBottom<=g.y);assert(g.x>=0&&g.right<=viewport.width+1);}
 if(viewport.width===1440){assert(Math.abs(geometry[0].y-geometry[1].y)<2);assert(geometry[0].right<geometry[1].x);assert(geometry[0].tableWidth<600);}
 else{assert(geometry[1].y>geometry[0].bottom);}
 const overall=page.locator('.result-detail .result-section').first();assert.equal(await overall.locator('tbody tr').count(),17);
 const overflow=await overall.locator('.scroll').evaluate(el=>({client:el.clientWidth,scroll:el.scrollWidth}));if(viewport.width===390){assert(overflow.scroll>overflow.client);await overall.locator('.scroll').evaluate(el=>el.scrollLeft=el.scrollWidth);assert(await overall.locator('.scroll').evaluate(el=>el.scrollLeft>0));}

 assert(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
 assert.equal(await page.title(),VERSION);assert.equal(await page.locator('footer span').last().textContent(),VERSION);
 await page.getByRole('button',{name:'← Powrót do listy zawodów',exact:true}).click();await page.getByRole('heading',{name:/^Wyniki 2009-\d{4}$/}).waitFor();
 assert.equal(await page.locator('select[name=year]').inputValue(),'2017');
}
assert.deepEqual(errors,[]);
const spin18=await get('/api/results?event=archive-2018-06-09-zegrze-mk');for(const k of ['overall','T1','T2'])assert.equal(spin18.rows.filter(r=>r.round_key===k).length,25);assert.equal(spin18.rows.filter(r=>r.round_key==='overall'&&r.placing===null).length,10);assert.equal(spin18.rows.filter(r=>r.round_key==='T1'&&r.placing===null).length,2);assert(spin18.rows.every(r=>r.weight_g===null));const team18=await get('/api/results?event=archive-2018-08-26-serock-miedzykolowe');assert.equal(team18.rows.length,6);assert.deepEqual(team18.rows.map(r=>r.placing).sort((a,b)=>a-b),[3,3,12,12,15,15]);assert(!(await get('/api/events')).find(e=>e.id==='archive-2018-08-26-serock-miedzykolowe').gp);
const [clubs18,pairs18]=team18.interclub_sections;assert.equal(pairs18.rows.length,15);assert.equal(pairs18.rows.flatMap(r=>r.player_id||[]).length,6);assert.deepEqual(clubs18.rows.map(r=>r.cells),[["1","KOŁO PZW NR. 13","62","76,1","9470","12"],["2","KOŁO PZW NR. 6","47","29,5","5970","20"],["3","KOŁO PZW NR. 29","43","26,5","4500","27"],["4","KOŁO PZW NR. 7","30","25,5","3660","30"],["5","KOŁO PZW NR. 20","30","26,3","3700","31"]]);
for(const club of clubs18.rows){const key=club.cells[1].match(/\d+$/)[0],members=pairs18.rows.filter(r=>r.cells[3]===key);assert.equal(members.length,3);assert.equal(members.reduce((n,r)=>n+Number(r.cells[4]),0),Number(club.cells[2]));assert.equal(members.reduce((n,r)=>n+Number(r.cells[6]),0),Number(club.cells[4]));assert.equal(members.reduce((n,r)=>n+r.placing,0),Number(club.cells[5]));}
await page.goto(base);await page.getByRole('button',{name:/^Wyniki 2009-\d{4}$/}).click();await page.locator('select[name=year]').selectOption('2018');await page.locator('select[name=discipline]').selectOption('Spinning teamowy');await page.getByRole('button',{name:'Międzykołowe zawody spinningowe teamów – Serock (Koło 7)',exact:true}).click();
await page.getByRole('heading',{name:'Pełna klasyfikacja teamów – 30 zawodników',exact:true}).waitFor();assert.equal(await page.locator('main tbody tr').count(),20);assert.equal(await page.locator('main .place-medal').count(),6);assert(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));assert.deepEqual(errors,[]);

const ice19=await get('/api/results?event=archive-2019-02-02-brajnickie-mk');for(const k of ['overall','T1','T2'])assert.equal(ice19.rows.filter(r=>r.round_key===k).length,14);assert.equal(ice19.rows.filter(r=>r.placing===null).length,3);const fal19=await get('/api/results?event=archive-2019-03-23-falbet');assert.equal(fal19.rows.length,16);assert.equal(fal19.sections.length,2);const g19=await get('/api/gp?year=2019&discipline=Spinning');assert.equal(g19.archive.reduce((s,c)=>s+c.rows.length,0),39);const carp19=await get('/api/results?event=archive-2019-08-02-calowanie');assert.equal(carp19.rows.length,12);assert(carp19.event.notes.includes('Lipski (wnuczek)'));const v19=await get('/api/results?event=archive-2019-06-22-wisla');assert.equal(v19.rows.filter(r=>r.placing===null).length,6);assert(v19.rows.every(r=>r.weight_g===null));
const gp19Float=await get('/api/gp?year=2019&discipline='+encodeURIComponent('Spławik'));assert.equal(gp19Float.archive.length,2);assert.deepEqual(gp19Float.archive.map(c=>[c.category,c.rows[0].placing,c.rows[0].cells[1]]),[['Seniorzy',1,'Maciej Fabisiak'],['Juniorzy',1,'Łukasz Puchalski']]);
const corrected19=await get('/api/results?event=archive-2019-08-25-grzegorzewice');const py19=corrected19.rows.find(r=>r.first_name==='Rafał'&&r.last_name==='Pykało');assert.equal(py19.placing,5);assert.equal(py19.historical_points,15670);assert.equal(corrected19.sections[0].rows.find(r=>r.player_id===py19.player_id).cells[0],'5');
const linked17=await get('/api/results?event=archive-2017-03-25-krolewski-miedzykolowe');const fab17=linked17.interclub_sections[1].rows.find(r=>r.cells[2]==='Maciek Fabisiak');assert(fab17);assert.equal(fab17.display_cells[2],'Maciej Fabisiak');
for(const viewport of [{width:1280,height:800},{width:390,height:844}]){
 await page.setViewportSize(viewport);await page.goto(base);await page.getByRole('button',{name:/^Wyniki 2009-\d{4}$/}).click();await page.locator('select[name=year]').selectOption('2017');await page.locator('select[name=discipline]').selectOption('Spławik');await page.getByRole('button',{name:'Międzykołowe zawody spławikowe – Kanał Królewski (Koło 7)',exact:true}).click();
 await page.getByRole('heading',{name:'Pełne wyniki sektorowe – wszystkie koła',exact:true}).waitFor();assert.equal(await page.locator('main tbody tr').count(),42);
 assert.equal(await page.getByText('Maciej Fabisiak',{exact:true}).count(),1);assert.equal(await page.getByText('Maciek Fabisiak',{exact:true}).count(),0);
 const layout=await page.locator('main table').last().evaluate(el=>({width:el.getBoundingClientRect().width,headers:[...el.querySelectorAll('th .column-label')].map(e=>({h:e.getBoundingClientRect().height,line:parseFloat(getComputedStyle(e).lineHeight),scroll:e.scrollWidth,client:e.clientWidth}))}));
 assert(layout.width<1250);assert(layout.headers.some(h=>h.h>h.line*1.5));assert(layout.headers.every(h=>h.scroll<=h.client+1));assert(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
}
const inter12=await get('/api/results?event=archive-2012-03-31-petla-miedzykolowe');assert.equal(inter12.rows.length,12);const [it12,ir12]=inter12.interclub_sections;assert.deepEqual(it12.rows.map(r=>r.cells),[["1","Koło nr 6","6","10","4100"],["2","Koło nr 4","6","18","4080"],["3","Koło nr 1","6","21","2470"],["4","Koło nr 7","6","23","2280"],["5","Sekcja SPEC","6","23","1825"],["6","Koło nr 13","6","31","930"]]);assert.equal(ir12.rows.length,36);assert.equal(ir12.rows.filter(r=>r.player_id).length,12);assert.equal(ir12.rows.reduce((s,r)=>s+Number(r.cells[4]),0),15685);
const gl12=await get('/api/results?event=archive-2012-01-15-gluchow');assert.equal(gl12.rows.length,30);assert.deepEqual(gl12.sections.map(t=>t.rows.length),[16,8,2,4]);
await page.setViewportSize({width:1280,height:800});await page.goto(base);await page.getByRole('button',{name:/^Wyniki 2009-\d{4}$/}).click();await page.locator('select[name=year]').selectOption('2012');await page.locator('select[name=discipline]').selectOption('Spławik');await page.getByRole('button',{name:'Międzykołowe zawody spławikowe – Pętla, Białołęka',exact:true}).click();await page.getByRole('heading',{name:'Pełna klasyfikacja indywidualna – wszystkie koła',exact:true}).waitFor();assert.equal(await page.locator('main tbody tr').count(),42);assert.equal(await page.locator('main .place-medal').count(),6);assert(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));assert.deepEqual(errors,[]);
const spin13rank=await get('/api/results?event=archive-2013-05-04-zegrze-mk');
assert.equal(spin13rank.rows.length,147);
assert.deepEqual(spin13rank.sections.map(s=>s.rows.length),[47,2,47,47,2,2]);
assert.deepEqual(spin13rank.sections[0].rows.map(r=>r.placing),Array.from({length:47},(_,i)=>i+1));
assert(spin13rank.rows.every(r=>r.weight_g===null&&Number.isInteger(r.historical_points)));
assert(spin13rank.rows.filter(r=>r.round_key!=='overall').every(r=>r.placing===null));
const spin13Player=last=>Object.fromEntries(spin13rank.rows.filter(r=>r.last_name===last).map(r=>[r.round_key,[r.placing,r.historical_points,r.sector_points]]));
assert.deepEqual(spin13Player('Fabisiak'),{overall:[26,1340,46],T1:[null,110,42],T2:[null,1230,4]});
assert.deepEqual(spin13Player('Skwarski'),{overall:[2,2440,21],T1:[null,650,19],T2:[null,2440,2]});
assert.deepEqual(spin13Player('Szołucha').overall,[39,340,69]);
assert.deepEqual(spin13Player('Matuszewski').overall,[19,2450,42]);
await page.setViewportSize({width:390,height:844});
await page.goto(base+'/?wyniki=archive-2013-05-04-zegrze-mk');
await page.getByRole('heading',{name:'Seniorzy – klasyfikacja końcowa',exact:true}).waitFor();
assert.equal(await page.locator('main tbody tr').count(),147);
assert.equal(await page.locator('main .place-medal').count(),5);
assert.equal(await page.getByRole('link',{name:'Protokół obu tur i finału (PDF)'}).count(),1);
assert.deepEqual(errors,[]);

const spin15=await get('/api/results?event=archive-2015-06-21-zegrze-mk');assert.equal(spin15.rows.length,109);assert.deepEqual(spin15.sections[0].rows.slice(0,3).map(r=>r.placing),[1,2,3]);assert.equal(spin15.rows.filter(r=>r.round_key==='T1').length,36);assert.equal(spin15.rows.filter(r=>r.round_key==='T2').length,36);assert(spin15.rows.some(r=>r.round_key==='overall'&&r.last_name==='Zimniewicz'&&r.placing===1&&r.historical_points===1180));assert(spin15.rows.some(r=>r.first_name==='Marcin'&&r.last_name==='Błażejewski'));
const dom15=spin15.rows.find(r=>r.round_key==='overall'&&r.last_name==='Domagała'),jon15=spin15.rows.find(r=>r.round_key==='overall'&&r.last_name==='Joński');assert.equal(dom15.placing,8);assert.equal(jon15.placing,9);assert.deepEqual(spin15.sections[0].rows.slice(7,9).map(r=>[r.cells[0],r.cells[1],r.cells[8]]),[['8','Domagała Ernest','8'],['9','Joński Grzegorz','9']]);assert.equal(spin15.rows.find(r=>r.round_key==='T1'&&r.last_name==='Domagała').placing,1);assert.equal(spin15.rows.find(r=>r.round_key==='T2'&&r.last_name==='Joński').placing,1);
const wis15=await get('/api/results?event=archive-2015-04-18-siodemka-wisla');assert.equal(wis15.rows.length,15);assert.equal(wis15.rows.filter(r=>r.placing===4).length,12);
const dr15=await get('/api/results?event=archive-2015-11-27-druzno-klub-mk');assert.equal(dr15.rows.length,12);assert.equal(dr15.rows.filter(r=>r.placing===11).length,2);
const fly13=await get('/api/results?event=archive-2013-05-31-san-muchowe-mk');assert.equal(fly13.rows.length,5);assert.equal(fly13.rows.filter(r=>r.placing===null).length,2);assert.equal(fly13.rows.find(r=>r.first_name==='Robert'&&r.last_name==='Mularczyk').placing,1);
await page.setViewportSize({width:1280,height:800});await page.goto(base);await page.getByRole('button',{name:/^Wyniki 2009-\d{4}$/}).click();await page.locator('select[name=year]').selectOption('2015');await page.locator('select[name=discipline]').selectOption('Spinning');await page.getByRole('button',{name:'Spinningowe Mistrzostwa Koła – Zegrze (GP III i IV)',exact:true}).click();await page.getByRole('heading',{name:'Seniorzy – klasyfikacja końcowa',exact:true}).waitFor();assert.equal(await page.locator('main tbody tr').count(),109);assert.equal(await page.locator('main .place-medal').count(),10);assert(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));assert.deepEqual(errors,[]);
const spin12=await get('/api/results?event=archive-2012-09-02-zegrze-mk');assert.equal(spin12.rows.length,43);assert.deepEqual(spin12.sections[0].rows.slice(0,3).map(x=>x.placing),[1,2,3]);const ice12=await get('/api/results?event=archive-2012-02-11-dziekanow-mk');assert.equal(ice12.rows.length,69);assert.deepEqual(ice12.rows.filter(r=>r.round_key==='overall').slice(0,3).map(r=>r.last_name),['Pykało','Fabisiak','Machalski']);assert.equal(ice12.rows.find(r=>r.round_key==='T2'&&r.last_name==='Wroniewicz').placing,20);
await page.setViewportSize({width:1280,height:800});await page.goto(base);await page.getByRole('button',{name:/^Wyniki 2009-\d{4}$/}).click();await page.locator('select[name=year]').selectOption('2012');await page.locator('select[name=discipline]').selectOption('Spinning');await page.getByRole('button',{name:'Spinningowe Mistrzostwa Koła – Zegrze',exact:true}).click();await page.getByRole('heading',{name:'Seniorzy',exact:true}).waitFor();assert.equal(await page.locator('main tbody tr').count(),43);assert.equal(await page.locator('main .place-medal').count(),6);assert(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));assert.deepEqual(errors,[]);
const grebow19=await get('/api/results?event=archive-2019-06-29-grebow');
assert.deepEqual(grebow19.sections.map(s=>s.rows.length),[21,21,21,21,17,17,17,17]);
assert.deepEqual(grebow19.sections[3].rows.slice(0,4).map(r=>[r.placing,r.cells[1],r.cells[3]]),[[1,'Maciej Fabisiak','101515'],[2,'Marcin Czarnocki','42800'],[3,'Ireneusz Grunke','37125'],[4,'Rafał Pykało','66690']]);
assert.equal(grebow19.sections[3].rows.filter(r=>r.placing===18).length,3);
assert.deepEqual(grebow19.rows.filter(r=>r.first_name==='Maciej'&&r.last_name==='Fabisiak').map(r=>[r.round_key,r.placing,r.weight_g,r.historical_points]).sort(),[['T1',2,42280,2],['T2',1,31640,1],['T3',1,27595,1],['overall',1,101515,4]]);
assert(grebow19.rows.some(r=>r.round_key==='T3'&&r.last_name==='Kiraszczuk'&&r.placing===21&&r.weight_g===null));
const serock21=await get('/api/results?event=archive-2021-05-29-serock');
assert.deepEqual(serock21.rows.filter(r=>r.round_key==='overall').slice(0,3).map(r=>[r.first_name,r.last_name,r.placing]),[['Ernest','Domagała',1],['Waldemar','Kukuła',2],['Piotr','Kozak',3]]);
assert(serock21.rows.every(r=>r.weight_g===null));
const bel21=await get('/api/results?event=archive-2021-05-22-belchatow');assert.equal(bel21.rows.length,14);assert.equal(bel21.rows.filter(r=>r.placing===1).length,2);assert.equal(bel21.rows.filter(r=>r.placing===null).length,7);assert.equal(bel21.rows.find(r=>r.first_name==='Marek'&&r.last_name==='Lisowski').weight_g,31280);
await page.goto(base);await page.getByRole('button',{name:/^Wyniki 2009-\d{4}$/}).click();await page.locator('select[name=year]').selectOption('2021');await page.locator('select[name=discipline]').selectOption('Spinning');await page.getByRole('button',{name:'Spinningowe Mistrzostwa Koła – Serock',exact:true}).click();for(const t of serock21.sections)await page.getByRole('heading',{name:t.label,exact:true}).waitFor();assert.equal(await page.locator('main tbody tr').count(),54);assert.equal(await page.locator('main .place-medal').count(),9);assert(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));assert.deepEqual(errors,[]);
const mk10=await get('/api/results?event=archive-2010-04-25-szczesliwice-mk');assert.equal(mk10.rows.length,62);assert.deepEqual(mk10.sections.map(s=>s.rows.length),[17,6,2,14,6,2,10,3,2]);assert.equal(mk10.rows.find(r=>r.round_key==='overall'&&r.last_name==='Elert').weight_g,2950);assert.equal(mk10.rows.find(r=>r.round_key==='T1'&&r.last_name==='Elert').weight_g,1725);assert.equal(mk10.rows.find(r=>r.round_key==='T2'&&r.last_name==='Elert').weight_g,1230);assert.equal(mk10.rows.filter(r=>r.round_key==='overall').length,25);
await page.goto(base);await page.getByRole('button',{name:/^Wyniki 2009-\d{4}$/}).click();await page.locator('select[name=year]').selectOption('2010');await page.locator('select[name=discipline]').selectOption('Spławik');await page.getByRole('button',{name:'Spławikowe Mistrzostwa Koła – Szczęśliwice (25.04 i 09.05.2010)',exact:true}).click();await page.getByRole('heading',{name:'Seniorzy – klasyfikacja końcowa',exact:true}).waitFor();assert.equal(await page.locator('main tbody tr').count(),62);assert(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));assert.deepEqual(errors,[]);
const pik09=await get('/api/results?event=archive-2009-09-19-szczesliwice-piknik');assert.equal(pik09.rows.length,2);assert(pik09.rows.every(r=>r.placing===1&&r.weight_g===null));assert.equal(pik09.rows.find(r=>r.first_name==='Patrycja').historical_points,5600);assert.equal(pik09.rows.find(r=>r.first_name==='Karol').historical_points,2400);
const iceOM26=await get('/api/results?event=archive-2026-03-01-skrzyneckie-okreg');assert.equal(iceOM26.rows.length,12);assert.equal(iceOM26.sections.length,3);assert.deepEqual(iceOM26.sections[0].rows.map(r=>r.placing),[1,10,16,60]);assert(iceOM26.rows.every(r=>r.weight_g===null));for(const [name,total] of [['Fabisiak',3120],['Miłoński',1350],['Kozak',1715],['Skwarski',280]]){const rows=iceOM26.rows.filter(r=>r.last_name===name);assert.equal(rows.length,3);assert.equal(rows.find(r=>r.round_key==='overall').historical_points,total);assert.equal(rows.filter(r=>r.round_key!=='overall').reduce((n,r)=>n+r.historical_points,0),total);assert.equal(new Set(rows.map(r=>r.player_id)).size,1);}
const pon=await get('/api/results?event=archive-2012-ponikiew-puchar-prezesa');assert.equal(pon.event.event_date,'2012');assert.equal(pon.event.gp,0);assert.equal(pon.rows.length,14);assert.deepEqual(pon.sections.map(s=>s.rows.length),[8,3,2,1]);assert.equal(pon.rows.filter(r=>r.placing===6).length,3);assert.equal(pon.rows.find(r=>r.first_name==='Maciej'&&r.last_name==='Fabisiak').historical_points,900);assert(pon.rows.every(r=>r.weight_g===null));assert.throws(()=>app.store.upsertEvent({id:'invalid-test',title:'Niepełna data',event_date:'2027',discipline:'Spławik',status:'open'}),/Nieprawidłowa data/);
for(const viewport of [{width:1280,height:800},{width:390,height:844}]){await page.setViewportSize(viewport);await page.goto(base);await page.getByRole('button',{name:/^Wyniki 2009-\d{4}$/}).click();await page.locator('select[name=year]').selectOption('2012');await page.locator('select[name=discipline]').selectOption('Spławik');await page.getByRole('button',{name:'Spławikowy Puchar Prezesa – Ponikiew',exact:true}).click();await page.getByRole('heading',{name:'Seniorzy',exact:true}).waitFor();assert.equal(await page.locator('main tbody tr').count(),14);assert((await page.locator('main').innerText()).includes('2012 (data dzienna nieznana)'));assert(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));assert.deepEqual(errors,[]);}
// Simulate the old imported ordinal and check upgrade on restart (no new record).
app.db.prepare("UPDATE pzw7_player_results SET placing=4 WHERE event_id=? AND player_id=?").run(corrected19.event.id,py19.player_id);
const oldRow=app.db.prepare('SELECT section_seq,seq,cells_json FROM pzw7_archive_section_rows WHERE event_id=? AND player_id=?').get(corrected19.event.id,py19.player_id);const oldCells=JSON.parse(oldRow.cells_json);oldCells[0]='4';
app.db.prepare('UPDATE pzw7_archive_section_rows SET cells_json=? WHERE event_id=? AND section_seq=? AND seq=?').run(JSON.stringify(oldCells),corrected19.event.id,oldRow.section_seq,oldRow.seq);
app.db.prepare('UPDATE pzw7_event_meta SET notes=? WHERE event_id=?').run("Źródło podaje dwukrotnie miejsce 4; nie zmieniano. Bez identyfikacji: 12. <no name> – 1270 pkt. Dalszy zapis źródłowy: „14-19. Bez ryby 5 zawodników.”",corrected19.event.id);
// Reproduce original swapped places in the existing database before restarting.
const zeId="archive-2015-06-21-zegrze-mk",zeS=app.db.prepare("SELECT seq,section_seq,cells_json FROM pzw7_archive_section_rows WHERE event_id=? AND player_id=? AND round_key='overall'");
const zeD=zeS.get(zeId,dom15.player_id),zeJ=zeS.get(zeId,jon15.player_id);
const zeDc=JSON.parse(zeD.cells_json),zeJc=JSON.parse(zeJ.cells_json);zeDc[0]=zeDc[8]='9';zeJc[0]=zeJc[8]='8';
const zeTmp=app.db.prepare('SELECT max(seq) n FROM pzw7_archive_section_rows WHERE event_id=? AND section_seq=?').get(zeId,zeD.section_seq).n+1;
const zeU=app.db.prepare('UPDATE pzw7_archive_section_rows SET seq=?,cells_json=? WHERE event_id=? AND section_seq=? AND seq=?');
zeU.run(zeTmp,JSON.stringify(zeDc),zeId,zeD.section_seq,zeD.seq);zeU.run(zeD.seq,JSON.stringify(zeJc),zeId,zeJ.section_seq,zeJ.seq);zeU.run(zeJ.seq,JSON.stringify(zeDc),zeId,zeD.section_seq,zeTmp);
app.db.prepare("UPDATE pzw7_player_results SET placing=9 WHERE event_id=? AND player_id=? AND round_key='overall'").run(zeId,dom15.player_id);
app.db.prepare("UPDATE pzw7_player_results SET placing=8 WHERE event_id=? AND player_id=? AND round_key='overall'").run(zeId,jon15.player_id);
app.db.prepare('UPDATE pzw7_event_meta SET notes=? WHERE event_id=?').run("Seniorzy: kompletny opublikowany protokół dwóch tur, z miejscami końcowymi zachowanymi według źródła. Przy sumie 38 miejsc kolejność Joński/Domagała wymaga wyjaśnienia. Juniorzy: opis potwierdza wyłącznie zwycięzcę, bez wyniku punktowego.",zeId);
await page.goto(base);await page.getByRole('button',{name:/^Wyniki 2009-\d{4}$/}).click();
await page.locator('select[name=scope]').selectOption('national');
await page.locator('select[name=year]').selectOption('2026');
await page.locator('select[name=discipline]').selectOption('Podlodowe');
assert.equal(await page.locator('button[data-result-id]').count(),4);
await page.getByRole('button',{name:'Podlodowe Mistrzostwa Polski 2026 – klasyfikacja łączna',exact:true}).click();
await page.getByRole('heading',{name:'Klasyfikacja łączna – zawodnicy Koła 7',exact:true}).waitFor();
assert.equal(await page.locator('main tbody tr').count(),4);
const mp26=await get('/api/results?event=archive-2026-02-22-national-podlodowe-laczna');
assert.equal(mp26.event.scope,'national');assert.equal(mp26.event.gp,0);
assert.deepEqual(mp26.sections[0].rows.map(r=>r.placing),[4,10,32,83]);
for(const [id,expected] of [
 ['archive-2024-01-26-national-podlodowe',[
  ['Fabisiak',[[7,8,5265],[19,7,2590],[1,1,2675]],'41'],
  ['Pykało',[[17,13,5695],[1,1,4820],[36,12,875]],'39'],
  ['Miłoński',[[36,23,2110],[45,15,945],[22,8,1165]],'15']
 ]],
 ['archive-2025-02-28-national-podlodowe',[
  ['Fabisiak',[[14,14,3135],[11,4,2365],[30,10,770]],'10'],
  ['Pykało',[[3,6,4850],[10,4,2760],[6,2,2090]],'30'],
  ['Miłoński',[[5,8,5715],[4,2,3900],[16,6,1815]],'49'],
  ['Zimniewicz',[[29,20,3715],[5,2,3265],[52,18,450]],'11']
 ]]
]){
 const v=await get('/api/results?event='+id);
 assert.equal(v.rows.length,id==='archive-2025-02-28-national-podlodowe'?12:9,id);
 for(const [name,rows,bib] of expected){
  assert.deepEqual(v.rows.filter(r=>r.last_name===name).map(r=>[r.round_key,r.placing,r.sector_points,r.weight_g]),rows.map((r,i)=>[['overall','T1','T2'][i],...r]));
  for(let i=1;i<=2;i++){
   const section=v.sections[i], cells=section.rows.find(r=>r.cells[1].endsWith(' '+name)).cells;
   assert.equal(section.headers[0],'Miejsce w turze');
   assert.equal(section.headers[3],'Miejsce w sektorze');
   assert.equal(section.headers[4],'Numer startowy');
   assert.deepEqual([cells[0],cells[3],cells[4]], [String(rows[i][0]),String(rows[i][1]),bib]);
  }
 }
}
const iceKadra=await get('/api/results?event=archive-2026-national-podlodowe-kadra-2025-2026');
assert.equal(iceKadra.event.scope,'national');
assert.deepEqual(iceKadra.sections[0].rows.map(r=>r.cells),[
 ['2','Rafał Pykało','4850','6','3700','23','8550','29'],
 ['7','Kamil Miłoński','5715','8','2140','31','7855','39'],
 ['22','Maciej Fabisiak','3135','14','2425','45','5560','59'],
 ['84','Sebastian Skwarski','0','44','45','79','45','123'],
]);
for(const [id,bySection] of [
 ['archive-2024-09-20-national-spinning-mp-sluzby',[[51],[39],[48]]],
 ['archive-2025-10-24-national-spinning-eliminacje-slawa',[[10,19],[15,15],[10,14],[1,18]]],
 ['archive-2024-national-spinning-kadra-2025',[[9,9,69,69]]]
]){
 const v=await get('/api/results?event='+id);
 assert.equal(v.event.scope,'national',id);
 assert.deepEqual(v.sections.map(s=>s.rows.map(r=>r.placing)),bySection,id);
 assert(v.rows.every(r=>r.weight_g===null),id);
}
const cadre19=await get('/api/results?event=archive-2019-national-podlodowe-kadra-2017-2019');
assert.equal(cadre19.event.scope,'national');
assert.equal(cadre19.event.gp,0);
assert.deepEqual(cadre19.sections[0].rows.map(r=>r.cells),[["13", "Maciej Fabisiak", "8720", "89,5"], ["15", "Kamil Miłoński", "12395", "94,5"], ["38", "Marek Komar", "5465", "135,5"], ["49", "Rafał Pykało", "4865", "149,5"], ["149", "Piotr Kozak", "3615", "219"]]);
assert(cadre19.rows.every(r=>r.player_id),'All five cadre results are tied to confirmed profiles');
for(const [id,n,expected] of [["archive-2011-01-08-rosnowo-national-podlodowe", 3, [[["11", "Okręg Mazowiecki 4", "1180", "42", "2295", "36", "1530", "3475", "78"]]]], ["archive-2011-02-18-czorsztyn-national-podlodowe", 4, [[["8", "Okręg Mazowiecki 4", "29", "Maciej Fabisiak, Rafał Pykało, Szymon Gzula"]], [["1", "Okręg Mazowiecki 4", "Maciej Fabisiak, Rafał Pykało, Szymon Gzula"]], [["2", "Okręg Mazowiecki 4", "Maciej Fabisiak, Rafał Pykało, Szymon Gzula"]], [["6", "Okręg Mazowiecki 4", "Maciej Fabisiak, Rafał Pykało, Szymon Gzula"]]]]]){
 const v=await get('/api/results?event='+id);
 assert.deepEqual(v.sections.slice(n).map(s=>s.rows.map(r=>r.cells)),expected);
}
const rosnowo11=await get('/api/results?event=archive-2011-01-08-rosnowo-national-podlodowe');
assert.deepEqual(rosnowo11.rows.map(r=>[r.round_key,r.last_name,r.placing,r.weight_g,r.sector_points]),[
 ['overall','Pykało',3,2210,8],['overall','Fabisiak',13,1265,14],
 ['T1','Pykało',5,680,5],['T1','Fabisiak',9,500,9],
 ['T2','Pykało',3,1530,3],['T2','Fabisiak',5,765,5]
]);
assert.equal(rosnowo11.sections[1].headers[0],'Miejsce w sektorze');
assert.equal(rosnowo11.sections[3].source_url,rosnowo11.event.source_url+'#page=4');
for(const [id,teamSections,expected] of [
 ['archive-2014-06-28-zegrze-okreg-spinning-mo',3,[
  ['Lisowski',[[13,5,1080],[5,2,1320]]],['Sobczak',[[4,2,1630],[38,13,620]]]
 ]],
 ['archive-2015-06-27-zegrze-okreg-spinning-mo',4,[
  ['Kozak',[[9,3,750],[2,1,1310],[24,8,370]]]
 ]],
 ['archive-2016-06-04-zegrze-okreg-spinning-mo',5,[
  ['Sobczak',[[60,24,270],[15,5.5,170],[16,6,790]]],['Kozak',[[63,25,260],[15,5.5,170],[26,9,580]]]
 ]]
]){
 const v=await get('/api/results?event='+id);
 for(const [name,rows] of expected)assert.deepEqual(v.rows.filter(r=>r.last_name===name&&r.round_key!=='overall').map(r=>[r.placing,r.sector_points,r.historical_points]),rows);
 const round=v.sections.find(s=>s.label==='Seniorzy – tura 1 – klasyfikacja indywidualna');
 assert.deepEqual(round.headers.slice(3,7),['Sektor','Miejsce w sektorze','Numer startowy','Numer łodzi']);
 assert.equal(v.sections.slice(0,teamSections).filter(s=>s.rows.every(r=>r.player_id===null)).length,teamSections);
 for(const section of v.sections.filter(s=>s.label.startsWith('Juniorzy – tura')))assert(section.headers.includes('Numer podsektora')&&!section.headers.includes('Miejsce w turze'));
}
const warsaw14=await get('/api/results?event=archive-2014-09-05-zegrze-national-spinning-gpp');
assert.deepEqual(warsaw14.rows.map(r=>[r.last_name,r.round_key,r.placing,r.sector_points,r.historical_points]),[
 ['Frąckiewicz','overall',85,80,900],['Tyszkiewicz','overall',87,81,870],
 ['Tyszkiewicz','T1',79,40,590],['Frąckiewicz','T1',90,45,220],
 ['Frąckiewicz','T2',69,35,680],['Tyszkiewicz','T2',82,41,280]
]);
assert.deepEqual(warsaw14.sections[0].rows.map(r=>[r.placing,r.cells.at(-1)]),[[85,'8'],[87,'9']]);
assert.equal(warsaw14.sections[0].headers.at(-1),'Ryby [szt.]');
assert.deepEqual(warsaw14.sections.slice(-3).map(s=>s.rows[0].cells),[
 ['36','WKS Siódemka Warszawa','22,7','810','85'],
 ['35','WKS Siódemka Warszawa','25,7','960','76'],
 ['36','WKS Siódemka Warszawa','25,7','1770','161']
]);
const spin12Proof=require('./archive-national-spinning-2012-round-places.json').events;
let historicRoundPlaces=0,unclassifiedRounds=0;
for(const [id,entries] of Object.entries(spin12Proof)){
 const live=await get('/api/results?event='+id);
 for(const [round,name,sector,fishPts,printed] of entries){
  const [first,last]=name.split(' '),expected=fishPts?Number(printed.replace(',','.')):null;
  const row=live.rows.find(r=>r.round_key===round&&r.first_name===first&&r.last_name===last);
  assert(row?.player_id,id+' '+name);
  const wisla2=id==='archive-2012-06-09-national-spinning-gpp-dolna-wisla'&&round==='T2';
  assert.equal(row.placing,wisla2?(first==='Jan'?1:14):expected,id+' '+name);
  if(wisla2)assert(row.historical_note.includes('2012_II.pdf#page=5'));
  assert.equal(row.historical_points,fishPts?Number(fishPts.replace(/ /g,'')):null);
  const sec=live.sections.find(s=>s.label.startsWith('Tura '+round.slice(1)+' – wyniki Koła'));
  assert.equal(sec.headers[0],'Miejsce w sektorze');
  assert.deepEqual(sec.rows.find(r=>r.cells[1]===name).cells.filter((_,i)=>[0,3,4,6].includes(i)),
   [expected===null?'—':String(expected).replace('.',','),fishPts,printed,sector]);
  if(wisla2){
   assert.deepEqual(sec.headers.slice(-4),['Miejsce w turze','Numer startowy','Numer łodzi','Ryby [szt.]']);
   assert.deepEqual(sec.rows.find(r=>r.cells[1]===name).cells.slice(-4),first==='Jan'?['1','54','—','8']:['14','49','19','2']);
  }
  if(expected===null)unclassifiedRounds++;else historicRoundPlaces++;
 }
}
assert.equal(historicRoundPlaces,24);
assert.equal(unclassifiedRounds,11);
const otherSectorProof=require('./archive-national-sector-place-proofs.json').events;
let exactSectorPlaces=0,unrankedSectorStarts=0;
for(const [id,entries] of Object.entries(otherSectorProof)){
 const live=await get('/api/results?event='+id);
 for(const [round,name,station,fishPts,printed,expected] of entries){
  const [first,last]=name.split(' '),row=live.rows.find(r=>r.round_key===round&&r.first_name===first&&r.last_name===last);
  assert(row?.player_id,id+' '+name);
  const isLupawa=id==='archive-2024-10-17-national-mucha-mp', isWholeRound=isLupawa&&round==='T1';
  assert.equal(row.placing,isWholeRound&&name==='Jakub Ludwiniak'?37:expected,id+' '+name);
  assert.equal(row.historical_points,/^[0-9]/.test(fishPts)?Number(fishPts.replace(/ /g,'')):null);
  const sec=live.sections.find(s=>s.label.startsWith('Tura '+round.slice(1)+(isLupawa?' (':' –'))&&s.rows.some(r=>r.cells[1]===name));
  assert.equal(sec.headers[0],isWholeRound?'Miejsce w turze':'Miejsce w sektorze');
  const c=sec.rows.find(r=>r.cells[1]===name).cells;
  if(isWholeRound)assert.equal(c[0],expected===null?'NK':'37');
  assert.equal(c[sec.headers.indexOf('Miejsce w sektorze')],expected===null?(isLupawa?'NK':'—'):String(expected).replace('.',','));
  assert.equal(c[sec.headers.indexOf('Stanowisko')>=0?sec.headers.indexOf('Stanowisko'):sec.headers.indexOf('Sektor')],station);
  assert.equal(c[sec.headers.indexOf('Punkty sektorowe')],printed);
  if(expected===null)unrankedSectorStarts++;else exactSectorPlaces++;
 }
}
assert.equal(exactSectorPlaces,21);
assert.equal(unrankedSectorStarts,7);
const wykrot17=await get('/api/results?event=archive-2017-04-22-national-splawik-mp-wykrot');
assert.equal(wykrot17.event.scope,'national');
assert.equal(wykrot17.event.gp,0);
assert.deepEqual(wykrot17.rows.map(r=>[r.round_key,r.placing,r.weight_g,r.historical_points]),[['overall',12,1020,13],['T1',11,765,6],['T2',13,255,7]]);
assert.equal(new Set(wykrot17.rows.map(r=>r.player_id)).size,1);
assert(wykrot17.rows.every(r=>r.player_id&&r.first_name==='Krzysztof'&&r.last_name==='Sikorski'));
assert.deepEqual(wykrot17.sections.map(s=>s.rows[0].cells),[["12", "Krzysztof Sikorski", "1020", "13", "765"], ["11", "Krzysztof Sikorski", "B-2", "6", "765", "0"], ["13", "Krzysztof Sikorski", "B-8", "7", "255", "0"]]);
const darlowskaPlaza=await get('/api/results?event=archive-2010-08-28-national-morskie-darlowska-plaza');
assert.equal(darlowskaPlaza.event.scope,'national');
assert.equal(darlowskaPlaza.event.gp,0);
assert.deepEqual(darlowskaPlaza.sections[0].rows[0].cells,['1','Piotr Kozak','1740']);
assert(darlowskaPlaza.rows[0].player_id);
assert.equal(darlowskaPlaza.rows[0].weight_g,null); // verified single fish, not overall catch weight
const ustka11=await get('/api/results?event=archive-2011-06-17-national-morskie-gpp-ustka');
assert.equal(ustka11.event.scope,'national');
assert.deepEqual(ustka11.sections[0].rows[0].cells,['5','Piotr Kozak','WKS Okręg Mazowiecki','166']);
assert(ustka11.rows[0].player_id);
const ustka12=await get('/api/results?event=archive-2012-06-22-national-morskie-gpp-ustka');
assert.equal(ustka12.event.scope,'national');
assert.equal(ustka12.event.gp,0);
assert.deepEqual(ustka12.sections.map(x=>x.rows.length),[4,4,4]);
assert.deepEqual(ustka12.sections[2].rows.map(x=>x.cells.filter((_,idx)=>idx!==2)),[['33','Piotr Nowakowski','47','272','16'],['41','Michejasz Kujanek','64','252','17'],['46','Jacek Dorant','44','261','18'],['50','Piotr Kozak','49','175','18']]);
assert(ustka12.rows.every(x=>x.player_id));
assert.deepEqual(ustka12.sections[1].rows.find(r=>r.cells[1]==='Michejasz Kujanek').cells,['—','Michejasz Kujanek','Siódemka Warszawa','—','0','14']);
const darlow11=await get('/api/results?event=archive-2011-02-11-national-morskie-gpp');
assert.deepEqual(darlow11.sections[0].rows.map(x=>x.cells),[['4','Jacek Dorant','WKS Siódemka Warszawa','C','1','10','212','4'],['66','Mateusz Szabelski','WKS Siódemka Warszawa','A','12','—','52','1']]);
const darlow12=await get('/api/results?event=archive-2012-05-08-national-morskie-mp');
assert.deepEqual(darlow12.sections.map(x=>x.rows.map(r=>r.placing)),[[4,17,64,81],[4,19,69,96],[2,11],[1,14]]);
assert(darlow12.rows.every(x=>x.player_id&&x.weight_g===null));
assert.equal(darlow12.rows.find(x=>x.last_name==='Kujanek').sector_points,7);
assert.equal(darlow12.rows.find(x=>x.last_name==='Kujanek').historical_points,1839);
assert.equal((await get('/api/results?event=archive-2010-02-06-national-morskie-gpp-darlowo')).rows[0].placing,7);
const dar13k=await get('/api/results?event=archive-2013-02-15-national-morskie-gpp-darlowo');
assert.deepEqual(dar13k.sections[2].rows.map(x=>x.placing),[26,29,33,35]);
for(const [v,known] of [
 [ustka12,[['overall',50,175,18],['T1',7,116,7],['T2',11,59,11]]],
 [dar13k,[['overall',26,1515,11],['T1',3,905,3],['T2',8,610,8]]]
]){
 assert.equal(v.rows.length,12);
 assert.deepEqual(v.rows.filter(r=>r.last_name==='Kozak').map(r=>[r.round_key,r.placing,r.historical_points,r.sector_points]),known);
 assert(v.rows.every(r=>r.player_id&&r.weight_g===null&&r.sector_points>0));
 assert(v.sections.every(s=>s.rows.find(r=>r.cells[1]==='Piotr Kozak').cells[2]==='Konger 2 Żoliborz Warszawa'));
}

const narew09=await get('/api/results?event=archive-2009-06-13-okreg-spinning-nowy-dwor');
assert.equal(narew09.event.scope,'district');
assert.deepEqual(narew09.sections.map(x=>x.rows[0].cells),[['1','Adam Dąbrowski','Koło nr 7 Warszawa Ochota','565'],['3','Koło nr 7 Warszawa Ochota','905','58']]);
assert(narew09.rows[0].player_id);
const leba12Both=await get('/api/results?event=archive-2012-11-24-leba-national-morskie-gpp');
assert.deepEqual(leba12Both.sections.map(x=>x.rows[0].cells),[['10','Piotr Kozak','8','—'],['3','Piotr Kozak','6','276']]);
assert(leba12Both.rows.every(x=>x.player_id&&x.round_key!=='overall'));
for(const [id,expected] of Object.entries({
 "archive-2012-05-11-national-spinning-gpp-san": [
  [
   "450",
   "86,0",
   "27,6"
  ],
  [
   "600",
   "85,0",
   "30,3"
  ]
 ],
 "archive-2012-06-09-national-spinning-gpp-dolna-wisla": [
  [
   "200",
   "78,0",
   "21,6"
  ]
 ],
 "archive-2012-08-04-national-spinning-gpp-odra": [
  [
   "160",
   "84,0",
   "19,5"
  ],
  [
   "540",
   "72,0",
   "20,4"
  ]
 ],
 "archive-2012-09-08-national-spinning-gpp-turawa": [
  [
   "—",
   "90,0",
   "—"
  ],
  [
   "2 150",
   "48,0",
   "57,9"
  ]
 ],
 "archive-2012-09-22-national-spinning-gpp-szczecinek": [
  [
   "460",
   "43,0",
   "24,2"
  ],
  [
   "840",
   "11,0",
   "22,6"
  ]
 ],
 "archive-2012-08-17-national-spinning-klubowe-mp-bronislawow": [
  [
   "790",
   "70,0",
   "35,3"
  ],
  [
   "2 420",
   "60,5",
   "32,8"
  ],
  [
   "320",
   "85,0",
   "23,6"
  ]
 ],
 "archive-2013-05-25-national-spinning-lajkonika": [
  [
   "1 385",
   "17,0",
   "40,5"
  ],
  [
   "—",
   "90,0",
   "—"
  ]
 ]
})){
 const result=await get('/api/results?event='+id);
 const finals=result.sections.filter(s=>s.label==='Klasyfikacja końcowa drużynowa – Koło nr 7');
 const rounds=result.sections.filter(s=>s.label.endsWith('wynik drużyny (bez miejsca w protokole)'));
 assert.equal(result.fit_compact_tables,true,id);
 assert.deepEqual(rounds.map(x=>x.rows[0].cells.slice(2)),expected,id);
 assert(rounds.every(x=>x.source_url===finals[0].source_url&&x.rows[0].player_id===null&&x.rows[0].cells[0]==='—'),id);
}
for(const [id,count,expected,page] of [
  ["archive-2012-05-11-national-spinning-gpp-san", 6, ["37", "WKS SIÓDEMKA Warszawa", "1 050", "171,0", "30,3"], "7"],
  ["archive-2012-06-09-national-spinning-gpp-dolna-wisla", 6, ["17", "WKS SIÓDEMKA Warszawa", "4 150", "86,0", "69,7"], "5"],
  ["archive-2012-08-04-national-spinning-gpp-odra", 6, ["35", "WKS SIÓDEMKA Warszawa", "700", "156,0", "20,4"], "5"],
  ["archive-2012-09-08-national-spinning-gpp-turawa", 6, ["26", "WKS SIÓDEMKA Warszawa", "2 150", "138,0", "57,9"], "5"],
  ["archive-2012-09-22-national-spinning-gpp-szczecinek", 6, ["5", "WKS SIÓDEMKA Warszawa", "1 300", "54,0", "24,2"], "5"],
  ["archive-2012-08-17-national-spinning-klubowe-mp-bronislawow", 12, ["27", "WKS SIÓDEMKA Warszawa-Ochota", "3 530", "215,5", "35,3"], "6"],
  ["archive-2013-05-25-national-spinning-lajkonika", 9, ["12", "WKS SIÓDEMKA Warszawa", "1 385", "107,0", "40,5"], "5"]
]){
  const result=await get('/api/results?event='+id);
  assert.equal(result.event.scope,'national',id);
  assert.equal(result.event.gp,0,id);
  const finals=result.sections.filter(s=>s.label==='Klasyfikacja końcowa drużynowa – Koło nr 7');
  assert.equal(finals.length,1,id);
  assert(finals[0].source_url.endsWith('#page='+page),id);
  assert.equal(finals[0].headers.at(-1),'Najdłuższa ryba [cm]',id);
  assert.equal(finals[0].rows[0].player_id,null,id);
  assert.deepEqual(finals[0].rows[0].cells,expected,id);
  assert.equal(result.rows.length,count,id);
  if(id.endsWith('gpp-dolna-wisla')){
    const teamRound=result.sections.find(s=>s.label==='Tura 2 – klasyfikacja drużynowa');
    assert.deepEqual(teamRound.rows,[{placing:2,player_id:null,cells:['2','WKS SIÓDEMKA Warszawa','3 950','8,0','69,7']}]);
    assert(teamRound.source_url.endsWith('2012_II.pdf#page=9'));
  }
}
for(const [id,date,title,venue,rank,source] of [
  ["archive-2009-01-31-national-morskie-darlowo", "2009-01-31", "Ogólnopolski Morski Puchar Burmistrza Darłowa (31.01–1.02.2009)", "Darłowo, Morze Bałtyckie", 2, "https://zmigm.org.pl/wp-content/uploads/2025/06/czasmorza_37.pdf#page=9"],
  ["archive-2009-09-12-national-morskie-leba", "2009-09-12", "Morskie Grand Prix Polski – Puchar Burmistrza Łeby (12–13.09.2009)", "Łeba, Morze Bałtyckie", 3, "https://pzw-fabryczna.pl/puchar-burmistrza-eby-fabryczna-na-podium/"],
  ["archive-2010-05-13-national-morskie-mp-darlowo", "2010-05-13", "XXVIII Morskie Mistrzostwa Polski – Darłowo (13–16.05.2010)", "Darłowo–Darłówko, Morze Bałtyckie", 3, "https://www.infodarlowo.pl/artykul/1684.html"],
  ["archive-2010-national-morskie-leba", "2010", "Morskie Grand Prix Polski – Puchar Burmistrza Łeby (wrzesień 2010)", "Łeba, Morze Bałtyckie", 3, "https://pzw.org.pl/pliki/prezentacje/1562/cms/szablony/8710/pliki/biuletyn_sportowy_2011.pdf#page=12"]
]){
  const result=await get('/api/results?event='+id);
  assert.equal(result.event.scope,'national',id);
  assert.equal(result.event.gp,0,id);
  assert.equal(result.event.event_date,date,id);
  assert.equal(result.event.title,title,id);
  assert.equal(result.event.venue,venue,id);
  assert(result.event.notes.includes(source),id);
  assert.deepEqual(result.sections.map(s=>s.rows.map(r=>r.cells)),[[[String(rank),'Piotr Kozak']]],id);
  assert.equal(result.sections[0].headers[0],'Miejsce w sektorze',id);
  assert.equal(result.rows.length,1,id);
  assert.equal(result.rows[0].round_key,'Sektor (tura nieznana)',id);
  assert.equal(result.rows[0].placing,rank,id);
  assert.equal(result.rows[0].weight_g,null,id);
  assert.equal(result.rows[0].historical_points,null,id);
  assert(result.rows[0].player_id,id);
}
const lebaEu=await get('/api/results?event=archive-2013-06-27-national-morskie-me-leba');
assert.equal(lebaEu.event.scope,'national');
assert.equal(lebaEu.event.gp,0);
assert.equal(lebaEu.event.event_date,'2013-06-27');
assert.deepEqual(lebaEu.sections.map(s=>s.rows.map(r=>r.placing)),[[23],[35],[33],[5],[2],[4]]);
assert.equal(lebaEu.sections[2].headers.at(-1),'Suma miejsc w turach');
assert.deepEqual(lebaEu.sections[2].rows[0].cells,['33','Piotr Kozak','Polska B','3','129','45','159','58']);
assert.deepEqual(lebaEu.sections[5].rows[0].cells,['4','Polska B','42','1 813','2 233','148','7','69']);
assert.deepEqual(lebaEu.sections.slice(3).map(s=>s.source_url.split('#page=')[1]),['2','3','1']);
assert.deepEqual(lebaEu.rows.map(x=>[x.round_key,x.placing,x.historical_points,x.weight_g]),[['overall',33,159,null],['T1',23,159,null],['T2',35,0,null]]);
assert(new Set(lebaEu.rows.map(x=>x.player_id)).size===1&&lebaEu.rows.every(x=>x.player_id&&x.last_name==='Kozak'));
for(const [id,n,levels] of [
  ['archive-2010-09-25-okreg-morskie-gpx',6,[]],
  ['archive-2011-08-24-okreg-morskie-gpx',18,[[6,10]]],
  ['archive-2012-03-24-darlowo-okreg-morskie-mo',15,[[4],[10],[10]]],
]){
  const v=await get('/api/results?event='+id);
  assert.equal(v.event.scope,'district',id);
  assert.equal(v.event.gp,0,id);
  assert.equal(v.rows.length,n,id);
  assert(v.rows.every(r=>r.player_id&&r.weight_g===null),id);
  assert.deepEqual(v.sections.filter(s=>s.label.includes('drużynow')).map(s=>s.rows.map(r=>r.placing)),levels,id);
  if(id.startsWith('archive-2010')){
    assert.deepEqual(v.rows.filter(r=>r.round_key==='overall').map(r=>r.placing),[4,22]);
    assert(!v.rows.some(r=>r.last_name==='Kozak'));
  }else if(id.includes('2011')){
    assert.deepEqual(v.rows.filter(r=>r.last_name==='Soszka').map(r=>r.placing),[36,19,13]);
    assert.equal(v.rows.find(r=>r.round_key==='overall'&&r.last_name==='Nowakowski').placing,11);
  }else{
    const kozak=v.rows.filter(r=>r.last_name==='Kozak');
    assert.deepEqual(kozak.map(r=>[r.round_key,r.placing,r.historical_points]),[['overall',3,721],['T1',16,496],['T2',2,225]]);
    assert.deepEqual(v.sections[2].rows.map(r=>r.cells),[['10','k-7 Warszawa Ochota','23','983','48,2','1213','68']]);
    assert.deepEqual(v.rows.filter(r=>r.round_key==='T2'&&r.placing===null).map(r=>r.last_name),['Kujanek','Nowakowski']);
  }
}
const wl12=await get('/api/results?event=archive-2012-09-22-okreg-morskie-gpx');
assert.equal(wl12.event.venue,'Władysławowo, Morze Bałtyckie');
assert.equal(wl12.event.scope,'district');
assert.equal(wl12.event.gp,0);
assert.deepEqual(wl12.rows.map(r=>[r.placing,r.historical_points,r.sector_points,r.weight_g]),[[2,870,1,null],[9,658,5,null],[17,574,9,null],[22,386,11,null]]);
assert.deepEqual(wl12.sections[1].rows[0].cells.slice(0,7),['1','Koło nr 7 Warszawa Ochota','38','1 722','59,2','2 102','15']);
const leba11=await get('/api/results?event=archive-2011-03-26-baltyk-okreg-morskie-mo');
assert.equal(leba11.event.venue,'Łeba, Morze Bałtyckie');
assert.deepEqual(leba11.sections.map(s=>s.rows.length),[7,7,7,2]);
const soszka11=leba11.rows.filter(r=>r.last_name==='Soszka');
assert.deepEqual(soszka11.map(r=>[r.round_key,r.placing,r.historical_points]),[['overall',55,52],['T1',55,0],['T2',38,52]]);
assert(new Set(soszka11.map(r=>r.player_id)).size===1&&soszka11.every(r=>r.player_id));
assert.deepEqual(leba11.sections[3].rows.map(r=>r.placing),[3,7]);
const dar10MO=await get('/api/results?event=archive-2010-03-28-darlowo-okreg-morskie-mo');
assert.equal(dar10MO.event.scope,'district');
assert.equal(dar10MO.event.gp,0);
assert.deepEqual(dar10MO.sections.map(s=>s.rows.map(r=>r.placing)),[[16],[56,56,56,56,56]]);
assert.equal(dar10MO.rows.length,5);
assert(dar10MO.rows.every(r=>r.player_id&&r.historical_points===0&&r.weight_g===null));
const pom13=await get('/api/results?event=archive-2013-09-28-national-morskie-gpp-pomorzanki');
assert.equal(pom13.event.scope,'national');
assert.equal(pom13.event.gp,0);
assert.deepEqual(pom13.sections.map(s=>s.rows.map(r=>r.placing)),[[21,42,44,60],[17,36,41,49],[31,34,43,58]]);
assert.equal(pom13.rows.length,12);
assert(pom13.rows.every(r=>r.player_id&&r.weight_g===null));
assert.deepEqual(pom13.rows.filter(r=>r.round_key==='overall').map(r=>r.historical_points),[843,693,491,437]);
const pz9Partial=await get('/api/results?event=archive-2009-okreg-morskie-mo');
assert.equal(pz9Partial.event.scope,'district');
assert.equal(pz9Partial.event.event_date,'2009');
assert.equal(pz9Partial.event.gp,0);
assert.deepEqual(pz9Partial.sections[0].rows[0].cells,['6','Piotr Kozak']);
assert(pz9Partial.rows[0].player_id);
const ice09Partial=await get('/api/results?event=archive-2009-okreg-podlodowe-mo');
assert.equal(ice09Partial.event.event_date,'2009');
assert.equal(ice09Partial.event.gp,0);
assert.deepEqual(ice09Partial.rows,[]);
assert.deepEqual(ice09Partial.sections[0].rows[0].cells,['4','Nie podano w źródle','Piotr Kozak, Maciej Fabisiak, Rafał Pykało']);
assert(ice09Partial.event.notes.includes('bez nazwy drużyny ani numeru koła'));
const narew12Partial=await get('/api/results?event=archive-2012-okreg-spinning-ndm-puchar-burmistrza');
assert.equal(narew12Partial.event.scope,'district');
assert.equal(narew12Partial.event.event_date,'2012');
assert.equal(narew12Partial.event.gp,0);
assert.deepEqual(narew12Partial.rows,[]);
assert.deepEqual(narew12Partial.sections[0].rows.map(r=>r.cells),[
 ['2','Koło 7 Warszawa Ochota IV','550','43,5'],['3','Koło 7 Warszawa Ochota III','1 220','65,0'],
 ['5','Koło 7 Warszawa Ochota I','470','76,0'],['11','Koło 7 Warszawa Ochota II','350','111,0']]);
const wl13=await get('/api/results?event=archive-2013-03-16-okreg-wladyslawowo-morskie-mo');
assert.equal(wl13.event.event_date,'2013-03-23');
assert.equal(wl13.event.gp,0);
assert.deepEqual(wl13.sections.map(s=>s.rows.map(r=>r.placing)),[[1,5],[2,4],[1,5],[2,12,15,18,21,26],[5,7,18,19,30,35],[3,8,15,16,23,31]]);
assert.deepEqual(wl13.rows.filter(r=>r.last_name==='Nowakowski').map(r=>[r.round_key,r.placing,r.sector_points,r.station??'']),[['overall',2,null,''],['T1',5,2,'3'],['T2',3,1,'19']]);
assert(wl13.event.notes.includes('file-3642.pdf'));
assert.equal(wl13.rows.length,18);
const mkSea12=await get('/api/results?event=archive-2012-morskie-mk');
assert.equal(mkSea12.event.venue,'Darłówek, Morze Bałtyckie');
assert(mkSea12.event.notes.includes('pojedynczego dorsza ponad 14 kg'));
assert(mkSea12.rows.every(r=>r.weight_g===null));
const dar19=await get('/api/results?event=archive-2019-05-09-national-morskie-mp');
assert.equal(dar19.event.gp,0);
assert.deepEqual(dar19.sections.map(s=>s.rows.map(r=>r.placing)),[
 [8,30,36,70],[14,22,53,58],[25,28,58,89],[2,3,42,73],[1,2,9],[1,9,21],[1,9,19],[1,8,11]]);
assert.deepEqual(dar19.rows.filter(r=>r.last_name==='Seń').map(r=>[r.round_key,r.placing,r.sector_points]),[['overall',8,null],['T1',14,3],['T2',28,5],['T3',2,1]]);
assert(dar19.rows.every(r=>r.player_id&&r.weight_g===null));
for(const [id,count,plans] of [
 ['archive-2016-05-12-national-morskie-mp',28,[[18,30,35,40,47,57,85],[1,4,23,49,51,71,81],[7,23,41,45,52,70,85],[7,9,13],[3,7,20],[5,7,17],[5,6,10]]],
 ['archive-2017-05-18-national-morskie-mp',21,[[3,27,28,35,50,58,61],[37,38,58,60,67,73,82],[4,6,11,19],[2,5,11,24],[3,6,11,22]]],
 ['archive-2018-05-10-national-morskie-mp',24,[[5,7,20,43,66,87],[3,20,25,68,69,70],[8,33,34,51,60,61],[1,11,15,18],[6,7,9,13],[1,2,3,18],[1,2,10,14]]],
]){
 const v=await get('/api/results?event='+id);
 assert.equal(v.rows.length,count,id);
 assert.equal(v.event.gp,0,id);
 assert.deepEqual(v.sections.slice(1).map(s=>s.rows.map(r=>r.placing)),plans,id);
 assert(v.rows.filter(r=>r.round_key!=='overall').every(r=>r.player_id&&r.station&&r.sector_points!==null&&r.weight_g===null),id);
}
for (const [id,final,one,two] of [
 ['archive-2014-03-08-national-morskie-gpp',[30,34,50,68],[6,13,49,65],[39,52,57,58]],
 ['archive-2014-06-07-national-morskie-gpp',[3,11,24,42],[5,10,15,43],[12,32,33,36]],
]){
 const v=await get('/api/results?event='+id);
 assert.equal(v.rows.length,12);assert.equal(v.event.gp,0);
 assert.deepEqual(v.sections.map(s=>s.rows.map(r=>r.placing)),[final,one,two],id);
 assert(v.rows.filter(r=>r.round_key!=='overall').every(r=>r.player_id&&r.station&&r.sector_points!==null&&r.weight_g===null));
}
const sea14Finished=await get('/api/results?event=archive-2014-05-16-national-morskie-mp');
assert.deepEqual(sea14Finished.sections.slice(1).map(s=>s.rows.map(r=>r.placing)),[
 [20,28,38,45,104],[4,5,44,75,96],[16,20,21,38,75],[6,15],[5,22],[2,6],[5,9]]);
assert.deepEqual(sea14Finished.rows.filter(r=>r.round_key==='overall').map(r=>r.placing),[3,23,36,48,68]);
assert.equal(sea14Finished.rows.find(r=>r.last_name==='Nowakowski'&&r.round_key==='T3').station,'H-11');assert(sea14Finished.event.notes.includes('sektor G'));
const sea15Finished=await get('/api/results?event=archive-2015-05-07-national-morskie');
assert.equal(sea15Finished.rows.length,28);
assert.deepEqual(sea15Finished.rows.filter(r=>r.last_name==='Szostakiewicz').map(r=>[r.round_key,r.placing,r.historical_points]),[['overall',8,2039],['T1',4,829],['T2',3,568],['T3',3,642]]);
assert.deepEqual(sea15Finished.sections[4].rows.map(r=>r.placing),[4,5,10,24]);
const leba15=await get('/api/results?event=archive-2015-national-morskie-gpp-leba');
assert.equal(leba15.event.event_date,'2015');assert.equal(leba15.event.scope,'national');assert.equal(leba15.event.gp,0);assert(leba15.event.notes.includes('GKS podaje 16'));
assert(leba15.event.notes.includes('marcu 2015 r. bez podania dni'));
assert.deepEqual(leba15.sections.map(s=>s.rows.length),[6,3,5]);
assert(leba15.sections.slice(0,2).every(s=>s.headers[0]==='Miejsce w sektorze'));
assert.deepEqual(leba15.sections.slice(0,2).map(s=>s.rows.map(r=>r.placing)),[[3,4,5,12,13,14],[8,12,13]]);
assert(leba15.sections[2].rows.every(r=>r.player_id===null));
assert(leba15.rows.every(r=>r.placing===r.sector_points&&r.player_id&&r.weight_g===null&&r.historical_points>0&&r.sector_points>0));
const nielisz13=await get('/api/results?event=archive-2013-06-22-national-spinning-gpp-nielisz');
assert.deepEqual(nielisz13.rows.filter(r=>r.round_key!=='overall').map(r=>[r.round_key,r.placing]),[['T1',null],['T2',6]]);
assert.deepEqual(leba15.rows.filter(r=>r.last_name==='Szostakiewicz').map(r=>[r.round_key,r.historical_points,r.sector_points]),[['T1',279,4],['T2',53,12]]);
const dar16early=await get('/api/results?event=archive-2016-national-morskie-gpp-puchar-darlowa');
assert.equal(dar16early.event.event_date,'2016-03-04');assert.equal(dar16early.event.scope,'national');assert.equal(dar16early.event.gp,0);
assert.deepEqual(dar16early.sections.map(s=>s.rows.length),[6,6,1,2]);
assert(dar16early.sections[3].rows.every(r=>r.player_id===null));
assert(dar16early.rows.every(r=>(r.round_key==='overall'?r.placing===3:r.placing===r.sector_points)&&r.player_id&&r.weight_g===null&&r.historical_points>0));
assert.deepEqual(dar16early.rows.filter(r=>r.last_name==='Janiak').map(r=>[r.round_key,r.placing,r.historical_points]),[['overall',3,1708],['T1',2,961],['T2',2,747]]);
const season15Marine=await get('/api/results?event=archive-2015-national-morskie-gpp');
assert.deepEqual(await get('/api/results?event=archive-2015-national-morskie-gpp-roczna'),season15Marine);
assert.equal(season15Marine.event.id,'archive-2015-national-morskie-gpp');
assert(season15Marine.event.notes.includes('24. miejsce Piotra Kozaka'));
assert.deepEqual(app.db.prepare("SELECT id FROM pzw7_player_events WHERE id IN ('archive-2015-national-morskie-gpp','archive-2015-national-morskie-gpp-roczna')").all().map(r=>r.id),['archive-2015-national-morskie-gpp']);
assert.equal(season15Marine.event.gp,0);
assert.deepEqual(season15Marine.rows.map(r=>r.placing),[8,10,15,25,35,51,57]);
assert(season15Marine.rows.every(r=>r.player_id&&r.weight_g===null));
const mp19=await get('/api/results?event=archive-2019-02-24-national-podlodowe-laczna');
assert.deepEqual(mp19.sections[0].rows.map(r=>r.placing),[2,17,24,89,115]);
const mp15=await get('/api/results?event=archive-2015-02-12-national-podlodowe');
assert.deepEqual(mp15.sections[0].rows.map(r=>r.placing),[52,69,70,72,111]);
const zimMp15=mp15.sections[1].rows.find(r=>r.cells[1]==='Piotr Zimniewicz');
assert.equal(zimMp15.placing,100);
assert.deepEqual(zimMp15.cells,['100','Piotr Zimniewicz','D','20,5','15','155','20.5']);
for(const [date,expected] of [
 ['2015-02-12',[[32,7,1060],[95,19,50],[74,15,1825]]],
 ['2016-01-14',[[75,16,0],[85,17,175],[41,9,2500]]],
 ['2016-01-28',[[14,3,225],[70,14.5,115],[58,12,2170]]],
 ['2017-01-26',[[51,11,555],[33,7,1290],[23,5,1195]]],
 ['2017-02-09',[[29,6,40],[57,12.5,0],[51,11,105]]],
 ['2019-02-07',[[8,2,1130],[64,13,75],[4,1,1730]]],
 ['2019-02-21',[[45,10,535],[5,1,940],[47,10,1125]]]
]){
 const v=await get('/api/results?event=archive-'+date+'-national-podlodowe');
 assert.deepEqual(v.rows.filter(r=>r.first_name==='Maciej'&&r.last_name==='Fabisiak'&&r.round_key!=='overall').map(r=>[r.round_key,r.placing,r.sector_points,r.weight_g]),expected.map((r,i)=>['T'+(i+1),...r]));
 assert(v.sections.slice(1,4).every(s=>s.headers[0]==='Miejsce w turze'));
 assert.equal(v.sections.filter(s=>s.label.startsWith('Drużynowa')||s.label.includes('drużynowa')).length,4);
 if(date==='2016-01-14'){
  const t=v.sections[2];const row=t.rows.find(r=>r.cells[1]==='Rafał Pykało');
  assert.equal(row.cells[t.headers.indexOf('Miejsce w sektorze')],'5');
  assert.equal(row.cells[t.headers.indexOf('Pkt sektorowe')],'6');
  assert.equal(row.cells[t.headers.indexOf('Punkty karne')],'5');
 }
 if(date==='2016-01-28'||date.startsWith('2017'))assert(v.sections.slice(1,4).every(s=>!s.headers.includes('Miejsce w sektorze')));
}
const mp16=await get('/api/results?event=archive-2016-01-31-national-podlodowe-laczna');
assert.deepEqual(mp16.sections[0].rows.map(r=>r.placing),[20,32,60,64,65,69]);
const mp17=await get('/api/results?event=archive-2017-02-12-national-podlodowe-laczna');
assert.deepEqual(mp17.sections[0].rows.map(r=>r.placing),[19,36,48,87]);
const sea13=await get('/api/results?event=archive-2013-05-09-national-morskie');
assert.deepEqual(sea13.sections.map(s=>s.rows.map(r=>r.placing)),[[2],[4],[1],[2],[3]]);
assert.deepEqual(sea13.sections.slice(0,3).map(s=>s.rows[0].cells),[
 ['2','Piotr Kozak','Henryk SZ','12'],['4','Piotr Kozak','Złota Rybka','4'],['1','Piotr Kozak','Shannon','—']]);
assert.equal(sea13.sections[3].rows[0].cells[1],'Piotr Kozak');
assert.deepEqual(sea13.sections[4].rows[0].cells,['3','WKS Siódemka Warszawa']);
assert(sea13.sections[4].source_url.endsWith('file-3642.pdf#page=60'));
assert.deepEqual(sea13.rows.map(r=>[r.round_key,r.placing]),[['overall',2],['T1 (sektor)',2],['T2 (sektor)',4],['T3 (sektor)',1]]);
assert(sea13.rows.every(r=>r.player_id&&r.weight_g===null));
const spmp24=await get('/api/results?event=archive-2024-10-18-national-spinning-mp');
assert.deepEqual(spmp24.sections[0].rows.map(r=>[r.placing,r.cells[2]]),[[2,'Daniel Sobczak'],[2,'Adam Dąbrowski']]);
const sp23=await get('/api/results?event=archive-2023-10-13-national-spinning-gpp');
assert.deepEqual(sp23.sections[0].rows.map(r=>r.placing),[3,3,54,54]);
const sp21=await get('/api/results?event=archive-2021-09-03-national-spinning-gpp');
assert.deepEqual(sp21.sections[0].rows.map(r=>r.placing),[2,2]);
const fly19=await get('/api/results?event=archive-2019-10-04-national-mucha-mp');
assert.deepEqual(fly19.rows.filter(r=>r.round_key==='overall').map(r=>r.placing).sort((a,b)=>a-b),[18,145]);
const fly19om=await get('/api/results?event=archive-2019-10-18-okreg-mucha-lupawa');
assert.equal(fly19om.event.scope,'district');assert.deepEqual(fly19om.sections[0].rows.map(r=>r.placing),[1,6]);
const pisz25=await get('/api/results?event=archive-2025-05-24-national-spinning-gpp');
assert.deepEqual(pisz25.sections[0].rows.map(r=>r.placing),[9,9]);
const d16=await get('/api/results?event=archive-2016-05-12-national-morskie-mp');
assert.deepEqual(d16.sections[0].rows.map(r=>r.placing),[4,15,25,45,46,61,72]);
const d14=await get('/api/results?event=archive-2014-05-16-national-morskie-mp');
assert.deepEqual(d14.sections[0].rows.map(r=>r.placing),[3,23,36,48,68]);
const sea12=await get('/api/results?event=archive-2012-08-31-national-morskie-gpp');
assert.equal(sea12.sections[0].rows[0].placing,3);
const w19=await get('/api/results?event=archive-2019-10-04-national-morskie-gpp');
assert.deepEqual(w19.sections[0].rows.map(r=>r.placing),[1,41,50,56]);
assert.deepEqual(w19.sections.slice(2).map(s=>s.rows.map(r=>r.placing)),[[5,15,16]]);
const w17=await get('/api/results?event=archive-2017-10-20-national-morskie-gpp');
assert.equal(w17.event.venue,'Morze Bałtyckie – Władysławowo');
assert(w17.event.notes.includes('terminarz PZW'));
assert.deepEqual(w17.sections.map(s=>s.rows.map(r=>r.placing)),[
 [5,10,12,13,16,40,48],[13,18,22,24,26,44,47],[3,5,12,19,23,26,35],
 [1,6,7,9],[1,2,3,4],[1,2,3,5]
]);
assert(w17.rows.filter(r=>r.round_key!=='overall').every(r=>r.player_id&&r.station&&r.sector_points!==null&&r.weight_g===null));
for (const [id,rounds,teams] of [
 ['archive-2018-03-24-national-morskie-gpp',[[10,18,45,54,55,69],[14,26,55,61,65,66]],[[1,6,17,20],[2,6,15,19],[1,7,18,20]]],
 ['archive-2018-10-12-national-morskie-gpp',[[12,17,35,44,62],[25,34,43,48,51]],[[1,5,10,12],[2,6,14,15],[1,4,12,13]]],
 ['archive-2019-04-04-national-morskie-gpp',[[39,45,47],[14,25,44]],[[11,15],[4,7],[9,10]]],
 ['archive-2019-10-11-national-morskie-gpp',null,[[3,4,12]]],
]){
  const v=await get('/api/results?event='+id);
  if(rounds){
   assert.deepEqual(v.sections.slice(1,3).map(s=>s.rows.map(r=>r.placing)),rounds,id);
   assert(v.rows.filter(r=>r.round_key!=='overall').every(r=>r.player_id&&r.station&&r.sector_points!==null&&r.weight_g===null),id);
  }
  assert.deepEqual(v.sections.slice(rounds?3:2).map(s=>s.rows.map(r=>r.placing)),teams,id);
  assert.equal(v.event.gp,0,id);
}
for (const [id,rounds,teams] of [
 ['archive-2017-03-17-national-morskie-gpp',null,[[1,4,8]]],
 ['archive-2017-09-15-national-morskie-gpp',[[3,5,7,9,18,20,41],[4,9,11,15,22,32,47]],[[1,2,5,6,9],[2,3,4,7,11],[1,2,3,5,11]]],
]){
  const v=await get('/api/results?event='+id);
  if(rounds){
   assert.deepEqual(v.sections.slice(1,3).map(s=>s.rows.map(r=>r.placing)),rounds,id);
   assert(v.rows.filter(r=>r.round_key!=='overall').every(r=>r.player_id&&r.station&&r.sector_points!==null&&r.weight_g===null),id);
  }
  assert.deepEqual(v.sections.slice(rounds?3:2).map(s=>s.rows.map(r=>r.placing)),teams,id);
  assert.equal(v.event.gp,0,id);
}
const nie17=await get('/api/results?event=archive-2017-05-19-national-spinning-eliminacje');
assert.deepEqual(nie17.sections.find(s=>s.label.includes('zawodnicy Koła 7')).rows.map(r=>r.placing),[3,38,null]);
const fly21j=await get('/api/results?event=archive-2021-06-25-national-mucha-mp-juniorzy');
assert.deepEqual(fly21j.sections[0].rows.map(r=>[r.placing,r.cells[1]]),[[3,'Łukasz Lawrence']]);
const om15=await get('/api/results?event=archive-2015-04-11-okreg-kobialka-splawik');
assert.deepEqual(om15.rows.filter(r=>r.round_key==='overall').map(r=>r.placing).sort((a,b)=>a-b),[12,13,18,21,35]);
const sep15=await get('/api/results?event=archive-2015-09-19-okreg-wladyslawowo-morskie-gpx');
const sep16=await get('/api/results?event=archive-2016-09-24-okreg-darlowko-morskie-gpx');
assert.equal(sep15.rows.length,27);assert.equal(sep16.rows.length,27);
assert.deepEqual(sep15.sections[0].rows.map(r=>r.placing),[2,5,10]);
assert.deepEqual(sep16.sections[0].rows.map(r=>r.placing),[2,4,14]);
assert.equal(sep15.rows.find(r=>r.last_name==='Seń'&&r.round_key==='T2').historical_points,1118);
assert(sep15.rows.some(r=>r.last_name==='Srebnik'&&r.source_name==='SREBRNIK Marek'));
assert.deepEqual(sep16.sections[3].rows.find(r=>r.cells[1]==='Piotr Nowakowski').cells.filter((_,i)=>[0,8].includes(i)),['3','8']);
const march15=await get('/api/results?event=archive-2015-03-08-okreg-darlowek-morskie-mo');
assert.equal(march15.event.event_date,'2015-03-08');assert.equal(march15.event.gp,0);
assert.deepEqual(march15.sections[0].rows.map(r=>r.placing),[2,7]);
assert.equal(march15.rows.length,18);
const kozak15= march15.rows.filter(r=>r.first_name==='Piotr'&&r.last_name==='Kozak');
assert.deepEqual(kozak15.map(r=>[r.round_key,r.placing,r.historical_points]),[['overall',3,null],['T1',4,699],['T2',1,314]]);
const marineDarlowko13=await get('/api/results?event=archive-2013-10-19-okreg-darlowko-morskie-gpx');
assert.equal(marineDarlowko13.rows.length,18);
assert.deepEqual(marineDarlowko13.sections[0].rows.map(r=>[r.placing,r.cells[1],r.cells[15],r.cells[16]]),[[2,'Koło 7 Warszawa Ochota I','2 338','35'],[6,'Koło 7 Warszawa Ochota II','1 596','58']]);
const marineSeason13=await get('/api/results?event=archive-2013-okreg-darlowko-morskie-gpx-roczna');
assert.equal(marineSeason13.rows.length,12);
assert.deepEqual(marineSeason13.rows.filter(r=>r.round_key==='overall').map(r=>[r.placing,r.historical_points,r.sector_points,r.weight_g]),[[5,2074,20,null],[9,1775,23,null],[10,2230,25,null],[11,3001,27,null],[16,null,null,null],[22,2193,40,null]]);
assert(marineSeason13.event.notes.includes('16. miejsce')&&marineSeason13.event.notes.includes('15. miejsce'));

assert.equal(marineSeason13.rows.find(r=>r.round_key==='overall'&&r.last_name==='Dorant').placing,16);
assert.deepEqual(marineSeason13.sections[0].rows.map(r=>[r.placing,r.cells[1],r.cells[4],r.cells[5]]),[[3,'Koło 7 Warszawa Ochota I','6 744','79,0'],[4,'Koło 7 Warszawa Ochota II','6 198','88,0']]);
const april16=await get('/api/results?event=archive-2016-04-08-darlowo-okreg-morskie-mo');
assert.equal(april16.event.event_date,'2016-04-08');assert.equal(april16.event.gp,0);
assert.deepEqual(april16.sections[0].rows.map(r=>r.placing),[2,6,15]);
assert.equal(april16.rows.length,27);
assert(april16.event.notes.includes('Nagrodę Fair Play otrzymał Łukasz Nowakowski z Koła nr 7'));
assert(april16.event.notes.includes('file-1528.pdf#page=4'));
const marineDecade16=await get('/api/results?event=archive-2016-okreg-morskie-ranking-dziesieciolecia');
assert.equal(marineDecade16.event.scope,'district');
assert.equal(marineDecade16.event.gp,0);
assert.equal(marineDecade16.event.event_date,'2016');
assert.equal(marineDecade16.event.source_url,'https://ompzw.pl/files/filesfile/1/file-1528.pdf#page=4');
assert.deepEqual(marineDecade16.sections.map(s=>s.rows.map(r=>r.cells)),[[['3','Piotr Kozak']]]);
assert.equal(marineDecade16.rows[0].player_id,april16.rows.find(r=>r.first_name==='Piotr'&&r.last_name==='Kozak').player_id);
assert.equal(marineDecade16.rows[0].weight_g,null);
assert.equal(marineDecade16.rows[0].historical_points,null);

const lipka16=april16.rows.filter(r=>r.first_name==='Mirosław'&&r.last_name==='Lipka Kozanka');
assert.deepEqual(lipka16.map(x=>[x.round_key,x.placing,x.historical_points,x.sector_points]),[['overall',46,994,19],['T1',12,207,12],['T2',7,787,7]]);
assert.equal(new Set([...lipka16,...seaFinal16.rows.filter(x=>x.last_name==='Lipka Kozanka')].map(x=>x.player_id)).size,1);
const kuj16=april16.rows.filter(r=>r.first_name==='Michejasz'&&r.last_name==='Kujanek');
assert.deepEqual(kuj16.map(r=>[r.round_key,r.placing,r.historical_note]),[['overall',null,'Dys'],['T1',14,'Dys'],['T2',14,'Dys']]);
const sen16=april16.rows.find(r=>r.last_name==='Seń'&&r.round_key==='overall');
assert.deepEqual([sen16.placing,sen16.historical_points,sen16.point_label,sen16.source_name],[3,4,'Punkty klasyfikacji','Marcin Seń']);
const oct14=await get('/api/results?event=archive-2014-10-04-okreg-baltyk-morskie-gpx');
assert.equal(oct14.event.scope,'district');assert.equal(oct14.event.gp,0);
assert.deepEqual(oct14.sections[0].rows.map(r=>r.placing),[8,9,10]);
assert.deepEqual(oct14.sections[1].rows.map(r=>r.placing),[10,14,22,26,32,33,34,35,37]);
assert.equal(oct14.rows.length,27);assert(oct14.rows.every(r=>r.weight_g===null));
const dorant14=oct14.rows.filter(r=>r.first_name==='Jacek'&&r.last_name==='Dorant');
assert.equal(new Set(dorant14.map(r=>r.player_id)).size,1);
assert.deepEqual(dorant14.map(r=>[r.round_key,r.placing,r.historical_points]).sort(),[['T1',4,434],['T2',5,312],['overall',10,746]]);
const om16fin=await get('/api/results?event=archive-2016-okreg-splawik-mo-lacznie');
assert.deepEqual(om16fin.sections.map(v=>v.rows.map(r=>r.placing)),[[12],[17],[9,21]]);
const om14fin=await get('/api/results?event=archive-2014-okreg-splawik-mo-lacznie');
assert.deepEqual(om14fin.sections.map(v=>v.rows.map(r=>r.placing)),[[13],[8,50,101],[15],[16,19],[19],[23,31,null]]);
const sea18=await get('/api/results?event=archive-2018-national-morskie-gpp-roczna');
assert.equal(sea18.sections[0].rows[0].cells[1],'Piotr Kozak');assert.equal(sea18.sections[0].rows[0].placing,4);
const rop=await get('/api/results?event=archive-2024-05-10-national-mucha-ropa');
const san24Qual=await get('/api/results?event=archive-2024-05-24-national-mucha-san');
for(const [v,individual,boats] of [
 [rop,[[41,50,null],[18,null,null],[32,null,null],[null,null,null]],[[13,'2940','48'],[17,'910','54'],[null,'—','60'],[17,'3850','102'],[17,'3850','162']]],
 [san24Qual,[[14,16,null],[6,10,null],[null,null,null],[14,18,null]],[[3,'3450','21'],[null,'—','45'],[6,'3490','26'],[9,'3450','66'],[10,'6940','92']]]
]){
 assert.equal(v.rows.length,12);assert(v.rows.every(r=>r.weight_g===null));
 assert.deepEqual(v.sections.slice(0,4).map(s=>s.rows.map(r=>r.placing)),individual);
 assert.deepEqual(v.sections[4].rows.map(r=>[r.placing,...r.cells.slice(3)]),boats);
 assert(v.sections[4].rows.every(r=>r.player_id===null));
}
const qualFly25=await get('/api/results?event=archive-2024-national-mucha-eliminacje-klasyfikacja');
assert.deepEqual(qualFly25.rows.map(r=>[r.last_name,r.placing,r.historical_points]),[['Krawiecki',36,78],['Leuchyk',42,83],['Łabędziewski',49,93]]);
assert.deepEqual(qualFly25.sections[1].rows.map(r=>[r.placing,...r.cells.slice(3)]),[[17,'3850','162'],[10,'6940','92'],[14,'10790','254']]);
for(const [v,name,expected] of [
 [rop,'Krawiecki',[['T1',null,20],['T2',32,14],['T3',null,20],['overall',50,54]]],
 [san24Qual,'Krawiecki',[['T1',10,4],['T2',null,15],['T3',14,5],['overall',16,24]]],
 [san24Qual,'Leuchyk',[['T1',6,2],['T2',null,15],['T3',18,6],['overall',14,23]]]
])assert.deepEqual(v.rows.filter(r=>r.last_name===name).map(r=>[r.round_key,r.placing,r.sector_points]).sort(),expected);

const mf26=await get('/api/results?event=archive-2026-06-13-national-method-feeder-gpp');
assert.equal(mf26.rows.find(r=>r.round_key==='overall'&&r.last_name==='Lech').weight_g,1235);
for(const [id,expected,extra] of [
 ['archive-2026-06-13-national-method-feeder-gpp',[['overall',34,2580,17],['T1',8,1230,8],['T2',9,1350,9]],['31','35']],
 ['archive-2026-07-11-national-method-feeder-gpp',[['overall',33,96820,16],['T1',8,45220,8],['T2',8,51600,8]],['31','29']],
 ['archive-2026-08-21-national-method-feeder-gpp',[['overall',29,109580,14],['T1',2,72540,2],['T2',12,37040,12]],['5','45']],
 ['archive-2026-national-method-feeder-gpp-roczna',[['overall',30,208980,47]],[]],
 ['archive-2026-national-method-feeder-kadra',[['overall',55,null,125]],[]]
]){
 const v=await get('/api/results?event='+id);
 const r=v.rows.filter(r=>r.first_name==='Przemysław'&&r.last_name==='Kuligowski');
 assert.deepEqual(r.map(x=>[x.round_key,x.placing,x.weight_g,x.historical_points]),expected);
 assert.deepEqual(v.sections.slice(1).map(s=>s.rows.find(x=>x.player_id===r[0].player_id).cells.at(-1)),extra);
 if(id.startsWith('archive-2026-07-11'))assert.equal(v.event.venue,'Polandfishing Arena – Fajsławice');
}
for (const [id,venue,placing] of [
  ['archive-2009-club-splawik-gpx-wieliszew','Wieliszew',3],
  ['archive-2009-club-splawik-mk','Łowisko niepotwierdzone',2],
  ['archive-2009-club-morskie-mk-wladyslawowo','Władysławowo, Morze Bałtyckie',2],
]){
  const v=await get('/api/results?event='+id);
  assert.equal(v.event.event_date,'2009');assert.equal(v.event.scope,'club');assert.equal(v.event.gp,0);assert.equal(v.event.venue,venue);
  assert.deepEqual(v.rows.map(r=>[r.placing,r.first_name,r.last_name,r.weight_g]),[[placing,'Piotr','Kozak',null]]);
  assert(v.event.title.includes('biogram Piotra Kozaka'));
  assert(v.event.notes.includes('afiliacja w tych zawodach nie jest potwierdzona'));
  assert.ok(v.rows[0].player_id);
}
const sea15=await get('/api/results?event=archive-2015-05-07-national-morskie');
assert.equal(sea15.event.scope,'national');assert.deepEqual(sea15.sections[0].rows.map(r=>r.placing),[8,19,21,22,33,84,86]);
for(const width of [1280,390]){
  await page.setViewportSize({width,height:800});
  for(const [id,year,discipline,scope,firstColumnName] of [
    ['archive-2026-06-20-halinow-mk-method','2026','Method feeder','club','Miejsce sektorowe'],
    ['archive-2024-04-28-orzyc-mucha-klub','2024','Mucha','club','Miejsce w Kole'],
    ['archive-2024-11-23-spinning-kontra-mucha','2024','Pstrągi','club','Miejsce w klasyfikacji łącznej'],
    ['archive-2012-03-31-petla-miedzykolowe','2012','Spławik','club','Miejsce indywidualne']
  ]){
    const v=await get('/api/results?event='+id),src=v.interclub_sections||v.sections;
    await page.goto(base);
    await page.getByRole('button',{name:/^Wyniki 2009-\d{4}$/}).click();
    await page.locator('select[name=scope]').selectOption(scope);
    await page.locator('select[name=year]').selectOption(year);
    await page.locator('select[name=discipline]').selectOption(discipline);
    await page.locator('button[data-result-id="'+id+'"]').click();
    for(const sec of src){
      const shown=page.locator('.result-section').filter({has:page.getByRole('heading',{name:sec.label,exact:true})});
      await shown.waitFor();
      assert.deepEqual(await shown.locator('th').allTextContents(),sec.headers,id+' '+sec.label);
      assert.equal(await shown.locator('tbody tr').count(),sec.rows.length);
    }
    const primary=page.locator('th.rank-place').filter({hasText:firstColumnName});
    assert(await primary.count(),id+' primary column');
    assert(await page.locator('main td.rank-place .place-medal').count(),id+' existing place receives medal');
    assert.equal(await page.locator('main td:not(.rank-place) .place-medal').count(),0,id+' no extra badge');
    assert(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),id+' viewport '+width);
  }
}
for (const width of [634,390]) {
  await page.setViewportSize({width,height:800});
  await page.goto(base);await page.getByRole('button',{name:/^Wyniki 2009-\d{4}$/}).click();
  await page.locator('select[name=scope]').selectOption('district');
  await page.locator('select[name=year]').selectOption('2014');
  await page.locator('select[name=discipline]').selectOption('Spławik');
  await page.getByRole('button',{name:'Spławikowe Mistrzostwa Okręgu Mazowieckiego – Wykrot, II tura',exact:true}).click();
  const wykrot=page.locator('.result-section').filter({has:page.getByRole('heading',{name:'II tura – oficjalne wyniki w kategoriach',exact:true})});
  const cyk=wykrot.locator('tbody tr').filter({hasText:'Mariusz Cykała'});
  await cyk.waitFor();
  assert.deepEqual(await cyk.locator('td').allTextContents(),['9','Mariusz Cykała','Młodzież U-23','E1-1','2470','5','5','3','2']);
  assert.equal(await cyk.locator('td .place-medal').count(),0); // pre-penalty 2 is not a medal
  for(const word of ['podsektorze','karne']) {
    const split=await wykrot.locator('th .column-label').filter({hasText:word}).evaluate((el,word)=>{
      const t=el.firstChild,start=t.textContent.indexOf(word),r=document.createRange();
      r.setStart(t,start);r.setEnd(t,start+word.length);
      return r.getClientRects().length;
    },word);
    assert.equal(split,1,word+' must be on one line at '+width);
  }
  assert(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
}
await browser.close();browser=null;await new Promise(r=>app.server.close(r));app.db.close();app=createApp(opts);
const zeCheck=app.db.prepare("SELECT v.placing,a.cells_json FROM pzw7_player_results v JOIN pzw7_archive_section_rows a ON a.player_id=v.player_id AND a.event_id=v.event_id AND a.round_key=v.round_key WHERE v.event_id=? AND v.round_key='overall' AND v.player_id IN (?,?) ORDER BY a.seq").all(zeId,dom15.player_id,jon15.player_id);
assert.deepEqual(zeCheck.map(r=>[r.placing,JSON.parse(r.cells_json)[1]]),[[8,'Domagała Ernest'],[9,'Joński Grzegorz']]);

assert.equal(app.db.prepare('SELECT placing FROM pzw7_player_results WHERE event_id=? AND player_id=?').get(corrected19.event.id,py19.player_id).placing,5);
assert.equal(JSON.parse(app.db.prepare('SELECT cells_json FROM pzw7_archive_section_rows WHERE event_id=? AND player_id=?').get(corrected19.event.id,py19.player_id).cells_json)[0],'5');
assert.equal(app.db.prepare('SELECT count(*) n FROM pzw7_player_results').get().n,11884);assert.equal(app.db.prepare('SELECT count(*) n FROM pzw7_historical_gp_rank_only_rows').get().n,48);

console.log('PASS archive 11132 unique results, 939 GP rows, fractional ties, rank-only, Chromium and reimport');
}finally{if(browser)await browser.close();if(app){if(app.server.listening)await new Promise(r=>app.server.close(r));try{app.db.close()}catch{}}fs.rmSync(dir,{recursive:true,force:true});}})().catch(e=>{console.error(e);process.exitCode=1});
