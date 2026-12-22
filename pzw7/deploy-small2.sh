#!/usr/bin/env bash
set -euo pipefail
umask 077
# Encode only the deployment copy. Keep the Git sources readable.
compact_archive_file() {
  "$1" - "$2" "$3" <<'NODE'
const fs=require('node:fs');
const [source,target]=process.argv.slice(2);
const raw=fs.readFileSync(source,'utf8');
JSON.parse(raw);
const compact=raw.replace(/"(?:[^"\\]|\\[\s\S])*"|[ \t\r\n]+/g,
  token=>token.startsWith('"')?token:'');
fs.writeFileSync(target,compact);
NODE
}

# Write and verify a restorable snapshot before publishing it. Previous
# .sqlite backups stay untouched. Restore a .sqlite.gz to a fresh file first.
compressed_database_backup() (
  set -euo pipefail
  nodebin="$1"; database="$2"; destination="$3"
  if [ -e "$destination" ] || [ -L "$destination" ]; then exit 1; fi
  work="$(mktemp -d "$(dirname "$destination")/.snapshot.XXXXXX")" || exit 1
  trap 'rm -f -- "$work/db.sqlite" "$work/db.sqlite.gz"; rmdir -- "$work"' EXIT
  "$nodebin" -e 'const {DatabaseSync,backup}=require("node:sqlite");const db=new DatabaseSync(process.argv[1]);backup(db,process.argv[2]).then(()=>db.close()).catch(e=>{console.error("BACKUP_FAILED");process.exitCode=1})' "$database" "$work/db.sqlite" || exit 1
  gzip -n -c "$work/db.sqlite" > "$work/db.sqlite.gz" || exit 1
  gzip -dc "$work/db.sqlite.gz" | cmp -s "$work/db.sqlite" - || exit 1
  # Atomic no-overwrite publication, on the same filesystem.
  ln -- "$work/db.sqlite.gz" "$destination"
)

domain='pzw7.lowcymethodowcy.smallhost.pl'
private="$HOME/pzw7-independent"
target="$HOME/domains/$domain/public_nodejs"
release="$private/incoming"
test "$(id -un)" = lowcymethodowcy
test -d "$release"
test -f "$release/server.cjs"
test -f "$release/champions.cjs"
test -f "$release/discipline-labels.mjs"
test -f "$release/index.html"
test -f "$release/player-registry.cjs"
test -x /usr/local/bin/node24
/usr/local/bin/node24 --check "$release/server.cjs"
/usr/local/bin/node24 --check "$release/champions.cjs"
/usr/local/bin/node24 --check "$release/app.js"
/usr/local/bin/node24 --check "$release/sw.js"
/usr/local/bin/node24 --check "$release/pwa-install.js"
# Start a throwaway archive before touching the live application, verifying that
# the staged tree contains all lazily required archive data.
test -f "$release/archive-2015-kobialka-interclub.json"
/usr/local/bin/node24 -e 'const {createApp}=require(process.argv[1]);const app=createApp({dbFile:":memory:",secure:false,importArchive:true,importNext:true,importMarine:true,importGruntGP:true,importPartialGP:true,importWieliszew:true,import2022to2025:true});app.db.close()' "$release/server.cjs"
grep -Fq '<title>PZW7 0.1.38</title>' "$release/index.html"
current="$(devil www list | awk -v d="$domain" '$1==d {print $2}')"
if [ -n "$current" ]; then
  test "$current" = nodejs
  test -f "$private/PZW7-ALIAS-OWNED" || { echo UNKNOWN_DOMAIN_ABORT; exit 4; }
  test "$(cat "$private/PZW7-ALIAS-OWNED")" = "$domain"
else
  test ! -e "$HOME/domains/$domain" || { echo UNKNOWN_TARGET_ABORT; exit 5; }
  devil www add "$domain" nodejs /usr/local/bin/node24 production
  printf '%s\n' "$domain" > "$private/PZW7-ALIAS-OWNED"
fi
test -d "$target" && test ! -L "$target"
mkdir -p "$private/data" "$private/backups"
chmod 700 "$private" "$private/data" "$private/backups"
if [ ! -f "$private/data/admin-password" ]; then
  if [ -f "$private/admin-password.incoming" ]; then
    test "$(wc -c < "$private/admin-password.incoming" | tr -d ' ')" -ge 12
    mv "$private/admin-password.incoming" "$private/data/admin-password"
  else
    /usr/local/bin/node24 -e 'process.stdout.write(require("node:crypto").randomBytes(24).toString("base64url"))' > "$private/data/admin-password"
  fi
fi
rm -f "$private/admin-password.incoming"
chmod 600 "$private/data/admin-password"
if [ -f "$private/named-admin-password.incoming" ]; then
  /usr/local/bin/node24 -e 'const p=require("node:fs").readFileSync(process.argv[1],"utf8").trim();if(p.length<4||p.length>6)process.exit(1)' "$private/named-admin-password.incoming"
  chmod 600 "$private/named-admin-password.incoming"
  mv "$private/named-admin-password.incoming" "$private/data/named-admin-password"
