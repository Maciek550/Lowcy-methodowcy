from pathlib import Path
import hashlib,json,re,sys
p=Path(__file__).parent
base,source,out=map(Path,sys.argv[1:]);before=base.read_bytes();raw=source.read_bytes()
assert hashlib.sha256(before).hexdigest()== 'eed49a7af920d5f3bcc7e856ea7e76c4c89904afb7e3a79e72ec7d713319a63b'
assert hashlib.sha256(raw).hexdigest()== '258a3aa1be9a352058de2779147f2f4af299ad7e7e3418ba157deb08a6c8ac30'
patch=json.loads((p/'station-patch.json').read_text())
s=before.decode()
a=next(l for l in s.splitlines() if l.startswith(' "feeder-king-2021":'))
assert '"sourcePlace"' not in a
b=a.removesuffix('},')+',"sourcePlace":true},'
assert s.count(a)==1
s=s.replace(a,b,1)
text=raw.decode()
pattern=r'(<script type="application/json" id="source">)([\s\S]*?)(</script>)'
m=re.search(pattern,text);assert m
base_records=json.loads(m[2])
for k,r in patch.items():
 assert k in base_records and len(r['rows'])==len(base_records[k]['rows'])
 for new,old in zip(r['rows'],base_records[k]['rows']):
  assert new[:2]==old[:2] and new[3:]==old[3:]
  assert all(nx[2:4]==ox[2:4] for nx,ox in zip(new[2],old[2]))
merged=json.dumps(base_records|patch,ensure_ascii=False,separators=(',',':'))
assert all(v==json.loads(merged)[k] for k,v in base_records.items() if k not in patch)
out.mkdir(parents=True,exist_ok=True)
(out/'index.html').write_bytes(s.encode())
(out/'wyniki-archiwalne-2022-2023.html').write_bytes((text[:m.start(2)]+merged+text[m.end(2):]).encode())
diff=sum(x.stat().st_size for x in out.glob('*.html'))-len(before)-len(raw)
assert abs(diff)<12000
print('NET_BYTES_LOCAL',diff)
