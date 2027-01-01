# batches.json: every recorded batch (name,l,who,lines,model). A line counts as done only when check.py passed it.
from common import *
NEW={'super-brush','too-many-sweets','always-with-you','gentle-hands','tomato-soup','sunday-screen'}
def rec():return json.load(open('batches.json')) if os.path.exists('batches.json') else []
def flags(p):
  """indexes of lines in a recorded batch that were skipped, garbled or badly cut"""
  j=json.load(open(f"raw/{p['name']}.json"));out=[]
  n=len(p['lines']);T=[len(t) for t in p['tx']];c=j['cut'];d=[c[i+1]-c[i] for i in range(n)]
  r=[t/max(.1,x-.7) for t,x in zip(T,d)];md=np.median(r)
  X={(a,b,c) for a,b,c in(json.load(open('redo.json')) if os.path.exists('redo.json') else [])}   # found by ear or edge.py
  for i in range(n):
    q=r[i]/md
    if (p['name'],*p['lines'][i]) in X or min(d[max(0,i-1):i+2])<.5 or q>3 or(T[i]>=12 and q>1.9)or(T[i]>=25 and q<.4)or i in j['bad'] or(p['l']=='en' and j['score'][i]<-2):out.append(i)
  return out
def fresh(ID,p,m):
  s,i=p['lines'][m];return p['tx'][m]==ID[s]['lines'][i][6 if p['l']=='hi' else 5]   # text not changed since recording
def pending():
  done=set();ID={s['id']:s for s in S}
  for p in rec():
    f=set(flags(p));done|={(p['l'],s,i) for m,(s,i) in enumerate(p['lines']) if m not in f and fresh(ID,p,m)}
  P=[]
  def grp(l,ws,cap,model):
    k=6 if l=='hi' else 5;B=[];n=0
    def put():
      nonlocal B,n
      if B:P.append(dict(l=l,who=ws,lines=B,model=model))
      B=[];n=0
    for s in S:
      y=[[s['id'],i] for i,x in enumerate(s['lines']) if x[1] in ws and (l,s['id'],i) not in done];z=sum(len(s['lines'][i][k]) for _,i in y)
      if B and (n+z>cap or len(B)+len(y)>(85 if 'n' in ws else 100)):put()
      B+=y;n+=z
    put()
  def even(l):   # narrator: whole stories spread evenly over as few requests as fit; the newest stories share the first one
    k=6 if l=='hi' else 5;Y=[]
    for s in S:
      y=[[s['id'],i] for i,x in enumerate(s['lines']) if x[1]=='n' and (l,s['id'],i) not in done]
      if y:Y.append((sum(len(ID[a]['lines'][i][k]) for a,i in y),y))
    if not Y:return
    n=-(-sum(z for z,_ in Y)//5600);B=[[0,[]] for _ in range(n)]
    for z,y in [q for q in Y if q[1][0][0] in NEW]+sorted([q for q in Y if q[1][0][0] not in NEW],key=lambda q:-q[0]):
      b=B[0] if y[0][0] in NEW and B[0][0]+z<=5600 else min(B,key=lambda b:b[0]);b[0]+=z;b[1]+=y
    for z,y in B:
      if y:P.append(dict(l=l,who=['n'],lines=y,model=F))
  F,G='gemini-3.8-flash-tts','gemini-3.8-flash-lite-tts'
  for l in('en','hi'):
    even(l);grp(l,['k'],4200,G)
    for ws in(['m','p'],['f','g'],['b','s'],['a','L'],['o','t']):grp(l,ws,4200,G)
  return P
if __name__=='__main__':
  for p in rec():print(p['name'],len(p['lines']),'redo',flags(p))
  import collections;print('left',collections.Counter(p['model'] for p in pending()),[(p['l'],''.join(p['who']),len(p['lines'])) for p in pending()])
