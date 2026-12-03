import {mountAdminPlayers} from './admin-players.js';
const $=id=>document.getElementById(id);
const main=$('main'),nav=$('navigation');
let session={role:'guest'},events=[],current='home',dispose=null,sequence=0;
const statuses={planned:'Planowane',open:'Zapisy otwarte',closed:'Zapisy zamknięte',finished:'Zakończone',cancelled:'Odwołane',pending:'Oczekuje',confirmed:'Potwierdzony',withdrawn:'Wycofany',reserve:'Rezerwa',approved:'Zaakceptowane',rejected:'Odrzucone'};
const label=s=>statuses[s]||s||'—';
const date=s=>s?.split('-').reverse().join('.')||'—';
const weight=v=>v==null?'—':new Intl.NumberFormat('pl-PL').format(v)+' g';
const n=(tag,text,attrs={})=>{const el=document.createElement(tag);if(text!=null)el.textContent=String(text);for(const [k,v] of Object.entries(attrs))if(v!=null)el.setAttribute(k,String(v));return el};
const box=(cls,...children)=>{const a=n('div',null,{class:cls});a.append(...children);return a};
const button=(text,fn,primary=false)=>{const b=n('button',text,{type:'button',class:primary?'primary':null});b.addEventListener('click',fn);return b};
const empty=text=>n('p',text,{class:'empty'});
const heading=(text,tag='h2')=>n(tag,text);
const info=text=>n('p',text,{class:'muted'});
const field=(labelText,element)=>{const l=n('label',labelText,{class:'field'});l.append(element);return l};
function input(name,value='',type='text',required=false){const e=n('input',null,{name,type});e.value=value??'';e.required=required;return e}
function select(name,options,value=''){const e=n('select',null,{name});for(const [k,v] of options)e.append(n('option',v,{value:k}));e.value=value;if(e.selectedIndex<0&&e.options.length)e.selectedIndex=0;return e}
function checkbox(name,text,checked=false){const e=n('input',null,{type:'checkbox',name});e.checked=checked;const l=n('label',text,{class:'check'});l.prepend(e);return l}
function data(form){return Object.fromEntries(new FormData(form))}
async function api(path,body){
  const res=await fetch(path,{credentials:'same-origin',cache:'no-store',...(body===undefined?{}:{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(body)})});
  const result=await res.json();if(!res.ok)throw new Error(result.error||'Błąd połączenia.');return result;
}
function form(fields,submit,onSubmit){
  const f=n('form');const status=n('p','',{role:'status'});const b=n('button',submit,{type:'submit',class:'primary'});
  f.append(box('formgrid',...fields,box('actions',b)),status);
  f.addEventListener('submit',async e=>{e.preventDefault();b.disabled=true;status.textContent='';try{await onSubmit(data(f),f);status.textContent='Zapisano.';status.className='ok';}catch(err){status.textContent=err.message;status.className='error';}finally{b.disabled=false}});
  return f;
}
function table(headers,rows,playerIndex=-1){
  if(!rows.length)return empty('Brak danych.');
  const t=n('table'),h=n('thead'),tr=n('tr');headers.forEach(x=>tr.append(n('th',x,{scope:'col'})));h.append(tr);t.append(h);const b=n('tbody');
  for(const row of rows){const r=n('tr');if(playerIndex>=0&&row[playerIndex]===session.player?.id)r.className='mine';row.forEach((v,i)=>{if(i===playerIndex)return;const cell=n('td');cell.append(v instanceof Node?v:document.createTextNode(String(v??'—')));r.append(cell)});b.append(r)}t.append(b);return box('scroll',t)
}
const playerOptions=rows=>[['','Wybierz zawodnika'],...rows.map(p=>[p.id,p.last_name+' '+p.first_name+(p.active?'':' (nieaktywny)')+' · '+p.id.slice(0,6)])];
function playerSelect(rows,selected=''){const e=select('player_id',playerOptions(rows),selected);e.required=true;return e}
const eventName=e=>date(e.event_date)+' · '+e.title;
function eventSelect(rows,selected=''){return select('event_id',rows.map(e=>[e.id,eventName(e)]),selected)}
function selectFilter(rows,defaultYear='',defaultDiscipline=''){
  const years=[...new Set(rows.map(e=>e.event_date.slice(0,4)))].sort().reverse();
  const disciplines=[...new Set(rows.map(e=>e.discipline))].sort((a,b)=>a.localeCompare(b,'pl'));
  const y=select('year',[['','Wszystkie lata'],...years.map(x=>[x,x])],defaultYear);
  const d=select('discipline',[['','Wszystkie dyscypliny'],...disciplines.map(x=>[x,x])],defaultDiscipline);
  return {y,d,ui:box('toolbar',field('Rok',y),field('Dyscyplina',d)),filter:()=>rows.filter(e=>(!y.value||e.event_date.startsWith(y.value))&&(!d.value||e.discipline===d.value))};
}
function eventCard(e){
  const c=box('card event',box('actions',n('span',label(e.status),{class:'tag'}),...(e.gp?[n('span','Grand Prix Koła',{class:'tag gp'})]:[])),heading(e.title,'h3'),n('p',date(e.event_date)+' · '+e.discipline),info(e.venue||'Łowisko nieokreślone'));
  if(e.notes)c.append(n('p',e.notes));
  if(e.status==='open')c.append(button('Zapisz się',()=>signup(e),true));
  if(e.status==='finished')c.append(button('Zobacz wyniki',()=>showResults(e.id),true));
  return c;
}
async function loadSession(){session=await api('/api/session');$('account-status').textContent=session.role==='admin'?'Administrator':session.player?session.player.first_name+' '+session.player.last_name:'';$('account-button').textContent=session.role==='guest'?'Zaloguj się':'Wyloguj';nav.querySelector('[data-view=admin]').hidden=session.role!=='admin';nav.querySelector('[data-view=profile]').hidden=session.role!=='player'}
function setNav(view){current=view;for(const b of nav.querySelectorAll('button')){if(b.dataset.view===view)b.setAttribute('aria-current','page');else b.removeAttribute('aria-current')}}
async function render(view,opts={}){
  if(dispose){dispose();dispose=null}const seq=++sequence;setNav(view);main.replaceChildren(info('Odczyt danych…'));
  try{
    events=await api('/api/events');if(seq!==sequence)return;main.replaceChildren();
    if(view==='home')home();
    else if(view==='events')eventView();
    else if(view==='results')await resultsView(opts.event,seq);
    else if(view==='gp')gpView();
    else if(view==='points')await pointsView(seq);
    else if(view==='profile'&&session.role==='player')await profileView(seq);
    else if(view==='admin'&&session.role==='admin')await adminView(opts.tab||'events',seq,opts.event);
    else if(view==='login')login();
    else home();
  }catch(e){if(seq===sequence)main.replaceChildren(n('p',e.message,{class:'error'}),button('Spróbuj ponownie',()=>render(view,opts)))}
}
const standardDisciplines=['Spinning','Method feeder','Spławik','Impreza dla dzieci'];
const disciplineKey=s=>String(s||'').trim().toLocaleLowerCase('pl').replace(/\s+/g,' ');
function calendarView(rows){
  const standard=standardDisciplines.slice();
  const keys=new Set(standard.map(disciplineKey));
  for(const event of rows){const key=disciplineKey(event.discipline);if(key&&!keys.has(key)){standard.push(event.discipline);keys.add(key)}}
  const section=box('calendar-section',heading('Kalendarz wydarzeń'));
  const filters=box('calendar-filters'),content=box('calendar-content');let selected='';
  const categories=[['','Wszystkie'],...standard.map(x=>[disciplineKey(x),x])];
  const draw=()=>{
    for(const b of filters.querySelectorAll('button'))b.setAttribute('aria-pressed',String(b.dataset.category===selected));
    const visible=rows.filter(e=>!selected||disciplineKey(e.discipline)===selected).sort((a,b)=>a.event_date.localeCompare(b.event_date));
    if(visible.length){content.replaceChildren(box('grid',...visible.map(eventCard)));return}
    const icon=box('calendar-empty-icon',n('span','7'));icon.setAttribute('aria-hidden','true');
    content.replaceChildren(box('calendar-empty',icon,heading('Brak wydarzeń','h3'),n('p',selected?'Brak wydarzeń w tej dyscyplinie.':'Nowe terminy i zapisy pojawią się tutaj po ogłoszeniu ich przez koło.')));
  };
  for(const [key,name] of categories){const b=button(name,()=>{selected=key;draw()});b.dataset.category=key;filters.append(b)}
  section.append(filters,content);draw();return section;
}
function home(){
  const title=n('h1');title.append(document.createTextNode('Koło nr 7'),n('br'),document.createTextNode('Warszawa-Ochota'));
  const copy=box('hero-copy',n('div','POLSKI ZWIĄZEK WĘDKARSKI',{class:'eyebrow'}),title,n('p','Zawody wędkarskie i wydarzenia dla dzieci'));
  const logo=n('img',null,{src:'/icon.svg?v=013',alt:'Logo Koła PZW nr 7 Warszawa-Ochota',class:'hero-logo',width:'220',height:'220'});
  const hero=box('hero',copy,logo);
  main.append(hero,calendarView(events.filter(e=>['planned','open','closed'].includes(e.status))));
  const notice=officialNotice();if(notice)main.append(notice);
}
function eventView(){main.append(calendarView(events))}
async function pointsView(seq){
  main.append(heading('Punktacja Grand Prix Koła'));
  const pairs=[...new Map(events.filter(e=>e.gp).map(e=>[e.event_date.slice(0,4)+'|'+e.discipline,{year:e.event_date.slice(0,4),discipline:e.discipline}])).values()].sort((a,b)=>b.year.localeCompare(a.year)||a.discipline.localeCompare(b.discipline,'pl'));
  if(!pairs.length){main.append(empty('Zasady punktacji zostaną udostępnione po ich zatwierdzeniu przez koło.'));return;}
  const rows=await Promise.all(pairs.map(async e=>{const r=await api('/api/gp?year='+e.year+'&discipline='+encodeURIComponent(e.discipline));return [e.year,e.discipline,r.rule?.direction==='asc'?'Mniej punktów = lepsze miejsce':r.rule?.direction==='desc'?'Więcej punktów = lepsze miejsce':'Nie ustalono zasad']}));if(seq!==sequence)return;
  main.append(table(['Sezon','Dyscyplina','Kolejność punktacji'],rows),info('Tabela pokazuje zapisane zasady kolejności. Szczegółowe regulaminy i sposób przyznawania punktów wymagają zatwierdzenia przez koło.'));
}
function signup(e){
  const seq=++sequence;main.replaceChildren(heading('Zapisy na zawody'),box('card',heading(e.title,'h3'),info(date(e.event_date)+' · '+e.discipline)));
  const fields=session.role==='player'?[info('Zapis na podstawie powiązanego konta: '+session.player.first_name+' '+session.player.last_name)]:[field('Imię i nazwisko',input('name','','text',true)),field('Kontakt dla organizatora',input('contact','','text',true)),info('Dane kontaktowe widzi wyłącznie administrator. Zgłoszenie wymaga potwierdzenia.')];
  main.append(box('card',form(fields,'Wyślij zgłoszenie',async b=>{const r=await api('/api/signup',{event_id:e.id,...b});if(seq===sequence)main.replaceChildren(heading('Zgłoszenie'),n('p',r.message,{class:'ok'}),button('Powrót do zawodów',()=>render('events')))})));
}
const showResults=id=>render('results',{event:id});
// Public source catalogue, separate from imported participant records.
const archiveSources=[
  {
    "id": "pzw-mf-2026",
    "event_date": "2026-09-29",
    "discipline": "Method feeder",
    "title": "Wyniki GPX Koła nr 7 – Method Feeder",
    "url": "https://pzw7.pzw.pl/szczegoly-artykulu/wyniki-zawodow-gpx-kola-nr-7-method-feeder_G2FHmL17fnYqiiC1eakb?parent_way=5065",
    "kind": "Komunikat koła",
    "note": "29.09.2026 – data publikacji. Treść załączników wymaga potwierdzenia."
  },
  {
    "id": "pzw-spin-2026",
    "event_date": "2026-10-15",
    "discipline": "Spinning",
    "title": "Teamowe zawody spinningowe Koła nr 7 – wyniki",
    "url": "https://pzw7.pzw.pl/szczegoly-artykulu/teamowe-zawody-spinningowe-kola-nr-7-wyniki_TpJa0ZFfI3iUUSe8viev?parent_way=5065",
    "kind": "Komunikat koła",
    "note": "15.10.2026 – data publikacji. Treść załączników wymaga potwierdzenia."
  },
  {
    "id": "zp78",
    "event_date": "2026-09-05",
    "discipline": "Method feeder",
    "title": "GPx Koła nr 7 – Lasomin, 5 września 2026",
    "url": "https://www.zawody.pro/public/szczegoly/78",
    "kind": "Tabela wyników",
    "note": "28 zawodników, dwie tury i klasyfikacja generalna. Przynależność do cyklu GPx potwierdzona w komunikacie koła z 25.08.2026.",
    "confirmation": "https://1228.pzw.pl/szczegoly-artykulu/zawody-gpx-kola-nr-7-method-feeder_j0ov9RH0mGRUIBG3lMqa?parent_way=67315"
  },
  {
    "id": "zp79",
    "event_date": "2026-09-26",
    "discipline": "Method feeder",
    "title": "Lasomin – 26 września 2026",
    "url": "https://www.zawody.pro/public/szczegoly/79",
    "kind": "Tabela wyników",
    "note": "28 uczestników, dwie tury i klasyfikacja generalna. Powiązanie z GP koła wymaga potwierdzenia."
  },
  {
    "id": "zp64",
    "event_date": "2026-06-20",
    "discipline": "Method feeder",
    "title": "Mistrzostwa Koła nr 7 – Halinów",
    "url": "https://www.zawody.pro/public/szczegoly/64",
    "kind": "Lista startowa i losowania",
    "note": "16 zgłoszonych zawodników. Źródło nie udostępnia końcowej klasyfikacji."
  }
];
const clubNotice={"event_date":"2026-12-19","discipline":"Spinning / mucha","title":"Towarzyskie zawody – spinning kontra mucha","url":"https://pzw7.pzw.pl/szczegoly-artykulu/zawody-towarzyskie-spinning-kontar-mucha-19122026_nX4RP3RmHR6HWWozVIql?parent_way=5065"};
function sourceLink(title,url){return n('a',title,{href:url,target:'_blank',rel:'noopener noreferrer',class:'source-link'});}
function sourceCatalogue(){
  const section=box('source-catalogue',heading('Archiwum źródłowe','h2'),n('p','Materiały zewnętrzne. Nie są jeszcze przepisane do bazy zawodników.',{class:'muted'}));
  const f=selectFilter(archiveSources,'',''),content=box('grid');section.append(f.ui,content);
  const draw=()=>{const rows=f.filter().sort((a,b)=>b.event_date.localeCompare(a.event_date));content.replaceChildren(...(rows.length?rows.map(e=>box('card event',n('span',e.kind,{class:'tag'}),heading(e.title,'h3'),info(e.discipline+' · '+date(e.event_date)),n('p',e.note),sourceLink(e.kind==='Tabela wyników'?'Otwórz pełne wyniki':e.kind==='Komunikat koła'?'Otwórz komunikat':'Otwórz dokumentację zawodów',e.url),...(e.confirmation?[sourceLink('Potwierdzenie GPx przez koło',e.confirmation)]:[]))):[empty('Brak materiałów w tym zakresie.')]))};
  f.y.onchange=f.d.onchange=draw;draw();
  section.append(box('actions',sourceLink('Wszystkie aktualności koła','https://pzw7.pzw.pl/nasze-kolo/aktualnosci'),sourceLink('Galerie koła','https://pzw7.pzw.pl/multimedia/galerie-zdjec'),sourceLink('Relacje sportowe','https://pzw7.pzw.pl/multimedia/relacje-z-zawodow-sportowych')));
  return section;
}
function officialNotice(){
  const today=new Date().toLocaleDateString('sv-SE',{timeZone:'Europe/Warsaw'});
  if(today>clubNotice.event_date||events.some(e=>e.source_url===clubNotice.url||e.event_date===clubNotice.event_date&&/spinning/i.test(e.discipline)))return null;
  return box('source-catalogue',heading('Ogłoszenie koła','h2'),box('card event',n('span','Ogłoszenie z oficjalnej strony',{class:'tag'}),heading(clubNotice.title,'h3'),info(date(clubNotice.event_date)+' · '+clubNotice.discipline),n('p','Termin według tytułu komunikatu. Szczegóły i zapisy u organizatora.'),sourceLink('Otwórz ogłoszenie',clubNotice.url)));
}
async function resultsView(selected,seq){
  const rows=events.filter(e=>e.status==='finished'),target=rows.find(e=>e.id===selected),f=selectFilter(rows,target?.event_date.slice(0,4)||'',target?.discipline||'');
  main.append(heading('Wyniki'),f.ui);
  const content=box('grid'),detail=box('card');detail.hidden=true;main.append(content,detail);
  let generation=0;
  async function show(id){const token=++generation;detail.hidden=false;detail.replaceChildren(info('Odczyt wyników…'));
    try{const r=await api('/api/results?event='+encodeURIComponent(id));if(seq!==sequence||token!==generation)return;
      detail.replaceChildren(heading(r.event.title,'h3'),info(date(r.event.event_date)+' · '+r.event.discipline),...(r.event.source_url?[n('a','Źródło wyników',{href:r.event.source_url,target:'_blank',rel:'noopener noreferrer'})]:[]));
      for(const round of [...new Set(r.rows.map(x=>x.round_key))]){detail.append(heading(round==='overall'?'Klasyfikacja końcowa':round,'h4'),table(['Miejsce','Zawodnik','Waga'],r.rows.filter(x=>x.round_key===round).map(x=>[x.placing,x.first_name+' '+x.last_name,weight(x.weight_g),x.player_id]),3))}
      if(!r.rows.length)detail.append(empty('Brak opublikowanych pozycji.'));
    }catch(e){if(seq===sequence&&token===generation)detail.replaceChildren(n('p',e.message,{class:'error'}))}
  }
  function update(){generation++;detail.hidden=true;const visible=f.filter();content.replaceChildren(...(visible.length?visible.map(e=>box('card event',heading(e.title,'h3'),info(date(e.event_date)+' · '+e.discipline),button('Otwórz wyniki',()=>show(e.id),true))):[empty('Brak wyników w tym zakresie.')]))}
  f.y.onchange=f.d.onchange=update;update();if(target)await show(target.id);
  if(seq===sequence)main.append(sourceCatalogue());
}
function gpView(){
  const rows=events.filter(e=>e.gp),years=[...new Set(rows.map(e=>e.event_date.slice(0,4)))].sort().reverse(),ds=[...new Set(rows.map(e=>e.discipline))].sort();
  main.append(heading('Grand Prix Koła'));
  if(!years.length){main.append(empty('Nie dodano jeszcze zawodów zaliczanych do Grand Prix.'));return}
  const year=select('year',years.map(x=>[x,x]),years[0]),discipline=select('discipline',ds.map(x=>[x,x]),ds[0]),detail=box('card');main.append(box('toolbar',field('Sezon',year),field('Dyscyplina',discipline)),detail);let ticket=0;
  async function update(){const t=++ticket;detail.replaceChildren(info('Odczyt klasyfikacji…'));try{const r=await api('/api/gp?year='+year.value+'&discipline='+encodeURIComponent(discipline.value));if(t!==ticket||current!=='gp')return;
    detail.replaceChildren(heading('Sezon '+r.year+' · '+r.discipline,'h3'),info(r.rounds.length+' zakończonych zawodów zaliczanych do GP'));
    if(!r.rule)detail.append(n('p','Nie ustalono zasad kolejności punktowej – tabela nie jest klasyfikacją końcową.',{class:'notice'}));
    detail.append(table(['Miejsce','Zawodnik','Punkty','Starty'],r.rows.map(x=>[x.placing,x.first_name+' '+x.last_name,x.points,x.starts,x.player_id]),4),heading('Zawody cyklu','h4'),...r.rounds.map(e=>box('actions',n('span',eventName(e)),button('Wyniki',()=>showResults(e.id)))));
  }catch(e){if(t===ticket)detail.replaceChildren(n('p',e.message,{class:'error'}))}}
  year.onchange=discipline.onchange=update;update();
}
async function profileView(seq){
  const c=await api('/api/me');if(seq!==sequence)return;main.append(heading(c.profile.first_name+' '+c.profile.last_name),box('card metric',n('strong',c.starts),info('Starty w zawodach')),heading('Aktualne zapisy','h3'),table(['Data','Zawody','Status'],c.current_registrations.map(r=>[date(r.event_date),r.title,label(r.registration_status)])),heading('Historia','h3'));
  for(const e of c.history){const card=box('card',heading(eventName(e),'h3'),info(e.discipline+' · '+label(e.registration_status)),table(['Tura','Miejsce','Waga'],e.results.map(r=>[r.round_key==='overall'?'Końcowa':r.round_key,r.placing,weight(r.weight_g)])));main.append(card)}
  if(!c.history.length)main.append(empty('Brak historii.'));
}
function login(){if(location.protocol!=='https:'&&!['127.0.0.1','localhost'].includes(location.hostname)){main.append(heading('Logowanie'),n('p','Logowanie wymaga bezpiecznego połączenia HTTPS.',{class:'error'}),n('a','Przejdź do HTTPS',{href:'https://'+location.host+'/'}));return;}main.append(heading('Logowanie'),box('card',form([field('Login',input('login','','text',true)),field('Hasło',input('password','','password',true))],'Zaloguj',async b=>{await api('/api/login',b);await loadSession();await render(session.role==='admin'?'admin':'home')})))}
async function adminView(tab,seq,eventId){
  const tabs=[['events','Zawody i wyniki'],['players','Baza zawodników'],['gp','Grand Prix']];
  main.append(heading('Administracja'),box('admin-tabs',...tabs.map(([k,v])=>button(v,()=>render('admin',{tab:k}),tab===k))));
  const root=box('admin-panel');main.append(root);
  const roster=await api('/api/admin/players');if(seq!==sequence)return;
  if(tab==='players'){
    const view=box('card');root.append(view);const mounted=mountAdminPlayers(view);dispose=mounted.dispose;
    root.prepend(box('card',heading('Dodaj zawodnika','h3'),form([field('Imię',input('first_name','','text',true)),field('Nazwisko',input('last_name','','text',true))],'Dodaj',async(b,f)=>{await api('/api/admin/players',b);f.reset();await render('admin',{tab:'players'})})));
    const ps=playerSelect(roster),active=select('active',[['true','Aktywny'],['false','Nieaktywny']]);
    root.append(box('card',heading('Status zawodnika','h3'),form([field('Zawodnik',ps),field('Status',active)],'Zapisz status',async b=>{await api('/api/admin/player-status',{player_id:b.player_id,active:b.active==='true'});await render('admin',{tab:'players'})})),box('card',heading('Konto zawodnika','h3'),info('Powiąż login z istniejącą kartą. Zmiana hasła wyloguje stare sesje. Minimum 12 znaków.'),form([field('Zawodnik',playerSelect(roster)),field('Login',input('login','','text',true)),field('Hasło',input('password','','password',true))],'Utwórz / aktualizuj konto',async b=>{await api('/api/admin/account',b);await mounted.refresh()})));
  }else if(tab==='gp'){
    root.append(box('card',heading('Zasady klasyfikacji rocznej','h3'),n('p','Punkty są wprowadzane przy klasyfikacji końcowej. Ustal kierunek dopiero po potwierdzeniu zasad danej dyscypliny i sezonu.',{class:'notice'}),form([field('Rok',input('year',new Date().getFullYear(),'number',true)),field('Dyscyplina',input('discipline','','text',true)),field('Kolejność',select('direction',[['asc','Mniej punktów = lepsze miejsce'],['desc','Więcej punktów = lepsze miejsce']]))],'Zapisz',async b=>{await api('/api/admin/gp-rule',{...b,year:Number(b.year)})})));
  }else{
    const rows=await api('/api/admin/events');if(seq!==sequence)return;
    const es=select('event_id',[['','Nowe zawody'],...rows.map(e=>[e.id,eventName(e)])],eventId||'');
    root.append(box('card',heading('Zarządzanie zawodami','h3'),field('Wybierz zawody',es)));
    const content=box('admin-panel');root.append(content);
    let load=0;
    async function edit(id){
      const token=++load;content.replaceChildren(info('Odczyt zawodów…'));
      const ed=id?await api('/api/admin/event?event='+encodeURIComponent(id)):{event:{}};
      if(seq!==sequence||token!==load)return;
      const e=ed.event;
      const fields=[field('Nazwa zawodów',input('title',e.title,'text',true)),field('Data',input('event_date',e.event_date,'date',true)),field('Dyscyplina',input('discipline',e.discipline,'text',true)),field('Łowisko',input('venue',e.venue)),field('Status',select('status',Object.entries(statuses).filter(([k])=>['planned','open','closed','finished','cancelled'].includes(k)),e.status||'planned')),checkbox('gp','Zaliczane do Grand Prix Koła',!!e.gp),field('Źródło historycznych wyników',input('source_url',e.source_url,'url')),field('Informacje',input('notes',e.notes))];
      content.replaceChildren(box('card',heading(id?'Edycja zawodów':'Nowe zawody','h3'),form(fields,'Zapisz zawody',async(b,f)=>{const r=await api('/api/admin/event',{...b,id:id||undefined,gp:f.elements.gp.checked});await render('admin',{tab:'events',event:r.id})})));
      if(!id)return;
      const reload=()=>edit(id);
      const regStatus=select('status',[['confirmed','Potwierdzony'],['pending','Oczekuje'],['reserve','Rezerwa'],['withdrawn','Wycofany']]);
      content.append(box('card',heading('Lista startowa i zapisy','h3'),table(['Zawodnik','Status'],ed.registrations.map(r=>[r.first_name+' '+r.last_name,label(r.status)])),form([field('Zawodnik',playerSelect(roster)),field('Status',regStatus)],'Zapisz / aktualizuj',async b=>{await api('/api/admin/registration',{...b,event_id:id});await reload()})));
      const req=box('card',heading('Zgłoszenia bez logowania','h3'));
      for(const r of ed.requests){const c=box('card',heading(r.name,'h4'),info(r.contact+' · '+label(r.status)));if(r.status==='pending'){c.append(form([field('Przypisz do istniejącego zawodnika',playerSelect(roster))],'Potwierdź',async b=>{await api('/api/admin/request',{request_id:r.id,player_id:b.player_id});await reload()}),button('Odrzuć',async()=>{if(confirm('Odrzucić to zgłoszenie?')){try{await api('/api/admin/request',{request_id:r.id,reject:true});await reload()}catch(e){alert(e.message)}}}))}req.append(c)}
      if(!ed.requests.length)req.append(empty('Brak zgłoszeń.'));content.append(req);
      const results=box('card',heading('Wyniki zawodów','h3'),info('Wyniki stają się publiczne po ustawieniu statusu „Zakończone”. Klucz overall oznacza klasyfikację końcową, T1 / T2 poszczególne tury.'));
      const psel=playerSelect(roster),round=input('round_key','overall','text',true),placing=input('placing','','number'),w=input('weight_g','','number'),points=input('points','','number'),source=input('source_ref','');placing.min='1';w.min='0';points.min='0';points.step='any';
      const rf=form([field('Zawodnik',psel),field('Klasyfikacja / tura',round),field('Miejsce',placing),field('Waga w gramach',w),...(e.gp?[field('Punkty GP (overall)',points),checkbox('clear_points','Usuń przypisane punkty GP')]:[]),field('Źródło wiersza',source)],'Zapisz wynik',async(b,f)=>{await api('/api/admin/result',{...b,event_id:id,placing:b.placing===''?null:Number(b.placing),weight_g:b.weight_g===''?null:Number(b.weight_g),points:b.points==null||b.points===''?null:Number(b.points),clear_points:!!f.elements.clear_points?.checked});await reload()});
      results.append(table(['Zawodnik','Tura','Miejsce','Waga','Punkty GP','Edycja'],ed.results.map(r=>[r.first_name+' '+r.last_name,r.round_key,r.placing,weight(r.weight_g),r.round_key==='overall'?r.points:null,button('Edytuj',()=>{psel.value=r.player_id;round.value=r.round_key;placing.value=r.placing??'';w.value=r.weight_g??'';points.value=r.round_key==='overall'?r.points??'':'';source.value=r.source_ref??'';rf.scrollIntoView({block:'center'});psel.focus()})])),rf);content.append(results);
    }
    es.onchange=()=>edit(es.value).catch(e=>content.replaceChildren(n('p',e.message,{class:'error'})));await edit(es.value);
  }
}
$('brand-home').addEventListener('click',()=>render('home'));
nav.addEventListener('click',e=>{const b=e.target.closest('button[data-view]');if(b)render(b.dataset.view)});
$('account-button').addEventListener('click',async()=>{try{if(session.role==='guest')await render('login');else{await api('/api/logout',{});await loadSession();await render('home')}}catch(e){main.prepend(n('p',e.message,{class:'error'}))}});
loadSession().then(()=>render('home')).catch(e=>main.replaceChildren(n('p',e.message,{class:'error'})));
