import tempfile,unittest,base64
from pathlib import Path
from tracker import update

class TestTracking(unittest.TestCase):
    def test_submission(self):
        with tempfile.TemporaryDirectory() as folder:
            d=Path(folder)
            files={'Letter':dict(ext='txt',bytes=base64.b64encode(b'original'))}
            r=update(d,'job','Applied',files,True)
            for action in ('Interview','Offer','Rejected'):
                new=update(d,'job',action)
                self.assertEqual(new['submitted'],r['submitted'])
            seen=update(d,'job','Applied',files,True)
            self.assertEqual(seen['state'],'Rejected')
            self.assertEqual(len(seen['events']),4)
            self.assertEqual((d/'documents'/seen['docs']['Letter']).read_bytes(),b'original')
            self.assertNotIn('submitted',update(d,'job','Undo application'))

    def test_manual(self):
        with tempfile.TemporaryDirectory() as folder:
            d=Path(folder)
            update(d,'job','Applied')
            self.assertTrue(update(d,'job','Followed up')['followed'])
            with self.assertRaises(ValueError):
                update(d,'job','Hidden')
