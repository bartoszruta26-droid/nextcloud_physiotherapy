import io
import os
import unittest
from unittest.mock import patch, Mock
from urllib.error import HTTPError

import bridge
import settings
import transfers
import views
from support_tests import isolate
from test_bridge import cfg


class Tests(unittest.TestCase):
    def setUp(self):
        isolate(self)

    def test_migration(self):
        file = transfers.DB.with_name('old.json')
        file.write_text('{"NC_PASSWORD":"sensitive"}')
        file.chmod(0o600)
        self.assertEqual(settings.load(file)['NC_PASSWORD'], 'sensitive')
        encrypted = file.read_bytes()
        self.assertNotIn(b'sensitive', encrypted)
        with patch.dict(os.environ, NEXT_GPT_MASTER_KEY=settings.Fernet.generate_key().decode()):
            with self.assertRaises(RuntimeError):
                settings.load(file)
        self.assertEqual(file.read_bytes(), encrypted)

    @patch('bridge.request')
    def test_sort(self, req):
        for ext, group in [('jpg','Obrazy'), ('md','Opisy'), ('mp4','Filmy')]:
            req.return_value = b'content'
            name = 'x.' + ext
            ref = dict(name=name, download_link='https://files.oaiusercontent.com/item')
            result = bridge.run(cfg, '/upload', dict(path=name, scope='public', atlas='Anatomia', openaiFileIdRefs=[ref]))
            self.assertEqual(result['saved'], 'Anatomia/' + group + '/' + name)
        self.assertEqual(len(list(transfers.history())), 3)

    @patch('transfers.time.sleep')
    @patch('transfers.CHUNK', 3)
    def test_chunks(self, sleep):
        source = io.BytesIO(b'abcdefg')
        source.headers = {'Content-Length': '7'}
        req = Mock(side_effect=[None, HTTPError('',503,'',{},None), None, None, None, None])
        self.assertEqual(transfers.chunks(cfg, 'dest', {}, source, req), 7)
        calls = req.call_args_list
        self.assertEqual([x.args[1] for x in calls], ['MKCOL','PUT','PUT','PUT','PUT','MOVE'])
        self.assertEqual(calls[1], calls[2])
        self.assertEqual(calls[-2].args[3], b'g')
        self.assertEqual(calls[-1].args[2]['Overwrite'], 'F')

    def test_incomplete(self):
        source = io.BytesIO(b'abc')
        source.headers = {'Content-Length': '4'}
        req = Mock()
        with self.assertRaises(OSError):
            transfers.chunks(cfg, 'dest', {}, source, req)
        self.assertEqual(req.call_args.args[1], 'DELETE')

    @patch('bridge.request')
    def test_retry(self, req):
        req.side_effect = HTTPError('',412,'',{},None)
        with self.assertRaises(HTTPError):
            bridge.run(cfg, '/text', dict(path='x.md', text='private-content'))
        req.assert_called_once()
        uid, _, state, _ = next(transfers.history())
        self.assertEqual(state, 'HTTP 412')
        self.assertNotIn(b'private-content', transfers.DB.read_bytes())
        with self.assertRaises(ValueError):
            views.repeat(dict(cfg, NC_LOGIN='another'), uid)
        req.side_effect = None
        self.assertEqual(views.repeat(cfg, uid)['saved'], 'x.md')

    @patch('bridge.request')
    def test_browser(self, req):
        req.return_value = b'<multistatus xmlns="DAV:"><response><href>/nc/remote.php/dav/files/bob/Atlas/%3Cx%3E.png</href></response></multistatus>'
        html = views.browser(cfg, 'token', 'private', '')
        self.assertIn('&lt;x&gt;.png', html)
        self.assertIn('loading="lazy"', html)
        req.return_value = b'\xff\xd8\xffimage'
        self.assertEqual(views.thumbnail(cfg, 'private', 'x.jpg')[1], 'image/jpeg')
        self.assertIn('core/preview.png', req.call_args.args[0])
        req.return_value = b'<html>'
        with self.assertRaises(ValueError):
            views.thumbnail(cfg, 'public', 'x.png')

    @patch('bridge.build_opener')
    @patch('bridge.request')
    def test_video_worker(self, req, opener):
        import time
        source = io.BytesIO(b'video')
        source.headers = {'Content-Length':'5'}
        source.status = 200
        opener.return_value.open.return_value = source
        ref = dict(name='a.mp4', download_link='https://files.oaiusercontent.com/a')
        job = bridge.run(cfg, '/upload', dict(path='a.mp4', openaiFileIdRefs=[ref], atlas='Ćwiczenia'))
        for _ in range(100):
            result = bridge.run(cfg, '/status', job)
            if result['status'] != 'w toku':
                break
            time.sleep(.01)
        self.assertEqual(result, dict(status='zapisano', path='Ćwiczenia/Filmy/a.mp4'))
        self.assertEqual(req.call_args.args[1], 'MOVE')
