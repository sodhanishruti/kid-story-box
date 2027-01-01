import json,re,os,base64,urllib.request,urllib.error,time,io,wave,numpy as np
R=os.path.join(os.path.dirname(os.path.abspath(__file__)),'../../');lex=dict(l.split()[:2] for l in open(R+'tools/lex.txt') if len(l.split())>=2)
# words spelled the same in Hindi and English: decide from the neighbours
EN_ONLY={'hat','band','has','pair','sir','la','ha'}
def _hi(w,pv,nx,gap):
  if w in EN_ONLY:return False
  if w=='the':return gap!=' ' or nx in('aur','ki','jab','jo','toh','par','and','but','in','with','ek','on','')
  if w=='is':return nx in('smell','mess','week','side','happy','tooth')
  if w=='us':return pv not in('ask','forget','let','like','with')
  if w=='in':return pv=='fell' and nx=='words'
  if w=='so':return nx in('gaya','gayi','gaye','rahe','raha','rahi','nahi')
  if w=='do':return gap!=' ' and pv in('hug','mujhe','aane','time','aur') or nx=='na' or pv=='nikaal'
  if w=='sun':return nx in('rahi','raha','liya','li')
  if w=='let':return nx in('gaya','gayi','gaye')
  if w=='mat':return pv!='blue'
  return True
def dev(t):
  T=list(re.finditer(r"[A-Za-z']+",t));o='';e=0
  for i,m in enumerate(T):
    w=m.group(0).lower();pv=T[i-1].group(0).lower() if i else '';nx=T[i+1].group(0).lower() if i+1<len(T) else '';gap=t[m.end():T[i+1].start()] if i+1<len(T) else ''
    o+=t[e:m.start()]+(lex[w] if w in lex and _hi(w,pv,nx,gap) else m.group(0));e=m.end()
  return o+t[e:]
S=json.load(open('next.json' if os.path.exists('next.json') else R+'stories.json'))   # the text to record
CAST=dict(n='Sulafat',k='Leda',m='en-in-assistant-3',p='en-in-assistant-11',o='en-in-storyteller-9',t='en-in-podcaster-1',f='en-in-tutor-7',g='Zephyr',b='Autonoe',s='Laomedeia',a='Puck',L='Algenib')
LANG=dict(hi='natural, everyday Hinglish, the way a young Bangalore family talks at home',en='simple English with a gentle Indian accent')
WHO=dict(n='A warm, soothing Indian woman telling a bedtime story to a four-year-old beside her. Unhurried and clear, with a smile in the voice.',
k='A cheerful, curious four-year-old Indian boy. Small, high, bright child voice; honest and lively, never shrill.',
m='A loving young Indian mother talking softly to her small son. Tender, patient, reassuring.',
p='A loving Indian father talking to his small son. Warm, relaxed, playful, gentle.',
o='An affectionate Indian grandmother in her sixties talking to her little grandson. Slow, twinkling, wise.',
t='An affectionate Indian grandfather in his seventies talking to his little grandson. Slow, soft, amused.',
f='A kind Indian teacher speaking to small children. Clear, calm, encouraging.',
g='A friendly little Indian girl of about five. Light, high, natural child voice.',
b='A friendly little Indian boy of about six. Light, natural child voice, a bit cheeky.',
s='A tiny storybook animal: small, high, sweet and quick, but clear.',
a='A friendly storybook character, a little funny and quirky, clear for small children.',
L='A very big storybook animal: deep, slow and rumbling, but kind, never frightening.')
MOOD={'':'','!':' Excited and bouncy.','~':' Softer and slower.'}
def tts(voice,parts,model):
  b={'contents':[{'role':'user','parts':[{'text':t,'speechMetadata':{'style':s}} for t,s in parts]}],'generationConfig':{'responseModalities':['AUDIO'],'speechConfig':{'voiceConfig':{'voice':voice} if '-' in voice else {'prebuiltVoiceConfig':{'voiceName':voice}}}}}
  q=urllib.request.Request(f'https://generativelanguage.googleapis.com/v1beta/models/{model}:generateContent',json.dumps(b).encode(),{'content-type':'application/json','x-goog-api-key':os.environ['GEMINI_API_KEY']})
  try:j=json.load(urllib.request.urlopen(q,timeout=280))
  except urllib.error.HTTPError as e:return None,(e.code,e.read().decode())
  c=j['candidates'][0];P=[p['inlineData'] for p in c.get('content',{}).get('parts',[]) if 'inlineData' in p]
  if not P:return None,(0,json.dumps(j)[:500])
  x=[]
  for p in P:
    d=base64.b64decode(p['data'])
    if d[:4]==b'RIFF':
      i=d.find(b'data');d=d[i+8:]
    x.append(np.frombuffer(d[:len(d)//2*2],np.int16))
  return np.concatenate(x),(c.get('finishReason'),j.get('usageMetadata',{}).get('candidatesTokenCount'))
def pauses(x,sr=24000,thr=.006,mn=.25):
  a=x.astype(np.float32)/32768;h=sr//100;e=np.array([np.sqrt((a[i:i+h*2]**2).mean()) for i in range(0,len(a)-h,h)]);q=e<thr;g=[];i=0
  while i<len(q):
    if q[i]:
      j=i
      while j<len(q) and q[j]:j+=1
      if (j-i)/100>=mn:g.append((i/100,j/100))
      i=j
    else:i+=1
  return g
