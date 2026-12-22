import profiles, shutil, os
import re, json, sys, subprocess, tempfile
from pathlib import Path

RUNTIME=Path.home()/'.cache/codex-runtimes/codex-primary-runtime/dependencies'
ROOT=Path(__file__).resolve().parents[1]

def plan(job):
    title=job['title'].lower()
    body=job['body'].lower()
    def weight(term):
        pattern=r'(?<!\w)'+re.escape(term.lower())+r'(?!\w)'
        return 10*bool(re.search(pattern,title))+min(5,len(re.findall(pattern,body)))
    themes=[
        ('DevOps & Cloud Infrastructure','Azure, Kubernetes and Helm deployments on AKS','azure aks kubernetes helm docker infrastructure cloud platform'.split()),
        ('Build & Release Engineering','CI/CD pipelines and Bash automation for releases and recovery',['ci/cd','devops','build','release','pipelines','automation','bash']),
        ('Site Reliability & Observability','production monitoring and incident response across eight environments',['sre','site reliability','monitoring','observability','incident','pagerduty']),
        ('Backend Engineering','Java services, REST APIs and Azure SQL data access',['backend','java','api','apis','sql','microservices']),
        ('Full-Stack Engineering','Java APIs and React dashboards for production monitoring',['react','typescript','full stack','full-stack'])]
    scores=[sum(map(weight,t[2])) for t in themes]
    lead=max(range(len(scores)),key=scores.__getitem__)
    summary='Senior software engineer with 10+ years in enterprise software and support. Experience includes '+themes[lead][1]+'.'
    def order(line):
        return ', '.join(sorted(line.split(', '),key=weight,reverse=True))
    bullets=sorted(range(5),key=lambda n:[scores[2]+scores[4],scores[1],weight('bash')+weight('automation'),scores[0],scores[3]][n],reverse=True)
    return themes[lead][0],summary,order,bullets

def pdf(job):
    with tempfile.TemporaryDirectory() as d:
        path=Path(d)/'resume.pdf'
        p=profiles.current()
        if not p:raise ValueError('Set up a profile first')
        script=ROOT/('local/original_resume.py' if p.get('legacy') else 'src/resume.py')
        subprocess.run([profiles.python,str(script),str(path)],env=dict(os.environ,PYTHONPATH=str(ROOT/"src")),
            input=json.dumps(job if p.get("legacy") else [job,p]).encode(),check=True,timeout=20)
        return path.read_bytes()

def launch(job,letter,key):
    proc=subprocess.Popen([((ROOT/'local/node-path').read_text().strip() if (ROOT/'local/node-path').exists() else shutil.which('node')) or next((x for x in ['/opt/homebrew/bin/node','/usr/local/bin/node'] if Path(x).exists()),str(RUNTIME/'node/bin/node')),str(ROOT/'browser/review.cjs')],
        stdin=subprocess.PIPE,env=dict(__import__('os').environ,NODE_PATH=str(RUNTIME/'node/node_modules')))
    import base64
    try:
        packet=dict(profile=profiles.current(),key=key,url=job['url'],title=job['title'],company=job['company'],letter=letter,
                    pdf=base64.b64encode(pdf(job)).decode())
        with proc.stdin:
            proc.stdin.write(json.dumps(packet).encode())
    except Exception:
        proc.terminate()
        raise
    import threading
    threading.Thread(target=proc.wait,daemon=True).start()
