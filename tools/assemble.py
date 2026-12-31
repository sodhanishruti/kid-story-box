# joins cached lines into one mp3 per story+language and writes stories.json with line timings
import os,sys,json,subprocess,numpy as np
from concurrent.futures import ThreadPoolExecutor
from lib import *; import g2p
O='../'; os.makedirs(O+'audio',exist_ok=True); SR=24000; TEMPO=json.load(open('tempo.json'))
def stretch(x,f):
    if abs(f-1)<.015: return x
    r=subprocess.run(['ffmpeg','-loglevel','error','-f','s16le','-ar','24000','-ac','1','-i','-','-af',f'atempo={f}','-f','s16le','-'],input=x.astype(np.int16).tobytes(),capture_output=True,check=True); return np.frombuffer(r.stdout,np.int16).copy()
def one(a):
    st,lang=a; parts=[np.zeros(int(.25*SR),np.int16)]; pos=len(parts[0]); tm=[]
    for l in st['lines']:
        p=f"cache/{key(lang,l,g2p.ph(lang,l[lang]))}.npy"
        if not os.path.exists(p): return None
        x=stretch(np.load(p),TEMPO[st['id']][lang]).copy(); n=min(240,len(x)//4); w=np.linspace(0,1,n); x[:n]=x[:n]*w; x[-n:]=x[-n:]*w[::-1]
        gap=4.5 if l['q'] else 1.0 if l['s']=='~' else .75
        e=pos+len(x); parts+=[x,np.zeros(int(gap*SR),np.int16)]; nxt=e+int(gap*SR); tm.append([round(pos/SR,2),round(nxt/SR,2)]); pos=nxt
    f=O+f"audio/{st['id']}-{lang}.mp3"
    if '--dry' not in sys.argv: subprocess.run(['ffmpeg','-y','-loglevel','error','-f','s16le','-ar','24000','-ac','1','-i','-','-codec:a','libmp3lame','-b:a','32k','-write_xing','0',f],input=np.concatenate(parts).tobytes(),check=True)
    return tm
if __name__=='__main__':
    S=load(); J=[(s,l) for s in S for l in('en','hi')]
    for s,l in J:
        for x in s['lines']: g2p.ph(l,x[l])      # fill phoneme cache single-threaded
    with ThreadPoolExecutor(4) as P: T=list(P.map(one,J))
    out=[]; D={1:[],2:[],3:[]}; miss=0
    for (s,l),tm in zip(J,T):
        if not tm: miss+=1; continue
        for t in D: D[t].append(sum(b-a for (a,b),x in zip(tm,s['lines']) if x['t']<=t))
        s.setdefault('tm',{})[l]=tm
    for t in D: d=np.array(D[t]); print('tier',t,'sec: min %.0f median %.0f max %.0f'%(d.min(),np.median(d),d.max()))
    print('missing',miss,'total min',sum(D[3])/60)
    if '--dry' not in sys.argv:
        for s in S: s['topic']=[x.strip() for x in s['topic'].split(',')]; s['lines']=[[x['t'],x['v'],int(x['q']),x['s'],x['x'],x['en'],x['hi']] for x in s['lines']]
        open(O+'stories.json','w').write('[\n'+',\n'.join(json.dumps(s,ensure_ascii=False,separators=(',',':')) for s in S)+'\n]')
