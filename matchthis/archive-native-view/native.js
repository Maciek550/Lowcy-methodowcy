/* Dedicated immutable viewing records; never merged into db or player accounts. */
const mtSourceCatalog=Object.freeze({
 'x-puchar-2022':{year:2022,name:'X Puchar Internetowego Sklepu MatchThis.pl',date:'26–27.11.2022',venue:'Aleksandrów',type:'event',rounds:['Tura 1','Tura 2'],days:['26.11.2022','27.11.2022']},
 'mega-2022':{year:2022,name:'Finał MEGA Match This CUP 2022',date:'2022',type:'final',rounds:['Tura 1','Tura 2','Tura 3']},
 'xi-puchar-2023':{year:2023,name:'XI Puchar Sklepu MatchThis.pl',date:'25–26.11.2023',venue:'Kanał Żerański, Aleksandrów',type:'event',rounds:['Tura 1','Tura 2'],days:['25.11.2023','26.11.2023']},
 'mega-2023':{year:2023,name:'Finał MEGA Match This CUP 2023',date:'11–12.11.2023',venue:'Kanał Żerański, Aleksandrów',type:'final',rounds:['Tura 1','Tura 2'],days:['11.11.2023','12.11.2023']},
 'sezon-2023':{year:2023,name:'MEGA Match This CUP 2023 · klasyfikacja sezonu',date:'2023',type:'cycle',rounds:['Kobiałka 1','Kobiałka 2','Wykrot 1','Wykrot 2','Aleksandrów 1','Aleksandrów 2']},
 'splawik-2023':{year:2023,name:'Spławik 2023 · wyniki sektorowe',date:'2023',type:'sector',rounds:['Wyniki sektorowe']},
 'maver-2024':{year:2024,name:'MAVER DAY 2024',date:'10–11.02.2024',type:'event',rounds:['Tura 1','Tura 2'],href:'/maver-day-2024.html'}
});
const mtSrcFoldersFor=year=>Object.entries(mtSourceCatalog).filter(([,r])=>r.year===year);
const mtSrcType=type=>({event:'Zawody',final:'Finał',cycle:'Cykl',sector:'Wyniki sektorowe'})[type];
const mtSrcLinks=entries=>entries.map(([key,m])=>{
 const attributes=m.href?'href="'+escapeHtml(m.href)+'"':'type="button" data-source-open="'+key+'"';
 const tag=m.href?'a':'button';
 const labels=[m.date,m.type==='sector'?'Sektory':m.rounds.length+' '+(m.rounds.length===1?'tura':m.rounds.length<=4?'tury':'tur'),mtSrcType(m.type)].join(' · ');
 return '<'+tag+' class="year-item mt-src-year-item" '+attributes+'><b>'+safeName(m.name)+'</b><span>'+safeName(labels)+' · Wyniki'+(m.type==='sector'?'':' i klasyfikacja')+'</span></'+tag+'>';
}).join('');
const mtSourceLoaded=new Map(),mtSourceRequests=new Map(),mtSourceErrors=new Set();
function mtSrcLoad(key){
 const legacy=key==='xi-puchar-2023',path=legacy?'/xi-puchar-matchthis-2023.html':'/wyniki-archiwalne-2022-2023.html';
 if(mtSourceRequests.has(path))return;
 const requested=fetch(path,{credentials:'same-origin'}).then(r=>{if(!r.ok)throw Error('Brak wyników');return r.text();}).then(html=>{
   const m=/<script type="application\/json" id="source">([\s\S]*?)<\/script>/.exec(html);if(!m)throw Error('Brak źródła');
   const j=JSON.parse(m[1]);
   if(legacy){
    if(!Array.isArray(j)||j.length!==63)throw Error('Niekompletne wyniki');
    mtSourceLoaded.set(key,{rows:j.map(r=>[r[0],r[1],[[r[2],r[3],r[4],r[5],null],[r[6],r[7],r[8],r[9]??r[10],r[7]==null?'W protokole 20 pkt, brak stanowiska i wagi.':null]],r[12],r[11],null]),note:'Kolejność z wydruku. Przy trzech wpisach w II turze na wydruku jest 20 pkt, bez stanowiska i wagi.'});
   }else{
    for(const k of Object.keys(mtSourceCatalog)){
     if(k==='xi-puchar-2023'||k==='maver-2024')continue;
     const r=j[k];if(!r||!Array.isArray(r.rows)||!r.rows.length)throw Error('Niekompletne wyniki');
     mtSourceLoaded.set(k,r);
    }
   }
 }).catch(()=>{for(const k of Object.keys(mtSourceCatalog))if(legacy?k===key:k!=='xi-puchar-2023')mtSourceErrors.add(k);}).finally(()=>{
   mtSourceRequests.delete(path);
   if(page==='sourceResult')render();
 });
 mtSourceRequests.set(path,requested);
}
const mtSrcRank=v=>v==null?'—':escapeHtml(String(v));
const mtSrcNum=v=>v==null?'—':fmt(v);
const mtSrcWt=v=>v==null?'—':weightText(v);
const mtSrcLoc=x=>x&&x[0]&&x[1]!=null?safeName(x[0])+' / '+safeName(x[1]):'—';
function mtSrcFinal(rows,m){
 const col=m.rounds.map(label=>'<th class="points-column">'+safeName(label)+'</th>').join('');
 const mobile=[];
 const t=rows.map(r=>{
  const rank=mtSrcRank(r[0]),name=safeName(r[1]),pts=mtSrcNum(r[4]),weight=mtSrcWt(r[3]);
  const mark=r[5]!=null?' <sup title="Suma wag tur: '+mtSrcWt(r[5])+' g">*</sup>':'';
  const pcs=r[2].map((x,i)=>'<div class="mobile-tour-cell"><div class="mobile-tour-top"><span>'+safeName(m.rounds[i])+'</span><b>'+mtSrcNum(x[3])+' pkt</b></div><div class="mobile-tour-bottom">'+(x[0]?mtSrcLoc(x)+' · ':'')+mtSrcWt(x[2])+(x[2]!=null?' g':'')+'</div></div>');
  const eq=r[2].map(x=>'<span class="mt91-points-part"><b>'+mtSrcNum(x[3])+'</b></span>').join('<span class="mt91-math-sign" aria-hidden="true">+</span>');
  const compact=r[2].length===2;
  mobile.push('<article class="mobile-rank-entry '+(compact?'mt91-two-round ':'')+podiumClass(r[0])+'"><div class="mobile-rank-top"><span class="mobile-rank-pos">'+rank+'</span><div class="mobile-rank-name">'+name+'</div><div class="mobile-rank-totals">'+(compact?'':'<b>'+pts+' pkt</b>')+'<span>'+weight+(r[3]!=null?' g':'')+mark+'</span></div></div>'+(compact?'<div class="mt91-points-equation">'+eq+'<span class="mt91-math-sign" aria-hidden="true">=</span><strong class="mt91-points-total">'+pts+' pkt</strong></div>':'<div class="mobile-rounds">'+pcs.join('')+'</div>')+'</article>');
  return '<tr class="'+podiumClass(r[0])+'"><td class="pos">'+rank+'</td><td class="name-cell">'+name+'</td>'+r[2].map(x=>'<td class="points-column"><span class="round-score">'+mtSrcNum(x[3])+'</span><span class="round-locator">'+mtSrcLoc(x)+'</span></td>').join('')+'<td class="weight points-total">'+pts+'</td><td class="weight weight-value">'+weight+mark+'</td></tr>';
 }).join('');
 const title=m.type==='cycle'?'Klasyfikacja cyklu · 4 z 6':'Klasyfikacja końcowa';
 return '<section class="panel"><div class="result-title"><h2>'+title+'</h2><span class="pill">'+rows.length+' wyników · z protokołu</span></div><div class="tablewrap"><table class="summary-table '+(m.type==='cycle'?'summary-cycle':'summary-event')+'"><thead><tr><th>M.</th><th>Zawodnik</th>'+col+'<th>Suma pkt</th><th>Waga (g)</th></tr></thead><tbody>'+t+'</tbody></table></div><div class="summary-mobile-list" aria-label="Klasyfikacja zawodników">'+mobile.join('')+'</div></section>';
}
function mtSrcRound(rows,m){
 const list=rows.map(r=>[r[1],r[2][roundIndex]]).filter(x=>x[1]).sort((a,b)=>a[1][3]-b[1][3]||(b[1][2]??-1)-(a[1][2]??-1)||a[0].localeCompare(b[0],'pl'));
 const sectors=[...new Set(list.map(x=>x[1][0]).filter(Boolean))].sort();
 const whole=resultMode==='round'||!sectors.length;
 const shown=selectedSector==='ALL'||!sectors.includes(selectedSector)?sectors:[selectedSector];
 const group=(rows,sector)=>'<div class="tablewrap"><table class="match-results '+(sector?'sector-result':'round-result')+'"><thead><tr>'+(sector?'':'<th>Sektor</th>')+'<th title="Punkty sektorowe">Pkt. sekt.</th><th class="name-column">Zawodnik</th><th>Stan.</th><th>Waga (g)</th></tr></thead><tbody>'+rows.map(([n,x])=>'<tr class="'+(sector?podiumClass(x[3]):'')+'">'+(sector?'':'<td class="sector-cell">'+safeName(x[0]||'—')+'</td>')+'<td class="points-cell">'+mtSrcNum(x[3])+'</td><td class="name-cell">'+safeName(n)+(x[4]?' <small title="'+escapeHtml(x[4])+'">†</small>':'')+'</td><td class="peg-cell">'+(x[1]??'—')+'</td><td class="weight weight-value">'+mtSrcWt(x[2])+'</td></tr>').join('')+'</tbody></table></div>';
 const choice=whole?'':'<div class="sector-tools noprint"><div class="sector-choice" aria-label="Wybór sektora"><button class="'+(selectedSector==='ALL'?'active':'')+'" data-source-sector="ALL">Wszystkie</button>'+sectors.map(s=>'<button class="'+(selectedSector===s?'active':'')+'" data-source-sector="'+escapeHtml(s)+'">Sektor '+safeName(s)+'</button>').join('')+'</div></div>';
 const missing=!whole&&list.some(([n,x])=>!x[0])?'<p class="sub">Wpisy bez stanowiska są w widoku „Cała tura”.</p>':'';
 return '<section class="panel compact-sector-panel"><div class="result-title"><h2>'+(whole?'Cała tura':'Wyniki sektorowe')+' · '+safeName(m.rounds[roundIndex])+'</h2><span class="pill">Wyniki źródłowe</span></div>'+choice+missing+(whole?group(list,false):shown.map(s=>'<h3 class="sector-title">Sektor '+safeName(s)+'</h3>'+group(list.filter(x=>x[1][0]===s),true)).join(''))+'</section>';
}
function mtSrcRender(){
 const m=mtSourceCatalog[selectedId];if(!m||m.href)return '<section class="panel">Brak rekordu.</section>';
 roundIndex=Math.min(roundIndex,m.rounds.length-1);
 const d=mtSourceLoaded.get(selectedId),final=resultMode==='overall',canFinal=m.type!=='sector',canSectors=m.type!=='cycle';
 const nav='<div class="results-navigation noprint" aria-label="Nawigacja wyników"><div class="results-state" role="status"><strong>'+mtSrcType(m.type)+' · '+(final?'Klasyfikacja końcowa':safeName(m.rounds[roundIndex]))+'</strong><span>'+safeName(m.date)+' · Archiwum</span></div><div class="rounds" aria-label="Wybór tury">'+m.rounds.map((label,i)=>'<button class="mt68-round-button '+(!final&&roundIndex===i?'active':'')+'" data-source-round="'+i+'" '+(!final&&roundIndex===i?'aria-current="page"':'')+'><strong>'+safeName(label)+'</strong>'+(m.days?'<small>'+safeName(m.days[i])+'</small>':'')+'</button>').join('')+(canFinal?'<button class="overall-tab '+(final?'active':'')+'" data-source-mode="overall">'+(m.type==='cycle'?'CYKL · 4 Z 6':'SUMA '+m.rounds.length+' TUR')+'</button>':'')+'</div>'+(!final?'<div class="view-modes">'+(canSectors?'<button class="'+(resultMode==='sectors'?'active':'')+'" data-source-mode="sectors">SEKTORY</button>':'')+'<button class="'+(resultMode==='round'?'active':'')+'" data-source-mode="round">CAŁA TURA</button></div>':'')+'</div>';
 const head='<div class="detail-heading"><div><h1>'+safeName(m.name)+' <span class="header-date">'+safeName(m.date)+'</span></h1><p class="sub"><strong class="event-date">'+safeName(m.date)+'</strong>'+(m.venue?' · '+safeName(m.venue):'')+' · Archiwum</p></div><div class="row noprint"><button class="btn small secondary" data-source-back>← Wstecz</button></div></div>';
 if(!d&&!mtSourceErrors.has(selectedId))mtSrcLoad(selectedId);
 const fails=mtSourceErrors.has(selectedId);
 const body=!d?'<section class="panel"><div class="notice">'+(fails?'Nie udało się odczytać wyników.':'Wczytuję wyniki…')+'</div>'+(fails?'<button class="btn" data-source-retry>Spróbuj ponownie</button>':'')+'</section>':(final?mtSrcFinal(d.rows,m):mtSrcRound(d.rows,m));
 const disc=d?.rows.filter(r=>r[5]!=null)||[];
 const notes=d?'<section class="panel mt-src-notes"><p class="sub">'+safeName(d.note||'Wyniki według protokołu.')+'</p>'+(disc.length?'<details><summary>Rozbieżności wag z protokołu</summary><ul>'+disc.map(r=>'<li>'+safeName(r[1])+': '+mtSrcWt(r[3])+' g w finale; '+mtSrcWt(r[5])+' g po zsumowaniu tur.</li>').join('')+'</ul></details>':'')+'</section>':'';
 return head+nav+'<div class="result-view mt-src-result">'+body+notes+'</div>';
}
document.addEventListener('click',e=>{
 const b=e.target.closest?.('[data-source-open],[data-source-round],[data-source-mode],[data-source-sector],[data-source-back],[data-source-retry]');
 if(!b)return;
 if(b.dataset.sourceOpen){
  const key=b.dataset.sourceOpen,m=mtSourceCatalog[key];if(!m||m.href)return;
  page='sourceResult';selectedId=key;expandedYear=m.year;roundIndex=0;selectedSector='ALL';resultMode=m.type==='sector'?'sectors':'overall';render();window.scrollTo(0,0);return;
 }
 if(page!=='sourceResult')return;
 if(b.hasAttribute('data-source-back')){if(history.state?.depth>0){mtNavBack();return;}page='archive';selectedId=null;render();return;}
 if(b.hasAttribute('data-source-retry')){mtSourceErrors.delete(selectedId);render();return;}
 if(b.dataset.sourceRound!==undefined){roundIndex=Number(b.dataset.sourceRound);selectedSector='ALL';resultMode=mtSourceCatalog[selectedId]?.type==='cycle'?'round':'sectors';}
 if(b.dataset.sourceMode)resultMode=b.dataset.sourceMode;
 if(b.dataset.sourceSector)selectedSector=b.dataset.sourceSector;
 render();
});
