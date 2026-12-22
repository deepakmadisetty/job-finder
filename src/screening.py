"""Conservative job-level evidence, historical name matching, and repost grouping."""
import re
from collections import defaultdict
from urllib.parse import urlsplit, parse_qsl, urlencode

def words(s):
    return ' '.join(re.findall(r'[a-z0-9]+',s.lower()))

def employer(s):
    s=re.sub(r'\b(job board|careers)$','',s.lower()).strip()
    return re.sub(r'(?:\s+(?:incorporated|inc|llc|ltd|limited|corp|corporation|pllc|lp|co))+$','',words(s)).replace(' ','')

def index_history(rows):
    names=defaultdict(dict)
    for name,count in rows.items():
        names[employer(name)][name]=count
    return names

# Only link brand names to legal entities that are clearly identifiable.
ALIASES={'doordashusa':'doordash','openai':'openaiopco','zoominfo':'zoominfotechnologies',
         'matchgroup':'matchgroup','amazonwebservices':'amazonwebservices'}
AMBIGUOUS={'via','clear','block','remote','next','magic','plane','zip','polar','wise','core','linear','ramp','render','writer','frontier','neon','fig','x','incident','affirmative','scale','persona','gamma','bolt','hive','alloy','bridge','convex','pilot'}
SIGNAL=r'(?:\bsponsor(?:ships?|ed|ing|s)?\b|\bh[ -]?1[ -]?b\b|\bvisas?\b|\bimmigration\b)'
NEGATIVE=[
 r"\b(?:no|without|unable to|cannot|can not|can.t|do not|don not|does not|will not|won.t|not able to|not eligible for|not offering|not available for|not providing|not support|not currently|not in a position to|don.t|doesn.t)\b.{0,90}?\bsponsor(?:ships?|ed|ing|s)?\b",
 r'\b(?:sponsorship|sponsoring|visa support|h[ -]?1b(?: visas?| transfers?)?)\b.{0,52}?\b(?:not (?:currently )?(?:available|offered|provided|supported|possible|eligible|permitted|considered)|unavailable|cannot be (?:provided|offered))',
 r'\b(?:no|cannot (?:accept|transfer|support)|unable to (?:accept|support)|not eligible for)\s+(?:new )?h[ -]?1b',
 r'\b(?:be (?:a )?(?:u\.?s\.?|united states) citizens?|u\.?s\.? citizen per government|u\.?s\.? citizens? only|citizenship.{0,65}?(?:is |are )?required)\b',
 r'\b(?:not|never) (?:now or in the future )?require.{0,35}sponsorship',
]
YES=[
 r'\b(?:we|company|employer) (?:do |will |can |are (?:able|willing) to |actively )?(?:provide|offer|support|sponsor|sponsors|offers|provides)\b.{0,42}(?:visa sponsorship|work visas?|h[ -]?1b|immigration sponsorship|employment sponsorship)',
 r'\b(?:visa sponsorship|immigration sponsorship|employment visa sponsorship|h[ -]?1b (?:sponsorship|transfers?|visas?))\s*(?:is |are |: |will be )?(?:available|offered|provided|supported|welcome|accepted|yes)\b',
 r'\b(?:provide|offer|support|offers|provides) (?:employment |work )?visa sponsorship\b',
 r'\b(?:we (?:can |will )?sponsor (?:work )?visas?|we (?:can |will )?sponsor (?:qualified |eligible )?candidates for (?:work )?visas?)\b',
]
UNCERTAIN=r'\b(?:may|might|possibly|case.by.case|depending|potentially|currently exploring|some roles|certain (?:jobs|roles|positions)|not guaranteed|if eligible)\b'
H1=r'\bh[ -]?1[ -]?b\b'

