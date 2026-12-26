from pathlib import Path
import sys
import hashlib

root=Path(sys.argv[1])
expected={
 'app.js':'cbe2baca8aaabb3b84e6601b395a024b01c5320711a5a60680100f263ffeb416',
 'index.html':'6d09e570919f1c975ff5c42560bfd6174f1b37d65dc45e6e291a6fb8b669dfaa',
 'sw.js':'07b32ecd1fb72242b032aeffc15eced31835fcb5fc4e6d4b4b7c5be408cc7391',
 'style.css':'045a650c3988a5b74b93ccdac1cd9338df9e6a1f4145d1086b0c3c20aa8764d6',
}
def edit(name,fn):
    path=root/name
    assert hashlib.sha256(path.read_bytes()).hexdigest()==expected[name],name
    path.write_text(fn(path.read_text()))

def app(s):
    anchor='<section class="panel timer v38-timer" data-timer-id='
    assert s.count(anchor)==1
    return s.replace(anchor,'<section class="panel timer v38-timer" data-frame="${i%3+1}" data-timer-id=').replace("const VERSION='81.1'","const VERSION='81.2'")

edit('app.js',app)
edit('index.html',lambda s:s.replace('81.1','81.2'))
edit('sw.js',lambda s:s.replace('81.1','81.2'))
edit('style.css',lambda s:s+"""
/* Distinct contours by timer position. Drawn over the existing edge,
   with no change to the grid, digit size or pointer hit areas. */
.home-center .v38-timer[data-frame] { position:relative; }
.home-center .v38-timer[data-frame="1"] { --timer-frame:#f2ce75; --timer-frame-sun:#7b5100; --timer-frame-style:solid; }
.home-center .v38-timer[data-frame="2"] { --timer-frame:#77e9db; --timer-frame-sun:#00695e; --timer-frame-style:dashed; }
.home-center .v38-timer[data-frame="3"] { --timer-frame:#ffa892; --timer-frame-sun:#963a28; --timer-frame-style:dotted; }
.home-center .v38-timer[data-frame]::after {
  content:"";
  position:absolute;
  inset:-1px;
  border-radius:inherit;
  border:2px var(--timer-frame-style) var(--timer-frame);
  pointer-events:none;
  z-index:1;
}
.v47-sun .home-center .v38-timer[data-frame]::after { border-color:var(--timer-frame-sun); }
""")
