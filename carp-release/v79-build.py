from pathlib import Path
p=Path('public/app.js')
s=p.read_text()
begin=s.index('async function v77SpinkaEditor(){')
end=s.index('\nfunction v77HomeTools(){',begin)
editor=s[begin:end]
old_ui='<div class="v77-spinka-current"><small>UTRACONE RYBY</small><strong>\'+current+\' szt.</strong></div><p>Spinki nie zwiększają wagi ani liczby złowionych ryb.</p><label for="v77-spinka-count">Liczba spinek po zmianie</label>'
new_ui='<label for="v77-spinka-count">Liczba spinek</label>'
old_input='type="number" inputmode="numeric" min="0" max="99999" step="1" value="\'+Math.min(99999,current+1)+\'"'
new_input='type="text" inputmode="numeric" pattern="[0-9]{1,5}" value="\'+current+\'"'
for old,new in [(old_ui,new_ui),(old_input,new_input)]:
    assert editor.count(old)==1,old
    editor=editor.replace(old,new,1)
old_step="""  form.querySelectorAll('[data-v77-step]').forEach(b=>b.addEventListener('click',e=>{
    e.stopPropagation();
    input.value=String(Math.max(0,Math.min(99999,(Number(input.value)||0)+Number(b.dataset.v77Step))));
  }));"""
new_step="""  const buttons=[...form.querySelectorAll('[data-v77-step]')];
  const value=()=>/^[0-9]{1,5}$/.test(input.value)?Number(input.value):null;
  const refresh=()=>{
    const n=value();
    buttons[0].disabled=n===null||n===0;
    buttons[1].disabled=n===null||n===99999;
  };
  buttons.forEach(b=>b.addEventListener('click',e=>{
    e.stopPropagation();
    const n=value();
    if(n===null)return;
    const next=n+Number(b.dataset.v77Step);
    if(next<0||next>99999)return;
    input.value=String(next);
    refresh();
  }));
  input.addEventListener('input',refresh);
  refresh();"""
assert editor.count(old_step)==1
editor=editor.replace(old_step,new_step,1)
s=s[:begin]+editor+s[end:]
assert s.count("const VERSION='78'")==1
p.write_text(s.replace("const VERSION='78'","const VERSION='79'",1))
for name in ['index.html','sw.js']:
    p=Path('public')/name
    s=p.read_text()
    assert '?v=78' in s
    p.write_text(s.replace('V78','V79').replace('?v=78','?v=79').replace('carp-minutnik-78','carp-minutnik-79'))
