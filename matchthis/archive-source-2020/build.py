from pathlib import Path
import hashlib,json,re,sys
p=Path(__file__).parent
base,source,out=map(Path,sys.argv[1:]);before=base.read_bytes();raw=source.read_bytes()
assert hashlib.sha256(before).hexdigest()=='f7156a100f3b23b2fb854d536c4c28ac5f8c7c229fe9ff3165bde7a4eed3739b','Strona zmieniła się od pobrania. Przerwano.'
assert hashlib.sha256(raw).hexdigest()=='5c3bed8dbd27f5e4dbf0a337dedb01bdafae0959061b146431c307deb5ee1944','Archiwum się zmieniło. Przerwano.'
new=json.loads((p/'data.json').read_text());cards=json.loads((p/'cards.json').read_text())
assert len(new)==len(cards)==6 and set(new)==set(cards)
assert [len(x['rows']) for x in new.values()]==[54,58,53,94,52,18]
assert all(x['year']==2020 for x in cards.values())
s=before.decode()
def inject(old,replacement):
 global s
 assert s.count(old)==1,old
 s=s.replace(old,replacement,1)
a='const mtSourceCatalog=Object.freeze({\n'
inject(a,a+''.join(' '+json.dumps(k)+':'+json.dumps(v,ensure_ascii=False,separators=(',',':'))+',\n' for k,v in cards.items()))
pattern=r'(<script type="application/json" id="source">)([\s\S]*?)(</script>)'
text=raw.decode();m=re.search(pattern,text);assert m
old=json.loads(m[2]);assert not set(old)&set(new)
z=m[2].rstrip();assert z.endswith('}')
merged=z[:-1]+','+json.dumps(new,ensure_ascii=False,separators=(',',':'))[1:-1]+'}'
assert json.loads(merged)==old|new
out.mkdir(parents=True,exist_ok=True)
(out/'index.html').write_bytes(s.encode())
(out/'wyniki-archiwalne-2022-2023.html').write_bytes((text[:m.start(2)]+merged+text[m.end(2):]).encode())
diff=sum(x.stat().st_size for x in out.glob('*.html'))-len(before)-len(raw)
assert 0<diff<75000
print('NET_BYTES_LOCAL',diff)
