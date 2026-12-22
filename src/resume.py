"""Local import and PDF rendering. Never send a résumé to a parsing service."""
import io,sys,re,json,zipfile
from xml.etree import ElementTree

def extract(ext,data):
    if ext=='pdf':
        from pypdf import PdfReader
        return '\n'.join(page.extract_text() or '' for page in PdfReader(io.BytesIO(data)).pages)
    if ext=='docx':
        with zipfile.ZipFile(io.BytesIO(data)) as z:
            if z.getinfo('word/document.xml').file_size>15000000:
                raise ValueError()
            root=ElementTree.fromstring(z.read('word/document.xml'))
            return '\n'.join(''.join(t.text or '' for t in p.findall('.//{*}t')) for p in root.findall('.//{*}p'))
    return data.decode('utf-8-sig')

def render(job,p,path):
    from reportlab.pdfgen.canvas import Canvas
    from reportlab.lib.utils import simpleSplit
    from reportlab.pdfbase import pdfmetrics
    from reportlab.pdfbase.ttfonts import TTFont
    from pathlib import Path
    font='Helvetica'
    for file in ['C:/Windows/Fonts/arial.ttf','/System/Library/Fonts/Supplemental/Arial.ttf','/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf']:
        if Path(file).exists():
            pdfmetrics.registerFont(TTFont('Body',file))
            font='Body'
            break
    c=Canvas(path,pagesize=(612,792))
    c.setTitle(p['name']+' | '+job['title'])
    y=744
    def write(line,size=10,color='#193337'):
        nonlocal y
        for part in simpleSplit(line,font,size,518):
            if y<50:
                c.showPage()
                y=744
            c.setFont(font,size)
            c.setFillColor(color)
            c.drawString(47,y,part)
            y-=size*1.36
    write(p['name'],20)
    write('  |  '.join(filter(None,[p['city'],p['email'],p['phone']])))
    write('  |  '.join(filter(None,[p['linkedin'],p.get('github')])))
    y-=9
    write('Target role  /  '+job['title'],12,'#00685d')
    if job['skills']:
        write('Relevant skills  /  '+', '.join(job['skills']))
    y-=8
    for line in p['text'].splitlines():
        line=line.strip()
        if not line or line==p['name']:continue
        heading=(line.isupper() and len(line)<60) or line in ('Professional Summary','Technical Skills','Professional Experience','Education')
        if heading:y-=5
        write(line,12 if heading else 10,'#00685d' if heading else '#193337')
    c.save()

if __name__=='__main__':
    if sys.argv[1]=='import':
        sys.stdout.buffer.write(extract(sys.argv[2],sys.stdin.buffer.read()).encode())
    else:
        render(*json.load(sys.stdin.buffer),sys.argv[1])
