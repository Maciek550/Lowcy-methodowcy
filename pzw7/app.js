import {mountAdminPlayers} from './admin-players.js?v=082-method-feeder';
import {disciplineLabel,isMethodDiscipline,displayedCompetition} from './discipline-labels.mjs';
const $=id=>document.getElementById(id);
const main=$('main'),nav=$('navigation');
const masthead=document.querySelector('.masthead');
if(masthead){
  const setHeaderOffset=()=>document.documentElement.style.setProperty('--pzw7-header-offset',Math.ceil(masthead.getBoundingClientRect().height+8)+'px');
  setHeaderOffset();
  if('ResizeObserver' in window)new ResizeObserver(setHeaderOffset).observe(masthead);
  else window.addEventListener('resize',setHeaderOffset);
}
const seasonYear=new Intl.DateTimeFormat('pl-PL',{timeZone:'Europe/Warsaw',year:'numeric'});
const archiveYears=()=>`2009-${seasonYear.format(new Date())}`;
function showArchiveYears(){const range=$('results-year-range');if(range){const years=archiveYears();if(range.textContent!==years)range.textContent=years;}}
showArchiveYears();
let session={role:'guest'},events=[],current='home',dispose=null,sequence=0;
const emptyProfileFilters=()=>({year:'',discipline:'',scope:''});
let profileFilters=emptyProfileFilters();
const emptyAdminEventFilters=()=>({group:'current',search:'',year:'',discipline:'',scope:'',status:'',limit:40});
let adminEventFilters=emptyAdminEventFilters();
let resultFilters={year:'',discipline:'',scope:'',venue:'',search:''},gpFilters={year:'',discipline:''},calendarFilter='';
const backControl=$('app-back'),routeMarker='pzw7-nav-1';
let route=null,restoring=false;
const validViews=new Set(['home','events','results','gp','points','champions','profile','admin','login','register','signup']);
function readRoute(state){return state?.app===routeMarker&&validViews.has(state.view)&&Number.isInteger(state.depth)&&state.depth>=0?state:null}
function routeUrl(view,opts={}){
  const u=new URL(location.href);
  if(view==='results'&&opts.event)u.searchParams.set('wyniki',opts.event);else u.searchParams.delete('wyniki');
  if(view==='champions')u.searchParams.set('mistrzowie','1');else u.searchParams.delete('mistrzowie');
  return u.pathname+u.search+u.hash;
}
function directResultId(){
  const event=new URL(location.href).searchParams.get('wyniki');
  return event&&/^[a-zA-Z0-9._-]{1,100}$/.test(event)?event:null;
}
function routeOptions(opts){return { ...(typeof opts.event==='string'&&opts.event?{event:opts.event}:{}),...(typeof opts.tab==='string'&&opts.tab?{tab:opts.tab}:{}),...(opts.tab==='events'&&opts.newEvent===true&&!opts.event?{newEvent:true}:{}) }}
function sameRoute(a,view,opts){return a?.view===view&&JSON.stringify(a.opts)===JSON.stringify(opts)}
function saveRoute(changes={}){
  if(!route||history.state?.app!==routeMarker||history.state.key!==route.key)return;
  route={...route,...changes};history.replaceState(route,'');
}
function newRoute(view,opts,depth,parent){return {app:routeMarker,key:Date.now().toString(36)+'-'+Math.random().toString(36).slice(2),view,opts,depth,parent:parent?{view:parent.view,opts:parent.opts}:null,scroll:0,resultFilters:{...resultFilters},gpFilters:{...gpFilters},calendarFilter,profileFilters:{...profileFilters}}}
function goBack(fallback='home'){
  if(route?.depth>0){history.back();return}
  if(route?.view!==fallback||route?.opts.event)render(fallback,{},'replace');
}
if('scrollRestoration' in history)history.scrollRestoration='manual';
window.addEventListener('scroll',()=>{if(!restoring)saveRoute({scroll:window.scrollY})},{passive:true});
window.addEventListener('popstate',e=>{const state=readRoute(e.state);if(state)render(state.view,state.opts,'restore',state);else render('home',{},'replace')});
backControl.addEventListener('click',()=>goBack());
const statuses={planned:'Planowane',open:'Zapisy otwarte',closed:'Zapisy zamknięte',finished:'Zakończone',cancelled:'Odwołane',pending:'Oczekuje',confirmed:'Potwierdzony',withdrawn:'Wycofany',reserve:'Rezerwa',approved:'Zaakceptowane',rejected:'Odrzucone'};
const label=s=>statuses[s]||s||'—';
const date=s=>/^\d{4}$/.test(s||'')?s+' (data dzienna nieznana)':s?.split('-').reverse().join('.')||'—';
const weight=v=>v==null?'—':new Intl.NumberFormat('pl-PL').format(v)+' g';
const n=(tag,text,attrs={})=>{const el=document.createElement(tag);if(text!=null)el.textContent=String(text);for(const [k,v] of Object.entries(attrs))if(v!=null)el.setAttribute(k,String(v));return el};
const box=(cls,...children)=>{const a=n('div',null,{class:cls});a.append(...children);return a};
const button=(text,fn,primary=false)=>{const b=n('button',text,{type:'button',class:primary?'primary':null});b.addEventListener('click',fn);return b};
const empty=text=>n('p',text,{class:'empty'});
const heading=(text,tag='h2')=>n(tag,text);
const countStatus=()=>n('p','',{class:'event-count',role:'status'});
const countFormat=new Intl.NumberFormat('pl-PL');
function showEventCount(el,total,visible,labels=[]){
  el.replaceChildren(n('span','Wszystkie: '+countFormat.format(total)));
  if(labels.length)el.append(n('span',labels.join(' · ')+': '+countFormat.format(visible)));
}
const filterChoice=select=>select.value?select.selectedOptions[0]?.textContent:null;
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
function table(headers,rows,playerIndex=-1,placements=null){
  if(!rows.length)return empty('Brak danych.');
  function placeHeaderPriority(header){
    const x=header.trim().toLocaleLowerCase('pl');
    if(/^(?:zajęte miejsce|miejsce (?:końcowe|ogólne|w zawodach|grand prix|w klasyfikacji łącznej|indywidualne|w kole|w metodzie|w drużynie))$/.test(x))return 3;
    if(/^(?:miejsce|miejsce w okręgu)$/.test(x))return 2;
    return /^miejsce (?:sektorowe|w sektorze|w podsektorze|w turze|teamu|pkt\. ujemne)$/.test(x)?1:0;
  }
  if(playerIndex>=0&&!headers.some(placeHeaderPriority)){
    headers=['Miejsce',...headers];
    rows=rows.map((row,i)=>[placements?.[i]??'—',...row]);
    playerIndex++;
  }
  const result=playerIndex>=0&&headers.includes('Zawodnik');
  const placeValue=v=>{const s=String(v??'').trim().replace(/\.$/,'').toUpperCase();return ({I:1,II:2,III:3}[s]||(/^\d+(?:[,.]0+)?$/.test(s)?Number(s.replace(',','.')):0));};
  const nameIndex=headers.findIndex(x=>/^(?:zawodnik|nazwisko(?: i imię(?: zawodnika)?)?|imię(?: i)? nazwisko|zawodowcy|amatorzy|juniorzy)$/i.test(x));
  const placeHeaders=headers.map((x,i)=>({i,priority:placeHeaderPriority(x)})).filter(x=>x.priority);
  // Only use a column whose values agree with recorded places, never row order.
  const matches=i=>placements?rows.reduce((n,r,j)=>n+(placements[j]!=null&&placeValue(r[i])===placements[j]?1:0),0):0;
  placeHeaders.sort((a,b)=>matches(b.i)-matches(a.i)||b.priority-a.priority||a.i-b.i);
  const rankIndex=placeHeaders[0]?.i??-1;
  const numeric=x=>/^(?:Lp\.|Miejsce(?: |$)|Waga|Punkty|Grand Prix|Suma|Pkt|Sztuk|Stanowisko|Nr startowy|Wynik|Najdłuższa ryba|Długość|Ilość ryb|Premia czas|MIN1|T[12] (?:pkt|waga|szt\.|punkty|miejsce|największa ryba)|\d+$)/i.test(x);
  const t=n('table',null,{class:result?'ranking-table':null}),h=n('thead'),tr=n('tr');
  const columnClass=i=>i===nameIndex?'rank-name':i===rankIndex?'rank-place':numeric(headers[i])?'rank-num':'';
  t.classList.add('compact-table');
  headers.forEach((x,i)=>{const th=n('th',null,{scope:'col',class:columnClass(i)});th.append(n('span',x,{class:'column-label'}));tr.append(th)});h.append(tr);t.append(h);const b=n('tbody');
  for(const [rowIndex,row] of rows.entries()){
    const recorded=placements?placements[rowIndex]:null;
    const medal=placements?([1,2,3].includes(recorded)?recorded:0):([1,2,3].includes(placeValue(row[rankIndex]))?placeValue(row[rankIndex]):0);
    const medalIndex=medal?(rankIndex>=0&&placeValue(row[rankIndex])===medal?rankIndex:(nameIndex>=0?nameIndex:0)):-1;
    const r=n('tr');if(playerIndex>=0&&session.role==='player'&&session.player?.id&&(Array.isArray(row[playerIndex])?row[playerIndex].includes(session.player.id):row[playerIndex]===session.player.id)){r.className='mine';r.setAttribute('aria-label','Twój wynik');}
    row.forEach((v,i)=>{if(i===playerIndex)return;const cell=n('td',null,{class:columnClass(i)});
      if(playerIndex>=0&&i===medalIndex){
        const sameCell=i===rankIndex&&placeValue(v)===medal;
        cell.append(n('span',sameCell?String(v):String(medal),{class:'place-medal medal-'+medal,'aria-label':'Miejsce '+medal}));
        if(!sameCell)cell.append(document.createTextNode(' '),v instanceof Node?v:document.createTextNode(String(v??'—')));
      }else cell.append(v instanceof Node?v:document.createTextNode(String(v??'—')));
      r.append(cell);
    });b.append(r);
  }t.append(b);
  return box(result?'scroll ranking-scroll':'scroll',t);
}
const fotoFbEligible=e=>!/^(?:pzw7-)?archive-/.test(e.id);
const fotoRoundLabel=k=>k==='overall'?'Klasyfikacja końcowa':/^T\d+$/i.test(k)?'Tura '+k.slice(1):k;
function fotoFb(e,label,grid,{draft=false}={}){
  const table=grid.querySelector('table');
  if(!fotoFbEligible(e)||!table?.tBodies[0]?.rows.length)return null;
  const rows=[...table.tBodies[0].rows].map(tr=>({cells:[...tr.cells].map(td=>td.textContent),medal:Number(tr.querySelector('.place-medal')?.className.match(/medal-(\d)/)?.[1])||0}));
  const headers=[...table.tHead.rows[0].cells].map(th=>th.querySelector('.column-label')?.textContent||th.textContent);
  const perPage=18,pageCount=Math.ceil(rows.length/perPage);
  const landscapes=[
    ['#376188','#14938f','#14535e','#123e45','#b5f2e7'], // szmaragdowe jezioro
    ['#693771','#bf704f','#663d63','#3c2343','#ffd58a'], // zachód na łowisku
    ['#477caa','#4598b1','#2c6499','#193f61','#d2ecff'], // poranna mgła
    ['#235b58','#73995a','#335a57','#143c32','#f3df9c'], // leśny brzeg
  ];
  const landscape=landscapes[Math.floor(Math.random()*landscapes.length)];
  const actions=box('actions foto-fb');
  const message=n('span','',{role:'status',class:'muted'});
  const slug=s=>String(s).replace(/[łŁ]/g,'l').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().replace(/[^a-z0-9]+/g,'-').replace(/^-|-$/g,'').slice(0,65)||'grafika';
  async function save(page,b){
    b.disabled=true;message.textContent='Przygotowuję JPG…';
    try{
      const content=rows.slice(page*perPage,(page+1)*perPage);
      const canvas=document.createElement('canvas');canvas.width=1440;canvas.height=1800;
      const ctx=canvas.getContext('2d',{alpha:false});
      if(!ctx)throw Error('Nie można utworzyć JPG w tej przeglądarce.');
      ctx.scale(4/3,4/3);
      const text=(value,x,y,size,color='#152e41',bold=false,align='left')=>{
        ctx.fillStyle=color;ctx.font=(bold?'700 ':'500 ')+size+'px system-ui, sans-serif';ctx.textAlign=align;
        ctx.fillText(String(value),x,y);
      };
      const wrap=(value,max,size,limit,bold=false,shrink=0)=>{
        const chars=[...String(value??'—').replace(/\s+/gu,' ').trim()];let lines=[''];
        ctx.font=(bold?'700 ':'500 ')+size+'px system-ui, sans-serif';
        for(const c of chars){
          const i=lines.length-1,trial=lines[i]+c;
          if(ctx.measureText(trial).width<=max){lines[i]=trial;continue;}
          const j=lines[i].lastIndexOf(' ');
          let rest=c;
          if(j>0){rest=(lines[i].slice(j+1)+c).trimStart();lines[i]=lines[i].slice(0,j);}
          if(lines.length===limit){
            if(shrink&&size>shrink)return wrap(value,max,size-1,limit,bold,shrink);
            let clipped=lines[i];while(clipped&&ctx.measureText(clipped+'…').width>max)clipped=[...clipped].slice(0,-1).join('');
            lines[i]=clipped+'…';break;
          }
          lines.push(rest.trimStart());
        }
        return {lines,size};
      };
      function drawLines(v,max,x,center,size,color,bold,align,limit=2,shrink=0){
        const {lines,size:s}=wrap(v,max,size,limit,bold,shrink),lineHeight=s+2;
        for(const [i,l] of lines.entries())text(l,x,center+(i-(lines.length-1)/2)*lineHeight+s*.32,s,color,bold,align);
      }
      const bg=ctx.createLinearGradient(0,0,1080,1350);bg.addColorStop(0,'#f3fafd');bg.addColorStop(1,'#e1f1f0');
      ctx.fillStyle=bg;ctx.fillRect(0,0,1080,1350);
      // Original landscape, selected once per export control so all its pages match.
      function fishingBackground(){
        const [sky,water,shade,tree,glow]=landscape;
        const gradient=ctx.createLinearGradient(0,0,1080,250);
        gradient.addColorStop(0,sky);gradient.addColorStop(1,water);
        ctx.fillStyle=gradient;ctx.fillRect(0,0,1080,247);
        ctx.fillStyle=glow;ctx.globalAlpha=.68;ctx.beginPath();ctx.arc(922,79,31,0,Math.PI*2);ctx.fill();
        ctx.globalAlpha=1;
        ctx.fillStyle=tree;ctx.beginPath();ctx.moveTo(0,176);
        for(let x=0;x<=1080;x+=20)ctx.lineTo(x,159+Math.sin(x*.012)*12+Math.sin(x*.091)*7);
        ctx.lineTo(1080,196);ctx.lineTo(0,205);ctx.closePath();ctx.fill();
        ctx.fillStyle=shade;ctx.globalAlpha=.28;ctx.fillRect(0,176,1080,71);ctx.globalAlpha=1;
        ctx.strokeStyle=glow;ctx.lineWidth=2;ctx.globalAlpha=.45;
        for(let i=0;i<9;i++){
          const x=740+(i*61)%275,y=181+i*6;
          ctx.beginPath();ctx.moveTo(x,y);ctx.quadraticCurveTo(x+28,y-3,x+54,y);ctx.stroke();
        }
        ctx.globalAlpha=1;
        // A bank silhouette and curved fishing rod, not an asset fetched from the internet.
        ctx.fillStyle=tree;
        ctx.beginPath();ctx.moveTo(950,247);ctx.bezierCurveTo(991,215,1043,233,1080,211);ctx.lineTo(1080,247);ctx.closePath();ctx.fill();
        ctx.beginPath();ctx.arc(1017,187,8,0,Math.PI*2);ctx.fill();
        ctx.strokeStyle=tree;ctx.lineCap='round';ctx.lineWidth=9;
        ctx.beginPath();ctx.moveTo(1015,200);ctx.lineTo(1007,222);ctx.lineTo(1025,225);ctx.lineTo(1032,239);ctx.moveTo(1014,204);ctx.lineTo(998,209);ctx.lineTo(983,200);ctx.stroke();
        ctx.lineWidth=2.5;
        ctx.beginPath();ctx.moveTo(991,205);ctx.bezierCurveTo(963,172,937,145,904,146);ctx.stroke();
        ctx.beginPath();ctx.moveTo(904,146);ctx.quadraticCurveTo(895,165,898,197);ctx.stroke();
        const veil=ctx.createLinearGradient(0,0,1080,0);
        veil.addColorStop(0,'rgba(9,24,44,.94)');veil.addColorStop(.63,'rgba(9,24,44,.73)');veil.addColorStop(1,'rgba(9,24,44,.32)');
        ctx.fillStyle=veil;ctx.fillRect(0,0,1080,247);
      }
      fishingBackground();
      ctx.fillStyle='#ffcb68';ctx.fillRect(36,34,8,183);
      text('KOŁO PZW NR 7 · WARSZAWA-OCHOTA',58,52,24,'#c1f3eb',true);
      text('FOTO FB',1032,52,21,'#ffd583',true,'right');
      drawLines(e.title,970,58,108,43,'#fff',true,'left',2,27);
      drawLines(label,970,58,175,30,'#ffd583',true,'left',1,21);
      const meta=[e.event_date?date(e.event_date):'',e.venue,e.discipline].filter(Boolean).join(' · ');
      drawLines(meta,970,58,218,23,'#deeff7',false,'left',1,16);
      const left=34,width=1012,headerY=269,headerH=56,step=51;
      const weights=headers.map(h=>/Zawodnik|Nazwisko/i.test(h)?3.2:/Uwagi/i.test(h)?2.4:/Waga|Stanowisko|Sektor|Wynik/i.test(h)?1.35:1);
      const total=weights.reduce((a,b)=>a+b,0);
      let offset=left;
      const columns=weights.map(w=>{const col={x:offset,w:width*w/total};offset+=col.w;return col});
      ctx.fillStyle='#163a55';ctx.fillRect(left,headerY,width,headerH);
      headers.forEach((h,i)=>{const c=columns[i];drawLines(h,c.w-14,c.x+c.w/2,headerY+headerH/2,21,'#fff',true,'center',2,15);});
      const podium={1:['#fff0be','#a96800'],2:['#e7ebee','#687782'],3:['#ffdeca','#9b4b28']};
      content.forEach(({cells,medal},index)=>{
        const y=headerY+headerH+index*step,color=podium[medal];
        ctx.fillStyle=color?.[0]||(index%2?'#eaf5f7':'#fff');ctx.fillRect(left,y,width,step);
        ctx.fillStyle=color?.[1]||'#7bbcc1';ctx.fillRect(left,y,4,step);
        ctx.fillStyle='#d5e5ea';ctx.fillRect(left,y+step-1,width,1);
        cells.forEach((v,i)=>{const c=columns[i];if(!c)return;
          const name=/Zawodnik|Nazwisko|Uwagi/i.test(headers[i]);
          drawLines(v,c.w-16,name?c.x+10:c.x+c.w/2,y+step/2,headers.length>7?20:24,'#16354a',name||!!color,name?'left':'center',2,15);
        });
      });
      const foot=1288;
      if(draft){ctx.fillStyle='#ffe2a5';ctx.fillRect(left,foot-29,480,45);text(label.includes('robocze')?'SZKIC · NIEOPUBLIKOWANE WYNIKI':'SZKIC · NIEOPUBLIKOWANA LISTA',left+13,foot,19,'#673c01',true);}
      else text('PZW7 · '+rows.length+' '+(rows.length===1?'pozycja':'poz.'),left,foot,23,'#234758',true);
      text('STRONA '+(page+1)+' / '+pageCount,left+width,foot,23,'#234758',true,'right');
      const blob=await new Promise(resolve=>canvas.toBlob(resolve,'image/jpeg',.97));
      if(!blob||blob.type!=='image/jpeg')throw Error('Nie udało się utworzyć JPG.');
      const url=URL.createObjectURL(blob),a=n('a',null,{href:url,download:['PZW7',e.event_date,slug(e.title),slug(label),draft?'szkic':null,pageCount>1?'str-'+(page+1):null].filter(Boolean).join('_')+'.jpg'});
      document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),60000);
      message.textContent='JPG zapisany do pobrania · 1440 × 1800 px.';
    }catch(error){message.textContent=error.message;}finally{b.disabled=false;}
  }
  if(pageCount===1){
    const b=button('Foto FB · pobierz JPG',()=>save(0,b));
    b.setAttribute('aria-label','Foto FB: '+label+' — pobierz JPG');actions.append(b);
  }else{
    const details=n('details'),pages=box('actions');
    details.append(n('summary','Foto FB · '+pageCount+' JPG'),info('Pobierz kolejne strony. Każda ma format 1440 × 1800 px.'));
    for(let i=0;i<pageCount;i++){
      const b=button('Pobierz JPG '+(i+1)+' / '+pageCount,()=>save(i,b));
      b.setAttribute('aria-label','Foto FB: '+label+' — JPG '+(i+1)+' / '+pageCount);pages.append(b);
    }
    details.append(pages);actions.append(details);
  }
  actions.append(message);return actions;
}
const playerOptions=rows=>[['','Wybierz zawodnika'],...rows.map(p=>[p.id,p.last_name+' '+p.first_name+(p.historical?' (historyczny)':p.active?'':' (nieaktywny)')+' · '+p.id.slice(0,6)])];
function playerSelect(rows,selected=''){const e=select('player_id',playerOptions(rows),selected);e.required=true;return e}
const eventName=e=>date(e.event_date)+' · '+e.title;
function eventSelect(rows,selected=''){return select('event_id',rows.map(e=>[e.id,eventName(e)]),selected)}
const eventScopes=[['club','PZW7'],['district','Okręg Mazowiecki'],['national','Ogólnopolskie'],['international','Międzynarodowe']];
function selectFilter(rows,defaultYear='',defaultDiscipline='',defaultScope=''){
  const years=[...new Set(rows.map(e=>e.event_date.slice(0,4)))].sort().reverse();
  const disciplines=archiveFilterDisciplines(rows);
  const y=select('year',[['','Wszystkie lata'],...years.map(x=>[x,x])],defaultYear);
  const d=select('discipline',[['','Wszystkie dyscypliny'],...disciplines.map(x=>[x,x])],archiveFilterDiscipline(defaultDiscipline));
  const scope=select('scope',[['','Wszystkie poziomy'],...eventScopes],defaultScope);
  return {y,d,scope,ui:box('toolbar',field('Poziom zawodów',scope),field('Rok',y),field('Dyscyplina',d)),filter:()=>rows.filter(e=>(!scope.value||(e.scope||'club')===scope.value)&&(!y.value||e.event_date.startsWith(y.value))&&(!d.value||archiveFilterDiscipline(e.discipline)===d.value))};
}
function eventCard(e){
  const c=box('card event',box('actions',n('span',label(e.status),{class:'tag'}),...(e.gp?[n('span','Grand Prix Koła',{class:'tag gp'})]:[])),heading(e.title,'h3'),n('p',date(e.event_date)+' · '+e.discipline),info(e.venue||(calendarKind(e.discipline)?'Miejsce nieokreślone':'Łowisko nieokreślone')));
  if(e.notes)c.append(n('p',e.notes));
  if(e.status==='open')c.append(button('Zapisz się',()=>signup(e),true));
  if(e.status==='finished')c.append(button('Zobacz wyniki',()=>showResults(e.id),true));
  return c;
}
async function loadSession(){session=await api('/api/session');$('account-status').textContent=session.role==='admin'?'Administrator':session.player?session.player.first_name+' '+session.player.last_name:'';$('account-button').textContent=session.role==='guest'?'Zaloguj się':'Wyloguj';nav.querySelector('[data-view=admin]').hidden=session.role!=='admin';nav.querySelector('[data-view=profile]').hidden=session.role!=='player'}
function setNav(view){current=view;for(const b of nav.querySelectorAll('button')){if(b.dataset.view===view)b.setAttribute('aria-current','page');else b.removeAttribute('aria-current')}}
async function render(view,opts={},mode='push',state=null){
  showArchiveYears();
  opts=routeOptions(opts);
  if((view==='admin'&&session.role!=='admin')||(view==='profile'&&session.role!=='player')){view='home';opts={};mode=mode==='restore'?'restore':'replace'}
  if(mode==='restore'&&state){
    route={...state,view,opts};
    resultFilters={...route.resultFilters};gpFilters={...route.gpFilters};calendarFilter=route.calendarFilter||'';profileFilters={...emptyProfileFilters(),...route.profileFilters};
    history.replaceState(route,'',routeUrl(view,opts));
  }else if(!route||mode==='replace'||!sameRoute(route,view,opts)){
    if(route&&!restoring)saveRoute({scroll:window.scrollY});
    const push=!!route&&mode!=='replace';
    const old=route;
    route=newRoute(view,opts,push?old.depth+1:(old?.depth||0),push?old:old?.parent);
    if(push)history.pushState(route,'',routeUrl(view,opts));else history.replaceState(route,'',routeUrl(view,opts));
  }
  const scroll=mode==='restore'?route.scroll||0:0,focus=mode==='restore'?route.returnFocus:null;
  restoring=true;
  backControl.hidden=view==='home'||route.depth===0||(view==='results'&&!!opts.event);
  main.dataset.view=view;
  if(dispose){dispose();dispose=null}const seq=++sequence;setNav(view);main.replaceChildren(info('Odczyt danych…'));
  window.scrollTo({top:0,behavior:'instant'});
  try{
    // A detail URL already identifies the event; its response supplies all metadata.
    if(view==='results'&&opts.event){await resultDetail(opts.event,seq);return;}
    if(view==='champions'){await championsView(seq);return;}
    const loadedEvents=await api('/api/events');if(seq!==sequence)return;events=loadedEvents.map(displayedCompetition);main.replaceChildren();
    if(view==='home')home();
    else if(view==='events')eventView();
    else if(view==='results')resultsList();
    else if(view==='gp')await gpView(seq);
    else if(view==='points')await pointsView(seq);
    else if(view==='profile'&&session.role==='player')await profileView(seq);
    else if(view==='admin'&&session.role==='admin')await adminView(opts.tab||'events',seq,opts.event,opts.newEvent);
    else if(view==='login')login();
    else if(view==='register')register();
    else if(view==='signup'){const e=events.find(e=>e.id===opts.event&&e.status==='open');if(e)signupView(e,seq);else main.append(heading('Zapisy na zawody'),empty('Zapisy na te zawody nie są już otwarte.'));}
    else home();
  }catch(e){if(seq===sequence)main.replaceChildren(n('p',e.message,{class:'error'}),button('Spróbuj ponownie',()=>render(view,opts)))}
  finally{if(seq===sequence){requestAnimationFrame(()=>{if(seq!==sequence)return;if(focus){const target=[...main.querySelectorAll('[data-result-id]')].find(b=>b.dataset.resultId===focus);target?.focus({preventScroll:true})}window.scrollTo({top:scroll,behavior:'instant'});restoring=false;saveRoute({scroll:window.scrollY});});}}
}
const standardDisciplines=['Spinning','Pstrągi','Method feeder','Spławik','Impreza dla dzieci'];
const disciplineKey=s=>String(s||'').trim().toLocaleLowerCase('pl').replace(/\s+/g,' ');
const calendarKinds=['Zebranie','Wydarzenie','Zarybienie'];
const calendarKind=discipline=>calendarKinds.find(kind=>disciplineKey(kind)===disciplineKey(discipline));
const upcomingCalendar=()=>events.filter(e=>['planned','open','closed'].includes(e.status));
// Equivalent historical labels share a filter; discipline, scoring and GP data remain untouched.
const archiveDisciplineAliases=new Map([
  ['mucha','Mucha'],['muchowe','Mucha']
]);
const archiveFilterDiscipline=value=>archiveDisciplineAliases.get(disciplineKey(value))??disciplineLabel(value);
const archiveFilterDisciplines=rows=>[...new Set(rows.map(e=>archiveFilterDiscipline(e.discipline)).filter(Boolean))].sort((a,b)=>a.localeCompare(b,'pl'));

