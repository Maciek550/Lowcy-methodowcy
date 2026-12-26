from pathlib import Path
import sys
import hashlib

root=Path(sys.argv[1])
expected={
 'app.js':'17288dc2a78127d7995a21cd637cac241ea1a24089bc54817b2001d6161dc16a',
 'index.html':'75312d341a920ddb2aea128d0018f06312188a116bc1601f2569400220aa6db9',
 'style.css':'f3401bf77a1defa05e5eff48416560f73f8bf7357de68d4bae32a0a1ae4cb199',
 'sw.js':'c324211c724b42d470e289ad0a7f430208ec248d45a7c26b187f793c66ce83b9',
}
for file, digest in expected.items():
    assert hashlib.sha256((root/file).read_bytes()).hexdigest()==digest,file

def edit(name,fn):
    path=root/name
    path.write_text(fn(path.read_text()))

def app(s):
    for sign in ('−','+'):
        old=sign+'1 min</button>'
        assert s.count(old)==1
        s=s.replace(old, f'<span class="minute-value">{sign}1</span> <span class="minute-unit">min</span></button>')
    return s.replace("const VERSION='81'", "const VERSION='81.1'")

edit('app.js',app)
edit('index.html',lambda s:s.replace('V81','V81.1').replace('style.css?v=81','style.css?v=81.1').replace('app.js?v=81','app.js?v=81.1'))
edit('sw.js',lambda s:s.replace('carp-minutnik-81','carp-minutnik-81.1').replace('?v=81','?v=81.1').replace('manifest.json?v=81.1','manifest.json?v=81'))

edit('style.css',lambda s:s+"""
/* Keep the original hit-area widths; make the minute amount dominant. */
.v38-timer .v38-timer-actions .minute-value {
  display:inline-block;
  vertical-align:baseline;
  font-size:1.25em;
  font-weight:850;
  line-height:1;
  font-variant-numeric:tabular-nums;
}
.v38-timer .v38-timer-actions .minute-unit {
  font-size:1em;
  white-space:nowrap;
}
@media (min-height:701px) {
  body:is(.big,:not(.big)) .home-layout .home-center .v38-timer .v38-timer-actions:has(.minute-value)>button {
    min-height:44px;
    height:44px;
    padding-block:2px;
  }
}
""")
