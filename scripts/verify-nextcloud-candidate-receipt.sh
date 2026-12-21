#!/usr/bin/env bash
# Verify one trusted local CI candidate receipt, not installation or provenance authenticity.
set -euo pipefail

if [[ $# != 2 || ! "$2" =~ ^[0-9a-f]{40}$ ]]; then
  printf 'Usage: bash verify-nextcloud-candidate-receipt.sh ARTIFACT_DIRECTORY EXPECTED_COMMIT_SHA\n' >&2
  exit 2
fi
expected_sha=$2
unset CDPATH
cd -- "$1"

apps=(nextcloud_anatomy_atlas nextcloud_dicomplus nextcloud_exercise_atlas nextcloud_patients nextcloud_physiotherapy)
for name in SOURCE_SHA BUILD_INFO.txt SHA256SUMS; do
  if [[ ! -f "$name" || -L "$name" || ! -s "$name" ]]; then
    printf 'Missing or empty receipt file: %s\n' "$name" >&2
    exit 1
  fi
done
if ! printf '%s\n' "$expected_sha" | cmp -s -- SOURCE_SHA -; then
  printf 'SOURCE_SHA does not match the expected commit.\n' >&2
  exit 1
fi

export LC_ALL=C
archives=()
for app in "${apps[@]}"; do
  name="./$app.tar.gz"
  if [[ ! -f "$name" || -L "$name" || ! -s "$name" ]]; then
    printf 'Missing or empty candidate archive: %s\n' "$name" >&2
    exit 1
  fi
  archives+=("$name")
done
# Hash only the five expected filenames. The receipt is never an instruction list.
# GitHub CI writes these rows in filename order using the same ./ spelling.
sum=$(sha256sum -- "${archives[@]}")
if ! printf '%s\n' "$sum" | cmp -s -- SHA256SUMS -; then
  printf 'SHA256SUMS does not match the five candidate archives.\n' >&2
  exit 1
fi
printf 'Five candidate archive checksums match %s; installation was not tested.\n' "$expected_sha"
