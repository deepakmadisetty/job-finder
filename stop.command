#!/bin/sh
CDPATH= cd -P "$(dirname "$0")" || exit 1
/usr/bin/python3 scripts/service.py stop
