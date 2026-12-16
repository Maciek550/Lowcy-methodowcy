from pathlib import Path

app = Path("public/app.js")
code = app.read_text()
old_version = "const VERSION='77'"
old_button = '<button type="button" class="danger" id="v57ResetAll">'
new_button = '<button type="button" class="danger" id="v78ResetCatch">ZERUJ cały połów!</button><details class="v78-new-event"><summary>Opcje nowych zawodów</summary><button type="button" class="danger" id="v57ResetAll">'
old_end = 'Nowe zawody — wyzeruj wszystko</button><details>'
new_end = 'Nowe zawody — wyzeruj wszystko</button></details><details>'
old_handler = "  $('#v57ResetAll').onclick="
new_handler = "  $('#v78ResetCatch').onclick=v78ConfirmCatchReset;\n" + old_handler
for old, new in [(old_version, "const VERSION='78'"), (old_button, new_button), (old_end,new_end), (old_handler,new_handler)]:
    assert code.count(old) == 1, old
    code = code.replace(old,new,1)
app.write_text(code + r"""

/* V78: reset only the current catch; leave timing and competition state intact. */
async function v78ConfirmCatchReset(){
  if(!state||!user||user.mustChange||locked)return;
  v51Refresh();
  const account=user.name, session=state;
  const isCaught=c=>c.caught??Number(c.weight)>0;
  const catches=v51Copy(state.catches.filter(isCaught)), bf=v51Copy(bigFishEntries());
  if(!catches.length&&!bf.length){toast('Bieżący połów jest już pusty.');return}
  const total=overallWeight();
  $('#modal').close();
  try{
    if(!await carpConfirm('Wyzerować cały połów?',
        'Wyzerujesz trzy siatki, BF i Asiotry. Obecny połów zapisze się w historii. Spinki i minutniki pozostaną bez zmian.',
        'Zeruj połów'))return;
    if(state!==session||user?.name!==account||user.mustChange||locked)return;
    v51Refresh();
    if(!v51Equal(catches,state.catches.filter(isCaught))||!v51Equal(bf,bigFishEntries())){
      toast('Połów się zmienił. Sprawdź wagę i potwierdź ponownie.');
      return;
    }
    const previous=state.v57Competition;
    const label=previous?.name ? previous.name+' · wyzerowanie połowu' : 'Wyzerowanie połowu';
    const entry={id:uid(),archivedAt:Date.now(),competition:{...previous,name:label},
      total,catches,bf,sturgeonArchive:[],history:[],timers:[]};
    state.archivedCompetitionsV57=[...(state.archivedCompetitionsV57||[]),entry];
    state.catches=state.catches.filter(c=>!isCaught(c));
    state.settings.bigFishEntries=[];
    state.settings.bigFishGrams=0;
    save();render();updateHeaderWeight();
    if(!document.documentElement.classList.contains('v52-unsaved'))toast('Połów wyzerowany. Poprzedni wynik jest w historii.');
  }finally{document.querySelector('.header-net-sum:not([hidden])')?.focus()}
}
""")
for name in ['index.html','sw.js']:
    p=Path('public')/name
    s=p.read_text()
    assert '?v=77' in s
    p.write_text(s.replace('V77','V78').replace('?v=77','?v=78').replace('carp-minutnik-77','carp-minutnik-78'))
