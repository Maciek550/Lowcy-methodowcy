'use strict';

const unverifiedClub = new Set([
  // Biogram records a placing but does not identify Koło nr 7 as organizer.
  'archive-2009-club-morskie-mk-wladyslawowo',
  'archive-2009-club-splawik-mk'
]);
const categories=/^(seniorzy zawodowcy|seniorzy amatorzy|seniorzy|juniorzy|kadeci|zawodowcy|amatorzy|kobiety|u-?\d{2})$/iu;
const releases={'archive-2022-06-18-grunwaldzki':'18–19.06.2022','archive-2023-05-27-miodunski-splawik-mk':'27–28.05.2023','archive-2018-06-01-san-mucha-mk-k7':'01–02.06.2018'};
const clubChip=/^(?:klasyfikacja (?:koła\b|kołowa|mistrzostw koła)|klasyfikacja opublikowana przez koło)|^klasyfikacja końcowa\s*–\s*koło\b/i;
const typeAliases=new Map([['karp','Karpiowe'],['karpiowe','Karpiowe'],['mucha','Muchowe'],['muchowe','Muchowe'],['method feeder','Method feeder']]);
const isClubChampionship=e=>e.scope==='club'&&e.status==='finished'&&/\bmistrzostwa\s+koła\b/i.test(e.title)&&!/\bmistrzostwa\s+koła\s+nr\.?\s+(?!7\b)\d+/i.test(e.title)&&!unverifiedClub.has(e.id);
const asText=v=>typeof v==='string'?v.replace(/\s+/gu,' ').trim():'';
function labelForDate(e){
  const [y,m,d]=e.event_date.split('-');
  if(!m||!d)return y+' (brak daty dziennej)';
  if(releases[e.id])return releases[e.id];
  // Only print an event's extended date if the title explicitly records it.
  const explicit=e.title.match(/\((\d{1,2}(?:\.\d{2})?\s*(?:[–-]|\bi\b)\s*\d{1,2}\.\d{2}(?:\.\d{4})?)\)/u);
  if(explicit){
    const value=explicit[1].trim().replace(/\s*[–-]\s*/u,'–');
    if(value.includes(' i '))return value;
    return /\.\d{4}$/.test(value)?value:value+'.'+y;
  }
  return d+'.'+m+'.'+y;
}
const isPodium=place=>place===1||place===2||place===3;
function sectionCategory(label){
  const category=label.split(/\s*[–—]\s*/).find(x=>categories.test(x.trim()));
  return category?category.charAt(0).toUpperCase()+category.slice(1).toLowerCase():'';
}
function acceptedSection(section){
  const label=asText(section.label);
  if(/memoriał|sekcji spec|międzykołow|wszystkich zawodników|grand prix|\bgpx\b|\btur[ayę]\b|\bT[1-9]\b/i.test(label))return false;
  return /klasyfikacja|opublikowane (?:podium|miejsca?)|^wyniki$/i.test(label)||categories.test(label)||/^(?:juniorzy|kadeci)\s*–\s*(?:odczyt miejsc|potwierdzony zwycięzca)$/i.test(label);
}
const key=s=>s.toLocaleLowerCase('pl');
const cleanName=s=>s&&/\p{L}/u.test(s)&&!/^(?:brak danych|nieczytelne|nieczytelny|nieznany|nieustalony|zawodnik)$/i.test(s);
function makePodium(rows,label='',team=false){
  const unique=new Map();
  for(const {place,name} of rows){
    if(isPodium(place)&&cleanName(name))unique.set(place+'\t'+key(name),{place,name});
  }
  const verified=[...unique.values()].sort((a,b)=>a.place-b.place||a.name.localeCompare(b.name,'pl'));
  if(!verified.length)return null;
  let rank=1,n=0;
  let complete=true;
  const counts=new Map();
  for(const row of verified)counts.set(row.place,(counts.get(row.place)||0)+1);
  while(rank<=3){const k=counts.get(rank)||0;if(!k){complete=false;break;}n+=k;rank=n+1;}
  return {label,team,complete,rows:verified};
}
function fromSection(section,overall,teamDiscipline){
  const category=sectionCategory(section.label);
  const partner=section.headers.findIndex(x=>/^(?:partner|zawodnik 2)$/i.test(x));
  const team=teamDiscipline||partner>=0||section.headers.some(x=>/^drużyna$/i.test(x));
  const nameCol=section.headers.findIndex(x=>/^(?:zawodnik|nazwisko i imię(?: zawodnika)?|imię (?:i )?nazwisko|drużyna|seniorzy|zawodowcy|amatorzy|juniorzy|kadeci)$/i.test(x));
  if(nameCol<0)return null;
  const rows=section.rows.map(r=>{
    const cells=r.display_cells||r.cells||[];
    let name=asText(cells[nameCol]);
    const linked=overall.find(x=>r.player_id&&r.player_id===x.player_id&&x.placing===r.placing);
    if(linked&&!team)name=asText(linked.display_name)||[linked.first_name,linked.last_name].filter(Boolean).join(' ');
    if(partner>=0&&asText(cells[partner]))name+=' / '+asText(cells[partner]);
    return {place:r.placing,name};
  });
  return makePodium(rows,category,team);
}
function edition(e,result){
  if(!isClubChampionship(e))return null;
  const overall=result.rows.filter(x=>x.round_key==='overall');
  const sections=result.sections.filter(acceptedSection);
  const club=sections.filter(s=>clubChip.test(s.label));
  const categorized=sections.filter(s=>sectionCategory(s.label));
  const chosen=club.length?club:categorized.length?categorized:sections;
  // Do not turn a team event into an individual standings list or combine age categories.
  const team=/team|drużyn/i.test(e.discipline);
  let podia=chosen.map(s=>fromSection(s,overall,team)).filter(Boolean);
  if(!podia.length&&!sections.length&&!team){
    const fallback=makePodium(overall.map(r=>({place:r.placing,name:asText(r.display_name)||[r.first_name,r.last_name].filter(Boolean).join(' ')})));
    if(fallback)podia=[fallback];
  }
  if(!podia.length)return null;
  const venue=asText(e.venue);
  return {id:e.id,title:e.title,year:e.event_date.slice(0,4),date_label:labelForDate(e),
    discipline:typeAliases.get(key(e.discipline))||e.discipline,
    venue:/^(?:nie podano|łowisko niepotwierdzone|nieznane)/i.test(venue)?null:venue||null,podia};
}
function list(events,getResult){
  return events.filter(isClubChampionship).sort((a,b)=>b.event_date.localeCompare(a.event_date)||a.title.localeCompare(b.title,'pl'))
    .map(event=>edition(event,getResult(event.id))).filter(Boolean);
}
module.exports={list,edition,isClubChampionship};
