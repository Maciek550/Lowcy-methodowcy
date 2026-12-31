#!/usr/bin/env bash
set -Eeuo pipefail
mode="${1:?}"; id="${2:?}"
[[ "$id" =~ ^[0-9]+-[0-9]+$ ]]
web="$HOME/domains/matchthis.lowcymethodowcy.smallhost.pl/public_html"
s="$HOME/matchthis-independent/layout-$id"
old=207d88943151cdbcfea21d71b3d2575f9eb336e6c393b969bd89a41881c10f62
new=19eeba3896fbf489cb70ea4e694b3db9b26b517cc7aceaf2af73e42cb004cdcf
source=6540eda067d04c323c655885b8451d9d9b86b70102d78cc530a0566ff0814899
hash(){ sha256sum -- "$1"|awk '{print $1}'; }
test -d "$web" && test -f "$web/index.html" && test ! -L "$web/index.html"
replace(){ local t; t=$(mktemp "$web/.mt-layout.XXXXXX"); cp -- "$1" "$t"; chmod 644 "$t";mv -f -- "$t" "$web/index.html"; }
clean(){ test -d "$s" && test ! -L "$s"; rm -f -- "$s/index.html" "$s/old-index.html";rmdir -- "$s"; }
rollback(){ 
 test -d "$s" && test ! -L "$s"
 local h; h=$(hash "$web/index.html")
 [[ "$h" == "$old" || "$h" == "$new" ]]
 if [[ "$h" == "$new" ]]; then test "$(hash "$s/old-index.html")" = "$old";replace "$s/old-index.html";fi
 clean
}
case "$mode" in
 prepare)
  test "$(hash "$web/index.html")" = "$old"
  test "$(hash "$web/wyniki-archiwalne-2022-2023.html")" = "$source"
  mkdir -m 700 -- "$s";;
 deploy)
  test -d "$s" && test ! -L "$s"
  test "$(hash "$s/index.html")" = "$new"
  test "$(hash "$web/index.html")" = "$old"
  test "$(hash "$web/wyniki-archiwalne-2022-2023.html")" = "$source"
  delta=$(($(wc -c < "$s/index.html")-$(wc -c < "$web/index.html")))
  test "$delta" -eq 4606
  cp -p "$web/index.html" "$s/old-index.html"
  trap 'ret=$?; trap - EXIT; if ((ret)); then rollback; fi; exit "$ret"' EXIT
  replace "$s/index.html"
  test "$(hash "$web/index.html")" = "$new"
  test "$(hash "$web/wyniki-archiwalne-2022-2023.html")" = "$source"
  echo "NET_BYTES_REMOTE $delta"
  trap - EXIT;;
 rollback) rollback;;
 finish)
  test "$(hash "$web/index.html")" = "$new"
  test "$(hash "$web/wyniki-archiwalne-2022-2023.html")" = "$source"
  clean
  echo 'STAGING_CLEANED';;
 *) exit 64;;
esac
