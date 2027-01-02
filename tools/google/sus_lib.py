# second opinion: transcribe each doubtful clip on its own and compare with the text
import sys,difflib;from plan import *
import align as A
inv={i:c for c,i in A.T.items()};ID={s['id']:s for s in S}
def hear(x):
  if len(x)<4000:return ''
  L,t=A.logp(x);o='';p=-1
  for f in L.argmax(1):
    if f!=p and f>2:o+=inv[f]
    p=f
  return o
SK=lambda t:re.sub(r'[^क-ह]','',t)
