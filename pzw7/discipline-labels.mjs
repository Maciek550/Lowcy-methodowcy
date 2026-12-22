const methodKeys=new Set(['karp','karpiowe','method feeder']);
const key=value=>String(value??'').trim().toLocaleLowerCase('pl').replace(/\s+/gu,' ');
export const isMethodDiscipline=value=>methodKeys.has(key(value));
export const disciplineLabel=value=>isMethodDiscipline(value)?'Method feeder':String(value??'').trim();

// Change the portal's label only. The original title and protocol remain stored.
export function competitionTitle(title,discipline){
  if(typeof title!=='string'||!isMethodDiscipline(discipline))return title;
  return title
    .replace(/Karpiowe (Mistrzostwa Koła(?: nr\.? 7)?|GPx Koła(?: nr\.? 7)?)/giu,'$1 w Method feederze')
    .replace(/(Zawody|Dogrywka) karpiow(?:e|a)/giu,'$1 w Method feederze')
    .replace(/Gruntowe karpiowanie (Koła(?: nr\.? 7)?)/giu,'Zawody $1 w Method feederze')
    .replace(/Karpiowe ostatki/giu,'Ostatki w Method feederze')
    .replace(/w Method feederze\s*[–-]\s*Method feeder,\s*/giu,'w Method feederze – ')
    .replace(/Method Feeder/giu,'Method feeder');
}
export function displayedCompetition(event){
  const feederChampionship=event.scope==='club'&&['gruntowe','feeder'].includes(key(event.discipline))&&/\bmistrzostwa\s+koła\b/i.test(event.title);
  const discipline=feederChampionship?'Feeder':disciplineLabel(event.discipline);
  const title=feederChampionship?event.title.replace(/^(?:Gruntowe|Pickerowe) (?=Mistrzostwa Koła)/iu,'Feederowe '):competitionTitle(event.title,event.discipline);
  return {...event,original_title:event.original_title??event.title,title,discipline};
}
