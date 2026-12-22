import tempfile,unittest,base64
from pathlib import Path
from unittest.mock import patch
import profiles,tailor,finder

class ProfileTest(unittest.TestCase):
    def test_new_applicant(self):
        with tempfile.TemporaryDirectory() as folder, patch.object(profiles,'DATA',Path(folder)):
            self.assertFalse(profiles.current())
            p=profiles.parse(dict(ext='txt',bytes=base64.b64encode(b'Jordan Example\njordan@example.org\nLed campaigns in Chicago.')))
            p.update(roles='Marketing Manager',locations='Chicago',skills='Analytics, SEO',exclude='Intern')
            profiles.store(p)
            cfg={'profile':profiles.current()}
            match=finder.match('Marketing Manager','Chicago','SEO',cfg)
            self.assertEqual(match['skills'],['SEO'])
            self.assertFalse(finder.match('Marketing Manager','Seattle','SEO',cfg))
            self.assertFalse(finder.match('Software Engineer','Chicago','SEO',cfg))
            self.assertFalse(finder.match('Marketing Manager Intern','Chicago','SEO',cfg))
            data=tailor.pdf(dict(match,title='Marketing Manager',body='SEO'))
            parsed=profiles.parse(dict(ext='pdf',bytes=base64.b64encode(data)))
            self.assertIn('Jordan Example',parsed['text'])
            self.assertIn('Marketing Manager',parsed['text'])
