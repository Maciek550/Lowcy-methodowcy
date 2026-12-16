/* V77: compact home action row and lost-fish counter. */
function v77SpinkaCount(){
  const n=Number(state?.settings?.spinkaCount);
  return Number.isSafeInteger(n)&&n>=0?n:0;
}
function v77SpinkaEditor(){
  if(!state||!user||user.mustChange||locked)return;
  const current=v77SpinkaCount();
  modal('Spinka','<div class="v77-spinka-current"><small>UTRACONE RYBY</small><strong>'+current+' szt.</strong></div><p>Spinki nie zwiększają wagi ani liczby złowionych ryb.</p><label for="v77-spinka-count">Liczba spinek po zmianie</label><div class="v77-spinka-stepper"><button type="button" data-v77-step="-1" aria-label="Odejmij jedną spinkę">−1</button><input id="v77-spinka-count" name="count" type="number" inputmode="numeric" min="0" max="99999" step="1" value="'+Math.min(99999,current+1)+'" required><button type="button" data-v77-step="1" aria-label="Dodaj jedną spinkę">+1</button></div>',f=>{
    const n=Number(f.get('count'));
    if(!Number.isSafeInteger(n)||n<0||n>99999)throw Error('Podaj poprawną liczbę spinek.');
    state.settings.spinkaCount=n;save();
  });
  const form=document.querySelector('#modalForm'),input=form.querySelector('#v77-spinka-count');
  form.querySelectorAll('[data-v77-step]').forEach(b=>b.addEventListener('click',e=>{
    e.stopPropagation();
    input.value=String(Math.max(0,Math.min(99999,(Number(input.value)||0)+Number(b.dataset.v77Step))));
  }));
  form.querySelector('[type=submit]').textContent='Zapisz';
}
function v77HomeTools(){
  const main=document.querySelector('main');
  if(!main||!main.querySelector('.net-tile'))return;
  const buttons=[...main.querySelectorAll('button')];
  const byTitle=(pattern)=>buttons.find(b=>pattern.test(b.querySelector('strong')?.textContent.trim()||''));
  const bf=byTitle(/^BF(?:\s|$)/i),st=byTitle(/^(?:JESIOTR|ASIOTR)(?:\s|$)/i),nb=byTitle(/^NIC NIE/i),kb=byTitle(/^KULKA/i);
  if(!bf||!st||!nb||!kb)return;
  const fishPanel=bf.parentElement;
  const row=nb.parentElement;
  if(st.parentElement!==fishPanel||kb.parentElement!==row)return;
  if(fishPanel!==row){
    if(fishPanel.parentElement!==row)return;
    row.insertBefore(bf,fishPanel);
    row.insertBefore(st,fishPanel);
    if(!fishPanel.children.length)fishPanel.remove();
  }
  row.classList.add('v77-tools');
  bf.classList.add('v77-bf');st.classList.add('v77-sturgeon');
  let tile=row.querySelector('.v77-spinka');
  if(!tile){
    tile=document.createElement('button');tile.type='button';tile.className='v77-spinka';
    const name=document.createElement('strong');name.textContent='SPINKA';
    const count=document.createElement('small');tile.append(name,count);
    tile.addEventListener('click',e=>{e.stopPropagation();v77SpinkaEditor()});
    st.after(tile);
  }
  const count=v77SpinkaCount()+' szt.';
  if(tile.querySelector('small').textContent!==count)tile.querySelector('small').textContent=count;
  const label='Spinka – '+v77SpinkaCount()+' sztuk, dodaj lub popraw';
  if(tile.getAttribute('aria-label')!==label)tile.setAttribute('aria-label',label);
}
const v77RenderBase=render;
render=function(...args){const result=v77RenderBase.apply(this,args);v77HomeTools();return result};
const v77Observer=new MutationObserver(v77HomeTools);
v77Observer.observe(document.querySelector('main')||document.body,{childList:true,subtree:true});
v77HomeTools();
