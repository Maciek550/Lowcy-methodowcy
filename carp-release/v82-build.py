from pathlib import Path

base = Path('public')
app = base / 'app.js'
s = app.read_text()
def replace(old, new):
    global s
    assert s.count(old) == 1, old[:100]
    s = s.replace(old, new, 1)
replace("const VERSION='81'", "const VERSION='82'")
replace("""return '<div class="home-layout">'+netCards()+'<div class="home-center">'+timerContent()+'</div></div>';""",
        """return '<div class="home-layout"><h2 class="v82-zone v82-zone-nets"><b aria-hidden="true">01</b>SIATKI</h2>'+netCards()+'<div class="home-center">'+timerContent()+'</div></div>';""")
replace('class="panel timer v38-timer" data-timer-id=', 'class="panel timer v38-timer" data-v82-slot="${i+1}" data-timer-id=')
a = s.index('      <span class="v38-watch-icon"')
b = s.index('\n', a)
s = s[:a]+'''      <span class="v38-watch-icon v82-slot" aria-label="Minutnik ${i+1}" title="${esc(t.name)}">${i+1}</span>'''+s[b:]
replace("""return '<div class="v49-actions">'+extraFishPanel()+galleryButton()+baitButton()+'</div>'+state.timers.map(v38TimerCard).join('')+""",
        """return '<h2 class="v82-zone v82-zone-quick"><b aria-hidden="true">02</b>SZYBKIE FUNKCJE</h2><div class="v49-actions">'+extraFishPanel()+galleryButton()+baitButton()+'</div><h2 class="v82-zone v82-zone-timers"><b aria-hidden="true">03</b>MINUTNIKI</h2>'+state.timers.map(v38TimerCard).join('')+""")
replace('ZA DYCHĘ 🎣</small>', 'ZA DYCHĘ</small>')
app.write_text(s)
for name, old, new in [
    ('index.html', ('?v=81', 'V81'), ('?v=82', 'V82')),
    ('sw.js', ('carp-minutnik-81', '?v=81'), ('carp-minutnik-82', '?v=82')),
]:
    p = base / name
    body = p.read_text()
    for before, after in zip(old, new):
        assert before in body
        body = body.replace(before, after)
    p.write_text(body)
with (base / 'style.css').open('a') as out:
    out.write('\n'+Path(__file__).with_name('v82-home.css').read_text())
