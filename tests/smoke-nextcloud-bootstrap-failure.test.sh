#!/usr/bin/env bash
# SPDX-License-Identifier: MIT
# Exercise failure and cleanup before PHP or an app package reaches the container.
set -euo pipefail
root="$(cd -- "$(dirname -- "$0")/.." && pwd -P)"
tmp=$(mktemp -d)
trap 'rm -rf -- "$tmp"' EXIT
mkdir -p "$tmp/bin" "$tmp/tree" "$tmp/packages"
apps=(nextcloud_physiotherapy nextcloud_patients nextcloud_dicomplus nextcloud_anatomy_atlas nextcloud_exercise_atlas)
for app in "${apps[@]}"; do
 d="$tmp/tree/$app"
 mkdir -p "$d"/{appinfo,lib/AppInfo,templates,js/vendor}
 printf '<info><id>%s</id></info>\n' "$app" >"$d/appinfo/info.xml"
 touch "$d"/{appinfo/routes.php,lib/AppInfo/Application.php,templates/main.php,LICENSE}
 touch "$d"/js/vendor/{dicomParser.min.js,dicom-parser.LICENSE}
 tar -C "$tmp/tree" -czf "$tmp/packages/$app.tar.gz" "$app"
done

cat >"$tmp/bin/docker" <<'STUB'
#!/usr/bin/env bash
set -euo pipefail
case "$1" in
 image) [[ "$2" == inspect ]]; printf 'inspect\n' >>"$TRACE";;
 run)
  [[ " $* " == *' --network none '* && " $* " == *' --pull=never '* ]]
  printf 'launch\n' >>"$TRACE"
  printf 'fixture-bootstrap\n';;
 exec)
  [[ "$#" -eq 5 && "$2 $3 $4" == 'fixture-bootstrap sh -ec' ]]
  [[ "$5" == *'/usr/src/nextcloud/occ'* ]]
  printf 'bootstrap\n' >>"$TRACE"
  printf 'Synthetic bootstrap failure\n' >&2
  exit 61;;
 rm)
  [[ "$*" == 'rm -fv fixture-bootstrap' ]]
  printf 'cleanup\n' >>"$TRACE"
  if [[ "$CLEANUP_FAIL" == 1 ]]; then exit 62; fi;;
 *) printf 'unexpected %s\n' "$1" >>"$TRACE"; exit 91;;
esac
STUB
chmod +x "$tmp/bin/docker"
export PATH="$tmp/bin:$PATH" TRACE="$tmp/trace"
printf 'inspect\nlaunch\nbootstrap\ncleanup\n' >"$tmp/expected"
for failed_cleanup in 0 1; do
 : >"$TRACE"
 rc=0
 CLEANUP_FAIL="$failed_cleanup" bash "$root/scripts/smoke-nextcloud-install.sh" "$tmp/packages" \
   >"$tmp/out" 2>"$tmp/err" || rc=$?
 test "$rc" -eq 61
 cmp "$tmp/expected" "$TRACE"
 grep -Fxq 'Synthetic bootstrap failure' "$tmp/err"
 grep -Fxq 'Error: could not initialize disposable Nextcloud filesystem (exit 61)' "$tmp/err"
 if [[ "$failed_cleanup" == 1 ]]; then
  grep -Fxq 'Error: disposable container cleanup failed' "$tmp/err"
 elif grep -Fq 'cleanup failed' "$tmp/err"; then
  exit 1
 fi
 if grep -Fq 'PASS:' "$tmp/out"; then exit 1; fi
done
echo 'Initial filesystem and simultaneous cleanup failures are distinguished (mock only).'
