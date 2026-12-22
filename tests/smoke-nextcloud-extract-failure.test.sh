#!/usr/bin/env bash
# SPDX-License-Identifier: MIT
# Simulate an extraction-stage failure without opening a real container.
set -euo pipefail
root="$(cd -- "$(dirname -- "$0")/.." && pwd -P)"
tmp=$(mktemp -d)
trap 'rm -rf -- "$tmp"' EXIT
packages="$tmp/paczki próbne"
mkdir -p "$tmp/bin" "$tmp/tree" "$packages"
apps=(nextcloud_physiotherapy nextcloud_patients nextcloud_dicomplus nextcloud_anatomy_atlas nextcloud_exercise_atlas)
for app in "${apps[@]}"; do
 d="$tmp/tree/$app"
 mkdir -p "$d"/{appinfo,lib/AppInfo,templates,js/vendor}
 printf '<info><id>%s</id></info>\n' "$app" > "$d/appinfo/info.xml"
 touch "$d"/{appinfo/routes.php,lib/AppInfo/Application.php,templates/main.php,LICENSE}
 touch "$d"/js/vendor/{dicomParser.min.js,dicom-parser.LICENSE}
 tar -C "$tmp/tree" -czf "$packages/$app.tar.gz" "$app"
done

cat > "$tmp/bin/docker" <<'STUB'
#!/usr/bin/env bash
set -euo pipefail
case "$1" in
 image) [[ "$2" == inspect ]];;
 run) printf 'fixture-container\n';;
 rm)
  printf 'cleanup:%s\n' "$*" >> "$TRACE"
  [[ "$*" == 'rm -fv fixture-container' ]];;
 cp)
  app="${2##*/}"
  printf 'copy:%s\n' "$app" >> "$TRACE"
  [[ "$3" == "fixture-container:/tmp/$app" ]]
  ;;
 exec)
  shift
  if [[ "$1" == -i ]]; then
   cat >/dev/null
  elif [[ "$1" == -u ]]; then
   shift 7
   case "$1" in
    app:enable) printf 'enable:%s\n' "$2" >> "$TRACE";;
    app:disable) printf 'disable:%s\n' "$2" >> "$TRACE";;
    app:list|status) echo '{}';;
    maintenance:install|config:system:set) :;;
    *) exit 92;;
   esac
  elif [[ "$1 $2" == 'fixture-container php' ]]; then
   printf 'fixture-only-password\n'
  elif [[ "$1 $2" == 'fixture-container sh' ]]; then
   if [[ "$#" == 6 ]]; then
    printf 'extract:%s\n' "$6" >> "$TRACE"
    if [[ "$6" == "${FAIL_EXTRACT:-}" ]]; then
     printf 'Synthetic extraction failure: %s\n' "$6" >&2
     exit 69
    fi
   fi
  else
   exit 93
  fi;;
 *) exit 94;;
esac
STUB
chmod +x "$tmp/bin/docker"
export PATH="$tmp/bin:$PATH" TRACE="$tmp/trace"
export PHYSIO_REAL_DB_TEST=0 PHYSIO_REAL_HTTP_TEST=0 PHYSIO_REAL_RESTART_TEST=0
script="$root/scripts/smoke-nextcloud-install.sh"

for index in 0 3; do
 app="${apps[index]}"
 : > "$TRACE"
 status=0
 FAIL_EXTRACT="$app" bash "$script" "$packages" > "$tmp/result" 2>&1 || status=$?
 [[ "$status" == 69 ]]
 grep -Fxq "Synthetic extraction failure: $app" "$tmp/result"
 ! grep -Fq 'PASS:' "$tmp/result"
 [[ $(grep -c '^copy:' "$TRACE") == $((index+1)) ]]
 [[ $(grep -c '^extract:' "$TRACE") == $((index+1)) ]]
 [[ $(grep -c '^enable:' "$TRACE" || true) == "$index" ]]
 grep -Fxq "copy:$app.tar.gz" "$TRACE"
 grep -Fxq "extract:$app" "$TRACE"
 ! grep -Fxq "enable:$app" "$TRACE"
 ! grep -q '^disable:' "$TRACE"
 [[ $(grep -Fxc 'cleanup:rm -fv fixture-container' "$TRACE") == 1 ]]
 echo "Stopped after mock extraction failure for $app."
done
: > "$TRACE"
FAIL_EXTRACT='' bash "$script" "$packages" > "$tmp/retry" 2>&1
grep -Fq 'PASS: fresh SQLite installation' "$tmp/retry"
[[ $(grep -c '^copy:' "$TRACE") == 5 ]]
[[ $(grep -c '^extract:' "$TRACE") == 5 ]]
[[ $(grep -c '^enable:' "$TRACE") == 10 ]]
[[ $(grep -Fxc 'cleanup:rm -fv fixture-container' "$TRACE") == 1 ]]
echo 'Explicit retry reached all five synthetic extractions and cleanup.'
