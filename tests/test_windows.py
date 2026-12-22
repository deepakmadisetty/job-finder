import tempfile
import unittest
from pathlib import Path
from unittest.mock import patch
from scripts import windows_service as service


class TestWindows(unittest.TestCase):
    def test_stop_then_open(self):
        with tempfile.TemporaryDirectory(prefix='Job Finder ') as folder:
            data = Path(folder)
            stop = data/'stop.request'
            with (patch.object(service, 'DATA', data), patch.object(service, 'STOP', stop),
                  patch.object(service, 'running', side_effect=[False, False, True, True, True]),
                  patch.object(service, 'startup') as startup,
                  patch.object(service.webbrowser, 'open', return_value=True) as browser,
                  patch.object(service.subprocess, 'CREATE_NO_WINDOW', 0, create=True),
                  patch.object(service.subprocess, 'Popen') as launch):
                service.main('stop')
                self.assertTrue(stop.exists())
                startup.assert_called_once_with(False)
                service.main('open')
                self.assertFalse(stop.exists())
                startup.assert_called_with(True)
                browser.assert_called_once_with(service.URL)
                service.main('login')
                launch.assert_called_once()
                browser.assert_called_once()
