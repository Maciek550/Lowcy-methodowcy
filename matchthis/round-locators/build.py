from pathlib import Path
import hashlib,sys
before,output=map(Path,sys.argv[1:])
raw=before.read_bytes()
assert hashlib.sha256(raw).hexdigest()=='62c42795806d8d447a939fb5727000ef779fcd598b4eff71ebc6741568be1d55'
s=raw.decode()
def change(old,new):
 global s
 assert s.count(old)==1,old
 s=s.replace(old,new,1)
change("""const mtSrcLoc=x=>x&&x[0]&&x[1]!=null?safeName(x[0])+' / '+safeName(x[1]):'—';""","""const mtSrcLoc=x=>x?.[0]?(x[1]!=null?safeName(x[0])+' / '+safeName(x[1]):safeName(x[0])):(x?.[1]!=null?'Stan. '+safeName(x[1]):'');""")
change("""(x[0]?mtSrcLoc(x)+' · ':'')+mtSrcWt(x[2])""","""(mtSrcLoc(x)?mtSrcLoc(x)+' · ':'')+mtSrcWt(x[2])""")
change("""r[2].map(x=>'<td class="points-column"><span class="round-score">'+mtSrcNum(x[3])+'</span><span class="round-locator">'+mtSrcLoc(x)+'</span></td>')""","""r[2].map(x=>{const loc=mtSrcLoc(x);return '<td class="points-column"><span class="round-score">'+mtSrcNum(x[3])+'</span>'+(loc?'<span class="round-locator">'+loc+'</span>':'')+'</td>';})""")
output.write_bytes(s.encode())
assert abs(output.stat().st_size-len(raw))<400
