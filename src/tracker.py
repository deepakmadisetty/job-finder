import base64
import datetime as dt
import re
import uuid
from finder import read, save

STAGES = ('Applied','Interview','Offer','Rejected')
TYPES = {'pdf':'application/pdf','txt':'text/plain; charset=utf-8',
         'docx':'application/vnd.openxmlformats-officedocument.wordprocessingml.document','doc':'application/msword'}

def archive(data, files):
    docs={}
    folder=data/'documents'
    for role,item in files.items():
        if role not in ('Resume','Letter') or not isinstance(item,dict):
            raise ValueError()
        ext=item['ext']
        if ext not in TYPES:
            raise ValueError()
        raw=base64.b64decode(item['bytes'],validate=True)
        if not 0<len(raw)<=8000000:
            raise ValueError()
        folder.mkdir(mode=0o700,exist_ok=True)
        name=uuid.uuid4().hex+'.'+ext
        (folder/name).write_bytes(raw)
        docs[role]=name
    return docs

def update(data,key,action,files=None,automatic=False):
    states=read(data/'states.json',{})
    item=states.get(key,{})
    now=dt.datetime.now().astimezone().isoformat(timespec='seconds')
    log=item.setdefault('events',[])
    if item.get('state') in STAGES and not item.get('submitted'):
        item['submitted']=item['date']
        log.append(dict(at=item['date'],action='Applied'))
    if automatic and item.get('submitted'):
        return item
    if action in STAGES:
        if not item.get('submitted'):
            if action!='Applied':
                raise ValueError()
            item['submitted']=now
        item.update(state=action,date=item['submitted'][:10])
    elif action in ('Followed up','Documents'):
        if not item.get('submitted'):
            raise ValueError()
        if action=='Followed up':
            item['followed']=now
    elif action in ('Inbox','Saved','Hidden','Undo application'):
        if item.get('submitted') and action!='Undo application':
            raise ValueError()
        item.update(state='Inbox' if action=='Undo application' else action,date=now[:10])
        for field in ('submitted','followed','docs'):
            item.pop(field,None)
    else:
        raise ValueError()
    docs=archive(data,files or {})
    if docs:
        item.setdefault('docs',{}).update(docs)
    log.append(dict(at=now,action=action,automatic=automatic,docs=docs))
    states[key]=item
    save(data/'states.json',states)
    return item
