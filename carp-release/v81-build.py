from pathlib import Path
p=Path('public/app.js')
s=p.read_text()
a=s.index('function editSturgeon(){')
b=s.index('\nfunction editBigFish(){',a)
assert 'Liczba nowych sztuk' in s[a:b] and 'v54-sturgeon-tools' in s[a:b]
new=r"""function editSturgeon(){
  if(!state||!user||user.mustChange||locked)return;
  v51Refresh();
  const owner=user.name,session=state;
  const getRows=()=>releasedSturgeon().slice().sort((a,b)=>b.at-a.at);
  const rows=getRows(), original=rows.length, max=original+100;
  const savedUnit=sturgeonUnitGrams();
  let intended=original;
  const key=list=>list.map(x=>[x.id,x.weight]);
  const recent=key(rows);
  const html='<div class="v80-spinka-counter v81-sturgeon-counter"><span>Asiotry</span><output id="sturgeonSavedCount" aria-live="polite">'+original+' szt.</output><small id="sturgeonSavedWeight">'+kgLabel(netWeight(rows))+' łącznie</small></div>'+
    '<div class="v80-spinka-actions"><button type="button" data-v77-step="-1" data-sturgeon-step="-1" aria-label="Odejmij jednego Asiotra">−1</button><button type="button" data-v77-step="1" data-sturgeon-step="1" aria-label="Dodaj jednego Asiotra">+1</button></div>'+
    '<details class="v81-sturgeon-opts"><summary>Waga sztuki, historia i reset</summary><label for="v81SturgeonUnit">Szacowana waga jednej sztuki (kg)</label><input id="v81SturgeonUnit" name="kg" type="number" inputmode="decimal" min="0.001" max="100" step="0.001" value="'+(savedUnit/1000)+'" required>'+
    '<small>Waga dotyczy nowych ryb. Odjęcie cofa ostatnią zapisaną sztukę z jej rzeczywistą zapisaną wagą.</small>'+
    '<div class="v54-sturgeon-tools"><button type="button" data-action="v54sthistory">Historia i korekta</button><button type="button" class="danger" data-action="v54streset" '+(original?'':'disabled')+'>RESET ASIOTRÓW</button></div></details>';
  modal('Asiotry',html,f=>{
    if(user?.name!==owner||state!==session||user.mustChange||locked)throw Error('Konto lub stan ekranu się zmienił.');
    const kg=Number(f.get('kg')),grams=Math.round(kg*1000);
    if(!Number.isFinite(kg)||grams<1||grams>100000)throw Error('Sprawdź wagę jednej sztuki.');
    v51Refresh();
    if(!v51Equal(recent,key(getRows()))||sturgeonUnitGrams()!==savedUnit)throw Error('Licznik się zmienił. Zamknij panel i otwórz go ponownie.');
    state.settings.sturgeonGrams=grams;
    if(intended<original){
      v54ArchiveSturgeon(rows.slice(0,original-intended).map(x=>x.id),'undo');
      return;
    }
    for(let i=original;i<intended;i++){const at=Date.now();state.catches.unshift({id:uid(),at,rod:'Asiotr – wypuszczony',caught:true,weight:grams,bait:'',species:'sturgeon',releasedAt:at})}
    save();
  });
  const form=$('#modalForm'),unit=form.elements.kg,opts=form.querySelector('details');
  const count=form.querySelector('#sturgeonSavedCount'),weight=form.querySelector('#sturgeonSavedWeight');
  const minus=form.querySelector('[data-sturgeon-step="-1"]'),plus=form.querySelector('[data-sturgeon-step="1"]');
  const submit=form.querySelector('[type=submit]');
  const draw=()=>{
    count.textContent=intended+' szt.';
    const dg=Math.round(Number(unit.value)*1000);
    const grams=Number.isInteger(dg)&&dg>=1&&dg<=100000?dg:savedUnit;
    const kept=rows.slice(Math.max(0,original-intended));
    weight.textContent=kgLabel(netWeight(kept)+Math.max(0,intended-original)*grams)+' łącznie';
    minus.disabled=intended===0;
    plus.disabled=intended===max;
    submit.disabled=intended===original&&grams===savedUnit;
    submit.textContent='Zapisz';
  };
  for(const button of [minus,plus])button.addEventListener('click',e=>{
    e.stopPropagation();
    intended=Math.min(max,Math.max(0,intended+Number(button.dataset.sturgeonStep)));
    draw();
  });
  unit.addEventListener('input',draw);
  unit.addEventListener('invalid',()=>{opts.open=true});
  draw();
}
"""
s=s[:a]+new+s[b:]
assert s.count("const VERSION='80'")==1
p.write_text(s.replace("const VERSION='80'","const VERSION='81'",1))
with Path('public/style.css').open('a') as f:
    f.write(r"""

/* V81: the same plus/minus positions for Asiotry, with live weight below the count. */
.v81-sturgeon-counter span { display:block; font-size:13px; font-weight:700; }
.v81-sturgeon-counter output {
  display:block; color:var(--gold,#e6c27a); font-size:38px; line-height:1.2;
  font-weight:800; font-variant-numeric:tabular-nums;
}
.v81-sturgeon-counter small { display:block; margin-top:4px; opacity:.9; }
.v81-sturgeon-opts { margin-top:12px; }
.v81-sturgeon-opts summary { cursor:pointer; padding:6px 0; }
.v81-sturgeon-opts label { display:block; margin-top:5px; }
.v81-sturgeon-opts small { display:block; margin:4px 0 6px; }
""")
for name in ['index.html','sw.js']:
    p=Path('public')/name
    s=p.read_text()
    assert '?v=80' in s
    p.write_text(s.replace('V80','V81').replace('?v=80','?v=81').replace('carp-minutnik-80','carp-minutnik-81'))
