#!/usr/bin/env bash
# SPDX-License-Identifier: MIT
# Check read-only help and literal path handling without invoking real Docker.
set -euo pipefail
root="$(cd -- "$(dirname -- "${BASH_SOURCE[0]}")/.." && pwd -P)"
tmp="$(mktemp -d)"
trap 'rm -rf -- "$tmp"' EXIT
cd -- "$tmp"
mkdir bin -- --help -h
cat >bin/docker <<'STUB'
#!/usr/bin/env bash
printf '%s\n' "$1" >> "$MOCK_LOG"
exit 73
STUB
chmod +x bin/docker
export PATH="$tmp/bin:$PATH" MOCK_LOG="$tmp/invocations"
script="$root/scripts/smoke-nextcloud-install.sh"
usage='Usage: bash scripts/smoke-nextcloud-install.sh PACKAGE_DIR [LOCAL_IMAGE [EXPECTED_VERSION]]'
for flag in --help -h; do
 PHYSIO_REAL_DB_TEST=invalid bash "$script" "$flag" >stdout 2>stderr
 grep -Fxq "$usage" stdout
 grep -Fq 'no automatic image pull' stdout
 grep -Fq 'PHYSIO_REAL_RESTART_TEST' stdout
 [[ ! -s stderr && ! -e "$MOCK_LOG" ]]
 rc=0
 bash "$script" "$flag" extra >stdout 2>stderr || rc=$?
 [[ "$rc" == 2 && ! -s stdout && ! -e "$MOCK_LOG" ]]
 grep -Fxq "$usage" stderr
done
# Explicit relative paths named like a flag still enter normal preflight.
for directory in ./--help ./-h; do
 : > "$MOCK_LOG"
 rc=0
 bash "$script" "$directory" >stdout 2>stderr || rc=$?
 [[ "$rc" == 2 && "$(cat "$MOCK_LOG")" == image ]]
 grep -Fq 'no automatic pull' stderr
done
echo 'Six synthetic help, invalid-option and literal-path checks passed.'
