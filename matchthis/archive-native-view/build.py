from pathlib import Path
import hashlib,sys,re
p=Path(sys.argv[1]);out=Path(sys.argv[2]);m=Path(__file__).parent
before=p.read_bytes()
assert hashlib.sha256(before).hexdigest()=='40ca88532a91bff3721ec38002213041e79360b560177a5801b95377000092e5','Live viewer changed; stop without overwriting'
s=before.decode()
anchor='</head>'
assert anchor in s and '.mt-src-result .sector-title' in s
css=""".result-view.mt-src-result .tablewrap{width:fit-content;max-width:100%}
.result-view.mt-src-result .tablewrap>table{width:max-content;max-width:100%;min-width:0;table-layout:auto!important}
.result-view.mt-src-result .tablewrap>table th{width:auto!important}
.result-view.mt-src-result .summary-table .name-cell,.result-view.mt-src-result .summary-table .points-column{min-width:0;max-width:none}
.result-view.mt-src-result .tablewrap>table td.name-cell{min-width:0;white-space:normal!important;overflow-wrap:anywhere!important}
.result-view.mt-src-result .tablewrap>table td:not(.name-cell){text-align:center}
.result-view.mt-src-result .tablewrap>table th,.result-view.mt-src-result .tablewrap>table td{padding-left:9px;padding-right:9px}
@media(max-width:500px){
.result-view.mt-src-result .tablewrap:has(>table.match-results){width:100%;box-sizing:border-box}
.result-view.mt-src-result .tablewrap>table.match-results{width:100%;table-layout:fixed!important}
.result-view.mt-src-result .tablewrap>table.match-results th,.result-view.mt-src-result .tablewrap>table.match-results td{padding-left:3px;padding-right:3px}
.result-view.mt-src-result .tablewrap>table.match-results th{white-space:normal!important}
.result-view.mt-src-result .tablewrap>table.match-results th:last-child{width:20%!important}
.result-view.mt-src-result .tablewrap>table.match-results th:nth-last-child(2){width:12%!important}
.result-view.mt-src-result .tablewrap>table.match-results th.name-column{width:48%!important}
.result-view.mt-src-result .tablewrap>table.round-result th.name-column{width:39%!important}
.result-view.mt-src-result .tablewrap>table.match-results td.weight-value{padding-right:3px!important}
}"""
out.write_bytes(s.replace(anchor,'<style id="mt-src-compact-columns">'+css+'</style>\n'+anchor,1).encode())
delta=out.stat().st_size-len(before)
assert 0<delta<2500
print('NET_BYTES_LOCAL',delta)
