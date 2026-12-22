import unittest, tempfile, threading, http.client, json
from unittest.mock import patch
from pathlib import Path
import finder as f
import app

class TestFinder(unittest.TestCase):
    def test_location(self):
        for place in ['Houston, TX','Plano','Remote - USA','United States (Remote)','Austin, TX','Dallas, TX / San Francisco, CA']:
            self.assertTrue(f.location_ok(place,'texas_remote'),place)
        for place in ['San Antonio, TX','Los Angeles, CA','Remote, Canada','London','Remote, Europe','United States']:
            self.assertFalse(f.location_ok(place,'texas_remote'),place)

    def test_fit(self):
        cfg=f.read(f.ROOT/'config/settings.json')
        def job(title):
            return f.match(title,'Austin','Java Azure Kubernetes CI/CD',cfg)
        self.assertGreater(job('Senior Platform Engineer')['score'],job('Software Engineer')['score'])
        self.assertIsNone(job('Platform Marketing Lead'))
        self.assertIsNone(job('Engineering Manager'))

    def test_failed_feed_and_recovery(self):
        with tempfile.TemporaryDirectory() as d, patch.object(f,'DATA',Path(d)), patch.object(f,'ROOT',Path(d)),patch.object(f,'fetch') as fetch:
            (Path(d)/'config').mkdir()
            f.save(Path(d)/'config/settings.json',dict(greenhouse=['a'],ashby=[]))
            def sample():
                return {'greenhouse:a:1':dict(company='Test',title='DevOps',body='',source='Greenhouse',url='https://example.org/job')}
            fetch.side_effect=[sample(),RuntimeError('down'),{},sample()]
            for status in ['open','unverified','inactive','open']:
                f.scan()
                self.assertEqual(f.read(Path(d)/'jobs.json')['jobs']['greenhouse:a:1']['status'],status)

    def test_tracking(self):
        with tempfile.TemporaryDirectory() as d, patch.object(app,'DATA',Path(d)),app.ThreadingHTTPServer((app.HOST,0),app.Handler) as server:
            f.save(Path(d)/'jobs.json',{'jobs':{'test':{}}})
            threading.Thread(target=server.serve_forever,daemon=True).start()
            try:
                for origin,status in [('https://unrelated.invalid',403),(app.ORIGIN,200)]:
                    conn=http.client.HTTPConnection(*server.server_address)
                    conn.request('POST','/state',json.dumps(['test','Saved']),{'Host':app.ORIGIN[7:],'Content-Type':'application/json','Origin':origin})
                    self.assertEqual(conn.getresponse().status,status)
                    conn.close()
                self.assertEqual(f.read(Path(d)/'states.json')['test']['state'],'Saved')
            finally:
                server.shutdown()

if __name__=='__main__':
    unittest.main()
