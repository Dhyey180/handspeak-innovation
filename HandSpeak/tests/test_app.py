import base64
import struct
import sys
import unittest
from unittest.mock import patch
from pathlib import Path
from urllib.parse import quote

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))
import run
from language import translate, VOCAB, suggestions

class Tests(unittest.TestCase):
    def setUp(self):
        self.client=run.app.test_client()

    def test_playback(self):
        self.assertEqual(translate('Hello, how are you?')['clips'],['Hello','How','You'])
        self.assertEqual(translate('Thank you')['clips'],['Thank You'])
        self.assertEqual(translate('I cannot go')['clips'],['ME','Cannot','Go'])
        self.assertEqual(translate("I don't work")['clips'],['ME','Do Not','Work'])
        self.assertEqual(translate('I am learning sign language')['clips'],['Now','ME','Learn','Sign','Language'])
        self.assertEqual(translate('ABC 23',True)['clips'],list('ABC23'))
        self.assertEqual(translate('Dhyey 24')['clips'],list('DHYEY24'))
        self.assertIn('Hello',suggestions('hel'))

    def test_catalog(self):
        self.assertEqual(len(VOCAB),151)
        for clip in VOCAB.values():
            result=translate(clip)
            self.assertTrue(all(c in VOCAB.values() for c in result['clips']))
            with self.client.get('/clips/'+quote(clip)+'.mp4',headers={'Range':'bytes=0-23'}) as r:
                self.assertEqual(r.status_code,206)
                self.assertEqual(r.data[4:8],b'ftyp')
                self.assertEqual(len(r.data),24)
        for letter in 'ABCDEFGHIJKLMNOPQRSTUVWXYZ':
            with self.client.get('/hands/'+letter+'hand.svg') as r:
                self.assertEqual(r.status_code,200)
    def test_model(self):
        w=self.client.get('/api/weights').data
        self.assertEqual(len(w),4478880)
        self.assertEqual(len(run.SPECS),16)
        self.assertEqual(run.SPECS[-1],(8,))
    def test_api(self):
        for path in ['/','/ui.js','/style.css','/core.js','/engine.js','/vendor/tf.min.js','/api/config','/api/status']:
            with self.client.get(path) as r:self.assertEqual(r.status_code,200)
        self.assertEqual(self.client.post('/api/translate',json={'text':'Bye'}).json['clips'],['Bye'])
        for text in ['',None,5,'😃','a'*201,'ગુજરાતી']:
            self.assertEqual(self.client.post('/api/translate',json={'text':text}).status_code,400)
        self.assertEqual(self.client.post('/api/translate',json={'text':'Hello'},headers={'Origin':'https://invalid.example'}).status_code,403)
        self.assertEqual(self.client.get('/../run.py').status_code,404)
        self.assertEqual(self.client.get('/models/cnn8grps_rad1_model.h5').status_code,404)
    def test_connector(self):
        with patch('run.cloud_key',return_value=''):
            self.assertEqual(self.client.post('/api/speech',json={}).status_code,503)
        with patch('run.cloud_key',return_value='unit-test-only'),patch('urllib.request.urlopen') as response:
            self.assertEqual(self.client.post('/api/speech',json={'audio':'!'}).status_code,400)
            response.return_value.__enter__.return_value.read.return_value=b'{"results":[{"alternatives":[{"transcript":"welcome"}]}]}'
            data=base64.b64encode(b'\0'*8000).decode()
            self.assertEqual(self.client.post('/api/speech',json={'audio':data}).json,{'text':'welcome'})
            self.assertEqual(response.call_count,1)
if __name__=='__main__':unittest.main()

