#!/usr/bin/env bash
set -Eeuo pipefail
mode="${1:?}"; id="${2:?}"
[[ "$id" =~ ^[0-9]+-[0-9]+$ ]]
web="$HOME/domains/matchthis.lowcymethodowcy.smallhost.pl/public_html"
s="$HOME/matchthis-independent/m2022season-$id"
page=wyniki-archiwalne-2022-2023.html
baseline=7429fe49327d8a75e18a2085bb2cc5f2123192457b9016035494012f8324e591
source=b2bbeee6cc50ced42d676c8c2a11b88061618f7b88231ffd2ada752878241256
hash(){ sha256sum -- "$1"|awk '{print $1}'; }
test -d "$web" && test -f "$web/index.html" && test ! -L "$web/index.html"
replace(){
 local t; t=$(mktemp "$web/.m2022season.XXXXXX")
 cp -- "$1" "$t"; chmod 644 "$t";mv -f -- "$t" "$2"
}
clean(){
 test -d "$s" && test ! -L "$s"
 rm -f -- "$s/index.html" "$s/old-index.html" "$s/old-source.html" "$s/$page" "$s/SHA256SUMS"
 rmdir -- "$s"
}
rollback(){
 test -d "$s" && test ! -L "$s"
 local h; h=$(hash "$web/index.html")
 [[ "$h" == "$baseline" || "$h" == "$(hash "$s/index.html")" ]]
 local sh; sh=$(hash "$web/$page")
 [[ "$sh" == "$source" || "$sh" == "$(hash "$s/$page")" ]]
 if [[ "$h" != "$baseline" ]]; then replace "$s/old-index.html" "$web/index.html"; fi
 if [[ "$sh" != "$source" ]];then replace "$s/old-source.html" "$web/$page"; fi
 clean
}
case "$mode" in
 prepare)
  test "$(hash "$web/index.html")" = "$baseline"
  test -f "$web/$page" && test ! -L "$web/$page" && test "$(hash "$web/$page")" = "$source"
  mkdir -m 700 -- "$s";;
 deploy)
  test -d "$s" && test ! -L "$s"
  cd "$s";sha256sum --strict -c SHA256SUMS
  test "$(hash "$web/index.html")" = "$baseline"
  test -f "$web/$page" && test ! -L "$web/$page" && test "$(hash "$web/$page")" = "$source"
  old=$(($(wc -c < "$web/index.html")+$(wc -c < "$web/$page")))
  test "$(($(wc -c < index.html)+$(wc -c < "$page")-old))" -lt 40000
  cp -p "$web/index.html" old-index.html
  cp -p "$web/$page" old-source.html
  trap 'ret=$?; trap - EXIT; if ((ret)); then rollback; fi; exit "$ret"' EXIT
  replace "$page" "$web/$page"
  replace index.html "$web/index.html"
  test "$(hash "$web/index.html")" = "$(hash index.html)"
  test "$(hash "$web/$page")" = "$(hash "$page")"
  echo "NET_BYTES_REMOTE $(($(wc -c < "$web/index.html")+$(wc -c < "$web/$page")-old))"
  trap - EXIT;;
 rollback) rollback;;
 finish)
  test "$(hash "$web/index.html")" = "$(hash "$s/index.html")"
  test "$(hash "$web/$page")" = "$(hash "$s/$page")"
  clean
  echo 'STAGING_CLEANED';;
 *) exit 64;;
esac
