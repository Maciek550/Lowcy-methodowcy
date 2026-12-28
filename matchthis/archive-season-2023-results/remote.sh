#!/usr/bin/env bash
set -Eeuo pipefail
mode="${1:?}"; id="${2:?}"
[[ "$id" =~ ^[0-9]+-[0-9]+$ ]]
web="$HOME/domains/matchthis.lowcymethodowcy.smallhost.pl/public_html"
s="$HOME/matchthis-independent/season23-$id"
page=wyniki-archiwalne-2022-2023.html
baseline=574d337646d8d63a75422929a1746dbc45b18fc7ba059c8f3f8cb64fcca04620
prior=7a033f0ebe9917746a88b7a75e32e6cae343fe70d3b76280af577c34bfb3547e
hash(){ sha256sum -- "$1"|awk '{print $1}'; }
test -d "$web" && test -f "$web/index.html" && test ! -L "$web/index.html"
replace(){
 local t; t=$(mktemp "$web/.season23.XXXXXX")
 cp -- "$1" "$t"; chmod 644 "$t";mv -f -- "$t" "$2"
}
clean(){
 test -d "$s" && test ! -L "$s"
 rm -f -- "$s/index.html" "$s/old-index.html" "$s/old-archive.html" "$s/$page" "$s/SHA256SUMS"
 rmdir -- "$s"
}
rollback(){
 test -d "$s" && test ! -L "$s"
 local h; h=$(hash "$web/index.html")
 [[ "$h" == "$baseline" || "$h" == "$(hash "$s/index.html")" ]]
 test ! -L "$web/$page"
  local hp; hp=$(hash "$web/$page")
  [[ "$hp" == "$prior" || "$hp" == "$(hash "$s/$page")" ]]
 if [[ "$h" != "$baseline" ]]; then replace "$s/old-index.html" "$web/index.html"; fi
 if [[ "$hp" != "$prior" ]]; then replace "$s/old-archive.html" "$web/$page"; fi
 clean
}
case "$mode" in
 prepare)
  test "$(hash "$web/index.html")" = "$baseline"
  test -f "$web/$page" && test ! -L "$web/$page" && test "$(hash "$web/$page")" = "$prior"
  mkdir -m 700 -- "$s";;
 deploy)
  test -d "$s" && test ! -L "$s"
  cd "$s";sha256sum --strict -c SHA256SUMS
  test "$(hash "$web/index.html")" = "$baseline"
  test -f "$web/$page" && test ! -L "$web/$page" && test "$(hash "$web/$page")" = "$prior"
  old=$(($(wc -c < "$web/index.html")+$(wc -c < "$web/$page")))
  test "$(($(wc -c < index.html)+$(wc -c < "$page")-old))" -lt 20000
  cp -p "$web/index.html" old-index.html
  cp -p "$web/$page" old-archive.html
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