let championsFilters={discipline:'',year:''};
async function championsView(seq){
  const editions=await api('/api/champions');if(seq!==sequence)return;
  const disciplines=[...new Set(editions.map(e=>e.discipline))].sort((a,b)=>a.localeCompare(b,'pl'));
  const years=[...new Set(editions.map(e=>e.year))].sort().reverse();
  const discipline=select('discipline',[['','Wszystkie dyscypliny'],...disciplines.map(x=>[x,x])],championsFilters.discipline);
  const year=select('year',[['','Wszystkie lata'],...years.map(x=>[x,x])],championsFilters.year);
  discipline.setAttribute('aria-label','Dyscyplina');year.setAttribute('aria-label','Rok');
  const content=box('champions-content'),count=countStatus();
  const tab=box('champions-view',heading('Historia Mistrzów Koła','h1'),
    info('Podia Mistrzostw Koła nr 7 z klasyfikacji końcowych. Remisy liczymy bez przerw w podium, np. 1, 2, 2, 3. Pełne wyniki zachowują miejsca z protokołu.'),
    box('toolbar champions-filters',field('Dyscyplina',discipline),field('Rok',year)),count,content);
  const draw=()=>{
    championsFilters={discipline:discipline.value,year:year.value};
    const shown=editions.filter(e=>(!discipline.value||e.discipline===discipline.value)&&(!year.value||e.year===year.value));
    showEventCount(count,editions.length,shown.length,[filterChoice(discipline),filterChoice(year)].filter(Boolean));
    const groups=[];
    for(const d of disciplines){
      const cards=shown.filter(e=>e.discipline===d).map(e=>{
        const link=n('a','Pełne wyniki',{href:'?wyniki='+encodeURIComponent(e.id)});
        link.addEventListener('click',ev=>{if(ev.button!==0||ev.metaKey||ev.ctrlKey||ev.shiftKey||ev.altKey)return;ev.preventDefault();showResults(e.id)});
        const venue=e.venue?.trim().replace(/^łowisko(?:\s*:\s*|\s+)/iu,'').trim();
        const venueLabel=venue?venue[0].toLocaleUpperCase('pl')+venue.slice(1):'Łowisko niepotwierdzone';
        const node=box('card champion-card',heading(e.title,'h3'),box('champion-meta',n('strong',e.date_label),n('span',venueLabel)));
        for(const podium of e.podia){
          const rows=podium.rows.map(x=>[x.place,x.source_place?box('champion-person',n('span',x.name),n('small',x.source_place+'. miejsce w protokole')):x.name]);
          const grid=table(['Miejsce',podium.team?'Drużyna':'Zawodnik'],rows,2,rows.map(r=>r[0]));
          for(const [i,row] of [...grid.querySelectorAll('tbody tr')].entries())row.classList.add('champion-place-'+rows[i][0]);
          node.append(box('champion-podium',...(podium.label?[heading(podium.label,'h4')]:[]),grid));
          const ties=[1,2,3].filter(m=>podium.rows.filter(x=>x.place===m).length>1);
          if(ties.length)node.append(info(ties.length===1?ties[0]+'. miejsce ex aequo.':'Miejsca ex aequo: '+ties.map(x=>x+'.').join(', ')+' '));
          if(!podium.complete)node.append(info('Pokazano tylko potwierdzone miejsca podium.'));
        }
        node.append(box('champion-links',link));return node;
      });
      if(cards.length){const section=n('section',null,{class:'champion-discipline'});section.append(heading(d,'h2'),box('champion-grid',...cards));groups.push(section);}
    }
    content.replaceChildren(...(groups.length?groups:[empty('Brak potwierdzonego podium dla wybranych filtrów.')]));
  };
  discipline.addEventListener('change',draw);year.addEventListener('change',draw);
  main.replaceChildren(tab);draw();
}

