#!/usr/bin/env bash
set -euo pipefail
umask 077
old=kolo7-ochota.lowcymethodowcy.smallhost.pl
new=pzw7.lowcymethodowcy.smallhost.pl
private="$HOME/pzw7-independent"
source="$HOME/domains/$old/public_nodejs/pzw7/server.cjs"
target="$HOME/domains/$new/public_nodejs"
marker="$private/PZW7-ALIAS-OWNED"
test "$(id -un)" = lowcymethodowcy
test "$(cat "$private/PZW7-OWNED")" = "$old"
test -f "$source"
test -f "$private/data/admin-password"
test -f "$private/data/pzw7.sqlite"
current="$(devil www list | awk -v d="$new" '$1==d {print $2}')"
if [ -z "$current" ]; then
  test ! -e "$HOME/domains/$new" || { echo UNKNOWN_PATH_ABORT; exit 4; }
  devil www add "$new" nodejs /usr/local/bin/node24 production
  printf '%s\n' "$new" > "$marker"
else
  test "$current" = nodejs
  test -f "$marker" && test "$(cat "$marker")" = "$new" || { echo UNKNOWN_DOMAIN_ABORT; exit 5; }
fi
test -d "$target" && test ! -L "$target"
# Both domains load exactly the same application and SQLite database.
cat > "$target/app.js.next" <<'JS'
'use strict';
const path = require('node:path');
const home = process.env.HOME;
process.env.PZW7_DATA_DIR = path.join(home,'pzw7-independent','data');
require(path.join(home,'domains','kolo7-ochota.lowcymethodowcy.smallhost.pl','public_nodejs','pzw7','server.cjs')).start();
JS
/usr/local/bin/node24 --check "$target/app.js.next"
chmod 644 "$target/app.js.next"
mv "$target/app.js.next" "$target/app.js"
if [ -f "$target/public/index.html" ]; then
  mv "$target/public/index.html" "$private/backups/pzw7-alias-placeholder-$(date +%Y%m%d-%H%M%S).html"
fi
devil www restart "$new"
echo PZW7_ALIAS_SHARED_DATABASE_CONFIGURED
