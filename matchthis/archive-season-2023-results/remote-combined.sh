#!/usr/bin/env bash
set -Eeuo pipefail
mode="${1:?}"; id="${2:?}"
[[ "$id" =~ ^[0-9]+-[0-9]+$ ]]
web="$HOME/domains/matchthis.lowcymethodowcy.smallhost.pl/public_html"
s="$HOME/matchthis-independent/season23combo-$id"
page=wyniki-archiwalne-2022-2023.html
baseline=6c026e7fa8bd5156c6ce8c2e82a5e0c3f29048909f889101568316d785095f56
hash(){ sha256sum -- "$1"|awk '{print $1}'; }
test -d "$web" && test -f "$web/index.html" && test ! -L "$web/index.html"
replace(){
 local t; t=$(mktemp "$web/.season23combo.XXXXXX")
 cp -- "$1" "$t"; chmod 644 "$t";mv -f -- "$t" "$2"
}
clean(){
 test -d "$s" && test ! -L "$s"
 rm -f -- "$s/index.html" "$s/old-index.html" "$s/$page" "$s/SHA256SUMS"
 rmdir -- "$s"
}
rollback(){
 test -d "$s" && test ! -L "$s"
 local h; h=$(hash "$web/index.html")
 [[ "$h" == "$baseline" || "$h" == "$(hash "$s/index.html")" ]]
 if test -f "$web/$page";then test ! -L "$web/$page" && test "$(hash "$web/$page")" = "$(hash "$s/$page")";fi
 if [[ "$h" != "$baseline" ]]; then replace "$s/old-index.html" "$web/index.html"; fi
 rm -f -- "$web/$page"
 clean
}
case "$mode" in
 prepare)
  test "$(hash "$web/index.html")" = "$baseline"
  test ! -e "$web/$page" && test ! -L "$web/$page"
  mkdir -m 700 -- "$s";;
 deploy)
  test -d "$s" && test ! -L "$s"
  cd "$s";sha256sum --strict -c SHA256SUMS
  test "$(hash "$web/index.html")" = "$baseline"
  test ! -e "$web/$page" && test ! -L "$web/$page"
  old=$(wc -c < "$web/index.html")
  test "$(($(wc -c < index.html)+$(wc -c < "$page")-old))" -lt 44000
  cp -p "$web/index.html" old-index.html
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