function calendarView(rows){
  const standard=[...standardDisciplines,...calendarKinds];
  const keys=new Set(standard.map(disciplineKey));
  for(const event of rows){const key=disciplineKey(event.discipline);if(key&&!keys.has(key)){standard.push(event.discipline);keys.add(key)}}
  const section=box('calendar-section',box('calendar-heading',heading('Kalendarz wydarzeń'),
    ...(session.role==='admin'?[button('+ Dodaj wydarzenie',()=>adminEventsRoute({newEvent:true}),true)]:[])));
  const filters=box('calendar-filters'),content=box('calendar-content'),count=countStatus();let selected=calendarFilter;
  const categories=[['','Wszystkie'],...standard.map(x=>[disciplineKey(x),x])];
  const draw=()=>{
    for(const b of filters.querySelectorAll('button'))b.setAttribute('aria-pressed',String(b.dataset.category===selected));
    const visible=rows.filter(e=>!selected||disciplineKey(e.discipline)===selected).sort((a,b)=>a.event_date.localeCompare(b.event_date));
    showEventCount(count,rows.length,visible.length,categories.filter(([key])=>key&&key===selected).map(([,name])=>name));
    if(visible.length){content.replaceChildren(box('grid',...visible.map(eventCard)));return}
    const icon=box('calendar-empty-icon',n('span','7'));icon.setAttribute('aria-hidden','true');
    content.replaceChildren(box('calendar-empty',icon,heading('Brak wydarzeń','h3'),n('p',selected?'Brak wydarzeń w tej kategorii.':'Nowe terminy i zapisy pojawią się tutaj po ogłoszeniu ich przez koło.')));
  };
  for(const [key,name] of categories){const b=button(name,()=>{selected=key;calendarFilter=key;saveRoute({calendarFilter});draw()});b.dataset.category=key;filters.append(b)}
  section.append(filters,count,content);draw();return section;
}
function home(){
  const title=n('h1');title.append(document.createTextNode('Koło nr '),n('span','7',{class:'hero-number'}),document.createTextNode(' Warszawa-Ochota'));
  const copy=box('hero-copy',n('div','POLSKI ZWIĄZEK WĘDKARSKI',{class:'eyebrow'}),title,n('p','Zawody wędkarskie i wydarzenia dla dzieci'));
  const logo=n('img',null,{src:'/logo.avif?v=024',alt:'Logo Koła PZW nr 7 Warszawa-Ochota',class:'hero-logo',width:'110',height:'110'});
  const hero=box('hero',copy,logo);
  const calendar=calendarView(upcomingCalendar());
  const calendarHeading=calendar.querySelector('h2');calendarHeading.tabIndex=-1;
  const shortcut=(label,description,fn)=>{const b=button('',fn);b.className='home-shortcut';b.append(n('strong',label),n('span',description));return b;};
  const shortcuts=box('home-shortcuts',
    shortcut('Wyniki zawodów','Archiwum wyników',()=>render('results')),
    shortcut('Grand Prix','Klasyfikacje roczne',()=>render('gp')),
    shortcut('Terminarz','Nadchodzące zawody',()=>{calendarHeading.focus({preventScroll:true});calendar.scrollIntoView({block:'start',behavior:'instant'});}));
  shortcuts.setAttribute('role','group');shortcuts.setAttribute('aria-label','Szybki dostęp');
  main.append(hero,calendar,shortcuts);
  const notice=officialNotice();if(notice)main.append(notice);
}
function eventView(){main.append(calendarView(events))}
async function pointsView(seq){
  main.append(heading('Punktacja Grand Prix Koła'));
  main.append(box('card',heading('Od sezonu 2027','h3'),n('strong','Klasyfikacja ujemna: mniej punktów = lepsze miejsce.')));
  main.append(box('card',heading('Do sezonu 2026 włącznie','h3'),info('Obowiązują opublikowane klasyfikacje archiwalne. Portal nie przelicza tych sezonów.')));
  const details=box('card',heading('Ustawienia poszczególnych dyscyplin','h3'));
  const status=info('Odczyt ustawień…');status.setAttribute('role','status');
  details.append(status);main.append(details);
  try{
    const rules=await api('/api/gp-rules');if(seq!==sequence)return;
    if(rules.length)status.replaceWith(table(['Sezon','Dyscyplina','Kolejność punktacji'],
      rules.map(r=>[r.year,disciplineLabel(r.discipline),r.direction==='asc'?'Mniej punktów = lepsze miejsce':'Więcej punktów = lepsze miejsce'])));
    else status.textContent='Nie zapisano oddzielnych ustawień dla poszczególnych dyscyplin.';
  }catch{if(seq===sequence)status.textContent='Nie udało się odczytać ustawień dyscyplin.';}
}
const signup=e=>render('signup',{event:e.id});
function signupView(e,seq){
  main.replaceChildren(heading('Zapisy na zawody'),box('card',heading(e.title,'h3'),info(date(e.event_date)+' · '+e.discipline)));
  const fields=session.role==='player'?[info('Zapis na podstawie powiązanego konta: '+session.player.first_name+' '+session.player.last_name)]:[field('Imię i nazwisko',input('name','','text',true)),field('Kontakt dla organizatora',input('contact','','text',true)),info('Dane kontaktowe widzi wyłącznie administrator. Zgłoszenie wymaga potwierdzenia.')];
  main.append(box('card',form(fields,'Wyślij zgłoszenie',async b=>{const r=await api('/api/signup',{event_id:e.id,...b});if(seq===sequence)main.replaceChildren(heading('Zgłoszenie'),n('p',r.message,{class:'ok'}),button('Powrót do zawodów',()=>render('events')))})));
}
const showResults=id=>render('results',{event:id});
// Public source catalogue, separate from imported participant records.
const clubNotice={"event_date":"2026-12-19","discipline":"Pstrągi","title":"Towarzyskie zawody – spinning kontra mucha","url":"https://pzw7.pzw.pl/szczegoly-artykulu/zawody-towarzyskie-spinning-kontar-mucha-19122026_nX4RP3RmHR6HWWozVIql?parent_way=5065"};
function sourceLink(title,url){return n('a',title,{href:url,target:'_blank',rel:'noopener noreferrer',class:'source-link'});}
function officialNotice(){
  const today=new Date().toLocaleDateString('sv-SE',{timeZone:'Europe/Warsaw'});
  if(today>clubNotice.event_date||events.some(e=>e.source_url===clubNotice.url||e.event_date===clubNotice.event_date&&/spinning/i.test(e.discipline)))return null;
  return box('source-catalogue',heading('Ogłoszenie koła','h2'),box('card event',n('span','Ogłoszenie z oficjalnej strony',{class:'tag'}),heading(clubNotice.title,'h3'),info(date(clubNotice.event_date)+' · '+clubNotice.discipline),n('p','Termin według tytułu komunikatu. Szczegóły i zapisy u organizatora.'),sourceLink('Otwórz ogłoszenie',clubNotice.url)));
}
// Keep archival evidence and profile links unchanged; only trim the public note.
function publicResultNotes(note){
  return (note||'')
    .replace(/\s*\(przynależność\s+potwierdza[^()]*\)/giu,'')
    .replace(/;\s*przynależność\s+do\s+[^;.!?]+\s+potwierdza[^;.!?]*(?=\.|$)/giu,'')
    .split(/(?<=[.!?])\s+(?=[A-ZĄĆĘŁŃÓŚŹŻ„])/u)
    .filter(part=>!/^\s*(?:przynależność(?=\s|[:.,]|$)|potwierdzenie przynależności\b|wynik teamu pokazano przy obu zawodnikach\b|na zawodach ogólnopolskich startowali jako Robinson Team\.)/iu.test(part))
    .join(' ').trim();
}
async function resultDetail(id,seq){
  const detail=box('result-detail');
  const fromList=route?.parent?.view==='results'&&!route.parent.opts?.event;
  const backButton=button(route?.parent?.view==='profile'?'← Wróć do moich startów':fromList||!route?.depth?'← Powrót do listy zawodów':'← Wstecz',()=>goBack('results'));
  const detailTitle=e=>e?.title+(e?.event_date?' · '+date(e.event_date):'');
  const cachedEvent=events.find(e=>e.id===id&&e.status==='finished');
  const title=heading(cachedEvent?detailTitle(cachedEvent):'Wyniki zawodów');
  const resultBody=box('card',info('Odczyt wyników…'));
  detail.replaceChildren(box('actions',backButton),title,resultBody);
  main.replaceChildren(detail);window.scrollTo({top:0,behavior:'instant'});backButton.focus({preventScroll:true});
  try{const r=await api('/api/results?event='+encodeURIComponent(id));if(seq!==sequence)return;
    r.event=displayedCompetition(r.event);
    title.textContent=detailTitle(r.event);
    resultFilters={...resultFilters,year:r.event.event_date.slice(0,4),discipline:archiveFilterDiscipline(r.event.discipline)};
    saveRoute({resultFilters:{...resultFilters}});
    resultBody.replaceChildren(info([r.event.scope==='international'?'Międzynarodowe':null,r.event.discipline,r.event.venue].filter(Boolean).join(' · ')));
    const schoolVenueSource='https://om.pzw.pl/szczegoly-artykulu/mistrzostwa-szkolek-okregu-mazowieckiego-pzw-16052026r-kobialka_uXO7sZjQ5gKIZ8kc0y6K';
    let notes=r.event.notes;
    const evidence=(r.evidence||[]).map(({label,url})=>[label,url]);
    if(id==='archive-2026-05-16-szkolki-okreg-splawik'&&notes?.includes(schoolVenueSource)){
      notes=notes.replace(' Miejsce potwierdzone w relacji Okręgu: '+schoolVenueSource,'');
      evidence.push(['Relacja organizatora i potwierdzenie łowiska',schoolVenueSource]);
    }
    if(id==='archive-2026-04-25-kobialka-okreg-splawik'&&notes?.includes('II tura: 17.05.2026')){
      evidence.push(['Wyniki I tury (PDF)','https://om.pzw.pl/brepo/panel_repo/2026/04/25/umouxt/komunikat-nr-4.pdf'],
        ['Komunikat o przełożeniu II tury (PDF)','https://om.pzw.pl/brepo/panel_repo/2026/04/26/z3kfh2/komunikat-nr-5.pdf']);
    }
    notes=publicResultNotes(notes);
    if(notes)resultBody.append(info(notes));
    if(evidence.length)resultBody.append(box('actions',...evidence.map(([label,href])=>n('a',label,{href,target:'_blank',rel:'noopener noreferrer'}))));
    if(r.club7_rows?.some(rows=>rows.length))resultBody.append(info('„Koło 7” oznacza zawodników lub drużyny, których start dla Ochoty potwierdza źródło.'));
    if(r.interclub_organizer_source)resultBody.append(n('a','Archiwalna relacja organizatora',{href:r.interclub_organizer_source,rel:'noopener noreferrer',target:'_blank'}));
    if(r.interclub_sections&&!r.interclub_excerpt)resultBody.append(info('Pełny protokół wszystkich kół. Do historii zawodników Koła 7 powiązano potwierdzone osoby; pozostałe nazwiska zachowano zgodnie ze źródłem.'));
    let roundGroup=null;
    function appendSection(label,grid,isRound){
      const section=box('result-section',heading(label,'h3'),grid);
      const photo=fotoFb(r.event,label,grid);if(photo)section.append(photo);
      const tableHeaders=[...grid.querySelectorAll('thead th')];
      const headerNames=tableHeaders.map(th=>th.textContent);
      const feederMobileLabels={
        'Miejsce w turze|Zawodnik|Nr startowy|Waga [g]|Pkt sektorowe':['Miejsce',null,'Nr start.','Waga [g]','Pkt sekt.'],
        'Miejsce w sektorze|Zawodnik|Nr startowy|Waga [g]|Pkt sektorowe':['Miejsce sekt.',null,'Nr start.','Waga [g]','Pkt sekt.'],
        'Miejsce w sektorze|Zawodnik|Waga [g]|Pkt sektorowe':['Miejsce sekt.',null,'Waga [g]','Pkt sekt.'],
        'Miejsce w turze|Zawodnik|Waga [g]|Pkt sektorowe':['Miejsce',null,'Waga [g]','Pkt sekt.'],
        'Miejsce końcowe|Zawodnik|Waga z dwóch tur [g]|Suma punktów sektorowych':['Miejsce',null,'Waga [g]','Pkt sekt.']
      }[headerNames.join('|')];
      if(feederMobileLabels&&!grid.classList.contains('result-table-fit')){
        grid.classList.add('result-feeder-compact');
        tableHeaders.forEach((th,index)=>{
          const label=feederMobileLabels[index];
          if(!label)return;
          th.dataset.feederMetric=label.startsWith('Waga')?'weight':label.startsWith('Pkt')?'points':label.startsWith('Nr')?'bib':'place';
          th.setAttribute('aria-label',headerNames[index]);th.title=headerNames[index];
          th.append(n('span',label,{class:'feeder-short-label','aria-hidden':'true'}));
        });
      }
      if(isRound&&!grid.classList.contains('result-table-fit')){
        const cells=[...grid.querySelectorAll('thead th')];
        const labels=cells.map(cell=>cell.textContent);
        if(labels.join('|')==='Miejsce|Zawodnik|Sektor / stan.|Pkt sektorowe|Waga'){
          grid.classList.add('result-round-compact');
          for(const [index,short] of [[2,'Sektor'],[3,'Pkt']]){
            const cell=cells[index];
            cell.setAttribute('aria-label',labels[index]);
            cell.title=labels[index];
            cell.append(n('span',short,{class:'round-short-label','aria-hidden':'true'}));
          }
        }
      }
      if(isRound){
        if(!roundGroup){roundGroup=box('result-rounds');resultBody.append(roundGroup);}
        roundGroup.append(section);
      }else{roundGroup=null;resultBody.append(section);}
    }
    const publishedSections=r.interclub_sections||r.linked_score_sections||r.sections;
    if(publishedSections?.length){
      for(const [sectionIndex,t] of publishedSections.entries()){
        const grid=table(t.headers,t.rows.map(x=>[...(x.display_cells||x.cells),x.player_id]),t.headers.length,t.rows.map(x=>x.placing));
        const ourRows=r.club7_rows?.[sectionIndex];
        if(ourRows?.length){
          const tr=grid.querySelectorAll('tbody tr');
          for(const i of ourRows){
            const row=tr[i];if(!row)continue;
            row.classList.add('result-club7');
            const cell=row.querySelector('.rank-name')||row.cells[1]||row.cells[0];
            if(cell){
              const original=n('span');
              original.append(...cell.childNodes);
              cell.append(original,document.createTextNode(' '),n('span','Koło 7',{class:'result-club7-label'}));
            }
          }
        }
        if(t.memorial_summary)grid.classList.add('result-memorial-summary');
        else if(r.event.id==='archive-2011-06-18-zegrze-okreg-spinning'||r.fit_result_tables||r.club7_rows){
          grid.classList.add('result-table-fit');
          if(r.district_team_rounds||r.fit_compact_tables)grid.classList.add('result-table-fit-team');
          grid.querySelector('table')?.setAttribute('role','table');
          for(const group of grid.querySelectorAll('thead,tbody'))group.setAttribute('role','rowgroup');
          for(const row of grid.querySelectorAll('tr'))row.setAttribute('role','row');
          for(const header of grid.querySelectorAll('th'))header.setAttribute('role','columnheader');
          for(const cell of grid.querySelectorAll('td')){
            cell.setAttribute('role','cell');
            const headerOffset=cell.parentElement.cells.length-t.headers.length;
            cell.dataset.caption=t.headers[cell.cellIndex-headerOffset]??'Miejsce';
            if(cell.cellIndex===1||(r.club7_rows&&cell.classList.contains('rank-name')))cell.classList.add('result-fit-name');
          }
        }
        appendSection(t.label,grid,/(?:^|\s)(?:I{1,3}|IV|V|\d+)\s+tura\b|\btura\s+(?:I{1,3}|IV|V|\d+)\b/i.test(t.label));
      }
      return;
    }
    const byRound=new Map();
    for(const item of r.rows){if(!byRound.has(item.round_key))byRound.set(item.round_key,[]);byRound.get(item.round_key).push(item);}
    const rich=r.rows.some(x=>x.sector_points!=null);
    const roundLabel=k=>k==='T1'?'Tura 1':k==='T2'?'Tura 2':k;
    for(const [round,items] of byRound){
      let headers=['Miejsce','Zawodnik','Waga'],rows;
      if(round==='overall'&&rich&&byRound.has('T1')&&byRound.has('T2')){
        headers=['Miejsce','Zawodnik','T1 stan.','T1 pkt','T1 waga','T2 stan.','T2 pkt','T2 waga','Suma pkt','Suma waga'];
        const t1=new Map(byRound.get('T1').map(x=>[x.player_id,x])),t2=new Map(byRound.get('T2').map(x=>[x.player_id,x]));
        rows=items.map(x=>{const p=t1.get(x.player_id),q=t2.get(x.player_id);return [x.placing,x.first_name+' '+x.last_name,p?.station||'—',p?.sector_points,weight(p?.weight_g),q?.station||'—',q?.sector_points,weight(q?.weight_g),x.sector_points,weight(x.weight_g),x.player_id];});
      }else if(rich&&items.some(x=>x.station)){
        headers=['Miejsce','Zawodnik','Sektor / stan.','Pkt sektorowe','Waga'];rows=items.map(x=>[x.placing,x.first_name+' '+x.last_name,x.station||'—',x.sector_points,weight(x.weight_g),x.player_id]);
      }else if(items.some(x=>x.historical_points!=null||x.historical_note)){
        const hasPoints=items.some(x=>x.historical_points!=null),hasNote=items.some(x=>x.historical_note);
        headers=['Miejsce','Zawodnik',...(hasPoints?[items.find(x=>x.point_label)?.point_label||'Punkty']:[]),'Waga',...(hasNote?['Uwagi']:[])];
        rows=items.map(x=>[x.placing,x.display_name||x.source_name||x.first_name+' '+x.last_name,...(hasPoints?[x.historical_points]:[]),weight(x.weight_g),...(hasNote?[x.historical_note||'']:[]),x.player_id]);
      }else rows=items.map(x=>[x.placing,x.first_name+' '+x.last_name,weight(x.weight_g),x.player_id]);
      appendSection(round==='overall'?(r.club_classification?'Klasyfikacja końcowa – otwarta':'Klasyfikacja końcowa'):roundLabel(round),table(headers,rows,headers.length),/^T\d+$/.test(round));
      if(round==='overall'&&r.club_classification){
        const club=r.club_classification,hasRoundPoints=club.rows.some(x=>x.sector_points!=null);
        const headers=['Miejsce','Zawodnik','Miejsce open',...(hasRoundPoints?['T1 pkt','T2 pkt','Suma pkt']:[]),'Suma waga'];
        appendSection('Klasyfikacja Koła nr 7',table(headers,club.rows.map(x=>[x.placing,x.first_name+' '+x.last_name,x.open_placing,...(hasRoundPoints?[x.round1_points,x.round2_points,x.sector_points]:[]),weight(x.weight_g),x.player_id]),headers.length,club.rows.map(x=>x.placing)),false);
        if(!club.complete)resultBody.append(info('Klasyfikacja niepełna. Pokazano tylko pozycje podium, które można potwierdzić w wynikach otwartych.'));
        resultBody.append(n('a','Źródło klasyfikacji kołowej',{href:club.source_url,target:'_blank',rel:'noopener noreferrer'}));
      }
    }
    if(!r.rows.length)resultBody.append(empty('Brak opublikowanych pozycji.'));
  }catch(e){if(seq===sequence)resultBody.replaceChildren(n('p',e.message,{class:'error'}))}
}
function resultCardDate(e){
  const fallback={title:e.title,when:date(e.event_date)};
  if(!/^\d{4}-\d{2}-\d{2}$/.test(e.event_date))return fallback;
  const [year,month,day]=e.event_date.split('-').map(Number);
  const suffix=/\s*\(([^()]+)\)\s*$/.exec(e.title);
  if(!suffix||!e.title.slice(0,suffix.index).trim())return fallback;
  const text=suffix[1].trim();
  const numeric=/^(?:(\d{1,2})(?:\.(\d{1,2}))?\s*[–—-]\s*)?(\d{1,2})\.(\d{1,2})(?:\.(\d{4}))?\.?$/.exec(text);
  const verbal=/^(?:(\d{1,2})\s*[–—-]\s*)?(\d{1,2})\s+([a-ząćęłńóśźż]+)(?:\s+(\d{4})(?:\s*r\.?)?)?$/i.exec(text);
  let startDay,endDay,startMonth=month,endMonth=month,suffixYear=year;
  if(numeric){
    const [,d1,m1,d2,m2,y]=numeric;startDay=Number(d1??d2);endDay=Number(d2);
    startMonth=Number(m1??m2);endMonth=Number(m2);suffixYear=Number(y??year);
  }else if(verbal){
    const [,d1,d2,m,y]=verbal;
    const polishMonths='stycznia lutego marca kwietnia maja czerwca lipca sierpnia września października listopada grudnia'.split(' ');
    startMonth=endMonth=polishMonths.indexOf(m.toLocaleLowerCase('pl'))+1;
    startDay=Number(d1??d2);endDay=Number(d2);suffixYear=Number(y??year);
  }else return fallback;
  const finalDate=new Date(Date.UTC(year,endMonth-1,endDay));
  if(year!==suffixYear||month!==startMonth||day!==startDay||finalDate.getUTCFullYear()!==year||
     finalDate.getUTCMonth()+1!==endMonth||finalDate.getUTCDate()!==endDay||
     endMonth<startMonth||(endMonth===startMonth&&endDay<startDay))return fallback;
  const pad=x=>String(x).padStart(2,'0');
  const end=pad(endDay)+'.'+pad(endMonth)+'.'+year;
  const start=startDay===endDay&&startMonth===endMonth?'':pad(startDay)+(startMonth===endMonth?'':'.'+pad(startMonth))+'–';
  return {title:e.title.slice(0,suffix.index).trim(),when:start+end};
}
function resultsList(){
  const rows=events.filter(e=>e.status==='finished'),f=selectFilter(rows,resultFilters.year,resultFilters.discipline,resultFilters.scope);
  const venueKey=value=>{
    const name=String(value??'').trim();
    const key=searchCompetition(name);
    // Historical records may have a season summary or missing-data note in the venue field.
    const notVenue=/^(?:cykle?\b.*|klasyfikacja\b.*|nie (?:podano|ustalono|dotyczy)\b.*|lowisko nie(?:okreslone|potwierdzone)|brak danych|grand prix polski|okreg mazowiecki pzw|cztery zawody|ostatnie 30 tur)$/;
    return key&&!notVenue.test(key)?name.toLocaleLowerCase('pl'):'';
  };
  const names=new Map();
  for(const e of rows){const key=venueKey(e.venue);if(key&&!names.has(key))names.set(key,e.venue.trim())}
  const venue=select('venue',[['','Wszystkie łowiska'],...[...names].sort((a,b)=>a[1].localeCompare(b[1],'pl'))],resultFilters.venue);
  const search=input('result-search',resultFilters.search,'search');
  search.placeholder='Np. Puchar Wisły';
  f.ui.classList.add('result-filters');
  f.ui.append(field('Łowisko',venue),field('Szukaj po nazwie zawodów',search));
  const searchable=new Map(rows.map(e=>[e.id,{title:searchCompetition([e.title,e.original_title,e.result_alias,e.result_alias?e.event_date.slice(0,4):null].filter(Boolean).join(' ')),venue:venueKey(e.venue)}]));
  const count=countStatus(),content=box('grid'),list=box('result-list',heading('Wyniki '+archiveYears()),f.ui,count,content);
  main.append(list);
  function open(id){saveRoute({returnFocus:id,scroll:window.scrollY});render('results',{event:id})}
  function update(){
    resultFilters={year:f.y.value,discipline:f.d.value,scope:f.scope.value,venue:venue.value,search:search.value};
    saveRoute({resultFilters:{...resultFilters}});
    const query=searchCompetition(search.value),terms=query?query.split(' '):[];
    const visible=f.filter().filter(e=>{
      const match=searchable.get(e.id);
      return (!venue.value||match.venue===venue.value)&&terms.every(term=>match.title.includes(term));
    });
    const applied=[f.scope,f.d,f.y,venue].map(filterChoice).filter(Boolean);
    if(query)applied.push('Szukaj: '+search.value.trim());
    showEventCount(count,rows.length,visible.length,applied);
    content.replaceChildren(...(visible.length?visible.map(e=>{
      const openButton=button('Otwórz wyniki',()=>open(e.id),true);openButton.dataset.resultId=e.id;
      const card=resultCardDate(e),title=heading(card.title,'h3'),titleButton=button(card.title,()=>open(e.id));
      if(card.title!==e.title)titleButton.setAttribute('aria-label',e.title);
      titleButton.className='result-title';title.replaceChildren(titleButton);
      const meta=n('p',null,{class:'muted'});
      meta.append(n('strong',card.when,{class:'result-card-date'}),document.createTextNode(' · '+e.discipline));
      const extra=e.result_alias&&!searchCompetition(e.title).includes(searchCompetition(e.result_alias))
        ?n('p','Także: '+e.result_alias,{class:'muted'}):null;
      return box('card event',title,meta,...(extra?[extra]:[]),openButton);
    }):[empty('Brak wyników w tym zakresie.')]));
  }
  f.y.onchange=f.d.onchange=f.scope.onchange=venue.onchange=update;
  search.addEventListener('input',update);update();
}
async function gpView(seq){
  const archive=await api('/api/gp-seasons');if(seq!==sequence)return;
  const rows=events.filter(e=>e.gp),years=[...new Set([...rows.map(e=>e.event_date.slice(0,4)),...archive.map(e=>String(e.year))])].sort().reverse(),ds=[...new Set([...rows.map(e=>disciplineLabel(e.discipline)),...archive.map(e=>disciplineLabel(e.discipline))])].sort();
  main.append(heading('Grand Prix Koła'));
  if(!years.length){main.append(empty('Nie dodano jeszcze zawodów zaliczanych do Grand Prix.'));return}
  const year=select('year',years.map(x=>[x,x]),years.includes(gpFilters.year)?gpFilters.year:years[0]),discipline=select('discipline',ds.map(x=>[x,x]),ds.includes(disciplineLabel(gpFilters.discipline))?disciplineLabel(gpFilters.discipline):ds[0]),detail=box('card');main.append(box('toolbar',field('Sezon',year),field('Dyscyplina',discipline)),detail);let ticket=0;
  async function update(){const t=++ticket;gpFilters={year:year.value,discipline:discipline.value};saveRoute({gpFilters:{...gpFilters}});detail.replaceChildren(info('Odczyt klasyfikacji…'));try{const r=await api('/api/gp?year='+year.value+'&discipline='+encodeURIComponent(discipline.value));if(t!==ticket||seq!==sequence||current!=='gp')return;
    detail.replaceChildren(heading('Sezon '+r.year+' · '+r.discipline,'h3'),info(r.rounds.length+' zakończonych zawodów zaliczanych do GP'));
    if(r.archive?.length){
      detail.replaceChildren(heading('Sezon '+r.year+' · '+r.discipline,'h3'),info('Archiwalna klasyfikacja opublikowana przez koło.'));
      for(const c of r.archive){
        if(c.category)detail.append(heading(c.category,'h4'));
        let places=c.rows.map(x=>x.placing),note=c.note;
        // The club's 2022 float sheet gives sorted totals, but no places or tie-break.
        if(c.id==='archive-gp-2022-splawik'){
          const i=c.headers.indexOf('Suma'),raw=c.rows.map(x=>String(x.cells[i]??'').trim()),totals=raw.map(Number);
          if(i>=0&&raw.every(x=>/^\d+$/.test(x))&&totals.every((x,j)=>j===0||totals[j-1]>=x)){
            places=totals.map((x,j)=>totals.indexOf(x)+1);
            note='W oryginale nie ma kolumny miejsca. Lokaty pokazano według opublikowanej sumy, z miejscami ex aequo. Punktacji nie przeliczano.';
          }
        }
        const grid=table(c.headers,c.rows.map(x=>[...(x.display_cells||x.cells),x.player_id]),c.headers.length,places);
        const oldIceInterim=c.id==='archive-gp-2011-lod-stan-posredni';
        if(oldIceInterim)grid.classList.add('gp-old-ice-interim');
        detail.append(grid,info(note));
        if(oldIceInterim&&c.source_url==='https://pzw7.pl.tl/Klasyfikacje.htm')
          detail.append(n('a','Tabela źródłowa ze starej strony Koła',{href:c.source_url,target:'_blank',rel:'noopener noreferrer'}));
      }
      return;
    }
    if(Number(r.year)<2027){detail.append(info('Brak opublikowanej klasyfikacji archiwalnej. Automatyczne podliczanie GPx od sezonu 2027.'),heading('Zawody cyklu','h4'),...r.rounds.map(e=>box('actions',n('span',eventName(e)),button('Wyniki',()=>showResults(e.id)))));return;}
    if(!r.rule)detail.append(n('p','Nie ustalono zasad kolejności punktowej – tabela nie jest klasyfikacją końcową.',{class:'notice'}));
    detail.append(table(['Miejsce','Zawodnik','Punkty','Starty'],r.rows.map(x=>[x.placing,x.first_name+' '+x.last_name,x.points,x.starts,x.player_id]),4),heading('Zawody cyklu','h4'),...r.rounds.map(e=>box('actions',n('span',eventName(e)),button('Wyniki',()=>showResults(e.id)))));
  }catch(e){if(t===ticket)detail.replaceChildren(n('p',e.message,{class:'error'}))}}
  year.onchange=discipline.onchange=update;await update();
}
function profileTable(headers,rows){
  const wrapper=table(headers,rows);
  wrapper.classList.add('profile-table');
  wrapper.dataset.columns=String(headers.length);
  if(headers.includes('Wynik wg protokołu'))wrapper.dataset.protocol='true';
  for(const tr of wrapper.querySelectorAll('tbody tr'))for(const [i,td] of [...tr.cells].entries())td.dataset.caption=headers[i];
  return wrapper;
}
async function profileView(seq){
  const c=await api('/api/me');if(seq!==sequence)return;c.history=c.history.map(displayedCompetition);c.current_registrations=c.current_registrations.map(displayedCompetition);main.append(heading(c.profile.first_name+' '+c.profile.last_name),box('card metric',n('strong',c.starts),info('Starty w zawodach')),heading('Aktualne zapisy','h3'),profileTable(['Data','Zawody','Status'],c.current_registrations.map(r=>[date(r.event_date),r.title,label(r.registration_status)])),heading('Historia','h3'));
  const historyList=box('profile-history-list');
  const published=new Set(events.filter(e=>e.status==='finished').map(e=>e.id));
  const disciplines=archiveFilterDisciplines(c.history);
  const years=[...new Set(c.history.map(e=>e.event_date.slice(0,4)))].sort().reverse();
  const ranga=[['club','Kołowe (PZW7)'],['district','Okręg Mazowiecki'],['national','Ogólnopolskie'],['international','Międzynarodowe']];
  function fitProfileTables(){
    if(seq!==sequence)return;
    const wrappers=[...main.querySelectorAll('.profile-table')];
    // Measure real column widths: system fonts and recorded scores vary across devices.
    for(const wrapper of wrappers)wrapper.classList.remove('profile-fit-grid');
    if(!matchMedia('(max-width:600px)').matches)return;
    const overflow=wrappers.filter(wrapper=>wrapper.scrollWidth>wrapper.clientWidth+1);
    for(const wrapper of overflow)wrapper.classList.add('profile-fit-grid');
  }
  let profileWidth=main.clientWidth;
  const onHistoryResize=()=>{
    if(seq===sequence&&main.clientWidth!==profileWidth){profileWidth=main.clientWidth;fitProfileTables()}
  };
  if('ResizeObserver' in window){
    const observer=new ResizeObserver(onHistoryResize);
    observer.observe(main);dispose=()=>observer.disconnect();
  }else{
    window.addEventListener('resize',onHistoryResize);dispose=()=>window.removeEventListener('resize',onHistoryResize);
  }
  document.fonts?.ready.then(fitProfileTables);
  if(c.history.length){
    const d=select('profile-discipline',[['','Wszystkie'],...disciplines.map(x=>[x,x])],archiveFilterDiscipline(profileFilters.discipline));
    const y=select('profile-year',[['','Wszystkie'],...years.map(x=>[x,x])],profileFilters.year);
    const r=select('profile-scope',[['','Wszystkie rangi'],...ranga],profileFilters.scope);
    const count=countStatus();
    const clear=button('Wyczyść filtry',()=>{d.value=y.value=r.value='';update()});
    const controls=box('profile-filters',field('Dyscyplina',d),field('Rok',y),field('Ranga zawodów',r));
    controls.setAttribute('role','group');controls.setAttribute('aria-label','Filtry historii startów');
    main.append(controls,box('profile-filter-status',count,clear),historyList);
    const cards=new Map();
    function update(){
      profileFilters={discipline:d.value,year:y.value,scope:r.value};saveRoute({profileFilters:{...profileFilters}});
      const selected=c.history.filter(e=>(!d.value||archiveFilterDiscipline(e.discipline)===d.value)&&(!y.value||e.event_date.startsWith(y.value))&&(!r.value||e.scope===r.value));
      showEventCount(count,c.history.length,selected.length,[r,d,y].map(filterChoice).filter(Boolean));
      clear.disabled=!d.value&&!y.value&&!r.value;
      historyList.replaceChildren(...(selected.length?selected.map(e=>{if(!cards.has(e.id))cards.set(e.id,historyCard(e));return cards.get(e.id)}):[empty('Brak zawodów pasujących do filtrów.')]));
      fitProfileTables();
    }
    for(const filter of [d,y,r])filter.addEventListener('change',update);
    update();
  }else{const count=countStatus();showEventCount(count,0,0);main.append(count,empty('Brak historii.'));}
  function historyCard(e){
    const showPoints=e.results.some(r=>r.historical_points!=null&&r.historical_point_label);
    const showSector=e.results.some(r=>Number.isFinite(r.sector_points));
    const showStation=e.results.some(r=>r.station);
    const showWeight=(!showPoints&&!showSector)||e.results.some(r=>r.weight_g!=null);
    const hasStage=e.results.some(r=>r.round_key==='stage');
    const czorsztyn=e.id==='archive-2011-02-18-czorsztyn-national-podlodowe';
    const headers=[hasStage?'Klasyfikacja':'Tura','Miejsce',...(showStation?['Stanowisko']:[]),...(showSector?['Pkt sektorowe']:[]),...(showWeight?['Waga']:[]),...(showPoints?['Wynik wg protokołu']:[])];
    const sortGroup=k=>k==='overall'?2:k==='stage'?1:0;
    const historyRoundLabel=k=>k==='stage'?(czorsztyn?'Czorsztyn ogółem':'Klasyfikacja etapu'):k==='overall'?(czorsztyn?'Całe MP':'Końcowa'):k.replace(/^T(\d+)$/i,'Tura $1');
    const ordered=[...e.results].sort((a,b)=>sortGroup(a.round_key)-sortGroup(b.round_key)||a.round_key.localeCompare(b.round_key,'pl',{numeric:true}));
    const rounds=ordered.filter(r=>r.round_key!=='overall'&&r.round_key!=='stage');
    const fmt=v=>new Intl.NumberFormat('pl-PL').format(v);
    function sectorValue(r){
      if(!Number.isFinite(r.sector_points))return '—';
      if(r.round_key==='overall'&&rounds.length>1&&rounds.length<=4&&
        rounds.every((x,i)=>x.round_key.toUpperCase()==='T'+(i+1)&&Number.isFinite(x.sector_points))&&
        Math.abs(rounds.reduce((sum,x)=>sum+x.sector_points,0)-r.sector_points)<1e-8){
        return rounds.map(x=>fmt(x.sector_points)).join(' + ')+' = '+fmt(r.sector_points);
      }
      return fmt(r.sector_points);
    }
    const rows=ordered.map(r=>[historyRoundLabel(r.round_key),r.placing,
      ...(showStation?[r.station||'—']:[]),...(showSector?[sectorValue(r)]:[]),...(showWeight?[weight(r.weight_g)]:[]),...(showPoints?[r.historical_points!=null&&r.historical_point_label?
        r.historical_point_label+': '+fmt(r.historical_points):'—']:[])]);
    const grid=profileTable(headers,rows);
    const body=grid.querySelector('tbody');
    for(const [i,r] of ordered.entries())if(body&&r.placing_scope){
      body.rows[i].cells[1].append(n('small',' ('+r.placing_scope+')',r.placing_scope==='w turze'?{class:'round-scope'}:{}));
    }
    const detail=[e.discipline,e.venue,e.registration_status?label(e.registration_status):null].filter(Boolean).join(' · ');
    const source=typeof e.source_url==='string'&&/^https?:\/\//i.test(e.source_url)?e.source_url:null;
    const links=[];
    if(published.has(e.id)&&e.results.length){
      const result=n('a','Wyniki na PZW7',{href:routeUrl('results',{event:e.id}),class:'profile-internal-results','data-result-id':e.id});
      result.addEventListener('click',click=>{
        if(click.defaultPrevented||click.button!==0||click.metaKey||click.ctrlKey||click.shiftKey||click.altKey)return;
        click.preventDefault();
        saveRoute({returnFocus:e.id,scroll:window.scrollY});
        render('results',{event:e.id});
      });
      links.push(result);
    }
    if(source)links.push(sourceLink('Źródło wyników',source));
    const card=box('card profile-history-card',heading(eventName(e),'h3'),info(detail),grid,
      ...(links.length?[box('profile-result-links',...links)]:[]));
    card.dataset.profileEvent=e.id;
    return card;
  }
  if(c.historical_gp?.length)main.append(heading('Klasyfikacje roczne GPx','h3'),profileTable(['Sezon','Dyscyplina','Kategoria','Miejsce / Lp.','Punkty'],c.historical_gp.map(x=>[x.year,disciplineLabel(x.discipline),x.category,x.placing,x.points])));
  main.append(passwordPanel());
  fitProfileTables();
}
function login(){
  if(location.protocol!=='https:'&&!['127.0.0.1','localhost'].includes(location.hostname)){main.append(heading('Logowanie'),n('p','Logowanie wymaga bezpiecznego połączenia HTTPS.',{class:'error'}),n('a','Przejdź do HTTPS',{href:'https://'+location.host+'/'}));return;}
  main.append(heading('Logowanie'),box('card',form([field('Login',input('login','','text',true)),field('Hasło',input('password','','password',true))],'Zaloguj',async b=>{await api('/api/login',b);await loadSession();await render(session.role==='admin'?'admin':'home',{},'replace')}),button('Załóż konto zawodnika',()=>render('register'))));
}
function newPasswordInput(name='password'){
  const p=input(name,'','password',true);p.minLength=4;p.maxLength=6;return p;
}
function register(){
  if(location.protocol!=='https:'&&!['127.0.0.1','localhost'].includes(location.hostname)){main.append(heading('Rejestracja'),info('Rejestracja wymaga HTTPS.'));return;}
  const loginInput=input('login','','text',true),pw=newPasswordInput(),repeat=newPasswordInput('repeat');
  main.append(heading('Załóż konto zawodnika'),box('card',info('Konto zostanie powiązane z istniejącą kartą po zatwierdzeniu przez administratora. Nie tworzymy drugiej historii tej samej osoby.'),form([field('Imię',input('first_name','','text',true)),field('Nazwisko',input('last_name','','text',true)),field('Login',loginInput),field('Hasło (4–6 znaków)',pw),field('Powtórz hasło',repeat)],'Zgłoś konto',async(b,f)=>{if(b.password!==b.repeat)throw Error('Hasła muszą być identyczne.');const {repeat,...body}=b;const r=await api('/api/register',body);f.reset();main.replaceChildren(heading('Konto zgłoszone'),n('p',r.message,{class:'ok'}),button('Powrót do logowania',()=>render('login')));})));
}
function passwordPanel(){
  const p=newPasswordInput();
  return box('card',heading('Zmień hasło','h3'),form([field('Obecne hasło',input('old_password','','password',true)),field('Nowe hasło (4–6 znaków)',p)],'Zmień hasło',async b=>{await api('/api/player/password',b);await loadSession();await render('login');main.prepend(n('p','Hasło zmienione. Zaloguj się ponownie.',{class:'ok'}));}));
}

