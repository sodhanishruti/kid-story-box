import sys;from common import *;from plan import rec;from align import *
ID={s['id']:s for s in S};p=[p for p in rec() if p['name']==sys.argv[1]][0]
x=np.load(f"raw/{p['name']}.npy");k=6 if p['l']=='hi' else 5;tx=[dev(ID[s]['lines'][i][k]) if p['l']=='hi' else ID[s]['lines'][i][k] for s,i in p['lines']]
r=align(x,tx);g=pauses(x,mn=.12);cut=[0.];bad=[]
for i in range(len(r)-1):
  c=[(b-a,a,b) for a,b in g if b>r[i][1]-.3 and a<r[i+1][0]+.3]
  if c:q=max(c);cut.append((q[1]+q[2])/2);w=q[0]
  else:cut.append((r[i][1]+r[i+1][0])/2);w=0
  if w<.35:bad.append((i,round(w,2),tx[i][-25:]))
cut.append(len(x)/24000);cps=[len(t)/max(.1,(b-a-.7)) for t,a,b in zip(tx,cut,cut[1:])];md=np.median(cps)
odd=[(i,round(c/md,2),tx[i][:40]) for i,c in enumerate(cps) if not .6<c/md<1.65]
json.dump(dict(cut=cut,score=[q[2] for q in r],bad=[b[0] for b in bad],odd=[o[0] for o in odd]),open(f"raw/{p['name']}.json",'w'))
print(p['name'],len(tx),'secs',round(len(x)/24000),'score med %.2f min %.2f'%(np.median([q[2] for q in r]),min(q[2] for q in r)),'rate',round(md,1),'weak cuts',bad,'odd',odd,flush=True)
