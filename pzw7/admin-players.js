import {disciplineLabel,displayedCompetition} from './discipline-labels.mjs';
// Mount this view only inside the existing authenticated admin panel.
// The API independently enforces admin authorization. No client-side trust.
export function mountAdminPlayers(root, {fetcher=window.fetch.bind(window)}={}) {
  if(!(root instanceof HTMLElement)) throw new TypeError('Brak kontenera');
  const el=(tag,value,attrs={})=>{
    const node=document.createElement(tag);
    if(value!==undefined) node.textContent=String(value);
    for(const [k,v] of Object.entries(attrs)) node.setAttribute(k,v);
    return node;
  };
  const search=el('input',undefined,{type:'search',placeholder:'Imię lub nazwisko','aria-label':'Szukaj zawodnika'});
  const only=el('input',undefined,{type:'checkbox'});
  const filter=el('label',' Tylko aktywni');filter.prepend(only);
  const count=el('p','',{role:'status'});
  const list=el('div'),detail=el('section',undefined,{'aria-label':'Karta zawodnika'});
  const error=el('p','',{role:'alert'});
  const header=el('h2','Baza zawodników');
  root.replaceChildren(header,search,filter,count,error,list,detail);
  let listVersion=0,cardVersion=0,selected=null,disposed=false;
  const get=async path=>{
    const response=await fetcher(path,{credentials:'same-origin',cache:'no-store',headers:{Accept:'application/json'}});
    if(!response.ok) throw new Error(response.status===403?'Brak uprawnień administratora':'Nie udało się odczytać danych.');
    return response.json();
  };
  const table=(headers,rows)=>{
    const t=el('table');const thead=el('thead'),tr=el('tr');
    for(const h of headers) tr.append(el('th',h,{scope:'col'}));
    thead.append(tr);t.append(thead);const body=el('tbody');
    for(const row of rows){const line=el('tr');for(const cell of row){const td=el('td');if(cell instanceof Node)td.append(cell);else td.textContent=String(cell??'—');line.append(td)}body.append(line)}
    t.append(body);const wrapper=el('div');wrapper.style.overflowX='auto';wrapper.append(t);return wrapper;
  };
  const status={pending:'Oczekuje',confirmed:'Potwierdzony',withdrawn:'Wycofany',reserve:'Rezerwa',planned:'Planowane',open:'Zapisy otwarte',closed:'Zapisy zamknięte',finished:'Zakończone',cancelled:'Odwołane'};
  const label=s=>status[s]||s||'—';
  const date=d=>d?d.split('-').reverse().join('.'):'—';
  const weight=w=>w==null?'—':new Intl.NumberFormat('pl-PL').format(w)+' g';
  async function show(id){
    selected=id;const seq=++cardVersion;detail.replaceChildren(el('p','Odczyt karty…'));error.textContent='';
    for(const b of list.querySelectorAll('button[data-player]'))b.setAttribute('aria-pressed',String(b.dataset.player===id));
    try{
      const data=await get('/api/admin/players/'+encodeURIComponent(id));
      if(disposed||seq!==cardVersion)return;
      data.current_registrations=data.current_registrations.map(displayedCompetition);
      data.history=data.history.map(displayedCompetition);
      const p=data.profile;
      const title=el('h3',p.first_name+' '+p.last_name);
      const info=el('p',(p.historical?'Historyczny':p.active?'Aktywny':'Nieaktywny')+' · '+(p.account_id?'Konto powiązane':'Bez powiązanego konta')+' · Starty: '+data.starts);
      detail.replaceChildren(title,info,el('h4','Aktualne zapisy ('+data.current_registrations.length+')'));
      detail.append(data.current_registrations.length?table(['Data','Zawody','Dyscyplina','Status'],data.current_registrations.map(r=>[date(r.event_date),r.title,r.discipline,label(r.registration_status)])):el('p','Brak aktualnych zapisów.'));
      detail.append(el('h4','Pełna historia ('+data.history.length+' zawodów)'));
      if(!data.history.length)detail.append(el('p','Brak historii.'));
      if(data.historical_gp?.length)detail.append(el('h4','Klasyfikacje roczne GPx'),table(['Sezon','Dyscyplina','Kategoria','Miejsce / Lp.','Punkty'],data.historical_gp.map(x=>[x.year,disciplineLabel(x.discipline),x.category,x.placing,x.points])));
      for(const event of data.history){
        const section=el('section');section.append(el('h5',date(event.event_date)+' · '+event.title),el('p',event.discipline+' · '+label(event.status)+' · Zapis: '+label(event.registration_status)));
        if(event.results.length)section.append(table(['Klasyfikacja / tura','Miejsce','Waga'],event.results.map(r=>[r.round_key==='overall'?'Końcowa':r.round_key,r.placing,weight(r.weight_g)])));
        else section.append(el('p','Brak wyników.'));
        detail.append(section);
      }
    }catch(e){if(!disposed&&seq===cardVersion){detail.replaceChildren();error.textContent=e.message;}}
  }
  async function refresh(){
    const seq=++listVersion;error.textContent='';
    try{
      const params=new URLSearchParams({q:search.value,active:only.checked?'1':'0'});
      const rows=await get('/api/admin/players?'+params);
      if(disposed||seq!==listVersion)return;
      count.textContent='Zawodnicy: '+rows.length;
      const entries=rows.map(p=>{
        const b=el('button',p.last_name+' '+p.first_name,{type:'button','data-player':p.id,'aria-pressed':String(selected===p.id)});
        b.addEventListener('click',()=>show(p.id));
        return [b,p.historical?'Historyczny':p.active?'Aktywny':'Nieaktywny',p.account_id?'Tak':'Nie',p.starts,p.current_registrations];
      });
      list.replaceChildren(rows.length?table(['Zawodnik','Status','Konto','Starty','Aktualne zapisy'],entries):el('p','Brak zawodników spełniających kryteria.'));
    }catch(e){if(!disposed&&seq===listVersion){list.replaceChildren();error.textContent=e.message;}}
  }
  search.addEventListener('input',refresh);only.addEventListener('change',refresh);refresh();
  return {refresh,dispose(){disposed=true;listVersion++;cardVersion++;root.replaceChildren();}};
}