function parseImportRows(raw){
  if(typeof raw!=='string'||raw.length>200000)throw Error('Plik jest za duży.');
  const lines=raw.replace(/^\uFEFF/,'').trim().split(/\r?\n/).filter(x=>x.trim());
  const sep=lines[0]?.includes('\t')?'\t':';';
  const parse=line=>{
    let result=[],part='',quoted=false,closed=false;
    for(let i=0;i<line.length;i++){
      const c=line[i];
      if(quoted){if(c==='"'){if(line[i+1]==='"'){part+='"';i++;}else{quoted=false;closed=true;}}else part+=c;}
      else if(c===sep){result.push(part.trim());part='';closed=false;}
      else if(c==='"'&&!part&&!closed){quoted=true;}
      else if(closed){if(c.trim())throw Error('Nieprawidłowy cudzysłów w CSV.');}
      else {if(c==='"')throw Error('Nieprawidłowy cudzysłów w CSV.');part+=c;}
    }
    if(quoted)throw Error('Nie zamknięto cudzysłowu w CSV.');
    result.push(part.trim());return result;
  };
  if(!lines.length)throw Error('Brak danych.');
  if(parse(lines[0]).join('|')!=='first_name|last_name|round_key|placing|weight_g')throw Error('Nieprawidłowy nagłówek CSV. Użyj wzoru.');
  if(lines.length<2||lines.length>1001)throw Error('Wymagane 1–1000 wierszy wyników.');
  const integer=(value,min,line)=>{if(value==='')return null;if(!/^\d+$/.test(value)||!Number.isSafeInteger(Number(value))||Number(value)<min)throw Error('Nieprawidłowa liczba w wierszu '+line+'.');return Number(value)};
  return lines.slice(1).map((line,i)=>{const a=parse(line);if(a.length!==5)throw Error('Wiersz '+(i+2)+': oczekiwano 5 kolumn.');
    return {first_name:a[0],last_name:a[1],round_key:a[2],placing:integer(a[3],1,i+2),weight_g:integer(a[4],0,i+2)};});
}
function organizerDrawPanel(ed,reload){
  const e=ed.event, drafts=ed.draw_drafts||[],first=drafts[0];
  const count=status=>ed.registrations.filter(r=>r.status===status).length;
  const confirmed=count('confirmed');
  const panel=box('card organizer-draw',heading('Losowanie stanowisk','h3'),
    info('Szkice są widoczne tylko w administracji. Nie zmieniają zapisów, wyników ani GPx.'),
    box('organizer-status',...[[confirmed,'Potwierdzeni'],[count('pending'),'Oczekujący'],
      [count('reserve'),'Rezerwa'],[drafts.length,'Zapisane tury']].map(([value,label])=>box('organizer-stat',n('strong',value),n('span',label)))));
  for(const d of drafts){
    const details=n('details');
    const draws=table(['Stanowisko','Zawodnik'],d.assignments.map(x=>[x.sector+'-'+x.stand,x.first_name+' '+x.last_name]));
    details.append(n('summary','Tura '+d.round+' · '+d.assignments.length+' stanowisk (szkic)'),draws);
    const photo=fotoFb(e,'Lista startowa · Tura '+d.round,draws,{draft:true});if(photo)details.append(photo);
    if(e.status==='closed'&&isMethodDiscipline(e.discipline))details.append(weighingDraftPanel(e.id,d,ed.weighing_drafts||[]));
    panel.append(details);
  }
  if(e.status!=='closed'){panel.append(info('Aby przygotować szkic, zamknij zapisy w ustawieniach zawodów.'));return panel;}
  if(first&&drafts.length===first.round_count){panel.append(info('Wszystkie tury mają szkic. Ten widok niczego nie publikuje.'));return panel;}
  const round=drafts.length+1, howMany=select('round_count',[[1,'Jedna tura'],[2,'Dwie tury']],String(first?.round_count??1));
  const layout=n('textarea',null,{name:'layout',rows:'3',maxlength:'3000',placeholder:'A: 1–8\nB: 9–16'});
  layout.value=first?.layout??'';
  const rules=info('');
  const updateRules=()=>{
    const two=howMany.value==='2';
    layout.placeholder=two?'Brzeg 1\nA: 1–8\nBrzeg 2\nB: 9–16':'A: 1–8\nB: 9–16';
    rules.textContent=two?'Wpisz „Brzeg 1”, a pod nim sektory. Jeśli są dwa brzegi, dodaj „Brzeg 2” i jego sektory. T2: ten sam brzeg, przeciwna połowa, co najmniej dwa numery dalej, bez przejścia ze skrajnego na skrajne.':'Wpisz jeden sektor na wiersz, np. A: 1–4, 6. Pomiń wyłączone stanowiska.';
  };
  updateRules();
  howMany.disabled=Boolean(first);
  layout.readOnly=Boolean(first);
  const review=n('p','',{role:'status'});
  const check=button('Sprawdź przed losowaniem',async()=>{
    ready=null;save.disabled=true;const observed=getInput();check.disabled=true;review.textContent='Sprawdzam…';review.className='muted';
    try{
      const result=await api('/api/admin/draw-draft/check',observed);
      if(JSON.stringify(observed)!==JSON.stringify(getInput()))return;
      ready={...observed,check:result.check};review.textContent='Gotowe: '+result.confirmed+' zawodników / '+result.stand_count+' stanowisk · sektory: '+result.sectors.join(', ')+'.';review.className='ok';save.disabled=false;
    }catch(error){review.textContent=error.message;review.className='error';}
    finally{check.disabled=false;}
  });
  const save=button('Zapisz szkic T'+round,async()=>{
    if(!ready||!confirm('Zapisać robocze losowanie T'+round+'? Nie zostanie opublikowane.'))return;
    const candidate=ready;save.disabled=true;check.disabled=true;ready=null;
    try{await api('/api/admin/draw-draft/save',candidate);await reload('organizer');}
    catch(error){review.textContent=error.message;review.className='error';check.disabled=false;}
  },true);
  const getInput=()=>({event_id:e.id,round,round_count:Number(howMany.value),layout:layout.value});
  let ready=null;save.disabled=true;
  const invalidate=()=>{ready=null;save.disabled=true;review.textContent='';};
  layout.addEventListener('input',invalidate);howMany.addEventListener('change',()=>{invalidate();updateRules();});
  const lf=field('Sektory i stanowiska',layout);lf.classList.add('wide');
  panel.append(box('formgrid',field('Liczba tur',howMany),lf),
    rules,box('actions',check,save),review);
  return panel;
}
function weighingDraftPanel(event_id,d,savedRows){
  const values=new Map(savedRows.filter(x=>x.round===d.round).map(x=>[x.player_id,x.weight_g]));
  const count=n('p','',{class:'muted'});
  const refresh=()=>{count.textContent='Wpisane wagi: '+values.size+' / '+d.assignments.length+'. Puste pole liczy się jako 0 g.';};
  refresh();
  const panel=box('organizer-weigh',heading('Ważenie robocze · T'+d.round,'h4'),count);
  for(const x of d.assignments){
    const stand=x.sector+'-'+x.stand;
    const value=input('weight_g',values.get(x.player_id)??'','number');
    value.placeholder='0';
    value.min='0';value.max='10000000';value.step='1';value.inputMode='numeric';
    const name=box('organizer-weigh-name',n('strong',stand),n('span',x.first_name+' '+x.last_name));
    const f=form([field('Waga w gramach',value)],'Zapisz wagę',async(b)=>{
      const r=await api('/api/admin/weighing-draft',{event_id,round:d.round,player_id:x.player_id,
        weight_g:b.weight_g===''?0:Number(b.weight_g),previous_weight_g:values.get(x.player_id)??null});
      values.set(x.player_id,r.weight_g);value.value=r.weight_g;refresh();
    });
    f.setAttribute('aria-label','Ważenie '+stand+' · '+x.first_name+' '+x.last_name);
    panel.append(box('organizer-weigh-row',name,f));
  }
  return panel;
}
function importResultsPanel(eventId,onSaved){
  const area=n('textarea',null,{rows:'7',placeholder:'first_name;last_name;round_key;placing;weight_g','aria-label':'Dane wyników CSV'});
  const file=n('input',null,{type:'file',accept:'.csv,.tsv,.txt,text/csv,text/tab-separated-values,text/plain','aria-label':'Plik wyników CSV'});
  const status=n('p','',{role:'status'}),preview=box('import-preview');
  let revision=0;
  const invalidate=()=>{revision++;preview.replaceChildren();status.textContent='';};
  area.addEventListener('input',invalidate);
  file.addEventListener('change',async()=>{invalidate();const ticket=revision;try{const f=file.files[0];if(!f)return;if(f.size>400000)throw Error('Plik jest za duży.');const content=await f.text();if(ticket===revision)area.value=content;}catch(e){if(ticket===revision){status.className='error';status.textContent=e.message;}}});
  const template=button('Pobierz wzór CSV',()=>{const blob=new Blob(['\uFEFFfirst_name;last_name;round_key;placing;weight_g\r\n'],{type:'text/csv;charset=utf-8'});const url=URL.createObjectURL(blob);const link=n('a',null,{href:url,download:'pzw7-wzor-wynikow.csv'});link.click();setTimeout(()=>URL.revokeObjectURL(url),2000);});
  const inspect=button('Sprawdź import',async()=>{
    invalidate();const ticket=revision;inspect.disabled=true;
    try{
      const rows=parseImportRows(area.value),plan=await api('/api/admin/import-results/preview',{event_id:eventId,rows});
      if(ticket!==revision)return;
      const options=[['','Wybierz kartę zawodnika'],...plan.roster.map(p=>[p.id,p.last_name+' '+p.first_name+' · '+p.id.slice(0,6)])];
      const choices=plan.groups.map(g=>{
        const opts=options.slice();if(!g.matches.length)opts.push(['__new__','Utwórz nową kartę']);
        const sel=select('import_mapping',opts,g.matches.length===1?g.matches[0].id:'');
        sel.setAttribute('aria-label','Powiąż '+g.first_name+' '+g.last_name);
        return {g,sel};
      });
      const confirmBox=checkbox('import_confirm','Sprawdziłem powiązania zawodników oraz wyniki.');
      const check=confirmBox.querySelector('input');
      const save=button('Zatwierdź i zapisz import',async()=>{
        save.disabled=true;status.textContent='';
        try{
          if(ticket!==revision||!check.checked||choices.some(x=>!x.sel.value))throw Error('Uzupełnij wszystkie powiązania i potwierdź podgląd.');
          const mappings=choices.map(({g,sel})=>sel.value==='__new__'?{key:g.key,create:true}:{key:g.key,player_id:sel.value});
          const r=await api('/api/admin/import-results/commit',{event_id:eventId,rows,mappings,confirm:true});
          if(ticket!==revision)return;
          area.value='';file.value='';preview.replaceChildren();status.className='ok';
          status.textContent='Zapisano '+r.inserted+' wyników, nowe karty: '+r.created+', bez zmian: '+r.unchanged+'.';
          await onSaved(r);
        }catch(e){status.className='error';status.textContent=e.message;}finally{save.disabled=false;}
      },true);
      save.disabled=true;
      const refresh=()=>{check.checked=false;save.disabled=true;};
      for(const {sel} of choices)sel.addEventListener('change',refresh);
      check.addEventListener('change',()=>{save.disabled=!check.checked||choices.some(x=>!x.sel.value);});
      const newAll=button('Wybierz nowe karty dla nieznanych',()=>{for(const {g,sel} of choices)if(!g.matches.length&&!sel.value)sel.value='__new__';refresh();});
      const summary=table(['Zawodnik ze źródła','Wyniki (tura / miejsce / waga)','Karta w bazie'],choices.map(({g,sel})=>[g.first_name+' '+g.last_name,g.rows.map(r=>r.round_key+' / '+(r.placing??'—')+' / '+weight(r.weight_g)).join(' • '),sel]));
      preview.replaceChildren(heading('Podgląd importu','h4'),info(plan.participants+' zawodników · '+plan.rows+' wyników · '+plan.rounds.join(', ')),newAll,summary,confirmBox,save);
      status.className='ok';status.textContent='Podgląd gotowy. Nie zapisano żadnych danych.';
    }catch(e){if(ticket===revision){status.className='error';status.textContent=e.message;}}finally{inspect.disabled=false;}
  },true);
  return box('card import-results',heading('Import wyników z CSV','h3'),info('Wczytaj plik UTF-8 lub wklej dane. Zachowujemy miejsca i wagi ze źródła, także remisy i zera. Import nie zmienia statusu zawodów ani punktów GP.'),field('Plik CSV',file),field('Dane wyników CSV',area),box('actions',template,inspect),status,preview);
}

