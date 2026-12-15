#!/usr/bin/env bash
# Runs only on MatchThis SMALL2. Preflight reads hashes; only static assets and panel targets are written.
set -Eeuo pipefail
mode="${1:?mode}"
release="${2:?release identifier}"
[[ "$release" =~ ^[0-9]+-[0-9]+$ ]]
web="$HOME/domains/matchthis.lowcymethodowcy.smallhost.pl/public_html"
stage="$HOME/matchthis-independent/maver-archive-$release"
test -d "$web" && test -d "$web/role-pages" && test -d "$web/.mt41-private"
hash(){ sha256sum -- "$1"|awk '{print $1}'; }
rolehash(){ tail -n +2 "$1"|sha256sum|awk '{print $1}'; }
viewer0=f94ae5af18ef0cedd6e70526dd2a796d771b23c0a34642e9007f3b127c9289c3
admin0=683ce11d793cc9e9db0639758e8de1d3be1c115440d7f06caa32c09813653a61
judge0=dceccf1bc9c7680e634c39ec99912384e179699518379c5429f47ad9b14adf93
state="$web/.mt41-private/state-mt73.json"
draw="$web/.mt41-private/mt60-published-draws.json"
permit=mt95-maver-admin.php
judge=mt95-maver-sedzia.php
static=maver-day-2024.html
pristine(){
 for p in "$web/index.html" "$web/panel.php" "$web/role-pages/mt95-admin.php" "$web/role-pages/mt95-sedzia.php" "$state" "$draw"; do
  test -f "$p" && test ! -L "$p"
 done
 test "$(hash "$web/index.html")" = "$viewer0"
 test "$(rolehash "$web/role-pages/mt95-admin.php")" = "$admin0"
 test "$(rolehash "$web/role-pages/mt95-sedzia.php")" = "$judge0"
 test "$(grep -Fc 'mt95-admin.php' "$web/panel.php")" = 1
 test "$(grep -Fc 'mt95-sedzia.php' "$web/panel.php")" = 1
 for p in "$web/$static" "$web/role-pages/$permit" "$web/role-pages/$judge"; do test ! -e "$p" && test ! -L "$p"; done
}
safe_replace(){ local local_from="$1"; local local_to="$2"; local t; test ! -d "$local_to" && test ! -L "$local_to"; t=$(mktemp "${local_to}.maver.XXXXXX"); cp -p "$local_from" "$t"; mv -f "$t" "$local_to";}
read_only_hashes(){ printf '%s\n%s\n' "$(hash "$state")" "$(hash "$draw")"; }
full_rollback(){
 local stored new_index new_panel current_index current_panel p expected
 stored="$stage/previous"
 test -f "$stored/index.html" && test -f "$stored/panel.php" && test -f "$stage/panel.next"
 new_index=$(hash "$stage/MatchThis_MT-95_OGLADACZ.html");new_panel=$(hash "$stage/panel.next")
 current_index=$(hash "$web/index.html");current_panel=$(hash "$web/panel.php")
 [[ "$current_index" == "$new_index" || "$current_index" == "$(hash "$stored/index.html")" ]]
 [[ "$current_panel" == "$new_panel" || "$current_panel" == "$(hash "$stored/panel.php")" ]]
 for p in "$static" "role-pages/$permit" "role-pages/$judge";do
  expected="$stage/${p##*/}"; test ! -L "$web/$p"
  if test -e "$web/$p";then test "$(hash "$web/$p")" = "$(hash "$expected")";fi
 done
 safe_replace "$stored/panel.php" "$web/panel.php"
 safe_replace "$stored/index.html" "$web/index.html"
 rm -f -- "$web/$static" "$web/role-pages/$permit" "$web/role-pages/$judge"
 pristine
 echo "MAVER_MATCHTHIS_FILES_ROLLED_BACK; STATE AND DRAWS NOT WRITTEN"
}
case "$mode" in
 probe)
  pristine; echo MAVER_MATCHTHIS_OPERATOR_READ_ONLY_PASS;;
 prepare)
  pristine; test ! -e "$stage" && test ! -L "$stage"
  mkdir -m 700 -- "$stage"
  echo MAVER_MATCHTHIS_STAGE_READY;;
 deploy)
  test -d "$stage" && test ! -L "$stage"
  # Serialize this release's deploy/rollback. Do not lock or edit the application database.
  exec 9>"$HOME/matchthis-independent/.maver-archive.lock"
  flock -n 9
  pristine
  cd "$stage"
  sha256sum --strict -c SHA256SUMS
  mkdir -m 700 -- previous
  cp -p "$web/index.html" "$web/panel.php" previous/
  read_only_hashes > private-baseline.sha256
  cp -p previous/panel.php panel.next
  sed -e 's/mt95-admin.php/mt95-maver-admin.php/' -e 's/mt95-sedzia.php/mt95-maver-sedzia.php/' previous/panel.php > panel.next
  { echo '<?php if (!defined("MATCHTHIS_AUTHED")) {http_response_code(404);exit;} ?>';cat MatchThis_MT-95.html; } > "$permit"
  { echo '<?php if (!defined("MATCHTHIS_AUTHED")) {http_response_code(404);exit;} ?>';cat MatchThis_MT-95_SEDZIA.html; } > "$judge"
  chmod 644 "$permit" "$judge"
  php -l "$permit" && php -l "$judge" && php -l panel.next
  restore(){ local s=$?;trap - EXIT;if ((s!=0));then full_rollback;fi;exit "$s"; }
  trap restore EXIT
  safe_replace "$stage/$static" "$web/$static"
  safe_replace "$stage/$permit" "$web/role-pages/$permit"
  safe_replace "$stage/$judge" "$web/role-pages/$judge"
  safe_replace "$stage/panel.next" "$web/panel.php"
  safe_replace "$stage/MatchThis_MT-95_OGLADACZ.html" "$web/index.html"
  for pair in "$static|$static" "$permit|role-pages/$permit" "$judge|role-pages/$judge" "panel.next|panel.php" "MatchThis_MT-95_OGLADACZ.html|index.html";do
   test "$(hash "$stage/${pair%|*}")" = "$(hash "$web/${pair#*|}")"
  done
  cmp --silent private-baseline.sha256 <(read_only_hashes)
  echo MAVER_MATCHTHIS_ONLY_STATIC_FILES_DEPLOYED; trap - EXIT;;
 rollback)
  exec 9>"$HOME/matchthis-independent/.maver-archive.lock";flock -n 9
  full_rollback;;
 *) echo 'Unsupported mode' >&2; exit 64;;
esac
