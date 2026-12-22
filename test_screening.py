import unittest
from screening import assess, index_history, group
from finder import location_ok

class Screening(unittest.TestCase):
    def visa(self,body,company='Employer'):
        j=dict(body=body,company=company)
        assess(j,index_history({'Employer Inc.':8}))
        return j['visa']

    def test_negative(self):
        for x in ["We don't sponsor visas.",'No visa sponsorship.','Unable to provide visa sponsorship.',
                  'Visa sponsorship is not available.', 'Candidates must be a United States citizen.',
                  'US citizenship and an existing clearance are required.', 'Must work without employer sponsorship.',
                  'We offer visa sponsorship. This position is not eligible for sponsorship.']:
            self.assertEqual(self.visa(x),'blocked',x)

    def test_positive(self):
        self.assertEqual(self.visa('We sponsor H-1B visas.'),'h1b')
        self.assertEqual(self.visa('H-1B transfers welcome.'),'h1b')
        self.assertEqual(self.visa('We offer visa sponsorship.'),'visa')
        self.assertEqual(self.visa('No new visa sponsorship. We may sponsor existing visa transfers.'),'conditional')
        self.assertEqual(self.visa('Visa sponsorship considered on a case-by-case basis.'),'conditional')

    def test_history(self):
        for text in ['H1B?', 'US citizenship is not required.', 'Will you require sponsorship?', 'Sponsorship of the CTO.']:
            self.assertEqual(self.visa(text),'history',text)
        self.assertEqual(self.visa('','Other Employer Inc.'),'unknown')
        self.assertEqual(self.visa('','Employer LLC'),'history')

    def test_geo(self):
        for place in ['Remote San Antonio, TX','Remote US-CA-Menlo Park','Remote San Francisco, CA, United States','San Antonio, Texas','Remote US - California']:
            self.assertFalse(location_ok(place,'texas_remote'),place)

    def test_copies(self):
        a=dict(body=' '.join(str(i) for i in range(300)),url='https://example.org/1',source='Lever',
               company='Employer Inc',title='Senior Platform Engineer',place='Austin',status='open')
        jobs={'a':a,'b':dict(a,url='https://example.org/2',source='Himalayas',company='Employer'),
              'c':dict(a,url='https://example.org/1?utm_source=feed'),
              'd':dict(a,url='https://example.org/3',body='Different team'),
              'e':dict(a,url='https://example.org/4',title='Junior Platform Engineer')}
        group(jobs,{},dict(b=dict(state='Applied')))
        self.assertEqual(len(jobs['b']['copies']),2)
        self.assertEqual(a['duplicate'],'b')
        self.assertNotIn('duplicate',jobs['d'])
        self.assertNotIn('duplicate',jobs['e'])
