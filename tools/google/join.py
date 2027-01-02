# joins finished Google lines into app/audio/<id>-<lang>.mp3 (48k) + timings. stories with any missing line keep the old recording.
import subprocess,shutil;from plan import *
HOME=R;O='app/';os.makedirs(O+'audio',exist_ok=True);SR=24000;PITCH=dict(k=1.06,g=1.06,b=1.08,s=1.18,L=.9)
C={};ID={s['id']:s for s in S}
for p in rec():
  if not os.path.exists(f"raw/{p['name']}.json"):continue
  f=set(flags(p));c=json.load(open(f"raw/{p['name']}.json"))['cut'];x=np.load(f"raw/{p['name']}.npy")
  for m,(s,i) in enumerate(p['lines']):
    if m not in f and fresh(ID,p,m):C[p['l'],s,i]=x[int(c[m]*SR):int(c[m+1]*SR)]
def trim(x):
  a=np.abs(x.astype(np.float32)/32768);r=np.sqrt(np.convolve(a**2,np.ones(480)/480,'same'));k=np.where(r>.012)[0]
  return x[max(0,k[0]-1200):k[-1]+2400] if len(k) else x
def ff(x,af):return np.frombuffer(subprocess.run(['ffmpeg','-loglevel','error','-f','s16le','-ar','24000','-ac','1','-i','-','-af',af,'-ar','24000','-f','s16le','-'],input=x.astype(np.int16).tobytes(),capture_output=True,check=True).stdout,np.int16)
def fix(x,w,tempo):
  x=trim(x);pt=PITCH.get(w,1);f=[]
  if pt!=1:f+=[f'asetrate={int(SR*pt)}','aresample=24000',f'atempo={tempo/pt:.4f}']
  elif abs(tempo-1)>.015:f+=[f'atempo={tempo:.4f}']
  if f:x=ff(x,','.join(f))
  a=x.astype(np.float32);v=a[np.abs(a)>300];g=min(3000/np.sqrt((v**2).mean()),30000/np.abs(a).max()) if len(v) else 1;a=a*g
  n=240;w=np.linspace(0,1,n);a[:n]*=w;a[-n:]*=w[::-1];return a.astype(np.int16)
GAP=lambda x:4.5 if x[2] else 1. if x[3]=='~' else .7
def one(s,l):
  if any((l,s['id'],i) not in C for i in range(len(s['lines']))):return None
  T=[(trim(C[l,s['id'],i]),x) for i,x in enumerate(s['lines'])]
  d=sum(len(a)/SR+GAP(x) for a,x in T if x[0]<=2);g=sum(GAP(x) for x in s['lines'] if x[0]<=2)
  tempo=float(np.clip((d-g)/(91-g),.9,1.15)) if not 87<d<97 else 1.
  P=[np.zeros(SR//4,np.int16)];pos=SR//4;tm=[]
  for a,x in T:
    y=fix(a,x[1],tempo);z=int(GAP(x)*SR);P+=[y,np.zeros(z,np.int16)];tm.append([round(pos/SR,2),round((pos+len(y)+z)/SR,2)]);pos+=len(y)+z
  subprocess.run(['ffmpeg','-y','-loglevel','error','-f','s16le','-ar','24000','-ac','1','-i','-','-b:a','48k','-write_xing','0',f"{O}audio/{s['id']}-{l}.mp3"],input=np.concatenate(P).tobytes(),check=True)
  return tm,tempo,[round(sum(b-a for (a,b),x in zip(tm,s['lines']) if x[0]<=t)) for t in(1,2,3)]
if __name__=='__main__':
  from concurrent.futures import ThreadPoolExecutor
  J=[(s,l) for s in S for l in('hi','en')]
  with ThreadPoolExecutor(3) as p:R=list(p.map(lambda a:one(*a),J))
  new=[];OUT=json.load(open(HOME+'stories.json'));ok={j[0]['id'] for j,r in zip(J,R) if r};have={s['id'] for s in OUT};OUT=[dict(json.loads(json.dumps(s)),tm={}) for s in S if s['id'] not in have and s['id'] in ok]+OUT
  OID={s['id']:s for s in OUT}   # stories not finished keep their old text, audio and timings; brand new ones appear once recorded
  for s in S:
    if s['id'] in OID:OID[s['id']]['hi']=s['hi']
  for (s,l),r in zip(J,R):
    if r:
      o=OID[s['id']];o['tm'][l]=r[0]
      if l=='hi':
        for a,b in zip(o['lines'],s['lines']):a[6]=b[6]
      new.append(f"{s['id']}-{l}");print(s['id'],l,'tempo',round(r[1],2),'sec at 1/1.5/2 min',r[2])
  json.dump(new,open(O+'new.json','w'));open(O+'stories.json','w').write('[\n'+',\n'.join(json.dumps(s,ensure_ascii=False,separators=(',',':')) for s in OUT)+'\n]')
  print('stories with new voice',len(new),'of',2*len(S),'; lines ready',len(C),'of',sum(2*len(s['lines']) for s in S))
