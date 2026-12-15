#!/usr/bin/env bash
set -euo pipefail
cd -- "$(dirname -- "$0")"
npm install --ignore-scripts --no-audit --no-fund --save=false
mkdir -p js/vendor
install -m 0644 node_modules/dicom-parser/dist/dicomParser.min.js js/vendor/dicomParser.min.js
install -m 0644 node_modules/dicom-parser/LICENSE js/vendor/dicom-parser.LICENSE
