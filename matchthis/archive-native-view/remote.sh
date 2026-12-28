#!/usr/bin/env bash
set -Eeuo pipefail
mode="${1:?}"; id="${2:?}"
[[ "$id" =~ ^[0-9]+-[0-9]+$ ]]
web="$HOME/domains/matchthis.lowcymethodowcy.smallhost.pl/public_html"
s="$HOME/matchthis-independent/native-archive-$id"
baseline=6c812d464c83460cde88771f83086bcc35f65d2c825a5805b40f586a801f2530
hash(){ sha256sum -- "$1"|awk '{print $1}'; }
test -d "$web" && test -f "$web/index.html" && test ! -L "$web/index.html"
replace(){
 local t; t=$(mktemp "$web/.archive-view.XXXXXX")
 cp -- "$1" "$t"; chmod 644 "$t";mv -f -- "$t" "$web/index.html"
}
clean(){
 test -d "$s" && test ! -L "$s"
 rm -f -- "$s/index.html" "$s/old-index.html" "$s/SHA256SUMS"
 rmdir -- "$s"
}
rollback(){
 test -d "$s" && test ! -L "$s"
 local h; h=$(hash "$web/index.html")
 [[ "$h" == "$baseline" || "$h" == "$(hash "$s/index.html")" ]]
 if [[ "$h" != "$baseline" ]]; then replace "$s/old-index.html"; fi
 clean
}
case "$mode" in
 prepare)
  test "$(hash "$web/index.html")" = "$baseline"
  mkdir -m 700 -- "$s";;
 deploy)
  test -d "$s" && test ! -L "$s"
  cd "$s";sha256sum --strict -c SHA256SUMS
  test "$(hash "$web/index.html")" = "$baseline"
  old=$(wc -c < "$web/index.html")
  test "$(($(wc -c < index.html)-old))" -lt 17000
  cp -p "$web/index.html" old-index.html
  trap 'ret=$?; trap - EXIT; if ((ret)); then rollback; fi; exit "$ret"' EXIT
  replace index.html
  test "$(hash "$web/index.html")" = "$(hash index.html)"
  echo "NET_BYTES_REMOTE $(($(wc -c < "$web/index.html")-old))"
  trap - EXIT;;
 rollback) rollback;;
 finish)
  test "$(hash "$web/index.html")" = "$(hash "$s/index.html")"
  clean
  echo 'STAGING_CLEANED';;
 *) exit 64;;
esac
