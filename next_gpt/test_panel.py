from support_tests import isolate
import os
import tempfile
import unittest
from pathlib import Path
from unittest.mock import patch
from threading import Thread
from urllib.request import Request, urlopen
from urllib.parse import urlencode
from urllib.error import HTTPError

import bridge
import panel
import settings

FORM = dict(NC_URL='https://cloud.example.org', NC_FOLDER='Atlas', NC_LOGIN='bob',
            NC_PASSWORD='private-secret', NC_SHARE_TOKEN='public-secret',
            BRIDGE_URL='https://bridge.example.org')


class PanelTests(unittest.TestCase):
    def setUp(self):
        isolate(self)

    def test_file(self):
        with tempfile.TemporaryDirectory() as tmp:
            file = Path(tmp) / 'config.json'
            settings.save(FORM, file)
            self.assertEqual(settings.load(file), FORM)
            self.assertEqual(file.stat().st_mode & 0o777, 0o600)
            os.chmod(file, 0o644)
            with self.assertRaises(PermissionError):
                settings.load(file)

    def test_secrets(self):
        old = panel.configure({}, FORM)
        for key in (*panel.HIDDEN, 'GPT_KEY'):
            if old[key]:
                self.assertNotIn(old[key], panel.page(old))
        form = dict(FORM, NC_PASSWORD='', NC_SHARE_TOKEN='')
        self.assertEqual(panel.configure(old, form), old)
        self.assertFalse(panel.configure(old, dict(form, disable='on'))['NC_SHARE_TOKEN'])
        with self.assertRaises(ValueError):
            panel.configure(old, dict(form, NC_URL='https://another.example.org'))

    @patch('bridge.request')
    def test_probe(self, req):
        req.return_value = b'<multistatus xmlns="DAV:"><response><collection/></response></multistatus>'
        for scope in ('private', 'public'):
            panel.probe(FORM, scope)
            self.assertEqual(req.call_args.args[1], 'PROPFIND')
            self.assertEqual(req.call_args.args[2]['Depth'], '0')
        req.return_value = b'<html/>'
        with self.assertRaises(ValueError):
            panel.probe(FORM, 'private')

    @patch('bridge.request')
    def test_folder(self, req):
        bridge.run(FORM, '/folder', {'path': 'A/B'})
        self.assertEqual(req.call_args.args[1], 'MKCOL')
        self.assertTrue(req.call_args.args[0].endswith('/Atlas/A/B'))
        with self.assertRaises(ValueError):
            bridge.run(FORM, '/folder', {'path': '../B'})
        req.assert_called_once()

    @patch('settings.load', return_value=FORM)
    def test_http(self, load):
        with panel.ThreadingHTTPServer(('127.0.0.1', 0), panel.Panel) as server:
            Thread(target=server.serve_forever, daemon=True).start()
            self.addCleanup(server.shutdown)
            with patch.object(panel, 'HOST', '127.0.0.1:' + str(server.server_port)):
                origin = 'http://' + panel.HOST
                url = origin + '/' + panel.TOKEN
                self.assertIn(b'next_gpt', urlopen(url).read())
                data = urlencode(dict(action='export', token=panel.TOKEN)).encode()
                for request in [origin+'/', Request(url, data), Request(url, b'token=x', {'Origin':origin})]:
                    with self.assertRaises(HTTPError) as err:
                        urlopen(request)
                    self.assertEqual(err.exception.code, 403)
                schema = urlopen(Request(url, data, {'Origin':origin})).read().decode()
                self.assertIn(FORM['BRIDGE_URL'], schema)
                self.assertNotIn(FORM['NC_PASSWORD'], schema)

    @patch('settings.load', return_value=FORM)
    @patch('bridge.request')
    def test_gallery_http(self, request, load):
        with panel.ThreadingHTTPServer(('127.0.0.1', 0), panel.Panel) as server:
            Thread(target=server.serve_forever, daemon=True).start()
            self.addCleanup(server.shutdown)
            with patch.object(panel, 'HOST', '127.0.0.1:' + str(server.server_port)):
                origin = 'http://' + panel.HOST
                url = origin + '/' + panel.TOKEN
                def post(action):
                    data = urlencode(dict(action=action, token=panel.TOKEN)).encode()
                    return urlopen(Request(url, data, {'Origin':origin})).read()
                request.return_value = b'<multistatus xmlns="DAV:"><response><href>/remote.php/dav/files/bob/Atlas/demo.png</href></response></multistatus>'
                self.assertIn(b'demo.png', post('private-browse'))
                request.return_value = b'\x89PNG\r\n\x1a\nimage'
                with urlopen(url + '/thumb?scope=private&path=demo.png') as response:
                    self.assertEqual(response.headers['Content-Type'], 'image/png')
                    self.assertEqual(response.read(), request.return_value)
                self.assertIn(b'Historia', post('history'))