const competitionStatuses=['planned','open','closed','finished','cancelled'];
const competitionStatusHint={
  planned:'Termin planowany, bez otwierania zapisów.',
  open:'Zawodnicy mogą zgłaszać udział.',
  closed:'Nowe zgłoszenia są zamknięte. Tu przygotujesz losowanie zawodów kołowych.',
  finished:'Zapisane wyniki będą widoczne na PZW7.',
  cancelled:'Zawody zostaną oznaczone jako odwołane, bez usuwania danych.'
};
const archiveCompetition=e=>/^(?:pzw7-)?archive-/.test(e.id)||['finished','cancelled'].includes(e.status);
const searchCompetition=v=>String(v??'').toLocaleLowerCase('pl').normalize('NFD').replace(/\p{M}/gu,'').replace(/ł/g,'l').replace(/[^a-z0-9]+/g,' ').trim();
const adminEventsRoute=(opts={},mode)=>render('admin',{tab:'events',...opts},mode);
function adminCompetitionLabel(e){
  let title=e.title,when=date(e.event_date);
  const suffix=/\s*\(((?:(\d{1,2})(?:\.(\d{1,2}))?\s*[–-]\s*)?(\d{1,2})\.(\d{1,2})\.(\d{4}))\)$/.exec(title);
  if(suffix&&/^\d{4}-\d{2}-\d{2}$/.test(e.event_date)){
    const [y,m,d]=e.event_date.split('-').map(Number);
    const [,range,firstDay,firstMonth,lastDay,lastMonth,year]=suffix;
    if(+year===y&&+(firstMonth??lastMonth)===m&&+(firstDay??lastDay)===d){
      title=title.slice(0,suffix.index).trim()||title;
      if(firstDay)when=range;
    }
  }
  if(e.venue){
    const division=/^(.*)\s[–—-]\s(.+)$/.exec(title);
    if(division&&searchCompetition(division[2])===searchCompetition(e.venue))title=division[1];
  }
  return {title,when};
}
function adminCompetitionList(rows){
  const f=adminEventFilters;
  const filters=selectFilter(rows,f.year,f.discipline,f.scope);
  const search=input('competition_search',f.search,'search');
  search.placeholder='Np. Puchar Lasomin';
  const status=select('competition_status',[]);
  for(const [el,label] of [[filters.scope,'Ranga'],[filters.y,'Rok'],[filters.d,'Dyscyplina'],[status,'Status']])el.setAttribute('aria-label',label);
  const list=n('ul',null,{class:'admin-competition-list','aria-label':'Lista zawodów'});
  const summary=n('p','',{class:'event-count',role:'status'});
  const noMatch=empty('');
  const more=button('Pokaż więcej',()=>{f.limit+=40;update()});
  const clear=button('Wyczyść filtry',()=>{search.value='';filters.y.value='';filters.d.value='';filters.scope.value='';status.value='';changed()});
  const groups=[['current','Bieżące'],['archive','Archiwum'],['all','Wszystkie']];
  const views=box('actions admin-competition-views');
  const current=rows.filter(e=>!archiveCompetition(e));
  const archived=rows.filter(archiveCompetition);
  const groupsRows={current,archive:archived,all:rows};
  const knownStatuses={current:['planned','open','closed'],archive:competitionStatuses,all:competitionStatuses};
  for(const [key,name] of groups){
    const b=button(name+' ('+countFormat.format(groupsRows[key].length)+')',()=>{
      if(f.group===key)return;
      f.group=key;f.limit=40;syncStatus();update();
    });b.dataset.group=key;views.append(b);
  }
  const questions=box('admin-competition-filters',field('Szukaj po nazwie lub łowisku',search),
    field('Ranga',filters.scope),field('Rok',filters.y),field('Dyscyplina',filters.d),field('Status',status));
  const items=rows.map(e=>{
    const {title,when}=adminCompetitionLabel(e);
    const scope=eventScopes.find(([key])=>key===e.scope)?.[1]||'PZW7';
    return {e,title,when,tags:scope,searchText:searchCompetition([e.title,e.original_title,e.venue,when,e.event_date].join(' '))};
  });
  const byId=new Map(items.map(item=>[item.e.id,item]));
  function syncStatus(){
    status.replaceChildren(n('option','Wszystkie statusy',{value:''}),...knownStatuses[f.group].map(k=>n('option',label(k),{value:k})));
    status.value=knownStatuses[f.group].includes(f.status)?f.status:'';
    f.status=status.value;
  }
  function changed(){
    Object.assign(f,{search:search.value,year:filters.y.value,discipline:filters.d.value,scope:filters.scope.value,status:status.value,limit:40});
    update();
  }
  function update(){
    for(const b of views.children)b.setAttribute('aria-pressed',String(b.dataset.group===f.group));
    const pool=groupsRows[f.group], terms=searchCompetition(f.search).split(' ').filter(Boolean);
    const filtered=pool.map(e=>byId.get(e.id)).filter(({e,searchText})=>
      terms.every(term=>searchText.includes(term))&&
      (!f.year||e.event_date.startsWith(f.year))&&(!f.discipline||archiveFilterDiscipline(e.discipline)===f.discipline)&&
      (!f.scope||e.scope===f.scope)&&(!f.status||e.status===f.status));
    summary.textContent='Pasuje: '+countFormat.format(filtered.length)+' / '+countFormat.format(pool.length)+
      (filtered.length>f.limit?' · Na liście: '+countFormat.format(f.limit):'');
    list.replaceChildren(...filtered.slice(0,f.limit).map(({e,title,when,tags})=>{
      const li=n('li'),b=button('',()=>{saveRoute({returnFocus:e.id});adminEventsRoute({event:e.id})});
      b.className='admin-competition-row';b.dataset.resultId=e.id;
      b.append(n('span',when,{class:'admin-competition-date'}),n('strong',title,{class:'admin-competition-title'}),
        n('span',e.venue||'—',{class:'admin-competition-venue'}),n('span',tags,{class:'admin-competition-scope'}),
        n('span',label(e.status),{class:'admin-competition-status','data-status':e.status}));
      li.append(b);return li;
    }));
    noMatch.hidden=!!filtered.length;
    noMatch.textContent=pool.length?'Nie znaleziono zawodów. Zmień lub wyczyść filtry.':
      f.group==='current'?'Brak bieżących zawodów. Użyj przycisku „+ Nowe zawody” albo zajrzyj do archiwum.':'Brak zawodów w tym widoku.';
    more.hidden=filtered.length<=f.limit;
    clear.disabled=![f.search,f.year,f.discipline,f.scope,f.status].some(Boolean);
  }
  search.addEventListener('input',changed);
  for(const el of [filters.y,filters.d,filters.scope,status])el.addEventListener('change',changed);
  syncStatus();update();
  return box('card admin-competition-browser',
    box('admin-competition-heading',heading('Zarządzanie zawodami','h3'),button('+ Nowe zawody',()=>adminEventsRoute({newEvent:true}),true)),
    views,questions,box('admin-competition-summary',summary,clear),noMatch,list,more);
}

