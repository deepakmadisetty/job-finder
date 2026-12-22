#!/bin/sh
set -eu
CDPATH= cd -P "$(dirname "$0")" || exit 1
python3 -c 'import sys; sys.exit(0 if sys.version_info >= (3,11) else "Python 3.11+ required. See docs/Quick-Start.md")'
node -e 'if(Number(process.versions.node.split(".")[0])<22)throw Error("Node.js 22+ required")'
npm --version
python3 -m venv .venv
.venv/bin/python -m pip install -r requirements.txt
npm install --ignore-scripts
mkdir -p local
command -v node > local/node-path
/usr/bin/python3 scripts/service.py open
