# usage: synth.py lang ; resumable, 4 worker processes, one thread each
import sys,os,time,numpy as np
from multiprocessing import Pool
from lib import *
import g2p
lang=sys.argv[1]; os.makedirs('cache',exist_ok=True); K=None
def init():
    global K
    import onnxruntime as ort; from kokoro_onnx import Kokoro
    o=ort.SessionOptions();o.intra_op_num_threads=1;o.inter_op_num_threads=1
    K=Kokoro.from_session(ort.InferenceSession('models/kokoro-v1.0.onnx',o,providers=['CPUExecutionProvider']),'models/voices-v1.0.bin')
def job(a):
    k,ph,v,s=a
    from scipy.signal import resample
    vo,pi,sp=v
    x,sr=K.create(ph,voice=vo,speed=min(2,sp*MOD[s]/pi),is_phonemes=True)
    if pi!=1: x=resample(x,int(len(x)/pi))
    r=np.sqrt((x**2).mean())+1e-9; x=x*(.075/r)*({'~':.8,'!':1.12}.get(s,1)); m=abs(x).max(); x=x*min(1,.95/m)
    np.save(f'cache/{k}.tmp.npy',(x*32767).astype(np.int16)); os.rename(f'cache/{k}.tmp.npy',f'cache/{k}.npy'); return len(x)/24000
if __name__=='__main__':
    J={}
    for st in load():
        for l in st['lines']:
            ph=g2p.ph(lang,l[lang]); k=key(lang,l,ph)
            if not os.path.exists(f'cache/{k}.npy'): J[k]=(k,ph,V[lang][l['v']],l['s'])
    print(lang,'todo',len(J),flush=True); t=time.time(); tot=0
    with Pool(4,init) as P:
        for i,d in enumerate(P.imap_unordered(job,J.values(),4)):
            tot+=d
            if i%100==99: print(i+1,f'{tot/60:.1f}min audio in {(time.time()-t)/60:.1f}min',flush=True)
    print('done',flush=True)
