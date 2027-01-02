# finds clips where the voice read its own direction aloud ("softer and slower", "excited and bouncy")
import sys;from sus_lib import *
LX=re.compile(r'so[fv]t[a-z]* and|slower|and slow|excit|bounc|बाउंस|बाउन्स|एक्सा|एक्साइ|सॉफ्टर|सॉफ्ट.? एंड|स्लोअर|स्लोवर|speaks|natural every|simple english|gentle indian|indian accent|सिंपल इंग्लि')
n=0
for nm in sys.argv[1:]:
  p=[p for p in rec() if p['name']==nm][0];c=json.load(open(f"raw/{nm}.json"))['cut'];x=np.load(f"raw/{nm}.npy")
  for m,(s,i) in enumerate(p['lines']):
    if not fresh(ID,p,m):continue
    h=hear(x[int(c[m]*24000):int(c[m+1]*24000)]);n+=1
    if LX.search(h) :print(nm,m,s,i,ID[s]['lines'][i][3],'|',p['tx'][m][:60],'|',h[:110],flush=True)
print(n,'clips heard',sys.argv[1:])
