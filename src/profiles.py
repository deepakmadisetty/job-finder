import base64,json,re,subprocess,sys,shutil
from pathlib import Path
from finder import DATA,ROOT,read,save
runtime=Path.home()/'.cache/codex-runtimes/codex-primary-runtime/dependencies'
python=next((str(x) for x in [ROOT/'.venv/Scripts/python.exe',ROOT/'.venv/bin/python',runtime/'python/bin/python3'] if x.exists()),sys.executable)
def current():
    return read(DATA/'profile.json',{})

def parse(item):
    ext=item['ext'].lower()
    if ext not in ('txt','md','pdf','docx'):raise ValueError()
    raw=base64.b64decode(item['bytes'],validate=True)
    if len(raw)>8000000:raise ValueError()
    text=subprocess.run([python,str(ROOT/'src/resume.py'),'import',ext],input=raw,capture_output=True,check=True,timeout=30).stdout.decode().strip()
    if not text or len(text)>100000:raise ValueError()
    result={'text':text,'name':text.splitlines()[0].strip('# *')[:90]}
    for key,pattern in [('email',r'[\w.+-]+@[\w.-]+\.\w+'),('phone',r'(?:\+?1[ .-]?)?\(?\d{3}\)?[ .-]\d{3}[ .-]\d{4}'),('linkedin',r'(?:https?://)?(?:www\.)?linkedin.com/in/[\w/-]+'),('github',r'(?:https?://)?github.com/[\w-]+')]:
        m=re.search(pattern,text,re.I)
        result[key]=m[0] if m else ''
    return result

def store(item):
    p={k:item.get(k,'').strip() for k in ('name','city','email','phone','title','company','linkedin','github','roles','locations','exclude','skills','text','highlight','remote','visa')}
    if not all(p[k] for k in ('name','email','roles','text')) or not (p['locations'] or p['remote']):raise ValueError()
    for key in ('ghPreferred', 'ghCountry', 'ghLocation', 'ghAuthorized', 'ghSponsor', 'ghRegions', 'ghSource', 'ghGender', 'ghRace', 'ghVeteran', 'ghOrientation', 'sponsorNow', 'sponsorFuture', 'veteranStatus'):
        if item.get(key):
            p[key]=item[key].strip()[:180]
    old=current()
    if old.get('legacy') and all(p[k]==old[k] for k in ('name','email','text','phone','city','company','title','github','linkedin')):
        p['legacy']=True
    save(DATA/'profile.json',p)
    return p
