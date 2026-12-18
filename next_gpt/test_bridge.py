from support_tests import isolate
import os
import unittest
from unittest.mock import patch
from threading import Thread
from urllib.error import HTTPError
import bridge as b

cfg = dict(NC_URL='https://cloud.example.org/nc/', NC_LOGIN='bob', NC_PASSWORD='secret',
           NC_FOLDER='Atlas', NC_SHARE_TOKEN='token', GPT_KEY='k'*40)


@patch('bridge.request')
class Tests(unittest.TestCase):
    def setUp(self):
        isolate(self)

    def test_text(self, req):
        b.run(cfg, '/text', dict(path='A/Ł 1.md', text='ł'))
        url, method, headers, data = req.call_args.args
        self.assertEqual(url, 'https://cloud.example.org/nc/remote.php/dav/files/bob/Atlas/A/%C5%81%201.md')
        self.assertEqual((method, headers['If-None-Match'], data), ('PUT', '*', 'ł'.encode()))

    def test_public(self, req):
        req.return_value = b'video'
        ref = dict(name='a.mp4', download_link='https://files.oaiusercontent.com/a')
        b.run(cfg, '/upload', dict(scope='public', path='x.mp4', openaiFileIdRefs=[ref]))
        self.assertEqual(req.call_args_list[0].args, (ref['download_link'],))
        self.assertEqual(req.call_args_list[0].kwargs, {'limit': 64*b.MB})
        url, _, headers, data = req.call_args.args
        self.assertEqual(url, 'https://cloud.example.org/nc/public.php/webdav/x.mp4')
        self.assertEqual(headers['Authorization'], 'Basic dG9rZW46')
        self.assertEqual(data, b'video')

    def test_reject(self, req):
        for name in ['../a.txt', '/a.txt', '%2e%2e/a.txt', 'x.php', '.x.md', 'a//b.txt']:
            with self.assertRaises(ValueError):
                b.run(cfg, '/text', dict(path=name, text='x'))
        with self.assertRaises(ValueError):
            b.run(dict(cfg, NC_SHARE_TOKEN=''), '/list', dict(scope='public'))
        with self.assertRaises(ValueError):
            b.run(cfg, '/upload', dict(path='a.jpg', openaiFileIdRefs=[
                dict(name='a.jpg', download_link='https://files.oaiusercontent.com.evil/a')]))
        req.assert_not_called()

    def test_list(self, req):
        req.return_value = b'<multistatus xmlns="DAV:"><response><href>/nc/remote.php/dav/files/bob/Atlas/A%201/</href><collection/></response></multistatus>'
        self.assertEqual(b.run(cfg, '/list', {})['entries'], [dict(name='A 1', folder=True)])

    def test_read(self, req):
        req.return_value = b'abc'
        self.assertEqual(b.run(cfg, '/read', dict(path='x.txt')), {'text':'abc'})
        self.assertEqual(b.run(cfg, '/read', dict(path='x.png')), {'base64':'YWJj'})


class HTTPTests(unittest.TestCase):
    def setUp(self):
        isolate(self)

    @patch.dict(os.environ, cfg)
    def test_auth_and_conflict(self):
        with b.ThreadingHTTPServer(('127.0.0.1', 0), b.Handler) as server:
            Thread(target=server.serve_forever, daemon=True).start()
            self.addCleanup(server.shutdown)
            url = 'http://127.0.0.1:%s/text' % server.server_port
            send = b.request
            with patch('bridge.request', side_effect=HTTPError('',412,'',{},None)) as req:
                with self.assertRaises(HTTPError) as err:
                    send(url, 'POST', data=b'{}')
                self.assertEqual(err.exception.code, 401)
                req.assert_not_called()
                with self.assertRaises(HTTPError) as err:
                    send(url, 'POST', {'Authorization':'Bearer '+cfg['GPT_KEY']},
                         b'{"path":"x.md","text":"test"}')
                self.assertEqual(err.exception.code, 412)
