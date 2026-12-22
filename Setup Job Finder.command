#!/bin/zsh
set -eu
cd "${0:A:h}"
python3 -m venv .venv
.venv/bin/python -m pip install -r requirements.txt
npm install --ignore-scripts
command -v node > local-node-path.tmp
mkdir -p local
mv local-node-path.tmp local/node-path
/usr/bin/python3 service.py open
