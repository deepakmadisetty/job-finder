import sys
from pathlib import Path
sys.path.insert(0,str(Path(__file__).resolve().parent/'src'))
import profiles, re, tracker
import time, tailor, subprocess
from urllib.parse import unquote
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from finder import ROOT, DATA, read, save, scan, threading, json, LOCK

HOST = '127.0.0.1'
PORT = 8743
ORIGIN = f'http://{HOST}:{PORT}'
wake = threading.Event()
error = ''
saving = threading.Lock()


def scheduler():
    global error
    while True:
        wake.clear()
        try:
            with LOCK:
                if profiles.current(): scan()
                error = ''
        except Exception as exc:
            error = str(exc)
        wake.wait(6*3600)


class Handler(BaseHTTPRequestHandler):
    def reply(self, data, mime='application/json', code=200):
        if not isinstance(data,bytes):
            data=json.dumps(data).encode()
        self.send_response(code)
        self.send_header('Content-Type',mime)
        self.send_header('Content-Length',str(len(data)))
        self.send_header('Cache-Control','no-store')
        self.send_header('Content-Security-Policy',"default-src 'self'; img-src 'self' data:; style-src 'self' 'unsafe-inline'; frame-ancestors 'none'; base-uri 'none'")
        self.send_header('Referrer-Policy','no-referrer')
        self.end_headers()
        self.wfile.write(data)

    def do_GET(self):
        if self.headers.get('Host') != ORIGIN[7:]:
            return self.send_error(403)
        files={'/tracking.js':('tracking.js','text/javascript'),'/':('index.html','text/html; charset=utf-8'),'/app.js':('app.js','text/javascript'),'/profile.js':('profile.js','text/javascript')}
        if self.path=='/profile':
            return self.reply(profiles.current())
        if self.path=='/resume.pdf' and profiles.current():
            return self.reply(tailor.pdf(dict(title=profiles.current()['title'] or 'Professional profile',skills=[],body='')),'application/pdf')
        if self.path.startswith('/resume/'):
            key=unquote(self.path[8:])
            job=read(DATA/'jobs.json')['jobs'].get(key)
            if not job:
                return self.send_error(404)
            if not profiles.current():return self.send_error(400)
            return self.reply(tailor.pdf(job),'application/pdf')
        if self.path in files:
            path,mime=files[self.path]
            return self.reply((ROOT/"web"/path).read_bytes(),mime)
        if self.path=='/tracking':
            return self.reply(read(DATA/'states.json',{}))
        if self.path.startswith('/archive/'):
            name=self.path[9:]
            if not re.fullmatch(r'[0-9a-f]{32}\.(pdf|txt|docx|doc)',name):
                return self.send_error(404)
            file=DATA/'documents'/name
            if not file.is_file():
                return self.send_error(404)
            return self.reply(file.read_bytes(),tracker.TYPES[file.suffix[1:]])
        if self.path=='/progress':
            return self.reply(dict(busy=LOCK.locked()))
        if self.path=='/data':
            d=read(DATA/'jobs.json',dict(jobs={},total=0,failures={}))
            return self.reply(dict(d,states=read(DATA/'states.json',{}),busy=LOCK.locked(),error=error))
        self.send_error(404)

    def do_POST(self):
        if self.headers.get('Origin')!=ORIGIN or self.headers.get('Host')!=ORIGIN[7:] or self.headers.get('Content-Type')!='application/json':
            return self.send_error(403)
        if self.path in ('/import','/profile'):
            try:
                size=int(self.headers['Content-Length'])
                if not 0<size<11000000:raise ValueError()
                body=json.loads(self.rfile.read(size))
                if self.path=='/import':return self.reply(profiles.parse(body))
                result=profiles.store(body)
                wake.set()
                return self.reply(result)
            except (TypeError,AttributeError,ValueError,KeyError,subprocess.SubprocessError):
                return self.send_error(400)
        if self.path=='/prepare':
            try:
                size=int(self.headers['Content-Length'])
                if not 0<size<64000:
                    raise ValueError()
                key,letter=json.loads(self.rfile.read(size))
                j=read(DATA/'jobs.json')['jobs'][key]
                if not isinstance(letter,str) or j['status']!='open' or not j['url'].startswith('https://'):
                    raise ValueError()
                tailor.launch(j,letter,key)
                return self.reply(True)
            except (ValueError,TypeError,KeyError,OSError,subprocess.SubprocessError):
                return self.send_error(400)
        if self.path=='/scan':
            if not LOCK.locked():
                wake.set()
            return self.reply(True)
        if self.path in ('/state','/confirmed'):
            try:
                size=int(self.headers['Content-Length'])
                if not 0<size<23000000:
                    raise ValueError()
                key,state,*extra=json.loads(self.rfile.read(size))
                auto=self.path=='/confirmed'
                if key not in read(DATA/'jobs.json')['jobs'] or (auto and state!='Applied'):
                    raise ValueError()
                with saving:
                    item=tracker.update(DATA,key,state,extra[0] if extra else {},auto)
                return self.reply(item)
            except (TypeError,ValueError,KeyError):
                return self.send_error(400)
        self.send_error(404)


if __name__=='__main__':
    server=ThreadingHTTPServer((HOST,PORT),Handler)
    threading.Thread(target=scheduler,daemon=True).start()
    if sys.platform == 'win32':
        def watch_stop():
            while not (DATA/'stop.request').exists():
                time.sleep(.5)
            server.shutdown()
        threading.Thread(target=watch_stop, daemon=True).start()
    with server:
        server.serve_forever()
