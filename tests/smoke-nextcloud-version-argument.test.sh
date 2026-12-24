#!/usr/bin/env bash
# SPDX-License-Identifier: MIT
# Check the version argument without a daemon, image, package or live server.
set -euo pipefail
root="$(cd -- "$(dirname -- "${BASH_SOURCE[0]}")/.." && pwd -P)"
tmp=$(mktemp -d)
trap 'rm -rf -- "$tmp"' EXIT
mkdir -p "$tmp/bin" "$tmp/empty packages"
cat > "$tmp/bin/docker" <<'STUB'
#!/usr/bin/env bash
printf '%s\n' "$*" >> "$MOCK_LOG"
# Stop the valid control at image inspection, before anything is created.
exit 1
STUB
chmod +x "$tmp/bin/docker"
export PATH="$tmp/bin:$PATH" MOCK_LOG="$tmp/docker.log"
export PHYSIO_REAL_DB_TEST=0 PHYSIO_REAL_HTTP_TEST=0 PHYSIO_REAL_RESTART_TEST=0
script="$root/scripts/smoke-nextcloud-install.sh"

for malformed in '27' '27.1' '27.1.x' 'v27.1.11' '27.1.11-apache' ' 27.1.11'; do
 : > "$MOCK_LOG"
 status=0
 bash "$script" "$tmp/empty packages" 'synthetic:tracking' "$malformed" \
   > "$tmp/stdout" 2> "$tmp/stderr" || status=$?
 [[ "$status" == 2 ]]
 [[ ! -s "$MOCK_LOG" && ! -s "$tmp/stdout" ]]
 printf '%s\n' 'Expected exact server version' | cmp - "$tmp/stderr"
done

: > "$MOCK_LOG"
status=0
bash "$script" "$tmp/empty packages" 'synthetic:tracking' '27.1.11' \
   > "$tmp/stdout" 2> "$tmp/stderr" || status=$?
[[ "$status" == 2 ]]
[[ ! -s "$tmp/stdout" ]]
printf '%s\n' 'image inspect synthetic:tracking' | cmp - "$MOCK_LOG"
printf '%s\n' 'Required trusted image not present locally; no automatic pull' | cmp - "$tmp/stderr"
echo 'Invalid expected versions stop before Docker; exact version reaches only the mocked image check.'
