"""Build a compact employer index from DOL FY2026 disclosure data."""
import collections, re, zipfile
import xml.etree.ElementTree as ET
from pathlib import Path
import sys
sys.path.insert(0,str(Path(__file__).resolve().parents[1]/'src'))
from finder import ROOT, save

def records(stream):
    pending=b''
    while True:
        piece=stream.read(1024*1024)
        if not piece:
            return
        rows=(pending+piece).split(b'</row>')
        pending=rows.pop()
        yield from rows

def build(path,seen):
    totals=collections.Counter()
    with zipfile.ZipFile(path) as z:
        strings=[''.join(e.itertext()) for e in ET.fromstring(z.read('xl/sharedStrings.xml'))]
        with z.open('xl/worksheets/sheet1.xml') as sheet:
            rows=records(sheet)
            pattern=re.compile(rb'<c r="([ABFHT])\d+"[^>]* t="s"><v>(\d+)</v>')
            def fields(row):
                return {k:strings[int(v)] for k,v in pattern.findall(row)}
            header=fields(next(rows))
            if header!={b'A':'CASE_NUMBER',b'B':'CASE_STATUS',b'F':'VISA_CLASS',b'H':'SOC_CODE',b'T':'EMPLOYER_NAME'}:
                raise ValueError(header)
            for row in rows:
                d=fields(row)
                if d.get(b'F')=='H-1B' and d.get(b'B')=='Certified' and d.get(b'H','').startswith('15-'):
                    if d[b'A'] not in seen:
                        totals[d[b'T']]+=1
                        seen.add(d[b'A'])
    if len(totals)<1000:
        raise ValueError('Unexpectedly few employers')
    print(len(totals),sum(totals.values()),totals.most_common(6))
    return totals

if __name__=='__main__':
    seen=set()
    stats=collections.Counter()
    for file in sys.argv[1:]:
        stats.update(build(file,seen))
    print(len(stats),len(seen))
    save(ROOT/'data/history.json',dict(stats))
