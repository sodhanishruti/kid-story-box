import sys,threading;from common import *;from plan import pending,rec
ID={s['id']:s for s in S}
def req(p):
  l=p['l'];parts=[]
  for sid,i in p['lines']:
    x=ID[sid]['lines'][i];m={'style':f"{WHO[x[1]]} Speaks {LANG[l]}.{MOOD[x[3]]}"}
    if len(p['who'])>1:m['speaker']=x[1]
    parts.append({'text':(dev(x[6]) if l=='hi' else x[5])+' <long pause>','speechMetadata':m})
  vc=lambda w:{'voice':CAST[w]} if '-' in CAST[w] else {'prebuiltVoiceConfig':{'voiceName':CAST[w]}}
  sc={'voiceConfig':vc(p['who'][0])} if len(p['who'])==1 else {'multiSpeakerVoiceConfig':{'speakerVoiceConfigs':[{'speaker':w,'voiceConfig':vc(w)} for w in p['who']]}}
  b={'contents':[{'role':'user','parts':parts}],'generationConfig':{'responseModalities':['AUDIO'],'speechConfig':sc}}
  q=urllib.request.Request(f"https://generativelanguage.googleapis.com/v1beta/models/{p['model']}:generateContent",json.dumps(b).encode(),{'content-type':'application/json','x-goog-api-key':os.environ['GEMINI_API_KEY']})
  t=time.time()
  try:j=json.load(urllib.request.urlopen(q,timeout=290))
  except urllib.error.HTTPError as e:
    m=re.sub(r'\s+',' ',e.read().decode());print(p['name'],'ERR',e.code,m[:160],re.findall(r'"quotaId": "([^"]+)"|"quotaValue": "(\d+)"|"retryDelay": "([^"]+)"',m),flush=True);return 'day' if 'PerDay' in m else 'err'
  except Exception as e:print(p['name'],repr(e)[:150]);return 'err'
  c=j['candidates'][0];x=b''
  for q in c.get('content',{}).get('parts',[]):
    if 'inlineData' in q:
      d=base64.b64decode(q['inlineData']['data']);x+=d[d.find(b'data')+8:] if d[:4]==b'RIFF' else d
  x=np.frombuffer(x[:len(x)//2*2],np.int16);ch=sum(len(q['text'])-13 for q in parts);r=len(x)/24000
  ok=c.get('finishReason')=='STOP' and ch/24<r<ch/6
  print(p['name'],len(parts),'lines',ch,'chars',round(r),'s',c.get('finishReason'),j.get('usageMetadata',{}).get('candidatesTokenCount'),round(time.time()-t),'s','' if ok else 'BAD',flush=True)
  np.save(('raw/' if ok else 'bad-')+p['name']+'.npy',x);return 'ok' if ok else 'bad'
if __name__=='__main__':
  # one model, all of today's free requests; run check.py on new batches afterwards
  model=sys.argv[1];A=pending();T=[p for p in A if p['model']==model]
  if 'lite' in model:   # spare requests: same narrator voice for parts the main model cannot reach today (EXTRA=all once its limit is used up)
    N=[p for p in A if 'lite' not in p['model']];N=N if os.environ.get('EXTRA')=='all' else N[10:][::-1]
    for p in N[:max(0,10-len(T))]:p['model']=model;T.append(p)
  D=time.strftime('%m%d%H%M')
  for i,p in enumerate(T):p['name']=f"{p['l']}-{''.join(p['who'])}-{D}-{i:02d}";p['tx']=[ID[s]['lines'][j][6 if p['l']=='hi' else 5] for s,j in p['lines']]
  L=threading.Lock();stop=[0]
  def w():
    while 1:
      with L:
        if not T or stop[0]:return
        p=T.pop(0)
      for a in range(3):
        r=req(p)
        if r=='day':stop[0]=1
        if r=='ok':
          import fcntl
          with L,open('.lk','w') as k:
            fcntl.flock(k,2);R=rec();R.append(p);json.dump(R,open('batches.json','w'),ensure_ascii=False)
        if r!='err':break
        time.sleep(40)
  H=[threading.Thread(target=w) for _ in range(2)];[h.start() for h in H];[h.join() for h in H]
