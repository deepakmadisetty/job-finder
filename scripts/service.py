import os, plistlib, subprocess, sys
from pathlib import Path

label='local.jobfinder.desktop'
root=Path(__file__).resolve().parents[1]
if (root/'local/agent-label').exists():
    label=(root/'local/agent-label').read_text().strip()
plist=Path.home()/'Library/LaunchAgents'/(label+'.plist')
domain=f'gui/{os.getuid()}'
target=domain+'/'+label
def ctl(*args):
    return subprocess.run(['/bin/launchctl',*args],capture_output=True,text=True)

if __name__=='__main__':
    action=sys.argv[1]
    if action not in ('install','stop','open'):
        sys.exit('Expected install, stop or open')
    if action=='stop':
        if ctl('print',target).returncode==0:
            result=ctl('bootout',target)
            if result.returncode: sys.exit(result.stderr)
        plist.unlink(missing_ok=True)
        sys.exit('Search stopped. Matches and history retained.')
    if ctl('print',target).returncode:
        (root/'local').mkdir(mode=0o700, exist_ok=True)
        plist.parent.mkdir(parents=True,exist_ok=True)
        plist.write_bytes(plistlib.dumps(dict(Label=label,RunAtLoad=True,KeepAlive=True,
              ProgramArguments=[str(root/'.venv/bin/python') if (root/'.venv/bin/python').exists() else '/usr/bin/python3',str(root/'app.py')],
              WorkingDirectory=str(root),StandardErrorPath=str(root/'local/errors.log'),
              StandardOutPath=str(root/'local/search.log'))))
        result=ctl('bootstrap',domain,str(plist))
        if result.returncode: sys.exit(result.stderr)
    if action=='open':
        import time,urllib.request
        url='http://127.0.0.1:8743/'
        for _ in range(30):
            try:
                if b'Job Finder' in urllib.request.urlopen(url,timeout=1).read():
                    subprocess.run(['/usr/bin/open',url],check=True)
                    break
            except OSError:
                pass
            time.sleep(.2)
        else: sys.exit('Check local/errors.log and port 8743')
