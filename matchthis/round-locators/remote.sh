#!/usr/bin/env bash
set -Eeuo pipefail
mode="${1:?}"; id="${2:?}"
[[ "$id" =~ ^[0-9]+-[0-9]+$ ]]
web="$HOME/domains/matchthis.lowcymethodowcy.smallhost.pl/public_html"
s="$HOME/matchthis-independent/round-locator-$id"
base=62c42795806d8d447a939fb5727000ef779fcd598b4eff71ebc6741568be1d55
new=d5a3615352c9d8e1041a1ca05b1dd15fd642ed5d7e760f81038cd5a1f9c2ba01
hash(){ sha256sum -- "$1"|awk '{print $1}'; }
test -f "$web/index.html" && test ! -L "$web/index.html"
replace(){
 local t; t=$(mktemp "$web/.round-locator.XXXXXX")
 cp -- "$1" "$t"; chmod 644 "$t"; mv -f -- "$t" "$web/index.html"
}
clean(){
 test -d "$s" && test ! -L "$s"
 rm -f -- "$s/index.html" "$s/old-index.html"
 rmdir -- "$s"
}
rollback(){
 test -d "$s" && test ! -L "$s"
 local h; h=$(hash "$web/index.html")
 [[ "$h" == "$base" || "$h" == "$new" ]]
 if [[ "$h" == "$new" ]]; then test "$(hash "$s/old-index.html")" = "$base"; replace "$s/old-index.html"; fi
 clean
}
case "$mode" in
 prepare)
  test "$(hash "$web/index.html")" = "$base"
  mkdir -m 700 -- "$s";;
 deploy)
  test -d "$s" && test ! -L "$s"
  test "$(hash "$s/index.html")" = "$new"
  test "$(hash "$web/index.html")" = "$base"
  cp -p "$web/index.html" "$s/old-index.html"
  trap 'ret=$?; trap - EXIT; if ((ret)); then rollback; fi; exit "$ret"' EXIT
  replace "$s/index.html"
  test "$(hash "$web/index.html")" = "$new"
  echo "NET_BYTES_REMOTE $(($(wc -c < "$web/index.html")-$(wc -c < "$s/old-index.html")))"
  trap - EXIT;;
 rollback) rollback;;
 finish)
  test "$(hash "$web/index.html")" = "$new"
  clean
  echo 'STAGING_CLEANED';;
 *) exit 64;;
esac
