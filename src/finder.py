import sources, screening
import concurrent.futures as futures
import datetime as dt
import html, json, re, subprocess, os, tempfile, threading
from pathlib import Path
from urllib.parse import urlsplit

ROOT = Path(__file__).resolve().parents[1]
DATA = ROOT / 'local'
DATA.mkdir(mode=0o700, exist_ok=True)
LOCK = threading.Lock()


def read(path, fallback=None):
    return json.loads(path.read_text(encoding='utf-8')) if path.exists() else fallback


def save(path, obj):
    with tempfile.NamedTemporaryFile('w', encoding='utf-8', dir=path.parent, delete=False) as f:
        json.dump(obj, f, ensure_ascii=False)
    os.replace(f.name, path)


def clean(s):
    return ' '.join(html.unescape(re.sub('<[^>]*>', ' ', html.unescape(s or ''))).split())


def has(words, s):
    return any(re.search(r'(?<!\w)' + re.escape(w) + r'(?!\w)', s, re.I) for w in words)


def location_ok(place, mode):
    p = place.lower().replace('u.s.', 'us')
    texas = has(['dallas','fort worth','plano','dfw','irving','richardson','frisco','addison','westlake, tx','carrollton','houston','austin','round rock','the woodlands','sugar land','katy','cedar park','southlake','grapevine','mckinney','allen, tx','lewisville','arlington, tx','spring, tx'], p)
    us = has(['us','usa','united states'], p)
    if mode == 'us':
        return us or texas or bool(re.search(r', (?:AL|AK|AZ|AR|CA|CO|CT|DE|FL|GA|HI|ID|IL|IN|IA|KS|KY|LA|ME|MD|MA|MI|MN|MS|MO|MT|NE|NV|NH|NJ|NM|NY|NC|ND|OH|OK|OR|PA|RI|SC|SD|TN|TX|UT|VT|VA|WA|WV|WI|WY|DC)\b', place))
    if mode=='texas_remote' and texas:
        return True
    if 'remote' not in p:
        return False
    # A remote flag may still specify a single office or an out-of-state work location.
    p=re.sub(r'\bus-[a-z]{2}-[^/;|]+','',p)
    p=re.sub(r'\b(?:us|usa|united states)\s*[-:,]\s*(?:california|new york|washington|ca|ny|wa)\b','',p)
    p=re.sub(r'\b(?:[a-z]{2}|washington|california|new york|san francisco|seattle|san antonio|florida|colorado|massachusetts),\s*united states\b','',p)
    if re.search(r'\b(?:san antonio|california only|hub cities)\b',p) and not re.search(r'\b(?:us|usa|united states) \(remote\)',p):
        return False
    return has(['us','usa','united states','texas','tx','worldwide','global'],p)


SKILLS = {'Azure':9,'Kubernetes':8,'Java':8,'CI/CD':6,'AKS':6,'Helm':5,'Docker':4,
          'TypeScript':3,'React':3,'SQL':3,'Bash':4,'observability':4,'PagerDuty':4,'Linux':3}


def terms(s):
    return [x.strip() for x in s.split(',') if x.strip()]

def allowed_place(place,cfg):
    p=cfg.get('profile')
    if not p:return location_ok(place,cfg['location'])
    if has(terms(p['locations']),place):return True
    if not has(['remote'],place):return False
    return p['remote']=='any' or (p['remote']=='us' and has(['US','United States','USA','worldwide','global'],place.replace('U.S.','US')))

