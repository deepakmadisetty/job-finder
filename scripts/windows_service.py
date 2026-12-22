"""Manage a per-user Windows background process without admin privileges."""
import os
from pathlib import Path
import subprocess
import sys
import time
import urllib.request
import webbrowser

ROOT = Path(__file__).resolve().parents[1]
DATA = ROOT / 'local'
URL = 'http://127.0.0.1:8743/'
STOP = DATA / 'stop.request'


def startup(enable):
    import winreg
    key = r'Software\Microsoft\Windows\CurrentVersion\Run'
    with winreg.CreateKey(winreg.HKEY_CURRENT_USER, key) as run:
        if enable:
            command = subprocess.list2cmdline([
                str(Path(sys.executable).with_name('pythonw.exe')),
                str(Path(__file__).resolve()), 'login'])
            if len(command) > 260:
                sys.exit('Move Job Finder to a shorter folder path and rerun setup.cmd.')
            winreg.SetValueEx(run, 'JobFinder', 0, winreg.REG_SZ, command)
        else:
            try:
                winreg.DeleteValue(run, 'JobFinder')
            except FileNotFoundError:
                pass


def running():
    try:
        with urllib.request.urlopen(URL, timeout=1) as response:
            return b'Job Finder' in response.read()
    except OSError:
        return False


def main(action):
    DATA.mkdir(exist_ok=True)
    if action == 'stop':
        startup(False)
        STOP.touch()
    elif action in ('open', 'login'):
        if not running():
            STOP.unlink(missing_ok=True)
            with (DATA/'errors.log').open('ab') as log:
                subprocess.Popen([str(ROOT/'.venv/Scripts/python.exe'), '-X', 'utf8',
                                  str(ROOT/'app.py')], cwd=ROOT, stdin=subprocess.DEVNULL,
                                 stdout=log, stderr=log, creationflags=subprocess.CREATE_NO_WINDOW)
    else:
        sys.exit('Expected open, login or stop')
    for _ in range(50):
        if running() == (action != 'stop'):
            if action == 'open':
                startup(True)
                if not webbrowser.open(URL):
                    print('Open', URL)
            return
        time.sleep(.2)
    sys.exit('Check local/errors.log and port 8743.')


if __name__ == '__main__':
    main(sys.argv[1])