def assess(job,history):
    body=re.sub(r'\s+',' ',job['body'].replace('’',"'").replace('‑','-').replace('–','-'))
    key=employer(job['company'])
    hist=history.get(ALIASES.get(key,key),{}) if len(key)>3 and key not in AMBIGUOUS else {}
    job.update(history=hist,visa='history' if hist else 'unknown',evidence='')
    offers=[]
    transfer=re.search(r'(?:may|can|will|consider|accept|support) (?:sponsor |consider |support |accept )?(?:existing )?(?:visa|h[ -]?1b) transfers?',body,re.I)
    if transfer and not re.search(r'(?:not|never|cannot)\s*$',body[:transfer.start()],re.I):
        job.update(visa='conditional',evidence=body[max(0,transfer.start()-110):transfer.end()+60])
    for sentence in re.split(r'(?<!U\.S\.)(?<!U\.K\.)(?<=[.!?;])\s+',body,flags=re.I):
        if not re.search(SIGNAL+'|citizen',sentence,re.I):
            continue
        t=sentence.lower()
        if not re.search(r'h[ -]?1b|immigration|visas?\b|work authoriz|work permit|citizens?\b|citizenship.{0,65}required|employment sponsorship|sponsorship (?:is |not |available)|without (?:any |employer )?sponsorship|require sponsorship|unable to sponsor|do not sponsor|no sponsorship|not eligible for sponsorship|need sponsorship|cannot sponsor|offer sponsorship',t):
            continue
        def excerpt(m):
            return sentence[max(0,m.start()-75):m.end()+95].strip()
        neg=next((m for p in NEGATIVE if (m:=re.search(p,t))),None)
        pos=next((m for p in YES if (m:=re.search(p,t))),None)
        if neg and re.search(r'citizenship (?:is )?not required|not (?:need to |required to )?be (?:a )?u\.?s\.? citizen',t):
            continue
        if neg and re.search('outside of engineering|also encouraged to apply|except for engineering',t):
            job.update(visa='unknown',evidence=excerpt(neg))
            continue
        if neg and transfer and job['visa']=='conditional' and 'new' in t and 'citizen' not in t:
            continue
        if neg and not t.endswith('?'):
            job.update(visa='blocked',evidence=excerpt(neg))
            return
        if pos and not re.search(UNCERTAIN,t) and not t.endswith('?') and not re.search(r'\b(?:not|never|cannot|no|unable)\b',t):
            offers.append(('h1b' if re.search(H1,pos.group()) else 'visa',excerpt(pos)))
        elif re.search(r'case.by.case|may (?:offer|provide|sponsor|consider)|willing to consider',t) and 'sponsor' in t:
            job.update(visa='conditional',evidence=excerpt(re.search(SIGNAL,t)))
        elif not job['evidence']:
            job['evidence']=excerpt(re.search(SIGNAL+'|citizen',t))
    if offers and job['visa']!='conditional':
        job['visa'],job['evidence']=min(offers)

def canonical(url):
    p=urlsplit(url)
    query=sorted((k,v) for k,v in parse_qsl(p.query) if not k.lower().startswith(('utm_','gh_src','source','referrer','lever-source','ref_src')))
    return ((p.hostname or '').removeprefix('www.'),re.sub(r'/(apply|application)$','',p.path.rstrip('/')),urlencode(query),p.fragment)

def shingles(text):
    tokens=words(text).split()[:850]
    return set(zip(tokens,tokens[1:],tokens[2:],tokens[3:],tokens[4:]))

def group(jobs,history,states):
    by_url,by_body,buckets={}, {}, defaultdict(list)
    groups=defaultdict(list)
    for key,j in jobs.items():
        j.pop('copies',None)
        j.pop('duplicate',None)
        if j['status']!='open':
            continue
        assess(j,history)
        org=employer(j['company'])
        title=re.sub(r'\bsr\b','senior',words(j['title']))
        title=re.sub(r'\b(remote|usa|us|united states)\b','',title).strip()
        url=canonical(j['url'])
        content=words(j['body'])
        bucket=(org,title)
        long=len(content)>420
        exact=(org,content)
        parent=by_url.get(url) or (by_body.get(exact) if long else None)
        if not parent and long:
            for other in buckets[bucket]:
                a,b=shingles(content),shingles(jobs[other]['body'])
                if a and len(a & b)/len(a | b)>=0.83 and (jobs[other]['source']!=j['source'] or words(jobs[other]['place'])==words(j['place'])):
                    parent=other
                    break
        if parent and by_url.get(url)!=parent and words(jobs[parent]['title'])!=words(j['title']):
            a=set(words(jobs[parent]['title']).split())
            b=set(words(j['title']).split())
            if len(a & b)<0.5*min(len(a),len(b)) or (a^b)&{'junior','senior','staff','principal','ii','iii','iv'}:
                parent=None
        parent=parent or key
        groups[parent].append(key)
        by_url[url]=parent
        if long:
            by_body[exact]=parent
            if parent==key:
                buckets[bucket].append(parent)

    for members in groups.values():
        if len(members)==1:
            continue
        def priority(k):
            return (dict(Applied=4,Hidden=3,Saved=2).get(states.get(k,{}).get('state'),0),
                    not k.startswith('extra:'),len(jobs[k]['body']))
        winner=max(members,key=priority)
        primary=jobs[winner]
        primary['copies']=[]
        for k in members:
            if k==winner:
                continue
            other=jobs[k]
            other['duplicate']=winner
            primary['copies'].append({x:other[x] for x in ['source','place','url','title']})
            if other['visa']=='blocked' and primary['visa']!='blocked':
                primary.update(visa='blocked',evidence=other['source']+' — '+other['evidence'])
