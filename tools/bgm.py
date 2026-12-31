import numpy as np,subprocess,soundfile as sf
R=44100;rng=np.random.default_rng(7)
from scipy.signal import fftconvolve,butter,sosfilt
m=lambda n:440*2**((n-69)/12)
def note(kind,n,s):
    T=np.arange(int(s*R))/R;f=m(n)
    if kind=='box': return (np.sin(2*np.pi*f*T)+.28*np.sin(2*np.pi*2*f*T)*np.exp(-3*T)+.1*np.sin(2*np.pi*4.1*f*T)*np.exp(-8*T))*np.exp(-2.3*T)*np.minimum(1,T/.005)
    if kind=='mar': return (np.sin(2*np.pi*f*T)+.22*np.sin(2*np.pi*3.9*f*T)*np.exp(-22*T))*np.exp(-5.5*T)*np.minimum(1,T/.004)
    if kind=='pia': return sum(np.sin(2*np.pi*f*k*T)/k**1.9*np.exp(-(1.1+.7*k)*T) for k in range(1,6))*np.minimum(1,T/.012)
    if kind=='plk':
        P=max(2,int(R/f));b=rng.uniform(-1,1,P);b=np.convolve(np.r_[b,b],np.ones(5)/5,'same')[:P];L=int(s*R);o=np.zeros(L);o[:P]=b
        for i in range(P,L,P):
            q=np.roll(b,1);b=.4985*(b+q);o[i:i+P]=b[:max(0,min(P,L-i))]
        return o*np.minimum(1,T/.003)
    if kind=='pad': return sum(np.sin(2*np.pi*f*dt*T+p) for dt,p in((1,0),(1.003,1),(.997,2)))/3*np.sin(np.pi*np.clip(T/s,0,1))**.7
def make(name,bpm,beats,chords,kind,pat,mel,mv,cv,pv,oct=0,sw=0):
    B=60/bpm;L=int(len(chords)*beats*B*R);o=np.zeros((L,2))
    def add(x,t,v,pan=.5):
        i=(int(t*R)+np.arange(len(x)))%L   # wraps, so the loop is seamless
        np.add.at(o[:,0],i,x*v*np.cos(pan*np.pi/2));np.add.at(o[:,1],i,x*v*np.sin(pan*np.pi/2))
    for c,ch in enumerate(chords):
        t0=c*beats*B
        for n in ch[:3]: add(note('pad',n-12,beats*B*1.35),t0-beats*B*.15,pv)
        for b,i in pat: add(note(kind,ch[i%len(ch)]+oct,2.2),t0+(b+(sw if b%1 else 0))*B,cv*rng.uniform(.8,1),.35)
    for b,n,s in mel: add(note('box' if kind!='pia' else 'pia',n,2.8),b*B+rng.uniform(0,.012),mv*rng.uniform(.8,1),.62)
    ir=rng.standard_normal((int(1.8*R),2))*np.exp(-3.4*np.arange(int(1.8*R))/R)[:,None];ir=sosfilt(butter(2,3200,fs=R,output='sos'),ir,axis=0);ir/=np.sqrt((ir**2).sum(0))
    w=np.stack([fftconvolve(np.tile(o[:,k],2),ir[:,k])[L:2*L] for k in(0,1)],1)
    o=sosfilt(butter(2,5200,fs=R,output='sos'),np.tile(o*.8+w*.45,(2,1)),axis=0)[L:];o/=np.sqrt((o**2).mean())/.05;o*=min(1,.8/abs(o).max())
    sf.write(f'sfx/_{name}.wav',o,R);subprocess.run(['ffmpeg','-y','-loglevel','error','-i',f'sfx/_{name}.wav','-b:a','72k',f'../bgm/{name}.mp3'],check=True);print(name,round(L/R,1),'s')
C,Am,F,G,Em,Dm=[60,64,67,72],[57,60,64,69],[53,57,60,65],[55,59,62,67],[52,55,59,64],[50,53,57,62]
def mel(seq): # "beat:note"
    return [(float(a),int(b),1) for a,b in(x.split(':') for x in seq.split())]
make('calm',66,4,[C,Am,F,G,C,Em,F,G,Am,F,C,G],'box',[(0,0),(1,2),(2,3),(3,2)],mel('2:76 3:79 6:76 10:72 11:74 13:74 16:79 19:76 22:74 26:72 30:71 33:72 35:76 38:74 42:72 46:74'),.16,.07,.07)
make('play',104,4,[C,C,F,G,C,Am,F,G,F,C,Dm,G,C,Am,F,G],'plk',[(0,0),(1,2),(1.5,3),(2,1),(3,2),(3.5,3)],mel('0:76 1:79 2:81 4:79 6:76 8:77 9:81 12:79 14:74 16:76 17:79 20:81 22:79 24:77 28:74 30:71 32:81 34:77 36:79 38:76 40:77 42:74 44:79 48:84 50:79 52:81 56:77 60:74 62:79'),.13,.3,.03,0,.08)
make('adventure',92,4,[Am,F,C,G,Am,Em,F,G,Dm,Am,F,G],'mar',[(0,0),(.5,2),(1,3),(1.5,2),(2,1),(2.5,2),(3,3),(3.5,1)],mel('0:81 3:79 4:77 8:79 11:76 12:74 16:81 18:84 20:83 24:81 28:79 32:77 35:81 36:76 40:77 43:79 44:83'),.12,.16,.08)
make('tender',60,4,[F,C,Dm,Am,F,C,G,G,Am,F,C,C],'pia',[(0,0),(1,1),(2,2),(3,1)],mel('0:72 2:76 4:79 7:76 8:77 10:74 12:76 16:81 18:79 20:76 24:74 26:71 32:72 34:76 36:77 40:76 42:72'),.2,.11,.08)
make('night',54,3,[C,F,C,G,Am,F,C,G,F,C,G,C],'box',[(0,0),(1,2),(2,1)],mel('0:76 2:74 3:72 6:67 9:71 12:72 14:76 15:74 18:72 21:71 24:69 27:67 30:71 33:72'),.13,.07,.1)