async function adminView(tab,seq,eventId,newEvent=false){
  const tabs=[['events','Zawody i wyniki'],['players','Baza zawodników'],['accounts','Konta zawodników'],['gp','Grand Prix']];
  if(session.canChangeAdmin1Password)tabs.push(['admin1','Hasło Admin1']);

  main.append(heading('Administracja'),box('admin-tabs',...tabs.map(([k,v])=>button(v,()=>render('admin',{tab:k}),tab===k))));
  const root=box('admin-panel');main.append(root);
  if(tab==='admin1'){
    if(!session.canChangeAdmin1Password){root.append(info('Zaloguj się jako Admin1, aby zmienić jego hasło.'));return;}
    const current=input('old_password','','password',true);
    current.autocomplete='current-password';
    const newSecret=name=>{
      const el=input(name,'','password',true);
      el.minLength=6;el.maxLength=128;el.autocomplete='new-password';return el;
    };
    root.append(box('card',heading('Zmień hasło Admin1','h3'),
      info('Hasło zostanie zmienione tylko dla Admin1. Po zapisaniu zaloguj się ponownie.'),
      form([field('Obecne hasło',current),field('Nowe hasło (minimum 6 znaków)',newSecret('password')),
        field('Powtórz nowe hasło',newSecret('repeat'))],'Zapisz nowe hasło',async(b,f)=>{
          if(b.password!==b.repeat)throw Error('Nowe hasła muszą być identyczne.');
          await api('/api/admin/password',{old_password:b.old_password,password:b.password});
          f.reset();await loadSession();await render('login');
          main.prepend(n('p','Hasło Admin1 zmienione. Zaloguj się ponownie.',{class:'ok'}));
        })));
    return;
  }
  const listEvents=tab==='events'&&!eventId&&!newEvent;
  if(listEvents){
    const rows=await api('/api/admin/events');if(seq!==sequence)return;
    root.append(adminCompetitionList(rows.map(displayedCompetition)));return;
  }
  const roster=(tab==='players'||tab==='accounts'||!!eventId)?await api('/api/admin/players'):[];if(seq!==sequence)return;
  if(tab==='players'){
    const view=box('card');root.append(view);const mounted=mountAdminPlayers(view);dispose=mounted.dispose;
    root.prepend(box('card',heading('Dodaj zawodnika','h3'),form([field('Imię',input('first_name','','text',true)),field('Nazwisko',input('last_name','','text',true))],'Dodaj',async(b,f)=>{await api('/api/admin/players',b);f.reset();await render('admin',{tab:'players'})})));
    const ps=playerSelect(roster),active=select('status',[['','Wybierz status'],['active','Aktywny'],['inactive','Nieaktywny'],['historical','Historyczny']]);
    active.required=true;
    ps.addEventListener('change',()=>{const p=roster.find(x=>x.id===ps.value);active.value=p?(p.historical?'historical':p.active?'active':'inactive'):'';});
    root.append(box('card',heading('Status zawodnika','h3'),form([field('Zawodnik',ps),field('Status',active)],'Zapisz status',async b=>{await api('/api/admin/player-status',{player_id:b.player_id,status:b.status});await render('admin',{tab:'players'})})),box('card',heading('Konto zawodnika','h3'),info('Powiąż login z istniejącą kartą. Nadanie konta zawodnikowi historycznemu potwierdza jego aktywność. Zmiana hasła wyloguje stare sesje. 4–6 znaków.'),form([field('Zawodnik',playerSelect(roster)),field('Login',input('login','','text',true)),field('Hasło (4–6 znaków)',newPasswordInput())],'Utwórz / aktualizuj konto',async b=>{await api('/api/admin/account',b);await mounted.refresh()})));
  }else if(tab==='accounts'){
    const requests=await api('/api/admin/account-requests');if(seq!==sequence)return;
    const available=roster.filter(p=>(p.active||p.historical)&&!p.account_id);
    root.append(box('card',heading('Zgłoszenia kont zawodników','h3'),info('Weryfikuj tożsamość przed przypisaniem konta. Zatwierdzenie konta zawodnika historycznego nada mu status aktywny. Wybierz istniejącą kartę. Hasła zgłaszających nie są widoczne.'),requests.length?table(['Zawodnik','Login','Powiązanie'],requests.map(r=>{
      const sel=playerSelect(available);
      return [r.first_name+' '+r.last_name,r.login,box('actions',sel,button('Zatwierdź konto',async()=>{if(!sel.value)return alert('Wybierz kartę zawodnika.');if(!confirm('Potwierdzasz tożsamość i powiązanie konta?'))return;try{await api('/api/admin/account-request',{request_id:r.id,player_id:sel.value});await render('admin',{tab:'accounts'});}catch(e){alert(e.message)}},true),button('Odrzuć',async()=>{if(!confirm('Odrzucić zgłoszenie konta?'))return;try{await api('/api/admin/account-request',{request_id:r.id,reject:true});await render('admin',{tab:'accounts'});}catch(e){alert(e.message)}}))];
    })):empty('Brak oczekujących zgłoszeń.')));
    root.append(box('card',heading('Powiązane konta','h3'),table(['Zawodnik','Status konta'],roster.filter(p=>p.account_id).map(p=>[p.first_name+' '+p.last_name,p.active?'Aktywne':'Nieaktywne'])),button('Zarządzaj kontami w bazie zawodników',()=>render('admin',{tab:'players'}))));
  }else if(tab==='gp'){
    root.append(box('card',heading('Zasady klasyfikacji rocznej','h3'),n('p','Do 2026 r. wyłącznie opublikowane klasyfikacje archiwalne. Od sezonu 2027 punkty są sumowane po ustaleniu zasad danej dyscypliny.',{class:'notice'}),form([field('Rok',input('year',Math.max(2027,new Date().getFullYear()),'number',true)),field('Dyscyplina',input('discipline','','text',true)),field('Kolejność',select('direction',[['asc','Mniej punktów = lepsze miejsce'],['desc','Więcej punktów = lepsze miejsce']]))],'Zapisz',async b=>{await api('/api/admin/gp-rule',{...b,year:Number(b.year)})})));
  }else{
    const content=box('admin-panel');root.append(content);
    let formDirty=false;
    const leave=()=>{if(formDirty&&!confirm('Opuścić formularz bez zapisywania zmian?'))return;
      if(route?.parent?.view==='admin'&&route.parent.opts?.tab==='events'&&!route.parent.opts.event&&!route.parent.opts.newEvent)goBack('admin');
      else adminEventsRoute({},'replace');
    };
    root.prepend(box('actions',button('← Lista zawodów',leave)));
    let load=0;
    async function edit(id){
      const token=++load;content.replaceChildren(info('Odczyt zawodów…'));
      const ed=id?await api('/api/admin/event?event='+encodeURIComponent(id)):{event:{}};
      if(seq!==sequence||token!==load)return;
      const original=ed.event,e=displayedCompetition(original);
      const scope=select('scope',eventScopes,e.scope||'club');
      const status=select('status',competitionStatuses.map(k=>[k,label(k)]),e.status||'planned');
      const gp=checkbox('gp','Zaliczane do Grand Prix Koła',!!e.gp),gpBox=gp.querySelector('input');
      const statusHelp=n('small','',{id:'admin-competition-status-help',class:'muted'});
      const gpHelp=n('small','',{class:'muted'});
      scope.setAttribute('aria-label','Poziom zawodów');
      status.setAttribute('aria-label','Status');
      status.setAttribute('aria-describedby',statusHelp.id);
      const syncForm=()=>{
        gpBox.disabled=scope.value!=='club';
        gpHelp.textContent=gpBox.disabled?'GPx Koła dotyczy tylko zawodów PZW7.':'';
        statusHelp.textContent=competitionStatusHint[status.value]||'';
      };
      scope.addEventListener('change',syncForm);status.addEventListener('change',syncForm);syncForm();
      const statusField=box('admin-competition-form-status',field('Status',status),statusHelp);
      const disciplineInput=input('discipline',e.discipline,'text',true);
      disciplineInput.setAttribute('list','admin-competition-disciplines');
      const disciplineSuggestions=[...new Set([...standardDisciplines,'Feeder','Mucha','Podlodowe','Morskie',
        ...archiveFilterDisciplines(events).filter(d=>!calendarKind(d))])].sort((a,b)=>a.localeCompare(b,'pl'));
      const disciplineList=n('datalist',null,{id:'admin-competition-disciplines'});
      disciplineList.append(...disciplineSuggestions.map(d=>n('option',null,{value:d})));
      const existingKind=calendarKind(e.discipline)||'';
      const kind=select('calendar_kind',[['','Zawody wędkarskie'],...calendarKinds.map(x=>[x,x])],existingKind);
      const titleInput=input('title',e.title,'text',true),titleField=field('Nazwa zawodów',titleInput);
      const venueInput=input('venue',e.venue),venueField=field('Łowisko',venueInput);
      const sourceInput=input('source_url',e.source_url,'url'),sourceField=field('Źródło historycznych wyników',sourceInput);
      const scopeField=field('Poziom zawodów',scope),disciplineField=field('Dyscyplina',disciplineInput);
      const gpField=box('admin-competition-gp',gp,gpHelp);
      const calendarStatus=select('calendar_status',[['planned','Opublikowane w kalendarzu'],['cancelled','Odwołane']],e.status||'planned');
      const calendarStatusField=field('Status',calendarStatus);
      const fields=[...(id?[]:[field('Rodzaj',kind)]),titleField,
        field('Data',input('event_date',e.event_date,/^\d{4}$/.test(e.event_date||'')?'text':'date',true)),
        disciplineField,venueField,scopeField,statusField,calendarStatusField,gpField,sourceField,field('Informacje',input('notes',e.notes))];
      const settings=form(fields,'Zapisz zawody',async(b)=>{
        const nonCompetition=kind.value;
        const {calendar_kind,calendar_status,...payload}=b;
        if(id&&payload.discipline===e.discipline)payload.discipline=original.discipline;
        if(id&&payload.title===e.title)payload.title=original.title;
        const r=await api('/api/admin/event',nonCompetition
          ?{...payload,id:id||undefined,discipline:nonCompetition,scope:'club',status:calendar_status,gp:false}
          :{...payload,id:id||undefined,gp:scope.value==='club'&&gpBox.checked});
        formDirty=false;
        if(seq===sequence)await adminEventsRoute({event:r.id},'replace');
      });
      const headingEl=heading('','h3'),help=info('');
      const syncKind=()=>{
        const other=!!kind.value;
        for(const [wrapper,control] of [[disciplineField,disciplineInput],[scopeField,scope],[statusField,status],[sourceField,sourceInput]]){
          wrapper.hidden=other;control.disabled=other;
        }
        gpField.hidden=other;gpBox.disabled=other||scope.value!=='club';
        calendarStatusField.hidden=!other;calendarStatus.disabled=!other;
        titleField.firstChild.nodeValue=other?'Nazwa wydarzenia':'Nazwa zawodów';
        venueField.firstChild.nodeValue=other?'Miejsce':'Łowisko';
        headingEl.textContent=other?(id?'Edycja wydarzenia: ':'Nowe wydarzenie: ')+kind.value:(id?'Edycja zawodów':'Nowe zawody');
        settings.querySelector('button[type=submit]').textContent=other?'Zapisz wydarzenie':'Zapisz zawody';
        help.textContent=other?'Wydarzenie nie ma zapisów, losowania ani punktacji GPx.':'Po zapisie przejdziesz do zarządzania zawodami. Losowanie kołowe wymaga zamknięcia zapisów.';
      };
      formDirty=false;
      kind.addEventListener('change',syncKind);syncKind();
      settings.addEventListener('input',()=>{formDirty=true});settings.addEventListener('change',()=>{formDirty=true});
      content.replaceChildren(box('card',headingEl,id?info(eventName(e)):help,settings,disciplineList));
      if(!id||existingKind)return;
      const reload=async focus=>{await edit(id);if(focus==='organizer'){const p=content.querySelector('.organizer-draw');if(p){p.tabIndex=-1;p.focus();}}};
      const regStatus=select('status',[['confirmed','Potwierdzony'],['pending','Oczekuje'],['reserve','Rezerwa'],['withdrawn','Wycofany']]);
      const registrations=box('card',heading('Lista startowa i zapisy','h3'),table(['Zawodnik','Status'],ed.registrations.map(r=>[r.first_name+' '+r.last_name,label(r.status)])));
      const confirmed=ed.registrations.filter(r=>r.status==='confirmed');
      const startList=table(['Lp.','Zawodnik'],confirmed.map((r,i)=>[i+1,r.first_name+' '+r.last_name]));
      const startPhoto=fotoFb(e,'Lista startowa · potwierdzeni',startList);
      if(startPhoto)registrations.append(startPhoto);
      else if(fotoFbEligible(e))registrations.append(info('Foto FB listy startowej pojawi się po potwierdzeniu pierwszego zawodnika.'));
      registrations.append(form([field('Zawodnik',playerSelect(roster)),field('Status',regStatus)],'Zapisz / aktualizuj',async b=>{await api('/api/admin/registration',{...b,event_id:id});await reload()}));
      content.append(registrations);
      if(e.scope==='club'&&!/^(?:pzw7-)?archive-/.test(e.id)&&!['finished','cancelled'].includes(e.status))content.append(organizerDrawPanel(ed,reload));
      const req=box('card',heading('Zgłoszenia bez logowania','h3'));
      for(const r of ed.requests){const c=box('card',heading(r.name,'h4'),info(r.contact+' · '+label(r.status)));if(r.status==='pending'){c.append(form([field('Przypisz do istniejącego zawodnika',playerSelect(roster))],'Potwierdź',async b=>{await api('/api/admin/request',{request_id:r.id,player_id:b.player_id});await reload()}),button('Odrzuć',async()=>{if(confirm('Odrzucić to zgłoszenie?')){try{await api('/api/admin/request',{request_id:r.id,reject:true});await reload()}catch(e){alert(e.message)}}}))}req.append(c)}
      if(!ed.requests.length)req.append(empty('Brak zgłoszeń.'));content.append(req);
      const results=box('card',heading('Wyniki zawodów','h3'),info('Wyniki stają się publiczne po ustawieniu statusu „Zakończone”. Klucz overall oznacza klasyfikację końcową, T1 / T2 poszczególne tury.'));
      if(fotoFbEligible(e)){
        const rounds=new Map();
        for(const r of ed.results){if(!rounds.has(r.round_key))rounds.set(r.round_key,[]);rounds.get(r.round_key).push(r);}
        const draft=e.status!=='finished';
        for(const [key,items] of rounds){
          const sorted=[...items].sort((a,b)=>(a.placing??Infinity)-(b.placing??Infinity)||a.last_name.localeCompare(b.last_name,'pl'));
          const hasSector=items.some(x=>x.station||x.sector_points!=null);
          const columns=['Miejsce','Zawodnik',...(hasSector?['Stanowisko','Pkt sektorowe']:[]),'Waga',...(key==='overall'&&e.gp?['Punkty GP']:[])];
          const grid=table(columns,sorted.map(r=>[r.placing,r.first_name+' '+r.last_name,...(hasSector?[r.station,r.sector_points]:[]),weight(r.weight_g),...(key==='overall'&&e.gp?[r.points]:[]),r.player_id]),columns.length,sorted.map(x=>x.placing));
          const photo=fotoFb(e,fotoRoundLabel(key)+(draft?' · wyniki robocze':''),grid,{draft});
          if(photo)results.append(photo);
        }
      }
      const psel=playerSelect(roster),round=input('round_key','overall','text',true),placing=input('placing','','number'),w=input('weight_g','','number'),points=input('points','','number'),source=input('source_ref','');placing.min='1';w.min='0';points.min='0';points.step='any';
      const rf=form([field('Zawodnik',psel),field('Klasyfikacja / tura',round),field('Miejsce',placing),field('Waga w gramach',w),...(e.gp?[field('Punkty GP (overall)',points),checkbox('clear_points','Usuń przypisane punkty GP')]:[]),field('Źródło wiersza',source)],'Zapisz wynik',async(b,f)=>{await api('/api/admin/result',{...b,event_id:id,placing:b.placing===''?null:Number(b.placing),weight_g:b.weight_g===''?null:Number(b.weight_g),points:b.points==null||b.points===''?null:Number(b.points),clear_points:!!f.elements.clear_points?.checked});await reload()});
      results.append(table(['Zawodnik','Tura','Miejsce','Waga','Punkty GP','Edycja'],ed.results.map(r=>[r.first_name+' '+r.last_name,r.round_key,r.placing,weight(r.weight_g),r.round_key==='overall'?r.points:null,button('Edytuj',()=>{psel.value=r.player_id;round.value=r.round_key;placing.value=r.placing??'';w.value=r.weight_g??'';points.value=r.round_key==='overall'?r.points??'':'';source.value=r.source_ref??'';rf.scrollIntoView({block:'center'});psel.focus()})])),rf);content.append(results,importResultsPanel(id,()=>render('admin',{tab:'events',event:id})));
    }
    await edit(eventId);
  }
}
$('brand-home').addEventListener('click',()=>render('home'));
nav.addEventListener('click',e=>{const b=e.target.closest('button[data-view]');if(b)render(b.dataset.view)});
$('account-button').addEventListener('click',async()=>{try{if(session.role==='guest')await render('login');else{await api('/api/logout',{});profileFilters=emptyProfileFilters();adminEventFilters=emptyAdminEventFilters();await loadSession();await render('home',{},'replace')}}catch(e){main.prepend(n('p',e.message,{class:'error'}))}});
loadSession().then(()=>{
  if(sequence)return;
  const state=readRoute(history.state);
  if(state)return render(state.view,state.opts,'restore',state);
  const event=directResultId();
  if(!event&&new URL(location.href).searchParams.get('mistrzowie')==='1')return render('champions',{},'replace');
  return event?render('results',{event},'replace'):render('home',{},'replace');
}).catch(e=>main.replaceChildren(n('p',e.message,{class:'error'})));
