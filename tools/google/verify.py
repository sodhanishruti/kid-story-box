import sys;from common import *;from align import *;import subprocess
s=[s for s in json.load(open('app/stories.json')) if s['id']==sys.argv[1]][0];l=sys.argv[2];k=6 if l=='hi' else 5
x=np.frombuffer(subprocess.run(['ffmpeg','-loglevel','error','-i',f'app/audio/{s["id"]}-{l}.mp3','-ar','24000','-f','s16le','-'],capture_output=True).stdout,np.int16)
r=align(x,[dev(y[k]) if l=='hi' else y[k] for y in s['lines']]);off=[round(a[0]-t[0],2) for a,t in zip(r,s['tm'][l])];over=[round(t[1]-a[1],2) for a,t in zip(r,s['tm'][l])]
for i,o in enumerate(off):
  if o>.6:print("  late",i,o,s["lines"][i][k][:60])
print(s['id'],'len',round(len(x)/24000,1),'end',s['tm'][l][-1][1],'start offsets',min(off),max(off),'tail room',min(over),'peak',abs(x.astype(int)).max())
