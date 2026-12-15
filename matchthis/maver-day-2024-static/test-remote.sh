#!/usr/bin/env bash
# Synthetic-home exercise of exactly the remote file transaction, no SSH and no real server writes.
set -Eeuo pipefail
baseline="${1:?original MT95 role artifacts}"; patched="${2:?patched MT95 release}"
remote="$(cd "$(dirname "$0")" && pwd)/remote.sh"
scratch=$(mktemp -d)
trap 'rm -rf -- "$scratch"' EXIT
export HOME="$scratch"
web="$HOME/domains/matchthis.lowcymethodowcy.smallhost.pl/public_html"
mkdir -p "$web/role-pages" "$web/.mt41-private" "$HOME/matchthis-independent"
cp "$baseline/MatchThis_MT-95_OGLADACZ.html" "$web/index.html"
printf '%s\n' '<?php $a="mt95-admin.php"; $j="mt95-sedzia.php"; ?>' > "$web/panel.php"
for role in admin sedzia;do
 f="$baseline/MatchThis_MT-95.html"
 if [[ "$role" == sedzia ]];then f="$baseline/MatchThis_MT-95_SEDZIA.html";fi
 { echo '<?php if (!defined("MATCHTHIS_AUTHED")) {http_response_code(404);exit;} ?>';cat "$f";} > "$web/role-pages/mt95-$role.php"
done
printf 'test-only original state\n' > "$web/.mt41-private/state-mt73.json"
printf 'test-only original draws\n' > "$web/.mt41-private/mt60-published-draws.json"
snapshot(){ (cd "$web";find . -type f -print0 | sort -z | xargs -0 sha256sum); }
original=$(snapshot)
for release in 123-1 123-2; do
 bash "$remote" probe "$release"
 bash "$remote" prepare "$release"
 dst="$HOME/matchthis-independent/maver-archive-$release"
 cp "$patched/"*.html "$dst"
 (cd "$dst";sha256sum -- *.html > SHA256SUMS)
 if [[ "$release" == 123-2 ]];then
  # The private fingerprint comparison failing must trigger EXIT rollback.
  mkdir -p "$scratch/bin"
  printf '%s\n' '#!/bin/sh' 'cat $3 >/dev/null' 'exit 1' > "$scratch/bin/cmp"
  chmod +x "$scratch/bin/cmp"
  if PATH="$scratch/bin:$PATH" bash "$remote" deploy "$release";then echo 'Expected forced digest guard failure' >&2; exit 1;fi
 else
  bash "$remote" deploy "$release"
  test -f "$web/maver-day-2024.html"
  grep -q 'mt95-maver-admin.php' "$web/panel.php"
  cmp -s "$patched/MatchThis_MT-95_OGLADACZ.html" "$web/index.html"
  # Guard duplicate/wrong base; no overwrites can be made from here.
  if bash "$remote" probe "$release";then exit 1;fi
  bash "$remote" rollback "$release"
 fi
 [[ "$(snapshot)" == "$original" ]]
done
echo MAVER_MATCHTHIS_SYNTHETIC_GUARDED_DEPLOY_AND_ROLLBACK_PASS
