import re,json,os
from kokoro_onnx.tokenizer import Tokenizer
T=Tokenizer(); C={}
def esp(t,l):
    if (t,l) not in C:
        p=T.phonemize(t,l)
        for a,b in (E2M if l!='hi' else H2M): p=p.replace(a,b)
        C[t,l]=p
    return C[t,l]
# espeak notation -> the notation Kokoro was trained on (misaki)
H2M=[('dʒ','ʤ'),('tʃ','ʧ'),('aɪ','I'),('aʊ','W'),('eɪ','A'),('oʊ','O')]
E2M=H2M+[('ɔɪ','Y'),('əl ','ᵊl '),('ɚ','əɹ'),('ɐ','ə'),('ɜːɹ','ɜɹ'),('ɜː','ɜɹ'),('ɪə','iə'),('ː',''),('o','ɔ'),('ɾ','T'),('ʔ','t'),('e','A')]
# Indian names and words, in Kokoro's phoneme set
N=dict(kabir='kəbˈɪɹ',mamma='mˈɑmə',papa='pˈɑpə',ajji='ˈʌʤi',thatha='tˈɑtə',zoya='zˈɔjə',dev='dˈAv',tara='tˈɑɹə',meera='mˈiɹə',ishaan='ɪʃˈɑn',
 dosa='dˈOsə',dosas='dˈOsəz',idli='ˈɪdli',idlis='ˈɪdliz',pulao='pəlˈW',makhana='məkˈɑnə',pushpa='pˈʊʃpə',laddoo='lˈʌdu',bajji='bˈʌʤi',bajjis='bˈʌʤiz',rao='ɹˈW',
 chennai='ʧˈɛnI',mysuru='mIsˈʊɹu',lalbagh='lˈɑlbɑɡ',cubbon='kˈʌbən',ulsoor='ˈʌlsuɹ',nandi='nˈʌndi',bannerghatta='bˈʌnɚɡˌʌtə',diya='dˈiə',diyas='dˈiəz',diwali='dɪvˈɑli',
 bangalore='bˈæŋɡəlˌɔɹ',chutney='ʧˈʌtni',sambar='sˈɑmbɑɹ',rangoli='ɹæŋɡˈOli',namaste='nˌʌməstˈA',kurta='kˈʊɹtə',vande='vˈʌndA',bharat='bˈɑɹət')
P=re.compile(r'\b('+'|'.join(sorted(N,key=len,reverse=True))+r')\b',re.I)
def en(t):
    # placeholder names phonemised separately so espeak never mangles them
    out=[];i=0
    for m in P.finditer(t):
        out.append(('t',t[i:m.start()]));out.append(('n',N[m[1].lower()]));i=m.end()
    out.append(('t',t[i:]));r=''
    for k,x in out:
        if k=='n': r+=x
        elif x.strip():
            lead=' ' if x[0]==' ' else ''; tail=' ' if x[-1]==' ' else ''
            if x.startswith("'s"): r+='z'; x=x[2:]; lead=' ' if x[:1]==' ' else ''
            if re.search(r'\w',x):
                a=re.match(r'\s*([,.!?]*)',x); r+=a[1]+(' ' if a[1] else lead)+esp(x[a.end():].strip(),'en-us').strip()+tail
            else: r+=x.strip()+tail
        else: r+=x
    return re.sub(r'\s+',' ',r).strip()
LEX=dict(l.split()[:2] for l in open('lex.txt') if len(l.split())>=2) if os.path.exists('lex.txt') else {}
def tokhi(t): return re.findall(r"[A-Za-z'~]+|[^A-Za-z'~]+",t)
# phrases where a word that is usually Hindi is the English one
ENG=[(r'We are the potatoes','We~ are~ the~ potatoes'),(r'\bThe Loud','The~ Loud'),(r'\b(poora|Humare|Apne|humara) band\b',r'\1 band~'),(r'mere band par','mere band~ par'),(r'rubber band','rubber band~'),(r'\bpair boots','pair~ boots'),(r'ek hi pair dekha','ek hi pair~ dekha'),(r'blue mat\b','blue mat~'),(r'chhota sun draw','chhota sun~ draw')]
def hi(t):
    for a,b in ENG: t=re.sub(a,b,t)
    # Hindi words -> Devanagari -> Hindi phonemes; English words -> English phonemes
    runs=[]
    for w in tokhi(t):
        if not re.match(r"[A-Za-z]",w):
            if runs: runs[-1][1]+=w
            continue
        k='hi' if w.lower() in LEX else 'en'; x=LEX.get(w.lower(),w).replace('~','')
        if runs and runs[-1][0]==k: runs[-1][1]+=x
        else: runs.append([k,x])
    r=''
    for k,x in runs:
        tail=re.search(r'[^\w]*$',x)[0] if k=='en' else re.search(r'[\s,.!?]*$',x)[0]
        core=x[:len(x)-len(tail)]
        r+=(en(core) if k=='en' else esp(core,'hi').strip())+tail
    return re.sub(r'\s+',' ',r).strip()
def ph(lang,t):
    p=en(t) if lang=='en' else hi(t)
    return ''.join(c for c in p if c in T.vocab)
