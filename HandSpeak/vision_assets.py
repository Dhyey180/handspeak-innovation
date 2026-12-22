"""Fetch only the pinned public vision files. No camera images are uploaded."""
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path
from hashlib import sha256
import threading, urllib.request, tempfile, os

ROOT=Path(__file__).resolve().parent/'web'/'vision'
BASE='https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@0.10.22-rc.20250304/'
RESOURCES={
 'vision_bundle.mjs':('3252b10e0fd26c4095e4b6ee545c1c898120b3a3813388ecd4876abe6f1399a9',BASE+'vision_bundle.mjs'),
 'vision_wasm_internal.js':('4a97e2520ba506c680ecd6ba6acfb146888afa0e2746d57f205352bc6ebb82eb',BASE+'wasm/vision_wasm_internal.js'),
 'vision_wasm_internal.wasm':('f00ec4731faa23b3e714d00e88d4d10e2df5c0a427d3a2b4ae6e3526fdd14ef7',BASE+'wasm/vision_wasm_internal.wasm'),
 'hand_landmarker.task':('fbc2a30080c3c557093b5ddfc334698132eb341044ccee322ccf8bcf3607cde1','https://storage.googleapis.com/mediapipe-models/hand_landmarker/hand_landmarker/float16/1/hand_landmarker.task'),
 'opencv.js':('19b46167b59efbef9cc3836264b0b657110833e4b1df84282004b8b3141c048d','https://cdn.jsdelivr.net/npm/@techstark/opencv-js@4.10.0-release.1/dist/opencv.js')
}
status={name:'waiting' for name in RESOURCES}
lock=threading.Lock()

def get(name):
    dest=ROOT/name
    digest,url=RESOURCES[name]
    try:
        ROOT.mkdir(exist_ok=True)
        if dest.is_file() and sha256(dest.read_bytes()).hexdigest()==digest:
            status[name]='ready';return
        status[name]='loading'
        urls=[url]
        if url.startswith(BASE):urls.append(url.replace('cdn.jsdelivr.net/npm','unpkg.com'))
        for target in urls:
            try:
                with urllib.request.urlopen(target,timeout=22) as resp:
                    data=resp.read(18_000_000)
                if sha256(data).hexdigest()!=digest:continue
                with tempfile.NamedTemporaryFile(dir=ROOT,delete=False) as f:
                    f.write(data)
                os.replace(f.name,dest)
                status[name]='ready';return
            except OSError:pass
    except OSError:pass
    status[name]='missing'

def prepare():
    if not lock.acquire(blocking=False):return
    try:
        with ThreadPoolExecutor(3) as pool:list(pool.map(get,RESOURCES))
    finally:lock.release()

def start():
    threading.Thread(target=prepare,daemon=True).start()

def report():
    info=status.copy()
    return {'vision':all(v=='ready' for k,v in info.items() if k!='opencv.js'),
            'loading':lock.locked(),'opencv':info['opencv.js']=='ready','files':info}
if __name__=='__main__':
    prepare();print(report())

