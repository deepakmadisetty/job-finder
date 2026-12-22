"""Public, read-only job feeds. Normalize to (id, employer, role, place, link, text, date)."""
import sys
import datetime as dt
import json, re, subprocess, time
from urllib.parse import urlencode

BRANDS={'openai':'OpenAI','clickhouse':'ClickHouse','posthog':'PostHog','dbtlabs':'dbt Labs',
        '1password':'1Password','n8n':'n8n','workos':'WorkOS','opensea':'OpenSea',
        'matchgroup':'Match Group','betterup':'BetterUp','livekit':'LiveKit','clickup':'ClickUp',
        'langchain':'LangChain','elevenlabs':'ElevenLabs',
        'runway':'Runway','incident':'incident.io','weaviate':'Weaviate'}
LABELS={'greenhouse':'Greenhouse','ashby':'Ashby','smart':'SmartRecruiters','lever':'Lever'}

def get(url, **params):
    if params:
        url+='?'+urlencode(params)
    r=subprocess.run(['curl.exe' if sys.platform == 'win32' else '/usr/bin/curl','-q','-fsS','--compressed','--max-time','75',url],capture_output=True,check=True)
    return json.loads(r.stdout)

def date(seconds):
    return dt.datetime.utcfromtimestamp(seconds).date().isoformat() if seconds else ''

def public(s,o,clean,allowed,profile=None):
    profile=profile or {}
    roles=[r.strip() for r in profile.get('roles','').split(',') if r.strip()]
    def relevant(title):
        return any(role.lower() in title.lower() for role in roles) if roles else re.search('engineer|developer|devops|sre',title,re.I)

    brand=BRANDS.get(o,o.title())
    if s=='greenhouse':
        for j in get(f'https://boards-api.greenhouse.io/v1/boards/{o}/jobs',content='true')['jobs']:
            yield j['id'],j.get('company_name') or brand,j['title'],j['location']['name'],j['absolute_url'],j.get('content'),j.get('first_published')
    elif s=='ashby':
        for j in get(f'https://api.ashbyhq.com/posting-api/job-board/{o}')['jobs']:
            if j.get('isListed') is False:
                continue
            places=[j.get('location')]+[x.get('location') for x in j.get('secondaryLocations',[])]
            place=' / '.join(filter(None,places))
            if j.get('isRemote') and 'remote' not in place.lower():
                place='Remote '+place
            yield j['id'],brand,j['title'],place,j['applyUrl'],j.get('descriptionPlain'),j.get('publishedAt')
    elif s=='lever':
        for j in get(f'https://api.lever.co/v0/postings/{o}',mode='json'):
            loc=j['categories']
            place=' / '.join(loc.get('allLocations') or [loc.get('location') or ''])
            if j.get('workplaceType')=='remote':
                place='Remote '+place+(' US' if j.get('country')=='US' and not place else '')
            body=' '.join([j.get('descriptionPlain') or '',*[x['content'] for x in j.get('lists',[])],j.get('additionalPlain') or ''])
            yield j['id'],brand,j['text'],place,j['applyUrl'],body,date((j.get('createdAt') or 0)/1000)
    elif s=='smart':
        url=f'https://api.smartrecruiters.com/v1/companies/{o}/postings'
        for offset in range(0,1000,100):
            d=get(url,limit=100,offset=offset,**({'country':'us'} if profile.get('remote')=='us' else {}))
            for j in d['content']:
                loc=j['location']
                place=loc.get('fullLocation') or loc.get('city') or ''
                if loc.get('remote') and not loc.get('hybrid'):
                    place='Remote '+place
                if not allowed(place) or not relevant(j['name']):
                    continue
                detail=get(url+'/'+j['id'])
                desc=' '.join(x.get('text','') or '' for x in detail['jobAd']['sections'].values() if isinstance(x,dict))
                yield j['id'],j['company']['name'],j['name'],place,detail['applyUrl'],desc,j['releasedDate']
            if offset+100>=d['totalFound']:
                break
    elif o=='Himalayas':
        for term in roles[:6] or ('DevOps','Kubernetes','Azure','Site Reliability','Platform Engineer','Java'):
            for page in (1,2):
                d=get('https://himalayas.app/jobs/api/search',q=term,sort='recent',page=page,**({'country':'US'} if profile.get('remote')=='us' else {}))
                for j in d['jobs']:
                    if j.get('expiryDate') and j['expiryDate']<time.time():
                        continue
                    place='Remote '+', '.join(j.get('locationRestrictions') or ['Worldwide'])
                    yield j['guid'].strip('/').split('/')[-1]+'-'+j['companySlug'],j['companyName'],j['title'],place,j['applicationLink'],j['description'],date(j['pubDate'])
                if d['totalCount']<=20:
                    break
    elif o=='Remotive':
        for j in get('https://remotive.com/api/remote-jobs')['jobs']:
            yield j['id'],j['company_name'],j['title'],'Remote '+j['candidate_required_location'],j['url'],j['description'],j['publication_date']
    elif o=='Hacker News':
        base='https://hn.algolia.com/api/v1/'
        stories=get(base+'search_by_date',tags='story,author_whoishiring')['hits']
        threads=[x['objectID'] for x in stories if 'who is hiring?' in x['title'].lower()]
        if not threads:
            raise ValueError('Hiring thread unavailable')
        for tid in threads[:2]:
            for j in get(base+'search',tags='comment,story_'+tid,hitsPerPage=1000)['hits']:
                if str(j['parent_id'])!=tid or time.time()-j['created_at_i']>35*86400:
                    continue
                body=j.get('comment_text') or ''
                heading=clean(re.split(r'<p>|<br',body)[0])[:260]
                parts=[x.strip() for x in heading.split('|')]
                if len(parts)<2 or not 1<len(parts[0])<70:
                    continue
                role=next((p for p in parts[1:] if relevant(p)),None)
                if role:
                    yield j['objectID'],parts[0],role,' | '.join(p for p in parts[1:] if p!=role),'https://news.ycombinator.com/item?id='+j['objectID'],body,j['created_at']
    elif o=='Amazon':
        for q in roles[:3] or ('DevOps','Software Development Engineer','Systems Development Engineer'):
            for offset in (0,100):
                d=get('https://www.amazon.jobs/en/search.json',**{'base_query':q,'result_limit':100,'offset':offset})
                for j in d['jobs']:
                    place=' / '.join(json.loads(x).get('city','') for x in (j.get('locations') or []) if json.loads(x).get('city')) or j['location']
                    body=' '.join(j.get(k) or '' for k in ['description','basic_qualifications','preferred_qualifications'])
                    posted=dt.datetime.strptime(j['posted_date'],'%B %d, %Y').date().isoformat()
                    yield j['id_icims'],j['company_name'],j['title'],place,'https://www.amazon.jobs'+j['job_path'],body,posted
                if d['hits']<=offset+100:
                    break
