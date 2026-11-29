const CLIENT_VERSION='311';const CLIENT_VERSION_NAME='V311_GOLEBIOWKA_JULY_BANKS';window.__LOWCY_APP_JS_170=1;try{fetch('/__probe_js_v170',{cache:'no-store'}).catch(()=>{})}catch(_){};console.log('CLIENT_V170_FOTO_FB_WINNERS_FINISH_LOADED');try{document.title='Łowcy Methodowcy — V'+CLIENT_VERSION}catch(_){}
const STORE={get(k){try{return localStorage.getItem(k)||''}catch(e){return ''}},set(k,v){try{localStorage.setItem(k,v)}catch(e){}},del(k){try{localStorage.removeItem(k)}catch(e){}}};
let ACHIEVEMENT_POLL=null, ACHIEVEMENT_BUSY=false, ACHIEVEMENT_TIMEOUT=null, ACHIEVEMENT_ACK=null;
const ACHIEVEMENT_SESSION_SEEN=new Set();
function stopAchievements(){ACHIEVEMENT_ACK=null;clearInterval(ACHIEVEMENT_POLL);ACHIEVEMENT_POLL=null;clearTimeout(ACHIEVEMENT_TIMEOUT);document.getElementById('achievementToast')?.remove()}
function startAchievements(){stopAchievements();if(!ME||ME.role==='ADMIN')return;pollAchievements();ACHIEVEMENT_POLL=setInterval(pollAchievements,12000)}
function closeAchievementToast(){
  clearTimeout(ACHIEVEMENT_TIMEOUT);
  const ack=ACHIEVEMENT_ACK;ACHIEVEMENT_ACK=null;
  if(ack)ack();
  const el=document.getElementById('achievementToast');
  if(el){el.classList.add('closing');setTimeout(()=>{el.remove();pollAchievements()},180)}
}
function renderCarpEncouragement(a){return '<button type="button" class="achievementClose" aria-label="Zamknij">×</button><svg class="carpScene" viewBox="0 0 400 260" aria-hidden="true"><defs><linearGradient id="carpGold" x2=".3" y2="1"><stop stop-color="#fff1a5"/><stop offset=".45" stop-color="#d6a548"/><stop offset="1" stop-color="#74451e"/></linearGradient><linearGradient id="carpFin"><stop stop-color="#d8a353"/><stop offset="1" stop-color="#6f3e20"/></linearGradient><radialGradient id="carpGlow"><stop stop-color="#73cfc4" stop-opacity=".35"/><stop offset="1" stop-color="#73cfc4" stop-opacity="0"/></radialGradient></defs><ellipse cx="200" cy="140" rx="180" ry="120" fill="url(#carpGlow)"/><g class="carpWater"><path d="M0 216 Q50 200 100 216T200 216T300 216T400 216V260H0Z" fill="#166d72" opacity=".7"/><path d="M0 223 Q50 207 100 223T200 223T300 223T400 223" fill="none" stroke="#85ddd3" stroke-width="2" opacity=".65"/></g><g class="carpRipple" fill="none" stroke="#9be9e0"><ellipse cx="200" cy="220" rx="48" ry="8" stroke-width="3"/><ellipse cx="200" cy="220" rx="72" ry="13" opacity=".55"/></g><g class="carpLeap"><g class="carpFish"><defs><clipPath id="carpBodyClip"><path d="M144 0H400V260H134L143 157L144 135Z"/></clipPath><clipPath id="carpTailClip"><path d="M0 0H146V136L145 157L136 260H0Z"/></clipPath></defs><g clip-path="url(#carpBodyClip)"><image href="/carp-real-v116.png" x="16" y="12" width="368" height="214" preserveAspectRatio="xMidYMid meet"/></g><g class="carpTailSwing"><g clip-path="url(#carpTailClip)"><image href="/carp-real-v116.png" x="16" y="12" width="368" height="214" preserveAspectRatio="xMidYMid meet"/></g></g></g></g><circle class="carpDrop" style="--dx:-110px;--dy:-85px;--delay:0s" cx="200" cy="218" r="4" fill="#b0f4ed"/><circle class="carpDrop" style="--dx:-70px;--dy:-125px;--delay:0.08s" cx="200" cy="218" r="3" fill="#b0f4ed"/><circle class="carpDrop" style="--dx:-135px;--dy:-50px;--delay:0.12s" cx="200" cy="218" r="3" fill="#b0f4ed"/><circle class="carpDrop" style="--dx:90px;--dy:-105px;--delay:0.04s" cx="200" cy="218" r="5" fill="#b0f4ed"/><circle class="carpDrop" style="--dx:130px;--dy:-65px;--delay:0.1s" cx="200" cy="218" r="3" fill="#b0f4ed"/><circle class="carpDrop" style="--dx:45px;--dy:-145px;--delay:0.15s" cx="200" cy="218" r="3" fill="#b0f4ed"/><circle class="carpDrop" style="--dx:-30px;--dy:-150px;--delay:0.18s" cx="200" cy="218" r="2" fill="#b0f4ed"/><circle class="carpDrop" style="--dx:70px;--dy:-70px;--delay:0.2s" cx="200" cy="218" r="2" fill="#b0f4ed"/><path class="carpSplash" d="M145 219L130 199L167 210L159 185L189 210L201 187L214 210L247 188L239 214L270 203L253 224" fill="#7fdbd2" opacity=".8"/></svg><div class="carpMessage"><h3>'+(Number(a.round)===2?'TEN KARP CZEKA<br>NA REWANŻ!':'POWODZENIA<br>W 2 TURZE!')+'</h3><p>'+(Number(a.round)===2?'Do zobaczenia na kolejnych zawodach!':'Nowa tura, nowa szansa! 💪')+'</p><small>'+esc(a.title)+'</small></div><div class="achievementTimer"></div>'}
let CARP_IMAGE_READY=null;
function preloadRealCarp(){
  if(!CARP_IMAGE_READY)CARP_IMAGE_READY=new Promise((resolve,reject)=>{
    const img=new Image();
    const timeout=setTimeout(()=>{CARP_IMAGE_READY=null;reject(new Error('Nie wczytano grafiki karpia'))},15000);
    img.onload=()=>{clearTimeout(timeout);resolve()};
    img.onerror=()=>{clearTimeout(timeout);CARP_IMAGE_READY=null;reject(new Error('Nie wczytano grafiki karpia'))};
    img.src='/carp-real-v116.png';
  });
  return CARP_IMAGE_READY;
}
function achievementDeliveryKey(uid,a){return 'achievement:'+uid+':'+a.id+(Number(a.delivery||1)>1?':delivery:'+a.delivery:'')}
function renderPodiumAchievement(a){
  const general=String(a.key||'').startsWith('GENERAL:');
  const match=String(a.label||'').match(/^([0-9]+(?:[.,][0-9]+)?)/);
  const place=a.place??(match?match[1]:'');
  const sector=a.sector??String(a.label||'').split(' w sektorze ')[1]??'';
  const category=general?'Klasyfikacja generalna':'Sektor '+sector+(a.context?' · '+a.context:'');
  return '<button type="button" class="achievementClose" aria-label="Zamknij gratulacje">×</button><div class="achievementTrophy" aria-hidden="true">🏆</div><h3 class="achievementPlace">'+esc(String(place).replace('.',','))+'. miejsce</h3><p class="achievementCategory">'+esc(category)+'</p><p class="achievementWeight">Waga <strong>'+esc(Number(a.weight||0).toLocaleString('pl-PL'))+' g</strong></p><small>'+esc(a.title||'')+'</small><div class="achievementTimer"></div>';
}
async function pollAchievements(){
  if(ACHIEVEMENT_BUSY||!ME||ME.role==='ADMIN'||document.hidden||document.getElementById('achievementToast'))return;
  const uid=ME.id;ACHIEVEMENT_BUSY=true;
  try{
    const d=await api('/api/achievements');
    if(!ME||ME.id!==uid||document.hidden)return;
    const fresh=[];
    for(const a of d.achievements||[]){
      const key=achievementDeliveryKey(uid,a);
      if(ACHIEVEMENT_SESSION_SEEN.has(key)||STORE.get(key)){await api('/api/achievements/'+a.id+'/seen',{method:'POST',body:JSON.stringify({delivery:Number(a.delivery||1)})});continue}
      fresh.push(a);
    }
    if(!fresh.length)return;
    const group=[fresh.find(a=>String(a.payload.key||'').startsWith('GENERAL:'))||fresh[0]];
    let carpReady=true;
    if(group[0].payload.kind==='ENCOURAGEMENT')try{await preloadRealCarp()}catch(e){carpReady=false;console.warn(e.message)}
    if(!ME||ME.id!==uid||document.hidden)return;
    const el=document.createElement('aside');el.id='achievementToast';el.setAttribute('role','status');el.setAttribute('aria-live','polite');
    el.innerHTML=renderPodiumAchievement(group[0].payload);
    if(group[0].payload.kind==='ENCOURAGEMENT'){el.classList.add('carpEncouragement');el.innerHTML=renderCarpEncouragement(group[0].payload);if(!carpReady)el.querySelector('.carpScene')?.remove()}
    el.querySelector('button').onclick=closeAchievementToast;
    document.body.appendChild(el);
    ACHIEVEMENT_TIMEOUT=setTimeout(closeAchievementToast,8000);
    ACHIEVEMENT_ACK=()=>{
      if(!ME||ME.id!==uid)return;
      for(const a of group){const key=achievementDeliveryKey(uid,a);ACHIEVEMENT_SESSION_SEEN.add(key);STORE.set(key,'1');api('/api/achievements/'+a.id+'/seen',{method:'POST',body:JSON.stringify({delivery:Number(a.delivery||1)})}).catch(()=>{})}
    };
  }catch(e){console.warn('Nie udało się pobrać dymków:',e.message)}finally{ACHIEVEMENT_BUSY=false}
}
document.addEventListener('visibilitychange',()=>{if(document.hidden){clearTimeout(ACHIEVEMENT_TIMEOUT);ACHIEVEMENT_ACK=null;document.getElementById('achievementToast')?.remove()}else pollAchievements()});
let TOKEN = STORE.get('carp_token') || '';
let ME = null;
let CURRENT_DETAIL = null;
let CREATING_COMPETITION = false;
let SAVING_RESULTS = false;
let SAVING_RESULT_ITEM = false;
let LOGIN_IN_PROGRESS = false;
let STRUCTURE_SAVE_TIMER = null;
let STRUCTURE_READY = false;
let SECTOR_MANUAL_DRAFT = undefined;
let ACTIVE_ADMIN_ZONE = 'roster';
let ADMIN_COMPETITION_VIEW = 'panel';
let PLAYER_DRAW_ROUND = 1;
let PLAYER_DRAW_VIEW = 'map';
let PLAYER_RESULTS_TAB = 't1';
let PLAYER_MOBILE_PANEL = null;
let APP_NAV_SESSION = '', APP_NAV_READY = false, APP_NAV_RESTORING = false, APP_NAV_RESTORE_ID = 0;
function appNavView(){
  if(!ME)return null;
  if(ME.role==='JUDGE')return {role:'JUDGE',userId:String(ME.id),judgeView:JUDGE_VIEW,
    competitionId:JUDGE_VIEW==='competitions'?null:Number(CURRENT_DETAIL?.competition?.id||0),judgeRound:JUDGE_ROUND};
  const tab=['competitions','rules','notifications','players','profile','history']
    .find(name=>q('tab-'+name)&&!q('tab-'+name).classList.contains('hidden'))||'competitions';
  const detail=q('competitionDetail');
  const competitionId=tab==='competitions'&&detail&&!detail.classList.contains('hidden')
    ?Number(CURRENT_DETAIL?.competition?.id||0):0;
  return {role:ME.role,userId:String(ME.id),tab,competitionId:competitionId||null,
    adminZone:competitionId&&ME.role==='ADMIN'?ACTIVE_ADMIN_ZONE:null,
    playerPanel:competitionId&&ME.role!=='ADMIN'?PLAYER_MOBILE_PANEL:null,
    drawRound:PLAYER_DRAW_ROUND,resultsTab:PLAYER_RESULTS_TAB,
    createOpen:ME.role==='ADMIN'&&Boolean(q('adminCreate')?.open),
    judgesOpen:ME.role==='ADMIN'&&Boolean(q('judgeManagement')?.open)};
}
function recordAppNavigation(scrollYOverride){
  if(!APP_NAV_READY||APP_NAV_RESTORING||!ME)return;
  const view=appNavView();if(!view)return;
  const current=history.state?.lowcyNav;
  if(current?.session===APP_NAV_SESSION&&JSON.stringify(current.view)===JSON.stringify(view))return;
  try{
    if(current?.session===APP_NAV_SESSION)history.replaceState({lowcyNav:{...current,scrollY:Math.round(window.scrollY||0)}},'',location.href);
    const scrollY=Number.isFinite(scrollYOverride)?Math.max(0,Math.round(scrollYOverride)):Math.round(window.scrollY||0);
    history.pushState({lowcyNav:{session:APP_NAV_SESSION,view,scrollY}},'',location.href);
  }catch(e){console.warn('Nie zapisano nawigacji aplikacji:',e)}
}
function initAppBackNavigation(){
  if(!ME)return;
  APP_NAV_READY=false;APP_NAV_SESSION=Date.now().toString(36)+Math.random().toString(36).slice(2);
  const view=appNavView();if(!view)return;
  try{
    history.scrollRestoration='manual';
    history.replaceState({lowcyNav:{session:APP_NAV_SESSION,view,scrollY:0,base:true}},'',location.href);
    history.pushState({lowcyNav:{session:APP_NAV_SESSION,view,scrollY:0}},'',location.href);
    APP_NAV_READY=true;
  }catch(e){console.warn('Nawigacja Wstecz jest niedostępna:',e)}
}
async function restoreAppNavigation(view,scrollY,restoreId){
  if(!ME||view?.role!==ME.role||String(view.userId)!==String(ME.id))return;
  if(ME.role==='JUDGE'){
    const id=Number(view.competitionId||0);
    if(id&&Number(CURRENT_DETAIL?.competition?.id)!==id){
      let detail=null;
      if(navigator.onLine)try{detail=await api('/api/competitions/'+id)}catch(_){}
      if(!detail)detail=judgeCachedDetail(id);
      if(restoreId!==APP_NAV_RESTORE_ID)return;
      if(detail)CURRENT_DETAIL=detail;else{JUDGE_VIEW='competitions';renderJudgeWork();msg('Nie udało się wczytać tych zawodów.','bad');return}
    }
    JUDGE_VIEW=id&&['entry','results'].includes(view.judgeView)?view.judgeView:'competitions';
    JUDGE_ROUND=Number(view.judgeRound)===2?2:1;renderJudgeWork();
  }else{
    const tab=['competitions','rules','notifications','players','profile','history'].includes(view.tab)?view.tab:'competitions';
    showTab(tab);
    const detail=q('competitionDetail'),id=tab==='competitions'?Number(view.competitionId||0):0;
    if(!id){detail?.classList.add('hidden');PLAYER_MOBILE_PANEL=null}
    else{
      const oldId=Number(CURRENT_DETAIL?.competition?.id||0);
      if(oldId!==id){
        const data=await api('/api/competitions/'+id).catch(()=>null);
        if(restoreId!==APP_NAV_RESTORE_ID)return;
        if(!data){detail?.classList.add('hidden');msg('Nie udało się wczytać tych zawodów.','bad');return}
        CURRENT_DETAIL=data;
      }
      if(ME.role==='ADMIN')ACTIVE_ADMIN_ZONE=view.adminZone||'roster';
      else PLAYER_MOBILE_PANEL=view.playerPanel||null;
      const needsRender=oldId!==id||!detail?.innerHTML||detail.classList.contains('hidden');
      if(needsRender)renderDetail();
      detail?.classList.remove('hidden');
      if(ME.role==='ADMIN'&&!needsRender)showAdminZone(ACTIVE_ADMIN_ZONE);
      if(ME.role!=='ADMIN'&&!needsRender&&view.playerPanel)showPlayerMobilePanel(view.playerPanel);
      if(ME.role!=='ADMIN'){
        if(Number(view.drawRound)===2||Number(view.drawRound)===1)showPlayerDraw(view.drawRound);
        if(['t1','t2','general','stats'].includes(view.resultsTab))showPlayerResults(view.resultsTab);
      }
    }
    if(ME.role==='ADMIN'){
      const activeQuickPanel=view.judgesOpen?'judgeManagement':view.createOpen?'adminCreate':null;
      for(const name of ['adminCreate','judgeManagement']){
        const open=name===activeQuickPanel,panel=q(name),button=q('adminQuickActions')?.querySelector('[aria-controls="'+name+'"]');
        if(panel)panel.open=open;
        if(button)button.setAttribute('aria-expanded',String(open));
      }
    }
  }
  requestAnimationFrame(()=>requestAnimationFrame(()=>{
    if(restoreId!==APP_NAV_RESTORE_ID)return;
    window.scrollTo(0,Math.max(0,Number(scrollY)||0));syncPlayerStickyBars();syncFixedAdminNav();
  }));
}
window.addEventListener('popstate',event=>{
  const entry=event.state?.lowcyNav;
  if(!APP_NAV_READY||!ME||entry?.session!==APP_NAV_SESSION)return;
  const restoreId=++APP_NAV_RESTORE_ID;
  APP_NAV_RESTORING=true;
  restoreAppNavigation(entry.view,entry.scrollY,restoreId)
    .catch(e=>{console.error('Błąd powrotu w aplikacji:',e);msg('Nie udało się wrócić do poprzedniego widoku.','bad')})
    .finally(()=>{if(restoreId===APP_NAV_RESTORE_ID){APP_NAV_RESTORING=false;if(entry.base)msg('Jesteś na stronie głównej. Ponowne Wstecz zamknie aplikację.')}});
});
const UI_STATE_KEY='lowcy_player_ui_state_v2';
try{if(STORE.get('lowcy_ui_fix_version')!=='78'){STORE.del(UI_STATE_KEY);STORE.set('lowcy_ui_fix_version','78')}}catch(_){}
function readPersistentUiState(){try{return JSON.parse(STORE.get(UI_STATE_KEY)||'{}')||{}}catch(_){return {}}}
function activeTopTab(){for(const n of ['competitions','notifications','profile','history']){const el=q('tab-'+n);if(el&&!el.classList.contains('hidden'))return n}return 'competitions'}
function isRealPageReload(){
  try{
    const nav=performance.getEntriesByType&&performance.getEntriesByType('navigation')?.[0];
    if(nav&&nav.type)return nav.type==='reload';
    return Boolean(performance.navigation&&performance.navigation.type===1);
  }catch(_){return false}
}
function savePersistentUiState(){
  if(!ME||ME.role==='ADMIN')return;
  try{
    const detail=q('competitionDetail');
    STORE.set(UI_STATE_KEY,JSON.stringify({
      activeTab:activeTopTab(),
      competitionId:CURRENT_DETAIL?.competition?.id||null,
      detailVisible:Boolean(CURRENT_DETAIL&&detail&&!detail.classList.contains('hidden')),
      playerPanel:PLAYER_MOBILE_PANEL||null,
      scrollY:Math.max(0,Math.round(window.scrollY||0)),
      savedAt:Date.now()
    }));
  }catch(_){ }
}
async function restorePersistentUiState(){
  if(!ME||ME.role==='ADMIN')return;
  /* V78: nigdy nie otwieramy panelu zawodów automatycznie przy starcie lub reloadzie.
     Panel pojawia się wyłącznie po świadomym kliknięciu „Losowanie/Wyniki”. */
  const detail=q('competitionDetail');
  CURRENT_DETAIL=null;PLAYER_MOBILE_PANEL=null;PLAYER_RESULTS_TAB='t1';PLAYER_DRAW_ROUND=1;PLAYER_DRAW_VIEW='map';
  try{STORE.del(UI_STATE_KEY)}catch(_){}
  if(detail){detail.classList.add('hidden');detail.innerHTML=''}
  showTab('competitions');
  requestAnimationFrame(()=>{clearPlayerFixed(document.querySelector('.playerUnifiedNav'),document.querySelector('.playerDrawStickySlot'));window.scrollTo(0,0);syncPlayerStickyBars()});
}

function closePlayerCompetition(ev){
  if(ev){ev.preventDefault();ev.stopPropagation()}
  closePlayerSituationalMap();
  const detail=q('competitionDetail');
  if(detail){detail.classList.add('hidden');detail.innerHTML=''}
  CURRENT_DETAIL=null;PLAYER_MOBILE_PANEL=null;PLAYER_RESULTS_TAB='t1';PLAYER_DRAW_ROUND=1;PLAYER_DRAW_VIEW='map';
  try{STORE.del(UI_STATE_KEY)}catch(_){ }
  refreshPlayerDock();requestAnimationFrame(()=>{syncPlayerStickyBars();window.scrollTo({top:0,behavior:'smooth'})});
  recordAppNavigation(0);
}
function closeCompetitionDetail(){
  if(ME?.role!=='ADMIN'){closePlayerCompetition();return}
  q('competitionDetail')?.classList.add('hidden');
  recordAppNavigation(0);
  window.scrollTo({top:0,behavior:'smooth'});
}
window.addEventListener('pagehide',savePersistentUiState,{capture:true});
window.addEventListener('beforeunload',savePersistentUiState,{capture:true});
document.addEventListener('visibilitychange',()=>{if(document.visibilityState==='hidden')savePersistentUiState()});
let PLAYER_SECTOR_STATE = {1:null,2:null};
let SHOW_FINAL_CLUB = false;
let PUSH_CONFIG = null;
let PUSH_SUBSCRIBED = false;
let PLAYER_UNREAD_NOTIFICATIONS = 0;
let PLAYER_COMP_FILTER = 'upcoming';
let PLAYER_COMP_MONTH = 'all';
let PLAYER_COMPETITIONS_CACHE = [];
try{Object.defineProperty(window,'PLAYER_COMPETITIONS_CACHE',{get:()=>PLAYER_COMPETITIONS_CACHE})}catch(_){}
let PLAYER_RESULT_POLL_TIMER = null;
let PLAYER_RESULT_POLL_BUSY = false;
let PLAYER_ATTENTION={count:0,items:[],byCompetition:{}};
let PLAYER_ATTENTION_BUSY=false;
const q = id => document.getElementById(id);
window.addEventListener('error',e=>{console.error('CLIENT_ERR',e.message);try{const m=document.getElementById('msg');if(m)m.innerHTML='<div class=\"card bad danger-line\">Błąd ekranu: '+String(e.message||'nieznany')+'</div>'}catch(_){}});
window.addEventListener('unhandledrejection',e=>{console.error('CLIENT_REJECT',e.reason);});
function esc(s){return String(s ?? '').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]))}
function phoneTelHref(phone){
  const raw=String(phone||'').trim();if(!raw)return '';
  if(/[a-z]/i.test(raw))return '';
  const compact=raw.replace(/[^0-9+]/g,'');
  if(!/^\+?\d{7,15}$/.test(compact))return '';
  return compact.startsWith('+')?('+'+compact.slice(1).replace(/\+/g,'')):compact.replace(/\+/g,'');
}
function renderPhoneCall(phone,cls='',iconOnly=false){
  const raw=String(phone||'').trim(),href=phoneTelHref(raw);
  if(!href)return '<span class="muted">—</span>';
  return '<a class="phoneCallBtn '+esc(cls)+'" href="tel:'+esc(href)+'" title="Zadzwoń: '+esc(raw)+'" aria-label="Zadzwoń pod numer '+esc(raw)+'"><span class="phoneCallIcon" aria-hidden="true">☎</span>'+(iconOnly?'':'<span>'+esc(raw)+'</span>')+'</a>';
}
/* V235: real number = direct call; external import = quick-add phone. */
function rosterPhoneControl(person,playerId,cls='rosterPhoneCall'){
  if(phoneTelHref(person?.phone))return renderPhoneCall(person.phone,cls,true);
  const encode=v=>encodeURIComponent(String(v||'')).replace(/'/g,'%27');
  const name=String((person?.first_name||'')+' '+(person?.last_name||'')).trim();
  const args=Number(playerId)+",decodeURIComponent('"+encode(name)+"'),decodeURIComponent('"+encode(person?.pzw_club)+"'),decodeURIComponent('"+encode(person?.phone)+"')";
  return '<button type="button" class="rosterMissingPhone" title="Brak numeru telefonu — dopisz numer" onclick="editPlayerName('+args+')">+ TELEFON</button>';
}

function msg(t,type='ok'){const el=q('msg');if(!el)return;el.innerHTML='<div class="card '+(type==='bad'?'bad danger-line':'ok success-line')+'">'+esc(t)+'</div>';setTimeout(()=>{const x=q('msg');if(x)x.innerHTML=''},3500)}
async function api(path, opts={}){const fetchOpts={...opts},timeoutMs=Math.max(800,Number(fetchOpts.timeoutMs||30000));delete fetchOpts.timeoutMs;const ctrl=typeof AbortController!=='undefined'?new AbortController():null;const to=ctrl?setTimeout(()=>ctrl.abort(),timeoutMs):null;try{const res=await fetch(path,Object.assign({cache:'no-store',signal:ctrl?ctrl.signal:undefined,headers:{'Content-Type':'application/json',...(TOKEN?{Authorization:'Bearer '+TOKEN}:{})}},fetchOpts));const data=await res.json().catch(()=>({ok:false,error:'Błąd odpowiedzi'}));if(!res.ok||data.ok===false){const error=new Error(data.error||'Błąd');error.status=res.status;throw error}return data}catch(e){if(e&&e.name==='AbortError'){const error=new Error('Serwer jeszcze nie odpowiada. Spróbuj ponownie.');error.timeout=true;throw error}throw e}finally{if(to)clearTimeout(to)}}
let PLAYER_ACTIVITY_LAST_SENT=0, PLAYER_ACTIVITY_USER_ID=0;
function recordPlayerActivity(){
  if(ME?.role!=='PLAYER'||!TOKEN||document.hidden||navigator.onLine===false)return;
  if(PLAYER_ACTIVITY_USER_ID!==ME.id){PLAYER_ACTIVITY_USER_ID=ME.id;PLAYER_ACTIVITY_LAST_SENT=0}
  const now=Date.now();
  if(now-PLAYER_ACTIVITY_LAST_SENT<60_000)return;
  PLAYER_ACTIVITY_LAST_SENT=now;
  api('/api/me/activity',{method:'POST',timeoutMs:8000}).catch(()=>{});
}
document.addEventListener('pointerdown',recordPlayerActivity,{passive:true});
document.addEventListener('touchstart',recordPlayerActivity,{passive:true});
document.addEventListener('keydown',recordPlayerActivity);
window.addEventListener('scroll',recordPlayerActivity,{passive:true});
document.addEventListener('visibilitychange',()=>{if(!document.hidden)recordPlayerActivity()});
window.addEventListener('focus',recordPlayerActivity);
function fmtDate(d){if(!d)return '—';const s=String(d);const m=s.match(/^\d{4}-\d{2}-\d{2}/);const dt=new Date(m?(m[0]+'T12:00:00'):s);return isNaN(dt.getTime())?'—':dt.toLocaleDateString('pl-PL')}
function dateInputValue(d){if(!d)return '';const s=String(d);const m=s.match(/^\d{4}-\d{2}-\d{2}/);return m?m[0]:''}
function fmtGram(v){v=Number(v||0);return v?String(v).replace(/\B(?=(\d{3})+(?!\d))/g,' '):'0'}
function statusName(s){return s==='OPEN'?'ZAWODY OTWARTE':s==='PRIVATE'?'PRYWATNE — NA ZAPROSZENIE':s==='CLOSED'?'ZAPISY ZAKOŃCZONE':s==='TEST'?'TESTOWE — TYLKO ADMIN':esc(s||'')}
function playerNotifLabel(unread=PLAYER_UNREAD_NOTIFICATIONS){const n=Math.max(0,Number(unread||0));return 'POWIADOMIENIA'+(n?'<span class="playerNotifBadge">'+(n>99?'99+':n)+'</span>':'')}
function playerRoundHasResults(d,round){const n=Number(round);return (d?.results||[]).some(r=>Number(r.round)===n)||(d?.resultItems||[]).some(r=>Number(r.round)===n)}
function playerRoundHasOwnDraw(d,round){const n=Number(round),uid=Number(ME?.id||0);return Boolean(uid&&(d?.draws||[]).some(r=>Number(r.round)===n&&Number(r.user_id)===uid))}
function playerResultSeenKey(compId,round){return 'lowcy_result_seen_'+Number(compId||0)+'_'+Number(round)}
function playerDrawSeenKey(compId,round){return 'lowcy_draw_seen_'+Number(compId||0)+'_'+Number(round)}
function playerResultSeen(compId,round){return STORE.get(playerResultSeenKey(compId,round))==='1'}
function playerDrawSeen(compId,round){return STORE.get(playerDrawSeenKey(compId,round))==='1'}
function playerHasNewResults(d,round){const id=Number(d?.competition?.id||0),kind='RESULTS_T'+Number(round);return Boolean(id&&playerRoundHasResults(d,round)&&playerAttentionItemsFor({id}).some(x=>x.kind===kind))}
function playerHasNewDraw(d,round){const id=Number(d?.competition?.id||0);return Boolean(id&&playerRoundHasOwnDraw(d,round)&&playerAttentionItemsFor({id}).some(x=>x.kind==='DRAW_PUBLISH'))}
function playerResultStar(d,round){return playerHasNewResults(d,round)?'<span class="playerNewResultStar" data-result-round="'+Number(round)+'" aria-label="Nowe wyniki" title="Nowe wyniki">★</span>':''}
function playerDrawStar(d,round){return playerHasNewDraw(d,round)?'<span class="playerNewResultStar playerNewDrawStar" data-draw-round="'+Number(round)+'" aria-label="Nowe losowanie" title="Nowe losowanie">★</span>':''}
function markPlayerResultSeen(round){const id=CURRENT_DETAIL?.competition?.id;if(!id)return;STORE.set(playerResultSeenKey(id,round),'1');document.querySelectorAll('.playerNewResultStar[data-result-round="'+Number(round)+'"]').forEach(x=>x.remove());markPlayerAttentionRead(id,'RESULTS_T'+Number(round),true)}
function markPlayerDrawSeen(round){const id=CURRENT_DETAIL?.competition?.id;if(!id)return;STORE.set(playerDrawSeenKey(id,round),'1');document.querySelectorAll('.playerNewResultStar[data-draw-round="'+Number(round)+'"]').forEach(x=>x.remove());markPlayerAttentionRead(id,'DRAW_PUBLISH',true)}
function playerResultsSignature(d){const items=[...(d?.results||[]).map(r=>['r',r.round,r.user_id,r.weight,r.big_fish]),...(d?.resultItems||[]).map(r=>['i',r.round,r.user_id,r.kind,r.weight])];return JSON.stringify(items.sort((a,b)=>JSON.stringify(a).localeCompare(JSON.stringify(b))))}
function playerDrawSignature(d){const uid=Number(ME?.id||0);const items=(d?.draws||[]).filter(r=>!uid||Number(r.user_id)===uid).map(r=>[r.round,r.user_id,r.stand,r.sector]);return JSON.stringify(items.sort((a,b)=>JSON.stringify(a).localeCompare(JSON.stringify(b))))}
function playerContentSignature(d){const roster=playerEarlyListAvailable(d?.competition)?JSON.stringify([...(d?.activeEntries||[]).map(e=>[e.user_id,e.first_name,e.last_name]),...(d?.reserveEntries||[]).map(e=>['R',e.user_id,e.first_name,e.last_name])]):'';return playerResultsSignature(d)+'|'+playerDrawSignature(d)+'|'+roster}
function syncPlayerContentStars(d=CURRENT_DETAIL){[1,2].forEach(round=>{const freshResult=playerHasNewResults(d,round);document.querySelectorAll('.playerNewResultStar[data-result-round="'+round+'"]').forEach(x=>{if(!freshResult)x.remove()});if(freshResult&&!document.querySelector('.playerNewResultStar[data-result-round="'+round+'"]'))document.querySelectorAll('.playerUnifiedNav button,.playerDesktopUnifiedNav button').forEach(btn=>{const click=btn.getAttribute('onclick')||'';if(click.includes("'t"+round+"'"))btn.insertAdjacentHTML('beforeend',playerResultStar(d,round))});const freshDraw=playerHasNewDraw(d,round);document.querySelectorAll('.playerNewResultStar[data-draw-round="'+round+'"]').forEach(x=>{if(!freshDraw)x.remove()});if(freshDraw&&!document.querySelector('.playerNewResultStar[data-draw-round="'+round+'"]'))document.querySelectorAll('.playerUnifiedNav button,.playerDesktopUnifiedNav button').forEach(btn=>{const click=btn.getAttribute('onclick')||'';if(click.includes("'draw"+round+"'"))btn.insertAdjacentHTML('beforeend',playerDrawStar(d,round))})})}
function stopPlayerResultPolling(){if(PLAYER_RESULT_POLL_TIMER){clearInterval(PLAYER_RESULT_POLL_TIMER);PLAYER_RESULT_POLL_TIMER=null}}
function startPlayerResultPolling(){if(PLAYER_RESULT_POLL_TIMER)return;PLAYER_RESULT_POLL_TIMER=setInterval(()=>{syncPlayerEarlyListCutoff();pollPlayerCompetitionResults()},12000)}
async function pollPlayerCompetitionResults(){if(PLAYER_RESULT_POLL_BUSY||!ME||ME.role==='ADMIN'||!CURRENT_DETAIL?.competition?.id||q('competitionDetail')?.classList.contains('hidden'))return;PLAYER_RESULT_POLL_BUSY=true;try{const id=CURRENT_DETAIL.competition.id,d=await api('/api/competitions/'+id);if(playerContentSignature(d)===playerContentSignature(CURRENT_DETAIL))return;CURRENT_DETAIL=d;const active=PLAYER_MOBILE_PANEL;if(active==='t1'||active==='t2')markPlayerResultSeen(active==='t1'?1:2);if(active==='draw1'||active==='draw2')markPlayerDrawSeen(active==='draw1'?1:2);const mobile=q('playerMobilePanelContent'),desktop=q('playerDesktopPanelContent');if(mobile)mobile.innerHTML=renderPlayerMobilePanelContent(d,active);if(desktop)desktop.innerHTML=renderPlayerDesktopPanelContent(d,active);document.querySelectorAll('.playerEarlyListCount').forEach(x=>x.textContent=String((d.activeEntries||[]).length));refreshPlayerDock();syncPlayerContentStars(d);requestAnimationFrame(()=>{syncPlayerStickyBars();fitPlayerMobileFullMaps()})}catch(_){ }finally{PLAYER_RESULT_POLL_BUSY=false}}
function syncNotificationBadges(unread=PLAYER_UNREAD_NOTIFICATIONS){const n=Math.max(0,Number(unread||0));document.querySelectorAll('#playerNotifBtn,.notificationTile').forEach(btn=>{btn.innerHTML=playerNotifLabel(n)});const top=q('btn-notifications');if(top){let b=top.querySelector('.topNotifBadge');if(n){if(!b){b=document.createElement('span');b.className='topNotifBadge';top.appendChild(b)}b.textContent=n>99?'99+':String(n)}else if(b)b.remove()}PLAYER_DOCK_NOTICES=n;refreshPlayerDock()}

function applyPlayerAppBadge(n){
  n=Math.max(0,Number(n||0));
  try{
    if(typeof navigator!=='undefined'&&typeof navigator.setAppBadge==='function'){
      if(n)navigator.setAppBadge(n).catch(()=>{});
      else if(typeof navigator.clearAppBadge==='function')navigator.clearAppBadge().catch(()=>{});
    }
  }catch(_){}
}
function playerAttentionMap(items){
  const by={};for(const it of (items||[])){const id=Number(it.competitionId||0);if(!id)continue;(by[id]=by[id]||[]).push(it)}
  return by;
}
function applyPlayerAttention(data,rerender=false){
  if(!data||typeof data!=='object')data={count:0,items:[]};
  PLAYER_ATTENTION={count:Math.max(0,Number(data.count||0)),items:Array.isArray(data.items)?data.items:[],byCompetition:{}};
  PLAYER_ATTENTION.byCompetition=playerAttentionMap(PLAYER_ATTENTION.items);
  if(ME?.role==='PLAYER'){
    const extras=typeof NOTIFICATION_CACHE!=='undefined'&&Array.isArray(NOTIFICATION_CACHE)?NOTIFICATION_CACHE.filter(n=>!n.read_at&&['ADMIN_MESSAGE','COMPETITION_INVITATION'].includes(n.type)&&n.data?.inboxEnabled!==false).length:0;
    const total=PLAYER_ATTENTION.count+extras;
    syncNotificationBadges(total);
    const counter=q('notifCounter');if(counter)counter.textContent=total?'🔴 '+total+' do sprawdzenia':'';
    applyPlayerAppBadge(total);
    if(rerender&&PLAYER_COMPETITIONS_CACHE.length)renderPlayerCompetitionList();
  }
}
async function refreshPlayerAttention(rerender=false){
  if(!ME||ME.role!=='PLAYER'||PLAYER_ATTENTION_BUSY)return PLAYER_ATTENTION;
  PLAYER_ATTENTION_BUSY=true;
  try{const d=await api('/api/me/attention');applyPlayerAttention(d,rerender);return PLAYER_ATTENTION}catch(_){return PLAYER_ATTENTION}
  finally{PLAYER_ATTENTION_BUSY=false}
}
function playerAttentionItemsFor(c){return PLAYER_ATTENTION.byCompetition[Number(c?.id||0)]||[]}
function playerAttentionPrimary(c){
  const items=playerAttentionItemsFor(c);
  if(!items.length)return null;
  const presence=items.find(x=>x.kind==='PRESENCE_CONFIRM');if(presence)return presence;
  const pr={RESULTS_GENERAL:50,RESULTS_T2:40,DRAW_PUBLISH:30,RESULTS_T1:20};
  return [...items].sort((a,b)=>{
    const at=Date.parse(a.createdAt||0)||0,bt=Date.parse(b.createdAt||0)||0;
    return bt-at||(pr[b.kind]||0)-(pr[a.kind]||0);
  })[0]||null;
}
function playerCompetitionAttentionBadge(c){
  const n=playerAttentionItemsFor(c).length;
  return n?'<span class="playerCompAttentionBadge" title="'+n+' rzeczy do sprawdzenia">'+(n>9?'9+':n)+'</span>':'';
}
function playerPrimaryButton(c,extraClass=''){
  const id=Number(c.id),mine=playerCompetitionMine(c),confirmed=c.my_confirmed===true||String(c.my_confirmed).toLowerCase()==='true';
  const pending=mine&&playerPresenceConfirmWindow(c)&&!confirmed;
  if(pending)return '<button type="button" class="player181Main player181Confirm '+esc(extraClass)+'" onclick="confirmPlayerPresence('+id+',this,event)">POTWIERDŹ OBECNOŚĆ</button>';
  if(!mine&&['OPEN','PRIVATE'].includes(c.status)&&c.signup_open!==false&&!playerCompetitionPast(c))return '<button type="button" class="player181Main player181Join '+esc(extraClass)+'" onclick="joinComp('+id+')">ZAPISZ SIĘ</button>';
  const a=playerAttentionPrimary(c);
  if(!a||a.kind==='PRESENCE_CONFIRM')return '<button type="button" class="player181Main player181Results '+esc(extraClass)+'" onclick="openCompetition('+id+')">LOSOWANIE / WYNIKI</button>';
  const panel=String(a.panel||'').replace(/[^a-z0-9]/gi,'');
  const kind=String(a.kind||'').replace(/[^A-Z0-9_]/g,'');
  return '<button type="button" class="player181Main player181Results '+esc(extraClass)+'" onclick="openCompetitionAttention('+id+',\''+panel+'\',\''+kind+'\',event)">LOSOWANIE / WYNIKI</button>';
}
async function markPlayerAttentionRead(compId,types,rerender=true){
  types=(Array.isArray(types)?types:[types]).filter(Boolean);
  if(!compId||!types.length)return;
  try{const d=await api('/api/notifications/attention/read',{method:'POST',body:JSON.stringify({competitionId:Number(compId),types})});applyPlayerAttention(d,rerender)}catch(_){}
}
async function openCompetitionAttention(id,panel,kind,ev){
  if(ev){ev.preventDefault();ev.stopPropagation()}
  if(!await openCompetition(Number(id),true))return;
  if(panel)showPlayerMobilePanel(panel);
  await markPlayerAttentionRead(Number(id),kind,true);
}
function setLoggedOut(showMsg){APP_NAV_READY=false;q('accountSwitch')?.remove();q('accountLinkDialog')?.remove();document.body.classList.remove('judgeTheme');q('judgeShell')?.remove();stopAchievements();
  try{document.documentElement.classList.remove('hasSavedSession');document.body.classList.add('authMode')}catch(_){}
  stopPlayerResultPolling();
  q('playerGlobalBottomNav')?.remove();q('playerDockTopArrow')?.remove();
  if(PLAYER_DOCK_TIMER){clearInterval(PLAYER_DOCK_TIMER);PLAYER_DOCK_TIMER=null}PLAYER_DOCK_NOTICES=0;
  TOKEN=''; ME=null; document.body.classList.remove('playerTheme'); STORE.del('carp_token');applyPlayerAppBadge(0);
  const logout=q('logoutBtn'), auth=q('auth'), app=q('app');
  if(logout)logout.classList.add('hidden');
  if(auth)auth.classList.remove('hidden');
  if(app)app.classList.add('hidden');
  const who=q('who'), role=q('role'), notif=q('notifCounter');
  if(who)who.textContent=''; if(role)role.textContent=''; if(notif)notif.textContent='';
  if(showMsg)msg('Sesja wyczyszczona. Zaloguj się ponownie.','ok');
}
let PLAYER_TOP_NAV_MEDIA=null;
function syncPlayerDesktopNavLabels(){
  if(ME?.role!=='PLAYER')return;
  const wide=!!PLAYER_TOP_NAV_MEDIA?.matches;
  const rules=q('btn-rules'),history=q('btn-history');
  if(rules)rules.innerHTML=wide?'Regulamin ogólny':'Regulamin<br>ogólny';
  if(history)history.innerHTML=wide?'Historia startów':'Historia<br>startów';
}
function initPlayerDesktopNavLabels(){
  if(ME?.role!=='PLAYER'||typeof window.matchMedia!=='function')return;
  if(!PLAYER_TOP_NAV_MEDIA){
    PLAYER_TOP_NAV_MEDIA=window.matchMedia('(min-width:761px)');
    if(typeof PLAYER_TOP_NAV_MEDIA.addEventListener==='function')PLAYER_TOP_NAV_MEDIA.addEventListener('change',syncPlayerDesktopNavLabels);
    else if(typeof PLAYER_TOP_NAV_MEDIA.addListener==='function')PLAYER_TOP_NAV_MEDIA.addListener(syncPlayerDesktopNavLabels);
  }
  syncPlayerDesktopNavLabels();
}
async function boot(){
  APP_NAV_READY=false;
  const logout=q('logoutBtn'), auth=q('auth'), app=q('app');
  if(logout)logout.classList.add('hidden');
  if(!TOKEN){if(auth)auth.classList.remove('hidden');if(app)app.classList.add('hidden');setLoggedOut(false);return}
  if(auth)auth.classList.add('hidden');
  if(app)app.classList.add('hidden');
  try{const d=await api('/api/me');ME=d.user;if(d.token){TOKEN=d.token;STORE.set('carp_token',TOKEN)}if(ME?.role==='JUDGE')STORE.set(JUDGE_ME_CACHE,JSON.stringify(ME))}catch(e){if(e.status===401||e.status===403){setLoggedOut(false);return}try{const cached=JSON.parse(STORE.get(JUDGE_ME_CACHE)||'null');if(cached?.role==='JUDGE'){ME=cached}else throw e}catch(_){throw e}}
  if(auth)auth.classList.add('hidden');
  if(app)app.classList.remove('hidden');
  if(logout)logout.classList.remove('hidden');
  if(ME.role==='PLAYER')recordPlayerActivity();
  mountAccountSwitch();
  document.body.classList.toggle('judgeTheme',ME.role==='JUDGE');
  if(ME.role==='JUDGE'){mountJudgeShell();initAppBackNavigation();hideBootGuard();await judgeLoadCompetitions();if(navigator.onLine)flushJudgeQueue(true).catch(()=>{});return}
  q('judgeShell')?.remove();
  const detail=q('competitionDetail');if(detail){detail.classList.add('hidden');detail.innerHTML=''}
  CURRENT_DETAIL=null;PLAYER_MOBILE_PANEL=null;ACTIVE_ADMIN_ZONE='roster';
  if(ME.role==='ADMIN')await loadJudgeManagement();else {q('judgeManagement')?.remove();q('adminQuickActions')?.remove()}
  q('who').textContent=ME.first_name+' '+ME.last_name+' — Koło PZW '+(ME.pzw_club||'');q('role').textContent=ME.role==='ADMIN'?'Administrator':'Zawodnik';
  const admin=ME.role==='ADMIN';document.body.classList.remove('authMode');document.body.classList.toggle('playerTheme',!admin);q('btn-players').classList.toggle('hidden',!admin);q('btn-profile')?.classList.toggle('hidden',admin);q('btn-history')?.classList.toggle('hidden',admin);q('btn-rules')?.classList.remove('hidden');q('adminCreate').classList.toggle('hidden',!admin);if(q('adminCreate'))q('adminCreate').open=false;const notifTop=q('btn-notifications');if(notifTop){if(admin){notifTop.innerHTML='<span class="adminNavOnlyIcon" aria-hidden="true">🔔</span>';notifTop.setAttribute('aria-label','Powiadomienia');notifTop.title='Powiadomienia'}else{notifTop.textContent='NOWOŚCI';notifTop.removeAttribute('aria-label');notifTop.title=''}}const rulesTop=q('btn-rules');if(rulesTop)rulesTop.innerHTML=admin?'Regulamin<br>ogólny':'Regulamin<br>ogólny';const historyTop=q('btn-history');if(historyTop&&!admin)historyTop.innerHTML='Historia<br>startów';if(!admin)initPlayerDesktopNavLabels();
  mountPlayerBottomNav();
  renderPushStatus();
  showTab('competitions');
  if(!admin){const detail=q('competitionDetail');if(detail)detail.classList.add('hidden')}
  initAppBackNavigation();
  hideBootGuard();
  if(ME.password_must_change){showTab('profile');setTimeout(()=>q('profilePassword')?.focus(),0)}
  else {await Promise.allSettled([loadCompetitions(),loadNotifications(),admin?loadPlayers():Promise.resolve()]);startAchievements();if(!admin){window.lowcyDrawNoticeStartPolling?.(ME.id);await restorePersistentUiState()}}
  if('serviceWorker' in navigator){navigator.serviceWorker.register('/sw.js?v='+CLIENT_VERSION,{scope:'/',updateViaCache:'none'}).then(reg=>{if('Notification' in window&&Notification.permission==='granted')restorePushSubscription().catch(()=>{})}).catch(()=>{})}
}
async function login(){try{const phone=q('loginPhone')?.value||'';const password=q('loginPassword')?.value||'';if(!phone.trim()||!password)throw new Error('Wpisz telefon i hasło');const d=await api('/api/login',{method:'POST',body:JSON.stringify({phone,password})});TOKEN=d.token;STORE.set('carp_token',TOKEN);msg('Zalogowano');await boot()}catch(e){msg(e.message,'bad')}}
async function registerPlayer(ev){if(ev){ev.preventDefault&&ev.preventDefault();ev.stopPropagation&&ev.stopPropagation()}try{const d=await api('/api/register',{method:'POST',body:JSON.stringify({phone:q('regPhone').value,password:q('regPassword').value,firstName:q('regFirst').value,lastName:q('regLast').value,pzwClub:q('regClub').value})});TOKEN=d.token;STORE.set('carp_token',TOKEN);msg('Konto zawodnika utworzone');await boot()}catch(e){msg(e.message,'bad')}}
async function setupAdmin(ev){if(ev){ev.preventDefault&&ev.preventDefault();ev.stopPropagation&&ev.stopPropagation()}try{const d=await api('/api/setup-admin',{method:'POST',body:JSON.stringify({setupCode:q('setupCode').value,phone:q('setupPhone').value,password:q('setupPassword').value,firstName:q('setupFirst').value,lastName:q('setupLast').value,pzwClub:q('setupClub').value})});TOKEN=d.token;STORE.set('carp_token',TOKEN);msg('Admin utworzony');await boot()}catch(e){msg(e.message,'bad')}}
async function logout(){STORE.del('lowcy_account_sessions');window.lowcyDrawNoticeStop?.();stopAchievements();try{await disablePushSubscription(false)}catch(_){}STORE.del('carp_token');TOKEN='';ME=null;setLoggedOut(true)}
async function clearSession(){window.lowcyDrawNoticeStop?.();STORE.del('lowcy_account_sessions');try{await disablePushSubscription(true);if('caches'in window){const keys=await caches.keys();await Promise.all(keys.map(k=>caches.delete(k).catch(()=>{})));}}catch(_){}setLoggedOut(true)}
function renderMyProfile(){
  const box=q('myProfileContent');if(!box||!ME)return;
  box.innerHTML=(ME.password_must_change?'<div class="card bad danger-line" role="alert"><h2>Ustaw własne hasło</h2><p>Logujesz się hasłem tymczasowym. Wpisz nowe hasło (minimum 8 znaków) i zapisz dane, aby korzystać z aplikacji.</p></div>':'')+'<div class="card myProfileCard"><div class="myProfileHead"><div><h2>Mój profil</h2><p class="small muted">Tutaj możesz poprawić swoje dane logowania i dane zawodnika.</p></div><span class="myProfileRole">ZAWODNIK</span></div>'
    +'<div class="myProfileGrid"><div><label>Imię</label><input id="profileFirstName" autocomplete="given-name" value="'+esc(ME.first_name||'')+'"></div><div><label>Nazwisko</label><input id="profileLastName" autocomplete="family-name" value="'+esc(ME.last_name||'')+'"></div><div><label>Koło PZW</label><input id="profileClub" value="'+esc(ME.pzw_club||'')+'"></div><div><label>Telefon</label><input id="profilePhone" type="tel" inputmode="tel" autocomplete="tel" value="'+esc(ME.phone||'')+'"></div></div>'
    +'<div class="myProfilePassword"><h3>Zmiana hasła</h3><p class="small muted">Jeżeli nie chcesz zmieniać hasła, zostaw oba pola puste.</p><div class="myProfileGrid"><div><label>Nowe hasło</label><input id="profilePassword" type="password" autocomplete="new-password" placeholder="Nowe hasło"></div><div><label>Powtórz nowe hasło</label><input id="profilePassword2" type="password" autocomplete="new-password" placeholder="Powtórz hasło"></div></div></div>'
    +'<div class="myProfileActions"><button type="button" onclick="saveMyProfile(event)">Zapisz moje dane</button></div></div>';
}
async function saveMyProfile(ev){
  if(ev){ev.preventDefault();ev.stopPropagation()}
  const firstName=String(q('profileFirstName')?.value||'').trim(),lastName=String(q('profileLastName')?.value||'').trim(),pzwClub=String(q('profileClub')?.value||'').trim(),phone=String(q('profilePhone')?.value||'').trim(),password=String(q('profilePassword')?.value||''),password2=String(q('profilePassword2')?.value||'');
  if(!firstName||!lastName||!pzwClub||!phone){msg('Uzupełnij imię, nazwisko, Koło PZW i telefon','bad');return}
  if(password!==password2){msg('Nowe hasła nie są takie same','bad');return}
  try{
    const d=await api('/api/me',{method:'PATCH',body:JSON.stringify({firstName,lastName,pzwClub,phone,password})});
    ME=d.user||ME;if(d.token){TOKEN=d.token;STORE.set('carp_token',TOKEN)}
    const who=q('who');if(who)who.textContent=ME.first_name+' '+ME.last_name+' — Koło PZW '+(ME.pzw_club||'');
    renderMyProfile();msg(password?'Hasło zmienione. Możesz korzystać z aplikacji.':'Dane profilu zapisane');
  }catch(e){msg(e.message,'bad')}
}
function meetingTimeText(c){
  const raw=String(c?.meeting_time||'').trim();
  if(!raw)return '06:00';
  const m=raw.match(/^(\d{2}):(\d{2})/);return m?(m[1]+':'+m[2]):raw;
}
async function renderPlayerRules(){
  const box=q('playerRulesContent');if(!box)return;
  box.innerHTML='<div class="card playerRulesCard"><p class="muted">Wczytuję regulamin ogólny…</p></div>';
  try{
    const d=await api('/api/general-rules');
    const text=String(d.rules||'').trim();
    if(ME?.role==='ADMIN'){
      box.innerHTML='<div class="card playerRulesCard generalRulesAdmin"><div class="playerRulesHead"><h2>Regulamin ogólny</h2><span>dla wszystkich zawodników</span></div><p class="small muted">Ten regulamin jest wspólny dla wszystkich zawodów. Harmonogram i zasady konkretnego wydarzenia wpisujesz przez „Edytuj” przy danych zawodach.</p><textarea id="generalRulesEditor" class="rulesEditor generalRulesEditor" placeholder="Wpisz regulamin ogólny obowiązujący na wszystkich zawodach…">'+esc(d.rules||'')+'</textarea><div class="inlineBtns"><button type="button" onclick="saveGeneralRules(event)">Zapisz regulamin ogólny</button></div></div>';
    }else{
      box.innerHTML='<div class="card playerRulesCard generalRulesPlayer"><div class="playerRulesHead"><h2>Regulamin ogólny</h2></div>'+(text?'<div class="playerRuleText generalRulesText">'+esc(d.rules).replace(/\n/g,'<br>')+'</div>':'<p class="muted">Regulamin ogólny nie został jeszcze opublikowany.</p>')+'</div>';
    }
  }catch(e){box.innerHTML='<div class="card bad danger-line">Nie udało się wczytać regulaminu ogólnego.</div>';msg(e.message,'bad')}
}
async function saveGeneralRules(ev){
  if(ev){ev.preventDefault();ev.stopPropagation()}
  if(ME?.role!=='ADMIN')return;
  const rules=String(q('generalRulesEditor')?.value||'');
  try{await api('/api/general-rules',{method:'PATCH',body:JSON.stringify({rules})});msg('Zapisano regulamin ogólny');await renderPlayerRules()}catch(e){msg(e.message,'bad')}
}
let PLAYER_HISTORY_YEAR='all';
function setPlayerHistoryYear(year){
  PLAYER_HISTORY_YEAR=String(year||'all');
  document.querySelectorAll('#playerHistoryContent .historyStartCard').forEach(card=>{
    card.classList.toggle('hidden',PLAYER_HISTORY_YEAR!=='all'&&card.dataset.year!==PLAYER_HISTORY_YEAR);
  });
  document.querySelectorAll('#playerHistoryContent .historySeasonBtn').forEach(btn=>{
    const active=btn.dataset.year===PLAYER_HISTORY_YEAR;btn.classList.toggle('active',active);btn.setAttribute('aria-pressed',String(active));
  });
  const visible=[...document.querySelectorAll('#playerHistoryContent .historyStartCard:not(.hidden)')].length,
    out=q('historySeasonCount');if(out)out.textContent='Widoczne starty: '+visible;
}
function renderPlayerHistory(rows){
  const box=q('playerHistoryContent');if(!box)return;
  rows=Array.isArray(rows)?rows:[];
  const historyDateValue=value=>{
    if(value instanceof Date)return value.getTime();
    const raw=String(value||'').trim();
    let m=raw.match(/^(\d{1,2})[./-](\d{1,2})[./-](\d{4})/);
    if(m)return Date.UTC(Number(m[3]),Number(m[2])-1,Number(m[1]));
    m=raw.match(/^(\d{4})-(\d{1,2})-(\d{1,2})/);
    if(m)return Date.UTC(Number(m[1]),Number(m[2])-1,Number(m[3]));
    const parsed=Date.parse(raw);return Number.isFinite(parsed)?parsed:0;
  };
  rows.sort((a,b)=>historyDateValue(b.competition_date)-historyDateValue(a.competition_date)||Number(b.competition_id||0)-Number(a.competition_id||0));
  if(!rows.length){box.innerHTML='<div class="card playerHistoryCard"><h2>Historia startów</h2><p class="muted">Brak zakończonych zawodów z zapisanymi wynikami.</p></div>';return}
  const years=[...new Set(rows.map(r=>String(r.competition_date||'').slice(0,4)).filter(y=>/^\d{4}$/.test(y)))].sort((a,b)=>b.localeCompare(a));
  if(years.length===1||(PLAYER_HISTORY_YEAR!=='all'&&!years.includes(PLAYER_HISTORY_YEAR)))PLAYER_HISTORY_YEAR='all';
  const starts=rows.length,podiums=rows.filter(r=>Number(r.general_rank)>0&&Number(r.general_rank)<=3).length;
  const best=Math.min(...rows.map(r=>Number(r.general_rank||9999)).filter(Number.isFinite));
  const total=rows.reduce((s,r)=>s+Number(r.total_weight||0),0);
  const biggest=Math.max(0,...rows.map(r=>Number(r.biggest_fish||0)));
  const stat=(label,value,cls='')=>'<div class="historyStat '+cls+'"><small>'+esc(label)+'</small><strong>'+value+'</strong></div>';
  const round=(r,n)=>{
    if(n===2&&Number(r.round_count)===1)return '';
    const place=placeText(r['t'+n+'_place']),size=Number(r['t'+n+'_sector_size']||0),
      stand=r['t'+n+'_stand'],sector=r['t'+n+'_sector']||'—',
      weight=Number(r['t'+n+'_weight']||0),bf=Number(r['t'+n+'_big_fish']||0);
    return '<div class="historyRound historyRound'+n+' historyCompactRound">'
      +'<div class="historyRoundTitle historyRoundTag">T'+n+'</div>'
      +'<div class="historyRoundMain"><div class="historyRoundPlace" aria-label="Miejsce '+esc(place)+' na '+size+' zawodników w sektorze"><b>'+esc(place)+'</b><span class="historyRoundSlash" aria-hidden="true">/</span><span>'+size+'</span></div>'
      +'<div class="historyRoundMeta">Sektor <b>'+esc(sector)+'</b> · stan. <b>'+esc(stand??'—')+'</b></div></div>'
      +'<div class="historyRoundMass"><div class="historyRoundWeight">'+fmtGram(weight)+' g</div>'
      +(bf>0?'<div class="historyRoundBF">BF <b>'+fmtGram(bf)+' g</b></div>':'')+'</div></div>';
  };
  const card=r=>{
    const year=String(r.competition_date||'').slice(0,4),
      sum=Number(r.t1_place||0)+Number(r.t2_place||0),
      rank=Number(r.general_rank||0),podium=rank>=1&&rank<=3?' historyPodium'+rank:'';
    return '<article class="historyStartCard historyCompactCard '+(PLAYER_HISTORY_YEAR!=='all'&&year!==PLAYER_HISTORY_YEAR?'hidden':'')+'" data-year="'+esc(year)+'">'
      +'<div class="historyStartHead"><div class="historyStartInfo"><h3>'+esc(r.fishery||r.title||'Zawody')+'</h3><span class="historyStartSubtitle">'+fmtDate(r.competition_date)+(r.title&&r.fishery?' · '+esc(r.title):'')+'</span></div>'
      +'<div class="historyGeneral'+podium+'"><small>GENERAL</small><strong>'+rank+'/'+Number(r.general_count||0)+'</strong></div></div>'
      +'<div class="historyRounds">'+round(r,1)+round(r,2)+'</div>'
      +'<div class="historyStartFoot"><div class="historySumPlaces"><small>SUMA MIEJSC</small><b>'+placeText(sum)+' pkt</b></div>'
      +'<div class="historySumWeight"><small>SUMA WAGI</small><b>'+fmtGram(r.total_weight)+' g</b></div>'
      +'<button type="button" class="historyResultsBtn" onclick="openHistoryCompetition('+Number(r.competition_id)+')">PEŁNE WYNIKI <span aria-hidden="true">›</span></button></div></article>';
  };
  const seasonButtons='<div class="historySeasonFilter" role="group" aria-label="Sezon">'
    +'<button type="button" class="historySeasonBtn '+(PLAYER_HISTORY_YEAR==='all'?'active':'')+'" data-year="all" aria-pressed="'+(PLAYER_HISTORY_YEAR==='all')+'" onclick="setPlayerHistoryYear(\'all\')">WSZYSTKIE</button>'
    +(years.length===1?'<span class="historySingleYear" aria-label="Sezon '+years[0]+'">'+years[0]+'</span>':
      years.map(y=>'<button type="button" class="historySeasonBtn '+(PLAYER_HISTORY_YEAR===y?'active':'')+'" data-year="'+y+'" aria-pressed="'+(PLAYER_HISTORY_YEAR===y)+'" onclick="setPlayerHistoryYear(\''+y+'\')">'+y+'</button>').join(''))
    +'<span id="historySeasonCount">Widoczne starty: '+rows.filter(r=>PLAYER_HISTORY_YEAR==='all'||String(r.competition_date||'').slice(0,4)===PLAYER_HISTORY_YEAR).length+'</span></div>';
  box.innerHTML='<section class="playerHistoryDashboard">'
    +'<div class="historyHero"><div class="historyHeroHead"><div><h2>Historia startów</h2><p>Twoje wyniki i statystyki zawodów.</p></div></div>'
    +'<div class="historyStats">'+stat('STARTY',starts)+stat('PODIUM',podiums,'podium')+stat('NAJLEPSZE',best<9999?best:'—','best')
    +stat('NAJWIĘKSZA RYBA',fmtGram(biggest)+' g','fish')+stat('ŁĄCZNA WAGA',fmtGram(total)+' g','weight')+'</div></div>'
    +seasonButtons+'<div class="historyStartList">'+rows.map(card).join('')+'</div></section>';
}
async function openHistoryCompetition(id){
  showTab('competitions');
  if(await openCompetition(Number(id),true))showPlayerMobilePanel('general');
}

async function loadPlayerHistory(){
  if(!ME||ME.role==='ADMIN')return;
  const box=q('playerHistoryContent');if(box)box.innerHTML='<div class="card"><p class="muted">Wczytuję historię startów…</p></div>';
  try{const d=await api('/api/me/history');renderPlayerHistory(d.history||[])}catch(e){if(box)box.innerHTML='<div class="card bad danger-line">Nie udało się wczytać historii startów.</div>';msg(e.message,'bad')}
}
function showTab(n){if(ME?.password_must_change&&n!=='profile'){msg('Ustaw nowe hasło w profilu, aby kontynuować.','bad');n='profile'}if(n!=='competitions')closePlayerSituationalMap();syncPlayerStickyBars();['competitions','rules','notifications','players','profile','history'].forEach(x=>{q('tab-'+x)?.classList.toggle('hidden',x!==n);q('btn-'+x)?.classList.toggle('active',x===n);q('btn-'+x)?.setAttribute('aria-selected',String(x===n))});if(n==='rules')renderPlayerRules();if(n==='notifications')loadNotifications();if(n==='players')loadPlayers();if(n==='profile')renderMyProfile();if(n==='history')loadPlayerHistory();recordAppNavigation();refreshPlayerDock()}
function competitionActionHtml(c,admin,mine,closed,cardMode=false){
  if(admin)return '<div class="inlineBtns adminCompetitionActions '+(cardMode?'competitionCardActions adminCompetitionCardActions':'')+'"><button type="button" class="adminOpenCompetitionBtn" onclick="openCompetitionPanel('+c.id+')"><span class="adminPanelIcon" aria-hidden="true">🎣</span><span>PANEL ZAWODÓW</span><span class="adminPanelArrow" aria-hidden="true">→</span></button><button type="button" class="secondary adminEditCompetitionBtn" onclick="openCompetitionEdit('+c.id+')" aria-label="Przygotowanie zawodów" title="Przygotowanie zawodów"><span class="adminEditGear" aria-hidden="true">⚙️</span><span class="adminEditText">PRZYGOTOWANIE</span></button>'+(playerCompetitionPast(c)?'<details class="adminArchiveDelete"><summary>Opcje archiwum</summary><button type="button" class="warn adminDeleteCompetitionBtn" onclick="deleteCompetition('+c.id+')">Usuń trwale</button></details>':'<button type="button" class="warn adminDeleteCompetitionBtn" onclick="deleteCompetition('+c.id+')"><span aria-hidden="true">🗑</span><span>USUŃ</span></button>')+'</div>';
  const leavePending=String(c.my_leave_request_status||'').toUpperCase()==='PENDING';
  const leaveButton=leavePending?'<button type="button" class="secondary leavePendingBtn" disabled>Prośba wysłana</button>':'<button type="button" class="warn" onclick="leaveComp('+c.id+')">Zrezygnuj</button>';
  return '<div class="inlineBtns competitionActions '+(cardMode?'competitionCardActions':'')+'"><button type="button" onclick="openCompetition('+c.id+')">LOSOWANIE / WYNIKI</button>'+(mine?leaveButton:'<button type="button" '+(closed?'disabled':'')+' onclick="joinComp('+c.id+')">Zapisz</button>')+'</div>';
}
function renderCompetitionMobileCard(c,admin){
  const mine=c.my_status==='ACTIVE'||c.my_status==='RESERVE',closed=c.status!=='OPEN'||c.signup_open===false,main=Number(c.active_count||0),reserve=Number(c.reserve_count||0),limit=Number(c.limit_places||0),stat=main+(limit?' / '+limit:'');
  const ended=admin&&playerCompetitionPast(c),status=ended?'ZAWODY ZAKOŃCZONE':statusName(c.status);
  if(admin){
    const stateClass=ended?'ended':String(c.status||'').toLowerCase(),dateInfo=playerCompetitionDateInfo(c);
    return '<article class="competitionMobileCard adminCompetitionMobileCard adminCompPremium '+stateClass+'">'
      +'<div class="adminCompHeadline"><b>'+esc(c.title)+'</b></div>'
      +'<div class="adminCompVenue"><span aria-hidden="true">📍</span><b>'+esc(c.fishery||'—')+'</b></div>'
      +'<div class="adminCompWhen"><span class="adminCompDate"><span aria-hidden="true">📅</span><b>'+esc(dateInfo.date)+'</b><em>'+esc(dateInfo.weekday||'')+'</em><span class="adminCompMeeting" aria-label="Zbiórka '+esc(meetingTimeText(c))+'"><span aria-hidden="true">⏰</span><b>'+esc(meetingTimeText(c))+'</b></span></span></div>'
      +'<div class="adminCompState '+stateClass+'">'+status+'</div>'
      +'<div class="adminCompSignup"><span class="adminCompSignupIcon" aria-hidden="true">👥</span><div><span class="adminCompSignupLabel">ZAPISY</span><strong>'+stat+'</strong>'+(reserve?'<em>REZERWA '+reserve+'</em>':'')+'</div></div>'
      +competitionActionHtml(c,true,false,closed,true)
      +'</article>';
  }
  const playerStat='<b>'+main+'</b>'+(limit?' / '+limit:'')+(reserve?' + rezerwa '+reserve:'');
  return '<article class="competitionMobileCard '+(mine?'mine':'')+'"><div class="competitionMobileTitle"><b>'+esc(c.title)+'</b><span>'+esc(c.fishery||'')+'</span></div><div class="competitionMobileMeta"><div><small>Data / zbiórka</small><strong>'+fmtDate(c.competition_date)+' · '+esc(meetingTimeText(c))+'</strong></div><div><small>Stan zapisów</small><strong>'+playerStat+'</strong></div><div><small>Status</small><span class="pill">'+status+'</span></div></div>'+competitionActionHtml(c,false,mine,closed,true)+'</article>';
}
function playerCompetitionMine(c){return c.my_status==='ACTIVE'||c.my_status==='RESERVE'}
function playerCompetitionDateKey(c){return dateInputValue(c?.competition_date)||''}
function playerCompetitionTodayKey(){const parts=new Intl.DateTimeFormat('en-CA',{timeZone:'Europe/Warsaw',year:'numeric',month:'2-digit',day:'2-digit'}).formatToParts(new Date());const val=t=>parts.find(p=>p.type===t).value;return val('year')+'-'+val('month')+'-'+val('day')}
function playerCompetitionPast(c){const k=playerCompetitionDateKey(c);return !!k&&k<playerCompetitionTodayKey()}
function playerCompetitionRegisteredUpcoming(c){return playerCompetitionMine(c)&&!playerCompetitionPast(c)}
function playerCompetitionMonthKey(c){const k=playerCompetitionDateKey(c);return k?k.slice(0,7):'no-date'}
function playerCompetitionMonthLabel(key){if(key==='no-date')return 'BEZ DATY';const m=String(key).match(/^(\d{4})-(\d{2})$/);if(!m)return String(key).toUpperCase();const d=new Date(Number(m[1]),Number(m[2])-1,1);return d.toLocaleDateString('pl-PL',{month:'long',year:'numeric'}).toUpperCase()}
function playerCompetitionDateInfo(c){
  const key=playerCompetitionDateKey(c);if(!key)return {date:'—',weekday:'BRAK DATY',countdown:''};
  const m=key.match(/^(\d{4})-(\d{2})-(\d{2})$/);if(!m)return {date:fmtDate(c.competition_date),weekday:'',countdown:''};
  const y=Number(m[1]),mo=Number(m[2])-1,d=Number(m[3]);
  const dt=new Date(y,mo,d,12,0,0);const now=new Date();
  const today=playerCompetitionTodayKey().split('-').map(Number);
  const todayUtc=Date.UTC(today[0],today[1]-1,today[2]),targetUtc=Date.UTC(y,mo,d);
  const days=Math.round((targetUtc-todayUtc)/86400000);
  const weekday=dt.toLocaleDateString('pl-PL',{weekday:'long'}).toUpperCase();
  let countdown='';if(days===0)countdown='DZISIAJ';else if(days===1)countdown='JUTRO';else if(days>1)countdown='START ZA '+days+' DNI';else countdown='ZAKOŃCZONE';
  return {date:dt.toLocaleDateString('pl-PL',{day:'2-digit',month:'2-digit',year:'numeric'}),weekday,countdown,days};
}
function playerCompetitionCountdownClass(x){const d=Number(x?.days);if(!Number.isFinite(d))return 'future';if(d<0)return 'past';if(d===0)return 'today';if(d===1)return 'tomorrow';if(d<=7)return 'soon';return 'future'}
function renderPlayerCompetitionMobileDate(c){const x=playerCompetitionDateInfo(c),cc=playerCompetitionCountdownClass(x);return '<div class="playerCompDateLine"><strong class="playerCompDate">'+esc(x.date)+'</strong><span class="playerCompWeekday">'+esc(x.weekday)+'</span></div><div class="playerCompSubLine"><span class="playerCompFishery">'+esc(c.fishery||'—')+'</span><span class="playerCompMeeting">⏰ '+esc(meetingTimeText(c))+'</span>'+(x.countdown?'<em class="playerCompCountdown '+cc+'">'+esc(x.countdown)+'</em>':'')+'</div>'}
function renderPlayerCompetitionDesktopDate(c){const x=playerCompetitionDateInfo(c),cc=playerCompetitionCountdownClass(x);return '<div class="playerCompDesktopDateBox"><div class="playerCompDesktopDateTop"><strong class="playerCompDate">'+esc(x.date)+'</strong><b class="playerCompWeekday">'+esc(x.weekday)+'</b></div><span class="playerCompMeeting">⏰ Zbiórka '+esc(meetingTimeText(c))+'</span>'+(x.countdown?'<span class="playerCompCountdown '+cc+'">'+esc(x.countdown)+'</span>':'')+'</div>'}
function playerCompetitionNo(c){
  const all=Array.isArray(PLAYER_COMPETITIONS_CACHE)?PLAYER_COMPETITIONS_CACHE:[];
  const ordered=[...all].sort((a,b)=>Number(a.id)-Number(b.id));
  const idx=ordered.findIndex(x=>Number(x.id)===Number(c.id));
  return '#'+String(idx>=0?idx+1:1).padStart(2,'0');
}
function playerCompetitionStatus(c){const main=Number(c.active_count||0),limit=Number(c.limit_places||0);if(playerCompetitionPast(c))return {label:'ZAKOŃCZONE',cls:'done'};if(c.my_invitation_status==='DECLINED'&&c.status==='PRIVATE')return {label:'ODRZUCONO ZAPROSZENIE',cls:'private'};if(!['OPEN','PRIVATE'].includes(c.status)||c.signup_open===false)return {label:'ZAPISY ZAKOŃCZONE',cls:'closed'};if(limit&&main>=limit)return {label:'PEŁNE',cls:'full'};return c.status==='PRIVATE'?{label:'NA ZAPROSZENIE',cls:'private'}:{label:'ZAWODY OTWARTE',cls:'open'}}
function playerCompetitionCountStat(c){const main=Number(c.active_count||0),reserve=Number(c.reserve_count||0),limit=Number(c.limit_places||0);return main+(limit?'/'+limit:'')+(reserve?' +R'+reserve:'')}
function playerCompetitionCountHtml(c){const main=Number(c.active_count||0),reserve=Number(c.reserve_count||0),limit=Number(c.limit_places||0);return '<span class="playerCompCountBadge"><small>ZAPISANI</small><b>'+main+(limit?'/'+limit:'')+'</b></span>'+(reserve?'<span class="playerCompReserveBadge">R: '+reserve+'</span>':'')}
function playerCompetitionMineLabel(c){if(c.my_status==='RESERVE')return '✓ REZERWA';if(c.my_status==='ACTIVE')return '✓ ZAPISANY';return ''}
function playerPresenceConfirmWindow(c){
  if(String(c?.my_status||'')!=='ACTIVE')return false;
  const x=playerCompetitionDateInfo(c),days=Number(x?.days);
  return Number.isFinite(days)&&days>=0&&days<=3;
}
function renderPlayerPresenceConfirm(c){
  if(!playerPresenceConfirmWindow(c))return '';
  if(c.my_confirmed===true||String(c.my_confirmed).toLowerCase()==='true')return '<span class="playerPresenceConfirm confirmed">✓ OBECNOŚĆ POTWIERDZONA</span>';
  return '<button type="button" class="playerPresenceConfirm pending" onclick="confirmPlayerPresence('+Number(c.id)+',this,event)">POTWIERDŹ OBECNOŚĆ</button>';
}
function renderPlayerMineStack(c,mine){if(!mine)return '';const pending=playerPresenceConfirmWindow(c)&&!(c.my_confirmed===true||String(c.my_confirmed).toLowerCase()==='true');const presence=pending?'<span class="playerPresenceConfirm pending playerPresenceHint">⚠ POTWIERDŹ OBECNOŚĆ</span>':(playerPresenceConfirmWindow(c)?'<span class="playerPresenceConfirm confirmed">✓ OBECNOŚĆ POTWIERDZONA</span>':'');return '<div class="playerCompMineStack"><span class="playerCompMineBadge">'+mine+'</span>'+presence+'</div>'}
async function confirmPlayerPresence(id,el,ev){
  if(ev){ev.preventDefault();ev.stopPropagation()}
  try{
    if(el){el.disabled=true;el.textContent='Potwierdzam...'}
    const out=await api('/api/competitions/'+Number(id)+'/confirm-presence',{method:'POST',body:'{}'});
    const c=(PLAYER_COMPETITIONS_CACHE||[]).find(x=>Number(x.id)===Number(id));if(c)c.my_confirmed=true;
    if(out?.attention)applyPlayerAttention(out.attention,false);else await refreshPlayerAttention(false);
    renderPlayerCompetitionList();
    loadNotifications().catch(()=>{});
    msg('Obecność potwierdzona');
  }catch(e){msg(e.message,'bad');if(el){el.disabled=false;el.textContent='POTWIERDŹ OBECNOŚĆ'}}
}
async function openPlayerCompetitionList(id,ev){
  if(ev){ev.preventDefault();ev.stopPropagation()}
  if(!await openCompetition(id))return;
  if(Number(CURRENT_DETAIL?.competition?.id)!==Number(id)||!playerEarlyListAvailable(CURRENT_DETAIL.competition))return;
  showPlayerMobilePanel('list');
}
function filterPlayerCompetitions(arr,filter,applyMonth=true){
  let out=(arr||[]).filter(c=>filter==='registered'?playerCompetitionRegisteredUpcoming(c):filter==='completed'?playerCompetitionPast(c):!playerCompetitionPast(c));
  if(applyMonth&&PLAYER_COMP_MONTH!=='all')out=out.filter(c=>playerCompetitionMonthKey(c)===PLAYER_COMP_MONTH);
  out.sort((a,b)=>{const ak=playerCompetitionDateKey(a)||'9999-99-99',bk=playerCompetitionDateKey(b)||'9999-99-99';if(filter==='completed')return bk.localeCompare(ak)||Number(b.id)-Number(a.id);return ak.localeCompare(bk)||Number(a.id)-Number(b.id)});
  return out;
}
function setPlayerCompetitionFilter(filter){if(!['upcoming','registered','completed'].includes(filter))return;PLAYER_COMP_FILTER=filter;PLAYER_COMP_MONTH='all';renderPlayerCompetitionList();requestAnimationFrame(()=>{const el=[...document.querySelectorAll('.playerFilteredResults')].find(x=>x.getClientRects().length);el?.scrollIntoView({behavior:'smooth',block:'start'})})}
function setPlayerCompetitionMonth(value){PLAYER_COMP_MONTH=String(value||'all');renderPlayerCompetitionList()}
function renderPlayerCompetitionFilters(arr){
  const upcoming=(arr||[]).filter(c=>!playerCompetitionPast(c)).length,registered=(arr||[]).filter(playerCompetitionRegisteredUpcoming).length,completed=(arr||[]).filter(playerCompetitionPast).length;
  const base=filterPlayerCompetitions(arr,PLAYER_COMP_FILTER,false),months=[...new Set(base.map(playerCompetitionMonthKey))];
  months.sort((a,b)=>PLAYER_COMP_FILTER==='completed'?b.localeCompare(a):a.localeCompare(b));
  if(PLAYER_COMP_MONTH!=='all'&&!months.includes(PLAYER_COMP_MONTH))PLAYER_COMP_MONTH='all';
  const f=(key,label,count)=>'<button type="button" class="playerCompFilter '+(PLAYER_COMP_FILTER===key?'active':'')+'" aria-label="'+label+' '+count+'" onclick="setPlayerCompetitionFilter(\''+key+'\')"><span class="playerFilterFull">'+label+'</span><span class="playerFilterShort" aria-hidden="true">'+(key==='upcoming'?'NADCHODZ.':label)+'</span><b>'+count+'</b></button>';
  const opts=['<option value="all">Wszystkie miesiące</option>'].concat(months.map(m=>'<option value="'+esc(m)+'" '+(PLAYER_COMP_MONTH===m?'selected':'')+'>'+esc(playerCompetitionMonthLabel(m))+'</option>')).join('');
  return '<div class="playerCompetitionOrganizer"><div class="playerCompFilters">'+f('upcoming','NADCHODZĄCE',upcoming)+f('registered','ZAPISANE',registered)+f('completed','HISTORIA',completed)+'</div><select class="playerCompMonthSelect" onchange="setPlayerCompetitionMonth(this.value)">'+opts+'</select></div>';
}
function renderPlayerCompetitionCompactActions(c){
  const mine=playerCompetitionMine(c),id=Number(c.id),confirmed=c.my_confirmed===true||String(c.my_confirmed).toLowerCase()==='true';
  const pending=mine&&playerPresenceConfirmWindow(c)&&!confirmed;
  const canJoin=!mine&&['OPEN','PRIVATE'].includes(c.status)&&c.signup_open!==false&&!playerCompetitionPast(c);
  const leavePending=String(c.my_leave_request_status||'').toUpperCase()==='PENDING';
  const leave=leavePending?'<span class="player181Confirmed player181LeaveSent">PROŚBA WYSŁANA</span>':'<button type="button" class="player181Small player181Leave" onclick="leaveComp('+id+')">ZREZYGNUJ</button>';
  const secondary=pending?'<button type="button" class="player181Small player181Open" onclick="openCompetition('+id+')">LOSOWANIE / WYNIKI</button>'+leave:
    canJoin?'<button type="button" class="player181Small player181Open" onclick="openCompetition('+id+')">LOSOWANIE / WYNIKI</button>':
    mine?(confirmed?'<span class="player181Confirmed">✓ OBECNOŚĆ POTWIERDZONA</span>':'')+(playerCompetitionPast(c)?'':leave):'';
  const attention=playerAttentionPrimary(c),news=(!pending&&!canJoin&&attention&&attention.kind!=='PRESENCE_CONFIRM')?'<span class="player181News">★ '+esc(attention.label||'NOWOŚĆ')+'</span>':'';
  return '<div class="player181Actions">'+news+playerPrimaryButton(c)+(secondary?'<div class="player181Secondary">'+secondary+'</div>':'')+'</div>';
}
function renderPlayerCompetitionMobileItem(c){
  const st=playerCompetitionStatus(c),mine=playerCompetitionMineLabel(c),x=playerCompetitionDateInfo(c),cc=playerCompetitionCountdownClass(x);
  const main=Number(c.active_count||0),reserve=Number(c.reserve_count||0),limit=Number(c.limit_places||0),countText=main+(limit?'/'+limit:'');
  const listOpen=playerEarlyListAvailable(c);
  const roster=listOpen?'<button type="button" class="player181List" data-competition-id="'+Number(c.id)+'" aria-label="Lista zawodników: '+esc(c.title)+' — '+countText+'" onclick="openPlayerCompetitionList('+Number(c.id)+',event)"><span>LISTA</span><b>'+countText+'</b>'+(reserve?'<em>+R'+reserve+'</em>':'')+'</button>':'<span class="player181Count"><small>ZAPISANI</small><b>'+countText+'</b>'+(reserve?'<em>+ R:'+reserve+'</em>':'')+'</span>';
  return '<article class="playerCompCompactCard playerCompCardV181 '+(mine?'mine':'')+'">'
    +'<div class="player181Header"><span class="player181No">'+playerCompetitionNo(c)+'</span><div class="player181Identity"><div class="player181Title"><b>'+esc(c.title)+'</b>'+playerCompetitionAttentionBadge(c)+'</div><span>'+esc(c.fishery||'—')+'</span></div><span class="player181Hour"><small>ZBIÓRKA</small><strong>'+esc(meetingTimeText(c))+'</strong></span></div>'
    +'<div class="player181Date"><strong>'+esc(x.date)+'</strong><span class="player181Weekday">'+esc(x.weekday)+'</span>'+(mine?'<span class="player181Joined">'+esc(mine)+'</span>':'<span class="player181Status '+st.cls+'">'+esc(st.label)+'</span>')+'</div>'
    +'<div class="player181Meta">'+(x.countdown?'<span class="player181Countdown '+cc+'">'+esc(x.countdown)+'</span>':'')+roster+'</div>'
    +renderPlayerCompetitionCompactActions(c)
    +'</article>';
}
function renderPlayerCompetitionDesktopItem(c){return renderPlayerCompetitionMobileItem(c)}
function renderPlayerCompetitionGroups(arr,mode){
  if(!arr.length)return '<div class="playerCompEmpty">Brak zawodów w tej kategorii.</div>';
  const groups=[];for(const c of arr){const key=playerCompetitionMonthKey(c);let g=groups.find(x=>x.key===key);if(!g){g={key,items:[]};groups.push(g)}g.items.push(c)}
  return '<div class="playerCompGroups '+(mode==='desktop'?'desktop':'mobile')+'">'+groups.map((g,i)=>{const autoOpen=true;const items=g.items.map(c=>mode==='desktop'?renderPlayerCompetitionDesktopItem(c):renderPlayerCompetitionMobileItem(c)).join('');return '<details class="playerCompMonthGroup" '+(autoOpen?'open':'')+'><summary><span>'+esc(playerCompetitionMonthLabel(g.key))+'</span><b>'+g.items.length+'</b></summary><div class="playerCompMonthBody">'+items+'</div></details>'}).join('')+'</div>';
}
function getPlayerNearestThree(arr){
  return (arr||[]).filter(c=>!playerCompetitionPast(c)).sort((a,b)=>{const ak=playerCompetitionDateKey(a)||'9999-99-99',bk=playerCompetitionDateKey(b)||'9999-99-99';return ak.localeCompare(bk)||Number(a.id)-Number(b.id)}).slice(0,3);
}
function renderPlayerNearestThree(arr,mode){
  const nearest=getPlayerNearestThree(arr);
  if(!nearest.length)return '<div class="playerCompEmpty">Brak nadchodzących zawodów.</div>';
  const items=nearest.map(c=>mode==='desktop'?renderPlayerCompetitionDesktopItem(c):renderPlayerCompetitionMobileItem(c)).join('');
  return '<section class="playerNearestThree '+(mode==='desktop'?'desktop':'mobile')+'"><div class="playerNearestThreeHead"><b>NAJBLIŻSZE 3 ZAWODY</b><span>Według daty</span></div><div class="playerNearestThreeBody">'+items+'</div></section>';
}
function renderPlayerMyUpcoming(arr,mode){
  const mine=(arr||[]).filter(playerCompetitionRegisteredUpcoming).sort((a,b)=>(playerCompetitionDateKey(a)||'').localeCompare(playerCompetitionDateKey(b)||''));
  if(!mine.length)return '';
  return '<details class="playerMyUpcoming" onclick="event.preventDefault();setPlayerCompetitionFilter(\'registered\')"><summary><span>MOJE NADCHODZĄCE STARTY</span><b>'+mine.length+'</b></summary></details>';
}
function renderPlayerCompetitionList(){
  const box=q('competitionsList');if(!box)return;
  const arr=PLAYER_COMPETITIONS_CACHE||[],nearest=getPlayerNearestThree(arr);
  const nearestIds=new Set(nearest.map(c=>Number(c.id)));
  const filtersHtml=renderPlayerCompetitionFilters(arr);
  const filtered=filterPlayerCompetitions(arr,PLAYER_COMP_FILTER,true);
  const remaining=PLAYER_COMP_FILTER==='upcoming'?filtered.filter(c=>!nearestIds.has(Number(c.id))):filtered;
  const defaultUpcoming=PLAYER_COMP_FILTER==='upcoming'&&PLAYER_COMP_MONTH==='all';
  const filteredView=mode=>remaining.length
    ?(defaultUpcoming?'<details class="playerMoreUpcoming"><summary>POZOSTAŁE NADCHODZĄCE <b>'+remaining.length+'</b></summary>'+renderPlayerCompetitionGroups(remaining,mode)+'</details>':renderPlayerCompetitionGroups(remaining,mode))
    :defaultUpcoming&&nearest.length?''
    :'<div class="playerCompEmpty">'+(defaultUpcoming?'Brak nadchodzących zawodów.':PLAYER_COMP_FILTER==='registered'?'Nie masz zapisanych nadchodzących zawodów.':'Brak zawodów w wybranym filtrze.')+'</div>';
  // A history or saved-start filter must not waste the first screen on unrelated upcoming events.
  // When there are no upcoming events, the short notice lives ONLY in the selected filter.
  // V254: do not render the same competition twice. "ZAPISANE" is the single place
  // for the player's own upcoming starts; the default view keeps only the nearest cards.
  const view=mode=>filtersHtml+
    (PLAYER_COMP_FILTER==='upcoming'&&nearest.length?renderPlayerNearestThree(arr,mode):'')+
    filteredView(mode);
  box.innerHTML='<div class="playerCompetitionDesktopOnly">'+view('desktop')+'</div>'+
    '<div class="playerCompetitionMobileOnly">'+view('mobile')+'</div>';
}
let ADMIN_COMPETITIONS_CACHE=[];
function renderAdminCompetitionList(arr){
  const admin=true;
  let desktop='<div class="competitionDesktopList tablewrap"><table><thead><tr><th>Zawody</th><th>Data</th><th>Stan zapisów</th><th>Status</th><th>Akcja</th></tr></thead><tbody>';
  desktop+=arr.map(c=>{const mine=playerCompetitionMine(c);const closed=c.status!=='OPEN'||c.signup_open===false;const main=Number(c.active_count||0), reserve=Number(c.reserve_count||0), limit=Number(c.limit_places||0);const stat='<b>'+main+'</b>'+(limit?' / '+limit:'')+(reserve?' + rezerwa '+reserve:'');return '<tr class="'+(mine?'mine':'')+'"><td><b>'+esc(c.title)+'</b><br><span class="muted small">'+esc(c.fishery||'')+'</span></td><td class="nowrap">'+fmtDate(c.competition_date)+'<br><span class="small muted">Zbiórka '+esc(meetingTimeText(c))+'</span></td><td class="nowrap">'+stat+'</td><td><span class="pill">'+(playerCompetitionPast(c)?'ZAWODY ZAKOŃCZONE':statusName(c.status))+'</span></td><td>'+competitionActionHtml(c,admin,mine,closed,false)+'</td></tr>'}).join('');
  desktop+='</tbody></table></div>';
  const mobile='<div class="competitionMobileList">'+arr.map(c=>renderCompetitionMobileCard(c,admin)).join('')+'</div>';
  return desktop+mobile;
}
async function loadCompetitions(){
  if(ME?.role==='JUDGE')return judgeLoadCompetitions();
  const d=await api('/api/competitions'); const arr=d.competitions||[]; const admin=ME&&ME.role==='ADMIN'; let html='';
  if(admin){
    ADMIN_COMPETITIONS_CACHE=arr;
    const current=arr.filter(c=>!playerCompetitionPast(c)),archived=arr.filter(playerCompetitionPast);
    const archiveOpen=q('adminCompetitionArchive')?.open;
    q('competitionsList').innerHTML='<div style="padding:8px"><button type="button" onclick="openHistoricalImport()">IMPORT WYNIKÓW</button></div>'+(current.length?renderAdminCompetitionList(current):'<p class="muted">Brak bieżących zawodów.</p>')+'<details id="adminCompetitionArchive" class="adminCompetitionArchive" '+(archiveOpen?'open':'')+'><summary><b>ARCHIWUM</b><span>'+archived.length+' zakończonych zawodów</span></summary><div class="adminArchiveBody"><p class="small muted">Zakończone zawody — panele i wyniki pozostają dostępne.</p>'+(archived.length?renderAdminCompetitionList(archived):'<p class="muted">Archiwum jest puste.</p>')+'</div></details>';return;
  }
  PLAYER_COMPETITIONS_CACHE=arr;
  await refreshPlayerAttention(false);
  renderPlayerCompetitionList();refreshPlayerDock();
  if(q('tab-rules')&&!q('tab-rules').classList.contains('hidden'))renderPlayerRules();
}
async function createCompetition(ev){if(CREATING_COMPETITION)return;CREATING_COMPETITION=true;const btn=ev?.target;if(btn){btn.disabled=true;btn.textContent='Tworzę...'}try{const limit=q('cLimit').value.trim();if(!limit)throw new Error('Podaj liczbę osób');await api('/api/competitions',{method:'POST',body:JSON.stringify({title:q('cTitle')?.value||'Method Feeder',fishery:q('cFishery').value,competitionDate:q('cDate').value,meetingTime:q('cMeetingTime')?.value||'06:00',limitPlaces:limit,notes:q('cNotes').value,regulations:q('cRegulations')?.value||'',presenceReminderNote:q('cPresenceReminderNote')?.value||'',status:q('cStatus')?.value||'OPEN',roundCount:Number(document.querySelector('input[name="cRoundCount"]:checked')?.value||2)})});['cFishery','cDate','cLimit','cNotes','cRegulations','cPresenceReminderNote'].forEach(id=>{const el=q(id);if(el)el.value=''});if(q('cMeetingTime'))q('cMeetingTime').value='06:00';if(q('cTitle'))q('cTitle').value='Method Feeder';await loadCompetitions();await loadNotifications();q('adminCreate').open=false;msg('Utworzono zawody')}catch(e){msg(e.message,'bad')}finally{CREATING_COMPETITION=false;if(btn){btn.disabled=false;btn.textContent='Utwórz zawody'}}}
let APP_CONFIRM_CLEANUP=null;
function closeAppConfirmModal(result={confirmed:false,value:''}){
  if(APP_CONFIRM_CLEANUP){const fn=APP_CONFIRM_CLEANUP;APP_CONFIRM_CLEANUP=null;fn(result)}
}
function appConfirmModal({title='POTWIERDŹ OPERACJĘ',subject='',message='',confirmLabel='POTWIERDŹ',requireText='',tone='info',icon='✓'}={}){
  closeAppConfirmModal({confirmed:false,value:''});
  return new Promise(resolve=>{
    const overlay=document.createElement('div');
    overlay.className='appConfirmOverlay appConfirmTone-'+esc(tone);
    overlay.setAttribute('role','presentation');
    const needsText=!!String(requireText||'');
    overlay.innerHTML='<section class="appConfirmModal" role="dialog" aria-modal="true" aria-labelledby="appConfirmTitle">'
      +'<div class="appConfirmIcon" aria-hidden="true">'+esc(icon)+'</div>'
      +'<h2 id="appConfirmTitle">'+esc(title)+'</h2>'
      +(subject?'<div class="appConfirmSubject">'+esc(subject)+'</div>':'')
      +(message?'<p class="appConfirmMessage">'+esc(message)+'</p>':'')
      +(needsText?'<div class="appConfirmVerify"><label>Wpisz dokładną nazwę zawodów, aby potwierdzić:</label><div class="appConfirmRequired">'+esc(requireText)+'</div><input id="appConfirmInput" autocomplete="off" autocapitalize="off" spellcheck="false"></div>':'')
      +'<div class="appConfirmActions"><button type="button" class="secondary appConfirmCancel">ANULUJ</button><button type="button" class="warn appConfirmAccept" '+(needsText?'disabled':'')+'>'+esc(confirmLabel)+'</button></div>'
      +'</section>';
    document.body.appendChild(overlay);
    document.body.classList.add('appConfirmOpen');
    const input=overlay.querySelector('#appConfirmInput'),accept=overlay.querySelector('.appConfirmAccept'),cancel=overlay.querySelector('.appConfirmCancel');
    const cleanup=result=>{
      document.removeEventListener('keydown',onKey);
      overlay.remove();
      document.body.classList.remove('appConfirmOpen');
      resolve(result);
    };
    APP_CONFIRM_CLEANUP=cleanup;
    const onKey=ev=>{if(ev.key==='Escape'){ev.preventDefault();closeAppConfirmModal({confirmed:false,value:''})}};
    document.addEventListener('keydown',onKey);
    cancel.onclick=()=>closeAppConfirmModal({confirmed:false,value:''});
    accept.onclick=()=>closeAppConfirmModal({confirmed:true,value:input?.value||''});
    overlay.addEventListener('click',ev=>{if(ev.target===overlay)closeAppConfirmModal({confirmed:false,value:''})});
    if(input){
      const sync=()=>{accept.disabled=input.value.trim()!==String(requireText).trim()};
      input.addEventListener('input',sync);sync();setTimeout(()=>input.focus(),30);
    }else setTimeout(()=>cancel.focus(),30);
  });
}
async function appConfirmLegacy(message){
  const text=String(message||'').trim();
  const lower=text.toLocaleLowerCase('pl-PL');
  let tone='info',icon='✓',title='POTWIERDŹ OPERACJĘ',confirmLabel='POTWIERDŹ';
  if(/sms.*wysłan|został wysłan/.test(lower)){
    tone='success';icon='✉️';title='SMS WYSŁANY?';confirmLabel='TAK, ZAMKNIJ';
  }else if(/usun|wyczy|zarchiw|wypisa|wyłączyć|zastąpi|reset|całe losowanie|wyniki t1 i t2/.test(lower)){
    tone='danger';icon='⚠️';title='POTWIERDŹ USUNIĘCIE';confirmLabel='POTWIERDŹ';
  }else if(/opublik|wysłać|powiadom|zaproszenie|gratulacje|udostępnić/.test(lower)){
    tone='success';icon='📣';title='WYSŁAĆ / OPUBLIKOWAĆ?';confirmLabel='TAK, WYKONAJ';
  }else if(/losowanie|przenieść|przywrócić|wygenerować/.test(lower)){
    tone='warning';icon='⚙️';title='POTWIERDŹ ZMIANĘ';confirmLabel='WYKONAJ';
  }else if(/prośb|odrzucić/.test(lower)){
    tone='warning';icon='❓';title='POTWIERDŹ DECYZJĘ';confirmLabel='POTWIERDŹ';
  }
  const lines=text.split(/\n+/).map(x=>x.trim()).filter(Boolean);
  const first=lines.shift()||title;
  const body=lines.length?lines.join('\n'):first;
  const useFirstAsTitle=first.length<=72&&/[?!.]$/.test(first);
  return (await appConfirmModal({
    title:useFirstAsTitle?first.replace(/[.]+$/,''):title,
    message:useFirstAsTitle?(lines.join('\n')||'Czy na pewno chcesz wykonać tę operację?'):text,
    confirmLabel,tone,icon
  })).confirmed;
}
window.appConfirmLegacy=appConfirmLegacy;
async function deleteCompetition(id){
  try{
    const c=ADMIN_COMPETITIONS_CACHE.find(c=>Number(c.id)===Number(id));
    const archived=!!(c&&playerCompetitionPast(c));
    const title=c?.title||'Te zawody';
    const answer=await appConfirmModal({
      title:archived?'USUNĄĆ TRWALE Z ARCHIWUM?':'USUNĄĆ ZAWODY?',
      subject:title,
      message:archived?'Usunięte zostaną zawody, wyniki i historia tego startu. Tej operacji nie można cofnąć.':'Usunięte zostaną zawody i powiązane dane. Tej operacji nie można cofnąć.',
      confirmLabel:archived?'USUŃ TRWALE':'USUŃ',
      requireText:archived?title:''
    });
    if(!answer.confirmed)return;
    const confirmTitle=archived?answer.value.trim():'';
    await api('/api/competitions/'+id,{method:'DELETE',body:JSON.stringify({confirmTitle})});
    q('competitionDetail')?.classList.add('hidden');recordAppNavigation(0);msg('Usunięto zawody');
    await loadCompetitions();await loadNotifications();
  }catch(e){msg(e.message,'bad')}
}
async function joinComp(id){try{await api('/api/competitions/'+id+'/join',{method:'POST',body:'{}'});msg('Zapisano na zawody');await loadCompetitions();await loadNotifications();if(CURRENT_DETAIL?.competition?.id==id)await refreshCompetitionKeepScroll(id)}catch(e){msg(e.message,'bad')}}
async function declineCompetitionInvitation(id){try{await api('/api/competitions/'+Number(id)+'/invitation/decline',{method:'POST',body:'{}'});msg('Zaproszenie odrzucone. Nadal możesz zobaczyć te zawody.');await loadNotifications();await loadCompetitions();if(CURRENT_DETAIL?.competition?.id==id)await refreshCompetitionKeepScroll(id)}catch(e){msg(e.message,'bad')}}
async function openInvitationCompetition(id,notificationId){try{showTab('competitions');if(!await openCompetition(Number(id)))return;if(notificationId)await api('/api/notifications/'+Number(notificationId)+'/read',{method:'POST',body:'{}'});await loadNotifications()}catch(e){msg(e.message,'bad')}}
async function leaveComp(id){try{if(!await appConfirmLegacy('Wysłać do administratora prośbę o wypisanie z tych zawodów?'))return;await api('/api/competitions/'+id+'/leave',{method:'POST',body:'{}'});msg('Prośba o wypisanie została wysłana do administratora');await loadCompetitions();await loadNotifications();if(CURRENT_DETAIL?.competition?.id==id)await refreshCompetitionKeepScroll(id)}catch(e){msg(e.message,'bad')}}
async function openCompetition(id,preserve=false){
  if(ME?.role==='JUDGE')return judgeOpenCompetition(id);
  try{
    const d=await api('/api/competitions/'+id);
    CURRENT_DETAIL=d;
    if(!preserve&&ME?.role!=='ADMIN')PLAYER_MOBILE_PANEL='draw1';
    renderDetail();
    const detail=q('competitionDetail');
    detail.classList.remove('hidden');
    refreshPlayerDock();recordAppNavigation();
    if(!preserve){
      if(ME?.role==='ADMIN')detail.scrollIntoView({behavior:'smooth',block:'start'});
      else focusPlayerNavOnOpen();
    }
    return true;
  }catch(e){msg(e.message,'bad');return false}
}
async function openCompetitionPanel(id){
  if(ME?.role!=='ADMIN')return openCompetition(id);
  ADMIN_COMPETITION_VIEW='panel';
  ACTIVE_ADMIN_ZONE='roster';
  return openCompetition(id,false);
}
async function openCompetitionEdit(id){
  if(ME?.role!=='ADMIN')return openCompetition(id);
  ADMIN_COMPETITION_VIEW='edit';
  window.__lowcyAdminEventOpen=Number(id);
  const ok=await openCompetition(id,true);
  if(ok)setTimeout(()=>{const box=document.querySelector('.adminPreparationView');if(box)box.scrollIntoView({behavior:'smooth',block:'start'});const first=q('dTitle');if(first)first.focus({preventScroll:true})},80);
  return ok;
}
function myDraw(round){return (CURRENT_DETAIL.draws||[]).find(d=>Number(d.user_id)===Number(ME.id)&&Number(d.round)===round)}
function resMap(round){const m={};(CURRENT_DETAIL.results||[]).forEach(r=>{if(Number(r.round)===round)m[Number(r.user_id)]=r});return m}
function resultItems(round,userId,kind){return (CURRENT_DETAIL.resultItems||[]).filter(x=>Number(x.round)===Number(round)&&Number(x.user_id)===Number(userId)&&(!kind||String(x.kind)===kind))}
function drawMap(round){const m={};(CURRENT_DETAIL.draws||[]).forEach(r=>{if(Number(r.round)===round)m[Number(r.user_id)]=r});return m}
function renderDetail(){
  if(ME?.role==='JUDGE'){renderJudgeWork();return}
  const d=CURRENT_DETAIL;const c=d.competition;const admin=ME.role==='ADMIN';const confirmed=(d.activeEntries||[]).filter(e=>e.confirmed===true||String(e.confirmed).toLowerCase()==='true').length;let html='<div class="card competitionDetailHead '+(admin?'adminDetailHead':'playerDetailHead')+'"><h2 class="competitionDetailTitle">'+esc(c.title)+'</h2><div class="competitionDetailActions"><button type="button" class="secondary" onclick="closeCompetitionDetail()">ZAMKNIJ</button><button type="button" onclick="openCompetition('+c.id+')">↻ ODŚWIEŻ</button></div><div class="competitionDetailInfoGrid"><span class="detailInfoCell">📅 <b>'+fmtDate(c.competition_date)+'</b></span><span class="detailInfoCell">📍 <b>'+esc(c.fishery||'—')+'</b></span><span class="detailInfoCell detailMeeting">⏰ ZBIÓRKA <b>'+esc(meetingTimeText(c))+'</b></span>'+(admin?'<span class="detailInfoCell">👥 <b>'+Number(d.rosterCounts?.active_count||0)+'</b> + R'+Number(d.rosterCounts?.reserve_count||0)+'</span>':'')+'</div>'+(admin?'<div class="competitionConfirmedStatus">✓ '+confirmed+' POTWIERDZONYCH</div>':'')+'</div>';
  SECTOR_MANUAL_DRAFT=undefined;
  if(admin) html+=(ADMIN_COMPETITION_VIEW==='edit'?renderAdminPreparation(d):renderAdminDetail(d)); else html+=renderPlayerDetail(d);
  q('competitionDetail').innerHTML=html;
  refreshPlayerDock();
  if(admin&&ADMIN_COMPETITION_VIEW==='panel')setTimeout(applyAdminRosterFilter,0);
  syncStickyNavOffset();
  setTimeout(syncFixedAdminNav,0);
  setTimeout(syncPlayerStickyBars,0);
  if(admin&&ADMIN_COMPETITION_VIEW==='panel'&&ACTIVE_ADMIN_ZONE==='draw') setTimeout(()=>setupStructureAuto(c.id),0);
  setTimeout(()=>renderPushStatus(),0);
  if(!admin)startPlayerResultPolling();
}
function rosterCounts(d){const c=d.rosterCounts||{};return {main:Number(c.active_count||0),reserve:Number(c.reserve_count||0),cancel:Number(c.cancelled_count||0),limit:Number(d.competition.limit_places||0),draw:Number((d.activeEntries||[]).length),stands:Number(d.competition.bank1_count||0)+Number(d.competition.bank2_count||0)}}
function statusLabel(s){return s==='ACTIVE'?'Lista główna':s==='RESERVE'?'Rezerwa':s==='CANCELLED'?'Wypisany':esc(s||'')}
function renderCountPanelInner(d){const x=rosterCounts(d);const off=disabledStandList(d.competition).length,available=x.stands-off;const over=x.limit&&x.main>x.limit;const bad=x.stands&&available!==x.draw;return '<h2>Kontrola stanu zawodników</h2><div class="grid4"><div><span class="muted small">Lista główna</span><br><b style="font-size:24px">'+x.main+'</b>'+(x.limit?' / '+x.limit:'')+'</div><div><span class="muted small">Rezerwa</span><br><b style="font-size:24px">'+x.reserve+'</b></div><div><span class="muted small">Do losowania</span><br><b style="font-size:24px">'+x.draw+'</b></div><div><span class="muted small">'+(off?'Dostępne / fizyczne':'Stanowiska w strukturze')+'</span><br><b style="font-size:24px">'+(off?(available+' / '+x.stands):x.stands)+'</b></div></div>'+(over?'<p class="bad">Lista główna jest powyżej limitu — decyzja admina. Losowanie obejmie wszystkich z listy głównej.</p>':'')+(bad?'<p class="bad">Liczba dostępnych stanowisk nie zgadza się z listą główną. Popraw fizyczną mapę lub wyłączenia, zanim wykonasz losowanie.</p>':'')+'<p class="small muted">Panel losowania używa dokładnie listy głównej. Rezerwa nie trafia do losowania, dopóki admin nie przeniesie zawodnika strzałką na listę główną.</p>'}
function renderCountPanel(d){const x=rosterCounts(d);const available=x.stands-disabledStandList(d.competition).length;const over=x.limit&&x.main>x.limit;const bad=x.stands&&available!==x.draw;return '<div id="liveCountPanel" class="card '+(over||bad?'danger-line':'success-line')+'">'+renderCountPanelInner(d)+'</div>'}
function renderCompetitionSettings(d,forceOpen=false){const c=d.competition;return '<details id="adminEventDetails" class="card adminEventSettings adminEventDetails" '+((forceOpen||window.__lowcyAdminEventOpen===Number(c.id))?'open':'')+' ontoggle="window.__lowcyAdminEventOpen=this.open?'+Number(c.id)+':0"><summary class="adminEventSummary"><b>Dane zawodów</b><span class="adminEventSummaryMeta">'+esc(c.title||'')+(Number(c.limit_places||0)?' · '+Number(c.limit_places)+' osób':'')+'</span></summary><div class="adminEventDetailsBody"><div class="grid"><div><label>Nazwa</label><input id="dTitle" value="'+esc(c.title)+'"></div><div><label>Łowisko</label><input id="dFishery" value="'+esc(c.fishery||'')+'"></div><div><label>Data zawodów</label><input id="dDate" type="date" value="'+dateInputValue(c.competition_date)+'"></div><div><label>Zbiórka / godzina</label><input id="dMeetingTime" type="time" value="'+esc(meetingTimeText(c))+'"></div><div><label>Liczba osób / limit listy głównej</label><input id="dLimit" type="number" value="'+esc(c.limit_places||'')+'"></div><div><label>Status zapisów</label><select id="dStatus"><option value="OPEN" '+(c.status==='OPEN'?'selected':'')+'>Zawody otwarte — każdy może się zapisać</option><option value="PRIVATE" '+(c.status==='PRIVATE'?'selected':'')+'>Zawody prywatne — na zaproszenie</option><option value="CLOSED" '+(c.status==='CLOSED'?'selected':'')+'>Zapisy zakończone — widoczne, bez zapisów</option><option value="TEST" '+(c.status==='TEST'?'selected':'')+'>Testowe — tylko admin</option></select></div></div><div class="adminTextPair"><div><label>Informacje organizacyjne</label><textarea id="dNotes" rows="3" placeholder="Zbiórka, parking, losowanie, dodatkowe informacje…">'+esc(c.notes||'')+'</textarea></div><div><label>Program / regulamin tych zawodów</label><textarea id="dRegulations" class="rulesEditor" rows="4" placeholder="Np. 06:00 zbiórka, 06:15 losowanie, 07:00–15:00 zawody, ważne zasady tylko dla tego wydarzenia…">'+esc(c.regulations||'')+'</textarea></div></div><div class="adminReminderNote"><label for="dPresenceReminderNote">Krótka treść do dymku potwierdzenia D-2 (opcjonalnie)</label><textarea id="dPresenceReminderNote" maxlength="160" rows="2" placeholder="Np. Zbiórka 6:30. Prosimy o punktualność.">'+esc(c.presence_reminder_note||'')+'</textarea><p class="small muted">Do 160 znaków. Wyświetlana pod datą i łowiskiem.</p></div><button type="button" onclick="saveCompetition('+c.id+')">Zapisz dane zawodów</button></div></details>'}
function renderAdminPreparation(d){
  const c=d.competition;
  return '<section class="adminPreparationView">'
    +'<div class="card adminPreparationIntro"><div class="adminPreparationGear" aria-hidden="true">⚙️</div><div><h2>PRZYGOTOWANIE ZAWODÓW</h2><p>Dane, termin, zapisy, informacje i program zawodów.</p></div><button type="button" class="adminGoPanelBtn" onclick="openCompetitionPanel('+Number(c.id)+')">PANEL ZAWODÓW →</button></div>'
    +renderCompetitionSettings(d,true)
    +'</section>';
}
function adminZoneButton(zone,label){return '<button type="button" id="adminZoneBtn-'+zone+'" class="'+(ACTIVE_ADMIN_ZONE===zone?'active':'')+'" onclick="showAdminZone(\''+zone+'\',event)">'+label+'</button>'}
function renderAdminDetail(d){
  return '<div class="workZoneTabsSlot"><div class="workZoneTabs" role="tablist" aria-label="Strefy obsługi zawodów">'
    +adminZoneButton('roster','1. Lista zawodników')
    +adminZoneButton('draw','2. Losowanie i sektory')
    +adminZoneButton('entry','3. Wpisywanie wyników')
    +adminZoneButton('results','4. Wyniki')
    +adminZoneButton('pdf','5. Generowanie PDF')
    +adminZoneButton('fotofb','6. FotoFB')
    +'</div></div>'
    +renderCompetitionModeBar(d.competition)
    +'<section id="adminZone-roster" class="adminZone '+(ACTIVE_ADMIN_ZONE==='roster'?'':'hidden')+'">'+renderCountPanel(d)+renderAbsencePanel(d)+renderRosterTools(d)+renderEntries(d)+'</section>'
    +'<section id="adminZone-draw" class="adminZone '+(ACTIVE_ADMIN_ZONE==='draw'?'':'hidden')+'">'+renderStructurePanel(d)+renderDrawPanel(d)+'</section>'
    +'<section id="adminZone-entry" class="adminZone '+(ACTIVE_ADMIN_ZONE==='entry'?'':'hidden')+'">'+renderResultsEntryPanel(d)+'</section>'
    +'<section id="adminZone-results" class="adminZone '+(ACTIVE_ADMIN_ZONE==='results'?'':'hidden')+'">'+renderResultsSummaryPanel(d)+'</section>'
    +'<section id="adminZone-pdf" class="adminZone '+(ACTIVE_ADMIN_ZONE==='pdf'?'':'hidden')+'">'+renderPdfPanel(d)+'</section>'
    +'<section id="adminZone-fotofb" class="adminZone '+(ACTIVE_ADMIN_ZONE==='fotofb'?'':'hidden')+'">'+renderFotoFbPanel(d)+'</section>';
}
function showAdminZone(zone,ev){
  if(ev){ev.preventDefault();ev.stopPropagation()}
  if(!['roster','draw','entry','results','pdf','fotofb'].includes(zone))zone='roster';
  ACTIVE_ADMIN_ZONE=zone;
  ['roster','draw','entry','results','pdf','fotofb'].forEach(name=>{q('adminZone-'+name)?.classList.toggle('hidden',name!==zone);q('adminZoneBtn-'+name)?.classList.toggle('active',name===zone)});
  if(zone==='draw'&&CURRENT_DETAIL)setTimeout(()=>setupStructureAuto(CURRENT_DETAIL.competition.id),0);
  const slot=document.querySelector('.workZoneTabsSlot');if(ev&&slot)slot.scrollIntoView({behavior:'smooth',block:'start'});setTimeout(syncFixedAdminNav,0);
  recordAppNavigation();
}
function renderFinalClubToggle(){return '<label class="checkline finalClubToggle"><input type="checkbox" '+(SHOW_FINAL_CLUB?'checked':'')+' onchange="toggleFinalClub(this)"> Pokaż koło — tylko w klasyfikacji końcowej</label>'}
function toggleFinalClub(el){SHOW_FINAL_CLUB=!!(el&&typeof el==='object'?el.checked:el);document.querySelectorAll('.finalClub').forEach(x=>x.classList.toggle('hidden',!SHOW_FINAL_CLUB));document.querySelectorAll('.finalClubToggle input').forEach(x=>{x.checked=SHOW_FINAL_CLUB})}
function renderStructurePanel(d){const c=d.competition;const x=rosterCounts(d);const manual=Array.isArray(c.sector_layout);return '<div class="card"><h2>Struktura łowiska i sektory</h2><p class="small muted">W trybie „Dwa brzegi wzdłuż brzegów” sektory są układane osobno na każdym brzegu, a nie naprzeciwko siebie. Zakresy sektorów możesz wpisać ręcznie — mapa zmienia się od razu, a przycisk Zastosuj zapisuje układ.</p><div class="grid"><div><label>Tryb mapy</label><select id="dMapMode"><option value="TWO_OPPOSITE" '+(c.map_mode==='TWO_OPPOSITE'?'selected':'')+'>Dwa brzegi naprzeciwko</option><option value="ONE_BANK" '+(c.map_mode==='ONE_BANK'?'selected':'')+'>Jeden brzeg</option><option value="TWO_ALONG" '+(c.map_mode==='TWO_ALONG'?'selected':'')+'>Dwa brzegi — sektory wzdłuż brzegów</option></select></div><div><label>Brzeg dolny / brzeg 1</label><input id="dBank1" type="number" value="'+esc(c.bank1_count||0)+'"></div><div><label>Brzeg górny / brzeg 2</label><input id="dBank2" type="number" value="'+esc(c.bank2_count||0)+'"></div><div><label>Liczba sektorów</label><input id="dSectors" type="number" value="'+esc(c.sectors_count||1)+'" min="1" max="26"></div></div><label class="checkline"><input id="dAutoBanks" type="checkbox" '+(manual||disabledStandList(c).length?'':'checked')+'> Automatycznie dopasuj brzegi do listy głównej / limitu. Przy nieparzystej liczbie więcej dostaje brzeg dolny.</label><div class="inlineBtns"><button type="button" class="secondary" onclick="autoFillBanksFromRoster(false,event)">Auto dopasuj teraz</button><button type="button" class="secondary" onclick="resetSectorLayout(event)">Przywróć automatyczne sektory</button><button type="button" onclick="saveCompetition('+c.id+',false,event)">Zastosuj / zapisz strukturę</button></div><div class="small muted" id="structureHint">Cel: '+x.draw+' do losowania; limit: '+x.limit+'.</div><h3>Szybki podgląd graficzny podziału na sektory</h3><div class="structurePreviewDesktop" id="structurePreview">'+renderMap(d)+'</div><div class="structurePreviewMobile" id="structurePreviewMobile">'+renderAdminMobileStructurePreview(d)+'</div><h3>Zakresy stanowisk dla sektorów</h3><div id="sectorCardsWrap">'+renderSectorCards(c)+'</div><div id="sectorEditStatus" class="small '+(manual?'ok':'muted')+'">'+(manual?'Ręczny układ jest zapisany.':'Obecnie działa podział automatyczny.')+'</div></div>'}
function renderPlayerRoundCompact(rows,round){
  rows=sortRowsBySectorPlace(rows||[]);
  if(!rows.length)return '<p class="muted">Brak wyników T'+round+'.</p>';
  return '<div class="playerNoScroll"><table class="sharpTable playerCompactRoundTable"><thead><tr><th class="pcLp">#</th><th>Zawodnik</th><th class="pcPos">Sek/Stan</th><th class="pcPlace">Msc</th><th class="pcWeight">Waga</th></tr></thead><tbody>'
    +rows.map((r,idx)=>'<tr class="'+placeRowClass(r.points)+' '+(Number(r.user_id)===Number(ME.id)?'mine':'')+'"><td class="center pcLp">'+(idx+1)+'</td><td class="pcName"><b>'+esc(r.name)+'</b></td><td class="center pcPos"><b>'+esc(r.sector||'—')+'</b>/<span>'+(r.stand||'—')+'</span></td><td class="center pcPlace"><b>'+placeText(r.points)+'</b></td><td class="right pcWeight"><b>'+fmtGram(r.weight||0)+'</b>'+(Number(r.big_fish||0)?'<span class="pcBf">BF: '+fmtGram(r.big_fish)+'</span>':'')+'</td></tr>').join('')
    +'</tbody></table></div>';
}
function renderPlayerFinalCompact(rows){
  rows=rows||[];
  if(!rows.length)return '<p class="muted">Brak klasyfikacji końcowej.</p>';
  return '<div class="playerNoScroll"><table class="sharpTable playerCompactFinalTable"><thead><tr><th class="pfRank">MSC</th><th class="pfName">Zawodnik</th><th class="pfRound">T1</th><th class="pfRound">T2</th><th class="pfPoints">Punkty</th><th class="pfWeight">Waga</th></tr></thead><tbody>'
    +rows.map(r=>'<tr class="'+placeRowClass(r.rank)+' '+(Number(r.user_id)===Number(ME.id)?'mine':'')+'"><td class="center pfRank"><b>'+r.rank+'</b></td><td class="pfName"><b>'+esc(r.name)+'</b></td><td class="center pfRound"><b>'+placeText(r.t1_points)+'</b></td><td class="center pfRound"><b>'+placeText(r.t2_points)+'</b></td><td class="center pfPoints"><b>'+placeText(r.sum_points)+'</b></td><td class="right pfWeight"><b>'+fmtGram(r.total_weight||0)+'</b>'+(Number(r.biggest_fish||0)?'<span class="pcBf">BF: '+fmtGram(r.biggest_fish)+'</span>':'')+'</td></tr>').join('')
    +'</tbody></table></div>';
}
function renderPlayerStatsCompact(d){
  const rows=stationStatisticsRows(d);
  const best=[...rows].filter(x=>x.places.length).sort((a,b)=>a.avg-b.avg||b.totalWeight-a.totalWeight||a.stand-b.stand).slice(0,5);
  const worst=[...rows].filter(x=>x.places.length).sort((a,b)=>b.avg-a.avg||a.totalWeight-b.totalWeight||a.stand-b.stand).slice(0,5);
  const table=(arr,kind='')=>{
    if(!arr.length)return '<p class="muted">Brak danych.</p>';
    const cls=kind==='best'?'stationStandBest':kind==='worst'?'stationStandWorst':'';
    return '<div class="playerNoScroll"><table class="sharpTable playerCompactStats"><thead><tr><th>Stan.</th><th>Miejsca</th><th>Śr.</th><th>Waga</th></tr></thead><tbody>'
      +arr.map(r=>'<tr><td class="center '+cls+'"><b>'+r.stand+'</b></td><td class="center">'+r.places.join('/')+'</td><td class="center"><b>'+r.avg.toFixed(2).replace('.',',')+'</b></td><td class="right"><b>'+fmtGram(r.totalWeight)+'</b></td></tr>').join('')
      +'</tbody></table></div>';
  };
  return '<div class="card playerResultCard playerStatsCompact"><h2>Statystyki stanowisk</h2><h3>5 najlepszych</h3>'+table(best,'best')+'<h3>5 najgorszych</h3>'+table(worst,'worst')+'<h3>Wszystkie stanowiska</h3>'+table(rows)+'</div>';
}
function renderPlayerResultsMobile(d){
  const active=PLAYER_RESULTS_TAB||'t1';
  return '<div class="playerResultsMobile">'
    +'<section id="playerResults-t1" class="playerResultsSection '+(active==='t1'?'':'hidden')+'"><div class="card playerDesktopPanelCard playerResultCard"><h2>Wyniki sektorowe — Tura 1</h2>'+renderSectorResultsColumn(d.classification.round1,'')+'<h2 class="playerWholeRoundTitle">Cała Tura 1</h2>'+renderPlayerRoundCompact(d.classification.round1,1)+'</div></section>'
    +'<section id="playerResults-t2" class="playerResultsSection '+(active==='t2'?'':'hidden')+'"><div class="card playerDesktopPanelCard playerResultCard"><h2>Wyniki sektorowe — Tura 2</h2>'+renderSectorResultsColumn(d.classification.round2,'')+'<h2 class="playerWholeRoundTitle">Cała Tura 2</h2>'+renderPlayerRoundCompact(d.classification.round2,2)+'</div></section>'
    +'<section id="playerResults-general" class="playerResultsSection '+(active==='general'?'':'hidden')+'"><div class="card playerDesktopPanelCard playerResultCard"><h2>Klasyfikacja końcowa</h2>'+renderPlayerFinalCompact(d.classification.general)+'</div></section>'
    +'<section id="playerResults-stats" class="playerResultsSection '+(active==='stats'?'':'hidden')+'">'+renderPlayerStatsCompact(d)+'</section>'
    +'</div>';
}
function playerNameCompact(name,cramped=false){
  const parts=String(name||'').trim().split(/\s+/).filter(Boolean);
  if(!parts.length)return '—';
  const first=parts[0]||'',last=parts[parts.length-1]||'';
  if(cramped || last.length>12)return (first?first.charAt(0)+'.':'')+last;
  return last;
}
function playerInitialSurname(name){
  const parts=String(name||'').trim().split(/\s+/).filter(Boolean);
  if(!parts.length)return '—';
  if(parts.length===1)return parts[0];
  const first=parts[0]||'',last=parts[parts.length-1]||'';
  return (first?first.charAt(0).toUpperCase()+'.':'')+last;
}
function playerOwnBankLabel(draw,c){
  if(!draw)return 'Brak losowania';
  const mode=String(c?.map_mode||'TWO_OPPOSITE');
  const stand=Number(draw.stand),b1=Math.max(0,Number(c?.bank1_count||0)),b2=Math.max(0,Number(c?.bank2_count||0));
  if(mode==='ONE_BANK')return 'Jeden brzeg';
  if(mode==='TWO_ALONG')return stand>b1?'Brzeg 2':'Brzeg 1';
  return stand>b1?'Brzeg górny':'Brzeg dolny';
}
function renderPlayerOwnSummary(d){
  const c=d.competition||{};
  const one=(round)=>{const x=(d.draws||[]).find(v=>Number(v.round)===Number(round)&&Number(v.user_id)===Number(ME.id));const bank=playerOwnBankLabel(x,c);const bankValue=x?bank.replace(/^Brzeg\s+/i,''):'Brak losowania';return '<div class="playerOwnSummaryCard round'+round+'"><div class="playerOwnRoundBlock"><span class="playerOwnRoundLabel">TURA</span><strong class="playerOwnRoundValue">'+round+'</strong></div><div class="playerOwnStandBlock"><span class="playerOwnFieldLabel">STANOWISKO</span><strong class="playerOwnStandValue">'+(x?esc(x.stand):'—')+'</strong></div><div class="playerOwnBankBlock"><span class="playerOwnFieldLabel">BRZEG</span><strong class="playerOwnBankValue">'+esc(bankValue)+'</strong><span class="playerOwnSectorValue">SEKTOR '+(x?esc(x.sector):'—')+'</span></div></div>'};
  return '<div class="playerOwnSummaryWrap"><div class="playerOwnSummaryHeading">MOJE STANOWISKA</div><div class="playerOwnSummaryGrid">'+one(1)+one(2)+'</div></div>';
}
function renderPlayerSectorStand(n,c,byStand,cramped){
  const x=byStand[Number(n)],sec=String(x?.draw?.sector||'').trim()||sectorForStandClient(n,c),off=isDisabledStand(c,n),mine=x&&Number(x.draw.user_id)===Number(ME.id),name=off?'WYŁ.':(x?x.name.trim():'—');
  return '<div class="playerSectorStand '+sectorColorClass(sec,c)+(mine?' minePlayerSectorStand':'')+(off?' disabledStand':'')+'"><b class="playerSectorStandNo">'+n+'</b><span class="playerSectorStandName">'+esc(off?'WYŁ.':playerInitialSurname(name))+'</span>'+(mine?'<small class="playerSectorMineBadge">TY</small>':'')+'</div>';
}
function renderPlayerSectorBank(label,arr,c,byStand){
  if(!arr||!arr.length)return '';
  const cramped=arr.length>=4,off=new Set(disabledStandList(c)),activeCount=arr.filter(n=>!off.has(Number(n))).length;
  return '<div class="playerSectorBank"><div class="playerSectorBankTitle">≋ '+esc(label)+' <span>('+activeCount+' stanowisk)</span></div><div class="playerSectorStandGrid cols'+Math.min(4,Math.max(1,arr.length))+'">'+arr.map(n=>renderPlayerSectorStand(n,c,byStand,cramped)).join('')+'</div></div>';
}
function renderPlayerSectorAccordion(d,round,allOpen=false){
  const c=roundMapCompetitionClient(d.competition,d,round),layout=sectorLayoutClient(c),byStand=roundDrawStandMap(d,round),mine=(d.draws||[]).find(v=>Number(v.round)===Number(round)&&Number(v.user_id)===Number(ME.id)),mineSector=mine?String(mine.sector||''):'';
  if(!Object.keys(byStand).length)return '<div class="card"><p class="muted">Brak losowania T'+round+'.</p></div>';
  return '<div class="playerSectorAccordionList">'+layout.map((sec,idx)=>{const letter=String(sec.letter||''),open=(allOpen||idx===0||letter===mineSector),total=activeSectorSize(sec,c);let inner='';if(c.map_mode==='ONE_BANK')inner+=renderPlayerSectorBank('JEDEN BRZEG',sec.bottom,c,byStand);else if(c.map_mode==='TWO_ALONG'){if(sec.top?.length)inner+=renderPlayerSectorBank('BRZEG 2',sec.top,c,byStand);if(sec.bottom?.length)inner+=renderPlayerSectorBank('BRZEG 1',sec.bottom,c,byStand)}else{if(sec.top?.length)inner+=renderPlayerSectorBank('BRZEG GÓRNY',sec.top,c,byStand);if(sec.bottom?.length)inner+=renderPlayerSectorBank('BRZEG DOLNY',sec.bottom,c,byStand)}return '<section class="playerSectorAccordion '+sectorColorClass(letter,c)+' '+(open?'open':'collapsed')+'"><button type="button" class="playerSectorAccordionHead" onclick="togglePlayerSectorAccordion(this,event)"><span class="playerSectorCircle">'+esc(letter)+'</span><b>SEKTOR '+esc(letter)+'</b><span class="playerSectorCount">'+total+' stanowisk</span><span class="playerSectorChevron">⌃</span></button><div class="playerSectorAccordionBody">'+inner+'</div></section>'}).join('')+'</div>';
}
function togglePlayerSectorAccordion(btn,ev){if(ev){ev.preventDefault();ev.stopPropagation()}const box=btn&&btn.closest('.playerSectorAccordion');if(!box)return;box.classList.toggle('collapsed');box.classList.toggle('open');}

/* V235: LISTA is available before 06:00 Europe/Warsaw on competition day; never exposes phone numbers. */
function playerEarlyListAvailable(c,now=new Date()){
  const key=playerCompetitionDateKey(c);
  if(!/^\d{4}-\d{2}-\d{2}$/.test(key))return false;
  const parts=new Intl.DateTimeFormat('en-GB',{timeZone:'Europe/Warsaw',year:'numeric',month:'2-digit',day:'2-digit',hour:'2-digit',hourCycle:'h23'}).formatToParts(now);
  const p=t=>parts.find(x=>x.type===t)?.value||'';
  const today=p('year')+'-'+p('month')+'-'+p('day');
  return key>today||(key===today&&Number(p('hour'))<6);
}
function renderPlayerEarlyListPanel(d){
  const main=d.activeEntries||[],reserve=d.reserveEntries||[];
  const rows=entries=>'<ol class="playerEarlyListRows">'+entries.map((e,i)=>'<li class="'+(Number(e.user_id)===Number(ME?.id)?'mine':'')+'"><span class="playerEarlyListNo">'+(i+1)+'</span><span class="playerEarlyListName">'+esc((e.first_name||'')+' '+(e.last_name||''))+'</span></li>').join('')+'</ol>';
  if(!playerEarlyListAvailable(d.competition))return '<div class="card"><p>Lista przedstartowa jest już zamknięta. Sprawdź losowanie i wyniki.</p></div>';
  return '<section class="playerEarlyListPanel" aria-label="Lista zapisanych zawodników">'
    +'<div class="playerEarlyListHead"><strong>LISTA GŁÓWNA — DO LOSOWANIA</strong><span class="playerEarlyListBadge">'+main.length+'</span></div>'
    +'<p class="playerEarlyListHint">Lista zapisanych z L.P. Widoczna do 06:00 w dniu zawodów.</p>'
    +(main.length?rows(main):'<p>Brak zapisanych na liście głównej.</p>')
    +(reserve.length?'<details class="playerEarlyReserve"><summary>REZERWA ('+reserve.length+')</summary>'+rows(reserve)+'</details>':'')
    +'</section>';
}
function renderPlayerEventInfoPanel(d){
  const c=d?.competition||{},note=String(c.notes||'').trim(),rules=String(c.regulations||'').trim();
  const field=(title,body,cls)=>'<section class="playerInfoField '+cls+'"><div class="playerInfoFieldTitle">'+title+'</div><div class="playerInfoFieldBody">'+body+'</div></section>';
  return '<div class="playerEventInfoPanel card">'
    +field('INFORMACJE',note?esc(note).replace(/\n/g,'<br>'):'Brak dodatkowych informacji.','notes')
    +field('PROGRAM / REGULAMIN ZAWODÓW',rules?esc(rules).replace(/\n/g,'<br>'):'Brak programu lub regulaminu.','rules')
    +'</div>';
}
function syncPlayerEarlyListCutoff(){
  document.querySelectorAll('.player181List[data-competition-id]').forEach(btn=>{
    const c=(PLAYER_COMPETITIONS_CACHE||[]).find(x=>Number(x.id)===Number(btn.dataset.competitionId));
    if(!c||!playerEarlyListAvailable(c))btn.remove();
  });
  if(ME?.role!=='PLAYER'||!CURRENT_DETAIL||playerEarlyListAvailable(CURRENT_DETAIL.competition))return;
  const buttons=document.querySelectorAll('.earlyListTile');
  if(!buttons.length){refreshPlayerDock();return}
  buttons.forEach(b=>b.remove());
  document.querySelectorAll('.withEarlyList').forEach(n=>n.classList.remove('withEarlyList'));
  if(PLAYER_MOBILE_PANEL==='list'){
    PLAYER_MOBILE_PANEL='draw1';
    const mobile=q('playerMobilePanelContent'),desktop=q('playerDesktopPanelContent');
    if(mobile)mobile.innerHTML=renderPlayerMobilePanelContent(CURRENT_DETAIL,'draw1');
    if(desktop)desktop.innerHTML=renderPlayerDesktopPanelContent(CURRENT_DETAIL,'draw1');
    document.querySelectorAll('.playerUnifiedNav button,.playerDesktopUnifiedNav button').forEach(b=>b.classList.toggle('active',(b.getAttribute('onclick')||'').includes("'draw1'")));
    recordAppNavigation();
  }
  refreshPlayerDock();requestAnimationFrame(syncPlayerStickyBars);
}
function renderPlayerMobilePanelContent(d,panel){
  if(panel==='info')return '<div class="playerMobileSelectedPanel">'+renderPlayerEventInfoPanel(d)+'</div>';
  if(panel==='list')return '<div class="playerMobileSelectedPanel">'+renderPlayerEarlyListPanel(d)+'</div>';
  if(panel==='draw1'||panel==='draw2'){
    const round=panel==='draw2'?2:1;
    const mapView=PLAYER_DRAW_VIEW!=='table';
    return '<div class="playerMobileSelectedPanel playerMobileDrawSelected">'
      +renderPlayerOwnSummary(d)
      +'<div class="playerMobileSectionTitle">ROZMIESZCZENIE W SEKTORACH — TURA '+round+'</div>'
      +'<div class="playerDrawViewSwitch" role="tablist" aria-label="Sposób wyświetlania losowania"><button type="button" role="tab" aria-selected="'+mapView+'" class="'+(mapView?'active':'')+'" onclick="setPlayerDrawView(\'map\',event)"><svg class="playerSwitchIcon" viewBox="0 0 24 24" aria-hidden="true"><path d="M3 5 9 3 15 5 21 3v16l-6 2-6-2-6 2zM9 3v16M15 5v16"/></svg>MAPA</button><button type="button" role="tab" aria-selected="'+(!mapView)+'" class="'+(!mapView?'active':'')+'" onclick="setPlayerDrawView(\'table\',event)"><svg class="playerSwitchIcon" viewBox="0 0 24 24" aria-hidden="true"><rect x="3" y="4" width="18" height="16" rx="1"/><path d="M3 10h18M3 15h18M9 4v16M15 4v16"/></svg>TABELA</button></div>'
      +(mapView?renderPlayerSectorAccordion(d,round):'<div class="playerMobileSectorTables">'+renderDrawSectorTables(d,round)+'</div>')
      +'</div>';
  }
  if(panel==='map1'||panel==='map2'){
    const round=panel==='map2'?2:1;
    if(!(d.draws||[]).some(x=>Number(x.round)===round))return '<div class="card"><p>Losowanie Tury '+round+' nie zostało jeszcze opublikowane.</p></div>';
    return '<div class="playerMobileSelectedPanel"><div class="playerMobileFullMapWrap"><div class="playerMobileFullMapTitle">MAPA ŁOWISKA — TURA '+round+'</div><div class="playerSituationalLaunch"><button type="button" onclick="openPlayerSituationalMap(this,3)">＋ Powiększ</button><button type="button" onclick="openPlayerSituationalMap(this,1)">Pełny ekran</button></div><div class="playerMobileFullMapViewport"><div class="playerMobileFullMapCanvas">'+renderRoundDrawMap(d,round)+'</div></div><div class="playerMobileMapHint">Na pełnym ekranie mapę można powiększyć i przesuwać palcem.</div></div></div>';
  }
  if(panel==='t1')return '<div class="playerMobileSelectedPanel"><div class="card playerDesktopPanelCard playerResultCard"><h2>Wyniki sektorowe — Tura 1</h2>'+renderSectorResultsColumn(d.classification.round1,'')+'<h2 class="playerWholeRoundTitle">Cała Tura 1</h2>'+renderPlayerRoundCompact(d.classification.round1,1)+'</div></div>';
  if(panel==='t2')return '<div class="playerMobileSelectedPanel"><div class="card playerDesktopPanelCard playerResultCard"><h2>Wyniki sektorowe — Tura 2</h2>'+renderSectorResultsColumn(d.classification.round2,'')+'<h2 class="playerWholeRoundTitle">Cała Tura 2</h2>'+renderPlayerRoundCompact(d.classification.round2,2)+'</div></div>';
  if(panel==='general')return '<div class="playerMobileSelectedPanel"><div class="card playerDesktopPanelCard playerResultCard"><h2>Klasyfikacja końcowa</h2>'+renderPlayerFinalCompact(d.classification.general)+'</div></div>';
  if(panel==='stats')return '<div class="playerMobileSelectedPanel">'+renderPlayerStatsCompact(d)+'</div>';
  return '';
}
function renderPlayerMobileDashboard(d){
  const p=PLAYER_MOBILE_PANEL,early=playerEarlyListAvailable(d.competition),oneRound=Number(d.competition?.round_count||2)===1;
  const b=(panel,label,cls='',disabled=false)=>'<button type="button" class="'+cls+' '+(disabled?'disabledRoundTile ':'')+(p===panel&&!disabled?'active':'')+'" '+(disabled?'disabled aria-disabled="true" title="Niedostępne w zawodach 1-turowych" style="background:#59656e!important;color:#d6dce0!important;border-color:#7d8991!important;filter:grayscale(1);cursor:not-allowed;opacity:.72"':'onclick="showPlayerMobilePanel(\''+panel+'\',event)"')+'>'+label+'</button>';
  return '<div class="playerMobileDashboard">'
    +'<div class="playerDrawStickySlot"><div class="card playerDrawHeaderCard playerUnifiedNav">'
    +'<div class="playerPrimaryNav">'
      +b('draw1','Losowanie<br>Tura 1'+playerDrawStar(d,1),'drawTile')
      +b('draw2','Losowanie<br>Tura 2','drawTile',oneRound)
      +b('t1','Wyniki<br>Tura 1'+playerResultStar(d,1),'resultTile')
      +b('t2','Wyniki<br>Tura 2','resultTile',oneRound)
      +'<div class="playerPrimaryStack">'+b('general','GENERAL','resultTile generalTile')+b('stats','STATYSTYKI','resultTile statsTile')+'</div>'
    +'</div>'
    +'<div class="playerMapNav playerQuickInfoNav '+(early?'withEarlyList':'withoutEarlyList')+'">'+b('info','INFO','infoTile')+b('map1','MAPA T1','mapTile')+b('map2','MAPA T2','mapTile',oneRound)+(early?b('list','LISTA <span class="playerEarlyListCount">'+(d.activeEntries||[]).length+'</span>','earlyListTile'):'')+'</div>'
    +'</div></div>'
    +'<div id="playerMobilePanelContent">'+renderPlayerMobilePanelContent(d,p)+'</div>'
    +'</div>';
}
function renderPlayerDesktopPanelContent(d,panel){
  if(panel==='info')return '<div class="playerDesktopSelectedPanel">'+renderPlayerEventInfoPanel(d)+'</div>';
  if(panel==='list')return '<div class="playerDesktopSelectedPanel">'+renderPlayerEarlyListPanel(d)+'</div>';
  if(panel==='draw1'||panel==='draw2'){
    const round=panel==='draw2'?2:1;
    const mapView=PLAYER_DRAW_VIEW!=='table';
    return '<div class="playerDesktopSelectedPanel playerDesktopDrawSelected">'
      +renderPlayerOwnSummary(d)
      +'<div class="card playerDesktopPanelCard">'
      +'<div class="playerDesktopSectionTitle">ROZMIESZCZENIE W SEKTORACH — TURA '+round+'</div>'
      +'<div class="playerDrawViewSwitch" role="tablist" aria-label="Sposób wyświetlania losowania"><button type="button" role="tab" aria-selected="'+mapView+'" class="'+(mapView?'active':'')+'" onclick="setPlayerDrawView(\'map\',event)"><svg class="playerSwitchIcon" viewBox="0 0 24 24" aria-hidden="true"><path d="M3 5 9 3 15 5 21 3v16l-6 2-6-2-6 2zM9 3v16M15 5v16"/></svg>MAPA</button><button type="button" role="tab" aria-selected="'+(!mapView)+'" class="'+(!mapView?'active':'')+'" onclick="setPlayerDrawView(\'table\',event)"><svg class="playerSwitchIcon" viewBox="0 0 24 24" aria-hidden="true"><rect x="3" y="4" width="18" height="16" rx="1"/><path d="M3 10h18M3 15h18M9 4v16M15 4v16"/></svg>TABELA</button></div>'
      +(mapView?renderPlayerSectorAccordion(d,round,true):'<div class="playerDesktopSectorTables">'+renderDrawSectorTables(d,round)+'</div>')
      +'</div></div>';
  }
  if(panel==='map1'||panel==='map2'){
    const round=panel==='map2'?2:1;
    if(!(d.draws||[]).some(x=>Number(x.round)===round))return '<div class="card"><p>Losowanie Tury '+round+' nie zostało jeszcze opublikowane.</p></div>';
    return '<div class="playerDesktopSelectedPanel"><div class="card playerDesktopPanelCard playerDesktopFullMap"><h2>MAPA ŁOWISKA — TURA '+round+'</h2>'+renderRoundDrawMap(d,round)+'</div></div>';
  }
  if(panel==='t1')return '<div class="playerDesktopSelectedPanel"><div class="card playerDesktopPanelCard playerResultCard"><h2>Wyniki sektorowe — Tura 1</h2>'+renderSectorResultsColumn(d.classification.round1,'')+'<h2 class="playerWholeRoundTitle">Cała Tura 1</h2>'+renderClassTable(d.classification.round1)+'</div></div>';
  if(panel==='t2')return '<div class="playerDesktopSelectedPanel"><div class="card playerDesktopPanelCard playerResultCard"><h2>Wyniki sektorowe — Tura 2</h2>'+renderSectorResultsColumn(d.classification.round2,'')+'<h2 class="playerWholeRoundTitle">Cała Tura 2</h2>'+renderClassTable(d.classification.round2)+'</div></div>';
  if(panel==='general')return '<div class="playerDesktopSelectedPanel"><div class="card playerDesktopPanelCard playerResultCard"><h2>Klasyfikacja końcowa</h2>'+renderFinalClubToggle()+renderGeneralTable(d.classification.general)+'</div></div>';
  if(panel==='stats')return '<div class="playerDesktopSelectedPanel"><div class="card playerDesktopPanelCard playerStatsPanelCard">'+renderStationStatistics(d)+'</div></div>';
  return '';
}
function renderPlayerDesktopDashboard(d){
  const p=PLAYER_MOBILE_PANEL,early=playerEarlyListAvailable(d.competition),oneRound=Number(d.competition?.round_count||2)===1;
  const b=(panel,label,cls='',disabled=false)=>'<button type="button" class="'+cls+' '+(disabled?'disabledRoundTile ':'')+(p===panel&&!disabled?'active':'')+'" '+(disabled?'disabled aria-disabled="true" title="Niedostępne w zawodach 1-turowych" style="background:#59656e!important;color:#d6dce0!important;border-color:#7d8991!important;filter:grayscale(1);cursor:not-allowed;opacity:.72"':'onclick="showPlayerDesktopPanel(\''+panel+'\',event)"')+'>'+label+'</button>';
  return '<div class="playerDesktopDashboardV56 playerDesktopDashboardV55">'
    +'<div class="playerDesktopStickySlot"><div class="card playerDesktopUnifiedNav">'
    +'<div class="playerDesktopPrimaryNav">'
      +b('draw1','Losowanie<br>Tura 1'+playerDrawStar(d,1),'drawTile')
      +b('draw2','Losowanie<br>Tura 2','drawTile',oneRound)
      +b('t1','Wyniki<br>Tura 1'+playerResultStar(d,1),'resultTile')
      +b('t2','Wyniki<br>Tura 2','resultTile',oneRound)
      +'<div class="playerPrimaryStack">'+b('general','GENERAL','resultTile generalTile')+b('stats','STATYSTYKI','resultTile statsTile')+'</div>'
    +'</div>'
    +'<div class="playerDesktopSubNav playerDesktopMapsOnly playerQuickInfoNav '+(early?'withEarlyList':'withoutEarlyList')+'">'+b('info','INFO','infoTile')+b('map1','MAPA T1','mapTile')+b('map2','MAPA T2','mapTile',oneRound)+(early?b('list','LISTA <span class="playerEarlyListCount">'+(d.activeEntries||[]).length+'</span>','earlyListTile'):'')+'</div>'
    +'</div></div>'
    +'<div id="playerDesktopPanelContent">'+renderPlayerDesktopPanelContent(d,p)+'</div>'
    +'</div>';
}
function instantPlayerScrollTo(top){
  const y=Math.max(0,Math.round(Number(top)||0));
  const root=document.documentElement,body=document.body;
  const oldRoot=root.style.scrollBehavior,oldBody=body.style.scrollBehavior;
  root.style.scrollBehavior='auto';body.style.scrollBehavior='auto';
  window.scrollTo(0,y);
  root.style.scrollBehavior=oldRoot;body.style.scrollBehavior=oldBody;
}
function restorePlayerViewport(y){
  const wanted=Math.max(0,Math.round(Number(y)||0));
  requestAnimationFrame(()=>{
    instantPlayerScrollTo(wanted);
    syncPlayerStickyBars();
    fitPlayerMobileFullMaps();
    requestAnimationFrame(()=>{instantPlayerScrollTo(wanted);syncPlayerStickyBars()});
  });
}
function focusPlayerNavOnOpen(){
  requestAnimationFrame(()=>requestAnimationFrame(()=>{
    const mobile=window.matchMedia&&window.matchMedia('(max-width:760px)').matches;
    const slot=document.querySelector(mobile?'.playerMobileDashboard .playerDrawStickySlot':'.playerDesktopDashboardV56 .playerDesktopStickySlot');
    if(!slot)return;
    /* +2 px: slot przechodzi minimalnie ponad krawędź viewportu, więc pasek od razu
       wchodzi w tryb fixed/sticky dokładnie na top:0 — bez resztek listy zawodów nad nim. */
    const docTop=Math.max(0,Math.round(window.scrollY+slot.getBoundingClientRect().top+2));
    instantPlayerScrollTo(docTop);
    requestAnimationFrame(()=>{
      syncPlayerStickyBars();
      fitPlayerMobileFullMaps();
      requestAnimationFrame(()=>{
        const bar=document.querySelector(mobile?'.playerMobileDashboard .playerUnifiedNav':'.playerDesktopDashboardV56 .playerDesktopUnifiedNav');
        if(bar){
          const delta=Math.round(bar.getBoundingClientRect().top);
          if(Math.abs(delta)>1)instantPlayerScrollTo(window.scrollY+delta+1);
        }
        syncPlayerStickyBars();
      });
    });
  }));
}
function showPlayerDesktopPanel(panel,ev){
  if(ev){ev.preventDefault();ev.stopPropagation()}
  closePlayerSituationalMap();
  const keepY=APP_NAV_RESTORING?Math.round(window.scrollY||0):null;
  const allowed=['info','draw1','draw2','map1','map2','t1','t2','general','stats','list'];
  if(Number(CURRENT_DETAIL?.competition?.round_count||2)===1&&['draw2','map2','t2'].includes(panel))return;
  if(panel==='list'&&!playerEarlyListAvailable(CURRENT_DETAIL?.competition))return;
  if(!allowed.includes(panel))return;
  const closing=PLAYER_MOBILE_PANEL===panel;
  if(!closing){
    if(panel==='t1'||panel==='t2')markPlayerResultSeen(panel==='t1'?1:2);
    if(panel==='general'&&CURRENT_DETAIL?.competition?.id)markPlayerAttentionRead(CURRENT_DETAIL.competition.id,'RESULTS_GENERAL',true);
    if(panel==='draw1'||panel==='draw2')markPlayerDrawSeen(panel==='draw1'?1:2);
    if(panel==='draw1'||panel==='draw2'||panel==='map1'||panel==='map2')PLAYER_DRAW_ROUND=(panel==='draw2'||panel==='map2')?2:1;
    if(['t1','t2','general','stats'].includes(panel))PLAYER_RESULTS_TAB=panel;
  }
  PLAYER_MOBILE_PANEL=closing?null:panel;
  const active=PLAYER_MOBILE_PANEL;
  const desktopBox=q('playerDesktopPanelContent');
  if(desktopBox&&CURRENT_DETAIL)desktopBox.innerHTML=active?renderPlayerDesktopPanelContent(CURRENT_DETAIL,active):'';
  const mobileBox=q('playerMobilePanelContent');
  if(mobileBox&&CURRENT_DETAIL)mobileBox.innerHTML=active?renderPlayerMobilePanelContent(CURRENT_DETAIL,active):'';
  document.querySelectorAll('.playerDesktopUnifiedNav button,.playerUnifiedNav button').forEach(btn=>btn.classList.toggle('active',!!active&&btn.getAttribute('onclick')?.includes("'"+active+"'")));
  refreshPlayerDock();
  if(keepY!==null)restorePlayerViewport(keepY);else if(!closing)focusPlayerNavOnOpen();
  recordAppNavigation();
}
function setPlayerDrawView(view,ev){
  if(ev){ev.preventDefault();ev.stopPropagation()}
  PLAYER_DRAW_VIEW=view==='table'?'table':'map';
  if(!CURRENT_DETAIL)return;
  const desktop=q('playerDesktopPanelContent'),mobile=q('playerMobilePanelContent');
  if(desktop&&(PLAYER_MOBILE_PANEL==='draw1'||PLAYER_MOBILE_PANEL==='draw2'))desktop.innerHTML=renderPlayerDesktopPanelContent(CURRENT_DETAIL,PLAYER_MOBILE_PANEL);
  if(mobile&&(PLAYER_MOBILE_PANEL==='draw1'||PLAYER_MOBILE_PANEL==='draw2'))mobile.innerHTML=renderPlayerMobilePanelContent(CURRENT_DETAIL,PLAYER_MOBILE_PANEL);
  // The selected map/table mode is shared by the mobile and desktop dashboards.
}
function renderPlayerDetail(d){
  if(PLAYER_MOBILE_PANEL==='list'&&!playerEarlyListAvailable(d.competition))PLAYER_MOBILE_PANEL=null;
  let html='<div class="playerView">';
  html+=renderPlayerDesktopDashboard(d);
  html+=renderPlayerMobileDashboard(d);
  html+='</div>';
  return html;
}

/* V236: five compact dock actions + independent scroll-to-top control. */
let PLAYER_DOCK_BUSY=false,PLAYER_DOCK_TIMER=null,PLAYER_DOCK_EVENTS_READY=false,PLAYER_DOCK_NOTICES=0;
function playerDockPreviewCompetition(){
  const detail=q('competitionDetail');
  const shown=!!CURRENT_DETAIL?.competition&&detail&&!detail.classList.contains('hidden')
    &&!q('tab-competitions')?.classList.contains('hidden');
  if(shown)return CURRENT_DETAIL.competition;
  const upcoming=(PLAYER_COMPETITIONS_CACHE||[]).filter(playerCompetitionRegisteredUpcoming)
    .sort((a,b)=>(playerCompetitionDateKey(a)||'9999-99-99').localeCompare(playerCompetitionDateKey(b)||'9999-99-99')||Number(a.id)-Number(b.id));
  return upcoming[0]||getPlayerNearestThree(PLAYER_COMPETITIONS_CACHE)[0]||null;
}
function playerDockDetailedView(){
  const detail=q('competitionDetail');return !!CURRENT_DETAIL?.competition&&!!detail&&!detail.classList.contains('hidden')
    &&!q('tab-competitions')?.classList.contains('hidden');
}
function playerDockLatestMap(d){
  // The dock's MAPA shortcut always means MAPA ŁOWISKA T1; T2 is in the upper navigation.
  return 'map1';
}
function playerDockLatestResults(d){
  const t1=playerRoundHasResults(d,1),t2=playerRoundHasResults(d,2);
  return t1&&t2&&d?.classification?.general?.length?'general':t2?'t2':'t1';
}
function refreshPlayerDock(){
  if(ME?.role!=='PLAYER')return;
  const nav=q('playerGlobalBottomNav');if(!nav)return;
  const primary=nav.querySelector('[data-action="primary"]');
  if(primary){
    const label=primary.querySelector('.playerDockLabel');
    if(label&&label.textContent!=='LOS T1')label.textContent='LOS T1';
    primary.title='Losowanie Tura 1';
    primary.setAttribute('aria-label',primary.title);
    primary.dataset.mode='draw1';
  }
  const notices=nav.querySelector('[data-action="notifications"] .playerDockBadge');
  if(notices){const count=Math.max(0,Number(PLAYER_DOCK_NOTICES||0));notices.textContent=count>99?'99+':String(count);notices.hidden=!count}
  const activeTab=['competitions','rules','notifications','profile','history'].find(name=>q('tab-'+name)&&!q('tab-'+name).classList.contains('hidden'))||'competitions';
  const panel=playerDockDetailedView()?PLAYER_MOBILE_PANEL:null;
  nav.querySelectorAll('button[data-action]').forEach(btn=>{
    const action=btn.dataset.action;
    const active=action==='notifications'?activeTab==='notifications':
      action==='start'?activeTab==='competitions'&&!playerDockDetailedView():
      activeTab==='competitions'&&(
        action==='primary'&&panel==='draw1'||
        action==='map'&&(panel==='map1'||panel==='map2')||
        action==='results'&&['t1','t2','general'].includes(panel));
    btn.classList.toggle('active',!!active);
    if(active)btn.setAttribute('aria-current','page');else btn.removeAttribute('aria-current');
  });
  updatePlayerDockTopArrow();
}
function updatePlayerDockTopArrow(){
  const btn=q('playerDockTopArrow');if(!btn)return;
  const overlay=!!q('playerSituationalMapOverlay')||!!document.querySelector('.passwordResetDialog[open]');
  const typing=/^(INPUT|TEXTAREA|SELECT)$/.test(document.activeElement?.tagName||'');
  btn.hidden=ME?.role!=='PLAYER'||document.body.classList.contains('authMode')||window.scrollY<360||overlay||typing;
}
function mountPlayerBottomNav(){
  if(PLAYER_DOCK_TIMER){clearInterval(PLAYER_DOCK_TIMER);PLAYER_DOCK_TIMER=null}
  q('playerGlobalBottomNav')?.remove();q('playerDockTopArrow')?.remove();
  if(ME?.role!=='PLAYER'||ME.password_must_change)return;
  const icons={
    start:'<path d="m3 11 9-8 9 8M5 10v11h14V10M9 21v-7h6v7"/>',
    primary:'<rect x="4" y="4" width="16" height="16" rx="3"/><circle cx="9" cy="9" r="1"/><circle cx="15" cy="9" r="1"/><circle cx="9" cy="15" r="1"/><circle cx="15" cy="15" r="1"/>',
    map:'<path d="m3 5 6-2 6 2 6-2v16l-6 2-6-2-6 2ZM9 3v16M15 5v16"/>',
    results:'<path d="M7 3h10v6a5 5 0 0 1-10 0ZM7 5H3v3a4 4 0 0 0 5 4M17 5h4v3a4 4 0 0 1-5 4M12 14v6M7 21h10"/>',
    notifications:'<path d="M6 8a6 6 0 0 1 12 0c0 8 3 8 3 10H3c0-2 3-2 3-10M10 21h4"/>'
  };
  const labels={start:'START',primary:'LOS T1',map:'MAPA',results:'WYNIKI',notifications:'NOWOŚCI'};
  const nav=document.createElement('nav');nav.id='playerGlobalBottomNav';nav.className='playerBottomNav';nav.setAttribute('aria-label','Szybka nawigacja zawodnika');
  nav.innerHTML=Object.keys(icons).map(key=>
    '<button type="button" class="playerDockItem" data-action="'+key+'" aria-label="'+labels[key]+'">'+
      '<svg viewBox="0 0 24 24" aria-hidden="true">'+icons[key]+'</svg>'+
      '<span class="playerDockLabel">'+labels[key]+'</span>'+
      (key==='notifications'?'<span class="playerDockBadge notif" hidden aria-hidden="true"></span>':'')+
    '</button>').join('');
  nav.addEventListener('click',ev=>{const button=ev.target.closest('button[data-action]');if(button)playerDockAction(button.dataset.action)});
  document.body.appendChild(nav);
  const arrow=document.createElement('button');arrow.id='playerDockTopArrow';arrow.type='button';
  arrow.textContent='↑';arrow.hidden=true;arrow.setAttribute('aria-label','Przewiń na górę strony');
  arrow.title='Na górę';arrow.addEventListener('click',()=>scrollAppTop());
  document.body.appendChild(arrow);
  if(!PLAYER_DOCK_EVENTS_READY){
    PLAYER_DOCK_EVENTS_READY=true;
    window.addEventListener('scroll',updatePlayerDockTopArrow,{passive:true});
    window.addEventListener('resize',updatePlayerDockTopArrow,{passive:true});
    document.addEventListener('visibilitychange',()=>{if(!document.hidden)refreshPlayerDock()});
    document.addEventListener('focusin',updatePlayerDockTopArrow);
    document.addEventListener('focusout',updatePlayerDockTopArrow);
  }
  PLAYER_DOCK_TIMER=setInterval(()=>{if(ME?.role==='PLAYER'){syncPlayerEarlyListCutoff();refreshPlayerDock()}},15000);
  refreshPlayerDock();
}
async function playerDockAction(action){
  if(action==='start'){showTab('competitions');closePlayerCompetition();scrollAppTop();refreshPlayerDock();return}
  if(action==='notifications'){openPlayerNotifications();refreshPlayerDock();return}
  if(!['primary','map','results'].includes(action)||PLAYER_DOCK_BUSY)return;
  PLAYER_DOCK_BUSY=true;
  try{
    let detail=q('competitionDetail');
    if(!playerDockDetailedView()){
      if(!(PLAYER_COMPETITIONS_CACHE||[]).length)await loadCompetitions();
      const selected=playerDockPreviewCompetition();
      if(!selected){showTab('competitions');msg('Brak nadchodzących zawodów.');return}
      showTab('competitions');
      if(!await openCompetition(selected.id,true))return;
      detail=q('competitionDetail');
      if(Number(CURRENT_DETAIL?.competition?.id)!==Number(selected.id)||!detail||detail.classList.contains('hidden'))return;
    }
    let panel='draw1';
    if(action==='map')panel=playerDockLatestMap(CURRENT_DETAIL);
    if(action==='results')panel=playerDockLatestResults(CURRENT_DETAIL);
    showTab('competitions');showPlayerMobilePanel(panel);
    refreshPlayerDock();
  }catch(e){msg(e.message||'Nie udało się otworzyć zawodów.','bad')}
  finally{PLAYER_DOCK_BUSY=false}
}

function showPlayerMobilePanel(panel,ev){
  if(ev){ev.preventDefault();ev.stopPropagation()}
  closePlayerSituationalMap();
  const keepY=APP_NAV_RESTORING?Math.round(window.scrollY||0):null;
  const allowed=['info','draw1','draw2','map1','map2','t1','t2','general','stats','list'];
  if(Number(CURRENT_DETAIL?.competition?.round_count||2)===1&&['draw2','map2','t2'].includes(panel))return;
  if(panel==='list'&&!playerEarlyListAvailable(CURRENT_DETAIL?.competition))return;
  if(!allowed.includes(panel))return;
  const closing=PLAYER_MOBILE_PANEL===panel;
  if(!closing){
    if(panel==='t1'||panel==='t2')markPlayerResultSeen(panel==='t1'?1:2);
    if(panel==='general'&&CURRENT_DETAIL?.competition?.id)markPlayerAttentionRead(CURRENT_DETAIL.competition.id,'RESULTS_GENERAL',true);
    if(panel==='draw1'||panel==='draw2')markPlayerDrawSeen(panel==='draw1'?1:2);
    if(panel==='draw1'||panel==='draw2'||panel==='map1'||panel==='map2')PLAYER_DRAW_ROUND=(panel==='draw2'||panel==='map2')?2:1;
    if(['t1','t2','general','stats'].includes(panel))PLAYER_RESULTS_TAB=panel;
  }
  PLAYER_MOBILE_PANEL=closing?null:panel;
  const active=PLAYER_MOBILE_PANEL;
  const box=q('playerMobilePanelContent');
  if(box&&CURRENT_DETAIL)box.innerHTML=active?renderPlayerMobilePanelContent(CURRENT_DETAIL,active):'';
  const desktopBox=q('playerDesktopPanelContent');
  if(desktopBox&&CURRENT_DETAIL)desktopBox.innerHTML=active?renderPlayerDesktopPanelContent(CURRENT_DETAIL,active):'';
  document.querySelectorAll('.playerUnifiedNav button,.playerDesktopUnifiedNav button').forEach(btn=>btn.classList.toggle('active',!!active&&btn.getAttribute('onclick')?.includes("'"+active+"'")));
  refreshPlayerDock();
  if(keepY!==null)restorePlayerViewport(keepY);else if(!closing)focusPlayerNavOnOpen();
  recordAppNavigation();
}
function closePlayerSituationalMap(){
  const overlay=q('playerSituationalMapOverlay');
  if(!overlay)return;
  const trigger=overlay._mapTrigger;
  overlay.remove();
  if(trigger?.isConnected)trigger.focus({preventScroll:true});
}
function syncPlayerSituationalViewport(){
  const overlay=q('playerSituationalMapOverlay'),v=window.visualViewport;
  if(!overlay||!v)return;
  overlay.style.setProperty('left',v.offsetLeft+'px','important');
  overlay.style.setProperty('top',v.offsetTop+'px','important');
  overlay.style.setProperty('width',v.width+'px','important');
  overlay.style.setProperty('height',v.height+'px','important');
  requestAnimationFrame(()=>{if(overlay.isConnected)fitPlayerSituationalMap(overlay)});
}
function setPlayerSituationalZoom(overlay,level){
  const viewport=overlay.querySelector('.playerSituationalViewport');
  const stage=overlay.querySelector('.playerSituationalStage');
  const canvas=overlay.querySelector('.playerSituationalCanvas');
  const fit=Number(overlay.dataset.fit)||1;
  const naturalW=Number(overlay.dataset.mapWidth),naturalH=Number(overlay.dataset.mapHeight);
  if(!viewport||!stage||!canvas||!naturalW||!naturalH)return;
  const oldMaxX=Math.max(0,stage.offsetWidth-viewport.clientWidth),oldMaxY=Math.max(0,stage.offsetHeight-viewport.clientHeight);
  const px=oldMaxX?viewport.scrollLeft/oldMaxX:.5,py=oldMaxY?viewport.scrollTop/oldMaxY:.5;
  const zoom=Math.max(1,Math.min(6,level)),scale=fit*zoom;
  overlay.dataset.mapZoom=String(zoom);
  stage.style.width=Math.ceil(naturalW*scale)+'px';
  stage.style.height=Math.ceil(naturalH*scale)+'px';
  canvas.style.transform='scale('+scale+')';
  viewport.scrollLeft=Math.max(0,stage.offsetWidth-viewport.clientWidth)*px;
  viewport.scrollTop=Math.max(0,stage.offsetHeight-viewport.clientHeight)*py;
}
function fitPlayerSituationalMap(overlay){
  const viewport=overlay.querySelector('.playerSituationalViewport');
  if(!viewport)return;
  const w=Number(overlay.dataset.mapWidth),h=Number(overlay.dataset.mapHeight);
  if(!w||!h)return;
  overlay.dataset.fit=String(Math.min(1,(viewport.clientWidth-12)/w,(viewport.clientHeight-12)/h));
  setPlayerSituationalZoom(overlay,Number(overlay.dataset.mapZoom)||1);
}
function openPlayerSituationalMap(button,initialZoom=1){
  const source=button.closest('.playerMobileFullMapWrap')?.querySelector('.playerMobileFullMapCanvas .sectorMap');
  if(!source)return;
  closePlayerSituationalMap();
  const title=button.closest('.playerMobileFullMapWrap').querySelector('.playerMobileFullMapTitle')?.textContent||'Mapa łowiska';
  const overlay=document.createElement('div');
  overlay.id='playerSituationalMapOverlay';overlay.setAttribute('role','dialog');overlay.setAttribute('aria-modal','true');overlay.setAttribute('aria-label',title);
  overlay.innerHTML='<div class="playerSituationalHead"><strong>'+esc(title)+'</strong><button type="button" data-map-action="close" aria-label="Zamknij mapę">✕</button></div>'
    +'<div class="playerSituationalControls"><button type="button" data-map-action="minus">−</button><button type="button" data-map-action="plus">＋</button><button type="button" data-map-action="fit">Dopasuj</button></div>'
    +'<div class="playerSituationalViewport"><div class="playerSituationalStage"><div class="playerSituationalCanvas"></div></div></div>';
  const canvas=overlay.querySelector('.playerSituationalCanvas'),map=source.cloneNode(true);
  canvas.appendChild(map);overlay._mapTrigger=button;
  document.body.appendChild(overlay);
  syncPlayerSituationalViewport();
  const naturalW=Math.max(640,map.scrollWidth,map.offsetWidth);
  map.style.width=naturalW+'px';
  const naturalH=Math.max(1,map.scrollHeight,map.offsetHeight);
  overlay.dataset.mapWidth=String(naturalW);overlay.dataset.mapHeight=String(naturalH);
  canvas.style.width=naturalW+'px';canvas.style.height=naturalH+'px';
  fitPlayerSituationalMap(overlay);
  setPlayerSituationalZoom(overlay,initialZoom);
  overlay.querySelector('[data-map-action="close"]').onclick=closePlayerSituationalMap;
  overlay.querySelector('[data-map-action="minus"]').onclick=()=>setPlayerSituationalZoom(overlay,(Number(overlay.dataset.mapZoom)||1)/1.5);
  overlay.querySelector('[data-map-action="plus"]').onclick=()=>setPlayerSituationalZoom(overlay,(Number(overlay.dataset.mapZoom)||1)*1.5);
  overlay.querySelector('[data-map-action="fit"]').onclick=()=>setPlayerSituationalZoom(overlay,1);
  const viewport=overlay.querySelector('.playerSituationalViewport');
  let pinch=null;
  viewport.addEventListener('touchstart',event=>{if(event.touches.length!==2){pinch=null;return}const [a,b]=event.touches;pinch={distance:Math.hypot(a.clientX-b.clientX,a.clientY-b.clientY),zoom:Number(overlay.dataset.mapZoom)||1}},{passive:true});
  viewport.addEventListener('touchmove',event=>{if(!pinch||event.touches.length!==2)return;event.preventDefault();const [a,b]=event.touches;setPlayerSituationalZoom(overlay,pinch.zoom*Math.hypot(a.clientX-b.clientX,a.clientY-b.clientY)/Math.max(1,pinch.distance))},{passive:false});
  viewport.addEventListener('touchend',event=>{if(event.touches.length<2)pinch=null},{passive:true});
  overlay.querySelector('[data-map-action="close"]').focus({preventScroll:true});
}
window.visualViewport?.addEventListener('resize',syncPlayerSituationalViewport,{passive:true});
window.visualViewport?.addEventListener('scroll',syncPlayerSituationalViewport,{passive:true});
window.addEventListener('keydown',event=>{if(event.key==='Escape')closePlayerSituationalMap()});
window.addEventListener('popstate',closePlayerSituationalMap);
function fitPlayerMobileFullMaps(){
  document.querySelectorAll('.playerMobileFullMapViewport').forEach(viewport=>{
    const canvas=viewport.querySelector('.playerMobileFullMapCanvas');
    const map=canvas?.querySelector('.sectorMap');
    if(!canvas||!map)return;
    canvas.style.transform='none';canvas.style.width='auto';canvas.style.height='auto';
    map.style.transform='none';
    const available=Math.max(1,viewport.clientWidth-8);
    const naturalW=Math.max(map.scrollWidth,map.offsetWidth,640);
    const naturalH=Math.max(map.scrollHeight,map.offsetHeight,1);
    const scale=Math.min(1,available/naturalW);
    canvas.style.position='absolute';
    canvas.style.left='4px';
    canvas.style.top='4px';
    canvas.style.width=naturalW+'px';
    canvas.style.height=naturalH+'px';
    canvas.style.transformOrigin='top left';
    canvas.style.transform='scale('+scale+')';
    viewport.style.height=Math.ceil(naturalH*scale+8)+'px';
  });
}
function openPlayerNotifications(ev){
  if(ev){ev.preventDefault();ev.stopPropagation()}
  showTab('notifications');
  requestAnimationFrame(()=>{const el=q('tab-notifications');if(el)el.scrollIntoView({behavior:'smooth',block:'start'})});
}
function showPlayerResults(tab,ev){
  if(ev){ev.preventDefault();ev.stopPropagation()}
  if(!['t1','t2','general','stats'].includes(tab))tab='t1';
  if(tab==='t1'||tab==='t2')markPlayerResultSeen(tab==='t1'?1:2);
  PLAYER_RESULTS_TAB=tab;
  document.querySelectorAll('.playerResultsSection').forEach(s=>s.classList.add('hidden'));
  q('playerResults-'+tab)?.classList.remove('hidden');
  document.querySelectorAll('.playerResultsNav button').forEach(b=>b.classList.toggle('active',b.getAttribute('onclick')?.includes("'"+tab+"'")));
  setTimeout(syncPlayerStickyBars,0);
  recordAppNavigation();
}

function showPlayerDraw(round,ev){if(ev){ev.preventDefault();ev.stopPropagation()}PLAYER_DRAW_ROUND=Number(round)===2?2:1;const box=q('playerDrawView');if(box&&CURRENT_DETAIL)box.innerHTML=renderRoundDrawView(CURRENT_DETAIL,PLAYER_DRAW_ROUND,true);document.querySelectorAll('.playerDrawTabs button').forEach((b,i)=>b.classList.toggle('active',i===PLAYER_DRAW_ROUND-1));setTimeout(syncPlayerStickyBars,0);recordAppNavigation()}
async function saveCompetition(id,quiet=false,ev){const btn=ev?.target;try{if(btn){btn.disabled=true}const cur=CURRENT_DETAIL?.competition||{},hasStructure=!!q('dMapMode'),sectorLayout=hasStructure?sectorLayoutPayloadForSave():cur.sector_layout;await api('/api/competitions/'+id,{method:'PATCH',body:JSON.stringify({title:q('dTitle')?.value||cur.title||'',fishery:q('dFishery')?.value??cur.fishery??'',competitionDate:q('dDate')?.value||dateInputValue(cur.competition_date)||'',meetingTime:q('dMeetingTime')?.value||meetingTimeText(cur)||'06:00',limitPlaces:q('dLimit')?.value??cur.limit_places??'',status:q('dStatus')?.value||cur.status||'OPEN',mapMode:q('dMapMode')?.value||cur.map_mode||'TWO_OPPOSITE',bank1Count:q('dBank1')?.value??cur.bank1_count??0,bank2Count:q('dBank2')?.value??cur.bank2_count??0,sectorsCount:q('dSectors')?.value??cur.sectors_count??1,sectorLayout,autoBanks:hasStructure?Boolean(q('dAutoBanks')?.checked):false,notes:q('dNotes')?.value??cur.notes??'',regulations:q('dRegulations')?.value??cur.regulations??'',presenceReminderNote:q('dPresenceReminderNote')?.value??cur.presence_reminder_note??''})});if(!quiet)msg(hasStructure?'Zapisano strukturę, sektory i zakresy stanowisk':'Zapisano przygotowanie zawodów');await loadCompetitions();if(!quiet)await refreshCompetitionKeepScroll(id)}catch(e){msg(e.message,'bad')}finally{if(btn){btn.disabled=false}}}
/* V216 — jednoetapowa obsługa nieobecności z obowiązkowym podglądem serwera. */
function renderAbsencePanel(d){
 const c=d.competition,phys=Number(c.bank1_count||0)+Number(c.bank2_count||0),off=new Set(disabledStandList(c)),
   blocked=(d.draws||[]).length>0||(d.results||[]).length>0||(d.resultItems||[]).length>0;
 const people=(d.activeEntries||[]).map(e=>'<option value="'+Number(e.id)+'">'+esc(e.first_name+' '+e.last_name)+'</option>').join('');
 const stands=Array.from({length:phys},(_,i)=>i+1).filter(n=>!off.has(n)).map(n=>'<option value="'+n+'">'+n+' — '+(n<=Number(c.bank1_count||0)?'dolny':'górny')+' brzeg</option>').join('');
 return '<details id="rosterAbsenceDetails" class="card absenceTool" '+(window.__lowcyAbsenceOpen===Number(c.id)?'open':'')+
 ' ontoggle="window.__lowcyAbsenceOpen=this.open?'+Number(c.id)+':0"><summary class="absenceSummary"><b>Nieobecny zawodnik</b><span>Wypisz i wyłącz stanowisko</span></summary><div class="absenceBody">'+
 (blocked?'<div class="absenceBlocked">Istnieją losowania lub wyniki. Ta funkcja niczego nie usunie automatycznie — najpierw rozstrzygnij ich reset.</div>':
 '<div class="grid"><div><label>Zawodnik z listy głównej</label><select id="absenceEntry" onchange="updateAbsencePreview('+c.id+')"><option value="">Wybierz zawodnika</option>'+people+'</select></div>'+
 '<div><label>Stanowisko do wyłączenia</label><select id="absenceStand" onchange="updateAbsencePreview('+c.id+')"><option value="">Wybierz fizyczne stanowisko</option>'+stands+'</select></div></div>'+
 '<div id="absencePreview" class="absencePreview" aria-live="polite">Wybierz zawodnika i stanowisko. Numery i brzegi pozostają bez zmian.</div>'+
 '<button id="absenceApply" type="button" class="warn" disabled onclick="confirmAbsence('+c.id+',event)">Potwierdź nieobecność</button>')+
 '</div></details>';
}
let ABSENCE_REQUEST=0;
async function updateAbsencePreview(id){
 const btn=q('absenceApply'),out=q('absencePreview'),entryId=Number(q('absenceEntry')?.value||0),stand=Number(q('absenceStand')?.value||0);
 if(btn){btn.disabled=true;btn.dataset.previewKey=''}
 const key=String(entryId)+':'+String(stand),request=++ABSENCE_REQUEST;
 if(!entryId||!stand){if(out){out.className='absencePreview';out.textContent='Wybierz zawodnika i stanowisko.'}return}
 if(out)out.textContent='Sprawdzam liczbę miejsc…';
 try{
   const d=await api('/api/admin/competitions/'+id+'/absence',{method:'POST',body:JSON.stringify({entryId,stand,previewOnly:true})});
   if(request!==ABSENCE_REQUEST||key!==String(Number(q('absenceEntry')?.value||0))+':'+String(Number(q('absenceStand')?.value||0)))return;
   if(out){out.className='absencePreview '+(d.ready?'absenceGood':'absenceBad');out.textContent=
     (d.ready?'Po zmianie: ':'Uwaga: ')+d.afterPlayers+' zawodników / '+d.afterAvailable+' dostępnych z '+d.physical+' fizycznych stanowisk. '+(d.issues||[]).join(' ')}
   if(btn){btn.disabled=!d.ready;btn.dataset.previewKey=d.ready?key:''}
 }catch(e){if(out){out.className='absencePreview absenceBad';out.textContent=e.message||'Podgląd niedostępny.'}}
}
async function confirmAbsence(id,ev){
 const entryId=Number(q('absenceEntry')?.value||0),stand=Number(q('absenceStand')?.value||0),btn=q('absenceApply');
 if(!btn||btn.disabled||btn.dataset.previewKey!==String(entryId)+':'+String(stand))return;
 const name=q('absenceEntry')?.selectedOptions?.[0]?.textContent||'zawodnika';
 if(!await appConfirmLegacy('Wypisać '+name+' i wyłączyć stanowisko '+stand+'?\nNumeracja i brzegi się nie zmienią. Konto zawodnika pozostanie.'))return;
 btn.disabled=true;
 try{
  const d=await api('/api/admin/competitions/'+id+'/absence',{method:'POST',body:JSON.stringify({entryId,stand})});
  msg('Nieobecny: '+d.player+'. Stanowisko '+d.excludedStand+' wyłączone. Dostępne: '+d.available+'/'+d.physical+'.');
  await refreshCompetitionKeepScroll(id);await loadCompetitions();await loadPlayers();
 }catch(e){msg(e.message||'Zapis nie powiódł się.','bad');await updateAbsencePreview(id)}
}
function renderRosterTools(d){const c=d.competition;return '<div class="rosterToolsCompact"><details id="rosterImportDetails" class="card rosterToolTile" '+(window.__lowcyRosterImportOpen===Number(c.id)?'open':'')+' ontoggle="window.__lowcyRosterImportOpen=this.open?'+Number(c.id)+':0"><summary class="rosterToolSummary"><b>Wgranie listy zawodników</b><span>Import z zawody.pro</span></summary><div class="rosterToolBody"><p class="small muted">Import i ręczne dopisanie uzupełniają najpierw listę główną do limitu, a nadmiar idzie na rezerwę. Admin może później przenieść rezerwowego na listę główną nawet powyżej limitu.</p><label>Link zawody.pro</label><input id="zproUrl" placeholder="https://www.zawody.pro/competitions/79/details"><button type="button" class="blue" onclick="importZawodyPro('+c.id+',event)">Importuj listę z zawody.pro</button></div></details><details id="rosterManualDetails" class="card rosterToolTile" '+(window.__lowcyRosterManualOpen===Number(c.id)?'open':'')+' ontoggle="window.__lowcyRosterManualOpen=this.open?'+Number(c.id)+':0"><summary class="rosterToolSummary"><b>Ręcznie dopisz zawodnika</b><span>Dodaj jedną osobę</span></summary><div class="rosterToolBody"><div class="grid"><div><label>Imię i nazwisko</label><input id="manualFullName" placeholder="Jan Kowalski"></div><div><label>Telefon — opcjonalnie</label><input id="manualPhone" placeholder="np. 501222333"></div><div><label>Nr Koła PZW — opcjonalnie</label><input id="manualClub"></div><div><label>Hasło — opcjonalnie, jeśli ma się logować</label><input id="manualPassword" type="password"></div><div><label>Gdzie dopisać</label><select id="manualStatus"><option value="AUTO">Auto: główna do limitu, potem rezerwa</option><option value="ACTIVE">Od razu lista główna</option><option value="RESERVE">Od razu rezerwa</option></select></div></div><button type="button" onclick="addManualPlayer('+c.id+',event)">Dopisz zawodnika</button></div></details></div>'}
function importZawodyPro(id,ev){const btn=ev?.target;if(btn){btn.disabled=true;btn.textContent='Importuję...'}try{const url=q('zproUrl').value.trim();api('/api/admin/competitions/'+id+'/import-zawody-pro',{method:'POST',body:JSON.stringify({url})}).then(async d=>{const r=d.result||{};msg('Import: główna '+(r.main||0)+', rezerwa '+(r.reserve||0)+', razem '+(r.imported||0));await refreshCompetitionKeepScroll(id);await loadCompetitions();await loadPlayers();await loadNotifications()}).catch(e=>msg(e.message,'bad')).finally(()=>{if(btn){btn.disabled=false;btn.textContent='Importuj listę z zawody.pro'}})}catch(e){msg(e.message,'bad');if(btn){btn.disabled=false;btn.textContent='Importuj listę z zawody.pro'}}}
async function addManualPlayer(id,ev){const btn=ev?.target;if(btn){btn.disabled=true;btn.textContent='Dopisuję...'}try{const fullName=q('manualFullName').value.trim();if(!fullName)throw new Error('Podaj imię i nazwisko');await api('/api/admin/competitions/'+id+'/players/manual',{method:'POST',body:JSON.stringify({fullName,phone:q('manualPhone').value,pzwClub:q('manualClub').value,password:q('manualPassword').value,entryStatus:q('manualStatus').value})});['manualFullName','manualPhone','manualClub','manualPassword'].forEach(x=>{const el=q(x);if(el)el.value='' });msg('Dopisano zawodnika');await refreshCompetitionKeepScroll(id);await loadCompetitions();await loadPlayers();await loadNotifications()}catch(e){msg(e.message,'bad')}finally{if(btn){btn.disabled=false;btn.textContent='Dopisz zawodnika'}}}
async function setEntryStatus(compId,entryId,action){try{const txt=action==='promote'?'Przenieść na listę główną?':action==='reserve'?'Przenieść na rezerwę?':'Wypisać zawodnika z zawodów?';if(!await appConfirmLegacy(txt))return;await api('/api/admin/competitions/'+compId+'/entries/'+entryId+'/'+action,{method:'POST',body:'{}'});msg('Zmieniono status zawodnika');await refreshCompetitionKeepScroll(compId);await loadCompetitions();await loadPlayers();await loadNotifications()}catch(e){msg(e.message,'bad')}}
async function toggleEntryConfirm(compId,entryId,el){try{if(el)el.disabled=true;const d=await api('/api/admin/competitions/'+compId+'/entries/'+entryId+'/confirm',{method:'POST',body:'{}'});msg(d.confirmed?'Potwierdzono zawodnika':'Cofnięto potwierdzenie');await refreshCompetitionKeepScroll(compId)}catch(e){msg(e.message,'bad');if(el)el.disabled=false}}
async function approveRosterLeaveRequest(requestId,button){
  if(button?.disabled)return;
  if(button)button.disabled=true;
  try{
    const out=await api('/api/admin/leave-requests/'+Number(requestId)+'/approve',{method:'POST',body:'{}'});
    if(CURRENT_DETAIL?.competition?.id==out.competitionId)await refreshCompetitionKeepScroll(out.competitionId);
    await loadNotifications();
    await loadCompetitions();
    msg(out.status==='APPROVED'?'Zawodnik został wypisany':'Prośba została już rozpatrzona');
  }catch(e){msg(e.message,'bad')}
  finally{if(button)button.disabled=false}
}
async function deleteCancelledEntry(compId,entryId,button){
  if(button?.disabled)return;
  if(!await appConfirmLegacy('Usunąć wypisanego zawodnika z listy tych zawodów? Konto zawodnika pozostanie.'))return;
  if(button)button.disabled=true;
  try{
    await api('/api/admin/competitions/'+compId+'/entries/'+entryId,{method:'DELETE'});
    await refreshCompetitionKeepScroll(compId);
    await loadCompetitions();
    msg('Usunięto z listy wypisanych');
  }catch(e){msg(e.message,'bad')}
  finally{if(button)button.disabled=false}
}
function rosterTable(title,rows,compId,kind){
  rows=rows||[];
  let html='<h3 class="rosterSectionTitle">'+title+' <span class="pill">'+rows.length+'</span></h3>';
  if(!rows.length)return html+'<p class="muted small">Brak.</p>';
  const baseButtons=e=>{
    if(kind==='ACTIVE')return '<div class="inlineBtns"><button type="button" class="secondary" onclick="setEntryStatus('+compId+','+e.id+',\'reserve\')">↓ Rezerwa</button><button type="button" class="warn" onclick="setEntryStatus('+compId+','+e.id+',\'cancel\')">Zrezygnuj</button></div>';
    if(kind==='RESERVE')return '<div class="inlineBtns"><button type="button" onclick="setEntryStatus('+compId+','+e.id+',\'promote\')">↑ Główna</button><button type="button" class="warn" onclick="setEntryStatus('+compId+','+e.id+',\'cancel\')">Zrezygnuj</button></div>';
    return '<div class="inlineBtns"><button type="button" class="secondary" onclick="setEntryStatus('+compId+','+e.id+',\'promote\')">Przywróć</button><button type="button" class="warn" onclick="deleteCancelledEntry('+compId+','+e.id+',this)">Usuń</button></div>';
  };
  const makeButtons=e=>{
    const requestId=Number(e.pending_leave_request_id);
    const tile=ME?.role==='ADMIN'&&kind!=='CANCELLED'&&requestId>0
      ?'<button type="button" class="rosterLeaveRequest" onclick="approveRosterLeaveRequest('+requestId+',this)">Prośba o wypisanie<small>Kliknij, aby wypisać</small></button>':'';
    return '<div class="rosterLeaveActions">'+baseButtons(e)+tile+'</div>';
  };
  const confirmBtn=(e,compact=false)=>kind==='ACTIVE'
    ?'<button type="button" class="confirmEntryBtn '+(e.confirmed?'confirmed':'')+'" aria-label="'+(e.confirmed?'Cofnij potwierdzenie obecności':'Potwierdź obecność')+'" onclick="toggleEntryConfirm('+compId+','+e.id+',this)">'+(e.confirmed?(compact?'✓ Obecny':'✓'):'Potwierdź')+'</button>'
    :'';
  const editBtn=e=>{const nm=String((e.first_name||'')+' '+(e.last_name||'')).trim(),safe=encodeURIComponent(nm).replace(/'/g,'%27'),club=encodeURIComponent(e.pzw_club||'').replace(/'/g,'%27'),phone=encodeURIComponent(e.phone||'').replace(/'/g,'%27');return '<button type="button" class="secondary rosterEditNameBtn" onclick="editPlayerName('+Number(e.user_id)+',decodeURIComponent(\''+safe+'\'),decodeURIComponent(\''+club+'\'),decodeURIComponent(\''+phone+'\'))">Edytuj</button>'};
  const callEnabled=kind==='ACTIVE'||kind==='RESERVE';
  const envelope=e=>callEnabled?window.lowcyCommEnvelope(Number(e.user_id),Number(compId),(e.first_name||'')+' '+(e.last_name||'')):'';
  const desktop='<div class="tablewrap adminDesktopOnly"><table><thead><tr><th style="width:46px">Lp.</th><th>Zawodnik</th><th>Telefon</th><th>Koło</th><th>Status</th><th>Potw.</th><th>Akcja</th></tr></thead><tbody>'
    +rows.map((e,idx)=>'<tr data-confirmed="'+Boolean(e.confirmed)+'"><td class="center"><b>'+(idx+1)+'</b></td><td><div class="rosterNameEdit"><b>'+esc(e.first_name+' '+e.last_name)+'</b>'+editBtn(e)+'</div></td><td class="nowrap">'+(callEnabled?'<span class="commPhonePair">'+rosterPhoneControl(e,e.user_id,'rosterPhoneCall')+envelope(e)+'</span>':esc(e.phone||'—'))+'</td><td>'+esc(e.pzw_club||'')+'</td><td>'+statusLabel(e.status)+'</td><td class="center">'+(confirmBtn(e)||'—')+'</td><td>'+makeButtons(e)+'</td></tr>').join('')
    +'</tbody></table></div>';
  const mobile='<div class="adminMobileOnly mobileRosterCompact">'
    +rows.map((e,idx)=>{const club=e.pzw_club?('K'+esc(e.pzw_club)):'',hasCall=Boolean(phoneTelHref(e.phone));return '<div class="mobileRosterCompactRow" data-confirmed="'+Boolean(e.confirmed)+'">'
        +'<div class="mobileRosterCompactHead hasCall"><span class="mobileRosterCompactLp">'+(idx+1)+'</span><div class="mobileRosterCompactIdentity"><b>'+esc(e.first_name+' '+e.last_name)+'</b>'+(club?'<small>'+club+'</small>':'')+editBtn(e)+'</div>'+rosterPhoneControl(e,e.user_id,'mobileRosterCallIcon')+envelope(e)+'</div>'
        +'<div class="mobileRosterCompactActions '+(kind==='ACTIVE'?'threeActions':'twoActions')+'">'+(confirmBtn(e,true)||'')+makeButtons(e)+'</div>'
        +'</div>';}).join('')
    +'</div>';
  return html+desktop+mobile;
}
/* V217: one search/filter applies to desktop and mobile rosters without rerendering cards. */
let ADMIN_ROSTER_SEARCH='', ADMIN_ROSTER_STATUS='ALL';
function normalizeRosterSearch(value){return String(value||'').toLocaleLowerCase('pl').normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/ł/g,'l').trim()}
function setAdminRosterStatus(status){
  ADMIN_ROSTER_STATUS=['ALL','ACTIVE','RESERVE','CANCELLED','PRESENT','UNCONFIRMED'].includes(status)?status:'ALL';
  document.querySelectorAll('#adminRosterEntries .adminRosterFilterBtn').forEach(el=>{
    const selected=el.dataset.status===ADMIN_ROSTER_STATUS;el.classList.toggle('selected',selected);el.setAttribute('aria-pressed',String(selected));
  });
  applyAdminRosterFilter();
}
function applyAdminRosterFilter(){
  const root=q('adminRosterEntries');if(!root)return;
  const input=q('adminRosterSearch');
  if(input)ADMIN_ROSTER_SEARCH=input.value;
  const term=normalizeRosterSearch(ADMIN_ROSTER_SEARCH);
  const counts={ALL:0,ACTIVE:0,PRESENT:0,UNCONFIRMED:0,RESERVE:0,CANCELLED:0};
  let visible=0;
  root.querySelectorAll('.adminRosterGroup').forEach(group=>{
    const kind=group.dataset.kind;
    const presenceMode=ADMIN_ROSTER_STATUS==='PRESENT'||ADMIN_ROSTER_STATUS==='UNCONFIRMED';
    const allow=ADMIN_ROSTER_STATUS==='ALL'||kind===ADMIN_ROSTER_STATUS||(presenceMode&&kind==='ACTIVE');
    const desktop=[...group.querySelectorAll('tbody tr')],mobile=[...group.querySelectorAll('.mobileRosterCompactRow')];
    const count=Math.max(desktop.length,mobile.length);
    let shown=0;
    for(let i=0;i<count;i++){
      const row=desktop[i]||mobile[i],confirmed=String(row?.dataset?.confirmed||'false')==='true',
        matchesTerm=normalizeRosterSearch(row?.textContent||'').includes(term),
        presenceOk=!presenceMode||(ADMIN_ROSTER_STATUS==='PRESENT'?confirmed:!confirmed),
        isMatch=allow&&presenceOk&&matchesTerm;
      if(matchesTerm){counts.ALL++;counts[kind]++;if(kind==='ACTIVE')counts[confirmed?'PRESENT':'UNCONFIRMED']++}
      if(desktop[i])desktop[i].classList.toggle('hidden',!isMatch);
      if(mobile[i])mobile[i].classList.toggle('hidden',!isMatch);
      if(isMatch)shown++;
    }
    group.classList.toggle('hidden',!allow||shown===0);
    const badge=group.querySelector('.rosterSectionTitle .pill');if(badge)badge.textContent=shown;
    visible+=shown;
  });
  root.querySelectorAll('.adminRosterFilterBtn').forEach(button=>{
    const badge=button.querySelector('.adminRosterFilterBadge');
    if(badge)badge.textContent=counts[button.dataset.status]||0;
  });
  const summary=q('adminRosterFilterCount');if(summary)summary.textContent='Widocznych: '+visible;
  const empty=q('adminRosterFilterEmpty');if(empty)empty.classList.toggle('hidden',visible!==0);
}
let ADMIN_INVITE_SEARCH_TIMER=null;
function renderCompetitionInvitationsPanel(c){
  if(!['OPEN','PRIVATE'].includes(c.status))return '';
  const id=Number(c.id);
  return '<details class="adminInvitationPanel" ontoggle="if(this.open)loadAdminInvitationCandidates('+id+')">'
    +'<summary>✉ '+(c.status==='PRIVATE'?'Zaproś zawodników na prywatne zawody':'Zaproś zawodników')+'</summary>'
    +'<div class="adminInvitationBody"><label for="adminInviteSearch">Wybierz osobę z kontem</label>'
    +'<input id="adminInviteSearch" type="search" autocomplete="off" placeholder="Imię, nazwisko lub koło" oninput="scheduleAdminInvitationSearch('+id+')">'
    +'<div id="adminInviteCandidates" aria-live="polite">Otwieram listę kont…</div>'
    +(c.status==='OPEN'?'<button type="button" class="adminInviteAll" onclick="inviteAllCompetitionPlayers('+id+',this)">✉ Zaproś wszystkich zawodników</button>':'')
    +'</div></details>';
}
function scheduleAdminInvitationSearch(id){clearTimeout(ADMIN_INVITE_SEARCH_TIMER);ADMIN_INVITE_SEARCH_TIMER=setTimeout(()=>loadAdminInvitationCandidates(id),220)}
async function loadAdminInvitationCandidates(id){
  const box=q('adminInviteCandidates');if(!box)return;
  try{
    const search=q('adminInviteSearch')?.value||'';
    const d=await api('/api/admin/competitions/'+Number(id)+'/invitations?search='+encodeURIComponent(search));
    if(box!==q('adminInviteCandidates')||search!==(q('adminInviteSearch')?.value||''))return;
    box.innerHTML=(d.players||[]).length?(d.players||[]).map(p=>{
      const state=p.entry_status&&['ACTIVE','RESERVE'].includes(p.entry_status)?'Zapisany':p.invitation_status?'Zaproszony · '+(p.invitation_status==='DECLINED'?'odrzucił':p.invitation_status==='ACCEPTED'?'przyjął':'oczekuje'):'';
      return '<div class="adminInvitePerson"><span><b>'+esc(p.first_name+' '+p.last_name)+'</b><small>'+esc(p.pzw_club||'')+'</small></span>'+(state?'<em>'+esc(state)+'</em>':'<button type="button" onclick="inviteCompetitionPlayer('+Number(id)+','+Number(p.id)+',this)">✉ Zaproś</button>')+'</div>';
    }).join(''):'Brak pasujących kont.';
  }catch(e){box.textContent=e.message||'Nie udało się wczytać kont.'}
}
async function inviteCompetitionPlayer(id,userId,button){
  if(button)button.disabled=true;
  try{const d=await api('/api/admin/competitions/'+Number(id)+'/invitations',{method:'POST',body:JSON.stringify({userId:Number(userId)}),timeoutMs:45000});msg('Zaproszono: '+d.invited+'. Powiadomienie i dymek w aplikacji; PUSH, jeśli włączony.');await loadAdminInvitationCandidates(id)}
  catch(e){msg(e.message,'bad');if(button)button.disabled=false}
}
async function inviteAllCompetitionPlayers(id,button){
  if(!await appConfirmLegacy('Wysłać zaproszenie do wszystkich zawodników z kontem, którzy nie są jeszcze zapisani ani zaproszeni?'))return;
  if(button){button.disabled=true;button.textContent='Wysyłam zaproszenia…'}
  try{const d=await api('/api/admin/competitions/'+Number(id)+'/invitations',{method:'POST',body:JSON.stringify({all:true}),timeoutMs:120000});msg('Wysłano zaproszenia: '+d.invited+' / '+d.eligible+'.');await loadAdminInvitationCandidates(id)}
  catch(e){msg(e.message,'bad')}
  finally{if(button){button.disabled=false;button.textContent='✉ Zaproś wszystkich zawodników'}}
}
function renderEntries(d){
  const c=d.competition;
  const active=d.activeEntries||[],reserve=d.reserveEntries||[],cancelled=d.cancelledEntries||[];
  const present=active.filter(e=>e.confirmed===true||String(e.confirmed).toLowerCase()==='true').length;
  const counts={ALL:active.length+reserve.length+cancelled.length,ACTIVE:active.length,PRESENT:present,UNCONFIRMED:active.length-present,RESERVE:reserve.length,CANCELLED:cancelled.length};
  const choices=[['ALL','Wszyscy'],['ACTIVE','Lista główna'],['PRESENT','Obecni'],['UNCONFIRMED','Niepotwierdzeni'],['RESERVE','Rezerwa'],['CANCELLED','Wypisani']];
  const buttons=choices.map(([status,label])=>'<button type="button" data-status="'+status+'" aria-pressed="'+(status===ADMIN_ROSTER_STATUS)+'" class="adminRosterFilterBtn '+(status===ADMIN_ROSTER_STATUS?'selected':'')+'" onclick="setAdminRosterStatus(\''+status+'\')"><span class="adminRosterFilterLabel">'+label+'</span><span class="adminRosterFilterBadge">'+counts[status]+'</span></button>').join('');
  const group=(kind,label,rows)=>'<section class="adminRosterGroup" data-kind="'+kind+'">'+rosterTable(label,rows||[],c.id,kind)+'</section>';
  return '<div class="card adminRosterEntries" id="adminRosterEntries">'+renderCompetitionInvitationsPanel(c)+'<h2>Panel zapisów — lista główna i rezerwa</h2>'+
    '<div class="adminRosterSearchBar"><label for="adminRosterSearch">Szukaj zawodnika lub koła</label>'+
    '<input id="adminRosterSearch" type="search" autocomplete="off" placeholder="Nazwisko, imię, koło…" value="'+esc(ADMIN_ROSTER_SEARCH)+'" oninput="applyAdminRosterFilter()" aria-label="Szukaj zawodnika na liście">'+
    '<div class="adminRosterFilters" role="group" aria-label="Filtr listy">'+buttons+'</div>'+
    '<div id="adminRosterFilterCount" aria-live="polite" class="adminRosterFilterCount"></div></div>'+
    '<button type="button" class="commGroupBtn" onclick="openAdminMessage(0,'+c.id+',\'\')">✉ Wyślij wiadomość do grupy zawodników</button>'+
    group('ACTIVE','Lista główna — bierze udział w losowaniu',d.activeEntries)+
    group('RESERVE','Lista rezerwowa',d.reserveEntries)+group('CANCELLED','Wypisani',d.cancelledEntries)+
    '<p id="adminRosterFilterEmpty" class="muted hidden">Brak osób pasujących do filtra.</p></div>';
}
function disabledStandList(c){
  let raw=c?.disabled_stands;
  if(typeof raw==='string'){try{raw=JSON.parse(raw)}catch(_){raw=String(raw||'').split(/[;,\s]+/)}}
  if(!Array.isArray(raw))return [];
  const total=Math.max(0,Number(c?.bank1_count||0)+Number(c?.bank2_count||0));
  return [...new Set(raw.map(Number).filter(n=>Number.isInteger(n)&&n>=1&&(!total||n<=total)))].sort((a,b)=>a-b);
}
function isDisabledStand(c,n){return disabledStandList(c).includes(Number(n))}
function activeSectorSize(sec,c){const off=new Set(disabledStandList(c));return [...(sec?.bottom||[]),...(sec?.top||[])].filter(n=>!off.has(Number(n))).length}
function renderDisabledStandsTool(d){
  const c=d.competition,x=rosterCounts(d),disabled=disabledStandList(c),addon=disabled.length>0,total=Math.max(0,Number(c.bank1_count||0)+Number(c.bank2_count||0)),active=Math.max(0,total-disabled.length),hasDraw=(d.draws||[]).length>0,ok=active===x.draw;
  return '<div class="disabledStandsTool '+(ok?'disabledStandsOk':'disabledStandsBad')+'"><div class="disabledStandsHead"><b>WYŁĄCZONE STANOWISKA — opcjonalny dodatek</b><span>Numeracja brzegu zostaje bez zmian.</span></div><div class="disabledStandsRow"><input id="disabledStandsInput" '+(hasDraw?'disabled':'')+' value="'+esc(disabled.join(', '))+'" placeholder="np. 15, 16 albo 1, 30"><button type="button" '+(hasDraw?'disabled':'')+' onclick="saveDisabledStands('+c.id+',event)">Zapisz wyłączenia</button></div><div class="disabledStandsStatus"><b>'+(addon?(active+' aktywnych stanowisk / '+x.draw+' zawodników'):'Dodatek wyłączony — zwykłe losowanie działa bez zmian')+'</b><span>Fizyczne: '+total+' · wyłączone: '+(disabled.length?disabled.join(', '):'brak')+'</span></div>'+(hasDraw?'<div class="small disabledStandsLock">Po wykonanym losowaniu zmiana jest zablokowana. Najpierw użyj RESETU losowania.</div>':'')+'</div>';
}
/* V216: recovery is guarded by the server against overwriting newer work. */
function renderRecoveryAction(d){
 const snap=d.latestRecovery;if(!snap)return '';
 const title=snap.operation==='DRAW_RESET'?'losowania i wyników':'wyników T1/T2';
 return '<div class="recoveryAvailable"><strong>Kopia sprzed usunięcia '+title+'</strong>'+
 '<small>Przywrócenie działa tylko, jeśli od tego czasu nie zmieniono listy, mapy ani wyników.</small>'+
 '<button type="button" class="secondary" onclick="restoreLastRecovery('+Number(d.competition.id)+',event)">Przywróć ostatnią kopię</button></div>';
}
async function restoreLastRecovery(id,ev){
 if(!await appConfirmLegacy('Przywrócić ostatnią kopię? Nie nadpiszemy żadnych nowszych danych.'))return;
 const btn=ev?.currentTarget||ev?.target;if(btn)btn.disabled=true;
 try{
  const d=await api('/api/admin/competitions/'+id+'/recovery/latest',{method:'POST',body:JSON.stringify({confirm:'PRZYWROC_OSTATNIA_KOPIE'})});
  msg('Przywrócono: '+d.restored.draws+' losowań, '+d.restored.results+' wyników i '+d.restored.items+' wpisów wag.');
  await refreshCompetitionKeepScroll(id);await loadNotifications();
 }catch(e){msg(e.message||'Nie można bezpiecznie przywrócić kopii.','bad')}
 finally{if(btn)btn.disabled=false}
}
/* S3: oddzielne sygnały: brak wyniku, wynik 0 g, brak losowania. */
function renderResultsPreflight(d){
 const people=(d.activeEntries||[]).map(e=>({id:Number(e.user_id),name:e.first_name+' '+e.last_name})),
  draws=d.draws||[],results=d.results||[],items=d.resultItems||[];
 const audit=round=>{
  const dr=new Set(draws.filter(x=>Number(x.round)===round).map(x=>Number(x.user_id))),
   res=new Map(results.filter(x=>Number(x.round)===round).map(x=>[Number(x.user_id),x])),
   itm=new Set(items.filter(x=>Number(x.round)===round).map(x=>Number(x.user_id)));
  return {round,missingDraw:people.filter(x=>!dr.has(x.id)),missingResult:people.filter(x=>!res.has(x.id)&&!itm.has(x.id)),
   zero:people.filter(x=>res.has(x.id)&&Number(res.get(x.id).weight||0)===0)};
 };
 const label=arr=>arr.length?arr.map(x=>esc(x.name)).join(', '):'brak';
 return '<details class="card resultPreflight"><summary><b>Kontrola przed publikacją</b> — braki, zera i losowania</summary>'+
 '<div class="resultPreflightBody">'+[audit(1),audit(2)].map(r=>'<section class="resultPreflightRound"><h3>TURA '+r.round+'</h3>'+
 '<div><b>Brak losowania ('+r.missingDraw.length+'):</b> '+label(r.missingDraw)+'</div>'+
 '<div class="'+(r.missingResult.length?'missing':'')+'"><b>Brak zapisanego wyniku ('+r.missingResult.length+'):</b> '+label(r.missingResult)+'</div>'+
 '<div><b>Wynik 0 g ('+r.zero.length+'):</b> '+label(r.zero)+'</div></section>').join('')+
 '<p class="small">Niewysłane wpisy offline pozostają na urządzeniu sędziego. Przed publikacją poproś go o sprawdzenie synchronizacji.</p></div></details>';
}
/* V217: read-only checklist: the server remains authoritative for the draw. */
function renderDrawChecklist(d){
  const c=d.competition,x=rosterCounts(d),total=x.stands,disabled=disabledStandList(c),active=total-disabled.length;
  const layout=sectorLayoutClient(c),covered=new Set(layout.flatMap(sec=>[...(sec.bottom||[]),...(sec.top||[])]).map(Number).filter(n=>!disabled.includes(n)));
  const rounds=[1,2].map(r=>(d.draws||[]).filter(x=>Number(x.round)===r).length);
  const ready=x.draw>0&&active===x.draw&&covered.size===active;
  const reason=!x.draw?'Brak zawodników na liście głównej':active!==x.draw?'Stanowiska: '+active+' / zawodnicy: '+x.draw:'Sektory: '+covered.size+' / stanowiska: '+active;
  const rows=[
    ['Lista główna',x.draw+' osób',x.draw>0],
    ['Dostępne stanowiska',active+' / '+x.draw,active===x.draw&&x.draw>0],
    ['Stanowiska przypisane do sektorów',covered.size+' / '+active,covered.size===active&&active>0],
    ['Stan losowań','T1: '+rounds[0]+' · T2: '+rounds[1],true]
  ];
  return '<details class="drawChecklist '+(ready?'drawChecklistReady':'drawChecklistInvalid')+'" '+(ready?'':'open')+'><summary><span class="drawChecklistTitle">Kontrola przed losowaniem</span><span class="drawChecklistStatus"><b>'+(ready?'✓ GOTOWE':'⚠ NIEZGODNOŚĆ')+'</b><small>'+(ready?'Zawodnicy: '+x.draw+' / stanowiska: '+active:reason)+'</small></span></summary><div class="drawChecklistRows">'+
    rows.map(([label,value,ok])=>'<div class="'+(ok?'ready':'warning')+'"><span>'+label+'</span><b>'+value+'</b></div>').join('')+
    '</div><p>Losowanie jest aktywne dopiero przy zgodnej liczbie zawodników i dostępnych stanowisk. Brzegi i numery fizyczne pozostają niezmienione.</p></details>';
}
function renderDrawPanel(d){
  const c=d.competition,oneRound=Number(c.round_count||2)===1,rounds=oneRound?[1]:[1,2],x=rosterCounts(d),disabled=disabledStandList(c),addon=disabled.length>0,physical=Math.max(0,Number(c.bank1_count||0)+Number(c.bank2_count||0)),available=physical-disabled.length,hasDraw=(d.draws||[]).length>0;
  const hasResults=((d.results||[]).length>0)||((d.resultItems||[]).length>0)||((d.classification?.round1||[]).length>0)||((d.classification?.round2||[]).length>0);
  const ready=available>0&&available===x.draw;
  const normalStructureOk=x.stands===x.draw;
  return '<div class="card"><h2>Losowanie stanowisk</h2>'
    +renderDrawChecklist(d)
    +renderDisabledStandsTool(d)
    +'<div class="card '+((addon?ready:normalStructureOk)?'success-line':'danger-line')+'"><b>Do losowania: '+x.draw+' zawodników z listy głównej.</b><br><span class="small muted">'+(addon?('Stanowiska fizyczne: '+physical+'. Dostępne po wyłączeniach: '+available+'.'):('Stanowiska w strukturze: '+x.stands+'.'))+' Rezerwa nie jest losowana.</span></div>'
    +(oneRound?'<div class="grid"><button type="button" '+(ready?'':'disabled')+' onclick="drawRound('+c.id+',1,event)">Losuj stanowiska</button><button type="button" class="secondary" onclick="publishDraw('+c.id+',event)">Publikuj losowanie</button></div>':'<div class="grid3"><button type="button" '+(ready?'':'disabled')+' onclick="drawRound('+c.id+',1,event)">Losuj T1</button><button type="button" class="blue" '+(ready?'':'disabled')+' onclick="drawRound('+c.id+',2,event)">Losuj T2</button><button type="button" class="secondary" onclick="publishDraw('+c.id+',event)">Publikuj losowanie</button></div>')
    +'<details class="adminDeleteDrawTile dangerousOps"><summary>Operacje awaryjne: reset losowania i wyników</summary><button type="button" class="warn adminDeleteDrawBtn" '+((hasDraw||hasResults)?'':'disabled')+' onclick="resetDraw('+c.id+',event)">USUŃ CAŁE LOSOWANIE + WYNIKI</button><div class="small"><b>Uwaga:</b> usuwa jednocześnie losowanie T1/T2 oraz wszystkie wpisane wyniki T1/T2 i klasyfikację. Zostawia listę zawodników, sektory i ustawienia zawodów. Przed resetem powstaje kopia danych.</div>'+renderRecoveryAction(d)+'</details>'
    +rounds.map(round=>'<details class="adminDrawPreview" '+(window.__lowcyAdminDrawPreview===round?'open':'')+' ontoggle="window.__lowcyAdminDrawPreview=this.open?'+round+':0"><summary>Mapa i sektory — losowanie T'+round+((d.draws||[]).some(x=>Number(x.round)===round)?' ✓':' · oczekuje')+'</summary>'+renderRoundDrawView(d,round,false)+'</details>').join('')+'<details class="adminDrawPreview adminDrawSummary"><summary>'+(oneRound?'Pełna tabela losowania':'Pełna tabela losowania T1 / T2')+'</summary>'+renderDrawTable(d,true)+'</details></div>';
}
async function saveDisabledStands(id,ev){
  const btn=ev?.target;
  try{
    if(btn){btn.disabled=true;btn.textContent='Zapisuję...'}
    const value=String(q('disabledStandsInput')?.value||'').trim();
    const out=await api('/api/admin/competitions/'+id+'/disabled-stands',{method:'PATCH',body:JSON.stringify({disabledStands:value})});
    msg(out.resynced?'Usunięto wyłączenia. Automatycznie dopasowano mapę i sektory: '+out.bank1+' + '+out.bank2+' = '+out.physicalStands+' stanowisk.':out.disabledStands?.length?'Wyłączono: '+out.disabledStands.join(', ')+' · mapa fizyczna '+out.bank1+'+'+out.bank2+' pozostaje bez zmian':'Brak wyłączonych stanowisk');
    await refreshCompetitionKeepScroll(id);
  }catch(e){msg(e.message,'bad')}
  finally{if(btn){btn.disabled=false;btn.textContent='Zapisz wyłączenia'}}
}

async function drawRound(id,round,ev){const btn=ev?.target;try{if(!await appConfirmLegacy('Wykonać losowanie T'+round+' dla aktualnej listy głównej? Poprzednie T'+round+' zostanie zastąpione. Powiadomienia pójdą dopiero po kliknięciu Publikuj losowanie.'))return;if(btn){btn.disabled=true;btn.textContent='Losuję...'}await api('/api/admin/competitions/'+id+'/draw/'+round,{method:'POST',body:'{}'});msg('Wylosowano T'+round+' — bez publikacji');await refreshCompetitionKeepScroll(id);await loadNotifications()}catch(e){msg(e.message,'bad')}finally{if(btn){btn.disabled=false;btn.textContent='Losuj T'+round}}}
async function publishDraw(id,ev){const btn=ev?.target;try{if(!await appConfirmLegacy('Opublikować losowanie i wysłać powiadomienia zawodnikom?'))return;if(btn){btn.disabled=true;btn.textContent='Publikuję...'}const d=await api('/api/admin/competitions/'+id+'/draw/publish',{method:'POST',body:'{}'});msg('Opublikowano losowanie. Powiadomiono: '+d.notified);await refreshCompetitionKeepScroll(id);await loadNotifications()}catch(e){msg(e.message,'bad')}finally{if(btn){btn.disabled=false;btn.textContent='Publikuj losowanie'}}}
async function resetDraw(id,ev){const btn=ev?.target;try{if(!await appConfirmLegacy('USUNĄĆ CAŁE LOSOWANIE I WYNIKI?\n\nZostaną usunięte:\n• losowanie T1 i T2,\n• wszystkie wpisy wag i BF,\n• wyniki T1 i T2,\n• klasyfikacja końcowa.\n\nLista zawodników, sektory i ustawienia zawodów zostaną zachowane.'))return;if(btn){btn.disabled=true;btn.textContent='Usuwam losowanie i wyniki...'}const d=await api('/api/admin/competitions/'+id+'/draw',{method:'DELETE',body:JSON.stringify({confirm:'RESET_LOSOWANIA'})});msg('Usunięto losowanie i wyniki. Kopia nr '+(d.recoveryId||'—')+'. Losowania: '+d.deletedDraws+', wpisy wag: '+d.deletedItems+', wyniki: '+d.deletedResults);await refreshCompetitionKeepScroll(id);await loadNotifications()}catch(e){msg(e.message,'bad')}finally{if(btn){btn.disabled=false;btn.textContent='USUŃ CAŁE LOSOWANIE + WYNIKI'}}}
function renderDrawTable(d,admin){const entries=(d.activeEntries||[]);const dm1=drawMap(1),dm2=drawMap(2);if(!entries.length)return '<p class="muted">Brak aktywnych zawodników.</p>';const desktop='<div class="tablewrap adminDesktopOnly"><table><thead><tr><th style="width:46px">Lp.</th><th>Zawodnik</th><th>T1 stan.</th><th>T1 sektor</th><th>T2 stan.</th><th>T2 sektor</th></tr></thead><tbody>'+entries.map((e,idx)=>{const a=dm1[Number(e.user_id)],b=dm2[Number(e.user_id)];const mine=Number(e.user_id)===Number(ME.id);return '<tr class="'+(mine?'mine':'')+'"><td class="center"><b>'+(idx+1)+'</b></td><td><b>'+esc(e.first_name+' '+e.last_name)+'</b></td><td class="nowrap">'+(a?esc(a.stand):'—')+'</td><td>'+(a?esc(a.sector):'—')+'</td><td class="nowrap">'+(b?esc(b.stand):'—')+'</td><td>'+(b?esc(b.sector):'—')+'</td></tr>'}).join('')+'</tbody></table></div>';const mobile='<div class="adminMobileOnly mobileDrawSummary">'+entries.map((e,idx)=>{const a=dm1[Number(e.user_id)],b=dm2[Number(e.user_id)];return '<article class="mobileAdminCard"><div class="mobileAdminCardHead"><span class="mobileLp">'+(idx+1)+'</span><b>'+esc(e.first_name+' '+e.last_name)+'</b></div><div class="mobileDrawPair"><div><small>T1</small><b>'+(a?esc(a.stand):'—')+'</b><span>Sektor '+(a?esc(a.sector):'—')+'</span></div><div><small>T2</small><b>'+(b?esc(b.stand):'—')+'</b><span>Sektor '+(b?esc(b.sector):'—')+'</span></div></div></article>'}).join('')+'</div>';return desktop+mobile}
function sectorSizesClient(total,n,mode){total=Math.max(1,Number(total||1));n=Math.max(1,Math.min(26,Number(n||1),total));const base=Math.floor(total/n),rem=total%n;return Array.from({length:n},(_,i)=>base+(i>=n-rem?1:0))}
function autoBankSplitClient(total,mode){total=Math.max(1,Number(total||1));if(mode==='ONE_BANK')return [total,0];return [Math.ceil(total/2),Math.floor(total/2)]}
function rosterTargetForStructure(){const active=Number(CURRENT_DETAIL?.rosterCounts?.active_count||CURRENT_DETAIL?.activeEntries?.length||0),limit=Number(q('dLimit')?.value||CURRENT_DETAIL?.competition?.limit_places||0);return Math.max(1,active||limit||1)}
function autoBankSplitClient(total,mode){total=Math.max(1,Number(total||1));if(mode==='ONE_BANK')return [total,0];return [Math.ceil(total/2),Math.floor(total/2)]}
function draftCompetition(){const c=Object.assign({},CURRENT_DETAIL.competition);c.map_mode=q('dMapMode')?.value||c.map_mode;c.bank1_count=Number(q('dBank1')?.value||0);c.bank2_count=Number(q('dBank2')?.value||0);c.sectors_count=Number(q('dSectors')?.value||1);c.limit_places=Number(q('dLimit')?.value||c.limit_places||0);if(SECTOR_MANUAL_DRAFT!==undefined)c.sector_layout=SECTOR_MANUAL_DRAFT;return c}
function liveCountUpdate(){const el=q('liveCountPanel');if(!el||!CURRENT_DETAIL)return;const d={competition:draftCompetition(),rosterCounts:CURRENT_DETAIL.rosterCounts,activeEntries:CURRENT_DETAIL.activeEntries};el.innerHTML=renderCountPanelInner(d)}
function scheduleStructureSave(){/* auto-zapis struktury wyłączony: zapis tylko przyciskiem, bez pętli przewijania */}
function autoFillBanksFromRoster(saveNow=false,ev){if(ev){ev.preventDefault&&ev.preventDefault();ev.stopPropagation&&ev.stopPropagation()}if(CURRENT_DETAIL&&disabledStandList(CURRENT_DETAIL.competition).length){if(q('dAutoBanks'))q('dAutoBanks').checked=false;msg('Wyłączone stanowiska: fizyczna mapa pozostaje bez zmian.');updateStructurePreview(false);return;}SECTOR_MANUAL_DRAFT=null;const c=draftCompetition();const target=rosterTargetForStructure();const sp=autoBankSplitClient(target,c.map_mode);if(q('dBank1'))q('dBank1').value=sp[0];if(q('dBank2'))q('dBank2').value=sp[1];updateStructurePreview(true);if(saveNow===true)scheduleStructureSave();}
function setupStructureAuto(compId){STRUCTURE_READY=false;['dMapMode','dBank1','dBank2','dSectors','dLimit'].forEach(id=>{const el=q(id);if(!el||el.dataset.autoReady)return;el.dataset.autoReady='1';const changed=()=>{SECTOR_MANUAL_DRAFT=null;if((id==='dBank1'||id==='dBank2')&&q('dAutoBanks'))q('dAutoBanks').checked=false;if(q('dAutoBanks')?.checked&&(id==='dMapMode'||id==='dLimit'))autoFillBanksFromRoster(false);else updateStructurePreview(true)};el.addEventListener('input',changed);el.addEventListener('change',changed);});const auto=q('dAutoBanks');if(auto&&!auto.dataset.autoReady){auto.dataset.autoReady='1';auto.addEventListener('change',()=>{if(auto.checked)autoFillBanksFromRoster(false);else updateStructurePreview(false);});}if(q('dAutoBanks')?.checked)autoFillBanksFromRoster(false);else updateStructurePreview(false);setTimeout(()=>{STRUCTURE_READY=true},120);}
function updateStructurePreview(resetCards=false){if(!CURRENT_DETAIL||!q('structurePreview'))return;const d=JSON.parse(JSON.stringify(CURRENT_DETAIL));d.competition=draftCompetition();if(resetCards)d.competition.sector_layout=null;q('structurePreview').innerHTML=renderMap(d);const mobile=q('structurePreviewMobile');if(mobile)mobile.innerHTML=renderAdminMobileStructurePreview(d);const cards=q('sectorCardsWrap');if(cards&&resetCards)cards.innerHTML=renderSectorCards(d.competition);liveCountUpdate();const x=rosterCounts({competition:d.competition,rosterCounts:CURRENT_DETAIL.rosterCounts,activeEntries:CURRENT_DETAIL.activeEntries});const hint=q('structureHint');if(hint){const off=disabledStandList(d.competition).length,available=x.stands-off;hint.innerHTML='Cel: <b>'+x.draw+'</b> do losowania, limit: <b>'+x.limit+'</b>, fizyczne: <b>'+x.stands+'</b>, wyłączone: <b>'+off+'</b>, dostępne: <b>'+available+'</b>. '+(available===x.draw?'Zgodne.':off?'Za mało dostępnych stanowisk — sprawdź fizyczną mapę.':'Różnica — kliknij Auto dopasuj albo popraw liczbę stanowisk.');}const status=q('sectorEditStatus');if(status&&resetCards){status.className='small muted';status.textContent='Podział automatyczny — możesz teraz wpisać własne zakresy.'}}
function visualColumnCountClient(c){const b1=Math.max(0,Number(c.bank1_count||0)),b2=Math.max(0,Number(c.bank2_count||0));return Math.max(1,b1+b2)}
function allocateBottomCountsClient(sizes,b1,b2,mode){b1=Math.max(0,Number(b1||0));b2=Math.max(0,Number(b2||0));const total=Math.max(1,b1+b2);if((mode||'TWO_OPPOSITE')==='ONE_BANK')return sizes.slice();const raw=sizes.map((s,i)=>({i,size:s,val:s*b1/total}));const bottom=raw.map(x=>Math.max(0,Math.min(x.size,Math.floor(x.val))));let diff=b1-bottom.reduce((a,b)=>a+b,0);if(diff>0){const altRank=i=>(i%2===0?Math.floor(i/2):Math.ceil(raw.length/2)+Math.floor(i/2));const order=raw.slice().sort((a,b)=>((b.val-Math.floor(b.val))-(a.val-Math.floor(a.val)))||(((mode||'TWO_OPPOSITE')==='TWO_OPPOSITE')?(altRank(a.i)-altRank(b.i)):(a.i-b.i)));let guard=0;while(diff>0&&guard++<1000){let changed=false;for(const x of order){if(diff<=0)break;if(bottom[x.i]<x.size){bottom[x.i]++;diff--;changed=true}}if(!changed)break}}else if(diff<0){const order=raw.slice().sort((a,b)=>((a.val-Math.floor(a.val))-(b.val-Math.floor(b.val)))||b.i-a.i);let guard=0;while(diff<0&&guard++<1000){let changed=false;for(const x of order){if(diff>=0)break;if(bottom[x.i]>0){bottom[x.i]--;diff++;changed=true}}if(!changed)break}}return bottom}
function parseStandSpecClient(value){const out=[];for(const token of String(value||'').split(/[;,]+/).map(x=>x.trim()).filter(Boolean)){const m=token.match(/^(\d+)\s*[-–—]\s*(\d+)$/);if(m){const a=Number(m[1]),b=Number(m[2]),step=a<=b?1:-1;for(let n=a;;n+=step){out.push(n);if(n===b)break}}else if(/^\d+$/.test(token))out.push(Number(token));else throw new Error('Nieprawidłowy zapis: „'+token+'”')}return out}
function normalizeSectorLayoutClient(raw,c){if(raw===null||raw===undefined||raw==='')return null;if(typeof raw==='string'){try{raw=JSON.parse(raw)}catch(_){throw new Error('Nieprawidłowe dane sektorów')}}const total=Math.max(1,Number(c.bank1_count||0)+Number(c.bank2_count||0)),count=Math.max(1,Number(c.sectors_count||1));if(!Array.isArray(raw)||raw.length!==count)throw new Error('Liczba paneli musi być taka sama jak liczba sektorów');const used=new Map(),names=new Set(),out=[];raw.forEach((item,idx)=>{const name=String(item?.name??item?.letter??'').trim()||String.fromCharCode(65+idx),key=name.toLocaleUpperCase('pl');if(names.has(key))throw new Error('Powtórzona nazwa sektora: '+name);names.add(key);const stands=Array.isArray(item?.stands)?item.stands.map(Number):parseStandSpecClient(item?.range??item?.stands);if(!stands.length)throw new Error('Sektor '+name+' nie ma stanowisk');const own=new Set();for(const stand of stands){if(!Number.isInteger(stand)||stand<1||stand>total)throw new Error('Stanowisko '+stand+' jest poza zakresem 1–'+total);if(own.has(stand))throw new Error('Stanowisko '+stand+' powtarza się w sektorze '+name);if(used.has(stand))throw new Error('Stanowisko '+stand+' jest już w sektorze '+used.get(stand));own.add(stand);used.set(stand,name)}out.push({name,stands:Array.from(own).sort((a,b)=>a-b)})});const missing=[];for(let n=1;n<=total;n++)if(!used.has(n))missing.push(n);if(missing.length)throw new Error('Brakuje stanowisk: '+missing.join(', '));return out}
function customSectorLayoutClient(c){let raw=c.sector_layout;if(SECTOR_MANUAL_DRAFT!==undefined&&!c.__roundSectorRound)raw=SECTOR_MANUAL_DRAFT;let normalized;try{normalized=c.__historicalDrawOnly?raw:normalizeSectorLayoutClient(raw,c)}catch(_){return null}if(!normalized)return null;const b1=Math.max(0,Number(c.bank1_count||0)),opposite=(c.map_mode||'TWO_OPPOSITE')==='TWO_OPPOSITE';return normalized.map(item=>{const bottom=item.stands.filter(n=>n<=b1).sort((a,b)=>a-b),top=item.stands.filter(n=>n>b1).sort((a,b)=>opposite?b-a:a-b);return {letter:item.name,size:item.stands.length,bottomCount:bottom.length,topCount:top.length,bottom,top}})}
function alongSectorCountsClient(sectors,b1,b2){sectors=Math.max(1,Number(sectors||1));b1=Math.max(0,Number(b1||0));b2=Math.max(0,Number(b2||0));if(!b2)return[sectors,0];if(!b1)return[0,sectors];if(sectors===1)return[1,0];let best=null;for(let first=1;first<sectors;first++){const second=sectors-first;if(first>b1||second>b2)continue;const sizes=sectorSizesClient(b1,first,'ONE_BANK').concat(sectorSizesClient(b2,second,'ONE_BANK')),spread=Math.max(...sizes)-Math.min(...sizes),score=spread*100+Math.abs(first/sectors-b1/(b1+b2));if(!best||score<best.score)best={first,second,score}}if(best)return[best.first,best.second];const first=Math.max(1,Math.min(sectors-1,Math.round(sectors*b1/(b1+b2))));return[first,sectors-first]}
function autoSectorLayoutWithDisabledClient(c){
  const disabled=new Set(disabledStandList(c));
  if(!disabled.size)return null;
  const b1=Math.max(0,Number(c.bank1_count||0)),b2=Math.max(0,Number(c.bank2_count||0)),mode=c.map_mode||'TWO_OPPOSITE';
  const activeBottom=[],activeTopAsc=[];
  for(let n=1;n<=b1;n++)if(!disabled.has(n))activeBottom.push(n);
  for(let n=b1+1;n<=b1+b2;n++)if(!disabled.has(n))activeTopAsc.push(n);
  const activeTotal=activeBottom.length+activeTopAsc.length;
  if(!activeTotal)return null;
  const sectorCount=Math.min(Math.max(1,Number(c.sectors_count||1)),activeTotal),out=[];
  if(mode==='TWO_ALONG'&&sectorCount>1&&activeBottom.length&&activeTopAsc.length){
    const counts=alongSectorCountsClient(sectorCount,activeBottom.length,activeTopAsc.length);
    const bottomSizes=sectorSizesClient(activeBottom.length,counts[0],'ONE_BANK'),topSizes=sectorSizesClient(activeTopAsc.length,counts[1],'ONE_BANK');
    let bi=0,ti=0,idx=0;
    for(const size of bottomSizes){const bottom=activeBottom.slice(bi,bi+size);bi+=size;out.push({letter:String.fromCharCode(65+idx++),size,bottomCount:size,topCount:0,bottom,top:[]})}
    for(const size of topSizes){const top=activeTopAsc.slice(ti,ti+size);ti+=size;out.push({letter:String.fromCharCode(65+idx++),size,bottomCount:0,topCount:size,bottom:[],top})}
  }else{
    const sizes=sectorSizesClient(activeTotal,sectorCount,mode);
    const bottomCounts=mode==='ONE_BANK'?sizes.slice():allocateBottomCountsClient(sizes,activeBottom.length,activeTopAsc.length,mode);
    const topOrder=mode==='TWO_OPPOSITE'?activeTopAsc.slice().sort((a,b)=>b-a):activeTopAsc.slice();
    let bi=0,ti=0;
    sizes.forEach((size,idx)=>{
      const bottomCount=mode==='ONE_BANK'?size:Math.max(0,Math.min(size,bottomCounts[idx]||0)),topCount=mode==='ONE_BANK'?0:Math.max(0,size-bottomCount);
      const bottom=activeBottom.slice(bi,bi+bottomCount);bi+=bottomCount;
      const top=topOrder.slice(ti,ti+topCount);ti+=topCount;
      out.push({letter:String.fromCharCode(65+idx),size,bottomCount,topCount,bottom,top});
    });
  }
  const owner=new Map();
  out.forEach((sec,idx)=>{sec.bottom.forEach(n=>owner.set(Number(n),idx));sec.top.forEach(n=>owner.set(Number(n),idx))});
  [...disabled].sort((a,b)=>a-b).forEach(stand=>{
    const bank=stand<=b1?1:2;let best=-1,dist=Infinity;
    for(const [n,idx] of owner.entries()){if((n<=b1?1:2)!==bank)continue;const d=Math.abs(Number(n)-Number(stand));if(d<dist||(d===dist&&(best<0||idx<best))){dist=d;best=idx}}
    if(best<0)best=bank===1?0:Math.max(0,out.length-1);
    if(bank===1)out[best].bottom.push(stand);else out[best].top.push(stand);
  });
  out.forEach(sec=>{sec.bottom.sort((a,b)=>a-b);sec.top.sort((a,b)=>mode==='TWO_OPPOSITE'?b-a:a-b);sec.visualSize=sec.bottom.length+sec.top.length});
  return out;
}
function sectorLayoutClient(c){const custom=customSectorLayoutClient(c);if(custom)return custom;const disabledAuto=autoSectorLayoutWithDisabledClient(c);if(disabledAuto)return disabledAuto;const b1=Math.max(0,Number(c.bank1_count||0)),b2=Math.max(0,Number(c.bank2_count||0)),total=Math.max(1,b1+b2),mode=c.map_mode||'TWO_OPPOSITE',sectorCount=Math.min(Math.max(1,Number(c.sectors_count||1)),total);if(mode==='TWO_ALONG'&&sectorCount>1&&b1>0&&b2>0){const counts=alongSectorCountsClient(sectorCount,b1,b2),bottomSizes=sectorSizesClient(b1,counts[0],'ONE_BANK'),topSizes=sectorSizesClient(b2,counts[1],'ONE_BANK');let bottomCursor=1,topCursor=b1+1,idx=0;const out=[];for(const size of bottomSizes){const bottom=[];for(let i=0;i<size;i++)bottom.push(bottomCursor++);out.push({letter:String.fromCharCode(65+idx++),size,bottomCount:size,topCount:0,bottom,top:[]})}for(const size of topSizes){const top=[];for(let i=0;i<size;i++)top.push(topCursor++);out.push({letter:String.fromCharCode(65+idx++),size,bottomCount:0,topCount:size,bottom:[],top})}return out}const sizes=sectorSizesClient(total,sectorCount,mode),bottomCounts=allocateBottomCountsClient(sizes,b1,b2,mode);let bottomCursor=1,topCursorDesc=b1+b2;return sizes.map((size,idx)=>{const letter=String.fromCharCode(65+idx),bottomCount=mode==='ONE_BANK'?size:Math.max(0,Math.min(size,bottomCounts[idx]||0)),topCount=mode==='ONE_BANK'?0:Math.max(0,size-bottomCount),bottom=[],top=[];for(let i=0;i<bottomCount;i++)if(bottomCursor<=b1)bottom.push(bottomCursor++);for(let i=0;i<topCount;i++)if(topCursorDesc>b1)top.push(topCursorDesc--);return{letter,size,bottomCount,topCount,bottom,top}})}
function balancedColumnSpansClient(cols,sectors){const sizes=sectorSizesClient(cols,sectors,'ONE_BANK');let cursor=1;return sizes.map((w,i)=>{const o={letter:String.fromCharCode(65+i),start:cursor,end:cursor+w-1,width:w};cursor+=w;return o})}
function standColumnClient(stand,c){stand=Number(stand);let cursor=1;for(const sec of sectorLayoutClient(c)){if(sec.bottom.includes(stand)||sec.top.includes(stand))return cursor;cursor+=(sec.visualSize||sec.size)}return 1}
function sectorSpansClient(c){return sectorLayoutClient(c).map((s,i)=>({letter:s.letter,start:i+1,end:i+1,width:s.size,size:s.size,bottom:s.bottom,top:s.top}))}
function sectorForColumnClient(col,spans){return spans[Math.max(0,Math.min(spans.length-1,Number(col||1)-1))]?.letter||'A'}
function sectorMapClient(c){const m={};for(const sec of sectorLayoutClient(c)){for(const n of sec.bottom)m[Number(n)]=sec.letter;for(const n of sec.top)m[Number(n)]=sec.letter}return m}
function sectorForStandClient(stand,c){return sectorMapClient(c)[Number(stand)]||'A'}
function sectorRangesData(c){return sectorLayoutClient(c).map(sec=>{const stands=[...sec.bottom,...sec.top].sort((a,b)=>a-b);return {letter:sec.letter,stands,size:activeSectorSize(sec,c),bottom:sec.bottom,top:sec.top,width:(sec.visualSize||sec.size)}})}
function compactRange(arr){const asc=Array.from(new Set((arr||[]).map(Number).filter(Number.isFinite))).sort((a,b)=>a-b);if(!asc.length)return '—';const parts=[];let start=asc[0],prev=asc[0];for(let i=1;i<=asc.length;i++){const n=asc[i];if(n===prev+1){prev=n;continue}parts.push(start===prev?String(start):start+'-'+prev);start=n;prev=n}return parts.join(', ')}
function renderSectorRanges(c){const ranges=sectorRangesData(c);let txt=c.__roundSectorRound?'Podział według losowania T'+c.__roundSectorRound+'. ':(Array.isArray(c.sector_layout)||Array.isArray(SECTOR_MANUAL_DRAFT)?'Ręczny podział sektorów. ':'Automatyczny podział sektorów. ');if((c.map_mode||'TWO_OPPOSITE')==='ONE_BANK'){txt+=ranges.map(r=>r.letter+' ('+r.size+' stanowisk): '+compactRange(r.bottom)).join(' • ')}else if((c.map_mode||'TWO_OPPOSITE')==='TWO_ALONG'){txt+=ranges.map(r=>r.letter+' ('+r.size+' stanowisk): '+(r.bottom.length?'brzeg 1 '+compactRange(r.bottom):'brzeg 2 '+compactRange(r.top))).join(' • ')}else{txt+=ranges.map(r=>r.letter+' ('+r.size+' os.): dół '+compactRange(r.bottom)+' / góra '+compactRange(r.top)).join(' • ')}return '<div class="sectorSummary">'+esc(txt)+'</div>'}
function sectorColorClass(letter,c){const layout=sectorLayoutClient(c),idx=Math.max(0,layout.findIndex(s=>String(s.letter)===String(letter))),colors=['A','B','C','D','E','F','G','H'];return 'sectorFill-'+colors[idx%colors.length]}
function renderStandCell(n,c,drawStands,own1,own2,empty=false){if(empty)return '<div class="standCell empty"></div>';const sec=sectorForStandClient(n,c),off=isDisabledStand(c,n);let cls='standCell '+sectorColorClass(sec,c)+' '+(drawStands.has(Number(n))?'occ':'')+(off?' disabledStand':'');const t1=own1&&Number(own1.stand)===Number(n),t2=own2&&Number(own2.stand)===Number(n);if(t1&&t2)cls+=' both';else if(t1)cls+=' t1';else if(t2)cls+=' t2';return '<div class="'+cls+'"><b>'+n+'</b>'+(off?'<small>WYŁ.</small>':'')+'</div>'}
function mapMinWidth(c){const total=Math.max(1,Number(c.bank1_count||0)+Number(c.bank2_count||0));return Math.max(640,total*34)}

function renderFixedOppositeBankRow(c,which,drawStands,own1,own2){
  const b1=Math.max(0,Number(c.bank1_count||0)),b2=Math.max(0,Number(c.bank2_count||0)),minw=mapMinWidth(c);
  const arr=which==='top'
    ? Array.from({length:b2},(_,i)=>b1+b2-i)
    : Array.from({length:b1},(_,i)=>i+1);
  return '<div class="standRow fixedPhysicalBankRow" style="min-width:'+minw+'px;grid-template-columns:repeat('+Math.max(1,arr.length)+',minmax(32px,1fr))">'+arr.map(n=>renderStandCell(n,c,drawStands,own1,own2)).join('')+'</div>';
}
function renderOppositeSectorBandForBank(c,which){
  const layout=sectorLayoutClient(c),minw=mapMinWidth(c);
  let html='<div class="sectorFlexRow sectorBand clean fixedPhysicalSectorBand" style="min-width:'+minw+'px">';
  for(const sec of layout){
    const arr=which==='top'?sec.top:sec.bottom;
    if(!arr.length)continue;
    const people=activeSectorSize(sec,c);
    html+='<div class="sectorBlock '+sectorColorClass(sec.letter,c)+'" style="flex:'+arr.length+' 0 0"><div class="sectorWord">SEKTOR</div><div class="sectorLetter">'+esc(sec.letter)+'</div><div class="sectorPeople">'+people+' stanowisk</div></div>';
  }
  return html+'</div>';
}
function renderBankGroupRow(c,which,drawStands,own1,own2){const layout=sectorLayoutClient(c),minw=mapMinWidth(c);let html='<div class="sectorFlexRow standFlex" style="min-width:'+minw+'px">';for(const sec of layout){const arr=which==='top'?sec.top:sec.bottom;const count=Math.max(1,arr.length);html+='<div class="sectorGroup" style="flex:'+(sec.visualSize||sec.size)+' 0 0;grid-template-columns:repeat('+count+',minmax(32px,1fr))">';if(arr.length){for(const n of arr)html+=renderStandCell(n,c,drawStands,own1,own2)}else html+=renderStandCell(0,c,drawStands,own1,own2,true);html+='</div>'}return html+'</div>'}
function renderOneBankRow(c,drawStands,own1,own2){const layout=sectorLayoutClient(c),minw=mapMinWidth(c);let html='<div class="sectorFlexRow standFlex" style="min-width:'+minw+'px">';for(const sec of layout){const arr=sec.bottom;html+='<div class="sectorGroup" style="flex:'+(sec.visualSize||sec.size)+' 0 0;grid-template-columns:repeat('+Math.max(1,arr.length)+',minmax(32px,1fr))">';for(const n of arr)html+=renderStandCell(n,c,drawStands,own1,own2);html+='</div>'}return html+'</div>'}
function renderSectorBand(c){const layout=sectorLayoutClient(c),minw=mapMinWidth(c);let html='<div class="sectorFlexRow sectorBand clean" style="min-width:'+minw+'px">';for(const sec of layout){const people=activeSectorSize(sec,c),physicalWidth=sec.visualSize||sec.size;html+='<div class="sectorBlock '+sectorColorClass(sec.letter,c)+'" style="flex:'+physicalWidth+' 0 0"><div class="sectorWord">SEKTOR</div><div class="sectorLetter">'+esc(sec.letter)+'</div><div class="sectorPeople">'+people+' stanowisk</div></div>'}return html+'</div>'}
function renderAlongBankRow(c,which,drawStands,own1,own2){const layout=sectorLayoutClient(c).filter(sec=>(which==='top'?sec.top:sec.bottom).length),bankCount=which==='top'?Number(c.bank2_count||0):Number(c.bank1_count||0),minw=Math.max(640,bankCount*60);let html='<div class="sectorFlexRow standFlex" style="min-width:'+minw+'px">';for(const sec of layout){const arr=which==='top'?sec.top:sec.bottom;html+='<div class="sectorGroup" style="flex:'+arr.length+' 0 0;grid-template-columns:repeat('+arr.length+',minmax(44px,1fr))">';for(const n of arr)html+=renderStandCell(n,c,drawStands,own1,own2);html+='</div>'}return html+'</div>'}
function renderAlongSectorBand(c,which){const layout=sectorLayoutClient(c).filter(sec=>(which==='top'?sec.top:sec.bottom).length),bankCount=which==='top'?Number(c.bank2_count||0):Number(c.bank1_count||0),minw=Math.max(640,bankCount*60),off=new Set(disabledStandList(c));let html='<div class="sectorFlexRow sectorBand clean" style="min-width:'+minw+'px">';for(const sec of layout){const arr=which==='top'?sec.top:sec.bottom,size=arr.length,people=arr.filter(n=>!off.has(Number(n))).length;html+='<div class="sectorBlock '+sectorColorClass(sec.letter,c)+'" style="flex:'+size+' 0 0"><div class="sectorWord">SEKTOR</div><div class="sectorLetter">'+esc(sec.letter)+'</div><div class="sectorPeople">'+people+' stanowisk</div></div>'}return html+'</div>'}
function renderMap(d){const c=d.competition;const own1=myDraw(1),own2=myDraw(2);const drawStands=new Set((d.draws||[]).map(x=>Number(x.stand)));const commonW=mapMinWidth(c),alongW=Math.max(640,Math.max(Number(c.bank1_count||0),Number(c.bank2_count||0))*60);let html='<div class="sectorMap">';if(c.map_mode==='ONE_BANK'){html+='<div class="mapTitle">SEKTORY NA JEDNYM BRZEGU</div>'+renderOneBankRow(c,drawStands,own1,own2)+renderSectorBand(c)}else if(c.map_mode==='TWO_ALONG'){html+='<div class="mapTitle">SEKTORY WZDŁUŻ DWÓCH BRZEGÓW</div><div class="bankLabel">BRZEG 2</div>'+renderAlongBankRow(c,'top',drawStands,own1,own2)+renderAlongSectorBand(c,'top')+'<div class="water" style="min-width:'+alongW+'px">WODA</div>'+renderAlongSectorBand(c,'bottom')+renderAlongBankRow(c,'bottom',drawStands,own1,own2)+'<div class="bankLabel bankLabelBottom">BRZEG 1</div>'}else{const fixed=disabledStandList(c).length>0;if(fixed)html+='<div class="bankLabel">BRZEG GÓRNY</div>'+renderFixedOppositeBankRow(c,'top',drawStands,own1,own2)+renderOppositeSectorBandForBank(c,'top')+'<div class="water" style="min-width:'+commonW+'px">'+esc(c.fishery||'Łowisko')+'</div>'+renderOppositeSectorBandForBank(c,'bottom')+renderFixedOppositeBankRow(c,'bottom',drawStands,own1,own2)+'<div class="bankLabel bankLabelBottom">BRZEG DOLNY</div>';else html+='<div class="bankLabel">BRZEG GÓRNY</div>'+renderBankGroupRow(c,'top',drawStands,own1,own2)+renderSectorBand(c)+'<div class="water" style="min-width:'+commonW+'px">'+esc(c.fishery||'Łowisko')+'</div>'+renderSectorBand(c)+renderBankGroupRow(c,'bottom',drawStands,own1,own2)+'<div class="bankLabel bankLabelBottom">BRZEG DOLNY</div>'}html+=renderSectorRanges(c)+'<p class="small muted"><span class="tag t1tag">czerwony = Twoje T1</span> <span class="tag t2tag">niebieski = Twoje T2</span></p></div>';return html}
function renderAdminMobileStructurePreview(d){
  const c=d.competition;
  const count=c.map_mode==='ONE_BANK'?Number(c.bank1_count||0):Math.max(Number(c.bank1_count||0),Number(c.bank2_count||0));
  const minWidth=Math.max(280,count*18);
  const map=renderMap(d).replace(/minmax\((?:32|44)px,1fr\)/g,'minmax(0,1fr)');
  return '<div class="adminMobileOverviewScroll"><div class="adminMobileOverviewCanvas" style="min-width:'+minWidth+'px">'+map+'</div></div><p class="adminOverviewHint">Całe łowisko i podział na sektory. Przy dużej liczbie stanowisk przesuń mapę w bok.</p><details class="adminSectorDetailToggle"><summary>Podgląd sektorów osobno</summary>'+renderMobileStructureMap(c)+'</details>';
}
function renderMobileStructureStand(n,c){const sec=sectorForStandClient(n,c),off=isDisabledStand(c,n);return '<div class="mobileStructureStand '+sectorColorClass(sec,c)+(off?' disabledStand':'')+'"><b>'+n+'</b>'+(off?'<small>WYŁ.</small>':'')+'</div>'}
function renderMobileStructureBank(label,arr,c){if(!arr||!arr.length)return '';return '<div class="mobileStructureBank"><div class="mobileBankName">'+esc(label)+'</div><div class="mobileStructureGrid">'+arr.map(n=>renderMobileStructureStand(n,c)).join('')+'</div></div>'}
function renderMobileStructureMap(c){const layout=sectorLayoutClient(c);let html='<div class="mobileStructureMap"><div class="mobileMapMeta"><b>Podgląd sektorów</b><span>'+esc(c.fishery||'Łowisko')+'</span></div><div class="mobileSectorStack compactAdminSectors">';for(const sec of layout){const total=activeSectorSize(sec,c);html+='<section class="mobileSectorCard compactAdminSector '+sectorColorClass(sec.letter,c)+'"><div class="mobileSectorHeader"><span>SEKTOR <b>'+esc(sec.letter)+'</b></span><small>'+total+' '+(total===1?'osoba':total>=2&&total<=4?'osoby':'osób')+'</small></div>';if((c.map_mode||'TWO_OPPOSITE')==='ONE_BANK')html+=renderMobileStructureBank('JEDEN BRZEG',sec.bottom,c);else if((c.map_mode||'TWO_OPPOSITE')==='TWO_ALONG'){if(sec.top?.length)html+=renderMobileStructureBank('BRZEG 2',sec.top,c);if(sec.bottom?.length)html+=renderMobileStructureBank('BRZEG 1',sec.bottom,c)}else{if(sec.top?.length)html+=renderMobileStructureBank('BRZEG GÓRNY',sec.top,c);if(sec.bottom?.length)html+=renderMobileStructureBank('BRZEG DOLNY',sec.bottom,c)}html+='</section>'}html+='</div></div>';return html}
function roundMapCompetitionClient(c,d,round){
  if(c.historical_source){
    const rows=(d.draws||[]).filter(r=>Number(r.round)===Number(round)&&Number.isInteger(Number(r.stand))&&Number(r.stand)>0&&r.sector);
    if(!rows.length)return c;
    const grouped=new Map();
    for(const r of rows){const name=String(r.sector);if(!grouped.has(name))grouped.set(name,[]);grouped.get(name).push(Number(r.stand))}
    const max=Math.max(...rows.map(r=>Number(r.stand))),b1=c.map_mode==='ONE_BANK'?max:Math.min(Number(c.bank1_count)||Math.ceil(max/2),max);
    return {...c,bank1_count:b1,bank2_count:max-b1,sector_layout:[...grouped].sort().map(([name,stands])=>({name,stands})),sectors_count:grouped.size,__roundSectorRound:Number(round),__historicalDrawOnly:true};
  }

  if(String(c.competition_date||'').slice(0,10)==='2026-09-26')return c;
  const base=sectorLayoutClient(c),baseByStand=new Map(),drawByStand=new Map(),names=base.map(s=>String(s.letter));
  for(const sec of base)for(const n of [...(sec.bottom||[]),...(sec.top||[])])baseByStand.set(Number(n),String(sec.letter));
  for(const dr of (d.draws||[])){
    if(Number(dr.round)!==Number(round))continue;
    const stand=Number(dr.stand),letter=String(dr.sector||'').trim();
    if(!Number.isInteger(stand)||stand<1||stand>Number(c.bank1_count||0)+Number(c.bank2_count||0)||!letter)continue;
    drawByStand.set(stand,letter);
    if(!names.includes(letter))names.push(letter);
  }
  names.sort((a,b)=>a.localeCompare(b,'pl'));
  const grouped=new Map(names.map(name=>[name,[]]));
  const total=Math.max(1,Number(c.bank1_count||0)+Number(c.bank2_count||0));
  for(let stand=1;stand<=total;stand++){
    const letter=drawByStand.get(stand)||baseByStand.get(stand)||names[0]||'A';
    if(!grouped.has(letter))grouped.set(letter,[]);
    grouped.get(letter).push(stand);
  }
  const sector_layout=Array.from(grouped,([name,stands])=>({name,stands}));
  return {...c,sector_layout,sectors_count:sector_layout.length,__roundSectorRound:Number(round)};
}
function roundDrawStandMap(d,round){const entryByUser={};for(const e of (d.activeEntries||[]))entryByUser[Number(e.user_id)]=e;const byStand={};for(const dr of (d.draws||[])){if(Number(dr.round)!==Number(round))continue;const e=entryByUser[Number(dr.user_id)];byStand[Number(dr.stand)]={draw:dr,entry:e,name:e?(e.first_name+' '+e.last_name):''}}return byStand}
function renderRoundDrawCell(n,c,byStand,empty=false){if(empty)return '<div class=\"roundDrawCell empty\"></div>';const sec=sectorForStandClient(n,c),off=isDisabledStand(c,n),x=byStand[Number(n)],mine=x&&Number(x.draw.user_id)===Number(ME.id),label=off?'WYŁ.':(x?shortPlayerLabel(x.name):'—');return '<div class=\"roundDrawCell '+sectorColorClass(sec,c)+(mine?' ownRoundDraw':'')+(off?' disabledStand':'')+'\"><b class=\"roundStandNo\">'+n+'</b><span class=\"roundDrawName\">'+esc(label)+'</span></div>'}
function renderRoundBankGroup(c,which,byStand){const layout=sectorLayoutClient(c),minw=Math.max(680,mapMinWidth(c));let html='<div class="sectorFlexRow roundDrawRow" style="min-width:'+minw+'px">';for(const sec of layout){const arr=which==='top'?sec.top:sec.bottom;const count=Math.max(1,arr.length);html+='<div class="sectorGroup" style="flex:'+(sec.visualSize||sec.size)+' 0 0;grid-template-columns:repeat('+count+',minmax(50px,1fr))">';if(arr.length){for(const n of arr)html+=renderRoundDrawCell(n,c,byStand)}else html+=renderRoundDrawCell(0,c,byStand,true);html+='</div>'}return html+'</div>'}
function renderFixedRoundOppositeBank(c,which,byStand){
  const b1=Math.max(0,Number(c.bank1_count||0)),b2=Math.max(0,Number(c.bank2_count||0)),minw=Math.max(680,mapMinWidth(c));
  const arr=which==='top'?Array.from({length:b2},(_,i)=>b1+b2-i):Array.from({length:b1},(_,i)=>i+1);
  return '<div class="standRow roundDrawRow fixedPhysicalBankRow" style="min-width:'+minw+'px;grid-template-columns:repeat('+Math.max(1,arr.length)+',minmax(50px,1fr))">'+arr.map(n=>renderRoundDrawCell(n,c,byStand)).join('')+'</div>';
}
function renderRoundOneBank(c,byStand){const layout=sectorLayoutClient(c),minw=Math.max(680,mapMinWidth(c));let html='<div class="sectorFlexRow roundDrawRow" style="min-width:'+minw+'px">';for(const sec of layout){const arr=sec.bottom;html+='<div class="sectorGroup" style="flex:'+(sec.visualSize||sec.size)+' 0 0;grid-template-columns:repeat('+Math.max(1,arr.length)+',minmax(50px,1fr))">';for(const n of arr)html+=renderRoundDrawCell(n,c,byStand);html+='</div>'}return html+'</div>'}
function renderRoundAlongBank(c,which,byStand){const layout=sectorLayoutClient(c).filter(sec=>(which==='top'?sec.top:sec.bottom).length),bankCount=which==='top'?Number(c.bank2_count||0):Number(c.bank1_count||0),minw=Math.max(640,bankCount*60);let html='<div class="sectorFlexRow roundDrawRow" style="min-width:'+minw+'px">';for(const sec of layout){const arr=which==='top'?sec.top:sec.bottom;html+='<div class="sectorGroup" style="flex:'+arr.length+' 0 0;grid-template-columns:repeat('+arr.length+',minmax(50px,1fr))">';for(const n of arr)html+=renderRoundDrawCell(n,c,byStand);html+='</div>'}return html+'</div>'}
function renderHistoricalRoundBank(c,byStand,which){
 const sections=sectorLayoutClient(c).filter(s=>(which==='top'?s.top:s.bottom).length);
 const cells=sections.map(s=>{const stands=which==='top'?s.top:s.bottom;return '<div class="sectorGroup" style="flex:'+stands.length+' 0 0;grid-template-columns:repeat('+stands.length+',minmax(50px,1fr))">'+stands.map(n=>renderRoundDrawCell(n,c,byStand)).join('')+'</div>'}).join('');
 return '<div class="sectorFlexRow roundDrawRow" style="min-width:'+mapMinWidth(c)+'px">'+cells+'</div>';
}
function renderHistoricalRoundMap(c,byStand,round){
 const sections=(Array.isArray(c.sector_layout)?c.sector_layout:[]).map(x=>({name:String(x.name||''),stands:(x.stands||[]).map(Number).filter(Number.isFinite).sort((a,b)=>a-b)})).filter(x=>x.stands.length);
 const count=sections.length;
 // Historical maps use the actual draw positions, never generated empty stands.
 // For two sectors: one sector on each opposite bank.
 // For three sectors: one sector on bank 1 and two on bank 2.
 const bank1=count===2||count===3?sections.slice(0,1):sections.filter(x=>x.stands.some(n=>n<=Number(c.bank1_count||0)));
 const bank2=count===2||count===3?sections.slice(1):sections.filter(x=>!bank1.includes(x));
 const renderBank=(items,label)=>{
  if(!items.length)return '';
  const total=items.reduce((n,x)=>n+x.stands.length,0);
  const cells=items.map(sec=>'<div class="sectorGroup" style="flex:'+sec.stands.length+' 0 0;grid-template-columns:repeat('+sec.stands.length+',minmax(50px,1fr))">'+sec.stands.map(n=>renderRoundDrawCell(n,c,byStand)).join('')+'</div>').join('');
  const bands=items.map(sec=>'<div class="sectorBlock '+sectorColorClass(sec.name,c)+'" style="flex:'+sec.stands.length+' 0 0"><div class="sectorWord">SEKTOR</div><div class="sectorLetter">'+esc(sec.name)+'</div><div class="sectorPeople">'+sec.stands.length+' stanowisk</div></div>').join('');
  const minw=Math.max(320,total*56);
  return '<div class="bankLabel">'+label+'</div><div class="sectorFlexRow roundDrawRow" style="min-width:'+minw+'px">'+cells+'</div><div class="sectorFlexRow sectorBand clean" style="min-width:'+minw+'px">'+bands+'</div>';
 };
 let html='<div class="sectorMap roundDrawMap"><div class="roundMapHeading">MAPA ŁOWISKA — TURA '+round+'</div>';
 html+=renderBank(bank2,'BRZEG 2');
 if(bank2.length)html+='<div class="water fisheryWater">'+esc(c.fishery||'Łowisko')+'</div>';
 html+=renderBank(bank1,bank2.length?'BRZEG 1':'JEDEN BRZEG');
 return html+'</div>';
}
function renderRoundDrawMap(d,round){const c=roundMapCompetitionClient(d.competition,d,round),byStand=roundDrawStandMap(d,round),has=Object.keys(byStand).length;if(!has)return '<p class="muted">Brak losowania T'+round+'.</p>';if(c.__historicalDrawOnly)return renderHistoricalRoundMap(c,byStand,round);const commonW=Math.max(680,mapMinWidth(c)),alongW=Math.max(640,Math.max(Number(c.bank1_count||0),Number(c.bank2_count||0))*60);let html='<div class="sectorMap roundDrawMap"><div class="roundMapHeading">MAPA ŁOWISKA — TURA '+round+'</div>';if(c.map_mode==='ONE_BANK'){html+='<div class="bankLabel">JEDEN BRZEG</div>'+renderRoundOneBank(c,byStand)+renderSectorBand(c)}else if(c.map_mode==='TWO_ALONG'){html+='<div class="bankLabel">BRZEG 2</div>'+renderRoundAlongBank(c,'top',byStand)+renderAlongSectorBand(c,'top')+'<div class="water fisheryWater" style="min-width:'+alongW+'px">'+esc(c.fishery||'Łowisko')+'</div>'+renderAlongSectorBand(c,'bottom')+renderRoundAlongBank(c,'bottom',byStand)+'<div class="bankLabel bankLabelBottom">BRZEG 1</div>'}else{const fixed=disabledStandList(c).length>0;if(fixed)html+='<div class="bankLabel">BRZEG GÓRNY</div>'+renderFixedRoundOppositeBank(c,'top',byStand)+renderOppositeSectorBandForBank(c,'top')+'<div class="water fisheryWater" style="min-width:'+commonW+'px">'+esc(c.fishery||'Łowisko')+'</div>'+renderOppositeSectorBandForBank(c,'bottom')+renderFixedRoundOppositeBank(c,'bottom',byStand)+'<div class="bankLabel bankLabelBottom">BRZEG DOLNY</div>';else html+='<div class="bankLabel">BRZEG GÓRNY</div>'+renderRoundBankGroup(c,'top',byStand)+renderSectorBand(c)+'<div class="water fisheryWater" style="min-width:'+commonW+'px">'+esc(c.fishery||'Łowisko')+'</div>'+renderSectorBand(c)+renderRoundBankGroup(c,'bottom',byStand)+'<div class="bankLabel bankLabelBottom">BRZEG DOLNY</div>'}html+=renderSectorRanges(c)+'</div>';return html}
function drawRowsBySector(d,round){const entryByUser={};for(const e of (d.activeEntries||[]))entryByUser[Number(e.user_id)]=e;const box={};for(const dr of (d.draws||[])){if(Number(dr.round)!==Number(round))continue;const sec=String(dr.sector||'—'),e=entryByUser[Number(dr.user_id)]||{};(box[sec]=box[sec]||[]).push({user_id:dr.user_id,stand:Number(dr.stand),sector:sec,name:(e.first_name||'')+' '+(e.last_name||''),pzw_club:e.pzw_club||''})}return Object.keys(box).sort((a,b)=>a.localeCompare(b,'pl')).map(sec=>({sector:sec,rows:box[sec].sort((a,b)=>a.stand-b.stand)}))}
function renderDrawSectorTables(d,round){const groups=drawRowsBySector(d,round);if(!groups.length)return '';return '<div class="drawSectorGrid">'+groups.map(g=>'<div class="card drawSectorBox"><h4>Sektor '+esc(g.sector)+'</h4><div class="tablewrap"><table class="sharpTable"><thead><tr><th style="width:42px">Lp.</th><th style="width:54px">Stan.</th><th>Zawodnik</th></tr></thead><tbody>'+g.rows.map((r,i)=>'<tr class="'+(Number(r.user_id)===Number(ME.id)?'mine':'')+'"><td class="center">'+(i+1)+'</td><td class="center"><b>'+r.stand+'</b></td><td><b>'+esc(r.name.trim())+'</b></td></tr>').join('')+'</tbody></table></div></div>').join('')+'</div>'}
function shortPlayerName(name){
  const parts=String(name||'').trim().split(/\s+/).filter(Boolean);
  if(!parts.length)return '—';
  const last=parts[parts.length-1];
  if(last.length<=15)return last;
  return last.slice(0,14)+'…';
}
function shortPlayerLabel(name){
  const parts=String(name||'').trim().split(/\s+/).filter(Boolean);
  if(!parts.length)return '—';
  const last=parts[parts.length-1];
  const first=parts[0]||'';
  return (first?first.charAt(0)+'. ':'')+last;
}
function renderMobileRoundStand(n,c,byStand){
  const sec=sectorForStandClient(n,c),off=isDisabledStand(c,n),x=byStand[Number(n)],mine=x&&Number(x.draw.user_id)===Number(ME.id),name=off?'WYŁ.':(x?x.name.trim():'—');
  return '<div class="mobileStandCard '+sectorColorClass(sec,c)+(mine?' ownMobileStand':'')+(off?' disabledStand':'')+'"><div class="mobileStandCardInner"><div class="mobileStandNo">'+n+'</div><div class="mobileStandInfo"><b>'+esc(off?'WYŁ.':shortPlayerLabel(name))+'</b>'+(mine?'<span class="mobileMineBadge">TWOJE STANOWISKO</span>':'')+'</div></div></div>';
}
function renderMobileBankStands(label,arr,c,byStand){
  if(!arr||!arr.length)return '';
  const cols=arr.length<=2?2:(arr.length<=4?2:3);
  return '<div class="mobileBankBlock"><div class="mobileBankName">'+esc(label)+'</div><div class="mobileStandGrid mobileStandGridReadable" style="grid-template-columns:repeat('+cols+',minmax(0,1fr))">'+arr.map(n=>renderMobileRoundStand(n,c,byStand)).join('')+'</div></div>';
}
function renderMobileRoundDrawMap(d,round){
  const c=roundMapCompetitionClient(d.competition,d,round),byStand=roundDrawStandMap(d,round),layout=sectorLayoutClient(c);
  if(!Object.keys(byStand).length)return '<div class="card"><p class="muted">Brak losowania T'+round+'.</p></div>';
  let html='<div class="mobileDrawMap compactPlayerDrawMap"><div class="mobileMapMeta"><b>ZOBRAZOWANIE SEKTORÓW — TURA '+round+'</b><span>'+esc(c.fishery||'Łowisko')+'</span></div><div class="mobileSectorStack">';
  for(const sec of layout){
    const total=activeSectorSize(sec,c);
    html+='<section class="mobileSectorCard compactPlayerSector '+sectorColorClass(sec.letter,c)+'"><div class="mobileSectorHeader"><span>Sektor <b>'+esc(sec.letter)+'</b></span><small>'+total+' os.</small></div>';
    if(c.map_mode==='ONE_BANK')html+=renderMobileBankStands('JEDEN BRZEG',sec.bottom,c,byStand);
    else if(c.map_mode==='TWO_ALONG'){
      if(sec.top?.length)html+=renderMobileBankStands('BRZEG 2',sec.top,c,byStand);
      if(sec.bottom?.length)html+=renderMobileBankStands('BRZEG 1',sec.bottom,c,byStand);
    }else{
      if(sec.top?.length)html+=renderMobileBankStands('BRZEG GÓRNY',sec.top,c,byStand);
      if(sec.bottom?.length)html+=renderMobileBankStands('BRZEG DOLNY',sec.bottom,c,byStand);
    }
    html+='</section>';
  }
  return html+'</div></div>';
}
function renderRoundDrawView(d,round,forPlayer){const has=(d.draws||[]).some(x=>Number(x.round)===Number(round));let body='';if(has){if(forPlayer)body='<div class="playerDesktopDraw">'+renderRoundDrawMap(d,round)+renderDrawSectorTables(d,round)+'</div><div class="playerMobileDraw">'+renderMobileRoundDrawMap(d,round)+'</div>';else body='<div class="adminDesktopOnly">'+renderRoundDrawMap(d,round)+renderDrawSectorTables(d,round)+'</div><div class="adminMobileOnly">'+renderMobileRoundDrawMap(d,round)+'</div>'}else body='<p class="muted">Losowanie Tury '+round+' nie zostało jeszcze wykonane.</p>';return '<div class="card roundDrawSection '+(forPlayer?'playerRoundDrawSection':'')+'"><h2>Losowanie Tura '+round+'</h2>'+body+'</div>'}
function sectorCardRangeText(sec,c){if((c.map_mode||'TWO_OPPOSITE')==='ONE_BANK')return compactRange(sec.bottom);return [compactRange(sec.bottom),compactRange(sec.top)].filter(x=>x!=='—').join(', ')}
function renderSectorCards(c){const layout=sectorLayoutClient(c);return '<div class="grid3 sectorCards">'+layout.map((sec,idx)=>'<div class="card"><h3 style="margin-top:0">Sektor '+(idx+1)+'</h3><label>Nazwa sektora</label><input class="sectorNameInput" data-sector="'+idx+'" value="'+esc(sec.letter)+'" oninput="sectorCardsChanged()"><label>Stanowiska przypisane do sektora</label><input class="sectorRangeInput" data-sector="'+idx+'" value="'+esc(sectorCardRangeText(sec,c))+'" oninput="sectorCardsChanged()"><div class="small muted">Możesz wpisać np. 1-4, 17-19. Bez powtórzeń między sektorami.</div></div>').join('')+'</div>'}
function readSectorCards(){const names=Array.from(document.querySelectorAll('#sectorCardsWrap .sectorNameInput')),ranges=Array.from(document.querySelectorAll('#sectorCardsWrap .sectorRangeInput'));return names.map((el,idx)=>({name:el.value.trim()||String.fromCharCode(65+idx),range:ranges[idx]?.value||''}))}
function sectorCardsChanged(){if(!CURRENT_DETAIL)return;SECTOR_MANUAL_DRAFT=readSectorCards();if(q('dAutoBanks'))q('dAutoBanks').checked=false;const c=draftCompetition(),status=q('sectorEditStatus');try{const normalized=normalizeSectorLayoutClient(SECTOR_MANUAL_DRAFT,c);c.sector_layout=normalized;SECTOR_MANUAL_DRAFT=normalized;const d=JSON.parse(JSON.stringify(CURRENT_DETAIL));d.competition=c;q('structurePreview').innerHTML=renderMap(d);const mobile=q('structurePreviewMobile');if(mobile)mobile.innerHTML=renderMobileStructureMap(d.competition);if(status){status.className='small ok';status.textContent='Układ poprawny — kliknij „Zastosuj / zapisz strukturę”.'}}catch(e){if(status){status.className='small bad';status.textContent=e.message}}}
function sectorLayoutPayloadForSave(){if(SECTOR_MANUAL_DRAFT===undefined)return Array.isArray(CURRENT_DETAIL?.competition?.sector_layout)?CURRENT_DETAIL.competition.sector_layout:null;if(SECTOR_MANUAL_DRAFT===null)return null;return normalizeSectorLayoutClient(SECTOR_MANUAL_DRAFT,draftCompetition())}
function resetSectorLayout(ev){if(ev){ev.preventDefault();ev.stopPropagation()}SECTOR_MANUAL_DRAFT=null;updateStructurePreview(true)}


function photoSheetGeometry(count){
  count=Math.max(1,Number(count||1));
  /*
   * FORMULARZ FOTO V148 — ZASADA PROJEKTOWA:
   * PODĄŻAJ ZA LINIĄ NA KARTCE.
   * Poziome linie są główną granicą wiersza; wpis ma należeć do pasa między
   * dwiema liniami, także wtedy, gdy perspektywa zdjęcia optycznie przesuwa go
   * w stronę nazwiska z wiersza wyżej lub niżej.
   * Górny margines A4 ~0,5 cm. Bez pustego pasa pod tytułem.
   */
  const x0=42,headerY=148,headerH=42,dataY=190,bottom=1662,rowH=Math.min(49,(bottom-dataY)/count);
  const widths=[42,320,126,126,126,126,126,126],fieldStart=x0+widths[0]+widths[1];
  return {x0,headerY,headerH,dataY,bottom,rowH,widths,fieldStart,fieldW:126,
    markers:[{x:62,y:126},{x:1178,y:126},{x:62,y:1702},{x:1178,y:1702}]};
}
function drawPhotoResultSheetPage(round){
  const d=CURRENT_DETAIL,c=d.competition,o=pdfCanvas(),ctx=o.ctx,g=photoSheetGeometry((d.activeEntries||[]).length);
  const totalW=g.widths.reduce((p,n)=>p+n,0),right=g.x0+totalW;

  // V148: BIAŁY NAGŁÓWEK — bez ciemnego tła, żeby nie marnować tuszu.
  // Górny margines ~0,5 cm. Bez pustego wiersza/pasa pod tytułem.
  ctx.textBaseline='top';ctx.textAlign='left';
  ctx.fillStyle='#173b70';ctx.font='900 30px Arial';
  const title=wrapPdfText(ctx,String(c.title||'Zawody'),850).slice(0,1)[0]||'Zawody';
  ctx.fillText(title,g.x0,0,850);
  ctx.fillStyle='#222';ctx.font='700 15px Arial';
  ctx.fillText('Data: '+fmtDate(c.competition_date),g.x0,34,240);
  ctx.fillStyle='#7a1f2b';ctx.font='800 16px Arial';
  ctx.fillText('Łowisko: '+String(c.fishery||'—'),g.x0+270,33,760);
  ctx.fillStyle='#111';ctx.font='900 21px Arial';
  ctx.fillText('FORMULARZ DO IMPORTU ZE ZDJĘCIA — TURA '+round,g.x0,57,1030);
  ctx.font='700 12px Arial';
  ctx.fillText('W1–W5: kolejne ważenia • * przed wagą = BF • ostatnia kolumna = SUMA',g.x0,84,1030);
  ctx.fillText('Pisz wewnątrz pola. Nie przekraczaj poziomych linii wiersza.',g.x0,102,1030);

  for(const m of g.markers){
    ctx.fillStyle='#000';ctx.fillRect(m.x-14,m.y-14,28,28);
    ctx.fillStyle='#fff';ctx.fillRect(m.x-5,m.y-5,10,10);
    ctx.fillStyle='#000';ctx.fillRect(m.x-2,m.y-2,4,4);
  }

  const headers=['Lp.','Zawodnik','W1','W2','W3','W4','W5','SUMA'];
  let x=g.x0;
  ctx.fillStyle='#fff';ctx.fillRect(g.x0,g.headerY,totalW,g.headerH);
  headers.forEach((h,i)=>{
    ctx.fillStyle='#111';ctx.font='900 14px Arial';ctx.textAlign=i<2?'left':'center';
    ctx.fillText(h,i<2?x+6:x+g.widths[i]/2,g.headerY+12,g.widths[i]-12);
    x+=g.widths[i];
  });

  // Bez szarego cieniowania: maksimum czytelności i minimum tuszu.
  ctx.textAlign='left';
  (d.activeEntries||[]).forEach((e,ri)=>{
    const y=g.dataY+ri*g.rowH;
    ctx.fillStyle='#fff';ctx.fillRect(g.x0,y,totalW,g.rowH);
    ctx.fillStyle='#111';ctx.font='800 '+Math.min(17,g.rowH*.42)+'px Arial';
    const ty=y+Math.max(7,(g.rowH-Math.min(17,g.rowH*.42))/2-1);
    ctx.fillText(String(ri+1),g.x0+7,ty,g.widths[0]-12);
    ctx.fillText(String(e.first_name+' '+e.last_name),g.x0+g.widths[0]+6,ty,g.widths[1]-12);
  });

  /*
   * KLUCZ DLA ODCZYTU:
   * poziome linie są grubsze od pionowych.
   * Wiersz = PAS pomiędzy dwiema poziomymi liniami.
   * Nie przeskakuj wpisu do sąsiedniego nazwiska przez perspektywę zdjęcia.
   */
  // LowcyPDF używa lekkiego pseudo-canvasu bez beginPath/moveTo/stroke.
  // Linie rysujemy jako czarne prostokąty, żeby PDF działał na telefonie i desktopie.
  ctx.fillStyle='#111';
  const horizontal=[g.headerY,g.dataY];
  for(let ri=1;ri<=(d.activeEntries||[]).length;ri++)horizontal.push(g.dataY+ri*g.rowH);
  for(const y of horizontal)ctx.fillRect(g.x0,y-1.2,totalW,2.4);

  let vx=g.x0;
  const tableBottom=g.dataY+(d.activeEntries||[]).length*g.rowH;
  for(let i=0;i<=g.widths.length;i++){
    const w=(i===7||i===0||i===g.widths.length)?2.2:1.35;
    ctx.fillRect(vx-w/2,g.headerY,w,tableBottom-g.headerY);
    if(i<g.widths.length)vx+=g.widths[i];
  }

  ctx.fillStyle='#111';ctx.font='700 12px Arial';ctx.textAlign='center';
  ctx.fillText('W1–W5 = ważenia w gramach • * = BF • SUMA = wynik kontrolny',620,1682,960);
  ctx.textAlign='left';ctx.textBaseline='alphabetic';
  return o.canvas;
}
function generatePhotoResultSheetPdf(round){
  const r=Number(round)===2?2:1,d=CURRENT_DETAIL;if(!d)return;
  if((d.activeEntries||[]).length>35){msg('Formularz zdjęciowy obsługuje do 35 zawodników na jednej stronie.','bad');return}
  return downloadPdfPages([drawPhotoResultSheetPage(r)],'formularz_zdjecie_'+pdfSafeName(d.competition.title)+'_T'+r+'.pdf');
}
function photoImageFromFile(file){
  return new Promise((resolve,reject)=>{const u=URL.createObjectURL(file),img=new Image();img.onload=()=>{URL.revokeObjectURL(u);resolve(img)};img.onerror=()=>{URL.revokeObjectURL(u);reject(new Error('Nie udało się otworzyć zdjęcia'))};img.src=u});
}
function photoGrayData(img){
  const max=1800,scale=Math.min(1,max/Math.max(img.naturalWidth||img.width,img.naturalHeight||img.height)),w=Math.max(1,Math.round((img.naturalWidth||img.width)*scale)),h=Math.max(1,Math.round((img.naturalHeight||img.height)*scale));
  const canvas=document.createElement('canvas');canvas.width=w;canvas.height=h;const ctx=canvas.getContext('2d',{willReadFrequently:true});ctx.drawImage(img,0,0,w,h);
  const rgba=ctx.getImageData(0,0,w,h).data,gray=new Uint8Array(w*h);
  for(let i=0,p=0;i<rgba.length;i+=4,p++)gray[p]=Math.round(rgba[i]*.299+rgba[i+1]*.587+rgba[i+2]*.114);
  return {w,h,gray,canvas,rgba};
}
function photoIntegralDark(gray,w,h,limit=92){
  const stride=w+1,ii=new Uint32Array((w+1)*(h+1));
  for(let y=0;y<h;y++){let row=0;for(let x=0;x<w;x++){row+=gray[y*w+x]<limit?1:0;ii[(y+1)*stride+x+1]=ii[y*stride+x+1]+row}}
  return {ii,stride};
}
function photoRectSum(integral,x1,y1,x2,y2){
  const {ii,stride}=integral;x1=Math.max(0,x1|0);y1=Math.max(0,y1|0);x2=Math.max(x1,x2|0);y2=Math.max(y1,y2|0);
  return ii[y2*stride+x2]-ii[y1*stride+x2]-ii[y2*stride+x1]+ii[y1*stride+x1];
}
function photoFindMarker(image,rx1,ry1,rx2,ry2){
  const {w,h,gray}=image,integ=photoIntegralDark(gray,w,h),win=Math.max(18,Math.round(Math.min(w,h)*.028)),step=Math.max(2,Math.round(win/7));
  const x1=Math.round(w*rx1),x2=Math.round(w*rx2),y1=Math.round(h*ry1),y2=Math.round(h*ry2);let best=null;
  const scoreAt=(x,y)=>{
    const total=photoRectSum(integ,x,y,x+win,y+win),pad=Math.round(win*.33),ix1=x+pad,iy1=y+pad,ix2=x+win-pad,iy2=y+win-pad,inner=photoRectSum(integ,ix1,iy1,ix2,iy2);
    const innerArea=Math.max(1,(ix2-ix1)*(iy2-iy1)),outerArea=Math.max(1,win*win-innerArea),outer=(total-inner)/outerArea,inside=inner/innerArea;
    return {score:outer-inside*.8,outer,inside};
  };
  for(let y=y1;y<=y2-win;y+=step)for(let x=x1;x<=x2-win;x+=step){const sc=scoreAt(x,y);if(!best||sc.score>best.score)best={x:x+win/2,y:y+win/2,win,...sc,left:x,top:y}}
  if(!best||best.score<.18||best.outer<.28)return null;
  const refine=Math.max(2,step);let fine=best;
  for(let y=Math.max(y1,best.top-refine);y<=Math.min(y2-win,best.top+refine);y++)for(let x=Math.max(x1,best.left-refine);x<=Math.min(x2-win,best.left+refine);x++){const sc=scoreAt(x,y);if(sc.score>fine.score)fine={x:x+win/2,y:y+win/2,win,...sc,left:x,top:y}}
  return fine;
}
function photoSolveLinear(A,b){
  const n=b.length,M=A.map((r,i)=>r.slice().concat([b[i]]));
  for(let c=0;c<n;c++){let p=c;for(let r=c+1;r<n;r++)if(Math.abs(M[r][c])>Math.abs(M[p][c]))p=r;if(Math.abs(M[p][c])<1e-9)throw new Error('Nie udało się wyprostować zdjęcia');[M[c],M[p]]=[M[p],M[c]];const q=M[c][c];for(let k=c;k<=n;k++)M[c][k]/=q;for(let r=0;r<n;r++)if(r!==c){const f=M[r][c];for(let k=c;k<=n;k++)M[r][k]-=f*M[c][k]}}
  return M.map(r=>r[n]);
}
function photoHomography(src,dst){
  const A=[],b=[];for(let i=0;i<4;i++){const x=src[i].x,y=src[i].y,u=dst[i].x,v=dst[i].y;A.push([x,y,1,0,0,0,-u*x,-u*y]);b.push(u);A.push([0,0,0,x,y,1,-v*x,-v*y]);b.push(v)}
  const h=photoSolveLinear(A,b);return [h[0],h[1],h[2],h[3],h[4],h[5],h[6],h[7],1];
}
function photoMap(H,x,y){const d=H[6]*x+H[7]*y+1;return {x:(H[0]*x+H[1]*y+H[2])/d,y:(H[3]*x+H[4]*y+H[5])/d}}
function photoOtsu(vals){
  const hist=new Uint32Array(256);for(const v of vals)hist[v]++;const total=vals.length;let sum=0;for(let i=0;i<256;i++)sum+=i*hist[i];let sumB=0,wB=0,best=128,max=-1;
  for(let t=20;t<235;t++){wB+=hist[t];if(!wB)continue;const wF=total-wB;if(!wF)break;sumB+=t*hist[t];const mB=sumB/wB,mF=(sum-sumB)/wF,between=wB*wF*(mB-mF)*(mB-mF);if(between>max){max=between;best=t}}
  return Math.min(190,Math.max(70,best));
}
function photoFieldPixels(image,H,rect,sw=150,sh=44){
  const vals=new Uint8Array(sw*sh),{w,h,gray}=image;
  for(let yy=0;yy<sh;yy++)for(let xx=0;xx<sw;xx++){
    const lx=rect.x+(xx+.5)/sw*rect.w,ly=rect.y+(yy+.5)/sh*rect.h,p=photoMap(H,lx,ly),px=Math.max(0,Math.min(w-1,Math.round(p.x))),py=Math.max(0,Math.min(h-1,Math.round(p.y)));
    vals[yy*sw+xx]=gray[py*w+px];
  }
  return {vals,sw,sh};
}
function photoMedian(values){
  if(!values||!values.length)return 0;const a=Array.from(values).sort((x,y)=>x-y),m=Math.floor(a.length/2);return a.length%2?a[m]:(a[m-1]+a[m])/2;
}
function photoBuildFieldReference(samples){
  if(!samples||samples.length<5)return null;const len=samples[0]?.vals?.length||0;if(!len)return null;const ref=new Uint8Array(len),tmp=new Array(samples.length);
  for(let i=0;i<len;i++){for(let r=0;r<samples.length;r++)tmp[r]=samples[r].vals[i];tmp.sort((a,b)=>a-b);ref[i]=tmp[Math.floor(tmp.length/2)]}
  return ref;
}
function photoDetectInkSample(sample,reference=null){
  const {vals,sw,sh}=sample,bin=new Uint8Array(sw*sh);
  if(reference&&reference.length===vals.length){
    const diffs=[];for(let yy=2;yy<sh-2;yy++)for(let xx=2;xx<sw-2;xx++){const i=yy*sw+xx;diffs.push(Number(reference[i])-Number(vals[i]))}
    const offset=photoMedian(diffs);
    for(let yy=2;yy<sh-2;yy++)for(let xx=2;xx<sw-2;xx++){const i=yy*sw+xx;if((Number(reference[i])-Number(vals[i])-offset)>18)bin[i]=1}
  }else{
    const thr=photoOtsu(vals);for(let yy=2;yy<sh-2;yy++)for(let xx=2;xx<sw-2;xx++)if(vals[yy*sw+xx]<thr-5)bin[yy*sw+xx]=1;
  }
  const seen=new Uint8Array(sw*sh),dirs=[-1,1,-sw,sw,-sw-1,-sw+1,sw-1,sw+1],components=[];let inkPixels=0;
  for(let i=0;i<bin.length;i++)if(bin[i]&&!seen[i]){
    const stack=[i],pts=[];seen[i]=1;
    while(stack.length){
      const q=stack.pop(),qy=Math.floor(q/sw),qx=q-qy*sw;pts.push({x:qx,y:qy});
      for(const d of dirs){
        const n=q+d;if(n<0||n>=bin.length||seen[n]||!bin[n])continue;
        const ny=Math.floor(n/sw),nx=n-ny*sw;if(Math.abs(nx-qx)>1||Math.abs(ny-qy)>1)continue;
        seen[n]=1;stack.push(n)
      }
    }
    if(pts.length>=7){
      let minX=sw,maxX=0,minY=sh,maxY=0;
      for(const pt of pts){minX=Math.min(minX,pt.x);maxX=Math.max(maxX,pt.x);minY=Math.min(minY,pt.y);maxY=Math.max(maxY,pt.y)}
      const bw=maxX-minX+1,bh=maxY-minY+1;
      if((bw>sw*.78&&bh<=3)||(bh>sh*.78&&bw<=2))continue;
      components.push({pts,minX,maxX,minY,maxY,bw,bh});inkPixels+=pts.length;
    }
  }
  const blank=reference?inkPixels<450:inkPixels<120;
  // Gwiazdka to tylko sygnał "sprawdź", nigdy automatyczna decyzja BF.
  let starCandidate=false;
  if(!blank&&components.length>=2){
    const sorted=[...components].sort((x,y)=>x.minX-y.minX),first=sorted[0],rest=sorted.slice(1);
    const hs=rest.map(x=>x.bh).sort((x,y)=>x-y),medH=hs[Math.floor(hs.length/2)]||first.bh;
    const square=first.bw/Math.max(1,first.bh),left=first.minX<sw*.28,small=first.bh<medH*.82,dense=first.pts.length/Math.max(1,first.bw*first.bh)>.17;
    starCandidate=!!(left&&small&&square>.35&&square<1.8&&dense);
  }
  return {blank,inkPixels,isBigFish:starCandidate};
}
function photoFieldRawData(image,H,rect,sw=700,sh=210){
  // V142: Google dostaje naturalny, kolorowy fragment zdjęcia — bez progowania,
  // bez sztucznego kontrastu i bez obcinania końcowych cyfr przy krawędzi komórki.
  const {w,h,rgba}=image,out=document.createElement('canvas');out.width=sw;out.height=sh;
  const ctx=out.getContext('2d'),dst=ctx.createImageData(sw,sh),data=dst.data;
  for(let yy=0;yy<sh;yy++)for(let xx=0;xx<sw;xx++){
    const lx=rect.x+(xx+.5)/sw*rect.w,ly=rect.y+(yy+.5)/sh*rect.h,p=photoMap(H,lx,ly);
    const px=Math.max(0,Math.min(w-1,Math.round(p.x))),py=Math.max(0,Math.min(h-1,Math.round(p.y))),si=(py*w+px)*4,di=(yy*sw+xx)*4;
    data[di]=rgba[si];data[di+1]=rgba[si+1];data[di+2]=rgba[si+2];data[di+3]=255;
  }
  ctx.putImageData(dst,0,0);
  return out.toDataURL('image/jpeg',0.95);
}
function photoCloudField(result,local,allowStar){
  if(!result)return {value:'',isBigFish:false,low:true,blank:false,cloudMissing:true};
  let value=String(result.value||'').replace(/\D/g,'').slice(0,5);
  if(value==='1')value='0';
  const isBigFish=allowStar&&!!result.isBigFish&&Number(value||0)>0;
  const low=!!result.low||(!value&&local&&!local.blank)||(!!local?.isBigFish&&!isBigFish);
  return {value,isBigFish,low,blank:!value,confidence:Number(result.confidence||0),raw:String(result.raw||''),inkPixels:Number(local?.inkPixels||0)};
}
async function photoRecognizeSheet(file,round){
  // Najpierw szybki preflight. Nie przetwarzamy i nie wysyłamy ciężkich wycinków,
  // jeżeli backend nie ma jeszcze skonfigurowanego zewnętrznego OCR.
  const cfg=await api('/api/config',{timeoutMs:6000});
  if(!cfg.photoOcrReady)throw new Error('Google Cloud Vision nie jest jeszcze skonfigurowany na serwerze. Dodaj GOOGLE_VISION_API_KEY w Railway.');
  const img=await photoImageFromFile(file),image=photoGrayData(img),g=photoSheetGeometry((CURRENT_DETAIL.activeEntries||[]).length);
  const found=[
    photoFindMarker(image,.005,.08,.18,.22),photoFindMarker(image,.82,.08,.995,.22),
    photoFindMarker(image,.005,.84,.18,.995),photoFindMarker(image,.82,.84,.995,.995)
  ];
  if(found.some(x=>!x))throw new Error('Nie widzę wszystkich 4 czarnych znaczników. Zrób zdjęcie całej kartki, bez obciętych rogów.');
  const H=photoHomography(g.markers,found),entries=CURRENT_DETAIL.activeEntries||[];
  const samples=entries.map((e,ri)=>{const y=g.dataY+ri*g.rowH;return Array.from({length:6},(_,f)=>photoFieldPixels(image,H,{x:g.fieldStart+f*g.fieldW+3,y:y+3,w:g.fieldW-6,h:g.rowH-6}))});
  const refs=Array.from({length:6},(_,f)=>photoBuildFieldReference(samples.map(r=>r[f])));
  const local=entries.map((e,ri)=>Array.from({length:6},(_,f)=>photoDetectInkSample(samples[ri][f],refs[f])));

  const requests=[];
  for(let ri=0;ri<entries.length;ri++)for(let f=0;f<6;f++){
    const l=local[ri][f];if(l.blank)continue;
    const y=g.dataY+ri*g.rowH;
    const rawRect={x:g.fieldStart+f*g.fieldW+1.5,y:y+1.5,w:g.fieldW-3,h:g.rowH-3};
    requests.push({id:ri+':'+f,image:photoFieldRawData(image,H,rawRect),allowStar:f<5,localStarCandidate:!!l.isBigFish});
  }
  let cloud={cells:[]};
  if(requests.length){
    cloud=await api('/api/admin/photo-ocr',{method:'POST',body:JSON.stringify({cells:requests}),timeoutMs:50000});
  }
  const byId=new Map((cloud.cells||[]).map(x=>[String(x.id),x]));
  const rows=entries.map((e,ri)=>{
    const weights=[];for(let f=0;f<5;f++)weights.push(local[ri][f].blank?{value:'',isBigFish:false,low:false,blank:true,inkPixels:local[ri][f].inkPixels}:photoCloudField(byId.get(ri+':'+f),local[ri][f],true));
    const sum=local[ri][5].blank?{value:'',isBigFish:false,low:false,blank:true,inkPixels:local[ri][5].inkPixels}:photoCloudField(byId.get(ri+':5'),local[ri][5],false);
    const calc=weights.reduce((acc,f)=>acc+(Number(f.value)||0),0),written=Number(sum.value)||0,bfTotal=weights.filter(f=>f.isBigFish).reduce((acc,f)=>acc+(Number(f.value)||0),0);
    if(written>0&&bfTotal>written)sum.low=true;
    return {userId:Number(e.user_id),name:e.first_name+' '+e.last_name,weights,sum,calculatedSum:calc,bigFishTotal:bfTotal};
  });
  return {round:Number(round),rows,markerQuality:Math.min(...found.map(x=>Number(x.score||0))),imageUrl:URL.createObjectURL(file),cloudProvider:cloud.provider||'Google Cloud Vision',detectedCells:requests.length};
}
function closePhotoImportReview(){const x=q('photoImportOverlay');if(x){const u=x.dataset.imageUrl;if(u)URL.revokeObjectURL(u);x.remove()}}
function photoImportCell(field,key){
  const value=(field?.isBigFish?'*':'')+(field?.value||''),low=!!field?.low;return '<td class="'+(low?'photoOcrLow':'')+'"><input inputmode="text" data-key="'+key+'" value="'+esc(value)+'" placeholder="—">'+(low?'<small>sprawdź</small>':'')+'</td>';
}
function showPhotoImportReview(result){
  closePhotoImportReview();const overlay=document.createElement('div');overlay.id='photoImportOverlay';overlay.className='photoImportOverlay';overlay.dataset.round=String(result.round);overlay.dataset.imageUrl=result.imageUrl||'';
  const rows=result.rows.map((r,i)=>{const sumVal=r.sum?.value||'',calc=Number(r.calculatedSum||0),warn=!!r.sum?.low,info=sumVal?'SUMA = wynik końcowy':'z W1–W5: '+fmtGram(calc);return '<tr data-user-id="'+r.userId+'"><td class="photoOcrName"><b>'+(i+1)+'. '+esc(r.name)+'</b></td>'+r.weights.map((f,j)=>photoImportCell(f,'w'+(j+1))).join('')+'<td class="'+(warn?'photoOcrLow':'')+'"><input inputmode="numeric" data-key="sum" value="'+esc(sumVal)+'" placeholder="—"><small>'+info+'</small></td></tr>'}).join('');
  overlay.innerHTML='<div class="photoImportDialog"><div class="photoImportHead"><div><h2>Import ze zdjęcia — T'+result.round+'</h2><p>Hybrydowy odczyt komórek. <b>SUMA ma pierwszeństwo</b>. Zapis <b>*9890</b> oznacza BF 9890 g. Pole „sprawdź” oznacza niepewny odczyt chmurowy.</p></div><button type="button" class="warn" onclick="closePhotoImportReview()">Zamknij</button></div>'
    +'<div class="photoImportPreview"><img src="'+esc(result.imageUrl||'')+'" alt="Zdjęcie formularza"></div>'
    +'<div class="photoImportWarn">⚠ Zapis zastąpi wszystkie dotychczasowe wpisy wag w T'+result.round+'. Jeśli jest SUMA, stanie się wynikiem końcowym; z W1–W5 zachowane zostaną wtedy tylko wartości oznaczone * jako BF.</div>'
    +'<div class="tablewrap"><table class="photoImportTable"><thead><tr><th>Zawodnik</th><th>W1</th><th>W2</th><th>W3</th><th>W4</th><th>W5</th><th>SUMA</th></tr></thead><tbody>'+rows+'</tbody></table></div>'
    +'<div class="photoImportActions"><button type="button" class="blue" onclick="commitPhotoResultImport(this)">IMPORTUJ DO T'+result.round+'</button><button type="button" class="secondary" onclick="closePhotoImportReview()">Anuluj</button></div></div>';
  document.body.appendChild(overlay);overlay.querySelector('input')?.focus({preventScroll:true});
}

let PHOTO_IMPORT_SELECTION={round:1,files:[]};
function closePhotoImportSource(){q('photoImportSourceOverlay')?.remove()}
function photoImportReset(round){PHOTO_IMPORT_SELECTION={round:Number(round)===2?2:1,files:[]}}
function photoImportGetFiles(round){round=Number(round)===2?2:1;if(Number(PHOTO_IMPORT_SELECTION.round)!==round)photoImportReset(round);return PHOTO_IMPORT_SELECTION.files}
function photoImportAddFiles(round,list){const box=photoImportGetFiles(round);for(const f of Array.from(list||[])){if(!f)continue;box.push(f);if(box.length>=2)break}}
function photoImportRemoveFile(round,index){const box=photoImportGetFiles(round);box.splice(index,1);startPhotoResultImport(round)}
function closePhotoImportBusy(){q('photoImportBusyOverlay')?.remove()}
function showPhotoImportBusy(round,files){
  closePhotoImportBusy();const count=Array.isArray(files)?files.length:(files?1:0),label=count>1?count+' zdjęcia':'1 zdjęcie';
  const o=document.createElement('div');o.id='photoImportBusyOverlay';o.className='photoImportOverlay photoImportBusyOverlay';
  o.innerHTML='<div class="photoSourceDialog photoBusyDialog"><div class="photoBusySpinner" aria-hidden="true"></div><h2>Analizuję zdjęcia — T'+round+'</h2><p>'+esc(label)+'</p><strong>AI czyta całą kartkę i scala odczyt dla całej tury…</strong><small>Możesz dodać 1 albo 2 kartki dla tej samej tury. Nie zamykaj tego okna.</small></div>';
  document.body.appendChild(o);
}
function showPhotoImportError(round,error){
  closePhotoImportBusy();const o=document.createElement('div');o.id='photoImportBusyOverlay';o.className='photoImportOverlay photoImportBusyOverlay';
  o.innerHTML='<div class="photoSourceDialog photoErrorDialog"><div class="photoSourceIcon">⚠️</div><h2>Nie udało się odczytać zdjęcia — T'+round+'</h2><p>'+esc(error||'Nieznany błąd')+'</p><div class="photoSourceActions"><button type="button" class="blue" onclick="closePhotoImportBusy();startPhotoResultImport('+round+')">SPRÓBUJ PONOWNIE</button><button type="button" class="secondary" onclick="closePhotoImportBusy()">ZAMKNIJ</button></div></div>';
  document.body.appendChild(o);
}
async function photoPrepareUploadImage(file){
  const img=await photoImageFromFile(file),max=2200,scale=Math.min(1,max/Math.max(img.naturalWidth||img.width,img.naturalHeight||img.height)),w=Math.max(1,Math.round((img.naturalWidth||img.width)*scale)),h=Math.max(1,Math.round((img.naturalHeight||img.height)*scale));
  const canvas=document.createElement('canvas');canvas.width=w;canvas.height=h;const ctx=canvas.getContext('2d');ctx.drawImage(img,0,0,w,h);
  return {name:file?.name||'zdjecie.jpg',image:canvas.toDataURL('image/jpeg',0.92)};
}
async function processPhotoResultImport(files,round){
  round=Number(round)===2?2:1;files=Array.from(files||[]).slice(0,2);if(!files.length)return;showPhotoImportBusy(round,files);
  const previewUrls=[];
  try{
    const images=[];
    for(const f of files){previewUrls.push(URL.createObjectURL(f));images.push(await photoPrepareUploadImage(f))}
    const entries=(CURRENT_DETAIL?.activeEntries||[]).map((e,i)=>({lp:i+1,userId:Number(e.user_id),name:String(e.first_name+' '+e.last_name)}));
    const result=await api('/api/admin/photo-ocr',{method:'POST',body:JSON.stringify({round,images,entries}),timeoutMs:120000});
    result.round=round;result.imageUrls=previewUrls;
    closePhotoImportBusy();showPhotoImportReview(result);
    const unmatched=(result.unmatched||[]).length?(' Nierozpoznane wiersze: '+(result.unmatched||[]).length+'.'):'';
    msg('AI OCR: odczytano '+Number(result.sheetCount||files.length)+' kartki dla T'+round+'.'+unmatched+' Sprawdź dane przed importem.');
    photoImportReset(round);
  }catch(e){
    previewUrls.forEach(u=>{try{URL.revokeObjectURL(u)}catch(_){}});
    showPhotoImportError(round,e?.message||'Nie udało się odczytać zdjęcia');msg(e?.message||'Nie udało się odczytać zdjęcia','bad')
  }
}
function choosePhotoResultImport(round,source){
  if(!CURRENT_DETAIL||ME?.role!=='ADMIN')return;round=Number(round)===2?2:1;
  const input=document.createElement('input');input.type='file';input.accept='image/*';input.style.position='fixed';input.style.left='-9999px';input.style.opacity='0';input.setAttribute('aria-hidden','true');
  if(source==='camera')input.setAttribute('capture','environment');
  if(source==='file')input.multiple=true;
  const cleanup=()=>{if(input.isConnected)input.remove()};
  input.onchange=()=>{const picked=Array.from(input.files||[]);cleanup();if(picked.length){photoImportAddFiles(round,picked);startPhotoResultImport(round)}};
  input.addEventListener('cancel',()=>{cleanup();startPhotoResultImport(round)},{once:true});
  document.body.appendChild(input);input.click();
}
function startPhotoResultImport(round){
  if(!CURRENT_DETAIL||ME?.role!=='ADMIN')return;round=Number(round)===2?2:1;closePhotoImportSource();
  const files=photoImportGetFiles(round),items=files.map((f,i)=>'<li><b>'+(i+1)+'.</b> '+esc(f.name||('Zdjęcie '+(i+1)))+' <button type="button" class="linklike" onclick="photoImportRemoveFile('+round+','+i+')">usuń</button></li>').join('');
  const note=round===1?'Możesz dodać dwie kartki dla obu brzegów i zaimportować je razem do pełnych wyników T1.':'Możesz dodać jedną lub dwie kartki dla T2 i złączyć odczyt w jeden import.';
  const ready=files.length>0;
  const o=document.createElement('div');o.id='photoImportSourceOverlay';o.className='photoImportOverlay photoImportSourceOverlay';
  o.innerHTML='<div class="photoSourceDialog"><button type="button" class="photoSourceClose" onclick="closePhotoImportSource()" aria-label="Zamknij">×</button><div class="photoSourceIcon">📷</div><h2>Import wyników ze zdjęcia — T'+round+'</h2><p>'+note+'</p><div class="photoSourceActions"><button type="button" class="blue photoSourcePrimary" onclick="choosePhotoResultImport('+round+',&quot;camera&quot;)" '+(files.length>=2?'disabled':'')+'><b>📸 DODAJ ZDJĘCIE</b><span>Zrób zdjęcie kartki aparatem</span></button><button type="button" class="secondary photoSourcePrimary" onclick="choosePhotoResultImport('+round+',&quot;file&quot;)" '+(files.length>=2?'disabled':'')+'><b>🖼️ DODAJ Z PLIKU</b><span>Wybierz 1 lub 2 wcześniej zrobione zdjęcia</span></button></div>'
   +(ready?'<div class="photoImportPicked"><b>Wybrane kartki:</b><ol>'+items+'</ol></div>':'<small>Najpierw dodaj co najmniej jedno zdjęcie. Maksymalnie 2 kartki na jedną analizę.</small>')
   +'<div class="photoSourceActions" style="margin-top:12px"><button type="button" class="blue photoSourcePrimary" onclick="analyzePhotoResultImport('+round+')" '+(ready?'':'disabled')+'><b>✅ ANALIZUJ '+(files.length?('('+files.length+')'):'')+'</b><span>Scal odczyt do pełnych wyników tury</span></button><button type="button" class="secondary photoSourcePrimary" onclick="photoImportReset('+round+');startPhotoResultImport('+round+')" '+(ready?'':'disabled')+'><b>WYCZYŚĆ WYBÓR</b><span>Usuń wybrane kartki</span></button></div></div>';
  document.body.appendChild(o);
}
async function analyzePhotoResultImport(round){
  const files=photoImportGetFiles(round).slice();if(!files.length){msg('Najpierw dodaj zdjęcie formularza.','bad');return}
  closePhotoImportSource();await processPhotoResultImport(files,round)
}
function closePhotoImportReview(){const x=q('photoImportOverlay');if(x){for(const u of (x._imageUrls||[])){try{URL.revokeObjectURL(u)}catch(_){}}x.remove()}}
function photoImportCell(field,key){
  const value=(field?.isBigFish?'*':'')+(field?.value||''),low=!!field?.low,label=String(key||'').toUpperCase();
  return '<td data-label="'+esc(label)+'" class="'+(low?'photoOcrLow':'')+'"><input inputmode="text" data-key="'+esc(key)+'" value="'+esc(value)+'" placeholder="—">'+(low?'<small>sprawdź</small>':'')+'</td>';
}
function photoImportInitials(name){return String(name||'').trim().split(/\s+/).filter(Boolean).map(part=>Array.from(part)[0].toLocaleUpperCase('pl')+'.').join('')}
function showPhotoImportReview(result){
  closePhotoImportReview();const overlay=document.createElement('div');overlay.id='photoImportOverlay';overlay.className='photoImportOverlay';overlay._imageUrls=[...(result.imageUrls||[])];overlay._allUserIds=(result.rows||[]).map(r=>Number(r.userId));overlay.dataset.round=String(result.round||1);if(result.manualChatGPT)overlay.dataset.manualChatgpt='1';
  const sourceRows=(result.rows||[]),visibleRows=result.manualChatGPT?sourceRows.filter(r=>r?.weights?.some(f=>String(f?.value||'')!=='')||String(r?.sum?.value||'')!==''||r?.weights?.some(f=>f?.low)||r?.sum?.low):sourceRows;
  const rows=visibleRows.map(r=>{const sumVal=r.sum?.value||'',calc=Number(r.calculatedSum||0),warn=!!r.sum?.low,info=sumVal?'SUMA = wynik końcowy':'z W1–W5: '+fmtGram(calc),lp=sourceRows.indexOf(r)+1;return '<tr data-user-id="'+r.userId+'"><td class="photoOcrName" data-label="Zawodnik"><b>'+lp+'. '+esc(r.name)+'</b><span class="photoOcrBadge" aria-label="Numer '+lp+', '+esc(r.name)+'">'+lp+' '+esc(photoImportInitials(r.name))+'</span></td>'+r.weights.map((f,j)=>photoImportCell(f,'w'+(j+1))).join('')+'<td data-label="SUMA" class="'+(warn?'photoOcrLow':'')+'"><input inputmode="numeric" data-key="sum" value="'+esc(sumVal)+'" placeholder="—"><small>'+info+'</small></td></tr>'}).join('');
  const previews=(result.imageUrls||[]).length?'<div class="photoImportPreview">'+(result.imageUrls||[]).map(u=>'<img src="'+esc(u)+'" alt="Zdjęcie formularza">').join('')+'</div>':'';
  const unmatched=(result.unmatched||[]).length?'<div class="photoImportWarn">⚠ Nierozpoznane wiersze: '+esc((result.unmatched||[]).map(x=>[x.lp,x.name].filter(Boolean).join('. ')).join(' | '))+'</div>':'';
  const reviewTitle=result.manualChatGPT?'Import z ChatGPT — T'+(result.round||1):'Import ze zdjęcia — T'+(result.round||1);
  const reviewDesc=result.manualChatGPT?'Odczytano <b>'+visibleRows.length+'</b> zawodników z wpisami. <b>Nic nie jest jeszcze zapisane.</b> Sprawdź tylko te pozycje i zatwierdź.':'AI odczytała '+Number(result.sheetCount||1)+' kartki. <b>SUMA ma pierwszeństwo</b>. Zapis <b>*9890</b> oznacza BF 9890 g. Pole „sprawdź” oznacza niepewny odczyt.';
  overlay.innerHTML='<div class="photoImportDialog"><div class="photoImportHead"><div><h2>'+reviewTitle+'</h2><p>'+reviewDesc+'</p></div><button type="button" class="warn" onclick="closePhotoImportReview()">Zamknij</button></div>'
    +previews
    +(result.manualChatGPT?'<details class="photoImportWarn photoImportRules"><summary>⚠ Zapis zastąpi dotychczasowe wyniki T'+(result.round||1)+' — szczegóły</summary><p>Jeśli jest SUMA, stanie się wynikiem końcowym. Z W1–W5 zachowane zostaną wtedy tylko wartości oznaczone * jako BF.</p></details>':'<div class="photoImportWarn">⚠ Zapis zastąpi wszystkie dotychczasowe wpisy wag w T'+(result.round||1)+'. Jeśli jest SUMA, stanie się wynikiem końcowym; z W1–W5 zachowane zostaną wtedy tylko wartości oznaczone * jako BF.</div>')
    +unmatched
    +(visibleRows.length?'<div class="tablewrap"><table class="photoImportTable"><thead><tr><th>Zawodnik</th><th>W1</th><th>W2</th><th>W3</th><th>W4</th><th>W5</th><th>SUMA</th></tr></thead><tbody>'+rows+'</tbody></table></div>':'<div class="photoImportWarn"><b>Nie znaleziono żadnych wpisów do importu.</b></div>')
    +'<div class="photoImportActions"><button type="button" class="blue" onclick="commitPhotoResultImport(this)" '+(visibleRows.length?'':'disabled')+'>IMPORTUJ DO T'+(result.round||1)+'</button><button type="button" class="secondary" onclick="closePhotoImportReview()">Anuluj</button></div></div>';
  document.body.appendChild(overlay);
}
async function commitPhotoResultImport(button){
  const overlay=q('photoImportOverlay');if(!overlay||!CURRENT_DETAIL)return;const round=Number(overlay.dataset.round)===2?2:1,rows=[];
  const parseWeight=raw=>{raw=String(raw||'').trim();const bigFish=/^\s*\*/.test(raw);let n=Number(raw.replace(/\D/g,'').slice(0,7)||0);if(n===1)n=0;return {weight:n,bigFish:bigFish&&n>0}};
  for(const tr of overlay.querySelectorAll('tbody tr[data-user-id]')){
    const sourceItems=[];for(let i=1;i<=5;i++){const p=parseWeight(tr.querySelector('input[data-key="w'+i+'"]')?.value||'');if(p.weight>0)sourceItems.push(p)}
    let writtenSum=Number(String(tr.querySelector('input[data-key="sum"]')?.value||'').replace(/\D/g,'').slice(0,8)||0);if(writtenSum===1)writtenSum=0;
    let items;
    if(writtenSum>0){
      const bfItems=sourceItems.filter(x=>x.bigFish),bfTotal=bfItems.reduce((a,x)=>a+Number(x.weight||0),0);
      if(bfTotal>writtenSum){msg('Suma dużych ryb ('+fmtGram(bfTotal)+' g) jest większa niż SUMA ('+fmtGram(writtenSum)+' g). Popraw wiersz przed importem.','bad');return}
      items=bfItems.map(x=>({weight:x.weight,bigFish:true}));const remainder=writtenSum-bfTotal;if(remainder>0)items.push({weight:remainder,bigFish:false});
    }else items=sourceItems.map(x=>({weight:x.weight,bigFish:x.bigFish}));
    rows.push({userId:Number(tr.dataset.userId),items,sourceItems,writtenSum,sumAuthoritative:writtenSum>0});
  }
  // The preview omits empty people; the endpoint still requires every active person.
  if(overlay.dataset.manualChatgpt==='1'){
    const shown=new Set(rows.map(r=>r.userId));
    for(const userId of (overlay._allUserIds||[]))if(!shown.has(userId))rows.push({userId,items:[],sourceItems:[],writtenSum:0,sumAuthoritative:false});
  }
  if(!await appConfirmLegacy('Zaimportować odczytane dane i ZASTĄPIĆ wszystkie obecne wpisy T'+round+'?'))return;
  if(button){button.disabled=true;button.textContent='Importuję…'}
  try{const d=await api('/api/admin/competitions/'+CURRENT_DETAIL.competition.id+'/results/'+round+'/import-photo',{method:'POST',body:JSON.stringify({rows})});closePhotoImportReview();msg('Zaimportowano T'+round+': '+d.inserted+' wpisów wag, BF: '+d.bigFishEntries+'.');await refreshCompetitionKeepScroll(CURRENT_DETAIL.competition.id);showAdminZone('entry')}
  catch(e){msg(e.message,'bad');if(button){button.disabled=false;button.textContent='IMPORTUJ DO T'+round}}
}


const CHATGPT_PENDING_KEY='lowcy_chatgpt_pending_v147';
let CHATGPT_SHARE_SELECTION={round:1,files:[]};
function installChatGptMobileStyles(){if(q('chatGptV147Styles'))return;const s=document.createElement('style');s.id='chatGptV147Styles';s.textContent=`
@media(max-width:760px){
#chatGptPasteImportOverlay{padding:0!important;align-items:stretch!important}
#chatGptPasteImportOverlay .photoImportDialog{width:100%!important;max-width:none!important;height:100dvh!important;max-height:100dvh!important;border-radius:0!important;padding:12px!important;overflow:auto!important}
#chatGptPasteImportOverlay .photoImportHead{position:sticky;top:0;z-index:4;background:#102735;padding:4px 0 8px;margin-bottom:8px}
#chatGptPasteImportOverlay .photoImportHead h2{font-size:21px!important;margin:0 0 4px!important}
#chatGptPasteImportOverlay .photoImportHead p{font-size:13px!important;margin:0!important}
#chatGptPasteImportOverlay .photoSourceActions{grid-template-columns:1fr!important;gap:8px!important}
#chatGptPasteImportOverlay .photoSourcePrimary{min-height:72px!important;font-size:18px!important;padding:12px!important}
#chatGptPasteImportOverlay .photoSourcePrimary span{font-size:12px!important;line-height:1.2!important}
#chatGptPasteImportOverlay textarea{min-height:110px!important;font-size:13px!important}
#chatGptPasteImportOverlay .chatGptReturnBox{position:sticky;bottom:0;z-index:5;background:#102735;padding:8px 0 4px;border-top:1px solid #38627a}
#chatGptPasteImportOverlay .chatGptReturnBox button{width:100%!important;min-height:74px!important;font-size:18px!important}
#photoImportOverlay[data-manual-chatgpt='1']{padding:0!important;overflow:hidden!important}
#photoImportOverlay[data-manual-chatgpt='1'] .photoImportDialog{display:flex!important;flex-direction:column!important;width:100%!important;max-width:none!important;height:100dvh!important;max-height:100dvh!important;border-radius:0!important;padding:8px 10px calc(5px + env(safe-area-inset-bottom,0px))!important;overflow:hidden!important}
#photoImportOverlay[data-manual-chatgpt='1'] .photoImportHead{display:flex!important;align-items:center!important;gap:8px!important;flex:none!important}
#photoImportOverlay[data-manual-chatgpt='1'] .photoImportHead>div{min-width:0;flex:1}
#photoImportOverlay[data-manual-chatgpt='1'] .photoImportHead h2{font-size:17px!important;line-height:1.15!important;margin:0 0 2px!important}
#photoImportOverlay[data-manual-chatgpt='1'] .photoImportHead p{font-size:11px!important;line-height:1.2!important}
#photoImportOverlay[data-manual-chatgpt='1'] .photoImportHead button{width:auto!important;min-width:66px!important;min-height:38px!important;margin:0!important;padding:5px 7px!important;font-size:12px!important}
#photoImportOverlay[data-manual-chatgpt='1'] .photoImportRules{flex:none!important;margin:6px 0!important;padding:6px 8px!important;font-size:11px!important;line-height:1.25!important}
#photoImportOverlay[data-manual-chatgpt='1'] .photoImportRules summary{cursor:pointer}
#photoImportOverlay[data-manual-chatgpt='1'] .photoImportRules p{margin:5px 0 0}
#photoImportOverlay[data-manual-chatgpt='1'] .photoImportDialog>.tablewrap{flex:1 1 auto!important;min-height:0!important;max-width:100%!important;overflow-x:hidden!important;overflow-y:auto!important;border:0!important}
#photoImportOverlay[data-manual-chatgpt='1'] .photoImportTable thead{display:none!important}
#photoImportOverlay[data-manual-chatgpt='1'] .photoImportTable,#photoImportOverlay[data-manual-chatgpt='1'] .photoImportTable tbody{display:block!important;width:100%!important;min-width:0!important;background:transparent!important}
#photoImportOverlay[data-manual-chatgpt='1'] .photoImportTable tr{display:grid!important;grid-template-columns:repeat(6,minmax(0,1fr))!important;gap:3px!important;margin:0 0 5px!important;padding:5px!important;border:1px solid #42677b!important;border-radius:8px!important;background:#0c2230!important}
#photoImportOverlay[data-manual-chatgpt='1'] .photoImportTable td{display:block!important;min-width:0!important;width:auto!important;border:0!important;padding:0!important;font-size:11px!important}
#photoImportOverlay[data-manual-chatgpt='1'] .photoImportTable td:before{content:attr(data-label);display:block;font-size:10px;font-weight:900;line-height:1.1;margin-bottom:2px;color:#bad4e3}
#photoImportOverlay[data-manual-chatgpt='1'] .photoImportTable td.photoOcrName{grid-column:1/-1!important;display:flex!important;align-items:center!important;justify-content:space-between!important;gap:5px!important;min-width:0!important;font-size:12px!important;line-height:1.15!important;padding:0 0 2px!important}
#photoImportOverlay[data-manual-chatgpt='1'] .photoImportTable td.photoOcrName:before{display:none!important}
#photoImportOverlay[data-manual-chatgpt='1'] .photoImportTable td.photoOcrName>b{overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
#photoImportOverlay[data-manual-chatgpt='1'] .photoOcrBadge{display:block!important;position:sticky!important;right:0!important;flex:none!important;min-width:53px!important;padding:3px!important;border-radius:5px!important;background:#145e46!important;color:#fff!important;text-align:center!important;font-size:11px!important;font-weight:900!important}
#photoImportOverlay[data-manual-chatgpt='1'] .photoImportTable input{display:block!important;width:100%!important;min-width:0!important;height:34px!important;min-height:34px!important;padding:2px 0!important;border-radius:5px!important;background:#f6fbff!important;color:#102534!important;-webkit-text-fill-color:#102534!important;font-size:clamp(10px,3vw,13px)!important;text-align:center!important;letter-spacing:-.3px!important}
#photoImportOverlay[data-manual-chatgpt='1'] .photoImportTable input::placeholder{color:#8799a3!important;-webkit-text-fill-color:#8799a3!important}
#photoImportOverlay[data-manual-chatgpt='1'] .photoImportTable td[data-label='SUMA'] input{border:2px solid #67bde8!important}
#photoImportOverlay[data-manual-chatgpt='1'] .photoImportTable td small{font-size:9px!important;line-height:1.1!important}
#photoImportOverlay[data-manual-chatgpt='1'] .photoImportTable td[data-label='SUMA'] small{display:none!important}
#photoImportOverlay[data-manual-chatgpt='1'] .photoImportActions{flex:none!important;position:static!important;display:grid!important;grid-template-columns:2fr 1fr!important;gap:6px!important;margin:0!important;padding:6px 0 0!important;background:#102735!important}
#photoImportOverlay[data-manual-chatgpt='1'] .photoImportActions button{width:100%!important;min-width:0!important;min-height:44px!important;padding:6px 4px!important;font-size:13px!important}
.photoImportQuick .mobileWaterHint{display:block!important;font-size:12px!important;margin-top:4px!important;opacity:.85}
}
`;document.head.appendChild(s)}
installChatGptMobileStyles();
function chatGptNormalizeName(v){return String(v||'').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/ł/g,'l').replace(/[^a-z0-9а-яёіїєґ\s-]/gi,' ').replace(/\s+/g,' ').trim()}
function chatGptImportPrompt(round){
  round=Number(round)===2?2:1;
  const rows=(CURRENT_DETAIL?.activeEntries||[]).map((e,i)=>({lp:i+1,userId:Number(e.user_id),name:String(e.first_name+' '+e.last_name)}));
  const roster=rows.map(r=>r.lp+'|'+r.userId+'|'+r.name).join('\n');
  /*
   * V148 — NAJWAŻNIEJSZA REGUŁA ODCZYTU:
   * PODĄŻAJ ZA POZIOMĄ LINIĄ NA KARTCE.
   * Najpierw ustal pas wiersza między dwiema liniami, dopiero potem przypisz
   * W1–W5/SUMA do zawodnika. Perspektywa, szczególnie na dole kartki, może
   * optycznie przesunąć pismo — linia wiersza ma pierwszeństwo przed tym,
   * które nazwisko wygląda na najbliższe.
   */
  return 'SZYBKI ODCZYT T'+round+'. Odczytaj 1–2 zdjęcia tej samej tury i połącz je. Bez opisu.\n'
    +'NAJWAŻNIEJSZE: PODĄŻAJ ZA POZIOMYMI LINIAMI TABELI. Najpierw ustal pas między dwiema liniami; wpis należy do tego wiersza. Nie przypisuj po najbliższym optycznie nazwisku. Perspektywa szczególnie na dole kartki może przesuwać pismo.\n'
    +'Kolumny W1,W2,W3,W4,W5,SUMA. Tylko ręczne wpisy. Nie zgaduj. *5250=>*5250 (BF), puste=>"", samotne 1=>0. SUMA przepisz dokładnie.\n'
    +'Dopasuj po LP/nazwisku. Zwróć TYLKO jeden blok JSON z MINIFIKOWANYM JSON: {"round":'+round+',"sheetCount":2,"rows":[{"userId":123,"lp":1,"name":"Imię Nazwisko","w1":"*5250","w2":"","w3":"","w4":"","w5":"","sum":"32650","reviewFields":[]}]}\n'
    +'W rows tylko osoby z wpisem. reviewFields tylko przy niepewnym polu. Bez komentarza przed i po JSON.\nLISTA lp|userId|nazwisko:\n'+roster;
}
async function chatGptWriteClipboard(text){try{await navigator.clipboard.writeText(text);return true}catch(_){try{const ta=document.createElement('textarea');ta.value=text;ta.style.position='fixed';ta.style.left='-9999px';document.body.appendChild(ta);ta.select();const ok=document.execCommand('copy');ta.remove();return !!ok}catch(__){return false}}}
async function chatGptCopyPrompt(round){const ok=await chatGptWriteClipboard(chatGptImportPrompt(round));msg(ok?'Skopiowano szybkie polecenie dla T'+round+'.':'Nie udało się skopiować polecenia.',ok?'':'bad')}
function chatGptPendingRead(){try{const p=JSON.parse(STORE.get(CHATGPT_PENDING_KEY)||'null');if(!p||!p.round||!p.competitionId)return null;if(Date.now()-Number(p.at||0)>12*60*60*1000){STORE.del(CHATGPT_PENDING_KEY);return null}return p}catch(_){return null}}
function chatGptPendingSave(round){const id=Number(CURRENT_DETAIL?.competition?.id||0);if(!id)return;STORE.set(CHATGPT_PENDING_KEY,JSON.stringify({round:Number(round)===2?2:1,competitionId:id,at:Date.now()}))}
function chatGptPendingClear(){STORE.del(CHATGPT_PENDING_KEY)}
function chatGptPendingForCurrent(){const p=chatGptPendingRead(),id=Number(CURRENT_DETAIL?.competition?.id||0);return p&&id&&Number(p.competitionId)===id?p:null}
function chatGptShareReset(round){CHATGPT_SHARE_SELECTION={round:Number(round)===2?2:1,files:[]}}
function chatGptShareFiles(round){round=Number(round)===2?2:1;if(Number(CHATGPT_SHARE_SELECTION.round)!==round)chatGptShareReset(round);return CHATGPT_SHARE_SELECTION.files}
function chatGptShareAddFiles(round,list){const box=chatGptShareFiles(round);for(const f of Array.from(list||[])){if(!f||!String(f.type||'').startsWith('image/'))continue;if(box.some(x=>x.name===f.name&&x.size===f.size))continue;box.push(f);if(box.length>=2)break}}
function chatGptShareRemoveFile(round,index){chatGptShareFiles(round).splice(index,1);openChatGptPasteImport(round,false)}
function chatGptChoosePhotos(round,source){round=Number(round)===2?2:1;const input=document.createElement('input');input.type='file';input.accept='image/*';input.style.position='fixed';input.style.left='-9999px';input.style.opacity='0';if(source==='camera')input.setAttribute('capture','environment');else input.multiple=true;const cleanup=()=>{if(input.isConnected)input.remove()};input.onchange=()=>{const picked=Array.from(input.files||[]);cleanup();if(picked.length){chatGptShareAddFiles(round,picked);openChatGptPasteImport(round,false)}};input.addEventListener('cancel',()=>{cleanup();openChatGptPasteImport(round,false)},{once:true});document.body.appendChild(input);input.click()}
function closeChatGptPasteImport(){q('chatGptPasteImportOverlay')?.remove()}
function chatGptSetError(text){const el=q('chatGptImportError');if(!el)return;el.textContent=String(text||'');el.style.display=text?'block':'none'}
async function chatGptShareToChatGPT(round){
  round=Number(round)===2?2:1;const files=chatGptShareFiles(round).slice();if(!files.length){chatGptSetError('Najpierw dodaj 1 albo 2 zdjęcia kartek.');return}
  const prompt=chatGptImportPrompt(round),copied=await chatGptWriteClipboard(prompt);chatGptPendingSave(round);
  let canFileShare=false;try{canFileShare=!!navigator.share&&(!navigator.canShare||navigator.canShare({files}))}catch(_){}
  if(canFileShare){try{await navigator.share({title:'Łowcy Methodowcy — T'+round,text:prompt,files});closeChatGptPasteImport();msg('Zdjęcia przekazane. W ChatGPT polecenie powinno być razem z nimi; jest też w schowku.');return}catch(e){if(e&&e.name==='AbortError'){chatGptPendingClear();msg('Udostępnianie anulowane.');return}}}
  const w=window.open('https://chatgpt.com/','_blank','noopener');closeChatGptPasteImport();msg((w?'Otworzyłem ChatGPT. ':'Nie udało się automatycznie otworzyć ChatGPT. ')+(copied?'Polecenie jest już w schowku. Dodaj tam zdjęcie/zdjęcia i wklej Ctrl+V.':'Skopiuj polecenie ręcznie.'),copied?'':'bad');
}
async function chatGptPasteFromClipboard(round){
  round=Number(round)===2?2:1;chatGptSetError('');let raw='';try{raw=await navigator.clipboard.readText()}catch(e){chatGptSetError('Telefon nie pozwolił automatycznie odczytać schowka. Przytrzymaj pole poniżej, wybierz Wklej — po wklejeniu aplikacja spróbuje odczytać dane sama.');q('chatGptPasteText')?.focus({preventScroll:true});return}
  const ta=q('chatGptPasteText');if(ta)ta.value=raw;if(!raw.trim()){chatGptSetError('Schowek jest pusty. W ChatGPT użyj Kopiuj przy bloku JSON, wróć tutaj i spróbuj ponownie.');return}parseChatGptPasteImport(round,true);
}
function chatGptAbortPending(round){chatGptPendingClear();chatGptShareReset(round);closeChatGptPasteImport();msg('Anulowano oczekujący import z ChatGPT.')}
function openChatGptPasteImport(round,returning){
  round=Number(round)===2?2:1;closeChatGptPasteImport();installChatGptMobileStyles();const files=chatGptShareFiles(round),pending=chatGptPendingForCurrent();
  const items=files.map((f,i)=>'<li><b>'+(i+1)+'.</b> '+esc(f.name||('Zdjęcie '+(i+1)))+' <button type="button" class="linklike" onclick="chatGptShareRemoveFile('+round+','+i+')">usuń</button></li>').join('');
  const o=document.createElement('div');o.id='chatGptPasteImportOverlay';o.className='photoImportOverlay';
  const afterOne=files.length===1?'<div class="photoImportWarn"><b>Masz 1 kartkę.</b> Jeśli druga kartka tego brzegu/tury istnieje, dodaj ją teraz. Jeśli nie — wyślij jedną.</div>':'';
  o.innerHTML='<div class="photoImportDialog"><div class="photoImportHead"><div><h2>📸 Szybki import T'+round+'</h2><p>Nad wodą: zdjęcie → ChatGPT → kopiuj JSON → wróć → wklej.</p></div><button type="button" class="warn" onclick="closeChatGptPasteImport()">×</button></div>'
    +(pending?'<div class="photoImportWarn"><b>✓ Czekam na odpowiedź ChatGPT dla T'+pending.round+'.</b> Skopiuj blok JSON w ChatGPT i wróć tutaj.</div>':'')
    +'<div class="photoSourceActions"><button type="button" class="blue photoSourcePrimary" onclick="chatGptChoosePhotos('+round+',&quot;camera&quot;)" '+(files.length>=2?'disabled':'')+'><b>📸 ZRÓB ZDJĘCIE</b><span>'+(files.length?'Dodaj drugą kartkę':'Pierwsza kartka aparatem')+'</span></button><button type="button" class="secondary photoSourcePrimary" onclick="chatGptChoosePhotos('+round+',&quot;file&quot;)" '+(files.length>=2?'disabled':'')+'><b>🖼️ GALERIA</b><span>Wybierz 1 albo 2 zdjęcia</span></button></div>'
    +(files.length?'<div class="photoImportPicked"><b>Wybrane:</b><ol>'+items+'</ol></div>':'<small>Możesz wysłać 1 kartkę albo obie kartki tej samej tury.</small>')+afterOne
    +'<div class="photoSourceActions" style="margin-top:10px"><button type="button" class="blue photoSourcePrimary" onclick="chatGptShareToChatGPT('+round+')" '+(files.length?'':'disabled')+'><b>🚀 WYŚLIJ DO CHATGPT '+(files.length?('('+files.length+')'):'')+'</b><span>Na telefonie wybierz ChatGPT z „Udostępnij”. Prompt wysyłam razem ze zdjęciami i kopiuję do schowka.</span></button></div>'
    +'<details style="margin-top:8px"><summary><b>Awaryjnie / komputer</b></summary><div class="grid" style="margin-top:8px"><button type="button" class="secondary" onclick="chatGptCopyPrompt('+round+')">KOPIUJ PROMPT</button><button type="button" class="secondary" onclick="window.open(\'https://chatgpt.com/\',\'_blank\')">OTWÓRZ CHATGPT</button></div></details>'
    +'<div id="chatGptImportError" class="photoImportWarn" style="display:none;margin-top:8px"></div>'
    +'<label style="display:block;margin-top:10px"><b>JSON z ChatGPT</b></label><textarea id="chatGptPasteText" rows="7" style="width:100%;margin-top:5px;font-family:ui-monospace,Consolas,monospace" placeholder="Wklej tutaj odpowiedź JSON"></textarea>'
    +'<div class="chatGptReturnBox"><button type="button" class="blue" onclick="chatGptPasteFromClipboard('+round+')">📋 WKLEJ ZE SCHOWKA I WCZYTAJ</button></div>'
    +'<div class="photoImportActions"><button type="button" class="secondary" onclick="parseChatGptPasteImport('+round+',false)">WCZYTAJ WPISANY JSON</button>'+(pending?'<button type="button" class="warn" onclick="chatGptAbortPending('+round+')">ANULUJ IMPORT</button>':'')+'</div></div>';
  document.body.appendChild(o);const ta=q('chatGptPasteText');if(ta){ta.addEventListener('paste',()=>setTimeout(()=>parseChatGptPasteImport(round,true),40));if(returning)ta.focus({preventScroll:true})}
}
function chatGptParseJson(raw){
  let t=String(raw||'').replace(/^\uFEFF/,'').replace(/[\u200B-\u200D\u2060]/g,'').trim();
  t=t.replace(/^```(?:json)?\s*/i,'').replace(/\s*```\s*$/,'').trim();
  const objA=t.indexOf('{'),objB=t.lastIndexOf('}'),arrA=t.indexOf('['),arrB=t.lastIndexOf(']');
  if(objA>=0&&objB>objA)t=t.slice(objA,objB+1);else if(arrA>=0&&arrB>arrA)t=t.slice(arrA,arrB+1);
  const attempts=[t,t.replace(/[“”]/g,'"').replace(/[‘’]/g,"'").replace(/,\s*([}\]])/g,'$1')];
  let last;for(const x of attempts){try{return JSON.parse(x)}catch(e){last=e}}throw last||Error('Niepoprawny JSON');
}
function chatGptRowsFromData(data){if(Array.isArray(data))return data;if(Array.isArray(data?.rows))return data.rows;if(Array.isArray(data?.Rows))return data.Rows;if(Array.isArray(data?.data?.rows))return data.data.rows;if(Array.isArray(data?.result?.rows))return data.result.rows;return []}
function chatGptValue(src,key){const upper=key.toUpperCase(),alt=key==='sum'?'suma':key;return src?.[key]??src?.[upper]??src?.[alt]??src?.[alt.toUpperCase()]??''}
function chatGptField(raw,low){let text=String(raw??'').trim(),isBigFish=/^\s*\*/.test(text),value=(text.match(/\d/g)||[]).join('').slice(0,7);if(value==='1')value='0';return {value,isBigFish:isBigFish&&Number(value||0)>0,low:!!low,blank:!value,raw:text}}
function chatGptMergeField(oldField,newField){if(!newField?.value)return oldField;if(!oldField?.value)return newField;if(oldField.value===newField.value&&!!oldField.isBigFish===!!newField.isBigFish)return {...oldField,low:oldField.low||newField.low};return {...oldField,low:true,raw:[oldField.raw,newField.raw].filter(Boolean).join(' | ')}}
function parseChatGptPasteImport(round,auto){
  try{
    round=Number(round)===2?2:1;chatGptSetError('');const raw=q('chatGptPasteText')?.value||'';if(!raw.trim()){if(!auto)chatGptSetError('Wklej najpierw JSON z ChatGPT.');return false}
    let data;try{data=chatGptParseJson(raw)}catch(e){chatGptSetError('Nie rozpoznaję JSON. W ChatGPT naciśnij „Kopiuj” przy bloku JSON i wklej ponownie.');return false}
    const srcRows=chatGptRowsFromData(data);if(!srcRows.length){chatGptSetError('JSON nie zawiera wierszy wyników (rows). Skopiuj cały blok JSON z ChatGPT.');return false}
    const entries=(CURRENT_DETAIL?.activeEntries||[]).map((e,i)=>({lp:i+1,userId:Number(e.user_id),name:String(e.first_name+' '+e.last_name)}));if(!entries.length){chatGptSetError('Brak aktualnej listy zawodników. Zamknij okno i otwórz zawody ponownie.');return false}
    const byId=new Map(entries.map(x=>[x.userId,x])),byLp=new Map(entries.map(x=>[x.lp,x])),byName=new Map(entries.map(x=>[chatGptNormalizeName(x.name),x]));
    const mkBlank=()=>({value:'',isBigFish:false,low:false,blank:true,raw:''});
    const rows=entries.map(e=>({userId:e.userId,name:e.name,weights:[mkBlank(),mkBlank(),mkBlank(),mkBlank(),mkBlank()],sum:mkBlank(),calculatedSum:0,bigFishTotal:0}));
    const targetById=new Map(rows.map(r=>[r.userId,r])),unmatched=[];let matched=0,fields=0;
    for(const src of srcRows){
      const uid=Number(src?.userId??src?.userid??src?.user_id??0),lp=Number(src?.lp??src?.LP??0),nm=chatGptNormalizeName(src?.name??src?.nazwisko??src?.player??'');
      const match=byId.get(uid)||byLp.get(lp)||byName.get(nm);if(!match){unmatched.push({lp:lp||'',name:String(src?.name??src?.nazwisko??''),note:'Nie znaleziono na aktualnej liście'});continue}
      matched++;const dst=targetById.get(match.userId),reviewRaw=src?.reviewFields??src?.review_fields??[],review=new Set(Array.isArray(reviewRaw)?reviewRaw.map(x=>String(x||'').toLowerCase()):[]);
      for(let i=0;i<5;i++){const key='w'+(i+1),rawVal=chatGptValue(src,key),f=chatGptField(rawVal,review.has(key));if(String(rawVal??'').trim()!=='')fields++;dst.weights[i]=chatGptMergeField(dst.weights[i],f)}
      const rawSum=chatGptValue(src,'sum');if(String(rawSum??'').trim()!=='')fields++;dst.sum=chatGptMergeField(dst.sum,chatGptField(rawSum,review.has('sum')||review.has('suma')));
    }
    if(!matched){chatGptSetError('JSON jest poprawny, ale nie udało się dopasować żadnego zawodnika. Skopiuj odpowiedź wygenerowaną z promptu tych zawodów.');return false}
    if(!fields){chatGptSetError('Dopasowano zawodników, ale JSON nie zawiera żadnych wpisanych wag/SUMA.');return false}
    for(const r of rows){r.calculatedSum=r.weights.reduce((a,f)=>a+(Number(f.value)||0),0);r.bigFishTotal=r.weights.filter(f=>f.isBigFish).reduce((a,f)=>a+(Number(f.value)||0),0);if((Number(r.sum.value)||0)&&r.bigFishTotal>Number(r.sum.value||0))r.sum.low=true}
    chatGptPendingClear();chatGptShareReset(round);closeChatGptPasteImport();showPhotoImportReview({round,rows,unmatched,sheetCount:Number(data?.sheetCount??data?.sheet_count??0)||1,imageUrls:[],manualChatGPT:true,provider:'ChatGPT'});
    msg('Wczytano '+matched+' zawodników z ChatGPT do kontroli.');return true;
  }catch(e){console.error('CHATGPT_IMPORT_V147',e);chatGptSetError('Błąd importu: '+(e?.message||'nieznany błąd'));return false}
}
function chatGptMaybeResume(){const p=chatGptPendingForCurrent();if(!p||ME?.role!=='ADMIN'||q('chatGptPasteImportOverlay')||q('photoImportOverlay'))return;setTimeout(()=>{const now=chatGptPendingForCurrent();if(now&&!q('chatGptPasteImportOverlay')&&!q('photoImportOverlay'))openChatGptPasteImport(now.round,true)},180)}
document.addEventListener('visibilitychange',()=>{if(document.visibilityState==='visible')chatGptMaybeResume()});
window.addEventListener('focus',()=>chatGptMaybeResume());
function renderResultsEntryPanel(d){
  const c=d.competition,p=chatGptPendingForCurrent();
  const pending=p?'<div class="photoImportWarn" style="margin-bottom:10px"><b>📋 CZEKA ODCZYT Z CHATGPT — T'+p.round+'</b><div style="margin-top:8px"><button type="button" class="blue" onclick="openChatGptPasteImport('+p.round+',true)">WKLEJ I WCZYTAJ T'+p.round+'</button></div></div>':'';
  return '<div class="card"><h2>Wpisywanie wyników</h2>'+pending+'<div class="photoImportQuick"><b>📸 SZYBKI IMPORT ZE ZDJĘCIA</b><span class="mobileWaterHint">Telefon nad wodą: zrób 1–2 zdjęcia → ChatGPT → skopiuj JSON → wróć i wklej.</span><div class="grid"><button type="button" class="blue" onclick="openChatGptPasteImport(1,false)">📸 T1 — ZE ZDJĘCIA</button><button type="button" class="blue" onclick="openChatGptPasteImport(2,false)">📸 T2 — ZE ZDJĘCIA</button></div></div><details class="card" style="margin-top:10px"><summary><b>OpenAI API (opcjonalny / płatny)</b></summary><div class="grid"><button type="button" class="secondary" onclick="startPhotoResultImport(1)">API T1</button><button type="button" class="secondary" onclick="startPhotoResultImport(2)">API T2</button></div></details><div class="grid3"><button type="button" class="secondary" onclick="generateResults('+c.id+',1,event)">Generuj wyniki T1</button><button type="button" class="secondary" onclick="generateResults('+c.id+',2,event)">Generuj wyniki T2</button><button type="button" class="blue" onclick="generateResultsAll('+c.id+',event)">Generuj T1 + T2</button></div><details class="dangerousOps resultClearOps"><summary>Operacje awaryjne: wyczyść wyniki</summary><p class="small">Przed usunięciem powstaje kopia wag, BF i wyników.</p><button type="button" class="warn" onclick="clearResults('+c.id+',event)">Wyczyść wszystkie wyniki T1 i T2</button>'+renderRecoveryAction(d)+'</details><div class="resultEntryRounds"><div class="resultRoundPanel resultRoundPanel1"><h3 class="resultRoundTitle resultRoundTitle1">TURA 1</h3>'+renderResultForm(d,1)+'</div><div class="resultRoundPanel resultRoundPanel2"><h3 class="resultRoundTitle resultRoundTitle2">TURA 2</h3>'+renderResultForm(d,2)+'</div></div></div>';
}
function renderZeroScoreRule(c){
  const rule=String(c?.zero_score_rule||'MIN').toUpperCase()==='MAX'?'MAX':'MIN';
  return '<section class="zeroScoreRule card"><div class="zeroScoreRuleHead"><b>0 PKT — SPOSÓB NALICZANIA</b><span>Dotyczy zawodnika z wagą 0 g</span></div><div class="zeroScoreRuleBtns">'
    +'<button type="button" class="'+(rule==='MAX'?'active':'')+'" onclick="setZeroScoreRule('+Number(c.id)+',\'MAX\',this)"><small>1.</small> MAX SEKTOR</button>'
    +'<button type="button" class="'+(rule==='MIN'?'active':'')+'" onclick="setZeroScoreRule('+Number(c.id)+',\'MIN\',this)"><small>2.</small> MIN SEKTOR</button>'
    +'</div><p>'+ (rule==='MAX'?'0 g = liczba osób w najliczniejszym sektorze.':'0 g = liczba osób w najmniej licznym sektorze.') +'</p></section>';
}
async function setZeroScoreRule(id,rule,btn){
  rule=String(rule||'').toUpperCase();
  if(!['MAX','MIN'].includes(rule))return;
  const box=btn?.closest('.zeroScoreRule');
  if(box)box.querySelectorAll('button').forEach(b=>b.disabled=true);
  try{
    await api('/api/admin/competitions/'+Number(id)+'/zero-score-rule',{method:'POST',body:JSON.stringify({rule})});
    msg('Zasada 0 pkt: '+(rule==='MAX'?'MAX SEKTOR':'MIN SEKTOR'));
    await refreshCompetitionKeepScroll(Number(id));
  }catch(e){msg(e.message,'bad');if(box)box.querySelectorAll('button').forEach(b=>b.disabled=false)}
}
function renderResultsSummaryPanel(d){const c=d.competition;return '<div class="card"><h2>Wyniki i klasyfikacja</h2>'+renderZeroScoreRule(c)+renderResultsPreflight(d)+'<div class="resultsNotifyGrid"><button type="button" class="blue resultNotifyTile" onclick="notifyResults('+c.id+',1)"><span class="resultActionIcon">📣</span><span class="resultActionCopy"><b>POWIADOM</b><small>WYNIKI T1</small></span></button><button type="button" class="blue resultNotifyTile" onclick="notifyResults('+c.id+',2)"><span class="resultActionIcon">📣</span><span class="resultActionCopy"><b>POWIADOM</b><small>WYNIKI T2</small></span></button></div><div class="resultToastActions"><button type="button" class="secondary resultToastTile" onclick="retryAchievementToasts('+c.id+',1,this)"><span>↻</span><b>DYMKI T1</b></button><button type="button" class="secondary resultToastTile" onclick="retryAchievementToasts('+c.id+',2,this)"><span>↻</span><b>DYMKI T2</b></button><button type="button" class="secondary resultToastTile" onclick="retryAchievementToasts('+c.id+',\'general\',this)"><span>↻</span><b>GENERAL</b></button></div><p id="achievementPublishStatus" role="status"></p>'+renderSectorResultsBoard(d)+'<h3>Klasyfikacja T1</h3>'+renderClassTable(d.classification.round1)+'<h3>Klasyfikacja T2</h3>'+renderClassTable(d.classification.round2)+'<h3>Klasyfikacja końcowa</h3><button type="button" class="blue" onclick="notifyGeneralResults('+c.id+',this)">Powiadom o klasyfikacji końcowej</button><p id="generalPublishStatus" role="status"></p>'+renderFinalClubToggle()+renderGeneralTable(d.classification.general)+renderStationStatistics(d)+'</div>'}
function placeRowClass(rank){const r=Number(rank);return r===1?'place1':r===2?'place2':r===3?'place3':''}
function sortRowsBySectorPlace(rows){return [...(rows||[])].sort((a,b)=>Number(a.points||999)-Number(b.points||999)||Number(b.weight||0)-Number(a.weight||0)||String(a.name||'').localeCompare(String(b.name||''),'pl'))}
function groupRowsBySector(rows){const box={};for(const r of (rows||[])){const sec=String(r.sector||'—').trim()||'—';(box[sec]=box[sec]||[]).push(r)}return Object.keys(box).sort((a,b)=>a.localeCompare(b,'pl')).map(sec=>({sector:sec,rows:sortRowsBySectorPlace(box[sec])}))}
function renderSectorMiniTable(group){return '<div class="card" style="padding:8px;margin:0 0 10px 0"><h4 class="sectorMiniTitle" style="margin:0 0 6px 0;text-align:center">Sektor '+esc(group.sector)+'</h4><div class="tablewrap"><table class="sharpTable"><thead><tr><th class="center" style="width:42px">Msc</th><th class="center" style="width:50px">Stan</th><th>Zawodnik</th><th class="right" style="width:108px">Waga</th></tr></thead><tbody>'+group.rows.map(r=>'<tr class="'+placeRowClass(r.points)+' '+(Number(r.user_id)===Number(ME.id)?'mine':'')+'"><td class="center"><b>'+placeText(r.points)+'</b></td><td class="center nowrap">'+(r.stand||'—')+'</td><td><b>'+esc(r.name)+'</b></td><td class="right nowrap">'+resultCellSummary(r)+'</td></tr>').join('')+'</tbody></table></div></div>'}
function renderSectorResultsColumn(rows,title){const groups=groupRowsBySector(rows),head=title?'<h3 style="text-align:center;margin-top:0">'+esc(title)+'</h3>':'';return '<div>'+head+(groups.length?groups.map(renderSectorMiniTable).join(''):'<p class="muted">Brak wyników sektorowych.</p>')+'</div>'}
function renderSectorResultsBoard(d){return '<div class="card"><h2>Wyniki sektorowe</h2><div class="twoCols"><div>'+renderSectorResultsColumn(d.classification.round1,'1 tura')+'</div><div>'+renderSectorResultsColumn(d.classification.round2,'2 tura')+'</div></div></div>'}
function stationStatisticsRows(d){const all=[];for(const r of (d.classification?.round1||[]))all.push({round:1,...r});for(const r of (d.classification?.round2||[]))all.push({round:2,...r});const by={};for(const r of all){const stand=Number(r.stand||0);if(!stand)continue;const x=by[stand]||(by[stand]={stand,items:[],totalWeight:0});x.items.push(r);x.totalWeight+=Number(r.weight||0)}return Object.values(by).map(x=>{const places=x.items.map(r=>Number(r.points||0)).filter(Boolean),avg=places.length?places.reduce((a,b)=>a+b,0)/places.length:0;return {...x,occ:x.items.length,places,avg}}).sort((a,b)=>a.stand-b.stand)}
function stationStatsTable(rows,kind=''){if(!rows.length)return '<p class="muted">Brak danych.</p>';const cls=kind==='best'?'stationStandBest':kind==='worst'?'stationStandWorst':'';const desktop='<div class="tablewrap adminDesktopOnly"><table class="sharpTable"><thead><tr><th>Lp.</th><th>Stan.</th><th>Wystąpienia</th><th>Miejsca</th><th>Śr.</th><th>Waga łączna</th></tr></thead><tbody>'+rows.map((r,i)=>'<tr><td class="center">'+(i+1)+'</td><td class="center '+cls+'"><b>'+r.stand+'</b></td><td class="center">'+r.occ+'</td><td class="center">'+r.places.map(placeText).join(' / ')+'</td><td class="center"><b>'+r.avg.toFixed(2).replace('.',',')+'</b></td><td class="right nowrap"><b>'+fmtGram(r.totalWeight)+'g</b></td></tr>').join('')+'</tbody></table></div>';const mobile='<div class="adminMobileOnly mobileStatsList">'+rows.map((r,i)=>'<article class="mobileStatsCard"><b class="mobileStatsStand '+cls+'">Stan. '+r.stand+'</b><div><span><small>Wyst.</small><b>'+r.occ+'</b></span><span><small>Miejsca</small><b>'+r.places.map(placeText).join(' / ')+'</b></span><span><small>Śr.</small><b>'+r.avg.toFixed(2).replace('.',',')+'</b></span><span><small>Waga</small><b>'+fmtGram(r.totalWeight)+'g</b></span></div></article>').join('')+'</div>';return desktop+mobile}
function renderStationStatistics(d){const rows=stationStatisticsRows(d),best=[...rows].filter(x=>x.places.length).sort((a,b)=>a.avg-b.avg||b.totalWeight-a.totalWeight||a.stand-b.stand).slice(0,5),worst=[...rows].filter(x=>x.places.length).sort((a,b)=>b.avg-a.avg||a.totalWeight-b.totalWeight||a.stand-b.stand).slice(0,5),detail=[];for(const r of rows)for(const it of r.items)detail.push({round:it.round,stand:r.stand,sector:it.sector,points:it.points,weight:it.weight,name:it.name});detail.sort((a,b)=>a.round-b.round||a.stand-b.stand);return '<div class="card"><h2>Statystyki stanowisk</h2><h3>Stanowiska po 2 turach</h3>'+stationStatsTable(rows)+'<div class="twoCols"><div><h3>5 najlepszych stanowisk</h3>'+stationStatsTable(best,'best')+'</div><div><h3>5 najgorszych stanowisk</h3>'+stationStatsTable(worst,'worst')+'</div></div><h3>Stanowiska wg tury</h3><div class="tablewrap"><table class="sharpTable"><thead><tr><th>Lp.</th><th>Tura</th><th>Stan.</th><th>Sektor</th><th>Miejsce</th><th>Zawodnik</th><th>Waga</th></tr></thead><tbody>'+detail.map((r,i)=>'<tr class="'+placeRowClass(r.points)+'"><td class="center">'+(i+1)+'</td><td class="center">T'+r.round+'</td><td class="center"><b>'+r.stand+'</b></td><td class="center">'+esc(r.sector||'—')+'</td><td class="center"><b>'+placeText(r.points)+'</b></td><td>'+esc(r.name||'')+'</td><td class="right nowrap">'+fmtGram(r.weight||0)+'g</td></tr>').join('')+'</tbody></table></div></div>'}

const JUDGE_QUEUE_KEY='lowcy_judge_offline_queue_v1';
const JUDGE_ME_CACHE='lowcy_judge_offline_me_v1';
const JUDGE_COMP_CACHE='lowcy_judge_offline_competitions_v1';
let JUDGE_SYNC_BUSY=false;
function judgeQueueAll(){try{const x=JSON.parse(STORE.get(JUDGE_QUEUE_KEY)||'[]');return Array.isArray(x)?x:[]}catch(_){return []}}
function judgeSaveQueue(arr){STORE.set(JUDGE_QUEUE_KEY,JSON.stringify(arr||[]));}
function judgeOwnQueue(){const uid=Number(ME?.id||0);return judgeQueueAll().filter(x=>Number(x.judgeUserId||0)===uid)}
function judgePendingFor(compId,round,userId,kind){return judgeOwnQueue().filter(x=>Number(x.compId)===Number(compId)&&Number(x.round)===Number(round)&&Number(x.userId)===Number(userId)&&String(x.kind)===String(kind))}
function judgeMutationId(){return 'judge-'+Number(ME?.id||0)+'-'+Date.now()+'-'+Math.random().toString(36).slice(2,10)}
function judgeCacheDetail(d){if(!d?.competition?.id)return;try{STORE.set('lowcy_judge_detail_'+Number(d.competition.id),JSON.stringify(d))}catch(_){}}
function judgeCachedDetail(id){try{return JSON.parse(STORE.get('lowcy_judge_detail_'+Number(id))||'null')}catch(_){return null}}
function judgeCacheCompetitions(arr){try{STORE.set(JUDGE_COMP_CACHE,JSON.stringify(arr||[]))}catch(_){}}
function judgeCachedCompetitions(){try{const a=JSON.parse(STORE.get(JUDGE_COMP_CACHE)||'[]');return Array.isArray(a)?a:[]}catch(_){return []}}
function judgeQueueStatus(){
  const own=judgeOwnQueue(),n=own.length,failed=own.filter(x=>x.error).length;
  const cls=n?(navigator.onLine?'syncing':'offline'):'ok';
  const text=n?(navigator.onLine?'⟳ '+n+' wpisów oczekuje na wysłanie':'📴 '+n+' wpisów bezpiecznie zapisanych w telefonie'):'✓ Wszystkie wpisy zsynchronizowane';
  return '<div class="judgeOfflineState '+cls+'" role="status" aria-live="polite"><strong>'+text+'</strong>'+
    (failed?'<span class="judgeSyncError">⚠ '+failed+' wpisów wymaga sprawdzenia przed ponowną próbą.</span>':'')+
    (n&&navigator.onLine?'<button type="button" class="judgeSyncRetry" '+(JUDGE_SYNC_BUSY?'disabled':'')+' onclick="flushJudgeQueue(false)">WYŚLIJ PONOWNIE</button>':'')+
    '</div>';
}
function judgeAddPending(item){
  const all=judgeQueueAll();all.push(item);judgeSaveQueue(all);
}
function judgeRemovePending(id){
  const all=judgeQueueAll().filter(x=>String(x.id)!==String(id));judgeSaveQueue(all);
}
function judgeCancelPending(id){
  judgeRemovePending(id);renderJudgeWork();msg('Usunięto oczekujący wpis z telefonu');
}
async function flushJudgeQueue(silent=true){
  if(JUDGE_SYNC_BUSY||!ME||ME.role!=='JUDGE'||!navigator.onLine)return;
  const pending=judgeOwnQueue();if(!pending.length)return;
  JUDGE_SYNC_BUSY=true;
  let sent=0,failed=0;
  try{
    for(const item of pending){
      try{
        await api('/api/admin/competitions/'+item.compId+'/results/'+item.round+'/items',{method:'POST',body:JSON.stringify({userId:item.userId,kind:item.kind,weight:item.weight,clientMutationId:item.id}),timeoutMs:4000});
        judgeRemovePending(item.id);sent++;
      }catch(e){
        if(e&&Number(e.status)>=400&&Number(e.status)<500){item.error=e.message||'Błąd wpisu';const all=judgeQueueAll().map(x=>String(x.id)===String(item.id)?item:x);judgeSaveQueue(all);failed++;continue}
        break;
      }
    }
    if(sent&&CURRENT_DETAIL?.competition?.id){
      try{CURRENT_DETAIL=await api('/api/competitions/'+CURRENT_DETAIL.competition.id);judgeCacheDetail(CURRENT_DETAIL)}catch(_){}
    }
    if(JUDGE_VIEW==='entry')renderJudgeWorkKeepWeightFocus();
    if(!silent&&sent)msg('Zsynchronizowano wpisy: '+sent);
    if(failed)msg('Niektóre wpisy offline wymagają sprawdzenia.','bad');
  }finally{JUDGE_SYNC_BUSY=false}
}
window.addEventListener('online',()=>{flushJudgeQueue(false).catch(()=>{})});
if('serviceWorker' in navigator){
  navigator.serviceWorker.addEventListener('message',ev=>{
    if(ev?.data?.type!=='LOWCY_ATTENTION_REFRESH'||!ME||ME.role==='ADMIN'||ME.role==='JUDGE')return;
    refreshPlayerAttention(true).then(()=>loadNotifications()).catch(()=>{});
  });
}
setInterval(()=>{if(ME?.role==='JUDGE'&&navigator.onLine)flushJudgeQueue(true).catch(()=>{})},15000);
function renderWeightItems(round,uid,kind){const arr=resultItems(round,uid,kind),compId=Number(CURRENT_DETAIL?.competition?.id||0),pending=ME?.role==='JUDGE'?judgePendingFor(compId,round,uid,kind):[];if(!arr.length&&!pending.length)return '<div class="small muted">Brak zapisanych wag.</div>';return '<div class="weightItems">'+arr.map(i=>'<span class="weightTag '+(kind==='BF'?'bfTag':'netTag')+'">'+fmtGram(i.weight)+'g <button type="button" title="Usuń" onclick="deleteWeightItem('+i.id+')">×</button></span>').join('')+pending.map(i=>'<span class="weightTag judgePendingWeight '+(i.error?'judgePendingError':'')+'" title="'+esc(i.error||'Zapisano w telefonie — oczekuje na serwer')+'">'+fmtGram(i.weight)+'g <small>'+(i.error?'⚠':'⟳')+'</small> <button type="button" title="Usuń oczekujący wpis" data-id="'+esc(i.id)+'" onclick="judgeCancelPending(this.dataset.id)">×</button></span>').join('')+'</div>'}
function resultCellSummary(r){r=r||{};const bf=Number(r.big_fish||0);return '<b>'+fmtGram(r.weight||0)+'g</b>'+(bf?'<br><span class="bfLine">BF: '+fmtGram(bf)+'g</span>':'')}
function renderResultForm(d,round){const entries=d.activeEntries||[];const dm=drawMap(round);const rm=resMap(round);if(!entries.length)return '<p class="muted">Brak aktywnych zawodników.</p>';let desktop='<div class="tablewrap adminDesktopOnly"><table class="resultInputTable"><thead><tr><th style="width:42px">Lp.</th><th>Zawodnik</th><th>Stan.</th><th>Sektor</th><th>Wagi siatek</th><th>Duże ryby BF</th><th>Suma</th></tr></thead><tbody>';desktop+=entries.map((e,idx)=>{const uid=Number(e.user_id),dr=dm[uid],r=rm[uid]||{};return '<tr><td class="center"><b>'+(idx+1)+'</b></td><td><b>'+esc(e.first_name+' '+e.last_name)+'</b></td><td>'+(dr?esc(dr.stand):'—')+'</td><td>'+(dr?esc(dr.sector):'—')+'</td><td>'+renderWeightItems(round,uid,'NET')+'<input class="weightInput" inputmode="numeric" id="net-'+round+'-'+uid+'" placeholder="nowa waga siatki g" onblur="addWeightItem('+d.competition.id+','+round+','+uid+',\'NET\',this)" onkeydown="weightKey(event)"></td><td>'+renderWeightItems(round,uid,'BF')+'<input class="weightInput" inputmode="numeric" id="bf-'+round+'-'+uid+'" placeholder="nowa duża ryba g" onblur="addWeightItem('+d.competition.id+','+round+','+uid+',\'BF\',this)" onkeydown="weightKey(event)"></td><td class="nowrap">'+resultCellSummary(r)+'</td></tr>'}).join('');desktop+='</tbody></table></div>';const mobile='<div class="adminMobileOnly mobileResultEntryList">'+entries.map((e,idx)=>{const uid=Number(e.user_id),dr=dm[uid],r=rm[uid]||{};return '<article class="mobileAdminCard mobileResultEntryCard"><div class="mobileAdminCardHead mobileResultEntryHead"><span class="mobileLp">'+(idx+1)+'</span><b>'+esc(e.first_name+' '+e.last_name)+'</b><span class="mobileResultSpot"><b style="color:#fff!important;text-shadow:0 1px 1px #0008">'+(dr?esc(dr.stand):'—')+'</b><small style="color:#fff!important;text-shadow:0 1px 1px #0008">'+(dr?esc(dr.sector):'—')+'</small></span><strong class="mobileResultSum">'+resultCellSummary(r)+'</strong></div><div class="mobileResultEntryFields"><div class="mobileWeightBlock"><label>Siatki</label>'+renderWeightItems(round,uid,'NET')+'<input class="weightInput" inputmode="numeric" id="mnet-'+round+'-'+uid+'" placeholder="Waga (g)" onblur="addWeightItem('+d.competition.id+','+round+','+uid+',\'NET\',this)" onkeydown="weightKey(event)"></div><div class="mobileWeightBlock mobileWeightBlockBf"><label>BF</label>'+renderWeightItems(round,uid,'BF')+'<input class="weightInput" inputmode="numeric" id="mbf-'+round+'-'+uid+'" placeholder="BF (g)" onblur="addWeightItem('+d.competition.id+','+round+','+uid+',\'BF\',this)" onkeydown="weightKey(event)"></div></div></article>'}).join('')+'</div>';return desktop+mobile}
function weightKey(ev){if(ev.key==='Enter'){ev.preventDefault();ev.target.blur();}}
function captureWeightEntryFocus(){
  const el=document.activeElement;
  if(!el||!el.classList?.contains('weightInput')||!el.id)return null;
  return {id:el.id,value:String(el.value??''),start:Number.isInteger(el.selectionStart)?el.selectionStart:null,end:Number.isInteger(el.selectionEnd)?el.selectionEnd:null};
}
function restoreWeightEntryFocus(state,scrollY){
  requestAnimationFrame(()=>requestAnimationFrame(()=>{
    if(state){
      const el=document.getElementById(state.id);
      if(el){
        el.value=state.value;
        try{el.focus({preventScroll:true})}catch(_){try{el.focus()}catch(__){}}
        if(state.start!==null&&state.end!==null&&typeof el.setSelectionRange==='function')try{el.setSelectionRange(state.start,state.end)}catch(_){}
      }
    }
    if(Number.isFinite(scrollY))window.scrollTo(0,scrollY);
  }));
}
function renderJudgeWorkKeepWeightFocus(){
  const focus=captureWeightEntryFocus(),scrollY=window.scrollY;
  renderJudgeWork();
  restoreWeightEntryFocus(focus,scrollY);
}
async function refreshCompetitionKeepScroll(compId){
  try{
    const d=await api('/api/competitions/'+compId);
    const focus=captureWeightEntryFocus(),scrollY=window.scrollY;
    CURRENT_DETAIL=d;renderDetail();q('competitionDetail').classList.remove('hidden');
    restoreWeightEntryFocus(focus,scrollY);
  }catch(e){msg(e.message,'bad')}
}
async function addWeightItem(compId,round,userId,kind,el){
  const val=String(el?.value||'').trim();if(!val)return;if(el?.dataset?.saving==='1')return;
  if(el&&el.dataset)el.dataset.saving='1';const td=el?.closest('td');if(td)td.classList.add('flashSave');
  if(ME?.role==='JUDGE'){
    const item={id:judgeMutationId(),judgeUserId:Number(ME.id),compId:Number(compId),round:Number(round),userId:Number(userId),kind:String(kind),weight:val,createdAt:new Date().toISOString(),error:''};
    const queueAndFinish=()=>{judgeAddPending(item);if(el)el.value='';if(el&&el.dataset)el.dataset.saving='0';renderJudgeWorkKeepWeightFocus();msg('Zapisano w telefonie. Wyślę automatycznie po odzyskaniu zasięgu.','ok')};
    if(!navigator.onLine){queueAndFinish();return}
    try{
      await api('/api/admin/competitions/'+compId+'/results/'+round+'/items',{method:'POST',body:JSON.stringify({userId,kind,weight:val,clientMutationId:item.id}),timeoutMs:4000});
      if(el)el.value='';
      try{CURRENT_DETAIL=await api('/api/competitions/'+compId);judgeCacheDetail(CURRENT_DETAIL)}catch(_){}
      if(el&&el.dataset)el.dataset.saving='0';renderJudgeWorkKeepWeightFocus();
    }catch(e){
      if(e&&Number(e.status)>=400&&Number(e.status)<500){if(el&&el.dataset)el.dataset.saving='0';msg(e.message,'bad');return}
      queueAndFinish();
    }
    return;
  }
  try{
    await api('/api/admin/competitions/'+compId+'/results/'+round+'/items',{method:'POST',body:JSON.stringify({userId,kind,weight:val})});
    if(el)el.value='';
    setTimeout(async()=>{try{await refreshCompetitionKeepScroll(compId)}finally{if(el&&el.dataset)el.dataset.saving='0'}},350)
  }catch(e){if(el&&el.dataset)el.dataset.saving='0';msg(e.message,'bad')}
}
async function deleteWeightItem(itemId){try{if(!await appConfirmLegacy('Usunąć ten wpis wagi?'))return;const compId=CURRENT_DETAIL.competition.id;await api('/api/admin/results/items/'+itemId,{method:'DELETE'});msg('Usunięto wpis wagi');await refreshCompetitionKeepScroll(compId)}catch(e){msg(e.message,'bad')}}
async function saveResults(id,round,ev){if(SAVING_RESULTS)return;SAVING_RESULTS=true;const btn=ev?.target;if(btn){btn.disabled=true;btn.textContent='Przeliczam...'}try{const results=(CURRENT_DETAIL.activeEntries||[]).map(e=>({userId:e.user_id}));await api('/api/admin/competitions/'+id+'/results/'+round,{method:'POST',body:JSON.stringify({results})});msg('Przeliczono wyniki T'+round);await refreshCompetitionKeepScroll(id);await loadNotifications()}catch(e){msg(e.message,'bad')}finally{SAVING_RESULTS=false;if(btn){btn.disabled=false;btn.textContent='Przelicz T'+round}}}
async function generateResults(id,round,ev){const btn=ev?.target;try{if(!await appConfirmLegacy('Wygenerować testowe wyniki T'+round+'? Obecne wpisy wag tej tury zostaną zastąpione.'))return;if(btn){btn.disabled=true;btn.textContent='Generuję...'}const d=await api('/api/admin/competitions/'+id+'/results/'+round+'/generate',{method:'POST',body:'{}'});msg('Wygenerowano wyniki T'+round+' dla '+d.count+' zawodników');await refreshCompetitionKeepScroll(id);await loadNotifications()}catch(e){msg(e.message,'bad')}finally{if(btn){btn.disabled=false;btn.textContent='Generuj wyniki T'+round}}}
async function generateResultsAll(id,ev){const btn=ev?.target;try{if(!await appConfirmLegacy('Wygenerować testowe wyniki T1 i T2? Obecne wpisy wag obu tur zostaną zastąpione.'))return;if(btn){btn.disabled=true;btn.textContent='Generuję...'}const a=await api('/api/admin/competitions/'+id+'/results/1/generate',{method:'POST',body:'{}'});const b=await api('/api/admin/competitions/'+id+'/results/2/generate',{method:'POST',body:'{}'});msg('Wygenerowano T1 i T2: '+a.count+' / '+b.count+' zawodników');await refreshCompetitionKeepScroll(id);await loadNotifications()}catch(e){msg(e.message,'bad')}finally{if(btn){btn.disabled=false;btn.textContent='Generuj T1 + T2'}}}
async function clearResults(id,ev){const btn=ev?.target;try{if(!await appConfirmLegacy('Wyczyścić WSZYSTKIE wpisane wyniki T1 i T2 dla tych zawodów? Losowanie i lista zawodników pozostaną bez zmian.'))return;if(btn){btn.disabled=true;btn.textContent='Czyszczę...'}const d=await api('/api/admin/competitions/'+id+'/results',{method:'DELETE',body:JSON.stringify({confirm:'WYCZYSC_WYNIKI'})});msg('Wyczyszczono wyniki. Kopia nr '+(d.recoveryId||'—')+'.');await refreshCompetitionKeepScroll(id);await loadNotifications()}catch(e){msg(e.message,'bad')}finally{if(btn){btn.disabled=false;btn.textContent='Wyczyść wszystkie wyniki T1 i T2'}}}
async function retryAchievementToasts(id,round,button){
  if(button?.disabled)return;
  if(!await appConfirmLegacy('Ponownie pokazać dymki zawodnikom, również tym, którzy już je widzieli?'))return;
  if(button)button.disabled=true;
  try{const d=await api('/api/admin/competitions/'+id+'/achievements/'+round+'/retry',{method:'POST',body:'{}'});const report='Dymki przygotowane ponownie: '+d.queued+'. Zawodnik zobaczy je po otwarciu aplikacji (do 12 sekund).';msg(report);if(q('achievementPublishStatus'))q('achievementPublishStatus').textContent=report}
  catch(e){msg(e.message,'bad')}
  finally{if(button)button.disabled=false}
}
async function notifyGeneralResults(id,button){
  if(button?.disabled)return;
  if(!await appConfirmLegacy('Opublikować klasyfikację końcową i wysłać gratulacje pierwszej trójce? Niewpisane wagi będą liczone jako zero.'))return;
  if(button)button.disabled=true;
  try{const d=await api('/api/admin/competitions/'+id+'/results/general/notify',{method:'POST',body:'{}'});const report='Powiadomiono: '+d.notified+'. Gratulacje generalne — oczekują: '+d.achievementsPending+', już pokazane: '+d.achievementsSeen+'.';msg(report);if(q('generalPublishStatus'))q('generalPublishStatus').textContent=report;await loadNotifications()}
  catch(e){msg(e.message,'bad')}
  finally{if(button)button.disabled=false}
}
async function notifyResults(id,round){try{if(!await appConfirmLegacy('Wysłać zawodnikom powiadomienie o wynikach T'+round+'?'))return;const d=await api('/api/admin/competitions/'+id+'/results/'+round+'/notify',{method:'POST',body:'{}'});await refreshCompetitionKeepScroll(id);const report='Powiadomiono: '+d.notified+'. Dymki oczekujące: '+d.achievementsPending+', już pokazane: '+d.achievementsSeen+'.';msg(report);if(q('achievementPublishStatus'))q('achievementPublishStatus').textContent=report;await loadNotifications()}catch(e){msg(e.message,'bad')}}
function renderClassTable(rows){rows=sortRowsBySectorPlace(rows||[]);if(!rows.length)return '<p class="muted">Brak wyników.</p>';const desktop='<div class="tablewrap adminDesktopOnly"><table class="sharpTable roundClassTable"><thead><tr><th style="width:42px">Lp.</th><th>Zawodnik</th><th>Stan.</th><th>Sektor</th><th>Miejsce</th><th>Waga</th></tr></thead><tbody>'+rows.map((r,idx)=>'<tr class="'+placeRowClass(r.points)+' '+(Number(r.user_id)===Number(ME.id)?'mine':'')+'"><td class="center">'+(idx+1)+'</td><td><b>'+esc(r.name)+'</b></td><td class="nowrap">'+(r.stand||'—')+'</td><td>'+esc(r.sector||'—')+'</td><td><b>'+placeText(r.points)+'</b></td><td class="nowrap">'+resultCellSummary(r)+'</td></tr>').join('')+'</tbody></table></div>';const mobile='<div class="adminMobileOnly mobileClassList">'+rows.map((r,idx)=>'<article class="mobileAdminCard '+placeRowClass(r.points)+'"><div class="mobileAdminCardHead"><span class="mobileLp">'+(idx+1)+'</span><b>'+esc(r.name)+'</b><strong class="mobilePlace">Msc '+placeText(r.points)+'</strong></div><div class="mobileAdminMeta"><span><small>Stan.</small><b>'+(r.stand||'—')+'</b></span><span><small>Sektor</small><b>'+esc(r.sector||'—')+'</b></span></div><div class="mobileResultFooter"><span>Waga</span><b>'+resultCellSummary(r)+'</b></div></article>').join('')+'</div>';return desktop+mobile}
function placeText(v){return (v===0||v)?esc(String(v).replace('.',',')):'—'}
function renderGeneralTable(rows){rows=rows||[];if(!rows.length)return '<p class="muted">Brak klasyfikacji końcowej.</p>';const desktop='<div class="tablewrap finalWrap adminDesktopOnly"><table class="generalTable sharpTable"><thead><tr><th class="colRank center">MSC</th><th class="colName">Zawodnik</th><th class="colRound center">T1</th><th class="colRound center">T2</th><th class="colSum center">Suma miejsc</th><th class="colWeight right">Waga</th></tr></thead><tbody>'+rows.map(r=>{const club=String(r.pzw_club||'').trim();return '<tr class="'+placeRowClass(r.rank)+' '+(Number(r.user_id)===Number(ME.id)?'mine':'')+'"><td class="colRank center"><b>'+r.rank+'</b></td><td class="colName nameCell"><b>'+esc(r.name)+'</b>'+(club?'<span class="finalClub small muted '+(SHOW_FINAL_CLUB?'':'hidden')+'"> • '+esc(club)+'</span>':'')+'</td><td class="colRound center scoreCell"><b>'+placeText(r.t1_points)+'</b></td><td class="colRound center scoreCell"><b>'+placeText(r.t2_points)+'</b></td><td class="colSum center sumCell"><b>'+placeText(r.sum_points)+'</b></td><td class="colWeight right weightCell"><b>'+fmtGram(r.total_weight)+'g</b>'+(Number(r.biggest_fish||0)?'<br><span class="bfLine">BF: '+fmtGram(r.biggest_fish)+'g</span>':'')+'</td></tr>'}).join('')+'</tbody></table></div>';const mobile='<div class="adminMobileOnly mobileGeneralList">'+rows.map(r=>{const club=String(r.pzw_club||'').trim();return '<article class="mobileAdminCard '+placeRowClass(r.rank)+'"><div class="mobileAdminCardHead"><strong class="mobileRank">'+r.rank+'</strong><b>'+esc(r.name)+'</b>'+(club?'<span class="finalClub small muted '+(SHOW_FINAL_CLUB?'':'hidden')+'"> • '+esc(club)+'</span>':'')+'</div><div class="mobileScoreGrid"><span><small>T1</small><b>'+placeText(r.t1_points)+'</b></span><span><small>T2</small><b>'+placeText(r.t2_points)+'</b></span><span><small>Suma</small><b>'+placeText(r.sum_points)+'</b></span><span><small>Waga</small><b>'+fmtGram(r.total_weight)+'g</b>'+(Number(r.biggest_fish||0)?'<em>BF '+fmtGram(r.biggest_fish)+'g</em>':'')+'</span></div></article>'}).join('')+'</div>';return desktop+mobile}
function renderPdfPanel(d){
  const c=d.competition;
  return '<div class="card adminExportPanel"><h2>Generowanie plików PDF</h2>'+
    '<p class="small muted">PDF-y mają marginesy do druku i nagłówki bez kolorowego tła. Wszystkie dotychczasowe formularze pozostają dostępne.</p>'+
    '<details class="adminExportGroup"><summary>Losowanie T1 / T2</summary><div class="adminExportGroupBody">'+
      '<div class="grid3"><button type="button" onclick="generateDrawPdf(1)">PDF Losowanie T1</button>'+
      '<button type="button" onclick="generateDrawPdf(2)">PDF Losowanie T2</button>'+
      '<button type="button" class="secondary" onclick="generateDrawPdf(0)">PDF Losowanie T1 + T2</button></div></div></details>'+
    '<details class="adminExportGroup"><summary>Wyniki, sektory i statystyki</summary><div class="adminExportGroupBody">'+
      renderFinalClubToggle()+
      '<div class="grid3"><button type="button" onclick="generateResultsPdfV33(1)">PDF Wyniki T1</button>'+
      '<button type="button" onclick="generateResultsPdfV33(2)">PDF Wyniki T2</button>'+
      '<button type="button" class="secondary" onclick="generateResultsPdfV33(0)">PDF Klasyfikacja końcowa</button></div>'+
      '<div class="grid3"><button type="button" class="secondary" onclick="generateSectorPdf(1)">PDF Sektory T1</button>'+
      '<button type="button" class="secondary" onclick="generateSectorPdf(2)">PDF Sektory T2</button>'+
      '<button type="button" class="secondary" onclick="generateStatsPdf()">PDF Statystyki</button></div></div></details>'+
    '<details class="adminExportGroup"><summary>Arkusze wag i formularze do odczytu ze zdjęć</summary><div class="adminExportGroupBody">'+
      '<button type="button" class="secondary" onclick="generateWeightSheetPdf()">PDF Tabelka wynikowa — 1 strona</button>'+
      '<div class="photoPdfBox"><b>FORMULARZ DO ODCZYTU ZE ZDJĘCIA</b>'+
      '<span>Znaczniki do prostowania zdjęć, szerokie pola wag. * oznacza BF, ostatnia kolumna to SUMA.</span>'+
      '<div class="grid"><button type="button" class="blue" onclick="generatePhotoResultSheetPdf(1)">PDF do zdjęcia — T1</button>'+
      '<button type="button" class="blue" onclick="generatePhotoResultSheetPdf(2)">PDF do zdjęcia — T2</button></div></div></div></details>'+
    '<details class="adminExportGroup"><summary>Lista startowa do wydruku</summary><div class="adminExportGroupBody">'+
      '<button type="button" class="blue" onclick="generateStartListPdf()">PDF Tabela startowa zawodników — 1 strona</button>'+
      '<p class="small muted">Tabela startowa: Lp., Zawodnik, Potwierdzenie ✓, Wpisowe, Koszyk +, Uwagi. Automatycznie wykorzystuje całą stronę.</p>'+
    '</div></details></div>';
}

/* V157 — FotoFB: bezpieczny, deterministyczny generator JPG z gotowych wyników.
   Nie zapisuje nic do bazy i nie zmienia klasyfikacji. */
let FOTO_FB_LAST=null;
let FOTO_FB_PREVIEW_URL='';
let FOTO_FB_PREVIEW_URLS=[];
let FOTO_FB_FILES=[];
const FOTO_FB_ASSET_CACHE={};
const FOTO_FB_MASTER_CACHE={};
let FOTO_FB_MASTER_STATUS={};

async function fotoFbGetMaster(kind){
  if(Object.prototype.hasOwnProperty.call(FOTO_FB_MASTER_CACHE,kind))return FOTO_FB_MASTER_CACHE[kind]||'';
  try{
    const d=await api('/api/admin/fotofb/templates/'+kind);
    const data=String(d.template&&d.template.image_data||'');
    FOTO_FB_MASTER_CACHE[kind]=data;return data;
  }catch(_){FOTO_FB_MASTER_CACHE[kind]='';return ''}
}
async function fotoFbLoadMasterStatus(){
  try{
    const d=await api('/api/admin/fotofb/templates/status');
    FOTO_FB_MASTER_STATUS={};
    (d.templates||[]).forEach(function(t){FOTO_FB_MASTER_STATUS[t.kind]=t});
    ['winners_bg','fish','sectors'].forEach(function(kind){
      const el=q('fotoFbMasterStatus-'+kind),t=FOTO_FB_MASTER_STATUS[kind];
      if(el){
        el.textContent=t?(kind==='winners_bg'?'Twój podkład zapisany ✓':'Wzorzec zapisany ✓'):(kind==='winners_bg'?'Aktywne zdjęcie domyślne — możesz wgrać własny podkład':'Brak wzorca');
        el.className='small '+(t?'ok':'bad');
      }
    });
    await fotoFbRefreshBackgroundPreview();
  }catch(_){}
}
async function fotoFbRefreshBackgroundPreview(){
  const img=q('fotoFbCurrentBackground');if(!img)return;
  const saved=await fotoFbGetMaster('winners_bg');
  img.src=saved||'/podium-trophies-v206.jpg';img.alt=saved?'Wgrany podkład':'Domyślne puchary';
  img.style.objectFit=saved?'contain':'cover';
}
function fotoFbChooseMaster(kind){const el=q('fotoFbMasterInput-'+kind);if(el)el.click()}
function fotoFbResizeMasterFile(file){
  return new Promise(function(resolve,reject){
    if(!file||!/^image\//.test(file.type||''))return reject(new Error('Wybierz plik JPG/PNG/WebP.'));
    const url=URL.createObjectURL(file),img=new Image();
    img.onload=function(){
      try{
        const max=1900,scale=Math.min(1,max/Math.max(img.naturalWidth||1,img.naturalHeight||1));
        const w=Math.max(1,Math.round(img.naturalWidth*scale)),h=Math.max(1,Math.round(img.naturalHeight*scale));
        const c=document.createElement('canvas');c.width=w;c.height=h;
        const ctx=c.getContext('2d');ctx.drawImage(img,0,0,w,h);URL.revokeObjectURL(url);
        resolve(c.toDataURL('image/jpeg',.92));
      }catch(e){URL.revokeObjectURL(url);reject(e)}
    };
    img.onerror=function(){URL.revokeObjectURL(url);reject(new Error('Nie udało się odczytać obrazu.'))};
    img.src=url;
  });
}
async function fotoFbUploadMaster(kind,input){
  try{
    const file=input&&input.files&&input.files[0];if(!file)return;
    msg('Zapisuję wzorzec FotoFB…');
    const dataUrl=await fotoFbResizeMasterFile(file);
    await api('/api/admin/fotofb/templates/'+kind,{method:'PUT',body:JSON.stringify({dataUrl:dataUrl})});
    FOTO_FB_MASTER_CACHE[kind]=dataUrl;
    if(input)input.value='';
    await fotoFbLoadMasterStatus();
    msg('Wzorzec FotoFB zapisany. Generator będzie używał tej grafiki.');
  }catch(e){if(input)input.value='';msg(e.message||'Nie udało się zapisać wzorca','bad')}
}
async function fotoFbDeleteMaster(kind){
  if(!await appConfirmLegacy('Usunąć zapisany wzorzec FotoFB?'))return;
  try{await api('/api/admin/fotofb/templates/'+kind,{method:'DELETE'});delete FOTO_FB_MASTER_CACHE[kind];await fotoFbLoadMasterStatus();msg('Usunięto wzorzec FotoFB.')}catch(e){msg(e.message,'bad')}
}

function fotoFbEditText(id,fallback){
  const el=q(id);return el?String(el.value||'').trim():String(fallback||'');
}
function fotoFbEditedDetail(d){
  const c=Object.assign({},d.competition||{});
  c.title=fotoFbEditText('fotoFbEditTitle',c.title||'Zawody');
  c.__fbSubtitle=fotoFbEditText('fotoFbEditSubtitle','');
  c.competition_date=fotoFbEditText('fotoFbEditDate',c.competition_date||'');
  c.fishery=fotoFbEditText('fotoFbEditFishery',c.fishery||'');
  c.__fbCount=Math.max(0,Number(fotoFbEditText('fotoFbEditCount',(d.activeEntries||[]).length))||0);
  c.__fbFooter=fotoFbEditText('fotoFbEditFooter','Carp & Caraś & Asiotr & Hamur 🐳');
  c.__fbSpecies=fotoFbEditText('fotoFbEditSpecies','');
  return Object.assign({},d,{competition:c});
}
function fotoFbPosterHeader165(c,w,label,logo){
  const title=String(c.title||'ZAWODY'),subtitle=String(c.__fbSubtitle||''),count=Number(c.__fbCount||0);
  const fs=fotoFbTitleSize(title,72,40),metaY=subtitle?126:108,barY=subtitle?181:163,titleY=82;
  let x='<rect x="0" y="0" width="'+w+'" height="292" fill="#04121e" opacity=".93"/>'+
    '<path d="M0 270 Q190 300 380 274 T760 274 T'+w+' 270 V306 H0Z" fill="#04121e" opacity=".96"/>';
  if(logo)x+='<image href="'+logo+'" x="24" y="15" width="150" height="150" preserveAspectRatio="xMidYMid meet" filter="url(#shadow)"/>';
  x+='<text x="'+(w*.56)+'" y="'+titleY+'" text-anchor="middle" font-family="Arial Black,Arial" font-size="'+fs+'" font-weight="1000" fill="url(#gold)" stroke="#000" stroke-width="8" paint-order="stroke">'+fotoFbEscXml(title)+'</text>';
  if(subtitle)x+='<text x="'+(w*.56)+'" y="122" text-anchor="middle" font-family="Arial Black,Arial" font-size="28" font-style="italic" font-weight="900" fill="#eef6ff" stroke="#06131d" stroke-width="5" paint-order="stroke">'+fotoFbEscXml(subtitle)+'</text>';
  const metaW=w-290,part=metaW/3;
  x+='<g transform="translate(190 '+metaY+')">'+
    '<rect x="0" y="0" width="'+(part-8)+'" height="48" rx="12" fill="#073763" stroke="#4fa7de" stroke-width="2"/>'+
    '<rect x="'+part+'" y="0" width="'+(part-8)+'" height="48" rx="12" fill="#073763" stroke="#4fa7de" stroke-width="2"/>'+
    '<rect x="'+(part*2)+'" y="0" width="'+(part-8)+'" height="48" rx="12" fill="#073763" stroke="#4fa7de" stroke-width="2"/>'+
    '<text x="'+((part-8)/2)+'" y="33" text-anchor="middle" font-family="Arial Black,Arial" font-size="22" fill="#fff">'+fotoFbEscXml(fotoFbDate(c))+'</text>'+
    '<text x="'+(part+(part-8)/2)+'" y="33" text-anchor="middle" font-family="Arial Black,Arial" font-size="22" fill="#fff">'+fotoFbEscXml(c.fishery||'Łowisko')+'</text>'+
    '<text x="'+(part*2+(part-8)/2)+'" y="33" text-anchor="middle" font-family="Arial Black,Arial" font-size="22" fill="#fff">'+count+' zawodników</text>'+
    '</g>'+
    '<g transform="translate('+(w-132)+' '+metaY+')"><rect width="112" height="48" rx="10" fill="url(#gold)" stroke="#6c4500" stroke-width="2"/><text x="56" y="33" text-anchor="middle" font-family="Arial Black,Arial" font-size="22" fill="#08131b">2 TURY</text></g>'+
    '<g transform="translate(155 '+barY+')"><path d="M0 16 L28 0 H'+(w-350)+' L'+(w-305)+' 18 L'+(w-330)+' 82 H22 L0 65Z" fill="#07131d" opacity=".98" stroke="#dba31f" stroke-width="4"/><text x="'+((w-305)/2)+'" y="58" text-anchor="middle" font-family="Arial Black,Arial" font-size="44" font-weight="1000" fill="#fff">'+fotoFbEscXml(label)+'</text></g>';
  return x;
}
function fotoFbPosterFooter165(w,h,c){
  const footer=String(c.__fbFooter||'Carp & Caraś & Asiotr & Hamur 🐳');
  return '<g transform="translate(0 '+(h-104)+')"><rect width="'+w+'" height="104" fill="#03111c" opacity=".98"/>'+
    '<path d="M0 4 Q210 28 420 6 T840 6 T'+w+' 4" stroke="#dfa52d" stroke-width="5" fill="none"/>'+
    '<text x="'+(w/2)+'" y="48" text-anchor="middle" font-family="Arial Black,Arial" font-size="38" font-style="italic" font-weight="1000" fill="url(#gold)" stroke="#000" stroke-width="4" paint-order="stroke">METHOD FEEDER</text>'+
    '<text x="'+(w/2)+'" y="82" text-anchor="middle" font-family="Georgia,serif" font-size="24" font-style="italic" font-weight="800" fill="#fff">'+fotoFbEscXml(footer)+'</text></g>';
}
function fotoFbTrophy165(x,y,scale,metal,place){
  const fill=metal==='silver'?'url(#silver)':metal==='bronze'?'url(#bronze)':'url(#gold)';
  const edge=metal==='silver'?'#6f7b86':metal==='bronze'?'#6f2d13':'#7d4b00';
  const shine=metal==='silver'?'#ffffff':metal==='bronze'?'#ffd1a7':'#fff3a3';
  return '<g transform="translate('+x+' '+y+') scale('+scale+')" filter="url(#shadow)">'+
    '<ellipse cx="0" cy="5" rx="108" ry="24" fill="'+shine+'" stroke="'+edge+'" stroke-width="5"/>'+
    '<path d="M-103 5 C-97 80 -82 144 -56 183 C-37 211 -18 225 0 228 C18 225 37 211 56 183 C82 144 97 80 103 5Z" fill="'+fill+'" stroke="'+edge+'" stroke-width="6"/>'+
    '<path d="M-96 41 C-170 19 -184 58 -174 112 C-163 169 -117 184 -82 171" fill="none" stroke="'+fill+'" stroke-width="29"/>'+
    '<path d="M96 41 C170 19 184 58 174 112 C163 169 117 184 82 171" fill="none" stroke="'+fill+'" stroke-width="29"/>'+
    '<path d="M-91 44 C-145 27 -161 56 -153 101 C-146 139 -119 153 -92 150" fill="none" stroke="'+shine+'" stroke-opacity=".42" stroke-width="6"/>'+
    '<path d="M91 44 C145 27 161 56 153 101 C146 139 119 153 92 150" fill="none" stroke="'+shine+'" stroke-opacity=".42" stroke-width="6"/>'+
    '<path d="M-48 22 C-39 72 -27 131 -6 181" fill="none" stroke="'+shine+'" stroke-opacity=".42" stroke-width="14" stroke-linecap="round"/>'+
    '<path d="M34 29 C55 69 61 120 42 171" fill="none" stroke="#5c3500" stroke-opacity=".20" stroke-width="10" stroke-linecap="round"/>'+
    '<circle cx="0" cy="113" r="52" fill="#07131c" stroke="'+shine+'" stroke-width="8"/>'+
    '<circle cx="0" cy="113" r="43" fill="'+fill+'" opacity=".30"/>'+
    '<text x="0" y="139" text-anchor="middle" font-family="Arial Black,Arial" font-size="74" font-weight="1000" fill="'+shine+'" stroke="'+edge+'" stroke-width="3" paint-order="stroke">'+place+'</text>'+
    '<path d="M-38 231 H38 L45 282 H-45Z" fill="'+fill+'" stroke="'+edge+'" stroke-width="5"/>'+
    '<rect x="-88" y="278" width="176" height="38" rx="6" fill="'+fill+'" stroke="'+edge+'" stroke-width="5"/>'+
    '<rect x="-70" y="286" width="140" height="8" rx="4" fill="'+shine+'" opacity=".45"/>'+
    '<ellipse cx="0" cy="314" rx="89" ry="9" fill="#000" opacity=".28"/></g>';
}
function fotoFbWinnerCard165(x,y,w,h,d,metal){
  const border=metal==='silver'?'#eef4f8':metal==='bronze'?'#e18a58':'#f0bb31';
  const head=metal==='silver'?'url(#silver)':metal==='bronze'?'url(#bronze)':'url(#gold)';
  const headFg=metal==='silver'?'#07131b':'#fff';
  const r1=d.r1||{},r2=d.r2||{},nm=String(d.name||'');
  const nf=nm.length>24?23:nm.length>20?26:nm.length>16?29:31;
  const gap=12,inner=w-36,col=(inner-gap)/2;
  const roundBox=function(r,label,xx){
    return '<g transform="translate('+xx+' 166)"><rect width="'+col+'" height="90" rx="9" fill="#111a21" stroke="#ffffff44" stroke-width="2"/>'+
      '<text x="'+(col/2)+'" y="22" text-anchor="middle" font-family="Arial Black,Arial" font-size="17" fill="#f4ca62">'+label+'</text>'+
      '<text x="'+(col/2)+'" y="48" text-anchor="middle" font-family="Arial Black,Arial" font-size="25" fill="#fff">'+fotoFbEscXml(fotoFbGram(r.weight||0))+'</text>'+
      '<text x="'+(col/2)+'" y="69" text-anchor="middle" font-family="Arial Black,Arial" font-size="15" fill="#f4f7f9">M. '+fotoFbEscXml(placeText(r.points))+'</text>'+
      '<text x="'+(col/2)+'" y="86" text-anchor="middle" font-family="Arial Black,Arial" font-size="15" fill="#f4f7f9">SEKTOR '+fotoFbEscXml(r.sector||'—')+'</text></g>';
  };
  return '<g transform="translate('+x+' '+y+')" filter="url(#shadow)"><rect width="'+w+'" height="'+h+'" rx="16" fill="#071018" fill-opacity=".97" stroke="'+border+'" stroke-width="5"/>'+
    '<rect x="8" y="8" width="'+(w-16)+'" height="52" rx="8" fill="'+head+'"/><text x="'+(w/2)+'" y="43" text-anchor="middle" font-family="Arial Black,Arial" font-size="25" fill="'+headFg+'" stroke="'+(metal==='silver'?'none':'#000')+'" stroke-width="2" paint-order="stroke">'+d.rank+'. MIEJSCE</text>'+
    '<text x="'+(w/2)+'" y="101" text-anchor="middle" font-family="Arial Black,Arial" font-size="'+nf+'" fill="#fff"'+(nm.length>21?' textLength="'+(w-42)+'" lengthAdjust="spacingAndGlyphs"':'')+'>'+fotoFbEscXml(nm)+'</text>'+
    '<line x1="20" y1="116" x2="'+(w-20)+'" y2="116" stroke="'+border+'" stroke-opacity=".70"/>'+
    '<text x="20" y="145" font-family="Arial Black,Arial" font-size="17" fill="#dbe5eb">WAGA ŁĄCZNA</text>'+
    '<text x="'+(w-20)+'" y="149" text-anchor="end" font-family="Arial Black,Arial" font-size="29" fill="'+border+'">'+fotoFbEscXml(fotoFbGram(d.total))+'</text>'+
    roundBox(r1,'TURA 1',18)+roundBox(r2,'TURA 2',18+col+gap)+
    '<rect x="18" y="'+(h-37)+'" width="'+(w-36)+'" height="25" rx="7" fill="#0b1821" stroke="'+border+'" stroke-opacity=".45"/>'+
    '<text x="32" y="'+(h-18)+'" font-family="Arial Black,Arial" font-size="15" fill="#dfe8ee">SUMA MIEJSC</text>'+
    '<text x="'+(w-32)+'" y="'+(h-17)+'" text-anchor="end" font-family="Arial Black,Arial" font-size="23" fill="#fff">'+fotoFbEscXml(placeText(d.sum))+'</text></g>';
}
async function fotoFbSvgWinnersClean165(d,bg){
  const w=1400,h=1167,c=d.competition,logo=await fotoFbAssetData('/brand/icon-v217-512.png'),list=fotoFbWinnerData(d);
  if(list.length<3)throw new Error('Klasyfikacja końcowa musi zawierać co najmniej 3 zawodników.');
  const by={};list.forEach(function(r){by[r.rank]=r});
  let svg='<svg xmlns="http://www.w3.org/2000/svg" width="'+w+'" height="'+h+'" viewBox="0 0 '+w+' '+h+'">'+fotoFbDefs()+
    '<image href="'+bg+'" x="0" y="0" width="'+w+'" height="'+h+'" preserveAspectRatio="xMidYMid slice"/>'+
    '<rect width="'+w+'" height="292" fill="#02101b" opacity=".30"/>'+
    '<rect x="0" y="300" width="'+w+'" height="705" fill="#03121b" opacity=".05"/>'+
    '<rect y="1012" width="'+w+'" height="155" fill="#02101b" opacity=".24"/>'+
    fotoFbPosterHeader165(c,w,'ZWYCIĘZCY ZAWODÓW',logo);
  /* V170: puchary pozostają wyłącznie na tle; karty są niżej, aby odsłonić podstawy pucharów. */
  svg+=fotoFbWinnerCard165(48,706,405,294,by[2]||list[1],'silver');
  svg+=fotoFbWinnerCard165(475,690,450,310,by[1]||list[0],'gold');
  svg+=fotoFbWinnerCard165(947,706,405,294,by[3]||list[2],'bronze');
  svg+=fotoFbPosterFooter165(w,h,c)+'</svg>';
  return {svg:svg,w:w,h:h,name:'FotoFB_Zwyciezcy_'+fotoFbSafeFile(c.title)+'.jpg'};
}
async function fotoFbSvgBigFishClean165(d,bg){
  const w=1400,h=1000,c=d.competition,logo=await fotoFbAssetData('/brand/icon-v217-512.png'),rows=fotoFbBigFishRows(d).slice(0,5),species=String(c.__fbSpecies||'');
  if(!rows.length)throw new Error('Brak wpisanych największych ryb BF.');
  let svg='<svg xmlns="http://www.w3.org/2000/svg" width="'+w+'" height="'+h+'" viewBox="0 0 '+w+' '+h+'">'+fotoFbDefs()+
    '<image href="'+bg+'" x="0" y="0" width="'+w+'" height="'+h+'" preserveAspectRatio="xMidYMid slice"/>'+
    '<rect width="'+w+'" height="292" fill="#02101b" opacity=".34"/>'+
    '<rect x="650" y="295" width="730" height="575" rx="26" fill="#06121b" opacity=".96" stroke="#d8a127" stroke-width="3"/>'+
    fotoFbPosterHeader165(c,w,'NAJWIĘKSZE RYBY ZAWODÓW',logo);
  const x=675,top=320,ww=680,rowH=99,gap=10;
  rows.forEach(function(r,i){
    const rank=i+1,y=top+i*(rowH+gap),medal=rank===1?'url(#gold)':rank===2?'url(#silver)':rank===3?'url(#bronze)':'#284456',fg=rank===2?'#09131b':'#fff',nm=String(r.name||''),nf=nm.length>24?23:nm.length>19?26:29;
    svg+='<g transform="translate('+x+' '+y+')"><rect width="'+ww+'" height="'+rowH+'" rx="13" fill="#07151f" stroke="'+(rank<=3?'#e0a72d':'#3c708c')+'" stroke-width="'+(rank<=3?4:2)+'"/><circle cx="48" cy="'+(rowH/2)+'" r="32" fill="'+medal+'"/><text x="48" y="60" text-anchor="middle" font-family="Arial Black,Arial" font-size="31" fill="'+fg+'">'+rank+'</text>'+
      (species?'<text x="96" y="27" font-family="Arial Black,Arial" font-size="16" fill="#f4c75a">'+fotoFbEscXml(species)+'</text>':'')+
      '<text x="96" y="'+(species?54:40)+'" font-family="Arial Black,Arial" font-size="'+nf+'" fill="#fff"'+(nm.length>22?' textLength="320" lengthAdjust="spacingAndGlyphs"':'')+'>'+fotoFbEscXml(nm)+'</text>'+
      '<text x="96" y="'+(species?79:72)+'" font-family="Arial Black,Arial" font-size="18" fill="#d1dde5">Tura '+r.round+' • Stan. '+fotoFbEscXml(r.stand||'—')+(r.sector?' • sektor '+fotoFbEscXml(r.sector):'')+'</text>'+
      '<text x="'+(ww-22)+'" y="62" text-anchor="end" font-family="Arial Black,Arial" font-size="39" fill="#ffd03d">'+fotoFbEscXml(fotoFbGram(r.weight))+'</text></g>';
  });
  svg+=fotoFbPosterFooter165(w,h,c)+'</svg>';
  return {svg:svg,w:w,h:h,name:'FotoFB_TOP5_Najwieksze_Ryby_'+fotoFbSafeFile(c.title)+'.jpg'};
}
function fotoFbMasterTop(c,w,label,logo){
  const title=String(c.title||'ZAWODY'),fs=fotoFbTitleSize(title,78,46),n=(CURRENT_DETAIL&&CURRENT_DETAIL.activeEntries||[]).length;
  let x='<rect x="0" y="0" width="'+w+'" height="300" fill="#04121e" opacity=".965"/>'+
    '<path d="M0 272 Q220 304 460 278 T900 280 T'+w+' 272 L'+w+' 312 H0Z" fill="#071925" opacity=".98"/>';
  if(logo)x+='<image href="'+logo+'" x="22" y="18" width="150" height="150" preserveAspectRatio="xMidYMid meet" filter="url(#shadow)"/>';
  x+='<text x="'+(w*.56)+'" y="82" text-anchor="middle" font-family="Arial Black,Arial" font-size="'+fs+'" font-weight="1000" fill="url(#gold)" stroke="#000" stroke-width="9" paint-order="stroke">'+fotoFbEscXml(title)+'</text>'+
    '<g transform="translate(186 108)"><rect width="'+(w-232)+'" height="64" rx="17" fill="#f5f6f4" opacity=".985"/><text x="'+((w-232)/2)+'" y="43" text-anchor="middle" font-family="Arial Black,Arial" font-size="28" fill="#07121b">'+fotoFbEscXml(fotoFbDate(c))+'  •  '+fotoFbEscXml(c.fishery||'Łowisko')+'  •  '+n+' zawodników</text></g>'+
    '<g transform="translate(158 190)"><path d="M0 12 L24 0 H'+(w-356)+' L'+(w-316)+' 18 L'+(w-334)+' 88 H18 L0 70Z" fill="#051520" opacity=".99" stroke="#e1a529" stroke-width="4"/><text x="'+((w-316)/2)+'" y="61" text-anchor="middle" font-family="Arial Black,Arial" font-size="46" font-weight="1000" fill="#fff">'+fotoFbEscXml(label)+'</text></g>';
  return x;
}
function fotoFbMasterWinnerCard(x,y,w,h,d,metal){
  const fill=metal==='silver'?'url(#silver)':metal==='bronze'?'url(#bronze)':'url(#gold)',fg=metal==='silver'?'#08131b':'#fff',r1=d.r1||{},r2=d.r2||{};
  const nm=String(d.name||''),nf=nm.length>23?27:nm.length>19?30:nm.length>15?33:36,half=(w-52)/2;
  const roundBox=function(r,label,xx){
    return '<g transform="translate('+xx+' 86)"><rect width="'+half+'" height="128" rx="9" fill="#111820" stroke="#ffffff55" stroke-width="2"/>'+
      '<text x="'+(half/2)+'" y="30" text-anchor="middle" font-family="Arial Black,Arial" font-size="22" fill="#f3c653">'+label+'</text>'+
      '<text x="'+(half/2)+'" y="72" text-anchor="middle" font-family="Arial Black,Arial" font-size="34" fill="#fff">'+fotoFbEscXml(fotoFbGram(r.weight||0))+'</text>'+
      '<text x="'+(half/2)+'" y="105" text-anchor="middle" font-family="Arial Black,Arial" font-size="20" fill="#f4f7f8">M. '+fotoFbEscXml(placeText(r.points))+'  •  SEKTOR '+fotoFbEscXml(r.sector||'—')+'</text></g>';
  };
  return '<g transform="translate('+x+' '+y+')" filter="url(#shadow)">'+
    '<rect width="'+w+'" height="'+h+'" rx="17" fill="#070d12" stroke="'+fill+'" stroke-width="6"/>'+
    '<rect x="12" y="10" width="'+(w-24)+'" height="62" rx="9" fill="'+fill+'"/>'+
    '<text x="'+(w/2)+'" y="53" text-anchor="middle" font-family="Arial Black,Arial" font-size="'+nf+'" fill="'+fg+'"'+(nm.length>20?' textLength="'+(w-54)+'" lengthAdjust="spacingAndGlyphs"':'')+'>'+fotoFbEscXml(nm)+'</text>'+
    roundBox(r1,'TURA 1',16)+roundBox(r2,'TURA 2',36+half)+
    '<text x="'+(w/2)+'" y="'+(h-79)+'" text-anchor="middle" font-family="Arial Black,Arial" font-size="27" fill="#fff">SUMA MIEJSC: '+fotoFbEscXml(placeText(d.sum))+'</text>'+
    '<text x="'+(w/2)+'" y="'+(h-27)+'" text-anchor="middle" font-family="Arial Black,Arial" font-size="45" fill="'+fill+'">'+fotoFbEscXml(fotoFbGram(d.total))+'</text></g>';
}
async function fotoFbSvgWinnersMaster(d,master){
  const w=1400,h=1340,c=d.competition,logo=await fotoFbAssetData('/brand/icon-v217-512.png'),list=fotoFbWinnerData(d);
  if(list.length<3)throw new Error('Klasyfikacja końcowa musi zawierać co najmniej 3 zawodników.');
  const by={};list.forEach(function(r){by[r.rank]=r});
  let svg='<svg xmlns="http://www.w3.org/2000/svg" width="'+w+'" height="'+h+'" viewBox="0 0 '+w+' '+h+'">'+fotoFbDefs()+
    '<rect width="'+w+'" height="'+h+'" fill="#06131d"/>'+
    '<svg x="0" y="300" width="'+w+'" height="760" viewBox="0 235 1312 690" preserveAspectRatio="xMidYMid slice"><image href="'+master+'" x="0" y="0" width="1312" height="1199"/></svg>'+
    fotoFbMasterTop(c,w,'ZWYCIĘZCY ZAWODÓW',logo)+
    '<rect x="35" y="660" width="1330" height="430" rx="30" fill="#071018" opacity=".985" stroke="#d6a334" stroke-width="2"/>';
  svg+=fotoFbMasterWinnerCard(55,735,400,330,by[2]||list[1],'silver');
  svg+=fotoFbMasterWinnerCard(500,675,400,370,by[1]||list[0],'gold');
  svg+=fotoFbMasterWinnerCard(945,735,400,330,by[3]||list[2],'bronze');
  svg+=fotoFbFooter(w,h);
  svg+='</svg>';
  return {svg:svg,w:w,h:h,name:'FotoFB_Zwyciezcy_'+fotoFbSafeFile(c.title)+'.jpg'};
}
async function fotoFbSvgBigFishMaster(d,master){
  const w=1400,h=990,c=d.competition,logo=await fotoFbAssetData('/brand/icon-v217-512.png'),rows=fotoFbBigFishRows(d).slice(0,5);
  if(!rows.length)throw new Error('Brak wpisanych największych ryb BF.');
  let svg='<svg xmlns="http://www.w3.org/2000/svg" width="'+w+'" height="'+h+'" viewBox="0 0 '+w+' '+h+'">'+fotoFbDefs()+
    '<rect width="'+w+'" height="'+h+'" fill="#06131d"/>'+
    '<svg x="0" y="300" width="650" height="565" viewBox="0 58 214 182" preserveAspectRatio="xMidYMid slice"><image href="'+master+'" x="0" y="0" width="406" height="287"/></svg>'+
    '<rect x="640" y="294" width="740" height="575" rx="28" fill="#06121b" opacity=".995" stroke="#d9a127" stroke-width="3"/>'+
    fotoFbMasterTop(c,w,'NAJWIĘKSZE RYBY ZAWODÓW',logo);
  const x=665,top=315,ww=690,rowH=101,gap=8;
  rows.forEach(function(r,i){
    const rank=i+1,y=top+i*(rowH+gap),medal=rank===1?'url(#gold)':rank===2?'url(#silver)':rank===3?'url(#bronze)':'#263e4d',fg=rank===2?'#08131b':'#fff',nm=String(r.name||''),nf=nm.length>24?24:nm.length>19?27:30;
    svg+='<g transform="translate('+x+' '+y+')"><rect width="'+ww+'" height="'+rowH+'" rx="15" fill="#081721" stroke="'+(rank<=3?'#e1a72e':'#3c708c')+'" stroke-width="'+(rank<=3?4:2)+'"/><circle cx="50" cy="'+(rowH/2)+'" r="33" fill="'+medal+'"/><text x="50" y="'+(rowH*.61)+'" text-anchor="middle" font-family="Arial Black,Arial" font-size="32" fill="'+fg+'">'+rank+'</text><text x="100" y="41" font-family="Arial Black,Arial" font-size="'+nf+'" fill="#fff"'+(nm.length>22?' textLength="330" lengthAdjust="spacingAndGlyphs"':'')+'>'+fotoFbEscXml(nm)+'</text><text x="100" y="73" font-family="Arial Black,Arial" font-size="20" fill="#cbd8df">Tura '+r.round+' • Stan. '+fotoFbEscXml(r.stand||'—')+(r.sector?' • sektor '+fotoFbEscXml(r.sector):'')+'</text><text x="'+(ww-22)+'" y="64" text-anchor="end" font-family="Arial Black,Arial" font-size="39" fill="#ffd03b">'+fotoFbEscXml(fotoFbGram(r.weight))+'</text></g>';
  });
  svg+=fotoFbFooter(w,h);
  svg+='</svg>';
  return {svg:svg,w:w,h:h,name:'FotoFB_TOP5_Najwieksze_Ryby_'+fotoFbSafeFile(c.title)+'.jpg'};
}
function fotoFbMasterSectorCard(group,x,y,w,h,color,bf){
  const rows=group.rows||[],headH=74,colH=42,bfH=bf?82:18;
  const usable=h-headH-colH-bfH-12,rowH=Math.max(34,Math.min(56,Math.floor(usable/Math.max(1,rows.length)))),fs=Math.max(18,Math.min(27,Math.floor(rowH*.49)));
  const xM=40,xS=101,xN=148,xW=w-18,wWeight=154,nameMax=Math.max(150,xW-wWeight-xN-12);
  let z='<g transform="translate('+x+' '+y+')" filter="url(#shadow)"><rect width="'+w+'" height="'+h+'" rx="18" fill="#07131d" stroke="'+color+'" stroke-width="7"/><rect x="0" y="0" width="'+w+'" height="'+headH+'" rx="14" fill="'+color+'"/><text x="'+(w/2)+'" y="50" text-anchor="middle" font-family="Arial Black,Arial" font-size="39" fill="#fff" stroke="#000" stroke-width="2" paint-order="stroke">SEKTOR '+fotoFbEscXml(group.sector)+'</text><rect x="8" y="'+headH+'" width="'+(w-16)+'" height="'+colH+'" fill="#06345b"/><text x="'+xM+'" y="'+(headH+29)+'" text-anchor="middle" font-family="Arial Black,Arial" font-size="17" fill="#fff">M-ce</text><text x="'+xS+'" y="'+(headH+29)+'" text-anchor="middle" font-family="Arial Black,Arial" font-size="17" fill="#fff">Stan.</text><text x="'+xN+'" y="'+(headH+29)+'" font-family="Arial Black,Arial" font-size="17" fill="#fff">Zawodnik</text><text x="'+xW+'" y="'+(headH+29)+'" text-anchor="end" font-family="Arial Black,Arial" font-size="17" fill="#fff">Waga</text>';
  rows.forEach(function(r,i){
    const yy=headH+colH+i*rowH,rank=Number(r.points||0),base=i%2?'#e8edf0':'#ffffff',fg='#07131a',nm=String(r.name||''),nf=nm.length>26?Math.max(17,fs-5):nm.length>22?Math.max(18,fs-3):nm.length>18?Math.max(19,fs-2):fs,pc=rank===1?'#ef1717':rank===2?'#238be8':rank===3?'#19a84c':'#f5f6f6',pfg=rank<=3?'#fff':'#07131a';
    z+='<rect x="8" y="'+yy+'" width="'+(w-16)+'" height="'+rowH+'" fill="'+base+'"/><rect x="8" y="'+yy+'" width="64" height="'+rowH+'" fill="'+pc+'"/><line x1="72" y1="'+yy+'" x2="72" y2="'+(yy+rowH)+'" stroke="#b8c3ca"/><line x1="126" y1="'+yy+'" x2="126" y2="'+(yy+rowH)+'" stroke="#c6ced3"/><line x1="'+(xW-wWeight)+'" y1="'+yy+'" x2="'+(xW-wWeight)+'" y2="'+(yy+rowH)+'" stroke="#c6ced3"/><text x="'+xM+'" y="'+(yy+rowH*.70)+'" text-anchor="middle" font-family="Arial Black,Arial" font-size="'+(fs+2)+'" fill="'+pfg+'">'+fotoFbEscXml(placeText(r.points))+'</text><text x="'+xS+'" y="'+(yy+rowH*.70)+'" text-anchor="middle" font-family="Arial Black,Arial" font-size="'+fs+'" fill="'+fg+'">'+fotoFbEscXml(r.stand||'—')+'</text><text x="'+xN+'" y="'+(yy+rowH*.70)+'" font-family="Arial Black,Arial" font-size="'+nf+'" fill="'+fg+'"'+(nm.length>18?' textLength="'+nameMax+'" lengthAdjust="spacingAndGlyphs"':'')+'>'+fotoFbEscXml(nm)+'</text><text x="'+xW+'" y="'+(yy+rowH*.70)+'" text-anchor="end" font-family="Arial Black,Arial" font-size="'+fs+'" fill="'+fg+'">'+fotoFbEscXml(fotoFbGram(r.weight||0))+'</text>';
  });
  if(bf){
    const by=h-75;
    z+='<g transform="translate(12 '+by+')"><rect width="'+(w-24)+'" height="62" rx="10" fill="'+color+'" stroke="#ffc84d" stroke-width="2"/><text x="15" y="22" font-family="Arial Black,Arial" font-size="14" fill="#fff">NAJWIĘKSZA RYBA</text><text x="15" y="48" font-family="Arial Black,Arial" font-size="19" fill="#fff">'+fotoFbEscXml(bf.name||'—')+' • Stan. '+fotoFbEscXml(bf.stand||'—')+'</text><text x="'+(w-47)+'" y="45" text-anchor="end" font-family="Arial Black,Arial" font-size="28" fill="#ffd34c">'+fotoFbEscXml(fotoFbGram(bf.weight))+'</text></g>';
  }
  z+='</g>';return z;
}
async function fotoFbSvgSectorsMaster(d,round,master){
  round=Number(round)===2?2:1;
  const w=1400,h=1800,c=d.competition,logo=await fotoFbAssetData('/brand/icon-v217-512.png'),rows=round===2?(d.classification&&d.classification.round2||[]):(d.classification&&d.classification.round1||[]),groups=groupRowsBySector(rows);
  if(!groups.length)throw new Error('Brak wyników sektorowych Tury '+round+'.');
  if(groups.length>4)return null;
  let svg='<svg xmlns="http://www.w3.org/2000/svg" width="'+w+'" height="'+h+'" viewBox="0 0 '+w+' '+h+'">'+fotoFbDefs()+'<image href="'+master+'" x="0" y="0" width="'+w+'" height="'+h+'" preserveAspectRatio="xMidYMid slice"/>'+fotoFbMasterTop(c,w,'WYNIKI SEKTOROWE — TURA '+round,logo);
  svg+='<rect x="18" y="304" width="1364" height="1358" rx="28" fill="#06131d" opacity=".965" stroke="#d59b1f" stroke-width="3"/>'+
       '<rect x="32" y="320" width="1336" height="1328" rx="22" fill="#0a1d29" opacity=".94"/>';
  const colors=['#b88908','#0876c9','#0d943d','#c52c28'];
  if(groups.length===1){
    const bf=fotoFbSectorBigFish(d,round,groups[0].sector);
    svg+=fotoFbMasterSectorCard(groups[0],120,390,1160,1120,colors[0],bf);
  }else if(groups.length===2){
    const boxW=646,boxH=1120;
    groups.forEach(function(g,i){svg+=fotoFbMasterSectorCard(g,40+i*674,390,boxW,boxH,colors[i],fotoFbSectorBigFish(d,round,g.sector))});
  }else if(groups.length===3){
    const boxW=646,topH=565,bottomW=1000,bottomH=570;
    svg+=fotoFbMasterSectorCard(groups[0],40,380,boxW,topH,colors[0],fotoFbSectorBigFish(d,round,groups[0].sector));
    svg+=fotoFbMasterSectorCard(groups[1],714,380,boxW,topH,colors[1],fotoFbSectorBigFish(d,round,groups[1].sector));
    svg+=fotoFbMasterSectorCard(groups[2],200,970,bottomW,bottomH,colors[2],fotoFbSectorBigFish(d,round,groups[2].sector));
  }else{
    const boxW=646,boxH=590,xs=[40,714],ys=[360,975];
    groups.forEach(function(g,i){svg+=fotoFbMasterSectorCard(g,xs[i%2],ys[Math.floor(i/2)],boxW,boxH,colors[i],fotoFbSectorBigFish(d,round,g.sector))});
  }
  svg+=fotoFbFooter(w,h);
  svg+='</svg>';
  return {svg:svg,w:w,h:h,name:'FotoFB_Wyniki_Sektorowe_T'+round+'_'+fotoFbSafeFile(c.title)+'.jpg'};
}


function fotoFbEscXml(v){
  return String(v==null?'':v).replace(/[&<>"']/g,function(c){return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&apos;'}[c]});
}
function fotoFbSafeFile(v){
  return String(v||'zawody').normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/[^a-zA-Z0-9_-]+/g,'_').replace(/^_+|_+$/g,'').slice(0,70)||'zawody';
}
function fotoFbGram(v){return fmtGram(Number(v||0))+' g'}
function fotoFbDate(c){return fmtDate(c&&c.competition_date||'')}
function fotoFbTitleSize(t,max,min){
  const n=String(t||'').length;
  return Math.max(min||38,Math.min(max||66,Math.round((max||66)*(n<=18?1:n<=28?.88:n<=40?.74:.62))));
}
async function fotoFbAssetData(path){
  if(FOTO_FB_ASSET_CACHE[path])return FOTO_FB_ASSET_CACHE[path];
  try{
    const r=await fetch(path,{cache:'force-cache'});if(!r.ok)throw new Error('asset');
    const b=await r.blob();
    const u=await new Promise(function(resolve,reject){const fr=new FileReader();fr.onload=function(){resolve(fr.result)};fr.onerror=reject;fr.readAsDataURL(b)});
    FOTO_FB_ASSET_CACHE[path]=String(u);return String(u);
  }catch(_){return ''}
}
function fotoFbDefs(){
  return '<defs>'+
    '<linearGradient id="sky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#0d4f83"/><stop offset=".46" stop-color="#f49b36"/><stop offset=".63" stop-color="#ffd66a"/><stop offset="1" stop-color="#16344a"/></linearGradient>'+
    '<linearGradient id="water" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#2777a7"/><stop offset=".45" stop-color="#174a69"/><stop offset="1" stop-color="#041521"/></linearGradient>'+
    '<linearGradient id="gold" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#fff1a8"/><stop offset=".24" stop-color="#f4b321"/><stop offset=".52" stop-color="#fff3a2"/><stop offset=".75" stop-color="#bd7100"/><stop offset="1" stop-color="#ffe07a"/></linearGradient>'+
    '<linearGradient id="silver" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#ffffff"/><stop offset=".28" stop-color="#adb8c6"/><stop offset=".55" stop-color="#f7fbff"/><stop offset="1" stop-color="#667486"/></linearGradient>'+
    '<linearGradient id="bronze" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#ffd0a0"/><stop offset=".35" stop-color="#b65b24"/><stop offset=".64" stop-color="#f0a060"/><stop offset="1" stop-color="#713014"/></linearGradient>'+
    '<linearGradient id="dark" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#122b3b"/><stop offset="1" stop-color="#02070b"/></linearGradient>'+
    '<filter id="shadow" x="-30%" y="-30%" width="160%" height="160%"><feDropShadow dx="0" dy="8" stdDeviation="10" flood-color="#000" flood-opacity=".75"/></filter>'+
    '<filter id="glow" x="-50%" y="-50%" width="200%" height="200%"><feGaussianBlur stdDeviation="9" result="b"/><feMerge><feMergeNode in="b"/><feMergeNode in="SourceGraphic"/></feMerge></filter>'+
    '</defs>';
}
function fotoFbScene(w,h,logo,carp){
  const lakeY=Math.round(h*.43),sunX=Math.round(w*.78),sunY=Math.round(h*.29);
  let x='<rect width="'+w+'" height="'+h+'" fill="#071520"/>'+
    '<rect width="'+w+'" height="'+lakeY+'" fill="url(#sky)"/>'+
    '<circle cx="'+sunX+'" cy="'+sunY+'" r="'+Math.round(w*.045)+'" fill="#fff8c7" opacity=".98" filter="url(#glow)"/>'+
    '<ellipse cx="'+sunX+'" cy="'+(lakeY+60)+'" rx="'+Math.round(w*.055)+'" ry="'+Math.round(h*.25)+'" fill="#ffce58" opacity=".2"/>'+
    '<rect y="'+lakeY+'" width="'+w+'" height="'+(h-lakeY)+'" fill="url(#water)"/>'+
    '<path d="M0 '+(lakeY-22)+' Q120 '+(lakeY-78)+' 260 '+(lakeY-30)+' Q410 '+(lakeY-112)+' 575 '+(lakeY-35)+' Q760 '+(lakeY-92)+' 910 '+(lakeY-30)+' Q1100 '+(lakeY-80)+' '+w+' '+(lakeY-28)+' V'+(lakeY+12)+' H0Z" fill="#0b211c" opacity=".94"/>'+
    '<g opacity=".2" stroke="#ffd66b" stroke-width="4"><path d="M'+(sunX-85)+' '+(lakeY+20)+' L'+(sunX+65)+' '+(h-130)+'"/><path d="M'+(sunX-55)+' '+(lakeY+16)+' L'+(sunX+110)+' '+(h-160)+'"/></g>'+
    '<g fill="#102a18" opacity=".98"><path d="M0 '+(h-135)+' Q80 '+(h-230)+' 155 '+(h-118)+' Q215 '+(h-245)+' 280 '+(h-115)+' Q345 '+(h-235)+' 420 '+(h-120)+' V'+h+' H0Z"/><path d="M'+w+' '+(h-140)+' Q'+(w-90)+' '+(h-245)+' '+(w-165)+' '+(h-120)+' Q'+(w-225)+' '+(h-250)+' '+(w-310)+' '+(h-118)+' V'+h+' H'+w+'Z"/></g>'+
    '<g opacity=".93" fill="#070b0c"><circle cx="'+Math.round(w*.12)+'" cy="'+(lakeY+50)+'" r="24"/><path d="M'+Math.round(w*.10)+' '+(lakeY+75)+' h54 l35 140 h-112z"/><rect x="'+Math.round(w*.085)+'" y="'+(lakeY+202)+'" width="118" height="15" rx="6"/><path d="M'+Math.round(w*.15)+' '+(lakeY+86)+' Q'+Math.round(w*.32)+' '+(lakeY-80)+' '+Math.round(w*.47)+' '+(lakeY-8)+'" stroke="#080b0c" stroke-width="8" fill="none"/></g>';
  if(carp)x+='<image href="'+carp+'" x="'+Math.round(w*.78)+'" y="'+Math.round(h*.59)+'" width="'+Math.round(w*.26)+'" height="'+Math.round(h*.24)+'" preserveAspectRatio="xMidYMid meet" opacity=".6"/>';
  if(logo)x+='<image href="'+logo+'" x="22" y="18" width="'+Math.round(w*.115)+'" height="'+Math.round(w*.115)+'" preserveAspectRatio="xMidYMid meet" filter="url(#shadow)"/>';
  x+='<rect width="'+w+'" height="'+h+'" fill="url(#dark)" opacity=".08"/>';
  return x;
}
function fotoFbHeader(c,w,subtitle,logo){
  const title=fotoFbEscXml(c.title||'ZAWODY');
  const fs=fotoFbTitleSize(title,74,42),n=(CURRENT_DETAIL&&CURRENT_DETAIL.activeEntries||[]).length;
  let x='<text x="'+(w*.55)+'" y="86" text-anchor="middle" font-family="Arial Black,Arial,sans-serif" font-size="'+fs+'" font-weight="1000" fill="url(#gold)" stroke="#06121c" stroke-width="9" paint-order="stroke" filter="url(#shadow)">'+title+'</text>';
  x+='<g transform="translate('+Math.round(w*.15)+' 112)"><rect x="0" y="0" width="'+Math.round(w*.80)+'" height="62" rx="20" fill="#071a2b" opacity=".96" stroke="#9dd6f1" stroke-width="2"/><text x="'+Math.round(w*.40)+'" y="41" text-anchor="middle" font-family="Arial Black,Arial,sans-serif" font-size="'+Math.round(w*.021)+'" font-weight="900" fill="#fff">'+fotoFbEscXml(fotoFbDate(c))+'  •  '+fotoFbEscXml(c.fishery||'Łowisko')+'  •  '+n+' zawodników</text></g>';
  x+='<g transform="translate('+Math.round(w*.10)+' 196)"><path d="M0 18 Q18 0 46 0 H'+Math.round(w*.75)+' Q'+Math.round(w*.79)+' 0 '+Math.round(w*.81)+' 18 L'+Math.round(w*.79)+' 92 Q'+Math.round(w*.77)+' 108 '+Math.round(w*.73)+' 108 H46 Q18 108 0 88Z" fill="#071a2b" opacity=".98" stroke="#d89d1e" stroke-width="3"/><text x="'+Math.round(w*.405)+'" y="72" text-anchor="middle" font-family="Arial Black,Arial,sans-serif" font-size="'+Math.round(w*.043)+'" font-weight="1000" fill="#fff" stroke="#000" stroke-width="2" paint-order="stroke">'+fotoFbEscXml(subtitle)+'</text></g>';
  return x;
}
function fotoFbFooter(w,h){
  const main=Math.round(w*.031),sub=Math.round(w*.021);
  return '<g transform="translate(0 '+(h-118)+')"><rect width="'+w+'" height="118" fill="#03111c" opacity=".985"/><path d="M0 5 Q180 38 350 8 T720 8 T'+w+' 8" stroke="#dfa52d" stroke-width="5" fill="none"/><text x="'+(w*.42)+'" y="56" text-anchor="middle" font-family="Arial Black,Arial,sans-serif" font-size="'+main+'" font-style="italic" font-weight="1000" fill="url(#gold)" stroke="#000" stroke-width="4" paint-order="stroke">METHOD FEEDER</text><text x="'+(w*.57)+'" y="96" text-anchor="middle" font-family="Georgia,serif" font-size="'+sub+'" font-style="italic" font-weight="800" fill="#fff">Carp &amp; Caraś &amp; Asiotr &amp; Hamur 🐳</text></g>';
}
function fotoFbTrophy(x,y,scale,metal,place){
  const g=metal==='silver'?'url(#silver)':metal==='bronze'?'url(#bronze)':'url(#gold)';
  return '<g transform="translate('+x+' '+y+') scale('+scale+')" filter="url(#shadow)"><ellipse cx="0" cy="3" rx="112" ry="22" fill="'+g+'" stroke="#4b2d05" stroke-width="5"/><path d="M-102 6 Q-94 118 -62 168 Q-36 205 0 208 Q36 205 62 168 Q94 118 102 6Z" fill="'+g+'" stroke="#4b2d05" stroke-width="6"/><path d="M-92 34 Q-174 12 -172 104 Q-168 171 -87 170" fill="none" stroke="'+g+'" stroke-width="30"/><path d="M92 34 Q174 12 172 104 Q168 171 87 170" fill="none" stroke="'+g+'" stroke-width="30"/><path d="M-55 18 Q-31 138 0 172 Q31 138 55 18" fill="#fff" opacity=".20"/><circle cx="0" cy="102" r="49" fill="#07121b" stroke="'+g+'" stroke-width="11"/><path d="M-24 211 H24 L34 274 H-34Z" fill="'+g+'" stroke="#4b2d05" stroke-width="4"/><rect x="-83" y="268" width="166" height="32" rx="8" fill="'+g+'" stroke="#4b2d05" stroke-width="4"/><text x="0" y="124" text-anchor="middle" font-family="Arial Black,Arial" font-size="70" font-weight="1000" fill="'+g+'">'+place+'</text></g>';
}
function fotoFbWinnerData(d){
  const gen=(d.classification&&d.classification.general||[]).slice().sort(function(a,b){return Number(a.rank||999)-Number(b.rank||999)}).slice(0,3);
  const r1={};(d.classification&&d.classification.round1||[]).forEach(function(r){r1[Number(r.user_id)]=r});
  const r2={};(d.classification&&d.classification.round2||[]).forEach(function(r){r2[Number(r.user_id)]=r});
  return gen.map(function(g){return {rank:Number(g.rank),name:g.name||'',sum:Number(g.sum_points||0),total:Number(g.total_weight||0),bf:Number(g.biggest_fish||0),r1:r1[Number(g.user_id)]||{},r2:r2[Number(g.user_id)]||{}}});
}
function fotoFbWinnerPlaque(x,y,w,h,d,metal){
  const fill=metal==='silver'?'#dfe6ee':metal==='bronze'?'#c97842':'#dca80f';
  const border=metal==='silver'?'#eef5fc':metal==='bronze'?'#ffb779':'#ffe284';
  const headText=metal==='silver'?'#07121b':'#fff';
  const r1=d.r1||{},r2=d.r2||{},nameFs=d.name.length>22?25:d.name.length>17?29:33;
  const boxY=142,rowH=62,colGap=8,colW=(w-56-colGap)/2;
  const one=function(r,label,xx){
    return '<g transform="translate('+xx+' '+boxY+')"><rect width="'+colW+'" height="'+rowH+'" rx="10" fill="#101b23" stroke="'+border+'" stroke-width="1.5" opacity=".97"/><text x="'+(colW/2)+'" y="20" text-anchor="middle" font-family="Arial Black,Arial" font-size="17" fill="#e8eef2">'+label+'</text><text x="'+(colW/2)+'" y="45" text-anchor="middle" font-family="Arial Black,Arial" font-size="22" fill="#fff">'+fotoFbEscXml(fotoFbGram(r.weight||0))+'</text><text x="'+(colW/2)+'" y="59" text-anchor="middle" font-family="Arial,sans-serif" font-size="12" fill="#c9d6df">m. '+fotoFbEscXml(placeText(r.points))+' • sektor '+fotoFbEscXml(r.sector||'—')+'</text></g>';
  };
  return '<g transform="translate('+x+' '+y+')" filter="url(#shadow)"><rect width="'+w+'" height="'+h+'" rx="22" fill="#06131d" stroke="'+border+'" stroke-width="6"/><rect x="0" y="0" width="'+w+'" height="62" rx="17" fill="'+fill+'"/><text x="'+(w/2)+'" y="43" text-anchor="middle" font-family="Arial Black,Arial" font-size="29" font-weight="1000" fill="'+headText+'">'+d.rank+'. MIEJSCE</text><text x="'+(w/2)+'" y="112" text-anchor="middle" font-family="Arial Black,Arial" font-size="'+nameFs+'" font-weight="1000" fill="#fff">'+fotoFbEscXml(d.name)+'</text><line x1="28" y1="128" x2="'+(w-28)+'" y2="128" stroke="'+border+'" stroke-width="2" opacity=".75"/>'+one(r1,'TURA 1',28)+one(r2,'TURA 2',28+colW+colGap)+'<rect x="16" y="'+(h-70)+'" width="'+(w-32)+'" height="52" rx="13" fill="'+fill+'" opacity=".98"/><text x="28" y="'+(h-35)+'" font-family="Arial Black,Arial" font-size="21" fill="'+headText+'">SUMA '+fotoFbEscXml(placeText(d.sum))+' pkt</text><text x="'+(w-25)+'" y="'+(h-34)+'" text-anchor="end" font-family="Arial Black,Arial" font-size="28" fill="'+headText+'">'+fotoFbEscXml(fotoFbGram(d.total))+'</text></g>';
}

/* V208: fotograficzna kompozycja pucharów V206, zachowane czytelne tablice. */
function fotoFbWinnerCard206(d,metal,x,y,w,h){
  const border=metal==='gold'?'#ffdc78':metal==='silver'?'#e8f3ff':'#efae85',
    fill=metal==='gold'?'url(#gold)':metal==='silver'?'url(#silver)':'url(#bronze)',
    textColor=metal==='silver'?'#152432':'#291609',
    name=String(d.name||'—').trim(),words=name.split(/\s+/).filter(Boolean),
    points=placeText(d.sum),weight=fotoFbGram(d.total||0),bf=Number(d.bf||0)>0?fotoFbGram(d.bf):'';
  let names;
  if(words.length<=1)names=[name];
  else if(words.length===2)names=words;
  else{let a='',b='';words.forEach(word=>{if(!b&&(!a||(a+' '+word).length<=name.length/2))a+=(a?' ':'')+word;else b+=(b?' ':'')+word});names=[a,b||''].filter(Boolean)}
  const fitted=(s,y)=>{const fs=s.length>24?31:s.length>19?35:s.length>15?40:s.length>11?46:53,fit=s.length*fs*.64>w-45?' textLength="'+(w-46)+'" lengthAdjust="spacingAndGlyphs"':'';
    return '<text x="'+(w/2)+'" y="'+y+'" text-anchor="middle" font-family="Arial Black,Arial,sans-serif" font-weight="900" font-size="'+fs+'" fill="#fff"'+fit+'>'+fotoFbEscXml(s)+'</text>'};
  const metric=(s,y)=>{const fs=s.length>12?33:s.length>9?37:44,fit=s.length*fs*.63>210?' textLength="205" lengthAdjust="spacingAndGlyphs"':'';
    return '<text x="'+(w-24)+'" y="'+y+'" text-anchor="end" font-family="Arial Black,Arial,sans-serif" font-weight="900" font-size="'+fs+'" fill="'+border+'"'+fit+'>'+fotoFbEscXml(s)+'</text>'};
  let out='<g transform="translate('+x+' '+y+')" filter="url(#shadow)"><rect width="'+w+'" height="'+h+'" rx="21" fill="#091823" stroke="'+border+'" stroke-width="'+(metal==='gold'?7:5)+'"/>'+
    '<rect x="9" y="9" width="'+(w-18)+'" height="68" rx="14" fill="'+fill+'"/>'+
    '<text x="'+(w/2)+'" y="58" text-anchor="middle" font-family="Arial Black,Arial,sans-serif" font-size="39" font-weight="900" fill="'+textColor+'">'+fotoFbEscXml(d.rank)+'. MIEJSCE</text>';
  out+=names.length===1?fitted(names[0],151):fitted(names[0],126)+fitted(names.slice(1).join(' '),183);
  out+='<path d="M23 210 H'+(w-23)+'" stroke="'+border+'" stroke-width="3" stroke-opacity=".7"/>'+
    '<text x="25" y="274" font-family="Arial Black,Arial,sans-serif" font-size="28" fill="#fff">PUNKTY</text>'+metric(points,278)+
    '<path d="M23 300 H'+(w-23)+'" stroke="#61788c" stroke-width="2"/>'+
    '<text x="25" y="369" font-family="Arial Black,Arial,sans-serif" font-size="28" fill="#fff">WAGA</text>'+metric(weight,373);
  if(bf)out+='<rect x="20" y="410" width="'+(w-40)+'" height="59" rx="10" fill="#203849"/>'+
    '<text x="32" y="450" font-family="Arial Black,Arial,sans-serif" font-size="28" fill="#fff">BF</text>'+
    '<text x="'+(w-28)+'" y="451" text-anchor="end" font-family="Arial Black,Arial,sans-serif" font-size="'+(bf.length>10?33:38)+'" font-weight="900" fill="'+border+'">'+fotoFbEscXml(bf)+'</text>';
  return out+'</g>';
}
async function fotoFbSvgWinners(d){
  const edited=fotoFbEditedDetail(d),c=edited.competition,list=fotoFbWinnerData(edited),w=1400,h=1460;
  if(list.length<3)throw new Error('Klasyfikacja końcowa musi zawierać co najmniej 3 zawodników.');
  const [saved,logo]=await Promise.all([fotoFbGetMaster('winners_bg'),fotoFbAssetData('/brand/icon-v217-512.png')]);
  const trophies=saved||await fotoFbAssetData('/podium-trophies-v206.jpg');
  if(!trophies)throw new Error('Nie udało się pobrać podkładu. Wgraj własny.');
  const backgroundMode=saved?await new Promise(resolve=>{
    const im=new Image();im.onload=()=>resolve(im.naturalWidth/Math.max(1,im.naturalHeight)>1.7?'wide':'poster');
    im.onerror=()=>resolve('poster');im.src=saved;
  }):'wide';
  const by={};list.forEach(function(r){by[r.rank]=r});
  const title=String(c.title||'ZAWODY').trim(),words=title.split(/\s+/),date=fotoFbDate(c),venue=String(c.fishery||'—').trim(),
    lines=[],footer=String(c.__fbFooter||'Carp & Caraś & Asiotr & Hamur').replace(/\s*🐳\s*$/,'');
  if(title.length>27&&words.length>1){
    let a='',b='',half=Math.ceil(title.length/2);
    words.forEach(function(word){if(!b&&(!a||(a+' '+word).length<=half))a+=(a?' ':'')+word;else b+=(b?' ':'')+word});
    lines.push(a,b);
  }else lines.push(title);
  const fs=title.length>64?46:title.length>43?53:lines.length>1?61:77;
  let svg='<svg xmlns="http://www.w3.org/2000/svg" width="'+w+'" height="'+h+'" viewBox="0 0 '+w+' '+h+'">'+fotoFbDefs()+
    '<defs><linearGradient id="podiumDark206" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#0a1b2a"/><stop offset="1" stop-color="#02080e"/></linearGradient>'+
    '<linearGradient id="podiumFade206" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#02080e" stop-opacity="0"/><stop offset="1" stop-color="#02080e" stop-opacity="1"/></linearGradient></defs>'+
    '<rect width="'+w+'" height="'+h+'" fill="url(#podiumDark206)"/>'+
    (backgroundMode==='poster'?'<image href="'+trophies+'" x="0" y="0" width="1400" height="1460" preserveAspectRatio="xMidYMid slice"/>':'')+
    '<rect width="'+w+'" height="296" fill="#051321" opacity="'+(backgroundMode==='poster'?'.91':'1')+'"/>'+
    '<path d="M40 25 H480 M920 25 H1360" stroke="#ddab36" stroke-width="5"/>'+
    (logo?'<image href="'+logo+'" x="28" y="37" width="148" height="148" preserveAspectRatio="xMidYMid meet"/>':'')+
    '<text x="774" y="'+(lines.length===1?130:92)+'" text-anchor="middle" font-family="Arial Black,Arial,sans-serif" font-size="'+fs+'" font-weight="1000" fill="#ffda70" stroke="#08131d" stroke-width="8" paint-order="stroke"'+(lines[0].length>35?' textLength="1150" lengthAdjust="spacingAndGlyphs"':'')+'>'+fotoFbEscXml(lines[0])+'</text>';
  if(lines.length>1)svg+='<text x="774" y="151" text-anchor="middle" font-family="Arial Black,Arial,sans-serif" font-size="'+fs+'" font-weight="1000" fill="#ffda70" stroke="#08131d" stroke-width="7" paint-order="stroke"'+(lines[1].length>35?' textLength="1150" lengthAdjust="spacingAndGlyphs"':'')+'>'+fotoFbEscXml(lines[1])+'</text>';
  svg+='<rect x="42" y="188" width="1316" height="94" rx="23" fill="#050d15" stroke="#e2a834" stroke-width="4"/>'+
    '<path d="M699 197 V274" stroke="#d6a74c" stroke-width="3"/>'+
    '<text x="71" y="216" font-family="Arial Black,Arial,sans-serif" font-size="24" fill="#efc56d">DATA ZAWODÓW</text>'+
    '<text x="71" y="264" font-family="Arial Black,Arial,sans-serif" font-size="46" fill="#ffffff">'+fotoFbEscXml(date)+'</text>'+
    '<text x="734" y="216" font-family="Arial Black,Arial,sans-serif" font-size="24" fill="#efc56d">ŁOWISKO</text>'+
    '<text x="734" y="264" font-family="Arial Black,Arial,sans-serif" font-size="'+(venue.length>25?33:venue.length>18?39:46)+'" fill="#ffffff"'+(venue.length>27?' textLength="570" lengthAdjust="spacingAndGlyphs"':'')+'>'+fotoFbEscXml(venue)+'</text>'+
    (backgroundMode==='wide'?'<image href="'+trophies+'" x="0" y="291" width="1400" height="576" preserveAspectRatio="xMidYMid slice"/>':'')+
    '<rect x="0" y="666" width="1400" height="214" fill="url(#podiumFade206)"/>'+
    '<text x="700" y="856" text-anchor="middle" font-family="Arial Black,Arial,sans-serif" font-size="35" fill="#ffde87" stroke="#050b12" stroke-width="5" paint-order="stroke">PODIUM ZAWODÓW</text>';
  svg+=fotoFbWinnerCard206(by[2]||list[1],'silver',32,881,420,488);
  svg+=fotoFbWinnerCard206(by[1]||list[0],'gold',490,869,420,500);
  svg+=fotoFbWinnerCard206(by[3]||list[2],'bronze',948,881,420,488);
  svg+='<g transform="translate(0 1376)"><rect width="1400" height="84" fill="#03111d"/>'+
    '<path d="M0 5 H1400" stroke="#dfa52d" stroke-width="5"/>'+
    '<text x="700" y="36" text-anchor="middle" font-family="Arial Black,Arial,sans-serif" font-size="31" font-weight="1000" fill="#ffd66a">ŁOWCY METHODOWCY</text>'+
    '<text x="700" y="72" text-anchor="middle" font-family="Arial Black,Arial,sans-serif" font-size="'+(footer.length>40?26:footer.length>29?30:37)+'" font-weight="900" fill="#ffffff">'+fotoFbEscXml(footer)+'</text></g></svg>';
  return {svg:svg,w:w,h:h,name:'FotoFB_Podium_'+fotoFbSafeFile(c.title)+'.jpg'};
}

function fotoFbBigFishRows(d){
  const names={};
  const all=(d.classification&&d.classification.round1||[]).concat(d.classification&&d.classification.round2||[]);
  all.forEach(function(r){const id=Number(r.user_id);if(!names[id])names[id]={name:r.name||''};});
  const draws={};(d.draws||[]).forEach(function(x){draws[Number(x.round)+'-'+Number(x.user_id)]=x});
  let a=(d.resultItems||[]).filter(function(x){return String(x.kind)==='BF'&&Number(x.weight)>0}).map(function(x){const dr=draws[Number(x.round)+'-'+Number(x.user_id)]||{};return {user_id:Number(x.user_id),round:Number(x.round),weight:Number(x.weight),name:(names[Number(x.user_id)]&&names[Number(x.user_id)].name)||'',stand:dr.stand||'',sector:dr.sector||''}});
  if(!a.length)a=(d.results||[]).filter(function(x){return Number(x.big_fish)>0}).map(function(x){const dr=draws[Number(x.round)+'-'+Number(x.user_id)]||{};return {user_id:Number(x.user_id),round:Number(x.round),weight:Number(x.big_fish),name:(names[Number(x.user_id)]&&names[Number(x.user_id)].name)||'',stand:dr.stand||'',sector:dr.sector||''}});
  return a.sort(function(x,y){return y.weight-x.weight||x.round-y.round||String(x.name).localeCompare(String(y.name),'pl')});
}
async function fotoFbSvgBigFish(d){
  const master=await fotoFbGetMaster('fish');if(master)return fotoFbSvgBigFishMaster(d,master);
  const w=1400,h=1000,c=d.competition,assets=await Promise.all([fotoFbAssetData('/brand/icon-v217-512.png'),fotoFbAssetData('/carp-real-v116.png')]),logo=assets[0],carp=assets[1];
  const rows=fotoFbBigFishRows(d).slice(0,5);
  if(!rows.length)throw new Error('Brak wpisanych największych ryb BF.');
  let svg='<svg xmlns="http://www.w3.org/2000/svg" width="'+w+'" height="'+h+'" viewBox="0 0 '+w+' '+h+'">'+fotoFbDefs()+fotoFbScene(w,h,logo,carp)+fotoFbHeader(c,w,'NAJWIĘKSZE RYBY ZAWODÓW',logo);
  svg+='<rect x="34" y="326" width="620" height="485" rx="30" fill="#07131d" opacity=".22"/>';
  if(carp)svg+='<image href="'+carp+'" x="5" y="295" width="690" height="540" preserveAspectRatio="xMidYMid meet" filter="url(#shadow)"/>';
  const top=348,rowH=82,gap=14,x=685,ww=670;
  for(let i=0;i<rows.length;i++){
    const r=rows[i],rank=i+1,y=top+i*(rowH+gap),medal=rank===1?'url(#gold)':rank===2?'url(#silver)':rank===3?'url(#bronze)':'#203747',name=String(r.name||('Zawodnik '+r.user_id)),nameFs=name.length>23?22:name.length>18?25:28;
    svg+='<g transform="translate('+x+' '+y+')" filter="url(#shadow)"><rect width="'+ww+'" height="'+rowH+'" rx="18" fill="#07131d" stroke="'+(rank<=3?'#e1a72e':'#376985')+'" stroke-width="'+(rank<=3?4:2)+'"/><circle cx="43" cy="'+(rowH/2)+'" r="29" fill="'+medal+'" stroke="#fff" stroke-opacity=".35" stroke-width="2"/><text x="43" y="51" text-anchor="middle" font-family="Arial Black,Arial" font-size="28" font-weight="1000" fill="'+(rank===2?'#08131b':'#fff')+'">'+rank+'</text><text x="88" y="34" font-family="Arial Black,Arial" font-size="'+nameFs+'" font-weight="1000" fill="#fff">'+fotoFbEscXml(name)+'</text><text x="88" y="61" font-family="Arial,sans-serif" font-size="18" font-weight="900" fill="#c7d5df">Tura '+r.round+' • Stan. '+fotoFbEscXml(r.stand||'—')+(r.sector?' • sektor '+fotoFbEscXml(r.sector):'')+'</text><text x="'+(ww-24)+'" y="53" text-anchor="end" font-family="Arial Black,Arial" font-size="37" font-weight="1000" fill="#ffd142">'+fotoFbEscXml(fotoFbGram(r.weight))+'</text></g>';
  }
  svg+=fotoFbFooter(w,h)+'</svg>';
  return {svg:svg,w:w,h:h,name:'FotoFB_TOP5_Najwieksze_Ryby_'+fotoFbSafeFile(c.title)+'.jpg'};
}

function fotoFbSectorBigFish(d,round,sector){
  const sec=String(sector||'').trim(),names={};
  const classRows=Number(round)===2?(d.classification&&d.classification.round2||[]):(d.classification&&d.classification.round1||[]);
  classRows.forEach(function(r){names[Number(r.user_id)]=r.name||''});
  const draws={};(d.draws||[]).filter(function(x){return Number(x.round)===Number(round)}).forEach(function(x){draws[Number(x.user_id)]=x});
  let best=null;
  (d.resultItems||[]).filter(function(x){return Number(x.round)===Number(round)&&String(x.kind)==='BF'&&Number(x.weight)>0}).forEach(function(x){
    const dr=draws[Number(x.user_id)]||{};if(String(dr.sector||'').trim()!==sec)return;
    const item={weight:Number(x.weight),name:names[Number(x.user_id)]||'',stand:dr.stand||''};if(!best||item.weight>best.weight)best=item;
  });
  if(!best)classRows.forEach(function(r){if(String(r.sector||'').trim()!==sec||Number(r.big_fish||0)<=0)return;const item={weight:Number(r.big_fish),name:r.name||'',stand:r.stand||''};if(!best||item.weight>best.weight)best=item});
  return best;
}

function fotoFbSectorBox(group,x,y,w,h,color,bf){
  const rows=group.rows||[],headH=64,colH=38,bfH=bf?100:22,rowH=Math.max(27,Math.min(46,Math.floor((h-headH-colH-bfH-8)/Math.max(1,rows.length)))),fs=Math.max(16,Math.min(24,rowH*.50));
  const xM=38,xS=92,xN=132,xW=w-18,wWeight=138,nameMax=xW-wWeight-xN-10;
  let z='<g transform="translate('+x+' '+y+')" filter="url(#shadow)"><rect width="'+w+'" height="'+h+'" rx="20" fill="#07131d" stroke="'+color+'" stroke-width="5"/><rect width="'+w+'" height="'+headH+'" rx="16" fill="'+color+'" stroke="#fff" stroke-opacity=".15" stroke-width="2"/><text x="'+(w/2)+'" y="44" text-anchor="middle" font-family="Arial Black,Arial" font-size="32" font-weight="1000" fill="#fff">SEKTOR '+fotoFbEscXml(group.sector)+'</text><rect x="8" y="'+headH+'" width="'+(w-16)+'" height="'+colH+'" fill="#06365c"/><text x="'+xM+'" y="'+(headH+26)+'" text-anchor="middle" font-family="Arial Black,Arial" font-size="16" fill="#fff">M-ce</text><text x="'+xS+'" y="'+(headH+26)+'" text-anchor="middle" font-family="Arial Black,Arial" font-size="16" fill="#fff">Stan</text><text x="'+xN+'" y="'+(headH+26)+'" font-family="Arial Black,Arial" font-size="16" fill="#fff">Zawodnik</text><text x="'+xW+'" y="'+(headH+26)+'" text-anchor="end" font-family="Arial Black,Arial" font-size="16" fill="#fff">Waga (g)</text>';
  rows.forEach(function(r,i){
    const yy=headH+colH+i*rowH,rank=Number(r.points||0),base=i%2?'#edf1f3':'#ffffff',fg='#07131d',nm=String(r.name||''),nameFs=nm.length>24?Math.max(14,fs-5):nm.length>20?Math.max(15,fs-3):nm.length>16?Math.max(16,fs-1):fs,placeColor=rank===1?'#ef1919':rank===2?'#2287e9':rank===3?'#16a64a':'#f5f5f5',placeFg=rank<=3?'#fff':'#07131d';
    z+='<rect x="8" y="'+yy+'" width="'+(w-16)+'" height="'+rowH+'" fill="'+base+'"/><rect x="8" y="'+yy+'" width="60" height="'+rowH+'" fill="'+placeColor+'"/><line x1="68" y1="'+yy+'" x2="68" y2="'+(yy+rowH)+'" stroke="#b5c2ca"/><line x1="116" y1="'+yy+'" x2="116" y2="'+(yy+rowH)+'" stroke="#c5cdd2"/><line x1="'+(xW-wWeight)+'" y1="'+yy+'" x2="'+(xW-wWeight)+'" y2="'+(yy+rowH)+'" stroke="#c5cdd2"/><text x="'+xM+'" y="'+(yy+rowH*.69)+'" text-anchor="middle" font-family="Arial Black,Arial" font-size="'+(fs+2)+'" fill="'+placeFg+'">'+fotoFbEscXml(placeText(r.points))+'</text><text x="'+xS+'" y="'+(yy+rowH*.69)+'" text-anchor="middle" font-family="Arial Black,Arial" font-size="'+fs+'" fill="'+fg+'">'+fotoFbEscXml(r.stand||'—')+'</text><text x="'+xN+'" y="'+(yy+rowH*.69)+'" font-family="Arial,sans-serif" font-size="'+nameFs+'" font-weight="900" fill="'+fg+'"'+(nm.length>18?' textLength="'+nameMax+'" lengthAdjust="spacingAndGlyphs"':'')+'>'+fotoFbEscXml(nm)+'</text><text x="'+xW+'" y="'+(yy+rowH*.69)+'" text-anchor="end" font-family="Arial Black,Arial" font-size="'+fs+'" fill="'+fg+'">'+fotoFbEscXml(fotoFbGram(r.weight||0).replace(' g',''))+'</text>';
  });
  if(bf){
    const by=h-90;
    z+='<g transform="translate(16 '+by+')"><rect width="'+(w-32)+'" height="74" rx="13" fill="'+color+'" stroke="#ffc84d" stroke-width="3"/><text x="18" y="24" font-family="Arial Black,Arial" font-size="15" fill="#fff">NAJWIĘKSZA RYBA W SEKTORZE '+fotoFbEscXml(group.sector)+'</text><text x="18" y="53" font-family="Arial Black,Arial" font-size="20" fill="#fff">'+fotoFbEscXml(bf.name||'—')+' • Stan. '+fotoFbEscXml(bf.stand||'—')+'</text><text x="'+(w-62)+'" y="55" text-anchor="end" font-family="Arial Black,Arial" font-size="31" fill="#ffd34c">'+fotoFbEscXml(fotoFbGram(bf.weight))+'</text></g>';
  }
  z+='</g>';return z;
}
async function fotoFbSvgSectors(d,round){
  round=Number(round)===2?2:1;
  const master=await fotoFbGetMaster('sectors');if(master){const made=await fotoFbSvgSectorsMaster(d,round,master);if(made)return made;}
  const w=1400,h=1800,c=d.competition,assets=await Promise.all([fotoFbAssetData('/brand/icon-v217-512.png'),fotoFbAssetData('/carp-real-v116.png')]),logo=assets[0],carp=assets[1];
  const rows=round===2?(d.classification&&d.classification.round2||[]):(d.classification&&d.classification.round1||[]);
  const groups=groupRowsBySector(rows);
  if(!groups.length)throw new Error('Brak wyników sektorowych Tury '+round+'.');
  let svg='<svg xmlns="http://www.w3.org/2000/svg" width="'+w+'" height="'+h+'" viewBox="0 0 '+w+' '+h+'">'+fotoFbDefs()+fotoFbScene(w,h,logo,carp)+fotoFbHeader(c,w,'WYNIKI SEKTOROWE — TURA '+round,logo);
  svg+='<g opacity=".97"><path d="M0 310 Q350 280 700 310 T1400 310 V430 Q1070 390 700 425 Q350 390 0 430Z" fill="#0b151a" opacity=".55"/>';
  if(carp)svg+='<image href="'+carp+'" x="990" y="255" width="390" height="260" preserveAspectRatio="xMidYMid meet" opacity=".82" filter="url(#shadow)"/>';
  svg+='</g>';
  const top=390,bottom=h-140,contentH=bottom-top,cols=groups.length===1?1:2,gridRows=Math.ceil(groups.length/cols),gapX=28,gapY=26,boxW=cols===1?1280:(w-100-gapX)/2,boxH=(contentH-gapY*(gridRows-1))/gridRows;
  const colors=['#0876c9','#0d8b35','#bd8b08','#c32424','#6d46a6','#04858d'];
  groups.forEach(function(g,i){const col=i%cols,row=Math.floor(i/cols),x=cols===1?60:36+col*(boxW+gapX),y=top+row*(boxH+gapY),bf=fotoFbSectorBigFish(d,round,g.sector);svg+=fotoFbSectorBox(g,x,y,boxW,boxH,colors[i%colors.length],bf)});
  svg+=fotoFbFooter(w,h)+'</svg>';
  return {svg:svg,w:w,h:h,name:'FotoFB_Wyniki_Sektorowe_T'+round+'_'+fotoFbSafeFile(c.title)+'.jpg'};
}

/* V233: Generalna FotoFB: pelne, prawdziwe wyniki w czytelnych, dzielonych arkuszach JPG. */
function fotoFbGeneralRows(d){
  return (d.classification&&d.classification.general||[]).slice().sort(function(a,b){
    return Number(a.rank||9999)-Number(b.rank||9999)||Number(a.user_id||0)-Number(b.user_id||0);
  });
}
async function fotoFbSvgGeneral(d,topOnly){
  const edited=fotoFbEditedDetail(d),c=edited.competition,all=fotoFbGeneralRows(edited);
  if(!all.length)throw new Error('Brak wyników klasyfikacji generalnej.');
  const rows=topOnly?all.slice(0,10):all,perPage=15,pageCount=Math.ceil(rows.length/perPage),
    logo=await fotoFbAssetData('/brand/icon-v217-512.png'),
    clubInput=q('fotoFbGeneralClub'),showClub=clubInput?!!clubInput.checked:!!SHOW_FINAL_CLUB;
  const title=String(c.title||'ZAWODY').trim(),date=fotoFbDate(c),fishery=String(c.fishery||'—').trim(),
    footer=String(c.__fbFooter||'Carp & Caraś & Asiotr & Hamur').replace(/\s*🐳\s*$/,'');
  const titleFont=title.length>58?36:title.length>43?43:title.length>30?49:58;
  const specs=[];
  for(let page=0;page<pageCount;page++){
    const slice=rows.slice(page*perPage,(page+1)*perPage),rowH=slice.length<=10?108:90,
      startY=330,bodyEnd=startY+slice.length*rowH,h=bodyEnd+128,w=1400;
    let svg='<svg xmlns="http://www.w3.org/2000/svg" width="2100" height="'+Math.round(h*1.5)+'" viewBox="0 0 '+w+' '+h+'">'+fotoFbDefs()+
      '<defs><linearGradient id="genHero" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#174c90"/><stop offset=".52" stop-color="#071b36"/><stop offset="1" stop-color="#072b3a"/></linearGradient>'+
      '<linearGradient id="genGold" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#f2a714"/><stop offset=".52" stop-color="#ffe18a"/><stop offset="1" stop-color="#faad22"/></linearGradient></defs>'+
      '<rect width="'+w+'" height="'+h+'" fill="#0b2034"/>'+
      '<rect width="'+w+'" height="251" fill="url(#genHero)"/>'+
      '<path d="M0 249 H1400" stroke="#fbd366" stroke-width="7"/>'+
      '<path d="M0 10 H1400" stroke="#52bbf8" stroke-width="5"/>';
    if(logo)svg+='<image href="'+logo+'" x="36" y="24" width="132" height="132" preserveAspectRatio="xMidYMid meet"/>';
    svg+='<text x="192" y="68" font-family="Arial Black,Arial,sans-serif" font-size="'+titleFont+'" font-weight="1000" fill="#ffdb71" stroke="#001322" stroke-width="2" paint-order="stroke"'+(title.length>28?' textLength="1156" lengthAdjust="spacingAndGlyphs"':'')+'>'+fotoFbEscXml(title)+'</text>'+
      '<rect x="190" y="90" width="1166" height="63" rx="14" fill="#12558b" stroke="#67bcf3" stroke-width="2"/>'+
      '<text x="211" y="133" font-family="Arial Black,Arial,sans-serif" font-size="31" fill="#fff">'+fotoFbEscXml(date)+'</text>'+
      '<text x="500" y="133" font-family="Arial Black,Arial,sans-serif" font-size="31" fill="#fff"'+(fishery.length>24?' textLength="533" lengthAdjust="spacingAndGlyphs"':'')+'>ŁOWISKO: '+fotoFbEscXml(fishery)+'</text>'+
      '<text x="1332" y="133" text-anchor="end" font-family="Arial Black,Arial,sans-serif" font-size="29" fill="#ffe18a">'+all.length+' OSÓB</text>'+
      '<rect x="45" y="172" width="1310" height="68" rx="16" fill="url(#genGold)" stroke="#fff1bb" stroke-width="2"/>'+
      '<text x="700" y="217" text-anchor="middle" font-family="Arial Black,Arial,sans-serif" font-size="44" font-weight="1000" fill="#09223a">'+(topOnly?'KLASYFIKACJA GENERALNA — TOP 10':'KLASYFIKACJA GENERALNA')+'</text>'+
      '<rect x="44" y="265" width="1312" height="62" rx="10" fill="#08649b" stroke="#79c8f5" stroke-width="2"/>';
    const columns=[{x:45,w:90,t:'MSC'},{x:135,w:528,t:'ZAWODNIK'},{x:663,w:122,t:'T1'},{x:785,w:122,t:'T2'},{x:907,w:145,t:'SUMA'},{x:1052,w:303,t:'WAGA'}];
    columns.forEach(function(col){
      svg+='<text x="'+(col.t==='ZAWODNIK'?col.x+18:col.x+col.w/2)+'" y="307" '+(col.t==='ZAWODNIK'?'':'text-anchor="middle" ')+'font-family="Arial Black,Arial,sans-serif" font-size="29" fill="#fff">'+col.t+'</text>';
    });
    slice.forEach(function(r,i){
      const y=startY+i*rowH,rank=Number(r.rank),nm=String(r.name||'').trim(),club=showClub?String(r.pzw_club||'').trim():'',
        bf=Number(r.biggest_fish||0),bg=i%2?'#e5f0f5':'#fffaf0',
        placeBg=rank===1?'#dc2535':rank===2?'#153a83':rank===3?'#14793e':'#184967',
        nameFs=nm.length>35?27:nm.length>28?31:nm.length>22?34:38,
        nameMax=498;
      svg+='<g data-general-row="'+fotoFbEscXml(r.user_id||r.rank)+'" transform="translate(44 '+y+')">'+
        '<rect x="0" y="0" width="1312" height="'+(rowH-4)+'" rx="11" fill="'+bg+'" stroke="#2b6c92" stroke-width="2"/>'+
        '<rect x="0" y="0" width="90" height="'+(rowH-4)+'" rx="10" fill="'+placeBg+'"/>'+
        '<rect x="1008" y="0" width="304" height="'+(rowH-4)+'" rx="10" fill="#fff0c3" opacity=".77"/>'+
        '<text x="45" y="'+(rowH*.62)+'" text-anchor="middle" font-family="Arial Black,Arial,sans-serif" font-size="43" fill="#fff">'+fotoFbEscXml(Number.isFinite(rank)?rank:'—')+'</text>'+
        '<text x="108" y="'+(club?rowH*.42:rowH*.62)+'" font-family="Arial Black,Arial,sans-serif" font-size="'+nameFs+'" font-weight="900" fill="#09243c"'+(nm.length>23?' textLength="'+nameMax+'" lengthAdjust="spacingAndGlyphs"':'')+'>'+fotoFbEscXml(nm)+'</text>';
      if(club)svg+='<text x="108" y="'+(rowH*.74)+'" font-family="Arial,sans-serif" font-weight="700" font-size="22" fill="#37556e"'+(club.length>38?' textLength="495" lengthAdjust="spacingAndGlyphs"':'')+'>'+fotoFbEscXml(club)+'</text>';
      [[680, r.t1_points],[802,r.t2_points],[930,r.sum_points]].forEach(function(v,j){
        svg+='<text x="'+v[0]+'" y="'+(rowH*.62)+'" text-anchor="middle" font-family="Arial Black,Arial,sans-serif" font-size="'+(j===2?43:40)+'" fill="'+(j===2?'#a13a00':'#112e4d')+'">'+fotoFbEscXml(placeText(v[1]))+'</text>';
      });
      svg+='<text x="1300" y="'+(bf?rowH*.43:rowH*.62)+'" text-anchor="end" font-family="Arial Black,Arial,sans-serif" font-size="36" fill="#132f45">'+fotoFbEscXml(fotoFbGram(r.total_weight||0))+'</text>';
      if(bf>0)svg+='<text x="1300" y="'+(rowH*.77)+'" text-anchor="end" font-family="Arial Black,Arial,sans-serif" font-size="25" fill="#a04405">BF: '+fotoFbEscXml(fotoFbGram(bf))+'</text>';
      svg+='</g>';
    });
    svg+='<text x="52" y="'+(bodyEnd+36)+'" font-family="Arial Black,Arial,sans-serif" font-size="25" fill="#e9f5ff">POZYCJE '+(page*perPage+1)+'–'+(page*perPage+slice.length)+' Z '+rows.length+'</text>'+
      '<text x="1350" y="'+(bodyEnd+36)+'" text-anchor="end" font-family="Arial Black,Arial,sans-serif" font-size="25" fill="#ffd66d">STRONA '+(page+1)+' / '+pageCount+'</text>'+
      '<rect x="0" y="'+(h-81)+'" width="1400" height="81" fill="#031321"/>'+
      '<path d="M0 '+(h-81)+' H1400" stroke="#efb12c" stroke-width="5"/>'+
      '<text x="44" y="'+(h-29)+'" font-family="Arial Black,Arial,sans-serif" font-size="32" fill="#ffd06a">ŁOWCY METHODOWCY</text>'+
      '<text x="1355" y="'+(h-29)+'" text-anchor="end" font-family="Arial,sans-serif" font-size="26" font-weight="800" fill="#fff"'+(footer.length>48?' textLength="690" lengthAdjust="spacingAndGlyphs"':'')+'>'+fotoFbEscXml(footer)+'</text></svg>';
    specs.push({svg:svg,w:2100,h:Math.round(h*1.5),name:'FotoFB_'+(topOnly?'TOP10':'Generalna')+'_'+fotoFbSafeFile(c.title)+(pageCount>1?'_'+(page+1)+'_z_'+pageCount:'')+'.jpg'});
  }
  return specs;
}

async function fotoFbMakeSpec(kind){
  const d=CURRENT_DETAIL;if(!d)throw new Error('Otwórz najpierw zawody.');
  if(kind==='winners')return fotoFbSvgWinners(d);
  if(kind==='general'||kind==='top10')return fotoFbSvgGeneral(d,kind==='top10');
  if(kind==='fish')return fotoFbSvgBigFish(d);
  if(kind==='t2')return fotoFbSvgSectors(d,2);
  return fotoFbSvgSectors(d,1);
}
function fotoFbSvgToBlob(spec){
  return new Promise(function(resolve,reject){
    const b=new Blob([spec.svg],{type:'image/svg+xml;charset=utf-8'}),u=URL.createObjectURL(b),img=new Image();
    img.onload=function(){
      try{
        const canvas=document.createElement('canvas');canvas.width=spec.w;canvas.height=spec.h;
        const ctx=canvas.getContext('2d');ctx.fillStyle='#06131f';ctx.fillRect(0,0,spec.w,spec.h);ctx.drawImage(img,0,0,spec.w,spec.h);
        URL.revokeObjectURL(u);
        canvas.toBlob(function(blob){if(blob)resolve(blob);else reject(new Error('Nie udało się utworzyć JPG.'))},'image/jpeg',.94);
      }catch(e){URL.revokeObjectURL(u);reject(e)}
    };
    img.onerror=function(){URL.revokeObjectURL(u);reject(new Error('Nie udało się wyrenderować grafiki.'))};
    img.src=u;
  });
}
async function generateFotoFb(kind){
  const preview=q('fotoFbPreview'),status=q('fotoFbStatus');
  try{
    if(status)status.textContent='Generuję grafikę…';
    const made=await fotoFbMakeSpec(kind),specs=Array.isArray(made)?made:[made];
    const files=[];
    for(const spec of specs)files.push({blob:await fotoFbSvgToBlob(spec),name:spec.name});
    FOTO_FB_PREVIEW_URLS.forEach(function(u){URL.revokeObjectURL(u)});
    FOTO_FB_PREVIEW_URLS=files.map(function(f){return URL.createObjectURL(f.blob)});
    FOTO_FB_PREVIEW_URL=FOTO_FB_PREVIEW_URLS[0]||'';
    FOTO_FB_FILES=files;FOTO_FB_LAST=files[0]||null;
    if(preview)preview.innerHTML=files.map(function(f,i){
      return '<section style="margin:0 0 22px"><img src="'+FOTO_FB_PREVIEW_URLS[i]+'" alt="Podgląd FotoFB — część '+(i+1)+'" style="display:block;width:100%;height:auto;border-radius:16px;border:2px solid #31556b;box-shadow:0 10px 28px #0005">'+(files.length>1?'<button type="button" class="blue" style="margin-top:9px;width:100%" onclick="downloadFotoFbPage('+i+')">Pobierz JPG — część '+(i+1)+' z '+files.length+'</button>':'')+'</section>';
    }).join('');
    const actions=q('fotoFbActions');if(actions)actions.classList.remove('hidden');
    const single=q('fotoFbDownloadButton');if(single)single.style.display=files.length>1?'none':'';
    if(status)status.textContent=files.length>1?'Gotowe: '+files.length+' grafiki. Pobierz każdą część osobnym przyciskiem.':'Gotowe: '+files[0].name;
    preview&&preview.scrollIntoView({behavior:'smooth',block:'nearest'});
  }catch(e){if(status)status.textContent='';msg(e.message||'Błąd FotoFB','bad')}
}
function downloadFotoFbPage(index){
  const f=FOTO_FB_FILES[Number(index)];
  if(!f){msg('Najpierw wygeneruj grafikę.','bad');return}
  const u=URL.createObjectURL(f.blob),a=document.createElement('a');a.href=u;a.download=f.name;
  document.body.appendChild(a);a.click();a.remove();setTimeout(function(){URL.revokeObjectURL(u)},1500);
}
function downloadFotoFb(){downloadFotoFbPage(0)}
async function shareFotoFb(){
  if(!FOTO_FB_FILES.length){msg('Najpierw wygeneruj grafikę.','bad');return}
  try{
    const files=FOTO_FB_FILES.map(function(f){return new File([f.blob],f.name,{type:'image/jpeg'})});
    if(navigator.share&&(!navigator.canShare||navigator.canShare({files:files}))){
      await navigator.share({files:files,title:'Łowcy Methodowcy — FotoFB'});return;
    }
    if(files.length>1){msg('Udostępnianie wielu grafik niedostępne. Pobierz każdą część przyciskiem pod zdjęciem.');return}
    downloadFotoFb();msg('Telefon nie obsługuje bezpośredniego udostępniania — zapisano JPG.');
  }catch(e){if(e&&e.name!=='AbortError')msg(e.message||'Nie udało się udostępnić','bad')}
}
function renderFotoFbPanel(d){
  setTimeout(function(){fotoFbLoadMasterStatus()},0);
  const bgCard=function(){
    return '<div style="border:2px solid #d8a127;border-radius:14px;padding:12px;background:#071b2a;color:#fff">'+
      '<b>🏆 WŁASNY PODKŁAD — PODIUM</b>'+
      '<div id="fotoFbMasterStatus-winners_bg" class="small muted" style="margin:5px 0 9px">Sprawdzam…</div>'+
      '<div style="font-size:14px;margin:7px 0 10px;color:#f5f4dc">Wgraj zdjęcie pucharów i łowiska bez napisów (poziome lub pionowe). Zapisany podkład ma pierwszeństwo.</div>'+ 
      '<img id="fotoFbCurrentBackground" alt="Podgląd podkładu" src="/podium-trophies-v206.jpg" style="width:100%;max-height:240px;object-fit:contain;background:#071321;border:2px solid #e2b95b;border-radius:12px;margin:6px 0 12px">'+
      '<input id="fotoFbMasterInput-winners_bg" type="file" accept="image/png,image/jpeg,image/webp" class="hidden" onchange="fotoFbUploadMaster(\'winners_bg\',this)">'+
      '<div class="inlineBtns"><button type="button" class="blue" onclick="fotoFbChooseMaster(\'winners_bg\')">📷 Wgraj / zmień podkład</button>'+
      '<button type="button" class="danger" onclick="fotoFbDeleteMaster(\'winners_bg\')">Usuń tło</button></div></div>';
  };
  const masterCard=function(kind,label){
    return '<div style="border:1px solid #31556b;border-radius:14px;padding:10px;background:#071b2a;color:#fff"><b>'+label+'</b>'+
      '<div id="fotoFbMasterStatus-'+kind+'" class="small muted" style="margin:4px 0 8px">Sprawdzam…</div>'+
      '<input id="fotoFbMasterInput-'+kind+'" type="file" accept="image/png,image/jpeg,image/webp" class="hidden" onchange="fotoFbUploadMaster(\''+kind+'\',this)">'+
      '<div class="inlineBtns"><button type="button" class="secondary" onclick="fotoFbChooseMaster(\''+kind+'\')">Wgraj / zmień wzorzec</button>'+
      '<button type="button" class="danger" onclick="fotoFbDeleteMaster(\''+kind+'\')">Usuń</button></div></div>';
  };
  return '<div class="card adminExportPanel adminFotoPanel"><h2>FotoFB — grafiki wynikowe</h2>'+
    '<div class="adminExportIntro">Twój wgrany podkład, dotychczasowy generator podium i prawdziwe wyniki pozostają bez zmian.</div>'+
    '<details class="adminExportGroup" open><summary>Generuj gotowe grafiki</summary><div class="adminExportGroupBody">'+
      '<div class="grid"><button type="button" class="blue" onclick="generateFotoFb(\'winners\')">🏆 Zwycięzcy zawodów</button>'+
      '<button type="button" class="blue" onclick="generateFotoFb(\'fish\')">🐟 TOP 5 największych ryb</button></div>'+
      '<div class="grid"><button type="button" onclick="generateFotoFb(\'t1\')">📷 Wyniki sektorowe — Tura 1</button>'+
      '<button type="button" onclick="generateFotoFb(\'t2\')">📷 Wyniki sektorowe — Tura 2</button></div>'+
       '<div class="grid"><button type="button" class="blue" onclick="generateFotoFb(\'top10\')">🏅 TOP 10 — klasyfikacja generalna</button>'+ 
       '<button type="button" class="blue" onclick="generateFotoFb(\'general\')">📷 Pełna klasyfikacja generalna</button></div>'+ 
       '<label style="display:inline-flex;gap:10px;align-items:center;margin:9px 0;color:#e9f3ff"><input type="checkbox" id="fotoFbGeneralClub" '+(SHOW_FINAL_CLUB?'checked':'')+'> Pokaż koło PZW w klasyfikacji generalnej</label>'+
    '</div></details>'+
    '<details class="adminExportGroup"><summary>🏆 Własny podkład podium — wgraj lub zmień</summary><div class="adminExportGroupBody">'+bgCard()+'</div></details>'+
    '<details class="adminExportGroup"><summary>Pozostałe wzorce grafik</summary><div class="adminExportGroupBody">'+
      '<div class="grid">'+masterCard('fish','🐟 TOP 5 największych ryb')+
        masterCard('sectors','📷 Wyniki sektorowe T1/T2')+'</div></div></details>'+
    '<p id="fotoFbStatus" class="small muted"></p>'+
    '<div id="fotoFbPreview" style="max-width:900px;margin:12px auto"></div>'+
    '<div id="fotoFbActions" class="inlineBtns hidden">'+
      '<button type="button" id="fotoFbDownloadButton" class="blue" onclick="downloadFotoFb()">Pobierz JPG</button>'+
      '<button type="button" class="secondary" onclick="shareFotoFb()">Udostępnij</button></div></div>';
}

function pdfAsciiBytes(x){return new TextEncoder().encode(x)}
function pdfConcatBytes(chunks){let n=chunks.reduce((a,b)=>a+b.length,0),out=new Uint8Array(n),o=0;for(const c of chunks){out.set(c,o);o+=c.length}return out}
function pdfDataUrlBytes(url){const b64=url.split(',')[1],bin=atob(b64),out=new Uint8Array(bin.length);for(let i=0;i<bin.length;i++)out[i]=bin.charCodeAt(i);return out}
function buildSimplePdf(jpegs,widths,heights){const chunks=[],offsets=[0];let length=0;const push=b=>{chunks.push(b);length+=b.length},pushS=x=>push(pdfAsciiBytes(x));pushS('%PDF-1.4\n%1234\n');const objCount=2+jpegs.length*3;function os(n){offsets[n]=length;pushS(n+' 0 obj\n')}function oe(){pushS('endobj\n')}os(1);pushS('<< /Type /Catalog /Pages 2 0 R >>\n');oe();os(2);pushS('<< /Type /Pages /Kids ['+jpegs.map((_,i)=>(3+i*3)+' 0 R').join(' ')+'] /Count '+jpegs.length+' >>\n');oe();jpegs.forEach((jpg,i)=>{const page=3+i*3,img=4+i*3,content=5+i*3;os(page);pushS('<< /Type /Page /Parent 2 0 R /MediaBox [0 0 595.28 841.89] /Resources << /XObject << /Im'+(i+1)+' '+img+' 0 R >> >> /Contents '+content+' 0 R >>\n');oe();os(img);pushS('<< /Type /XObject /Subtype /Image /Width '+widths[i]+' /Height '+heights[i]+' /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length '+jpg.length+' >>\nstream\n');push(jpg);pushS('\nendstream\n');oe();const stream='q\n595.28 0 0 841.89 0 0 cm\n/Im'+(i+1)+' Do\nQ\n';os(content);pushS('<< /Length '+pdfAsciiBytes(stream).length+' >>\nstream\n'+stream+'endstream\n');oe()});const xref=length;pushS('xref\n0 '+(objCount+1)+'\n0000000000 65535 f \n');for(let i=1;i<=objCount;i++)pushS(String(offsets[i]).padStart(10,'0')+' 00000 n \n');pushS('trailer\n<< /Size '+(objCount+1)+' /Root 1 0 R >>\nstartxref\n'+xref+'\n%%EOF');return pdfConcatBytes(chunks)}
function pdfCanvas(){return LowcyPDF.canvas()}
function wrapPdfText(ctx,text,maxW){const lines=[];for(const para of String(text??'').split(/\n/)){const words=para.split(/\s+/).filter(Boolean);let line='';if(!words.length){lines.push('');continue}for(const w of words){const t=line?line+' '+w:w;if(ctx.measureText(t).width<=maxW||!line)line=t;else{lines.push(line);line=w}}if(line)lines.push(line)}return lines.length?lines:['']}
function drawPdfHeaderV33(ctx,context){const c=CURRENT_DETAIL.competition;ctx.textAlign='left';ctx.textBaseline='top';ctx.fillStyle='#173b70';ctx.font='900 34px Arial';const titleLines=wrapPdfText(ctx,String(c.title||'Zawody'),1030).slice(0,2);titleLines.forEach((line,i)=>ctx.fillText(line,50,12+i*34,1030));const metaY=titleLines.length>1?86:54;ctx.font='700 17px Arial';ctx.fillStyle='#222';ctx.fillText('Data: '+fmtDate(c.competition_date),50,metaY,250);ctx.fillStyle='#7a1f2b';ctx.font='800 18px Arial';ctx.fillText('Łowisko: '+String(c.fishery||'—'),320,metaY,820);ctx.fillStyle='#111';ctx.font='900 24px Arial';ctx.fillText(String(context||''),50,metaY+30,1100);ctx.textBaseline='alphabetic';return metaY+66}
function pdfPlaceThemeV33(rank){const r=Number(rank);if(r===1)return{row:'#fdeaea',cell:'#c62828',text:'#ffffff'};if(r===2)return{row:'#e8edf7',cell:'#173b70',text:'#ffffff'};if(r===3)return{row:'#e8f4eb',cell:'#2e7d32',text:'#ffffff'};return null}
function drawPdfTablePage(context,headers,rows,widths,startIndex=0,rowRanks=null,scale=1.8){const o=pdfCanvas(scale),ctx=o.ctx;const fitted=pdfFitWidths(widths,1140);widths=fitted;let y=drawPdfHeaderV33(ctx,context),x0=Math.round((1240-widths.reduce((a,b)=>a+b,0))/2),total=widths.reduce((a,b)=>a+b,0),headH=44,bottomLimit=1688;ctx.lineWidth=1;ctx.font='800 14px Arial';ctx.fillStyle='#e5efe8';ctx.fillRect(x0,y,total,headH);ctx.strokeStyle='#8ea99a';let x=x0;headers.forEach((h,i)=>{ctx.strokeRect(x,y,widths[i],headH);ctx.fillStyle='#173d2e';ctx.fillText(String(h),x+7,y+13);x+=widths[i]});y+=headH;const sectorBreaks=headers[0]==='Sektor'?rows.reduce((n,r,i)=>n+(i>0&&r[0]!==rows[i-1][0]?1:0),0):0,rowCount=Math.max(1,rows.length||1),rowH=Math.max(35,Math.min(54,Math.floor((bottomLimit-y-sectorBreaks*6)/rowCount))),bodyFont=16,lineH=Math.max(14,bodyFont+3),maxLines=2;for(let r=0;r<rows.length;r++){if(headers[0]==='Sektor'&&r>0&&rows[r][0]!==rows[r-1][0]){y+=6;ctx.fillStyle='#64756c';ctx.fillRect(x0,y-3,total,2)}const theme=rowRanks?pdfPlaceThemeV33(rowRanks[r]):null;x=x0;for(let i=0;i<headers.length;i++){ctx.fillStyle=theme?(i===0?theme.cell:theme.row):'#fff';ctx.fillRect(x,y,widths[i],rowH);ctx.strokeStyle='#b8c8bd';ctx.strokeRect(x,y,widths[i],rowH);ctx.fillStyle=theme&&i===0?theme.text:'#17251d';ctx.font=(i===0||i===1?'800 ':'600 ')+bodyFont+'px Arial';const lines=wrapPdfText(ctx,String(rows[r][i]??''),widths[i]-14).slice(0,maxLines);const blockH=lines.length*lineH,startY=y+Math.max(2,(rowH-blockH)/2);lines.forEach((line,j)=>ctx.fillText(line,x+7,startY+j*lineH));x+=widths[i]}y+=rowH;if(y+rowH>bottomLimit)break}return o.canvas}
function makePdfTablePages(context,headers,rows,widths,rowRanks=null){const per=rows.length&&rows.length<=35?rows.length:35,pages=[];for(let i=0;i<rows.length||i===0;i+=per){const slice=rows.slice(i,i+per),ranks=rowRanks?rowRanks.slice(i,i+per):null;pages.push(drawPdfTablePage(context+(rows.length>per?' — str. '+(Math.floor(i/per)+1):''),headers,slice,widths,i,ranks,1.8))}return pages}
function downloadPdfPages(pages,filename){return LowcyPDF.download(pages,filename)}
function pdfSafeName(s){return String(s||'zawody').normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/[^A-Za-z0-9_-]+/g,'_')}
function pdfFitWidths(widths,maxTotal=1140){const a=(widths||[]).map(Number),sum=a.reduce((x,y)=>x+y,0);if(!sum||sum<=maxTotal)return a;const k=maxTotal/sum;return a.map((w,i)=>i===a.length-1?Math.max(1,maxTotal-a.slice(0,-1).reduce((s,v)=>s+Math.round(v*k),0)):Math.max(1,Math.round(w*k)))}
function drawMapPdfPage(round){const o=pdfCanvas(2),ctx=o.ctx,d=CURRENT_DETAIL,c=d.competition,by=roundDrawStandMap(d,round),layout=sectorLayoutClient(c),palette=['#d8f1dd','#dbe8fb','#ffe7bd','#f6d9e3','#eadffb','#dff4f4'];let y=drawPdfHeaderV33(ctx,'LOSOWANIE — TURA '+round);const x0=40,innerW=1160,b1=Number(c.bank1_count||0),b2=Number(c.bank2_count||0),bottom=Array.from({length:b1},(_,i)=>i+1),top=Array.from({length:b2},(_,i)=>b1+b2-i),maxCount=Math.max(1,bottom.length,top.length),tileW=Math.max(34,Math.min(76,Math.floor(innerW/maxCount))),cellH=136,bandH=70,waterH=56;function sectorColor(letter){const idx=Math.max(0,layout.findIndex(s=>String(s.letter||'')===String(letter||'')));return palette[idx%palette.length]}function displayName(full){const parts=String(full||'').trim().split(/\s+/).filter(Boolean);if(!parts.length)return '—';const last=parts[parts.length-1];if(last.length<=14)return last;return last.slice(0,13)+'…'}function rowStart(arr){return x0+Math.round((innerW-arr.length*tileW)/2)}function segments(arr){const out=[];let cur=null,start=0;arr.forEach((n,i)=>{const sec=sectorForStandClient(n,c);if(cur===null){cur=sec;start=i}else if(sec!==cur){out.push({letter:cur,start,count:i-start});cur=sec;start=i}});if(cur!==null)out.push({letter:cur,start,count:arr.length-start});return out}function drawBankLabel(label,yy){ctx.fillStyle='#173d2e';ctx.font='800 22px Arial';ctx.fillText(label,44,yy)}function drawStandRow(arr,yy){const sx=rowStart(arr);for(let i=0;i<arr.length;i++){const n=arr[i],x=sx+i*tileW,sec=sectorForStandClient(n,c),item=by[n];ctx.fillStyle=sectorColor(sec);ctx.fillRect(x,yy,tileW-2,cellH);ctx.strokeStyle='#9ab0a3';ctx.strokeRect(x,yy,tileW-2,cellH);ctx.fillStyle='#173d2e';ctx.font='900 26px Arial';ctx.fillText(String(n),x+6,yy+6);ctx.save();ctx.translate(x+Math.floor(tileW*0.62),yy+cellH-8);ctx.rotate(-Math.PI/2);ctx.textAlign='center';ctx.font='800 17px Arial';ctx.fillText(displayName(item?.name||''),0,0);ctx.restore();ctx.textAlign='left'}return sx}function drawSectorBands(arr,yy){const sx=rowStart(arr);for(const seg of segments(arr)){const x=sx+seg.start*tileW,w=seg.count*tileW-2,letter=seg.letter,color=sectorColor(letter);ctx.fillStyle=color;ctx.fillRect(x,yy,w,bandH);ctx.strokeStyle='#49715f';ctx.lineWidth=2;ctx.strokeRect(x,yy,w,bandH);ctx.fillStyle='#173d2e';ctx.textAlign='center';ctx.font='800 18px Arial';ctx.fillText('SEKTOR',x+w/2,yy+10);ctx.font='900 34px Arial';ctx.fillText(String(letter||''),x+w/2,yy+25);ctx.font='800 16px Arial';ctx.fillText(seg.count+' os.',x+w/2,yy+53);ctx.textAlign='left'}ctx.lineWidth=1}if(c.map_mode==='ONE_BANK'){drawBankLabel('JEDEN BRZEG',y);y+=34;drawStandRow(bottom,y);y+=cellH+12;drawSectorBands(bottom,y);y+=bandH+22}else{drawBankLabel('BRZEG GÓRNY',y);y+=34;drawStandRow(top,y);y+=cellH+10;drawSectorBands(top,y);y+=bandH+16;ctx.fillStyle='#eef4f0';ctx.fillRect(44,y,1152,waterH);ctx.fillStyle='#315b48';ctx.font='800 28px Arial';ctx.textAlign='center';ctx.fillText(c.fishery||'Łowisko',620,y+14);ctx.textAlign='left';y+=waterH+16;drawSectorBands(bottom,y);y+=bandH+10;drawStandRow(bottom,y);y+=cellH+22;drawBankLabel('BRZEG DOLNY',y);y+=24}const ranges=sectorRangesData(c);ctx.fillStyle='#173d2e';ctx.font='800 20px Arial';ctx.fillText('Sektory i zakresy stanowisk:',44,y);ctx.font='17px Arial';const colW=560,rowGap=28;ranges.forEach((r,i)=>{const col=i%2,row=Math.floor(i/2),xx=58+col*colW,yy=y+32+row*rowGap;ctx.fillText('Sektor '+r.letter+': '+compactRange(r.stands),xx,yy)});return o.canvas}
// One continuous table per round, one A4 page.
function drawCompactDrawPdfPage(round){const d=CURRENT_DETAIL,dm=drawMap(round),rows=(d.activeEntries||[]).map((e,i)=>{const dr=dm[Number(e.user_id)];return[i+1,e.first_name+' '+e.last_name,dr?.stand??'—',dr?.sector??'—']});return drawPlainSinglePage('LOSOWANIE — TURA '+round,['Lp.','Zawodnik','Stan.','Sektor'],rows,[65,805,150,150],false)}
function drawPlainSinglePage(title,headers,rows,widths,stripes){
 const o=pdfCanvas(),ctx=o.ctx,c=CURRENT_DETAIL.competition;
 // V150: druk bez tła. Nazwa zawodów = granat, łowisko = bordo.
 ctx.textBaseline='top';ctx.fillStyle='#173b70';ctx.font='900 27px Arial';ctx.fillText(String(c.title||'Zawody'),50,12,1080);
 ctx.fillStyle='#222';ctx.font='700 16px Arial';ctx.fillText('Data: '+fmtDate(c.competition_date),50,48,240);
 ctx.fillStyle='#7a1f2b';ctx.font='800 17px Arial';ctx.fillText('Łowisko: '+String(c.fishery||'—'),320,47,820);
 ctx.fillStyle='#111';ctx.font='900 24px Arial';ctx.fillText(title,50,76,1100);
 ctx.textBaseline='alphabetic';
 const fitted=pdfFitWidths(widths,1140),tableW=fitted.reduce((a,b)=>a+b,0),x0=Math.round((1240-tableW)/2);
 const top=116,head=42,rowH=Math.min(58,(1688-top-head)/Math.max(1,rows.length)),font=rows.length<=35?23:Math.min(23,rowH*.5);
 let x=x0;headers.forEach((h,i)=>{ctx.strokeStyle='#555';ctx.lineWidth=1.1;ctx.strokeRect(x,top,fitted[i],head);ctx.fillStyle='#111';ctx.font='900 17px Arial';ctx.fillText(h,x+5,top+12,fitted[i]-10);x+=fitted[i]});
 rows.forEach((row,r)=>{let x=x0;const y=top+head+r*rowH;row.forEach((value,i)=>{if(stripes&&r%2===1){ctx.fillStyle='#f7f7f7';ctx.fillRect(x,y,fitted[i],rowH)}ctx.strokeStyle='#777';ctx.lineWidth=1;ctx.strokeRect(x,y,fitted[i],rowH);ctx.fillStyle='#111';ctx.font=(i<2?'800 ':'400 ')+font+'px Arial';ctx.fillText(String(value??''),x+5,y+(rowH-font)/2,fitted[i]-10);x+=fitted[i]})});return o.canvas;
}
async function generateWeightSheetPdf(){const d=CURRENT_DETAIL;if(!d)return;try{const rows=(d.activeEntries||[]).map((e,i)=>[i+1,e.first_name+' '+e.last_name,'','','','','','']);const font=rows.length<=35?23:Math.min(23,((1700-112-42)/Math.max(1,rows.length))*.5);const sizes=await LowcyPDF.textWidths(['Zawodnik',...rows.map(r=>r[1])],font);const nameWidth=Math.min(760,Math.ceil(Math.max(...sizes)+12)),weightWidth=(1170-50-nameWidth)/6;return downloadPdfPages([drawPlainSinglePage('TABELKA WYNIKOWA',['Lp.','Zawodnik','Waga 1','Waga 2','Waga 3','Waga 4','Waga 5','SUMA'],rows,[50,nameWidth,...Array(6).fill(weightWidth)],true)],'tabelka_wynikowa_'+pdfSafeName(d.competition.title)+'.pdf')}catch(e){msg('PDF: '+e.message,'bad')}}
function generateDrawPdf(round){const d=CURRENT_DETAIL;if(!d)return;const r=Number(round);if(r===0){if(!(d.draws||[]).some(x=>[1,2].includes(Number(x.round)))){msg('Brak losowania T1 i T2','bad');return}const t1=drawMap(1),t2=drawMap(2),cell=dr=>dr?'Stan. '+dr.stand+' / Sektor '+dr.sector:'—';const rows=(d.activeEntries||[]).map((e,i)=>[i+1,e.first_name+' '+e.last_name,cell(t1[Number(e.user_id)]),cell(t2[Number(e.user_id)])]);return downloadPdfPages([drawPlainSinglePage('LOSOWANIE — T1 + T2',['Lp.','Zawodnik','T1 — Stanowisko / Sektor','T2 — Stanowisko / Sektor'],rows,[65,505,300,300],false)],'losowanie_'+pdfSafeName(d.competition.title)+'_T1_T2.pdf')}if(!(d.draws||[]).some(x=>Number(x.round)===r)){msg('Brak losowania T'+r,'bad');return}return downloadPdfPages([drawCompactDrawPdfPage(r)],'losowanie_'+pdfSafeName(d.competition.title)+'_T'+r+'.pdf')}
function pdfResultWeight(r,total=false){const weight=total?Number(r.total_weight||0):Number(r.weight||0),bf=Number(total?r.biggest_fish:r.big_fish||0);return fmtGram(weight)+' g'+(bf?'\nBF: '+fmtGram(bf)+' g':'')}
function makeSectorResultsPdfPagesV33(round){const groups=groupRowsBySector(Number(round)===1?CURRENT_DETAIL.classification.round1:CURRENT_DETAIL.classification.round2),rr=groups.flatMap(g=>g.rows.map(r=>({...r,sector:g.sector})));return makePdfTablePages('KLASYFIKACJA SEKTOROWA — TURA '+round,['Sektor','Msc','Zawodnik','Stan.','Waga'],rr.map(r=>[r.sector,placeText(r.points),r.name,r.stand||'—',pdfResultWeight(r,false)]),[85,80,555,120,308],rr.map(r=>r.points))}
function generateSectorPdf(round){return downloadPdfPages(makeSectorResultsPdfPagesV33(round),'sektory_'+pdfSafeName(CURRENT_DETAIL.competition.title)+'_T'+round+'.pdf')}
function generateStatsPdf(){if(CURRENT_DETAIL)return downloadPdfPages([drawStationStatsPdfPage(CURRENT_DETAIL)],'statystyki_'+pdfSafeName(CURRENT_DETAIL.competition.title)+'.pdf')}
function drawStationStatsPdfPage(d){const o=pdfCanvas(1.5),ctx=o.ctx,rows=stationStatisticsRows(d),best=[...rows].filter(x=>x.places.length).sort((a,b)=>a.avg-b.avg||b.totalWeight-a.totalWeight||a.stand-b.stand).slice(0,5),worst=[...rows].filter(x=>x.places.length).sort((a,b)=>b.avg-a.avg||a.totalWeight-b.totalWeight||a.stand-b.stand).slice(0,5);let y=drawPdfHeaderV33(ctx,'STATYSTYKI STANOWISK — 5 NAJLEPSZYCH / 5 NAJGORSZYCH');const boxW=540,gap=30,xs=[50,50+540+gap];function drawBox(title,data,x,bg,accent){ctx.fillStyle=bg;ctx.fillRect(x,y,boxW,48);ctx.strokeStyle='#8ea99a';ctx.strokeRect(x,y,boxW,48);ctx.fillStyle='#173d2e';ctx.font='800 18px Arial';ctx.fillText(title,x+10,y+13);let yy=y+48;const widths=[48,72,146,80,206],heads=['Lp.','Stan.','Miejsca','Śr.','Waga łączna'];let xx=x;ctx.font='800 13px Arial';for(let i=0;i<heads.length;i++){ctx.fillStyle='#e8f0ea';ctx.fillRect(xx,yy,widths[i],42);ctx.strokeStyle='#b8c8bd';ctx.strokeRect(xx,yy,widths[i],42);ctx.fillStyle='#173d2e';ctx.fillText(heads[i],xx+5,yy+12);xx+=widths[i]}yy+=42;data.forEach((r,i)=>{xx=x;const vals=[i+1,r.stand,r.places.map(placeText).join(' / '),r.avg.toFixed(2).replace('.',','),fmtGram(r.totalWeight)+' g'];for(let j=0;j<vals.length;j++){ctx.fillStyle=j===1?accent:'#fff';ctx.fillRect(xx,yy,widths[j],54);ctx.strokeStyle='#c0cec4';ctx.strokeRect(xx,yy,widths[j],54);ctx.fillStyle='#17251d';ctx.font=(j===1?'900 20px':'700 14px')+' Arial';ctx.fillText(String(vals[j]),xx+6,yy+(j===1?14:17));xx+=widths[j]}yy+=54})}drawBox('5 NAJLEPSZYCH STANOWISK',best,xs[0],'#e4f2e8','#bfe8c9');drawBox('5 NAJGORSZYCH STANOWISK',worst,xs[1],'#fff0d9','#ffd39a');return o.canvas}
function generateResultsPdfV33(round){const d=CURRENT_DETAIL;if(!d)return;const pages=[];if(Number(round)===1||Number(round)===2){const rr=sortRowsBySectorPlace(Number(round)===1?d.classification.round1:d.classification.round2),context='KLASYFIKACJA TURY '+round,headers=['Lp.','Zawodnik','Stan.','Sektor','Miejsce','Waga'],rows=rr.map((r,i)=>[i+1,r.name,r.stand||'—',r.sector||'—',placeText(r.points),pdfResultWeight(r,false)]),widths=[60,430,120,110,130,298],ranks=rr.map(r=>r.points);pages.push(...makePdfTablePages(context,headers,rows,widths,ranks))}else{const rr=d.classification.general||[],headers=['Msc','Zawodnik','T1','T2','Suma','Waga'],rows=rr.map(r=>[r.rank,r.name+(SHOW_FINAL_CLUB&&r.pzw_club?' • '+r.pzw_club:''),placeText(r.t1_points),placeText(r.t2_points),placeText(r.sum_points),pdfResultWeight(r,true)]),widths=[70,480,100,100,130,268],ranks=rr.map(r=>r.rank);pages.push(...makePdfTablePages('KLASYFIKACJA KOŃCOWA',headers,rows,widths,ranks))}if(pages.length)downloadPdfPages(pages,'wyniki_'+pdfSafeName(d.competition.title)+'_'+(Number(round)===0?'general':'T'+round)+'.pdf')}
function drawStartListPdfPage(rows){const o=pdfCanvas(2),ctx=o.ctx;let y=drawPdfHeaderV33(ctx,'LISTA STARTOWA ZAWODNIKÓW'),widths=pdfFitWidths([62,408,176,150,150,222],1140),total=widths.reduce((a,b)=>a+b,0),x0=Math.round((1240-total)/2),headH=52;ctx.fillStyle='#e5efe8';ctx.fillRect(x0,y,total,headH);ctx.strokeStyle='#8ea99a';ctx.lineWidth=1;ctx.font='800 15px Arial';let x=x0;['Lp.','Zawodnik','Potwierdzenie ✓','Wpisowe','Koszyk +','Uwagi'].forEach((h,i)=>{ctx.strokeRect(x,y,widths[i],headH);ctx.fillStyle='#173d2e';ctx.fillText(h,x+7,y+16);x+=widths[i]});y+=headH;const count=Math.max(1,rows.length),available=1688-y,rowH=Math.min(56,available/count),fontSize=Math.min(23,rowH*0.48);for(let r=0;r<rows.length;r++){x=x0;for(let i=0;i<widths.length;i++){ctx.fillStyle='#fff';ctx.fillRect(x,y,widths[i],rowH);ctx.strokeStyle='#aebfb4';ctx.strokeRect(x,y,widths[i],rowH);ctx.fillStyle='#14251b';ctx.font=(i===0||i===1?'800 ':'600 ')+fontSize+'px Arial';const txt=String(rows[r][i]??'');const startY=y+(rowH-fontSize)/2;ctx.fillText(txt,x+7,startY,widths[i]-14);x+=widths[i]}y+=rowH}return o.canvas}
function generateStartListPdf(){const d=CURRENT_DETAIL;if(!d)return;const rows=(d.activeEntries||[]).map((e,i)=>[i+1,e.first_name+' '+e.last_name,e.confirmed?'✓':'','','','']);downloadPdfPages([drawStartListPdfPage(rows)],'lista_startowa_'+pdfSafeName(d.competition.title)+'.pdf')}
function notifData(n){return n&&n.data&&typeof n.data==='object'?n.data:{}}
function notificationStatusHtml(n){const data=notifData(n);if(ME?.role==='ADMIN'&&String(n.type)==='LEAVE_REQUEST'){const status=String(data.status||'PENDING').toUpperCase();if(status==='PENDING')return '<div class="leaveRequestActions"><button type="button" onclick="decideLeaveRequest('+Number(data.requestId||0)+',\'approve\','+n.id+')">Akceptuj</button><button type="button" class="warn" onclick="decideLeaveRequest('+Number(data.requestId||0)+',\'reject\','+n.id+')">Odrzuć</button></div>';if(status==='APPROVED')return '<span class="tag ok">Zaakceptowano</span>';if(status==='REJECTED')return '<span class="tag bad">Odrzucono</span>'}if(ME?.role==='PLAYER'&&n.type==='COMPETITION_INVITATION'){const id=Number(data.competitionId||0),status=String(data.status||'PENDING');return '<div class="invitationActions"><button type="button" onclick="openInvitationCompetition('+id+','+Number(n.id)+')">Zobacz zawody</button>'+(status==='PENDING'?'<button type="button" onclick="joinComp('+id+')">Zapisz się</button><button type="button" class="warn" onclick="declineCompetitionInvitation('+id+')">Odrzuć</button>':'<span>'+esc(status==='DECLINED'?'Odrzucono':'Przyjęto')+'</span>')+'</div>'}return n.read_at?'Przecz.':'<button type="button" onclick="readNotif('+n.id+')">OK</button>'}
let ADMIN_NOTIFICATION_TAB='requests';
let NOTIFICATION_CACHE=[];
let ADMIN_PENDING_REQUESTS=[];
let ADMIN_PASSWORD_REQUEST_COUNT=null;
function otherAdminNotifications(){
  return NOTIFICATION_CACHE.filter(n=>n.type!=='PASSWORD_RESET_REQUEST'&&(n.type!=='LEAVE_REQUEST'||String(notifData(n).status||'PENDING').toUpperCase()!=='PENDING')&&(n.type!=='ADMIN_MESSAGE'||notifData(n).inboxEnabled!==false));
}
function updateAdminNotificationOverview(){
  const top=q('btn-notifications');
  if(ME?.role!=='ADMIN'){
    q('adminNotificationOverview')?.remove();top?.querySelector('.adminAttentionBadge')?.remove();return;
  }
  const parent=q('tab-notifications');if(!parent)return;
  let overview=q('adminNotificationOverview');
  if(!overview){overview=document.createElement('div');overview.id='adminNotificationOverview';overview.className='adminNotificationOverview';parent.insertBefore(overview,parent.firstChild)}
  const leave=ADMIN_PENDING_REQUESTS.length,other=otherAdminNotifications().filter(n=>!n.read_at).length;
  const password=ADMIN_PASSWORD_REQUEST_COUNT,total=password===null?null:password+leave+other;
  overview.innerHTML='<strong>Do obsłużenia: '+(total===null?'…':total)+'</strong><span>Hasła: '+(password===null?'…':password)+'</span><span>Wypisania: '+leave+'</span><span>Nowe inne: '+other+'</span>';
  const counter=q('notifCounter');if(counter)counter.innerHTML=total?'Do obsłużenia: <b>'+total+'</b>':'';
  top?.querySelector('.adminAttentionBadge')?.remove();
  if(top&&total){const badge=document.createElement('b');badge.className='adminAttentionBadge';badge.textContent=total>99?'99+':String(total);badge.setAttribute('aria-label','Do obsłużenia: '+total);top.appendChild(badge)}
}
window.lowcyAdminNotificationsUpdate=count=>{ADMIN_PASSWORD_REQUEST_COUNT=count===null?null:Math.max(0,Number(count)||0);updateAdminNotificationOverview()};
function setAdminNotificationTab(tab){
  if(!['requests','all'].includes(tab))return;
  ADMIN_NOTIFICATION_TAB=tab;renderNotificationContent();
}
window.setAdminNotificationTab=setAdminNotificationTab;
function renderNotificationContent(){
  const arr=NOTIFICATION_CACHE,admin=ME?.role==='ADMIN';
  updateAdminNotificationOverview();
  const actions='<div class="notificationBulkActions"><button type="button" onclick="confirmAllNotifications()">✓ Potwierdź wszystkie</button><button type="button" class="warn" onclick="deleteAllNotifications()">Usuń powiadomienia</button></div>';
  const other=admin?otherAdminNotifications():[];
  const tabCount=(count)=>'<b class="notificationTabCount '+(count?'hasItems':'')+'">'+count+'</b>';
  const tabs=admin?'<div class="adminNotificationTabs" role="tablist"><button type="button" role="tab" aria-selected="'+(ADMIN_NOTIFICATION_TAB==='requests')+'" onclick="setAdminNotificationTab(\'requests\')">Prośby o wypisanie '+tabCount(ADMIN_PENDING_REQUESTS.length)+'</button><button type="button" role="tab" aria-selected="'+(ADMIN_NOTIFICATION_TAB==='all')+'" onclick="setAdminNotificationTab(\'all\')">Inne powiadomienia · nowe '+tabCount(other.filter(n=>!n.read_at).length)+'</button></div>':'';
  if(admin&&ADMIN_NOTIFICATION_TAB==='requests'){
    q('notificationsList').innerHTML=tabs+'<p>Prośby pozostają tutaj do zatwierdzenia lub odrzucenia.</p>'+(ADMIN_PENDING_REQUESTS.length?ADMIN_PENDING_REQUESTS.map(r=>'<article class="pendingLeaveCard"><strong>'+esc(r.first_name+' '+r.last_name)+'</strong><div>'+esc(r.title)+' · '+fmtDate(r.competition_date)+'</div><small>'+new Date(r.created_at).toLocaleString('pl-PL')+'</small><div class="leaveRequestActions"><button type="button" onclick="decideLeaveRequest('+Number(r.id)+',\'approve\')">Zatwierdź wypisanie</button><button type="button" class="warn" onclick="decideLeaveRequest('+Number(r.id)+',\'reject\')">Odrzuć</button></div></article>').join(''):'<p>Brak oczekujących próśb o wypisanie.</p>');return;
  }
  const visible=admin?other:arr.filter(n=>n.type!=='ADMIN_MESSAGE'||notifData(n).inboxEnabled!==false);
  q('notificationsList').innerHTML=tabs+(visible.length?actions+'<div class="tablewrap notificationWrap"><table class="notificationTable"><thead><tr><th>Zdarzenie</th><th>Czas</th><th>Status / decyzja</th></tr></thead><tbody>'+visible.map(n=>'<tr class="'+(!n.read_at?'mine':'')+'"><td>'+(n.type==='DRAW_PUBLISH'&&!admin&&window.lowcyDrawNoticeInbox?window.lowcyDrawNoticeInbox(n):'<b>'+esc(n.title)+'</b><br>'+esc(n.body))+'</td><td class="nowrap small">'+new Date(n.created_at).toLocaleString('pl-PL')+'</td><td>'+notificationStatusHtml(n)+'</td></tr>').join('')+'</tbody></table></div>':'<p class="muted">'+(admin?'Brak innych powiadomień.':'Brak powiadomień.')+'</p>');
}
async function loadNotifications(){
  if(ME?.role==='JUDGE')return;
  if(!ME)return;
  const d=await api('/api/notifications');
  NOTIFICATION_CACHE=d.notifications||[];ADMIN_PENDING_REQUESTS=d.pendingLeaveRequests||[];
  if(ME.role==='PLAYER'&&NOTIFICATION_CACHE.some(n=>n.type==='COMPETITION_INVITATION'&&n.data?.competitionId&&!(PLAYER_COMPETITIONS_CACHE||[]).some(c=>Number(c.id)===Number(n.data.competitionId))))await loadCompetitions();
  const unread=NOTIFICATION_CACHE.filter(n=>!n.read_at&&(n.type!=='ADMIN_MESSAGE'||notifData(n).inboxEnabled!==false)).length;
  PLAYER_UNREAD_NOTIFICATIONS=unread;
  if(ME.role==='PLAYER')await refreshPlayerAttention(false);
  const displayCount=ME.role==='PLAYER'?PLAYER_ATTENTION.count+NOTIFICATION_CACHE.filter(n=>!n.read_at&&['ADMIN_MESSAGE','COMPETITION_INVITATION'].includes(n.type)&&notifData(n).inboxEnabled!==false).length:unread;
  if(ME.role==='PLAYER'){const counter=q('notifCounter');if(counter)counter.textContent=displayCount?'🔴 '+displayCount+' do sprawdzenia':'';syncNotificationBadges(displayCount)}
  renderNotificationContent();
  if(ME?.role==='PLAYER')window.lowcyDrawNoticeOnNotifications?.(NOTIFICATION_CACHE,ME.id);
  if(ME?.role==='ADMIN')await window.lowcyPasswordResetRefresh?.();
  if(ME?.role==='PLAYER')window.lowcyCommPopup?.(NOTIFICATION_CACHE);
}

async function confirmAllNotifications(){try{const path=ME?.role==='ADMIN'?'/api/admin/notifications/read-all':'/api/notifications/read-all';const d=await api(path,{method:'POST',body:'{}'});msg('Potwierdzono powiadomienia: '+Number(d.updated||0));await loadNotifications()}catch(e){msg(e.message,'bad')}}
async function deleteAllNotifications(){try{const admin=ME?.role==='ADMIN';const question=admin?'Usunąć wszystkie zwykłe i zakończone powiadomienia? Oczekujące prośby o wypisanie pozostaną.':'Usunąć wszystkie swoje powiadomienia?';if(!await appConfirmLegacy(question))return;const path=admin?'/api/admin/notifications':'/api/notifications';const d=await api(path,{method:'DELETE',body:'{}'});msg('Usunięto powiadomienia: '+Number(d.deleted||0)+(Number(d.keptPending||0)?'. Oczekujące prośby: '+Number(d.keptPending):''));await loadNotifications()}catch(e){msg(e.message,'bad')}}
async function decideLeaveRequest(requestId,decision,notifId){try{if(!requestId)throw new Error('Brak identyfikatora prośby');const approve=decision==='approve';if(!await appConfirmLegacy(approve?'Zaakceptować prośbę i wypisać zawodnika z zawodów?':'Odrzucić prośbę o wypisanie?'))return;const out=await api('/api/admin/leave-requests/'+requestId+'/'+(approve?'approve':'reject'),{method:'POST',body:'{}'});msg(approve?'Zawodnik został wypisany':'Prośba została odrzucona');await loadNotifications();await loadCompetitions();if(CURRENT_DETAIL?.competition?.id==out.competitionId)await refreshCompetitionKeepScroll(out.competitionId)}catch(e){msg(e.message,'bad')}}
async function readNotif(id){await api('/api/notifications/'+id+'/read',{method:'POST',body:'{}'});await loadNotifications();if(ME?.role==='PLAYER'){await refreshPlayerAttention(false);renderPlayerCompetitionList()}}
function editPlayerName(id,currentName,currentClub='',currentPhone=''){
  if(!ME||ME.role!=='ADMIN')return;
  q('playerEditDialog')?.remove();
  const dialog=document.createElement('dialog');
  dialog.id='playerEditDialog';
  dialog.innerHTML='<form><h3>Edytuj zawodnika</h3><label for="editPlayerFullName">Imię i nazwisko</label><input id="editPlayerFullName" name="fullName" required maxlength="80" value="'+esc(currentName||'')+'"><label for="editPlayerClub">Koło PZW</label><input id="editPlayerClub" name="pzwClub" maxlength="100" value="'+esc(currentClub||'')+'"><label for="editPlayerPhone">Telefon zawodnika</label><input id="editPlayerPhone" name="phone" type="tel" inputmode="tel" autocomplete="off" placeholder="np. 500600700" value="'+esc(phoneTelHref(currentPhone)?currentPhone:'')+'"><p class="playerPhoneHint">'+(phoneTelHref(currentPhone)?'Możesz poprawić telefon kontaktowy. To nie zmienia numeru używanego do logowania.':'Dopisz telefon kontaktowy, aby pojawił się zielony przycisk połączenia.')+'</p><label for="editPlayerPassword">Nowe hasło tymczasowe</label><input id="editPlayerPassword" name="newPassword" type="password" autocomplete="new-password" minlength="8" maxlength="72" aria-describedby="editPlayerPasswordHint"><small id="editPlayerPasswordHint">Zostaw puste, aby zachować hasło. Nowe hasło działa przez 24 godziny i wymaga zmiany po zalogowaniu.</small><div class="playerEditActions"><button type="submit">Zapisz</button><button type="button" class="secondary" data-cancel>Anuluj</button></div></form>';
  document.body.appendChild(dialog);
  dialog.addEventListener('close',()=>dialog.remove());
  dialog.querySelector('[data-cancel]').onclick=()=>dialog.close();
  dialog.querySelector('form').onsubmit=async ev=>{
    ev.preventDefault();
    const fullName=dialog.querySelector('[name="fullName"]').value.replace(/\s+/g,' ').trim();
    const pzwClub=dialog.querySelector('[name="pzwClub"]').value.replace(/\s+/g,' ').trim();
    const phone=dialog.querySelector('[name="phone"]').value.replace(/[\s()\-]/g,'').trim();
    if(!fullName){msg('Imię i nazwisko nie może być puste','bad');return}
    const changes={};
    const newPassword=ev.currentTarget.elements.newPassword.value;
    if(newPassword)changes.newPassword=newPassword;
    if(fullName!==String(currentName||'').replace(/\s+/g,' ').trim())changes.fullName=fullName;
    if(pzwClub!==String(currentClub||'').replace(/\s+/g,' ').trim())changes.pzwClub=pzwClub;
    const originalPhone=phoneTelHref(currentPhone)?String(currentPhone).replace(/[\s()\-]/g,''):'';
    if(phone!==originalPhone){if(phone&&!/^(?:\d{9}|48\d{9}|\+48\d{9})$/.test(phone)){msg('Podaj poprawny polski numer telefonu.','bad');return}changes.phone=phone}
    if(!Object.keys(changes).length){dialog.close();return}
    const save=dialog.querySelector('[type="submit"]');save.disabled=true;
    try{
      await api('/api/admin/players/'+Number(id),{method:'PATCH',body:JSON.stringify(changes)});
      dialog.close();msg(newPassword?'Ustawiono hasło tymczasowe zawodnika':'Zapisano dane zawodnika');
      await loadPlayers();
      if(CURRENT_DETAIL?.competition?.id)await refreshCompetitionKeepScroll(CURRENT_DETAIL.competition.id);
    }catch(e){msg(e.message,'bad');save.disabled=false}
  };
  dialog.showModal();
}
function playerInfoBadges(p){let out='';if(p.has_logged_in)out+='<span class="playerAccountBadge playerAccountVerified" title="Zawodnik zalogował się w aplikacji">V</span>';if(p.bulk_removable)out+='<span class="playerAccountBadge playerAccountAdmin" title="Import zewnętrzny bez konta — podlega zbiorczemu usunięciu">A</span>';return out||'<span class="muted">—</span>'}
const PLAYER_ACTIVITY_DATE_FORMAT=new Intl.DateTimeFormat('pl-PL',{timeZone:'Europe/Warsaw',day:'2-digit',month:'2-digit',year:'numeric',hour:'2-digit',minute:'2-digit',hourCycle:'h23'});
const PLAYER_ACTIVITY_SHORT_FORMAT=new Intl.DateTimeFormat('pl-PL',{timeZone:'Europe/Warsaw',day:'2-digit',month:'2-digit',hour:'2-digit',minute:'2-digit',hourCycle:'h23'});
function playerLastActivityHtml(value){
  const date=value?new Date(value):null;
  if(!date||!Number.isFinite(date.getTime()))return '<span class="playerLastActivity playerLastActivityUnknown" title="Pomiar aktywności od V222"><span class="activityLong">Ostatnia aktywność: brak danych</span><span class="activityShort">Aktywność: brak</span></span>';
  const full='Ostatnia aktywność: '+PLAYER_ACTIVITY_DATE_FORMAT.format(date);
  const short='Aktywność: '+PLAYER_ACTIVITY_SHORT_FORMAT.format(date).replace(',','');
  return '<time class="playerLastActivity" datetime="'+esc(date.toISOString())+'"><span class="activityLong">'+esc(full)+'</span><span class="activityShort">'+esc(short)+'</span></time>';
}
async function deletePlayer(id,name){if(!ME||ME.role!=='ADMIN')return;const label=String(name||'zawodnika');if(!await appConfirmLegacy('Usunąć zawodnika '+label+' z aktywnej bazy?\n\nJego dotychczasowe zapisy, losowania, wagi i wyniki zostaną zachowane. Konto zostanie zarchiwizowane i nie będzie mogło się logować.'))return;try{const d=await api('/api/admin/players/'+Number(id),{method:'DELETE',body:'{}'});msg('Zarchiwizowano zawodnika: '+(d.player?.name||label));await loadPlayers();await loadCompetitions();if(CURRENT_DETAIL?.competition?.id)await refreshCompetitionKeepScroll(CURRENT_DETAIL.competition.id)}catch(e){msg(e.message,'bad')}}
async function deleteAllAdminPlayers(count){if(!ME||ME.role!=='ADMIN')return;const n=Number(count||0);if(n<1){msg('Brak zawodników oznaczonych A.');return}if(!await appConfirmLegacy('Zarchiwizować TYLKO zaimportowanych zawodników bez konta (A)?\n\nLiczba zawodników: '+n+'\n\nKonta założone przez administratora i zalogowani zawodnicy pozostaną bez zmian.'))return;try{const d=await api('/api/admin/players/admin-added',{method:'DELETE',body:'{}'});msg('Zarchiwizowano zawodników A: '+Number(d.archived||d.deleted||0));await loadPlayers();await loadCompetitions();if(CURRENT_DETAIL?.competition?.id)await refreshCompetitionKeepScroll(CURRENT_DETAIL.competition.id)}catch(e){msg(e.message,'bad')}}
async function loadPlayers(){
  if(!ME||ME.role!=='ADMIN')return;
  const d=await api('/api/admin/players');
  const playerRows=Array.isArray(d.players)?d.players:[];
  d.players=playerRows;
  const totalPlayers=Number.isFinite(Number(d.counts?.all))?Number(d.counts.all):playerRows.length;
  const accountPlayers=Number.isFinite(Number(d.counts?.accounts))?Number(d.counts.accounts):playerRows.filter(p=>p.has_account===true).length;
  const playerTab=q('btn-players');
  if(playerTab){
    playerTab.innerHTML='<span class="adminPlayersTabMain"><b>Zawodnicy</b></span><span class="adminPlayersTabStats"><span class="adminPlayersStatAll"><i class="adminPlayersStatLong">Wszyscy</i><i class="adminPlayersStatShort">W</i> <b>'+totalPlayers+'</b></span><span class="adminPlayersStatAccounts"><i class="adminPlayersStatLong">Konta</i><i class="adminPlayersStatShort">K</i> <b>'+accountPlayers+'</b></span></span>';
    playerTab.setAttribute('aria-label','Zawodnicy. Wszyscy: '+totalPlayers+'. Konta: '+accountPlayers+'.');
    playerTab.title='Wszyscy zawodnicy: '+totalPlayers+' · posiadają konto: '+accountPlayers;
  }
  const adminAdded=playerRows.filter(p=>p.bulk_removable===true).length;
  const legend='<div class="playerAccountTop"><div class="playerAccountLegend"><span><b class="playerAccountBadge playerAccountVerified">V</b> zalogował się w aplikacji</span><span><b class="playerAccountBadge playerAccountAdmin">A</b> import zewnętrzny bez konta</span><span>Aktywność zapisywana od V222</span></div><button type="button" class="warn playerDeleteAllAdminBtn" '+(adminAdded?'':'disabled')+' onclick="deleteAllAdminPlayers('+adminAdded+')">Usuń wszystkich A ('+adminAdded+')</button></div>';
  const desktop='<div class="tablewrap adminDesktopOnly"><table class="adminPlayersTable"><thead><tr><th style="width:46px">Lp.</th><th>Imię i nazwisko</th><th style="width:82px">Info</th><th>Telefon</th><th>Koło PZW</th><th>Aktywne zapisy</th><th style="width:150px">Akcja</th></tr></thead><tbody>'+d.players.map((p,i)=>{
    const name=String((p.first_name||'')+' '+(p.last_name||'')).trim(),safeName=encodeURIComponent(name).replace(/'/g,'%27'),safeClub=encodeURIComponent(p.pzw_club||'').replace(/'/g,'%27'),safePhone=encodeURIComponent(p.phone||'').replace(/'/g,'%27');
    return '<tr><td class="center"><b>'+(i+1)+'</b></td><td><b>'+esc(name)+'</b> '+playerLastActivityHtml(p.last_active_at)+'</td><td class="playerBadgeCell">'+playerInfoBadges(p)+'</td><td class="nowrap">'+'<span class="commPhonePair">'+rosterPhoneControl(p,p.id,'playerDirectoryCall')+window.lowcyCommEnvelope(Number(p.id),0,name)+'</span>'+'</td><td>'+esc(p.pzw_club)+'</td><td class="center">'+esc(p.active_entries||0)+'</td><td><div class="inlineBtns playerManageBtns"><button type="button" class="secondary" onclick="editPlayerName('+Number(p.id)+',decodeURIComponent(\''+safeName+'\'),decodeURIComponent(\''+safeClub+'\'),decodeURIComponent(\''+safePhone+'\'))">Edytuj</button><button type="button" class="warn playerDeleteBtn" onclick="deletePlayer('+Number(p.id)+',decodeURIComponent(\''+safeName+'\'))">Usuń</button></div></td></tr>'
  }).join('')+'</tbody></table></div>';
  const mobile='<div class="adminMobileOnly mobilePlayersList">'+d.players.map((p,i)=>{
    const name=String((p.first_name||'')+' '+(p.last_name||'')).trim();
    const safeName=encodeURIComponent(name).replace(/'/g,'%27'),safeClub=encodeURIComponent(p.pzw_club||'').replace(/'/g,'%27'),safePhone=encodeURIComponent(p.phone||'').replace(/'/g,'%27');
    const call=rosterPhoneControl(p,p.id,'mobilePhoneCallBtn playerDirectoryCall');
    return `<article class="mobileAdminCard mobilePlayerManageCard">
      <div class="mobileAdminCardHead ${call?'hasCall':''}">
        <span class="mobileLp">${i+1}</span><b class="playerNameLogin">${esc(name)}${playerLastActivityHtml(p.last_active_at)}</b>${call}${window.lowcyCommEnvelope(Number(p.id),0,name)}<span class="mobilePlayerBadges">${playerInfoBadges(p)}</span>
      </div>
      <div class="mobilePlayerManageMeta"><span>Koło: <b>${esc(p.pzw_club||'—')}</b></span><span>Zapisy: <b>${esc(p.active_entries||0)}</b></span></div>
      <div class="mobilePlayerManageActions">
        <button type="button" class="secondary" onclick="editPlayerName(${Number(p.id)},decodeURIComponent('${safeName}'),decodeURIComponent('${safeClub}'),decodeURIComponent('${safePhone}'))">Edytuj</button>
        <button type="button" class="warn playerDeleteBtn mobilePlayerDeleteBtn" onclick="deletePlayer(${Number(p.id)},decodeURIComponent('${safeName}'))">Usuń</button>
      </div>
    </article>`
  }).join('')+'</div>';
  q('playersList').innerHTML=legend+desktop+mobile;
}
function urlBase64ToUint8Array(base64String){const padding='='.repeat((4-base64String.length%4)%4);const base64=(base64String+padding).replace(/-/g,'+').replace(/_/g,'/');const raw=atob(base64);const out=new Uint8Array(raw.length);for(let i=0;i<raw.length;++i)out[i]=raw.charCodeAt(i);return out}
async function getPushConfig(force=false){if(PUSH_CONFIG&&!force)return PUSH_CONFIG;PUSH_CONFIG=await api('/api/config',{timeoutMs:8000});return PUSH_CONFIG}
let PUSH_FEEDBACK_KIND='',PUSH_PENDING=false;
function setPushFeedback(message,kind='busy'){
  const box=q('notifPushFeedback');
  PUSH_FEEDBACK_KIND=message?kind:'';
  if(box){box.textContent=message||'';box.className='pushFeedback'+(message?' pushFeedback-'+kind:' hidden')}
  renderPushStatus();
}
function pushWait(promise,ms,message){
  let timer;
  return Promise.race([promise,new Promise((_,reject)=>{timer=setTimeout(()=>reject(new Error(message)),ms)})]).finally(()=>clearTimeout(timer));
}
function pushUiLabel(){if(!('Notification'in window))return 'Alerty niedostępne';if(Notification.permission==='denied')return 'Alerty zablokowane';if(Notification.permission==='granted'&&PUSH_SUBSCRIBED)return 'Test alertu';return 'Włącz alerty telefonu'}
function renderPushStatus(){
  const legacy=q('pushStatus');if(legacy)legacy.innerHTML='';
  const state=q('notifPushState');
  const btn=q('notifPushBtn');
  const pbtn=q('playerPushBtn');
  let label='Alerty telefonu: wyłączone';
  if('Notification'in window){if(Notification.permission==='granted')label=PUSH_SUBSCRIBED?'Alerty telefonu: włączone':'Alerty telefonu: gotowe do włączenia';else if(Notification.permission==='denied')label='Alerty telefonu: zablokowane w przeglądarce'}
  if(state)state.textContent=PUSH_PENDING?'Alerty telefonu: trwa włączanie…':PUSH_FEEDBACK_KIND==='error'?'Alerty telefonu: sprawdź komunikat poniżej':label;
  if(btn){btn.textContent=PUSH_PENDING?'Włączam…':pushUiLabel();btn.disabled=PUSH_PENDING}
  if(pbtn){pbtn.textContent=PUSH_PENDING?'Włączam…':pushUiLabel();pbtn.disabled=PUSH_PENDING}
}
async function ensurePushSubscription(silent=false,sendTest=false){
  if(!('Notification'in window)||!('serviceWorker'in navigator)||!('PushManager'in window)){
    if(silent)return false;
    const isiPhone=/iPhone|iPad|iPod/i.test(navigator.userAgent);
    throw new Error(isiPhone?'Na iPhone alerty działają po dodaniu strony do ekranu początkowego.':'Ta przeglądarka nie obsługuje powiadomień telefonu.');
  }
  // Prośba o zgodę musi zacząć się bezpośrednio po dotknięciu przycisku.
  let permission=Notification.permission;
  if(permission==='default'&&!silent){setPushFeedback('Czekam na zgodę na powiadomienia w telefonie…');permission=await Notification.requestPermission()}
  if(permission!=='granted'){
    if(silent)return false;
    throw new Error(permission==='denied'?'Powiadomienia są zablokowane w ustawieniach tej strony lub telefonu.':'Nie udzielono zgody na powiadomienia telefonu.');
  }
  if(!silent)setPushFeedback('Sprawdzam serwer powiadomień…');
  const cfg=await getPushConfig(true);
  if(!cfg.pushReady||!cfg.vapidPublicKey)throw new Error('Serwer powiadomień nie jest jeszcze gotowy.');
  if(!silent)setPushFeedback('Łączę aplikację z telefonem…');
  let reg=null;
  if(typeof navigator.serviceWorker.getRegistration==='function'){
    try{reg=await pushWait(navigator.serviceWorker.getRegistration('/'),5000,'')}catch(_){/* spróbuj świeżej rejestracji */}
  }
  if(!reg?.active){
    reg=await pushWait(navigator.serviceWorker.register('/sw.js?v='+CLIENT_VERSION,{scope:'/',updateViaCache:'none'}),15000,'Telefon nie uruchomił obsługi powiadomień w ciągu 15 sekund.');
    if(!reg.active)reg=await pushWait(navigator.serviceWorker.ready,15000,'Aplikacja w telefonie nie zakończyła uruchamiania powiadomień.');
  }
  let sub=await pushWait(reg.pushManager.getSubscription(),8000,'Telefon nie odpowiedział podczas sprawdzania alertów.');
  if(!sub){
    if(!silent)setPushFeedback('Rejestruję alerty w telefonie…');
    sub=await pushWait(reg.pushManager.subscribe({userVisibleOnly:true,applicationServerKey:urlBase64ToUint8Array(cfg.vapidPublicKey)}),25000,'Telefon nie utworzył subskrypcji w ciągu 25 sekund. Sprawdź powiadomienia aplikacji w ustawieniach Androida.');
  }
  if(!silent)setPushFeedback('Zapisuję alerty…');
  await api('/api/push-subscription',{method:'POST',body:JSON.stringify({subscription:sub.toJSON?sub.toJSON():sub}),timeoutMs:8000});
  PUSH_SUBSCRIBED=true;renderPushStatus();
  if(sendTest){
    if(typeof reg.getNotifications==='function'){const oldTests=await pushWait(reg.getNotifications({tag:'PUSH_TEST-'}),1500,'').catch(()=>[]);for(const notification of oldTests)notification.close()}
    if(!silent)setPushFeedback('Wysyłam próbny alert…');
    const t=await api('/api/push-test',{method:'POST',body:'{}',timeoutMs:12000});
    if(!silent)setPushFeedback(t.sent?'Wysłano próbny alert. Sprawdź powiadomienia telefonu.':'Subskrypcja zapisana, ale serwer nie wysłał próbnego alertu. Spróbuj ponownie lub prześlij ten komunikat.',t.sent?'ok':'error');
  }
  return true;
}
async function restorePushSubscription(){
  if(!TOKEN||!('Notification'in window)||Notification.permission!=='granted'||!('serviceWorker'in navigator))return;
  const reg=await pushWait(navigator.serviceWorker.ready,12000,'');
  const sub=await pushWait(reg.pushManager.getSubscription(),8000,'');
  if(!sub)return;
  await api('/api/push-subscription',{method:'POST',body:JSON.stringify({subscription:sub.toJSON?sub.toJSON():sub}),timeoutMs:8000});
  PUSH_SUBSCRIBED=true;renderPushStatus();
}
async function disablePushSubscription(unregister=false){
  try{if(TOKEN)await api('/api/push-subscription',{method:'DELETE',body:'{}'}).catch(()=>{});if('serviceWorker'in navigator){const reg=await navigator.serviceWorker.getRegistration('/');if(reg){const sub=await reg.pushManager.getSubscription();if(sub)await sub.unsubscribe().catch(()=>{});if(unregister)await reg.unregister().catch(()=>{})}}}finally{PUSH_SUBSCRIBED=false;renderPushStatus()}
}
async function resetPush(){try{await disablePushSubscription(false);msg('Alerty telefonu wyłączone.');}catch(e){msg(e.message,'bad')}}
async function enablePush(ev){
  if(ev){ev.preventDefault();ev.stopPropagation()}
  if(PUSH_PENDING)return;
  PUSH_PENDING=true;setPushFeedback('Uruchamiam alerty…');
  try{await ensurePushSubscription(false,true)}
  catch(e){setPushFeedback('Nie udało się włączyć alertów: '+(e.message||String(e))+(e.name&&e.name!=='Error'?' ('+e.name+')':''),'error')}
  finally{PUSH_PENDING=false;renderPushStatus()}
}
async function sendPushTest(ev){return enablePush(ev)}
function scrollAppTop(){window.scrollTo({top:0,behavior:'smooth'})}

function syncStickyNavOffset(){const header=document.querySelector('header');const h=header?Math.ceil(header.getBoundingClientRect().height):52;document.documentElement.style.setProperty('--app-header-height',h+'px')}
let ADMIN_NAV_RAF=0;
function syncFixedAdminNav(){
  if(ADMIN_NAV_RAF){cancelAnimationFrame(ADMIN_NAV_RAF);ADMIN_NAV_RAF=0}
  ADMIN_NAV_RAF=requestAnimationFrame(()=>{
    ADMIN_NAV_RAF=0;
    const slot=document.querySelector('.workZoneTabsSlot'),tabs=document.querySelector('.workZoneTabs'),detail=q('competitionDetail');
    if(!slot||!tabs||!detail||detail.classList.contains('hidden')||ME?.role!=='ADMIN'){
      if(tabs){tabs.classList.remove('fixedAdminNav');tabs.style.left='';tabs.style.width='';tabs.style.top=''}
      if(slot)slot.style.height='';
      document.documentElement.style.setProperty('--admin-zone-nav-bottom','4px');
      return;
    }
    const top=0;
    const slotRect=slot.getBoundingClientRect(),detailRect=detail.getBoundingClientRect();
    const tabH=Math.ceil(tabs.getBoundingClientRect().height||tabs.offsetHeight||44);
    /* V94: desktop jest niższy niż mobile, więc wcześniejszy warunek detailRect.bottom
       potrafił odpiąć kafelki za wcześnie. Na komputerze po dojściu do góry pasek
       zostaje przypięty aż do zamknięcia szczegółów zawodów. Mobile bez zmian. */
    const desktop=window.innerWidth>=761;
    const shouldFix=slotRect.top<=top && (desktop || detailRect.bottom>top+tabH+6);
    if(shouldFix){
      slot.style.height=tabH+'px';
      tabs.classList.add('fixedAdminNav');
      const r=slot.getBoundingClientRect();
      tabs.style.left=Math.round(r.left)+'px';
      tabs.style.width=Math.round(r.width)+'px';
      tabs.style.top=top+'px';
      const fixedBottom=Math.ceil(tabs.getBoundingClientRect().bottom||top+tabH);
      document.documentElement.style.setProperty('--admin-zone-nav-bottom',(fixedBottom+4)+'px');
      requestAnimationFrame(()=>{
        if(!tabs.classList.contains('fixedAdminNav'))return;
        const settledBottom=Math.ceil(tabs.getBoundingClientRect().bottom||fixedBottom);
        document.documentElement.style.setProperty('--admin-zone-nav-bottom',(settledBottom+4)+'px');
      });
    }else{
      tabs.classList.remove('fixedAdminNav');
      tabs.style.left='';
      tabs.style.width='';
      tabs.style.top='';
      slot.style.height='';
      document.documentElement.style.setProperty('--admin-zone-nav-bottom','4px');
    }
  });
}
window.addEventListener('scroll',syncFixedAdminNav,{passive:true});
if('ResizeObserver' in window){
  const adminNavResizeObserver=new ResizeObserver(()=>{
    const tabs=document.querySelector('.workZoneTabs.fixedAdminNav');
    if(!tabs)return;
    const bottom=Math.ceil(tabs.getBoundingClientRect().bottom||0);
    if(bottom>0)document.documentElement.style.setProperty('--admin-zone-nav-bottom',(bottom+4)+'px');
  });
  const observeAdminNav=()=>{const tabs=document.querySelector('.workZoneTabs');if(tabs)adminNavResizeObserver.observe(tabs)};
  setTimeout(observeAdminNav,0);
  window.addEventListener('resize',observeAdminNav,{passive:true});
}

window.addEventListener('resize',()=>{clearTimeout(window.__stickySyncTimer);window.__stickySyncTimer=setTimeout(()=>{syncStickyNavOffset();syncFixedAdminNav()},80)},{passive:true});

let PLAYER_STICKY_RAF=0;
function clearPlayerFixed(el,slot){
  if(el){
    el.classList.remove('fixedPlayerBar');
    el.style.left='';
    el.style.right='';
    el.style.width='';
    el.style.top='';
  }
  if(slot)slot.style.height='';
}
function getPlayerStickyTop(){
  const header=document.querySelector('header');
  if(!header)return 0;
  const r=header.getBoundingClientRect();
  return Math.max(0,Math.ceil(r.bottom));
}
function syncOnePlayerBar(slot,bar,boundary){
  if(!slot||!bar||!boundary){clearPlayerFixed(bar,slot);return}
  const top=window.matchMedia('(min-width:761px)').matches?getPlayerStickyTop():0;
  const slotRect=slot.getBoundingClientRect();
  const boundaryRect=boundary.getBoundingClientRect();
  const wasFixed=bar.classList.contains('fixedPlayerBar');
  if(wasFixed){
    bar.classList.remove('fixedPlayerBar');
    bar.style.left='';bar.style.width='';bar.style.top='';
  }
  const barH=Math.ceil(bar.getBoundingClientRect().height||bar.offsetHeight||44);
  const shouldFix=slotRect.top<=top && (window.matchMedia('(min-width:761px)').matches||boundaryRect.bottom>top+barH+6);
  if(shouldFix){
    slot.style.setProperty('height',barH+'px','important');
    bar.classList.add('fixedPlayerBar');
    const r=slot.getBoundingClientRect();
    bar.style.left=Math.round(r.left)+'px';
    bar.style.width=Math.round(r.width)+'px';
    bar.style.top=top+'px';
    bar.style.setProperty('--desktop-nav-top',top+'px');bar.style.setProperty('--desktop-nav-left',Math.round(r.left)+'px');bar.style.setProperty('--desktop-nav-width',Math.round(r.width)+'px');
  }else{
    clearPlayerFixed(bar,slot);
  }
}
function syncPlayerStickyBars(){
  if(PLAYER_STICKY_RAF){cancelAnimationFrame(PLAYER_STICKY_RAF);PLAYER_STICKY_RAF=0}
  PLAYER_STICKY_RAF=requestAnimationFrame(()=>{
    PLAYER_STICKY_RAF=0;
    const mobile=window.matchMedia&&window.matchMedia('(max-width:760px)').matches;
    const player=ME&&ME.role!=='ADMIN';
    const detail=q('competitionDetail');
    const top=getPlayerStickyTop();
    const mobileSlot=document.querySelector('.playerMobileDashboard .playerDrawStickySlot');
    const mobileBar=document.querySelector('.playerMobileDashboard .playerUnifiedNav');
    const mobileBoundary=document.querySelector('.playerMobileDashboard');
    const desktopSlot=document.querySelector('.playerDesktopDashboardV56 .playerDesktopStickySlot');
    const desktopBar=document.querySelector('.playerDesktopDashboardV56 .playerDesktopUnifiedNav');
    const desktopBoundary=document.querySelector('.playerDesktopDashboardV56');
    if(!player||!detail||detail.classList.contains('hidden')||q('tab-competitions')?.classList.contains('hidden')){
      clearPlayerFixed(mobileBar,mobileSlot);clearPlayerFixed(desktopBar,desktopSlot);return;
    }
    if(mobile){
      clearPlayerFixed(desktopBar,desktopSlot);
      syncOnePlayerBar(mobileSlot,mobileBar,mobileBoundary);
    }else{
      clearPlayerFixed(mobileBar,mobileSlot);
      syncOnePlayerBar(desktopSlot,desktopBar,desktopBoundary);
    }
  });
}
window.addEventListener('scroll',syncPlayerStickyBars,{passive:true});
window.addEventListener('resize',()=>{clearTimeout(window.__playerStickyResize);window.__playerStickyResize=setTimeout(()=>{syncPlayerStickyBars();fitPlayerMobileFullMaps()},60)},{passive:true});

function bindAuthButtons(){
  const pairs=[['clearSessionBtn',clearSession],['regBtn',registerPlayer],['setupAdminBtn',setupAdmin],['pushBtn',enablePush],['logoutBtn',logout]];
  for(const [id,fn] of pairs){const el=q(id);if(el&&!el.dataset.bound){el.dataset.bound='1';el.onclick=null;el.addEventListener('click',ev=>{ev.preventDefault();ev.stopPropagation();fn(ev);});}}
  const form=q('loginForm');if(form&&!form.dataset.bound){form.dataset.bound='1';form.addEventListener('submit',ev=>{ev.preventDefault();login()})}
}

function scrollAppBottom(){window.scrollTo({top:document.documentElement.scrollHeight,behavior:'smooth'})}
Object.assign(window,{boot,login,registerPlayer,setupAdmin,logout,showTab,loadPlayerHistory,openHistoryCompetition,openCompetitionAttention,judgeCancelPending,saveGeneralRules,saveDisabledStands,closePlayerCompetition,showAdminZone,loadCompetitions,createCompetition,openCompetitionPanel,openCompetitionEdit,deleteCompetition,joinComp,leaveComp,openCompetition,saveCompetition,drawRound,publishDraw,resetDraw,saveResults,generateResults,generateResultsAll,clearResults,addWeightItem,deleteWeightItem,notifyResults,readNotif,confirmAllNotifications,deleteAllNotifications,decideLeaveRequest,loadNotifications,loadPlayers,editPlayerName,deletePlayer,deleteAllAdminPlayers,saveMyProfile,setPlayerCompetitionFilter,setPlayerCompetitionMonth,confirmPlayerPresence,enablePush,sendPushTest,resetPush,clearSession,importZawodyPro,addManualPlayer,setEntryStatus,toggleEntryConfirm,setupStructureAuto,autoFillBanksFromRoster,updateStructurePreview,sectorCardsChanged,resetSectorLayout,scrollAppTop,scrollAppBottom,showPlayerDraw,showPlayerResults,showPlayerMobilePanel,setPlayerDrawView,openPlayerNotifications,fitPlayerMobileFullMaps,togglePlayerSectorAccordion,toggleFinalClub,generatePhotoResultSheetPdf,startPhotoResultImport,choosePhotoResultImport,closePhotoImportSource,closePhotoImportBusy,closePhotoImportReview,commitPhotoResultImport,generateDrawPdf,generateResultsPdfV33,generateStartListPdf});
function hideBootGuard(){const g=q('bootGuard');if(g)g.classList.add('hidden');try{sessionStorage.removeItem('lowcy_update_retry_142');sessionStorage.removeItem('lowcy_update_retry_141');sessionStorage.removeItem('lowcy_update_retry_140');sessionStorage.removeItem('lowcy_update_retry_139');sessionStorage.removeItem('lowcy_update_retry_138');sessionStorage.removeItem('lowcy_update_retry_102')}catch(_){}}
let BOOT_RUNNING=false;
function startBoot(){if(BOOT_RUNNING)return;BOOT_RUNNING=true;window.__LOWCY_JS_STARTED=true;try{syncStickyNavOffset();bindAuthButtons()}catch(e){console.error(e)}const guard=q('bootGuard');if(guard){guard.classList.remove('hidden');const text=guard.querySelector('span');if(text)text.textContent='Łączę z aplikacją…';q('bootRetry')?.classList.add('hidden')}boot().then(()=>{window.__LOWCY_BOOT_OK_142=1;for(const script of document.querySelectorAll('script[src*="/app.js"]')){const version=new URL(script.src,location.href).searchParams.get('v');if(version)window['__LOWCY_BOOT_OK_'+version]=1}hideBootGuard()}).catch(e=>{console.error('BOOT_FATAL',e);if(guard){guard.classList.remove('hidden');const text=guard.querySelector('span');if(text)text.textContent=e.message||'Nie udało się połączyć.';q('bootRetry')?.classList.remove('hidden')}}).finally(()=>{BOOT_RUNNING=false})}
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',startBoot);else startBoot();

let JUDGE_VIEW='competitions',JUDGE_ROUND=1,JUDGE_COMPETITIONS=[],JUDGE_MANAGEMENT=null;
function mountJudgeShell(){
  document.body.classList.add('judgeTheme');document.body.classList.remove('playerTheme','authMode');
  stopAchievements();stopPlayerResultPolling();CURRENT_DETAIL=null;
  q('competitionDetail').innerHTML='';
  let shell=q('judgeShell');if(!shell){shell=document.createElement('section');shell.id='judgeShell';q('app').appendChild(shell)}
  shell.innerHTML='<nav class="judgeMenu" aria-label="Menu sędziego"><button type="button" onclick="judgeNavigate(\'competitions\')">📅<span>Zawody</span></button><button type="button" id="judge-entry" onclick="judgeNavigate(\'entry\')">⚖️<span>Wpisz wyniki</span></button><button type="button" id="judge-results" onclick="judgeNavigate(\'results\')">🏆<span>Wyniki</span></button></nav><div id="judgeWork"></div>';
  q('who').textContent=ME.first_name+' '+ME.last_name;q('role').textContent='Sędzia wagowy';JUDGE_VIEW='competitions';
}
async function judgeLoadCompetitions(){
  if(!navigator.onLine){JUDGE_COMPETITIONS=judgeCachedCompetitions();if(!JUDGE_COMPETITIONS.length)msg('Brak połączenia i brak zapisanej listy zawodów. Otwórz zawody raz z internetem przed startem.','bad');renderJudgeWork();return}
  try{const d=await api('/api/competitions');JUDGE_COMPETITIONS=d.competitions||[];judgeCacheCompetitions(JUDGE_COMPETITIONS)}
  catch(e){JUDGE_COMPETITIONS=judgeCachedCompetitions();if(!JUDGE_COMPETITIONS.length)msg('Brak połączenia i brak zapisanej listy zawodów.','bad')}
  renderJudgeWork();
}
async function judgeOpenCompetition(id){
  if(!navigator.onLine){CURRENT_DETAIL=judgeCachedDetail(id);if(!CURRENT_DETAIL){msg('Brak zapisanych danych tych zawodów. Otwórz je raz z internetem przed startem.','bad');return false}}
  else try{CURRENT_DETAIL=await api('/api/competitions/'+id);judgeCacheDetail(CURRENT_DETAIL)}
  catch(e){CURRENT_DETAIL=judgeCachedDetail(id);if(!CURRENT_DETAIL){msg('Nie udało się pobrać ani znaleźć zapisanych danych tych zawodów.','bad');return false}}
  JUDGE_VIEW='entry';JUDGE_ROUND=1;renderJudgeWork();recordAppNavigation();scrollAppTop();if(navigator.onLine)flushJudgeQueue(true).catch(()=>{});return true;
}
async function judgeNavigate(view){
  if(view!=='competitions'&&!CURRENT_DETAIL)return;
  if(view==='competitions'){JUDGE_VIEW=view;await judgeLoadCompetitions();recordAppNavigation();scrollAppTop();return}
  const id=Number(CURRENT_DETAIL.competition.id);
  if(!navigator.onLine){const cached=judgeCachedDetail(id);if(cached)CURRENT_DETAIL=cached;else{msg('Brak zapisanych danych zawodów.','bad');return}}
  else try{CURRENT_DETAIL=await api('/api/competitions/'+id);judgeCacheDetail(CURRENT_DETAIL)}
  catch(e){const cached=judgeCachedDetail(id);if(cached)CURRENT_DETAIL=cached;else{msg('Brak połączenia i brak zapisanych danych zawodów.','bad');return}}
  JUDGE_VIEW=view;renderJudgeWork();recordAppNavigation();scrollAppTop();
}
function judgeChooseRound(round){JUDGE_ROUND=Number(round)===2?2:1;renderJudgeWork();recordAppNavigation()}
function renderJudgeWork(){
  const box=q('judgeWork');if(!box)return;
  q('judge-entry').disabled=!CURRENT_DETAIL;q('judge-results').disabled=!CURRENT_DETAIL;
  document.querySelectorAll('.judgeMenu button').forEach((b,i)=>{const active=['competitions','entry','results'][i]===JUDGE_VIEW;b.classList.toggle('active',active);b.setAttribute('aria-current',active?'page':'false')});
  if(JUDGE_VIEW==='competitions'){
    box.innerHTML='<h2>Wybierz zawody</h2><p>Wybierz zawody, w których ważysz ryby.</p>'+(JUDGE_COMPETITIONS.length?'<div class="judgeCompetitionGrid">'+JUDGE_COMPETITIONS.map(c=>'<button type="button" class="judgeCompetitionCard" onclick="judgeOpenCompetition('+Number(c.id)+')"><strong>'+esc(c.title)+'</strong><span>📅 '+fmtDate(c.competition_date)+'</span><span>📍 '+esc(c.fishery||'')+'</span><b>Otwórz →</b></button>').join('')+'</div>':'<div class="card">Nie masz jeszcze przypisanych zawodów. Administrator nada Ci dostęp.</div>');return;
  }
  const d=CURRENT_DETAIL,c=d.competition;
  const heading='<div class="judgeEventHeading"><h2>'+esc(c.title)+'</h2><span>'+fmtDate(c.competition_date)+' · '+esc(c.fishery||'')+'</span></div>';
  if(JUDGE_VIEW==='entry')box.innerHTML=heading+judgeQueueStatus()+'<div class="judgeRoundTabs"><button type="button" class="judgeT1 '+(JUDGE_ROUND===1?'active':'')+'" aria-pressed="'+(JUDGE_ROUND===1)+'" onclick="judgeChooseRound(1)">Tura 1</button><button type="button" class="judgeT2 '+(JUDGE_ROUND===2?'active':'')+'" aria-pressed="'+(JUDGE_ROUND===2)+'" onclick="judgeChooseRound(2)">Tura 2</button></div><div class="card judgeEntryRound'+JUDGE_ROUND+'"><h2>Wpisz wagę — Tura '+JUDGE_ROUND+'</h2><p>Wagi podawaj w gramach. Wpisz wagę i naciśnij Enter lub dotknij poza polem — zapis i przeliczenie są automatyczne. Błędny wpis usuniesz krzyżykiem.</p>'+renderResultForm(d,JUDGE_ROUND)+'</div>';
  else box.innerHTML=heading+'<button type="button" class="secondary" onclick="judgeNavigate(\'results\')">↻ Odśwież wyniki</button>'+renderSectorResultsBoard(d)+'<div class="card"><h2>Klasyfikacja T1</h2>'+renderClassTable(d.classification.round1)+'<h2>Klasyfikacja T2</h2>'+renderClassTable(d.classification.round2)+'<h2>Klasyfikacja generalna</h2>'+renderGeneralTable(d.classification.general)+'</div>';
}
async function loadJudgeManagement(){
  if(ME?.role!=='ADMIN')return;
  if(!q('adminQuickActions')){const bar=document.createElement('div');bar.id='adminQuickActions';bar.innerHTML='<button type="button" aria-controls="adminCreate" aria-expanded="false" onclick="toggleAdminQuickPanel(\'adminCreate\',this)"><span class="adminQuickIcon" aria-hidden="true">＋</span><span>Robimy zawody</span></button><button type="button" class="secondary" aria-controls="judgeManagement" aria-expanded="false" onclick="toggleAdminQuickPanel(\'judgeManagement\',this)"><span class="adminQuickIcon" aria-hidden="true">⚖️</span><span>Sędziowie wagowi</span></button>';q('adminCreate').before(bar)}
  let root=q('judgeManagement');if(!root){root=document.createElement('details');root.id='judgeManagement';root.className='card';root.innerHTML='<summary>⚖️ Sędziowie wagowi</summary><div id="judgeManagementBody"></div>';q('adminCreate').before(root);root.addEventListener('toggle',()=>{if(root.open)refreshJudgeManagement()})}
}
async function refreshJudgeManagement(){
  try{JUDGE_MANAGEMENT=await api('/api/admin/judges');renderJudgeManagement()}catch(e){q('judgeManagementBody').textContent=e.message}
}
function judgeAssignmentChoices(selected){const ids=new Set((selected||[]).map(Number));return JUDGE_MANAGEMENT.competitions.map(c=>'<label class="judgeAssignment"><input type="checkbox" name="competitionIds" value="'+Number(c.id)+'" '+(ids.has(Number(c.id))?'checked':'')+'><span>'+esc(c.title)+' · '+fmtDate(c.competition_date)+'</span></label>').join('')||'<p>Najpierw utwórz zawody. Konto może na razie pozostać bez przypisania.</p>'}
function judgeAccountFields(j){return '<div class="grid"><label>Imię<input name="firstName" required value="'+esc(j.first_name||'')+'" autocomplete="off"></label><label>Nazwisko<input name="lastName" required value="'+esc(j.last_name||'')+'" autocomplete="off"></label><label>Telefon — login<input name="phone" type="tel" required value="'+esc(j.phone||'')+'" autocomplete="off"></label><label>'+(!j.id?'Hasło (minimum 8 znaków)':'Nowe hasło (zostaw puste, aby zachować)')+'<input name="password" type="password" minlength="8" maxlength="128" '+(!j.id?'required':'')+' autocomplete="new-password"></label></div><h4>Przypisane zawody</h4><div class="judgeAssignments">'+judgeAssignmentChoices(j.competition_ids)+'</div>'+(j.id?'<label class="judgeAssignment"><input type="checkbox" name="enabled" '+(j.judge_enabled?'checked':'')+'> Konto aktywne</label>':'')}
function renderJudgeManagement(){
  const d=JUDGE_MANAGEMENT;
  q('judgeManagementBody').innerHTML='<p>Sędzia loguje się telefonem i hasłem. Widzi tylko zaznaczone zawody, wpisuje wagi i przegląda wyniki.</p><details class="judgeAccountEditor"><summary>＋ Utwórz konto sędziego</summary><form onsubmit="saveJudgeAccount(event,0)">'+judgeAccountFields({})+'<button type="submit">Utwórz konto sędziego</button></form></details><h3>Konta sędziów ('+d.judges.length+')</h3>'+d.judges.map(j=>'<details class="judgeAccountEditor"><summary>'+esc(j.first_name+' '+j.last_name)+' · '+(j.judge_enabled?'Aktywne':'Wyłączone')+'</summary><form onsubmit="saveJudgeAccount(event,'+Number(j.id)+')">'+judgeAccountFields(j)+'<button type="submit">Zapisz konto i przypisania</button></form></details>').join('');
}
async function saveJudgeAccount(ev,id){
  ev.preventDefault();const form=ev.target,button=form.querySelector('button[type="submit"]');if(button.disabled)return;button.disabled=true;
  const f=new FormData(form),body={firstName:f.get('firstName'),lastName:f.get('lastName'),phone:f.get('phone'),password:f.get('password'),enabled:!id||f.get('enabled')==='on',competitionIds:f.getAll('competitionIds').map(Number)};
  try{await api('/api/admin/judges'+(id?'/'+id:''),{method:id?'PUT':'POST',body:JSON.stringify(body)});msg(id?'Zapisano konto i przypisane zawody':'Utworzono konto sędziego. Może zalogować się podanym telefonem i hasłem.');await refreshJudgeManagement()}
  catch(e){msg(e.message,'bad');button.disabled=false}
}

function toggleAdminQuickPanel(id,button){
  const panel=q(id);if(!panel)return;
  const willOpen=!panel.open,otherId=id==='adminCreate'?'judgeManagement':'adminCreate',other=q(otherId);
  if(other)other.open=false;
  panel.open=willOpen;
  q('adminQuickActions')?.querySelectorAll('[aria-controls]').forEach(btn=>btn.setAttribute('aria-expanded',String(willOpen&&btn.getAttribute('aria-controls')===id)));
  recordAppNavigation();
}

// Account switching remembers independently authenticated sessions on this device.
function savedAccountSessions(){try{return JSON.parse(STORE.get('lowcy_account_sessions')||'{}')}catch(_){return {}}}
function rememberActiveAccount(){if(!ME||!['ADMIN','PLAYER'].includes(ME.role))return;const accounts=savedAccountSessions();accounts[ME.role]={id:ME.id,token:TOKEN};STORE.set('lowcy_account_sessions',JSON.stringify(accounts))}
function mountAccountSwitch(){q('accountSwitch')?.remove();if(!ME||!['ADMIN','PLAYER'].includes(ME.role))return;rememberActiveAccount();const button=document.createElement('button');button.id='accountSwitch';button.type='button';button.className='secondary';button.textContent=ME.role==='ADMIN'?'⇄ Na zawodnika':'⇄ Na admina';button.onclick=quickSwitchAccount;document.querySelector('.compactUserBar .adminbar')?.appendChild(button)}
async function checkAccountSession(token){const controller=new AbortController(),timer=setTimeout(()=>controller.abort(),30000);try{const response=await fetch('/api/me',{cache:'no-store',signal:controller.signal,headers:{Authorization:'Bearer '+token}});const data=await response.json();if(!response.ok||!data.user){const e=Error('Sesja drugiego konta wygasła. Zaloguj je ponownie.');e.status=response.status;throw e}return data.user}finally{clearTimeout(timer)}}
async function activateAccount(token,user){if(!user||!['ADMIN','PLAYER'].includes(user.role)||user.role===ME.role)throw Error('Wybierz konto '+(ME.role==='ADMIN'?'zawodnika':'administratora')+'.');rememberActiveAccount();const accounts=savedAccountSessions();accounts[user.role]={id:user.id,token};STORE.set('lowcy_account_sessions',JSON.stringify(accounts));stopAchievements();stopPlayerResultPolling();try{await disablePushSubscription(false)}catch(_){}STORE.set('carp_token',token);location.reload()}
async function quickSwitchAccount(){const button=q('accountSwitch');if(button.disabled)return;const role=ME.role==='ADMIN'?'PLAYER':'ADMIN',saved=savedAccountSessions()[role];if(!saved?.token){showAccountLink();return}button.disabled=true;try{const user=await checkAccountSession(saved.token);if(user.role!==role||String(user.id)!==String(saved.id))throw Object.assign(Error('Zaloguj drugie konto ponownie.'),{status:401});await activateAccount(saved.token,user)}catch(e){if(e.status===401||e.status===403){const accounts=savedAccountSessions();delete accounts[role];STORE.set('lowcy_account_sessions',JSON.stringify(accounts));showAccountLink()}else msg(e.name==='AbortError'?'Brak połączenia. Konto nie zostało zmienione.':e.message,'bad');button.disabled=false}}
function showAccountLink(){q('accountLinkDialog')?.remove();const dialog=document.createElement('dialog');dialog.id='accountLinkDialog';dialog.innerHTML='<form id="accountLinkForm"><h3>Zaloguj konto '+(ME.role==='ADMIN'?'zawodnika':'administratora')+'</h3><p>Jednorazowo na tym urządzeniu. Kolejne przełączenia jednym kliknięciem. „Wyloguj” zapomni oba konta.</p><label>Telefon<input name="phone" type="tel" autocomplete="username" required></label><label>Hasło<input name="password" type="password" autocomplete="current-password" required></label><p id="accountLinkError" role="alert"></p><div class="row"><button type="submit">Zaloguj i przełącz</button><button type="button" class="secondary" onclick="this.closest(\'dialog\').close()">Anuluj</button></div></form>';document.body.appendChild(dialog);dialog.addEventListener('close',()=>dialog.remove());q('accountLinkForm').onsubmit=linkAccountSubmit;dialog.showModal()}
async function linkAccountSubmit(event){event.preventDefault();const form=event.target,button=form.querySelector('[type=submit]');button.disabled=true;q('accountLinkError').textContent='';try{const fields=new FormData(form);const d=await api('/api/login',{method:'POST',body:JSON.stringify({phone:fields.get('phone'),password:fields.get('password')})});const user=await checkAccountSession(d.token);await activateAccount(d.token,user)}catch(e){q('accountLinkError').textContent=e.message;button.disabled=false}}

function renderCompetitionModeBar(c){const closed=c.status==='CLOSED'||c.signup_open===false;return '<div class="competitionModeBar"><strong>'+statusName(c.status)+'</strong>'+(c.status==='PRIVATE'?'<button type="button" class="'+(closed?'':'warn')+'" onclick="setCompetitionMode('+c.id+',\'PRIVATE\',this,'+(closed?'true':'false')+')">'+(closed?'Wznów prywatne zapisy':'Zakończ prywatne zapisy')+'</button>':c.status==='TEST'?'<button onclick="setCompetitionMode('+c.id+',\'OPEN\',this)">Otwórz zawody dla wszystkich</button>':closed?'<button onclick="setCompetitionMode('+c.id+',\'OPEN\',this)">Wznów zapisy</button>':'<button class="warn" onclick="setCompetitionMode('+c.id+',\'CLOSED\',this)">Zakończ zapisy</button>')+'</div>'}
async function setCompetitionMode(id,status,button,signupOpen){if(status==='OPEN'&&!await appConfirmLegacy('Udostępnić zawody i otworzyć zapisy dla wszystkich?'))return;button.disabled=true;try{await api('/api/competitions/'+id+'/mode',{method:'POST',body:JSON.stringify({status,signupOpen})});await loadCompetitions();await refreshCompetitionKeepScroll(id);msg(status==='PRIVATE'?(signupOpen?'Prywatne zapisy wznowione':'Prywatne zapisy zakończone — zawody nadal tylko dla zaproszonych'):status==='OPEN'?'Zapisy otwarte':'Zapisy zakończone — lista zawodników zachowana')}catch(e){msg(e.message,'bad');button.disabled=false}}
