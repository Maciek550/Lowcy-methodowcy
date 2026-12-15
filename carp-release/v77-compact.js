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
  const bf=document.querySelector('.home-layout [data-action="bigfish"]');
  const st=document.querySelector('.home-layout [data-action="sturgeon"]');
  if(!bf||!st||bf.parentElement!==st.parentElement)return;
  const row=bf.parentElement;
  if(row.querySelectorAll(':scope > button:not(.v77-spinka)').length!==4)return;
  row.classList.add('v77-tools');
  let tile=row.querySelector('.v77-spinka');
  if(!tile){
    tile=document.createElement('button');tile.type='button';tile.className='v77-spinka';
    const name=document.createElement('strong');name.textContent='SPINKA';
    const count=document.createElement('small');tile.append(name,count);
    tile.addEventListener('click',e=>{e.stopPropagation();v77SpinkaEditor()});
    st.after(tile);
  }
  tile.querySelector('small').textContent=v77SpinkaCount()+' szt.';
  tile.setAttribute('aria-label','Spinka – '+v77SpinkaCount()+' sztuk, dodaj lub popraw');
}
const v77RenderBase=render;
render=function(...args){const result=v77RenderBase.apply(this,args);v77HomeTools();return result};
v77HomeTools();
