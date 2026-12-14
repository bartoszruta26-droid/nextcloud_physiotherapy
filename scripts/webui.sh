#!/usr/bin/env bash
set -euo pipefail
root="$(cd -- "$(dirname -- "${BASH_SOURCE[0]}")/.." && pwd)"
cd "$root"
test -x build/physio-tui || { echo "Build first: cmake -S . -B build && cmake --build build" >&2; exit 1; }
exec php -S 127.0.0.1:8765 -t clients/webui
