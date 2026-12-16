from pathlib import Path
p=Path('public/app.js')
s=p.read_text()
start=s.index('async function v77SpinkaEditor(){')
end=s.index('\nfunction v77HomeTools(){',start)
editor=s[start:end]
old=r"""<label for="v77-spinka-count">Liczba spinek</label><div class="v77-spinka-stepper"><button type="button" data-v77-step="-1" aria-label="Odejmij jedną spinkę">−1</button><input id="v77-spinka-count" name="count" type="text" inputmode="numeric" pattern="[0-9]{1,5}" value="'+current+'" required><button type="button" data-v77-step="1" aria-label="Dodaj jedną spinkę">+1</button></div>"""
new=r"""<div class="v80-spinka-counter"><label for="v77-spinka-count">Liczba spinek</label><input id="v77-spinka-count" name="count" type="text" inputmode="numeric" pattern="[0-9]{1,5}" value="'+current+'" required></div><div class="v80-spinka-actions"><button type="button" data-v77-step="-1" aria-label="Odejmij jedną spinkę">−1</button><button type="button" data-v77-step="1" aria-label="Dodaj jedną spinkę">+1</button></div>"""
assert editor.count(old)==1
s=s[:start]+editor.replace(old,new,1)+s[end:]
assert s.count("const VERSION='79'")==1
p.write_text(s.replace("const VERSION='79'","const VERSION='80'",1))
with Path('public/style.css').open('a') as f:
    f.write(r"""

/* V80: put the count above two distinct, glove-friendly controls. */
.v80-spinka-counter { margin: 8px 0 12px; text-align:center; }
.v80-spinka-counter label { display:block; margin:0 0 4px; font-weight:700; font-size:13px; }
.v80-spinka-counter input {
  display:block; box-sizing:border-box; width:min(100%, 12rem); margin:0 auto;
  min-height:58px; padding:2px 6px; text-align:center; color:var(--gold,#e6c27a);
  font-size:38px; line-height:1.2; font-weight:800; font-variant-numeric:tabular-nums;
}
.v80-spinka-actions { display:grid; grid-template-columns:minmax(56px,1fr) minmax(0,2.4fr); gap:8px; align-items:center; }
.v80-spinka-actions button { min-width:0; font-weight:800; }
.v80-spinka-actions [data-v77-step="-1"] { min-height:52px; font-size:21px; }
.v80-spinka-actions [data-v77-step="1"] {
  min-height:66px; font-size:34px; background:#e6c27a; color:#15201c; border-color:#e6c27a;
}
.v80-spinka-actions button:disabled { opacity:.48; }
.v80-spinka-counter input:focus-visible,.v80-spinka-actions button:focus-visible { outline:2px solid #fff; outline-offset:2px; }
""")
for name in ['index.html','sw.js']:
    p=Path('public')/name
    s=p.read_text()
    assert '?v=79' in s
    p.write_text(s.replace('V79','V80').replace('?v=79','?v=80').replace('carp-minutnik-79','carp-minutnik-80'))
