"""Read only the known HandSpeak Keras tensors. No model code is deserialized.
The FP16 Lite export is used as an independent shape and value check.
"""
from pathlib import Path
from hashlib import sha256
import struct, re
from functools import lru_cache

MODELS = Path(__file__).resolve().parent / "models"
SPECS = [(3,3,3,32),(32,), (3,3,32,32),(32,), (3,3,32,16),(16,),
         (3,3,16,16),(16,), (8464,128),(128,), (128,96),(96,),
         (96,64),(64,), (64,8),(8,)]
LITE_ORDER = [2,1,12,15,13,16,14,17,8,4,9,5,10,6,11,7]

def lite_constants(raw):
    def n(i,fmt="<I"):
        return struct.unpack_from(fmt, raw, i)[0]
    def jump(p):
        return p+n(p)
    def field(t,idx):
        vt=t-n(t,'<i')
        return t+n(vt+4+idx*2,"<H")
    def children(t,idx):
        vec=jump(field(t,idx))
        return [jump(vec+4+i*4) for i in range(n(vec))]
    root=jump(0)
    tensors=children(children(root,2)[0],0)
    buffers=children(root,4)
    for i in LITE_ORDER:
        buf=buffers[n(field(tensors[i],2))]
        p=jump(field(buf,0))
        yield raw[p+4:p+4+n(p)]

@lru_cache(maxsize=1)
def weights():
    import math
    raw=(MODELS/'cnn8grps_rad1_model.h5').read_bytes()
    lite=(MODELS/'model.tflite').read_bytes()
    if sha256(raw).hexdigest()!='d0fb1d683bdebb0b0c0056ee0ba405561e33482d69ce4d36d19d0f96c3ca5011' or sha256(lite).hexdigest()!='a309eb96b6e300142a4ed8fcc4858b6713338ebde66a1bfc7c359aee3d693a17':
        raise ValueError("Restore the two original HandSpeak model files.")
    chunks=[]
    # The first 16 contiguous v3 layout messages are the layers, followed by optimizer state.
    locations=re.finditer(b'\x08\x00\x18\x00\x00\x00\x00\x00\x03\x01',raw)
    for s,ref in zip(SPECS,lite_constants(lite),strict=True):
        start,count=struct.unpack_from('<QQ',raw,next(locations).end())
        w=raw[start:start+count]
        if count!=math.prod(s)*4 or len(ref)!=count//2:
            raise ValueError("Invalid tensor length")
        # TFLite stores output channels first. Check selected weights in every layer.
        for i in (0,len(ref)//6,len(ref)//3,len(ref)//2-1):
            j=i if len(s)==1 else i//(math.prod(s[:-1]))+i%math.prod(s[:-1])*s[-1]
            if not math.isclose(struct.unpack_from('<f',w,j*4)[0],struct.unpack_from('<e',ref,i*2)[0],rel_tol=.002,abs_tol=1e-6):
                raise ValueError("Lite and Keras exports disagree")
        chunks.append(w)
    return b''.join(chunks)

