import numpy as np,onnxruntime as ort,re,unicodedata
from scipy.signal import resample_poly
import os;D=os.path.join(os.path.dirname(os.path.abspath(__file__)),'../models/omnilingual/')
_o=ort.SessionOptions();_o.intra_op_num_threads=2
M=ort.InferenceSession(D+'model.int8.onnx',_o,providers=['CPUExecutionProvider'])
T={}
for l in open(D+'tokens.txt',encoding='utf8'):
  p=l.rstrip('\n').rsplit(' ',1)
  if len(p)==2:T.setdefault(p[0] if p[0]!='' else ' ',int(p[1]))
META=M.get_modelmeta().custom_metadata_map
KEEP=np.array([False]*9812)
for c,i in T.items():
  if i==0 or c==' ' or re.fullmatch(r"[a-z\u0900-\u097f]",c):KEEP[i]=True
KEEP[:3]=True
def logp(x24):
  a=resample_poly(x24.astype(np.float32)/32768,2,3).astype(np.float32);out=[];W=16000*30
  # 30s windows cut at the quietest point near the end
  s=0;spans=[]
  while s<len(a):
    e=min(len(a),s+W)
    if e<len(a):
      z=a[e-16000*8:e];r=np.convolve(z**2,np.ones(3200),'same');e=e-16000*8+int(r[1600:-1600].argmin())+1600
    c=a[s:e];c=(c-c.mean())/(c.std()+1e-5);l=M.run(None,{M.get_inputs()[0].name:c[None]})[0][0]
    l=np.where(KEEP,l,-1e9);l=l-np.logaddexp.reduce(l,axis=1,keepdims=True);out.append(l);n=len(l);spans.append((s/16000,e/16000,n));s=e
  t=np.concatenate([np.linspace(s,e,n,endpoint=False) for s,e,n in spans]);return np.concatenate(out),t
def toks(t):
  t=unicodedata.normalize('NFC',t.lower());return [T[c] for c in re.sub(r'[^\w\s\u0900-\u097f]',' ',t) if c in T and not c.isspace()]
def align(x24,lines):
  """times of the first and last sound of every line, and mean score per line"""
  L,t=logp(x24);seq=[];own=[]
  for i,l in enumerate(lines):
    k=toks(l);seq+=k;own+=[i]*len(k)
  S=len(seq);st=np.zeros(2*S+1,int);st[1::2]=seq;st[0::2]=0   # blank id 0
  E=L[:,st];N=len(E);d=np.full(2*S+1,-1e18);d[0]=E[0,0];d[1]=E[0,1];B=np.zeros((N,2*S+1),np.int8)
  sk=np.zeros(2*S+1,bool);sk[3::2]=np.array(seq[1:])!=np.array(seq[:-1])
  for n in range(1,N):
    a=d;b=np.r_[-1e18,d[:-1]];c=np.r_[-1e18,-1e18,d[:-2]];c=np.where(sk,c,-1e18)
    m=np.stack([a,b,c]);k=m.argmax(0);B[n]=k;d=m[k,np.arange(2*S+1)]+E[n]
  j=2*S if d[2*S]>d[2*S-1] else 2*S-1;path=np.zeros(N,int)
  for n in range(N-1,-1,-1):path[n]=j;j-=int(B[n,j])
  res=[]
  for i in range(len(lines)):
    f=[n for n in range(N) if path[n]%2 and own[path[n]//2]==i]
    res.append((float(t[f[0]]),float(t[f[-1]])+.04,float(np.mean([E[n,path[n]] for n in f]))) if f else None)
  return res
if __name__=='__main__':
  print(META,[ (i.name,i.shape) for i in M.get_inputs()],[(o.name,o.shape) for o in M.get_outputs()],len(T),list(T.items())[:5],[c in T for c in 'aकष्ँ '])