fi
stamp="$(date +%Y%m%d-%H%M%S)"
if [ -f "$target/app.js" ]; then
  tar -czf "$private/backups/code-$stamp.tgz" -C "$target" app.js $(test -d "$target/pzw7" && echo pzw7 || true)
fi
if [ -f "$private/data/pzw7.sqlite" ]; then
  compressed_database_backup /usr/local/bin/node24 "$private/data/pzw7.sqlite" "$private/backups/database-$stamp.sqlite.gz"
fi
mkdir -p "$target/pzw7"
for f in server.cjs champions.cjs discipline-labels.mjs player-registry.cjs admin-players.js index.html app.js style.css pzw7-title-serif.woff2 pzw7-title-font-OFL.txt icon.svg logo.avif archive-import.cjs archive-lasomin-20260905.json historical.cjs archive-2011.json historical-events.cjs archive-2011-events.json archive-next.cjs archive-2019-okreg-spinning-season-final.json archive-next.json archive-2012-marine.json archive-2012-grunt-gp.json archive-2012-spin-partial.json archive-wieliszew-20260418.json archive-2022-2025-batch1.json archive-2022-2025-batch2.json archive-2017-2018.json archive-2019-2021.json archive-2012-club.json archive-2026-om-team.json archive-2019-okreg-splawik-u20.json archive-2025-okreg-splawik-early.json archive-2017-2018-okreg-splawik-seniorzy.json archive-2018-miodunski-towarzyskie.json archive-2014-plock-puchar-wisly.json archive-2024-wiosna-klub.json archive-2023-2024-klub-wiosna-dodatki.json archive-2024-2025-klub-miodunski-zeranski-wieliszew.json archive-2024-2025-lasomin-miodunski.json archive-2024-2025-klub-mucha-spinning.json archive-2014-2016-okreg-morskie-gpx.json archive-2026-okreg-method-gpx-season.json archive-2011-2013-okreg-splawik.json archive-2014-2015-okreg-splawik-protocols.json archive-2026-club.json archive-club-recovered.json archive-2015-kobialka-interclub.json archive-zegrze-open-teams.json archive-national.json archive-international.json archive-national-fly-qualifiers-2025.json archive-national-fly-legacy.json archive-national-2026-team-aggregates.json archive-national-team-2018-2019.json archive-national-team-2022-gaps.json archive-national-team-2020-orzysz.json archive-national-serock-lowy-2020-2025.json archive-2022-club-serock-spinning-mk.json archive-national-spinning-legacy.json archive-national-spinning-2017.json archive-national-spinning-2016.json archive-national-spinning-2014.json archive-national-spinning-2013.json archive-national-spinning-2012.json archive-national-spinning-2012-round-places.json archive-national-sector-place-proofs.json archive-national-spinning-2014-extras.json archive-national-spinning-2015-extras.json archive-national-spinning-2016-qualifier-completions.json archive-national-spinning-2017-qualifier-completions.json archive-2018-okreg-podlodowe-season.json archive-2014-2017-okreg-podlodowe-teams.json archive-2011-2013-okreg-podlodowe.json archive-2016-serock-signed.json archive-2024-okreg-mucha-seasons.json archive-2022-2023-okreg-mucha-seasons.json archive-2017-2021-okreg-mucha-seasons.json archive-2014-2017-okreg-podlodowe-seasons.json archive-2010-2011-okreg-podlodowe-seasons.json archive-2019-2023-okreg-gpx-extra-snapshots.json archive-2017-2022-okreg-spinning-roczna-snapshots.json archive-2009-2012-okreg-klasyfikacje-xls.json archive-2017-2024-okreg-splawik-snapshots.json archive-2013-2016-okreg-splawik-snapshots.json archive-2023-2025-okreg-spinning-team-snapshots.json archive-2017-2025-okreg-spinning-snapshots.json archive-2015-okreg-spinning-teams.json archive-2012-2013-okreg-spinning-teams.json archive-2014-okreg-spinning-teams.json archive-2016-okreg-spinning-teams.json archive-2017-2021-okreg-spinning-teams.json archive-2023-2025-wks-team.json archive-2026-wks-team.json archive-2026-okreg-szkolki-team.json archive-2023-2025-okreg-szkolki.json archive-2019-2024-okreg-muchowe-teams.json archive-2013-okreg-morskie-teams.json archive-2022-okreg-feeder-teams.json manifest.webmanifest pwa-install.js sw.js pwa-192.png pwa-512.png pwa-maskable-512.png; do
  test -f "$release/$f"
  case "$f" in
    archive-*.json) compact_archive_file /usr/local/bin/node24 "$release/$f" "$target/pzw7/$f.next";;
    *) cp "$release/$f" "$target/pzw7/$f.next";;
  esac
  chmod 644 "$target/pzw7/$f.next"
  mv "$target/pzw7/$f.next" "$target/pzw7/$f"
done
printf '%s\n' "'use strict';require('./pzw7/server.cjs').start();" > "$target/app.js.next"
chmod 644 "$target/app.js.next"
mv "$target/app.js.next" "$target/app.js"
if [ -f "$target/public/index.html" ]; then
  mv "$target/public/index.html" "$private/backups/placeholder-$stamp.html"
fi
devil www restart "$domain"
echo PZW7_DEPLOYED_SEPARATE_DOMAIN
