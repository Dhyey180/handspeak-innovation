"""Local HandSpeak application. Run with Python 3.10+."""
import os, sys, webbrowser, base64, json, mimetypes, threading, logging, urllib.request, argparse
from pathlib import Path
from flask import Flask, request, jsonify, abort, Response, send_from_directory
from werkzeug.serving import make_server
from language import VOCAB, translate, suggestions
from weights import weights, SPECS
import vision_assets

WEB=Path(__file__).resolve().parent/'web'
mimetypes.add_type('text/javascript','.mjs')
mimetypes.add_type('application/wasm','.wasm')
app=Flask(__name__,static_folder=None)
app.config.update(MAX_CONTENT_LENGTH=1800000, TRUSTED_HOSTS=['127.0.0.1', 'localhost', '[::1]', 'handspeak-innovation.onrender.com'])
logging.getLogger('werkzeug').setLevel(logging.WARNING)
def cloud_key():
    return os.getenv('HANDSPEAK_GOOGLE_SPEECH_KEY','').strip()

@app.before_request
def local_only():
    if request.method=='POST':
        if request.headers.get('Origin') not in [None,'http://'+request.host] or not request.is_json:
            abort(403)

@app.after_request
def headers(r):
    r.headers['X-Content-Type-Options']='nosniff'
    r.headers['Cross-Origin-Resource-Policy']='same-origin'
    r.headers['X-Frame-Options']='DENY'
    r.headers['Permissions-Policy']='camera=(self), microphone=(self)'
    if request.path.startswith('/api/'):r.headers['Cache-Control']='no-store'
    return r

@app.get('/')
def home():
    return send_from_directory(WEB,'index.html')

@app.get('/<path:name>')
def asset(name):
    if name.startswith('vision/') and vision_assets.status.get(name[7:])!='ready':abort(404)
    return send_from_directory(WEB,name,conditional=True)

@app.get('/api/config')
def config():
    return jsonify(words=list(VOCAB.values()),cloud=bool(cloud_key()),shapes=SPECS,**vision_assets.report())

@app.get('/api/status')
def health():
    return jsonify(vision_assets.report())

@app.post('/api/retry')
def setup():
    vision_assets.start()
    return jsonify(ok=True)

@app.get('/api/weights')
def model():
    return Response(weights(),mimetype='application/octet-stream')

@app.post('/api/translate')
def translate_api():
    j=request.get_json()
    if not isinstance(j,dict) or not isinstance(j.get('text'),str) or len(j['text'])>200:
        return jsonify(error='Use up to 200 characters.'),400
    try:return jsonify(translate(j['text'],j.get('literal') is True))
    except ValueError as err:return jsonify(error=str(err)),400

@app.post('/api/suggest')
def suggest():
    return jsonify(suggestions(str(request.json.get('text',''))[-90:]))

@app.post('/api/speech')
def speech():
    # Explicitly selected by the user only. Credentials are never exposed to the client.
    key=cloud_key()
    if not key:return jsonify(error='Google Cloud Speech is not configured.'),503
    try:
        pcm=base64.b64decode(request.json['audio'],validate=True)
        if not 1000<=len(pcm)<=1000000 or len(pcm)%2:raise ValueError()
        args={'config':{'encoding':'LINEAR16','sampleRateHertz':16000,'languageCode':'en-IN',
                        'enableAutomaticPunctuation':True},'audio':{'content':request.json['audio']}}
    except (KeyError,TypeError,ValueError):return jsonify(error='Use a short voice sample.'),400
    try:
        req=urllib.request.Request('https://speech.googleapis.com/v1/speech:recognize',
          data=json.dumps(args).encode(), headers={'Content-Type':'application/json','X-Goog-Api-Key':key})
        with urllib.request.urlopen(req,timeout=25) as response:
            result=json.load(response)
        transcript=' '.join(x['alternatives'][0]['transcript'] for x in result.get('results',[]))
        if not transcript:return jsonify(error='No words detected. Try again.'),422
        return jsonify(text=transcript)
    except Exception:return jsonify(error='Cloud speech failed. Check API access or use browser dictation.'),502

if __name__=='__main__':
    p=argparse.ArgumentParser()
    p.add_argument('--no-browser',action='store_true')
    p.add_argument('--port',type=int,default=5173)
    args=p.parse_args()
    for port in range(args.port,args.port+15):
        try:
            server=make_server('127.0.0.1',port,app,threaded=True)
            break
        except (OSError,SystemExit):continue
    else:raise SystemExit('No free port. Close other copies and retry.')
    url='http://127.0.0.1:%d/'%port
    print('HandSpeak | '+url+'\nKeep this window open. Press Ctrl+C to stop.\nPreparing camera files in the background.',flush=True)
    vision_assets.start()
    if not args.no_browser:threading.Timer(.4,lambda:webbrowser.open(url)).start()
    try:server.serve_forever()
    except KeyboardInterrupt:pass
    finally:server.server_close()

