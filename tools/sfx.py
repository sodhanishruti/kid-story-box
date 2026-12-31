import json,os,subprocess,numpy as np,soundfile as sf
from concurrent.futures import ThreadPoolExecutor
from scipy.signal import butter,sosfilt,lfilter,resample_poly,fftconvolve
R=44100; rng=np.random.default_rng(4); d=json.load(open('sfx/cc0.json')); OUT='../'
def get(k):
    p=f'sfx/raw/{k}.wav'
    if not os.path.exists(p): subprocess.run(['curl','-sSfL','--retry','3','-o',p,f'https://raw.githubusercontent.com/karolpiczak/ESC-50/master/audio/{k}.wav'],check=True)
    return k
cand={c:v[::max(1,len(v)//9)][:9] for c,v in d.items()}
with ThreadPoolExecutor(12) as P: list(P.map(get,[k for v in cand.values() for k in v]))
def rd(k): x,_=sf.read(f'sfx/raw/{k}.wav'); return x if x.ndim==1 else x.mean(1)
def feat(x):
    S=np.abs(np.fft.rfft(x[:len(x)//2048*2048].reshape(-1,2048),axis=1)); b=np.geomspace(2,1024,25).astype(int)
    return np.log(np.array([[S[:,a:c+1].mean() for a,c in zip(b,b[1:])]])+1e-4)[0]
used={}
def med(c):
    xs=[rd(k) for k in cand[c]]; F=np.array([feat(x) for x in xs]); F-=F.mean(1,keepdims=True)
    act=np.array([(np.abs(x)>1e-3).mean() for x in xs])          # prefer clips that are not mostly silence
    D=np.array([np.linalg.norm(F-f,axis=1).mean() for f in F])/act.clip(.2,1); i=int(D.argmin()); used[c]=cand[c][i]; return xs[i]
def lp(x,f,o=2): return sosfilt(butter(o,f,'low',fs=R,output='sos'),x)
def hp(x,f,o=2): return sosfilt(butter(o,f,'high',fs=R,output='sos'),x)
def bp(x,a,b,o=2): return sosfilt(butter(o,[a,b],'band',fs=R,output='sos'),x)
def fade(x,a=.05,b=.5):
    x=x.copy();n=int(a*R);m=min(int(b*R),len(x)); x[:n]*=np.linspace(0,1,n); x[-m:]*=np.linspace(1,0,m)**1.5; return x
def cut(x,sec):   # loudest window, starting just before its first sound
    n=int(sec*R); 
    if len(x)<=n: return x
    c=np.cumsum(np.r_[0,x**2]); s=int((c[n:]-c[:-n]).argmax()); return x[s:s+n]
def norm(x,r=.07,pk=.7): x=x/(np.sqrt((x**2)[np.abs(x)>.02*np.abs(x).max()].mean())+1e-9)*r; return x*min(1,pk/np.abs(x).max())
def loop(x,sec,ov=.8):
    n=int(ov*R);o=x.copy();w=np.linspace(0,1,n)
    while len(o)<sec*R: o=np.r_[o[:-n],o[-n:]*np.sqrt(1-w)+x[:n]*np.sqrt(w),x[n:]]
    return o[:int(sec*R)]
def save(n,x,r=.07,f=(.03,.5)):
    sf.write('sfx/_'+n+'.wav',norm(fade(x,*f),r),R); subprocess.run(['ffmpeg','-y','-loglevel','error','-i',f'sfx/_{n}.wav','-ac','1','-b:a','64k',OUT+f'sfx/{n}.mp3'],check=True)
t=lambda s:np.arange(int(s*R))/R
def pl(*a):  # place (time, signal)
    L=max(int(s*R)+len(x) for s,x in a);o=np.zeros(L)
    for s,x in a:o[int(s*R):int(s*R)+len(x)]+=x
    return o
def tone(f,s,h=(1,),dec=4): T=t(s);return sum(a*np.sin(2*np.pi*f*(i+1)*T) for i,a in enumerate(h))*np.exp(-dec*T)*np.minimum(1,T/.004)
N=lambda s:rng.standard_normal(int(s*R))
# recorded
for n,c,s in [('brush','brushing_teeth',4),('water','pouring_water',4),('flush','toilet_flush',4.5),('crow','crow',2.5),('dog','dog',1.5),('frog','frog',3),('train','train',5),('horn','car_horn',1.4),
 ('clap','clapping',3.5),('laugh','laughing',2.6),('knock','door_wood_knock',1.8),('plane','airplane',5),('clock','clock_tick',4),('snore','snoring',4),('footsteps','footsteps',4),('drop','water_drops',1.6),
 ('engine','engine',4),('drink','drinking_sipping',3),('pig','pig',2),('goat','sheep',2),('click','mouse_click',.6)]: save(n,cut(med(c),s),.06)
for n,c in [('rain','rain'),('birds','chirping_birds'),('wind','wind'),('waves','sea_waves'),('crickets','crickets')]:
    x=med(c); x=hp(x,150) if n!='crickets' else lp(x,6000); save(n,loop(x,16),.05,(1.2,4))
save('thunder',lp(med('thunderstorm'),1800),.09,(.05,1.5)); c,l=med('clapping'),med('laughing'); save('cheer',pl((0,norm(cut(c,3.5))),(.4,norm(cut(l,2.4),.05))),.06)
# synthesised
def roar(s=2.6):
    T=t(s);f=(70+55*np.sin(np.pi*np.clip(T/s,0,1))**1.2)*(1+.03*lp(N(s),14)*30); ph=2*np.pi*np.cumsum(f)/R
    src=(ph%(2*np.pi)/np.pi-1)+.5*((ph/2)%(2*np.pi)/np.pi-1)+.35*N(s); src*=1+.55*np.sin(2*np.pi*27*T+2*lp(N(s),6)*20)
    y=1.0*bp(src,180,420)+.9*bp(src,500,900)+.45*bp(src,1100,1700)+.2*bp(src,2200,3200)
    return np.tanh(1.6*y)*np.minimum(1,T/.25)*np.clip((s-T)/1.1,0,1)**1.3
save('roar',roar(),.11,(.02,.4))
T=t(2.2);save('boom',lp(N(2.2),220,4)*np.exp(-2.2*T)*6+np.sin(2*np.pi*np.cumsum(90*np.exp(-3*T)+34)/R)*np.exp(-2.5*T),.1)
T=t(.9);save('boing',np.sin(2*np.pi*np.cumsum(190+170*np.exp(-2*T)*np.sin(2*np.pi*9*T)+120*T)/R)*np.exp(-4*T),.07,(.005,.2))
save('magic',pl(*[(.085*i,tone(f,1.6,(1,.25,.1),3.2)*.5) for i,f in enumerate([1047,1319,1568,2093,2637,3136,2637,3136,4186])]),.045,(.005,.6))
T=t(.16);save('pop',np.sin(2*np.pi*np.cumsum(380+2600*T)/R)*np.exp(-26*T),.09,(.002,.05))
hb=lambda a:np.sin(2*np.pi*np.cumsum(62*np.exp(-9*t(.25))+38)/R)*np.exp(-15*t(.25))*a
save('heartbeat',pl(*[(i*.95+o,hb(a)) for i in range(4) for o,a in((0,1),(.27,.7))]),.13,(.005,.2))
def sw(s,a,b,k=1): # noise sweep
    n=N(s);T=t(s);e=np.sin(np.pi*T/s)**k;o=np.zeros_like(n);B=24
    for i in range(B):
        w=np.clip(1-abs(T/s*(B-1)-i),0,1);f=a*(b/a)**(i/(B-1));o+=bp(n,f*.7,f*1.4)*w
    return o*e
save('whoosh',sw(1.2,300,2600,2),.07); save('rocket',lp(N(4),900)*np.minimum(1,t(4)/.5)*np.exp(-.55*t(4))+.4*sw(4,200,1800),.08,(.05,1.5))
save('splash',pl((0,sw(.25,2500,900)*1.6),(.08,bp(N(.9),500,5000)*np.exp(-6*t(.9))),*[(.3+.09*i+rng.random()*.08,tone(700+900*rng.random(),.12,(1,),30)*.4) for i in range(9)]),.09,(.005,.3))
save('bubbles',pl(*[(i*.2+rng.random()*.1,(lambda T,f:np.sin(2*np.pi*np.cumsum(f+f*5*T)/R)*np.exp(-22*T)*np.minimum(1,T/.01))(t(.2),320+400*rng.random())) for i in range(12)]),.06,(.005,.2))
bell=lambda f:sum(a*tone(f*m,1.8,(1,),dd) for m,a,dd in((1,1,2.6),(2.01,.5,3.5),(2.99,.25,5),(4.2,.15,7)))
save('bell',pl((0,bell(784)),(.45,bell(622))),.06,(.004,.6))
ring=np.sin(2*np.pi*620*t(.9))*(.6+.4*np.sign(np.sin(2*np.pi*20*t(.9))))+.5*np.sin(2*np.pi*780*t(.9)); save('phone',pl((0,fade(lp(ring,3000),.02,.1)),(1.3,fade(lp(ring,3000),.02,.1))),.045,(.01,.1))
save('wings',pl(*[(i*.105,bp(N(.09),250,1800)*np.hanning(int(.09*R))*(1-.05*i)) for i in range(15)]),.06,(.005,.4))
save('crash',pl(*[(tt,(tone(f,.18,(1,.5,.35),24)+.4*bp(N(.18),400,3000)*np.exp(-45*t(.18)))*a) for tt,f,a in[(0,240,1),(.09,330,.8),(.15,280,.9),(.26,410,.6),(.36,350,.7),(.5,460,.4),(.63,390,.35),(.82,500,.22)]]),.1,(.002,.2))
def honk(s=.33):T=t(s);f=390+40*np.sin(np.pi*T/s);p=2*np.pi*np.cumsum(f)/R;return bp(p%(2*np.pi)/np.pi-1,500,2200)*np.hanning(len(T))**.4
save('goose',pl((0,honk()),(.45,honk(.28))),.06,(.005,.05))
json.dump(used,open('sfx/used.json','w'));print(used)
