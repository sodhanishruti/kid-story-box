import re,glob,hashlib,json,os
def load():
    S=[]
    for f in sorted(glob.glob('stories/*.txt')):
        for ln in open(f):
            ln=ln.strip()
            if not ln: continue
            if ln[0]=='#':
                p=[x.strip() for x in ln[1:].split('|')]
                assert len(p)==7,(f,ln)
                S.append(dict(id=p[0],en=p[1],hi=p[2],th=p[3].split(','),topic=p[4],mood=p[5],art=p[6],lines=[]))
            else:
                m=re.match(r'([123])([a-zL])(\?)?([!~])?(?:\{(\w+)\})?\s+(.*?)\s*\|\|\s*(.*)$',ln)
                assert m,(f,ln)
                t,v,q,s,x,e,h=m.groups()
                S[-1]['lines'].append(dict(t=int(t),v=v,q=bool(q),s=s or '',x=x or '',en=e,hi=h))
    return S
#            voice, pitch, speed
V={'en':dict(n=('af_heart',1,0.73),k=('af_sky',1.17,0.76),g=('af_bella',1.13,0.76),b=('af_nova',1.12,0.76),m=('af_sarah',1,0.75),p=('am_michael',1,0.76),
 o=('bf_isabella',.93,0.73),t=('bm_george',.95,0.73),L=('am_onyx',.82,0.73),s=('af_sky',1.32,0.79),a=('am_puck',1.06,0.79),f=('bf_emma',1,0.75)),
 'hi':dict(n=('hf_alpha',1,0.73),k=('hf_beta',1.18,0.76),g=('hf_alpha',1.17,0.76),b=('hf_beta',1.1,0.79),m=('hf_beta',1,0.75),p=('hm_omega',1,0.76),
 o=('hf_beta',.9,0.73),t=('hm_psi',.92,0.71),L=('hm_omega',.8,0.73),s=('hf_alpha',1.35,0.79),a=('hm_psi',1.08,0.79),f=('hf_alpha',.95,0.75))}
MOD={'':1,'!':1.07,'~':.9}
def key(lang,l,ph): 
    return hashlib.md5(json.dumps([V[lang][l['v']],l['s'],ph]).encode()).hexdigest()[:16]
