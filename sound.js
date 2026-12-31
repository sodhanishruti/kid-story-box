// Plays a story: recorded stories from one mp3 with line timings, new stories with a live voice.
// Music and sound effects go through Web Audio so they can sit quietly under the narration.
export function makePlayer({audio,opt,on}){
  let ctx,bus,musG,mus,bufs={},live=[],cur=null,L=[],lang='en',pos=0,want=false,raf=0,blobUrl=null,blobFor='',seq=0,tts=null,ttsHi=false,unlocked=false,mode='rec',lastLine=-1,off=false,ctlr;
  const AMB={rain:.5,birds:.4,wind:.4,waves:.45,crickets:.3},LOUD={roar:.6,thunder:.6,boom:.6,horn:.35,cheer:.45,train:.45};
  self.claude?.use('tts').then(async t=>{tts=t;if(!t)return;const l=await t.languages?.().catch(()=>null);ttsHi=!!l?.includes('hi');
    t.onLine(e=>{if(mode==='tts'&&want&&e.id!=null)hit(+e.id)});
    t.onState(e=>{if(e.state==='idle'&&e.reason==='not_granted')off=true})}).catch(()=>{});
  const boot=()=>{ // must run inside a tap
    if(!ctx){ctx=new (self.AudioContext||self.webkitAudioContext)();bus=ctx.createGain();bus.connect(ctx.destination);musG=ctx.createGain();musG.gain.value=0;musG.connect(ctx.destination)}
    ctx.resume();
    if(!unlocked){unlocked=true;audio.src='data:audio/wav;base64,UklGRiQAAABXQVZFZm10IBAAAAABAAEAQB8AAEAfAAABAAgAZGF0YQAAAAA=';audio.play().catch(()=>{})}};
  const buf=u=>bufs[u]??=fetch(u).then(r=>r.arrayBuffer()).then(a=>ctx.decodeAudioData(a)).catch(()=>{delete bufs[u]});
  const fade=(p,v,t)=>{p.cancelScheduledValues(ctx.currentTime);p.setTargetAtTime(v,ctx.currentTime,t)};
  const musicVol=()=>opt.music&&want?opt.musicVol*.62:0;
  async function music(){if(!ctx||!cur)return;const n='bgm/'+(/^(calm|play|adventure|tender|night)$/.test(cur.mood)?cur.mood:'calm')+'.mp3';
    if(want&&opt.music&&mus?.n!==n){mus?.src?.stop();const me=mus={n};const b=await buf(n);if(mus!==me)return;if(!b){mus=null;return}me.src=ctx.createBufferSource();me.src.buffer=b;me.src.loop=true;me.src.connect(musG);me.src.start()}
    fade(musG.gain,musicVol(),.5)}
  async function fx(n){if(!n||!opt.fx||!ctx||!/^\w+$/.test(n))return;const s=seq,b=await buf(`sfx/${n}.mp3`);if(!b||!want||s!==seq)return;
    if(AMB[n])live.filter(x=>x.n===n).forEach(x=>x.src.stop());
    const src=ctx.createBufferSource(),g=ctx.createGain();src.buffer=b;g.gain.value=AMB[n]||LOUD[n]||.42;src.connect(g).connect(bus);src.start();const it={n,src};live.push(it);src.onended=()=>live=live.filter(x=>x!==it)}
  const hush=()=>{seq++;live.forEach(x=>{try{x.src.stop()}catch{}});live=[]};
  const hit=i=>{if(i===lastLine)return;lastLine=i;pos=L.findIndex(x=>x.i===i);on('line',i);fx(L[pos]?.x);on('time',time())};
  const hold=()=>{want=false;cancelAnimationFrame(raf);if(ctx){fade(musG.gain,0,.25);hush()}on('state',false)};
  const done=()=>{want=false;cancelAnimationFrame(raf);if(ctx)fade(musG.gain,0,1);pos=0;lastLine=-1;at=0;on('state',false);on('end')};
  // ---- times: recorded lines have real ones; live lines are estimated from word counts
  const span=x=>cur.tm?cur.tm[lang][x.i]:null,dur=x=>{const s=span(x);return s?s[1]-s[0]:x.text.split(' ').length/2.1+.7+(x.q?4:0)};let at=0;
  const time=()=>{if(!cur||!L.length)return{now:0,total:0};let n=0;for(let i=0;i<pos;i++)n+=dur(L[i]);const s=span(L[pos]);if(s&&want)n+=Math.max(0,Math.min(audio.currentTime,s[1])-s[0]);else if(s)n+=at;return{now:n,total:L.reduce((a,x)=>a+dur(x),0),live:!cur.tm}};
  // ---- recorded
  async function playRec(inside=0){const id=`${cur.id}-${lang}`,my=++tok;
    if(blobFor!==id){ctlr?.abort();ctlr=new AbortController();try{const r=await fetch(`audio/${id}.mp3`,{signal:ctlr.signal});if(!r.ok)throw 0;const b=await r.blob();if(my!==tok)return;if(blobUrl)URL.revokeObjectURL(blobUrl);blobUrl=URL.createObjectURL(new Blob([b],{type:'audio/mpeg'}));audio.src=blobUrl;blobFor=id;
        await new Promise((k,x)=>{audio.onloadedmetadata=k;audio.onerror=x;audio.load()})}catch(e){if(my===tok){hold();on('error','This story did not load. Check your connection and try again.')}return}}
    if(my!==tok||!want)return;audio.currentTime=span(L[pos])[0]+inside;setRate();
    try{await audio.play()}catch{if(my===tok){hold();on('error','Tap play once more to start')}return}
    if(my!==tok)return;cancelAnimationFrame(raf);clearInterval(tick);tick=setInterval(step,60);step();media()}
  let tok=0,tick=0;
  const setRate=()=>{audio.preservesPitch=audio.webkitPreservesPitch=true;audio.defaultPlaybackRate=audio.playbackRate=opt.rate};
  function step(){if(!want||mode!=='rec'){clearInterval(tick);return}
    const s=span(L[pos]);if(!s)return;const t=audio.currentTime;
    if(audio.ended||t>=s[1]-.02){if(pos+1>=L.length){clearInterval(tick);audio.pause();return done()}
      const nx=span(L[pos+1]);pos++;if(Math.abs(nx[0]-s[1])>.1||audio.ended){audio.currentTime=nx[0];if(audio.paused)audio.play().catch(()=>{})}hit(L[pos].i)}
    else hit(L[pos].i);on('time',time())}
  // ---- live voice: Claude's voice first, the phone's own voice where that is not offered
  const others=['buttery','airy','glassy','rounded'],cast=v=>{if(v==='n')return opt.voice;const o=others.filter(x=>x!==opt.voice);return o['kgsb'.includes(v)?0:'mfo'.includes(v)?1:2]};
  const said=x=>lang==='hi'?x.say||x.text:x.text;
  function playLive(){const rest=L.slice(pos),my=++tok;
    if(tts&&!off&&(lang==='en'||ttsHi)){mode='tts';const slow=opt.rate<1;
      const arr=rest.slice(0,100).map((x,k)=>({text:said(x),voice:cast(x.v),rate:Math.max(.7,.88*opt.rate),language:lang==='hi'?'hi':'en',id:String(x.i),gapBeforeMs:rest[k-1]?.q?2000:slow?(opt.rate<.6?1800:1000):500}));
      tts.speak(arr).then(()=>{if(my===tok&&want)done()},e=>{if(my!==tok||e?.reason==='replaced')return;hold();if(e?.code==='not_granted'){off=true;on('error','Reading aloud is turned off for this page. You can turn it on in its Permissions menu.')}else if(e?.code==='rate_limited')on('error','The live voice needs a rest. Try again in a little while.');else if(e?.code!=='stopped')on('error','The voice stopped. Press play to continue.')});return}
    if(off){hold();return on('error','Reading aloud is turned off for this page. You can turn it on in its Permissions menu.')}
    const S=self.speechSynthesis;if(!S){hold();return on('error','This browser has no voice for new stories. Read it aloud together!')}
    mode='sys';S.cancel();const vs=S.getVoices(),code=lang==='hi'?/^hi/i:/^en/i,fem=/female|swara|lekha|heera|neerja|kalpana|veena|isha|samantha|karen|moira|tessa|aria|jenny|zira|susan|serena/i;
    const pool=vs.filter(v=>code.test(v.lang)),voice=pool.find(v=>/in$/i.test(v.lang)&&fem.test(v.name))||pool.find(v=>fem.test(v.name))||pool.find(v=>/in$/i.test(v.lang))||pool[0];
    const PT={k:1.35,g:1.4,b:1.3,s:1.6,p:.8,t:.75,L:.55,a:1.15,o:.95};
    const one=()=>{if(my!==tok||!want)return;const x=L[pos];if(!x)return done();const u=new SpeechSynthesisUtterance(said(x));if(voice)u.voice=voice;u.lang=voice?.lang||(lang==='hi'?'hi-IN':'en-IN');u.rate=.85*opt.rate;u.pitch=PT[x.v]||1.05;u.onstart=()=>my===tok&&hit(x.i);
      u.onend=()=>{if(my!==tok||!want)return;setTimeout(()=>{if(my!==tok||!want)return;if(pos+1>=L.length)return done();pos++;one()},(x.q?4000:450)/opt.rate)};u.onerror=e=>{if(my===tok&&want&&!/cancel|interrupt/.test(e.error)){hold();on('error',S.getVoices().length?'The voice stopped. Press play to continue.':'This device has no reading voice for new stories. You can read this one aloud together.')}};S.speak(u);api._u=u};one()}
  const quiet=()=>{tok++;ctlr?.abort();clearInterval(tick);audio.pause();if(mode==='tts')tts?.stop().catch(()=>{});if(mode==='sys')speechSynthesis.cancel()};
  const media=()=>{const m=navigator.mediaSession;if(!m||!self.MediaMetadata)return;try{m.metadata=new MediaMetadata({title:(lang==='hi'&&cur.hi)||cur.en,artist:"Kabir's story box"});m.setActionHandler('play',()=>api.play());m.setActionHandler('pause',()=>api.pause())}catch{}};
  const api={
    load(s,l,ls,i=-1){quiet();if(want)hush();want=false;cur=s;lang=l;L=ls;at=0;lastLine=-1;let k=L.findIndex(x=>x.i>=i);pos=i<0||k<0?0:k;on('time',time())},
    play(i){if(!cur||!L.length)return;boot();let inside=at;if(i!=null){const k=L.findIndex(x=>x.i===i);if(k>=0){pos=k;inside=0;hush()}lastLine=-1}
      quiet();want=true;at=0;on('state',true);music();if(cur.tm){mode='rec';playRec(inside)}else playLive()},
    pause(){if(cur?.tm&&mode==='rec'){const s=span(L[pos]);at=Math.max(0,audio.currentTime-s[0]);if(at>s[1]-s[0]-.1)at=0}quiet();hold();lastLine=-1},
    stop(){if(!cur)return;quiet();hold();pos=0;at=0;lastLine=-1},
    skip(d){if(!L.length)return;const k=Math.max(0,Math.min(L.length-1,pos+d));api.play(L[k].i)},
    seek(f){let t=f*time().total,k=0;while(k<L.length-1&&t>=dur(L[k]))t-=dur(L[k++]);const go=want;quiet();hush();pos=k;at=cur.tm?t:0;lastLine=-1;if(go){const a=at;want=true;music();cur.tm?playRec(a):playLive()}else{on('line',L[k].i);on('time',time())}},
    rate(){setRate();if(want&&!cur.tm){quiet();lastLine=-1;playLive()}},
    music,time,
    sample(t){boot();if(want)api.pause();if(tts&&!off){mode='tts';tok++;tts.speak(t,{voice:opt.voice,rate:Math.max(.7,.88*opt.rate)}).catch(e=>e?.code!=='stopped'&&on('error','That voice is not available just now.'))}else on('error','Claude voices are not offered in this app. New stories use your phone\'s own voice here.')}
  };return api}
