from pathlib import Path
import argparse,hashlib,json
BASE={'MatchThis_MT-95.html':'683ce11d793cc9e9db0639758e8de1d3be1c115440d7f06caa32c09813653a61','MatchThis_MT-95_OGLADACZ.html':'f94ae5af18ef0cedd6e70526dd2a796d771b23c0a34642e9007f3b127c9289c3','MatchThis_MT-95_SEDZIA.html':'dceccf1bc9c7680e634c39ec99912384e179699518379c5429f47ad9b14adf93'}
ARCHIVE='<section class="panel noprint" aria-label="Archiwum źródłowe 2024"><h2>Archiwum źródłowe 2024</h2><p><a class="btn small secondary" href="/maver-day-2024.html">MAVER DAY 2024 · 10–11 lutego</a></p><p class="sub">Wydruk końcowy i karty II tury, bez zmian w historii kont.</p></section>'
OLD=b"</p></div>'+renderYearAccordion(lastYear);"
def patch(base):
    assert base.count(OLD)==1
    return base.replace(OLD,b"</p></div>"+ARCHIVE.encode()+b"'+renderYearAccordion(lastYear);")
def data_checks(rows):
    assert sorted(x[0] for x in rows)==list(range(1,61)) and len({x[1] for x in rows})==60
    assert sum(x[3] for x in rows)==367470 and sum(x[5] or 0 for x in rows)==550450
    assert sum(x[8] is not None for x in rows)==56
    assert len({x[9] for x in rows if x[8] is not None})==56
    assert all(len(x)==11 and all(c not in x[1] for c in '<>') for x in rows)
    d={x[1]:x for x in rows}
    assert d['KOT BOGUMIŁ'][4]==2 and d['KOT BOGUMIŁ'][10]==6
    assert d['ZALEWSKI GRZEGORZ'][4]==5 and d['ZALEWSKI GRZEGORZ'][10]==7
def run():
    args=argparse.ArgumentParser()
    args.add_argument('baseline',type=Path);args.add_argument('release',type=Path);args.add_argument('--viewer-only',action='store_true'); a=args.parse_args()
    base=Path(__file__).resolve().parent
    template=(base/'maver-day-2024.template.html').read_text(encoding='utf-8')
    data=(base/'source.json').read_text(encoding='utf-8').strip()
    data_checks(json.loads(data));assert '<' not in data and template.count('@@ROWS@@')==1
    a.release.mkdir(parents=True,exist_ok=True)
    (a.release/'maver-day-2024.html').write_text(template.replace('@@ROWS@@',data),encoding='utf-8')
    for name,digest in BASE.items():
        if a.viewer_only and 'OGLADACZ' not in name: continue
        p=a.baseline/name;b=p.read_bytes()
        assert hashlib.sha256(b).hexdigest()==digest,p
        new=patch(b);assert len(new)-len(b)==len(ARCHIVE.encode())
        (a.release/name).write_bytes(new)
if __name__=='__main__':run()
