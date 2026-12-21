#!/usr/bin/env bash
# SPDX-License-Identifier: MIT
# Exercise termination of our fixture runner with stub Docker only.
set -euo pipefail
root="$(cd -- "$(dirname -- "$0")/.." && pwd -P)"
tmp=$(mktemp -d)
trap 'rm -rf -- "$tmp"' EXIT
mkdir -p "$tmp/bin" "$tmp/packages" "$tmp/tree"

for app in nextcloud_physiotherapy nextcloud_patients nextcloud_dicomplus nextcloud_anatomy_atlas nextcloud_exercise_atlas; do
 d="$tmp/tree/$app"
 mkdir -p "$d"/{appinfo,lib/AppInfo,templates,js/vendor}
 printf '<info><id>%s</id></info>\n' "$app" > "$d/appinfo/info.xml"
 touch "$d"/{appinfo/routes.php,lib/AppInfo/Application.php,templates/main.php,LICENSE}
 touch "$d"/js/vendor/{dicomParser.min.js,dicom-parser.LICENSE}
 tar -C "$tmp/tree" -czf "$tmp/packages/$app.tar.gz" "$app"
done

cat > "$tmp/bin/docker" <<'STUB'
#!/usr/bin/env bash
set -euo pipefail
case "$1" in
 image)
  [[ "$2" == inspect ]]
  echo inspect >> "$TRACE"
  ;;
 run)
  echo run >> "$TRACE"
  echo fixture-owned-container
  ;;
 exec)
  [[ "$2" == fixture-owned-container && "$3" == sh ]]
  echo exec >> "$TRACE"
  : > "$READY"
  for ((i=0;i<400;i++)); do
   if [[ -f "$RELEASE" ]]; then exit 0; fi
   sleep 0.01
  done
  exit 89
  ;;
 rm)
  [[ "$*" == 'rm -fv fixture-owned-container' ]]
  echo cleanup >> "$TRACE"
  [[ "$MODE" != cleanup-fails ]]
  ;;
 *) exit 92;;
esac
STUB
chmod +x "$tmp/bin/docker"
export PATH="$tmp/bin:$PATH"
export TRACE="$tmp/trace" READY="$tmp/ready" RELEASE="$tmp/release"
export PHYSIO_REAL_DB_TEST=0 PHYSIO_REAL_HTTP_TEST=0 PHYSIO_REAL_RESTART_TEST=0

for mode in normal cleanup-fails; do
 : > "$TRACE"
 rm -f -- "$READY" "$RELEASE"
 MODE="$mode" bash "$root/scripts/smoke-nextcloud-install.sh" "$tmp/packages" \
   > "$tmp/stdout" 2> "$tmp/stderr" &
 runner=$!
 for ((i=0;i<400;i++)); do
  [[ ! -f "$READY" ]] || break
  sleep 0.01
 done
 if [[ ! -f "$READY" ]]; then
  : > "$RELEASE"
  wait "$runner" || :
  echo 'Fixture did not reach owned-container setup' >&2
  exit 1
 fi
 # Only signal the child PID started above. Let its mock foreground command finish.
 kill -TERM "$runner"
 : > "$RELEASE"
 status=0
 wait "$runner" || status=$?
 [[ "$status" == 143 ]]
 [[ "$(cat "$TRACE")" == $'inspect\nrun\nexec\ncleanup' ]]
 ! grep -Fq 'PASS:' "$tmp/stdout"
 if [[ "$mode" == cleanup-fails ]]; then
  grep -Fxq 'Error: disposable container cleanup failed' "$tmp/stderr"
 else
  [[ ! -s "$tmp/stderr" ]]
 fi
done
echo 'TERM retains status 143 and attempts cleanup exactly once (mock Docker).'
