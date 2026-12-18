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
        self.assertEqual(result['status'], 'zapisano')
        self.assertEqual(result['path'], 'Ćwiczenia/Filmy/a.mp4')
        self.assertEqual(result['percent'], 100)
        self.assertEqual(result['sha256'], transfers.hashlib.sha256(b'video').hexdigest())
        self.assertEqual(req.call_args.args[1], 'MOVE')

    def test_move_failure_does_not_confirm(self):
        src = io.BytesIO(b'video')
        src.headers = {'Content-Length': '5'}
        req = Mock(side_effect=[None, None, HTTPError('', 412, '', {}, None), None])
        def execute(progress):
            transfers.chunks(cfg, 'dest', {}, src, req, progress)
        with self.assertRaises(HTTPError):
            transfers.submit(cfg, '/upload', dict(path='x.mp4'), execute, False, 'x.mp4')
        uid, _, _, _ = next(transfers.history())
        result = bridge.run(cfg, '/status', dict(transfer=uid))
        self.assertEqual(result['status'], 'HTTP 412')
        self.assertEqual(result['percent'], 99)
        self.assertNotIn('sha256', result)
        self.assertIn('99%', views.journal('token'))

    def failed_job(self):
        args = dict(path='test.mp4', atlas='Anatomia', openaiFileIdRefs=[
            dict(name='test.mp4', download_link='https://files.oaiusercontent.com/expired')])
        with self.assertRaises(OSError):
            transfers.submit(cfg, '/upload', args, Mock(side_effect=OSError()), False,
                             'Anatomia/Filmy/test.mp4')
        return next(transfers.history())[0]

    def test_fresh_attachment(self):
        uid = self.failed_job()
        self.assertIn(uid, views.journal('token'))
        refs = [dict(name='new.mp4', download_link='https://files.oaiusercontent.com/fresh')]
        with patch('transfers.submit', return_value={'transfer':'new'}) as submit:
            reply = bridge.run(cfg, '/retry-video', dict(transfer=uid, scope='public',
                               path='other.mp4', openaiFileIdRefs=refs))
            self.assertEqual(reply['transfer'], 'new')
            self.assertEqual(submit.call_args.args[-1], 'Anatomia/Filmy/test.mp4')
            self.assertEqual(submit.call_args.args[2].get('scope', 'private'), 'private')
            self.assertEqual(submit.call_args.args[2]['openaiFileIdRefs'], refs)

    def test_reject_retry(self):
        uid = self.failed_job()
        args = dict(transfer=uid, openaiFileIdRefs=[
            dict(name='other.mov', download_link='https://files.oaiusercontent.com/new')])
        with self.assertRaises(ValueError):
            bridge.run(cfg, '/retry-video', args)
        with self.assertRaises(ValueError):
            bridge.run(dict(cfg, NC_FOLDER='New'), '/status', args)
        transfers.query("UPDATE jobs SET state='w toku' WHERE id=?", (uid,))
        args['openaiFileIdRefs'][0]['name'] = 'new.mp4'
        with self.assertRaises(ValueError):
            bridge.run(cfg, '/retry-video', args)

    @patch('transfers.CHUNK', 3)
    def test_multiple_chunks_progress(self):
        src = io.BytesIO(b'abcdefg')
        src.headers = {'Content-Length': '7'}
        events = []
        transfers.chunks(cfg, 'dest', {}, src, Mock(), lambda *args: events.append(args))
        self.assertEqual(events[:-1], [(0,7,0),(3,7,1),(6,7,2),(7,7,3)])
        self.assertEqual(events[-1][-1], transfers.hashlib.sha256(b'abcdefg').hexdigest())

    @patch('transfers.CHUNK', 3)
    def test_short_reads(self):
        class ShortStream(io.BytesIO):
            def read(self, size=-1):
                return super().read(min(size, 1))
        source = ShortStream(b'abcdefg')
        source.headers = {'Content-Length': '7'}
        req = Mock()
        self.assertEqual(transfers.chunks(cfg, 'dest', {}, source, req), 7)
        self.assertEqual([c.args[3] for c in req.call_args_list
                          if c.args[1] == 'PUT'], [b'abc', b'def', b'g'])

    def test_worker_start_failure(self):
        args = dict(path='x.mp4')
        execute = Mock()
        with patch('transfers.SLOTS', transfers.BoundedSemaphore(1)):
            with patch('transfers.Thread') as thread:
                thread.return_value.start.side_effect = RuntimeError('cannot start')
                with self.assertRaises(RuntimeError):
                    transfers.submit(cfg, '/upload', args, execute, True, 'x.mp4')
            self.assertTrue(transfers.SLOTS.acquire(False))
            transfers.SLOTS.release()
        execute.assert_not_called()
        _, _, state, item = next(transfers.history())
        self.assertEqual(state, 'błąd')
        self.assertEqual(item['args'], args)

    def test_worker_busy_does_not_create_job(self):
        execute = Mock()
        slots = transfers.BoundedSemaphore(1)
        slots.acquire()
        with patch('transfers.SLOTS', slots):
            with self.assertRaises(BlockingIOError):
                transfers.submit(cfg, '/upload', dict(path='x.mp4'),
                                 execute, True, 'x.mp4')
            self.assertFalse(slots.acquire(False))
        slots.release()
        execute.assert_not_called()
        self.assertEqual(list(transfers.history()), [])
