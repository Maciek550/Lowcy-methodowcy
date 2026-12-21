#!/usr/bin/env bash
set -euo pipefail
umask 077
old=kolo7-ochota.lowcymethodowcy.smallhost.pl
new=pzw7.lowcymethodowcy.smallhost.pl
private="$HOME/pzw7-independent"
target="$HOME/domains/$old/public_nodejs"
test "$(id -un)" = lowcymethodowcy
test "$(cat "$private/PZW7-OWNED")" = "$old"
test "$(cat "$private/PZW7-ALIAS-OWNED")" = "$new"
test -f "$HOME/domains/$new/public_nodejs/pzw7/server.cjs"
test -f "$private/data/pzw7.sqlite"
test -d "$target" && test ! -L "$target"
test "$(devil www list | awk -v d="$old" '$1==d {print $2}')" = nodejs
if ! grep -Fq 'PZW7_LEGACY_REDIRECT_ONLY' "$target/app.js"; then
  stamp="$(date +%Y%m%d-%H%M%S)"
  cp -p "$target/app.js" "$private/backups/legacy-app-$stamp.js"
fi
cat > "$target/app.js.next" <<'JS'
'use strict';
// PZW7_LEGACY_REDIRECT_ONLY — no API, no database, no application on this host.
require('node:http').createServer((req,res)=>{
  res.setHeader('Cache-Control','no-store');
  if(req.method!=='GET'&&req.method!=='HEAD'){
    res.writeHead(410,{'Content-Type':'text/plain; charset=utf-8'});
    return res.end('Aplikacja PZW7 działa wyłącznie pod https://pzw7.lowcymethodowcy.smallhost.pl/');
  }
  res.writeHead(301,{Location:'https://pzw7.lowcymethodowcy.smallhost.pl/'});
  res.end();
}).listen(process.env.PORT||3000);
JS
/usr/local/bin/node24 --check < "$target/app.js.next"
chmod 644 "$target/app.js.next"
mv "$target/app.js.next" "$target/app.js"
devil www restart "$old"
echo PZW7_OLD_ADDRESS_REDIRECT_ONLY