def match(title, place, body, cfg):
    p=cfg.get('profile')
    if p:
        role=next((x for x in terms(p['roles']) if has([x],title.replace('-',' ')) or has([x],title)),None)
        if not role or has(terms(p['exclude']),title) or not allowed_place(place,cfg):return
        skills=[x for x in terms(p['skills']) if has([x],title+' '+body)]
        return dict(track=role,skills=skills,score=30+min(60,7*len(skills)),check=[],years='')

    t = re.sub('[-/–,]', ' ', title.lower())
    if not location_ok(place, cfg['location']) or has(cfg['exclude'], t):
        return
    if not re.search(r'\b(engineer|developer|sre|devops)\b', t):
        return
    direct = has(cfg['roles'], t)
    if not direct and not (has(['software engineer','software developer','software development engineer','systems development engineer'], t) and has(['java','azure','kubernetes'], body)):
        return
    skills = [w for w in SKILLS if has([w], title+' '+body)]
    primary = has(['devops','platform','sre','site reliability','infrastructure','cloud engineer','release engineer','production engineer','build engineer'],t)
    if not primary and not has(['java','azure','kubernetes'],body):
        return
    score = (43 if primary else 29 if direct else 18) + sum(SKILLS[w] for w in skills)
    if has(['senior','sr','ii','iii'], t):
        score += 8
    if has(['staff','lead'], t):
        score -= 15
    years = re.search(r'\b(\d{1,2})(?:\s*[-–]\s*\d+)?\+? years? (?:of )?.{0,130}',body,re.I)
    if years and int(years[1]) > 5:
        score -= min(18, 4*(int(years[1])-5))
    check = [w for w in ['Terraform','AWS','GCP','Python','Golang','Rust','Kafka','C++','Ansible'] if has([w],body)]
    if re.search(r'\bGo(?:,|/| or | programming| development|\s*\()',body):
        check.append('Go')
    if not has(['Azure','Java','AKS'],body):
        score -= 7
    if has(['staff'],t):
        score -= 6
    return dict(check=check, years=years[0] if years else '', track="Infrastructure" if primary else "Software", skills=skills, score=score)


def fetch(source, org, cfg):
    results = {}
    def allowed(place):
        return place and allowed_place(place,cfg)
    for uid,company,title,place,link,raw,posted in sources.public(source,org,clean,allowed,cfg.get("profile")):
        if not allowed(place) or not link or not title or not company:
            continue
        body=clean(raw)
        m=match(title,place,body,cfg)
        if m and urlsplit(link).scheme=='https' and urlsplit(link).hostname:
            key=f'{source}:{org}:{uid}'
            results[key]=dict(m,title=title.strip(),place=place,url=link,body=body,company=company.strip(),
                              source=sources.LABELS.get(source,org),posted=(posted or '')[:10])
    return results


def scan():
    cfg = read(ROOT/'config/settings.json')
    p=read(DATA/'profile.json',{})
    if p:
        cfg['profile']=p
    old = read(DATA/'jobs.json',{}).get('jobs',{})
    now = dt.datetime.now().isoformat(timespec='seconds')
    jobs, failures = {}, {}
    with futures.ThreadPoolExecutor(6) as pool:
        work = {pool.submit(fetch,s,o,cfg):s+':'+o for s in ['extra','smart','lever','ashby','greenhouse'] for o in cfg.get(s,[])}
        for future in futures.as_completed(work):
            board = work[future]
            try:
                jobs.update(future.result())
            except Exception as e:
                failures[board] = (e.stderr.decode().strip() if isinstance(e,subprocess.CalledProcessError) else str(e))
    for key, job in jobs.items():
        job.update(first=old.get(key,{}).get('first',now), last=now, status='open')
    for key, job in old.items():
        if key not in jobs:
            job['status'] = 'unverified' if key.rsplit(':',1)[0] in failures else 'inactive'
            jobs[key] = job
    screening.group(jobs,screening.index_history(read(ROOT/'data/history.json',{})),read(DATA/'states.json',{}))
    counts = {}
    for j in jobs.values():
        if j['status']=='open':
            counts[j['source']]=counts.get(j['source'],0)+1
    save(DATA/'jobs.json', dict(time=now,total=len(work),failures=failures,jobs=jobs,counts=counts))
    print(now, len(work)-len(failures),'boards checked,',sum(j['status']=='open' for j in jobs.values()),'matches',flush=True)


if __name__ == '__main__':
    scan()
