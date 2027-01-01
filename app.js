import {art,artNames} from './art.js';
import {makePlayer} from './sound.js';
import {writer} from './claude.js';
const $=i=>document.getElementById(i),esc=s=>String(s??'').replace(/[&<>"']/g,m=>`&#${m.charCodeAt()};`);
export const THEMES={self:['Self care','#9fd8ef'],feel:['Feelings','#f7b3a4'],resp:['Respect','#ffd76a'],mom:['Mamma & me','#f6b6cd'],dad:['Papa & me','#a9d6b0'],fam:['Family days','#ffc98f'],moral:['Moral tales','#cdbcea'],friend:['Friendship','#a8dcd3'],brave:['Being brave','#ffb98a'],safe:['Staying safe','#f5de7a'],wonder:['Curious minds','#a9c9f2'],world:['Caring for nature','#bfe08f'],night:['Bedtime','#8fa9d6']};
const MOODS={calm:'Calm',play:'Playful',adventure:'Adventure',tender:'Tender',night:'Sleepy'},col=s=>(THEMES[s.th[0]]||THEMES.wonder)[1];
const TIPS={"Brushing by myself":"Hand him the brush first and do a short check at the end. Let him be the hero and you the helper: praise the trying, not how neat it was.","Less sugar":"Agree when sweets happen, and keep the jar out of sight. Avoid using sweets as a prize, since that makes them more special.","Feeling clingy":"Play the next-room game for a minute a day and stretch it slowly. Always say goodbye and when you will be back; slipping away makes clinging stronger.","Hitting":"Hold his hand gently and say, \"I will not let you hit me.\" Keep the no, name the feeling, and practise the lemon and the flower when he is calm.","Drinking soup":"Let him help cook, serve a small bowl, and eat the same soup beside him. No forcing and no bargaining: it can take many tries.",Anger:'Accept the feeling, limit the action: "You are angry. I will not let you throw." Practise the flower and candle breath when he is calm, so it is ready when he is not.',Sadness:'Sit with the sadness before you fix it. Naming it aloud ("you miss him") helps it pass sooner than cheering him up.',Shyness:'Avoid calling him shy in front of others. Offer one tiny step, such as a wave, and let him warm up.',Impatience:'Waiting is a skill. Give him a job or a game while he waits, and praise the waiting itself.',Fear:'Do not tell him there is nothing to fear. Stay close, look at it together, and let him choose the next small step.',Happiness:'At bedtime, each of you can name one small good thing from the day.',Love:'Children test love when they feel unsure of it. Tell him that your love stays, even when you are cross.',Jealousy:'Treat jealousy as normal, not naughty. "You wish you had that too" is often all he needs to hear.',Disappointment:'Let him be sad about the lost plan before offering a new one.','Missing someone':'A visible countdown, such as paper hearts, makes an absence easier to understand.','Saying sorry':'Thank him for the truth first. Then help him repair, instead of forcing a quick sorry.','My body, my rules':'Let him refuse hugs and tickles, even from family. It teaches him that his "no" counts everywhere.','Road safety':'Say "stop, look, listen" aloud at every crossing. He still needs your hand each time.','If I get lost':'Practise your full names and phone number, and act out asking a shop helper.','Screen time':'Agree the number of shows before starting, and have the next activity ready when it ends.','Less junk':'Keep treats ordinary: a small planned portion works better than a ban or a reward.','Healthy eating':'Offer, do not force. Children may need to meet a new food ten times or more before they like it.'};
const TT={self:'Do it alongside him for a week. Habits stick when they feel like time together, not like orders.',feel:'Ask "where in your body do you feel it?" It helps a child notice a feeling early.',resp:'Children copy the tone we use. Let him hear you say please, thank you and sorry to everyone.',mom:'Try a small version of this outing together. Your attention matters more than the place.',dad:'Let him lead the play for ten minutes, without teaching or correcting.',fam:'Ask each person for their best moment of the day.',moral:'Ask "what would you have done?" before you explain the lesson.',friend:'Act out the hard moment with toys, and swap roles.',brave:'Praise the trying, not the result: "You were scared and you still did it."',safe:'Rehearse calmly at home, as a game, more than once.',wonder:'It is fine to say "I do not know, let us find out."',world:'Give him one small living thing to look after every day.',night:'Read slowly, dim the lights, and let your voice get softer.'};
const IC={play:'M8 5v14l11-7z',pause:'M7 5h4v14H7zm6 0h4v14h-4z',prev:'M7 6h2v12H7zm12 0v12l-9-6z',next:'M15 6h2v12h-2zM5 6v12l9-6z',heart:'M12 20C5 15 3 11.500 4 8c1-3.500 6-4 8-.500C14 4 19 4.500 20 8c1 3.500-1 7-8 12z',down:'M5 9l7 7 7-7',music:'M9 18a3 3 0 11-2-2.800V5l12-2v12a3 3 0 11-2-2.800V7.400L9 8.800z',book:'M3 5c4-1.500 7-1 9 1 2-2 5-2.500 9-1v14c-4-1.500-7-1-9 1-2-2-5-2.500-9-1z',plus:'M11 4h2v7h7v2h-7v7h-2v-7H4v-2h7z',gear:'M4 6h9a3 3 0 016 0h1v2h-1a3 3 0 01-6 0H4zm0 10h1a3 3 0 016 0h9v2h-9a3 3 0 01-6 0H4z'};
for(const k in IC)IC[k]=IC[k].replace(/(\.\d)00/g,'$1');
const ic=k=>k==='down'?`<svg viewBox="0 0 24 24"><path d="${IC.down}" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/></svg>`:`<svg viewBox="0 0 24 24"><path d="${IC[k]}"/></svg>`;

/* ---------- saved things ---------- */
const ls=(k,d)=>{try{return JSON.parse(localStorage.getItem('kb-'+k))??d}catch{return d}},put=(k,v)=>{try{localStorage.setItem('kb-'+k,JSON.stringify(v))}catch{}};
const O=Object.assign({lang:'en',rate:1,len:1.5,music:true,musicVol:.5,fx:true,voice:'buttery',name:'Kabir'},ls('opt',{}));
const saveO=()=>put('opt',O);
let base=[],mine=ls('mine',[]),favs=new Set(ls('favs',[])),heard=new Set(ls('heard',[])),ops=ls('ops',{});
let col_=null; // private per-person collection, when signed in
const flush=async()=>{if(!col_)return;for(const [k,v] of Object.entries(ops)){try{const d=col_.doc(k);v?await d.set(v):await d.delete();if(ops[k]===v)delete ops[k]}catch{break}}put('ops',ops)};
let chain=Promise.resolve();
const sync=(k,v)=>{ops[k]=v;put('ops',ops);put('favs',[...favs]);put('mine',mine);chain=chain.then(flush)};
const okStory=s=>s&&typeof s.id==='string'&&/^[\w-]+$/.test(s.id)&&Array.isArray(s.lines)&&Array.isArray(s.th);
(async()=>{try{
  const [db,user]=await Promise.all([self.claude?.use('db'),self.claude?.use('user')]);const id=await user?.id();if(!db||!id)return;
  col_=db.collection('data/users/'+id);await flush();
  col_.onSnapshot(sn=>{if(sn.metadata?.fromCache)return;const f=new Set,m=[];
    for(const d of sn.docs){const v=d.data();if(ops[d.id]===null)continue;if(v?.k==='fav')f.add(v.sid);else if(v?.k==='story'){try{const s=JSON.parse(v.json);if(okStory(s))m.push(s)}catch{}}}
    for(const [k,v] of Object.entries(ops)){if(v?.k==='fav')f.add(v.sid);if(v?.k==='story'&&!m.some(s=>'st-'+s.id===k))m.push(JSON.parse(v.json))}
    favs=f;mine=m.sort((a,b)=>(b.at||0)-(a.at||0));put('favs',[...favs]);put('mine',mine);drawAll()},()=>{});
}catch{}})();
const all=()=>[...mine,...base.filter(s=>s.tm[O.lang])],find=id=>[...mine,...base].find(s=>s.id===id);
const setFav=id=>{const on=!favs.has(id);on?favs.add(id):favs.delete(id);sync('fav-'+id,on?{k:'fav',sid:id}:null);toast(on?'Added to favourites':'Removed from favourites');drawAll()};
const keep=s=>{mine=[s,...mine.filter(x=>x.id!==s.id)];sync('st-'+s.id,{k:'story',json:JSON.stringify(s)});drawAll()};
let tt;const toast=m=>{$('toast').textContent=m;clearTimeout(tt);tt=setTimeout(()=>$('toast').textContent='',3200)};

/* ---------- library ---------- */
const title=(s,l=O.lang)=>(l==='hi'&&s.hi)||s.en||s.hi,F={q:'',th:'',topic:'',mood:'',heard:''};
const heartB=s=>`<button class="fav" data-fav="${esc(s.id)}" aria-pressed="${favs.has(s.id)}" aria-label="Favourite: ${esc(title(s))}">${ic('heart')}</button>`;
const card=s=>`<article class="card" style="--c:${col(s)}"><button class="open" data-open="${esc(s.id)}"><span class="pic">${art(s.art)}</span><strong>${esc(title(s))}</strong><small>${esc([THEMES[s.th[0]]?.[0],...s.topic].filter(Boolean).slice(0,3).join(' · '))}</small></button>${heartB(s)}</article>`;
const chip=(d,v,t,on,c)=>`<button type="button" class="chip" data-${d}="${esc(v)}" aria-pressed="${on}"${c?` style="--c:${c}"`:''}>${esc(t)}</button>`;
const empty=(a,b,t,x='')=>`<div class="empty">${art(a)}<b>${b}</b>${t}${x}</div>`;
const norm=s=>s.toLowerCase().normalize('NFKD').replace(/[^a-z0-9 ]/g,' ');
const hay=s=>norm([s.en,s.hi,...s.topic,...s.th.map(t=>THEMES[t]?.[0])].join(' '));
function drawList(){
  const w=norm(F.q).split(' ').filter(Boolean);
  const L=all().filter(s=>(!F.th||s.th.includes(F.th))&&(!F.topic||s.topic.includes(F.topic))&&(!F.mood||s.mood===F.mood)&&(!F.heard||(F.heard==='new')===!heard.has(s.id))&&(!w.length||w.every(x=>hay(s).includes(x))));
  if(F.th)L.sort((a,b)=>a.th.indexOf(F.th)-b.th.indexOf(F.th));
  $('list').innerHTML=L.map(card).join('')||empty('question','No story found','Try a shorter word, or clear the filters.','<br><button class="chip" data-clear>Clear all</button>');
  $('count').textContent=base.length?`${L.length} ${L.length===1?'story':'stories'}`:'';
  $('themes').innerHTML=chip('th','','All',!F.th,'#fff3cf')+Object.entries(THEMES).map(([k,[n,c]])=>chip('th',k,n,F.th===k,c)).join('');
  const tp=F.th?[...new Set(all().filter(s=>s.th[0]===F.th).flatMap(s=>s.topic))]:[];
  $('topics').innerHTML=tp.length>1?tp.map(t=>chip('topic',t,t,F.topic===t)).join(''):'';
  const n=[F.mood,F.heard].filter(Boolean).length;$('fn').textContent=n||'';
  $('panel').innerHTML=`<h4>Mood</h4><div class="row wrap">${Object.entries(MOODS).map(([k,n])=>chip('mood',k,n,F.mood===k)).join('')}</div><h4>Show</h4><div class="row wrap">${chip('heard','new','Not heard yet',F.heard==='new')}${chip('heard','old','Heard before',F.heard==='old')}</div><button class="chip" data-clear>Clear all</button>`;
}
function drawAll(){
  const keepX=[$('themes').scrollLeft,$('topics').scrollLeft];drawList();$('themes').scrollLeft=keepX[0];$('topics').scrollLeft=keepX[1];
  const fv=all().filter(s=>favs.has(s.id));$('favs').innerHTML=fv.map(card).join('')||empty('heart','No favourites yet','Tap the heart on any story to keep it here.');
  $('mine').innerHTML=mine.map(card).join('');$('mineh').hidden=!mine.length;
  const n=pickNext();$('pickt').textContent=n?title(n):'Play a story';
  document.querySelectorAll('#player [data-fav]').forEach(b=>b.setAttribute('aria-pressed',favs.has(b.dataset.fav)));
}
// the big button suggests an unheard story; in the evening, a bedtime one
const pickNext=()=>{const h=new Date().getHours(),rec=all().filter(s=>s.tm),fresh=rec.filter(s=>!heard.has(s.id)),pool=fresh.length?fresh:rec,n=(h>=19||h<5)&&pool.filter(s=>s.th.includes('night'));const L=n&&n.length?n:pool;return L[new Date().getDate()*7%L.length]};
$('pick').onclick=()=>{const n=pickNext();if(n)go(n.id,true)};
$('q').oninput=e=>{F.q=e.target.value;drawList()};
$('filt').onclick=()=>{const o=$('panel').hidden;$('panel').hidden=!o;$('filt').setAttribute('aria-expanded',o)};

/* ---------- tabs ---------- */
// Outside Claude there is nobody to write new stories, so those controls are left out
const SOLO=!self.claude;
const TABS=[['stories','Stories','book'],['favourites','Favourites','heart'],['make','New story','plus'],['options','Settings','gear']].filter(([k])=>!SOLO||k!=='make');let tab='stories';
function show(t){if(t!==tab)scrollTo(0,0);tab=t;for(const [k] of TABS)$('v-'+k).hidden=k!==t;document.querySelector('nav').innerHTML=TABS.map(([k,n,i])=>`<button data-tab="${k}"${k===t?' aria-current="page"':''}>${ic(i)}${n}</button>`).join('')}
const route=()=>{const h=location.hash.slice(1),s=h.startsWith('story-')&&find(h.slice(6));if(s){if(P.s?.id!==s.id||$('player').hidden)openStory(s)}else{closeP();show(TABS.some(x=>x[0]===h)?h:tab)}};
addEventListener('hashchange',route);
const go=(id,play)=>{const s=find(id);if(!s)return;openStory(s);if(play)start();location.hash='story-'+id};
const back=()=>{closeP();location.hash=tab};

/* ---------- shared controls ---------- */
const seg=(id,opts,v)=>`<div class="seg" role="group" data-seg="${id}">${opts.map(([k,n])=>`<button type="button" data-v="${k}" aria-pressed="${String(k)===String(v)}">${n}</button>`).join('')}</div>`;
const LANG=[['en','English'],['hi','Hinglish']],RATE=[[1,'1x'],[.75,'0.75x'],[.5,'0.5x']],LENS=[1,1.5,2,3,4,5,6];
const step=(id,v)=>`<button type="button" data-step="${id}" data-d="-1" aria-label="Shorter">−</button><span>${v} min</span><button type="button" data-step="${id}" data-d="1" aria-label="Longer">+</button>`;
const bump=(v,d)=>LENS[Math.max(0,Math.min(SOLO?2:LENS.length-1,LENS.indexOf(v)+ +d))]??1.5;

/* ---------- player ---------- */
const P={s:null,idx:-1,playing:false,lang:'en',len:1.5,editing:false,busy:null,draft:''};
const snd=makePlayer({audio:$('au'),opt:O,on:(k,v)=>{
  if(k==='line'){P.idx=v;mark()}else if(k==='time')time(v);
  else if(k==='state'){P.playing=v;keys()}
  else if(k==='end'){P.playing=false;P.idx=-1;P.done=true;heard.add(P.s.id);put('heard',[...heard]);drawP();drawAll()}
  else if(k==='error'){P.playing=false;keys();toast(v)}}});
const has=(s,l)=>s.lines.some(x=>x[l==='hi'?6:5]);
const lines=()=>{const t=P.s.tm?(P.len<=1?1:P.len<=1.5?2:3):3;return P.s.lines.map((x,i)=>({i,t:x[0],v:x[1],q:x[2],s:x[3],x:x[4],text:x[P.lang==='hi'?6:5],say:x[7]})).filter(x=>x.t<=t&&x.text&&(!P.s.tm||P.s.tm[P.lang]))};
// a longer telling of this story that Claude has already written
const variant=(s,len)=>mine.find(m=>m.of===(s.of||s.id)&&m.len===len&&has(m,O.lang))||(s.of&&base.find(b=>b.id===s.of&&len<=2));
function openStory(s){if(P.s?.id!==s.id){snd.stop();Object.assign(P,{s,idx:-1,playing:false,done:false,editing:false,draft:''});P.len=s.tm?O.len:s.len||O.len}P.s=s;P.lang=O.lang;$('player').hidden=false;$('mini').hidden=true;document.body.style.overflow='hidden';drawP();snd.load(P.s,P.lang,lines())}
function closeP(){if($('player').hidden)return;$('player').hidden=true;document.body.style.overflow='';mini()}
const mini=()=>{const m=$('mini'),on=P.s&&(P.playing||P.idx>=0)&&$('player').hidden;m.hidden=!on;if(on)m.innerHTML=`<span class="pic" style="--c:${col(P.s)}">${art(P.s.art)}</span><span>${esc(title(P.s))}</span><i>${P.playing?'Playing':'Paused'}</i>`};
const needsClaude=()=>P.s.tm?P.len>2:P.len!==P.s.len;
function drawP(){const s=P.s,L=lines(),y=document.querySelector('.pbody')?.scrollTop||0;
  $('player').innerHTML=`<div class="ptop" style="--c:${col(s)}">${art(s.art)}<button id="x" aria-label="Close player">${ic('down')}</button>${heartB(s)}</div>
  <div class="pbody"><h2>${esc(title(s))}</h2><div class="tags">${s.th.map(t=>`<span>${esc(THEMES[t]?.[0])}</span>`).join('')}${s.topic.map(t=>`<span>${esc(t)}</span>`).join('')}</div>
  <div id="work">${work()}</div>
  <div id="txt">${L.length?L.map(x=>`<button class="ln${x.q?' ask':''}" data-ln="${x.i}">${esc(x.text)}</button>`).join(''):`<div class="note"><b>Not in ${P.lang==='hi'?'Hinglish':'English'} yet</b>Claude can translate this story and keep both.<br><button class="chip" data-do="translate">Translate it</button></div>`}</div>
  ${P.done?`<div class="pend"><button class="big" data-do="again">Play again</button><button class="chip" data-do="nextstory">Next story</button></div>`:''}
  <div class="note"><b>For parents</b>${esc(s.topic.map(t=>TIPS[t]).find(Boolean)||TT[s.th[0]]||TT.wonder)}</div>
  <div class="pend">${SOLO?'':'<button class="chip" data-do="edit">Change this story</button>'}${s.tm?'':'<button class="chip" data-do="del">Delete story</button>'}</div>
  <div id="edit" ${P.editing?'':'hidden'}><label for="edt"><b>What should change?</b></label><div class="row wrap">${['Make it funnier','Add a dinosaur','Calmer, for bedtime','Set it on a rainy day','Add more questions'].map(t=>`<button class="chip" data-idea="${t}">${t}</button>`).join('')}</div><textarea id="edt" rows="3" placeholder="For example: make Zoya come along, and end with everyone eating mangoes">${esc(P.draft)}</textarea><button class="big" data-do="change">Write my version</button><p class="fine">Your version is saved as a new story. The original stays as it is.</p></div></div>
  <div class="ctl"><div class="time"><span id="t0">0:00</span><input type="range" id="sk" min="0" max="1000" value="0" aria-label="Position in story"><span id="t1"></span></div>
  <div class="keys"><button data-do="prev" aria-label="Back one line">${ic('prev')}</button><button id="pp"></button><button data-do="next" aria-label="Forward one line">${ic('next')}</button></div>
  <div class="quick">${seg('lang',LANG,P.lang)}${seg('rate',RATE,O.rate)}<div class="step" role="group" aria-label="Story length">${step('p',P.len)}</div><button class="tog" data-do="music" aria-pressed="${O.music}">${ic('music')}Music ${O.music?'on':'off'}</button></div></div>`;
  document.querySelector('.pbody').scrollTop=y;keys();mark(true);time(snd.time())}
const work=()=>P.busy&&P.busy.id===P.s.id?busyBox(P.busy):needsClaude()?`<div class="note" style="margin:0 0 14px"><b>Want a ${P.len}-minute telling?</b>${P.s.tm?'The recorded story runs up to about 2 minutes. ':''}Claude can retell it to fit ${P.len} minutes.<br><button class="chip" data-do="stretch">Write it</button></div>`:'';
const busyBox=b=>`<div class="busy" style="margin:0 0 14px"><b>${esc(b.label)}</b><span class="bn">${esc(b.note||'This can take a minute.')}</span><br><button class="chip" data-do="stopwrite">Stop</button></div>`;
const keys=()=>{const b=$('pp');if(b){b.innerHTML=ic(P.playing?'pause':'play');b.setAttribute('aria-label',P.playing?'Pause':'Play')}mini()};
const mark=still=>{document.querySelectorAll('.ln').forEach(b=>b.classList.toggle('on',+b.dataset.ln===P.idx));const b=document.querySelector('.ln.on'),B=document.querySelector('.pbody');if(b&&!still&&!P.editing)B.scrollTo({top:b.offsetTop-B.offsetTop-B.clientHeight/2+b.offsetHeight/2})};
const mm=t=>`${Math.floor(t/60)}:${String(Math.floor(t%60)).padStart(2,'0')}`;
const time=v=>{if(!$('sk')||!v)return;$('t0').textContent=mm(v.now/O.rate);$('t1').textContent=(v.live?'about ':'')+mm(v.total/O.rate);if(document.activeElement!==$('sk')||!P.drag)$('sk').value=v.total?v.now/v.total*1000:0};
const start=()=>{if(!lines().length)return toast('Translate this story first');P.done=false;snd.play()};
const relang=()=>{P.lang=O.lang;const i=P.idx,was=P.playing;snd.load(P.s,P.lang,lines(),i);if(was)snd.play();drawP();drawAll()};
function relen(d){P.len=bump(P.len,d);const v=variant(P.s,P.len);if(P.s.tm&&P.len<=2){O.len=P.len;saveO()}
  if(v&&v.id!==P.s.id){const l=P.len;openStory(v);P.len=l;drawP();location.hash='story-'+v.id;return}
  const was=P.playing,i=P.idx;snd.load(P.s,P.lang,lines(),i);if(was)snd.play();drawP();drawOpts()}

/* ---------- Claude writes ---------- */
const W=writer({themes:THEMES,artNames,opt:O});let ctl=null;
async function run(label,where,fn){
  if(ctl)return toast('A story is already being written');ctl=new AbortController();const b={label,id:where==='make'?null:P.s.id};P.busy=b;
  const paint=()=>{if(where==='make'){$('mkb').hidden=false;$('mkb').outerHTML=`<div id="mkb">${busyBox(b).replace('margin:0 0 14px','')}</div>`}else if($('work'))$('work').innerHTML=work()};
  $('mkgo').disabled=true;paint();
  try{const r=await fn(ctl.signal,n=>{b.note=`${n} words written so far`;document.querySelectorAll('.bn').forEach(e=>e.textContent=b.note)});return r}
  catch(e){if(e?.code!=='cancelled')toast(W.says(e))}
  finally{ctl=null;P.busy=null;$('mkb').hidden=true;$('mkb').innerHTML='';$('mkgo').disabled=!MK.ok;if(P.s&&$('work'))$('work').innerHTML=work()}}
const landed=(s,msg)=>{keep(s);if(!$('player').hidden||tab==='make'){go(s.id)}toast(msg)};
const doChange=async()=>{const t=$('edt').value.trim();if(!t)return toast('Say what you would like to change');const s=P.s;const n=await run('Writing your version','p',(sig,cb)=>W.change(s,O.lang,s.tm?Math.min(P.len,6):s.len,t,sig,cb));if(n){P.draft='';P.editing=false;landed(n,'Your version is saved')}};
const doStretch=async()=>{const s=P.s,len=P.len;const n=await run(`Writing the ${len}-minute telling`,'p',(sig,cb)=>W.stretch(s,O.lang,len,sig,cb));if(n)landed(n,'Saved. Press play')};
const doTranslate=async()=>{const s=P.s;const n=await run('Translating','p',(sig,cb)=>W.translate(s,O.lang,sig,cb));if(n)landed(n,'Both languages are saved')};
const MK={th:'',ok:true,len:1.5};
function drawMake(){$('mkth').innerHTML=Object.entries(THEMES).map(([k,[n,c]])=>chip('mk',k,n,MK.th===k,c)).join('');$('mkl').outerHTML=seg('mk',LANG,O.lang).replace('class="seg"','class="seg" id="mkl"');$('mkd').innerHTML=step('m',MK.len)}
$('mk').onsubmit=async e=>{e.preventDefault();const t=$('mko').value.trim();if(!MK.th&&!t)return toast('Pick a theme or describe an idea');const n=await run('Writing a new story','make',(sig,cb)=>W.create(MK.th,t,O.lang,MK.len,sig,cb));if(n){$('mko').value='';MK.th='';drawMake();landed(n,'Your new story is ready')}};

/* ---------- settings ---------- */
const VO=[['buttery','Voice 1'],['airy','Voice 2'],['glassy','Voice 3'],['rounded','Voice 4']];
function drawOpts(){$('opts').innerHTML=`
<div class="set"><span>Language</span>${seg('lang',LANG,O.lang)}</div>
<div class="set"><span>Reading speed</span>${seg('rate',RATE,O.rate)}</div>
<div class="set"><span>Story length<small>Lengths are approximate. 1, 1.5 and 2 minutes are recorded.${SOLO?'':' Longer ones are written by Claude when you ask.'}</small></span><div class="step">${step('o',O.len)}</div></div>
<div class="set"><span>Background music</span><button class="tog" data-do="music" aria-pressed="${O.music}">${ic('music')}${O.music?'On':'Off'}</button></div>
<div class="set"><label for="mv"><b>Music volume</b></label><input type="range" id="mv" min="0" max="1" step=".05" value="${O.musicVol}"></div>
<div class="set"><span>Story sounds<small>Rain, roars, trains and claps</small></span><button class="tog" data-do="fx" aria-pressed="${O.fx}">${O.fx?'On':'Off'}</button></div>
${SOLO?'':`<div class="set"><label for="nm"><b>Hero's name in new stories</b></label><input class="txt" id="nm" maxlength="20" value="${esc(O.name)}"></div>
<div class="set"><span>Voice for new stories<small>The recorded stories keep their own narrator and character voices.</small></span>${seg('voice',VO,O.voice).replace('class="seg"','class="seg" style="flex-wrap:wrap;max-width:230px"')}<button class="chip" data-do="hear">Hear it</button></div>
<div class="set"><span>Share with family</span><claude-share></claude-share></div>`}
<p class="fine">${SOLO?'Favourites are saved on this device.':'Favourites and stories you make are private to your account.'} The narrator and characters are computer voices. Nature and household sounds are public-domain (CC0) Freesound recordings from the ESC-50 collection; the music and the lion's roar were made for this app. Parent tips are general guidance and do not replace advice from a professional.</p>`}

/* ---------- one listener for every button ---------- */
document.addEventListener('click',e=>{const b=e.target.closest('button');if(!b)return;const d=b.dataset;
  if(d.fav)return setFav(d.fav);if(d.open)return go(d.open,true);if(d.tab){show(d.tab);location.hash=d.tab;return}
  if('clear'in d){Object.assign(F,{q:'',th:'',topic:'',mood:'',heard:''});$('q').value='';return drawList()}
  if('th'in d){F.th=F.th===d.th?'':d.th;F.topic='';const x=$('themes').scrollLeft;drawList();$('themes').scrollLeft=x;return}
  if(d.topic){F.topic=F.topic===d.topic?'':d.topic;const x=$('topics').scrollLeft;drawAll();$('topics').scrollLeft=x;return}
  if(d.mood||d.heard){const k=d.mood?'mood':'heard';F[k]=F[k]===d[k]?'':d[k];return drawAll()}
  if(d.mk){MK.th=MK.th===d.mk?'':d.mk;return drawMake()}
  if(d.idea){const t=$('edt');t.value=(t.value.trim()?t.value.trim()+'. ':'')+d.idea;P.draft=t.value;return}
  if(d.ln){P.done=false;return snd.play(+d.ln)}
  if(d.v&&b.parentNode.dataset.seg){const k=b.parentNode.dataset.seg;
    if(k==='lang'||k==='mk'){O.lang=d.v;saveO();if(P.s&&!$('player').hidden)relang();else{if(P.s){snd.stop();P.idx=-1;P.playing=false;mini()}drawAll()}}
    if(k==='rate'){O.rate=+d.v;saveO();snd.rate();if(P.s&&!$('player').hidden)drawP()}
    if(k==='voice'){O.voice=d.v;saveO()}drawOpts();drawMake();return}
  if(d.step){if(d.step==='p')return relen(d.d);if(d.step==='m'){MK.len=bump(MK.len,d.d);return drawMake()}O.len=Math.min(2,bump(O.len,d.d));if(P.s?.tm)P.len=O.len;saveO();return drawOpts()}
  if(b.id==='x')return back();if(b.id==='mini'){return location.hash==='#story-'+P.s.id?openStory(P.s):void(location.hash='story-'+P.s.id)}
  if(b.id==='pp')return P.playing?snd.pause():start();
  ({prev:()=>snd.skip(-1),next:()=>snd.skip(1),again:()=>{P.done=false;drawP();snd.play(lines()[0].i)},nextstory:()=>{const L=all().filter(s=>s.tm),i=L.indexOf(P.s),n=L.slice(i+1).concat(L).find(s=>!heard.has(s.id)&&s.th[0]===P.s.th[0])||pickNext();go(n.id,true)},
    music:()=>{O.music=!O.music;saveO();snd.music();if(P.s&&!$('player').hidden)drawP();drawOpts()},fx:()=>{O.fx=!O.fx;saveO();drawOpts()},
    edit:()=>{P.editing=!P.editing;drawP();if(P.editing)$('edit').scrollIntoView({block:'start'})},change:doChange,stretch:doStretch,translate:doTranslate,stopwrite:()=>ctl?.abort(),
    hear:()=>snd.sample(O.lang==='hi'?'नमस्ते! चलो, एक कहानी सुनते हैं।':'Hello! Shall we listen to a story?'),
    del:()=>{if(b.textContent!=='Tap again to delete'){b.textContent='Tap again to delete';return}const id=P.s.id;snd.stop();mine=mine.filter(s=>s.id!==id);if(favs.delete(id))sync('fav-'+id,null);sync('st-'+id,null);P.s=null;P.idx=-1;P.playing=false;back();drawAll();toast('Story deleted')}})[d.do]?.()});
document.addEventListener('input',e=>{const t=e.target;if(t.id==='sk'){P.drag=true;time({...snd.time(),now:t.value/1000*snd.time().total})}if(t.id==='mv'){O.musicVol=+t.value;saveO();snd.music()}if(t.id==='nm'){O.name=t.value.trim()||'Kabir';saveO()}if(t.id==='edt')P.draft=t.value});
document.addEventListener('change',e=>{if(e.target.id==='sk'){P.drag=false;snd.seek(e.target.value/1000)}});
document.addEventListener('keydown',e=>{if($('player').hidden)return;if(e.key==='Escape'){e.preventDefault();back()}if(e.key===' '&&!/BUTTON|TEXTAREA|INPUT/.test(e.target.tagName)){e.preventDefault();$('pp').click()}});

/* ---------- start ---------- */
$('sky').innerHTML=`<svg viewBox="0 0 400 300" preserveAspectRatio="${innerWidth>=700?'xMaxYMax meet':'xMaxYMax slice'}" style="overflow:visible" aria-hidden="true"><style>.b{fill:light-dark(#f7a63a,#163650)}.f{fill:light-dark(#2f7a5a,#0e2c3c)}.w{fill:light-dark(#fff,#ffe9a8)}</style><circle cx="336" cy="60" r="30" class="w"/><path class="b" d="M0 210h30v-50h26v30h22v-60h30v60h18v-34h36v44h16V150h20v-20h8v-16q22-30 44 0v16h8v20h20v50h24v-70h28v40h24v-56h28v86h20v90H0z"/><path class="w" opacity=".55" d="M88 142h6v8h-6zM98 158h6v8h-6zM38 172h6v8h-6zM134 168h6v8h-6zM318 146h6v8h-6zM330 164h6v8h-6zM366 124h6v8h-6zM366 144h6v8h-6zM216 158h6v14h-6zM232 158h6v14h-6zM248 158h6v14h-6z"/><path class="b" d="M-900 300V220h70v-40h40v24h60v-50h36v66h80v-34h50v-26h40v60h90v-44h34v-30h30v74h80v-30h60v30h60v-44h50v44H1V300z"/><rect x="-900" y="232" width="1300" height="8" fill="#8fa0ae"/><g><rect x="20" y="206" width="150" height="27" rx="8" fill="#fff"/><rect x="20" y="221" width="150" height="5" fill="#8a5cc2"/><path fill="#36597a" d="M30 210h24v9H30zM60 210h24v9H60zM90 210h24v9H90zM120 210h24v9h-24zM150 210h12q6 4 6 9h-18z"/></g><path class="f" d="M-900 262Q-700 240-450 258T0 262Q100 236 200 256T400 244V300H-900z"/><path d="M362 262q4-40-6-70l14 14 12-16q-8 34-2 72z" fill="#8a5a3a"/><g fill="#e5402a"><circle cx="338" cy="178" r="24"/><circle cx="366" cy="160" r="30"/><circle cx="394" cy="180" r="26"/><circle cx="364" cy="188" r="20"/></g><g fill="#ff7b5c"><circle cx="330" cy="170" r="6"/><circle cx="356" cy="148" r="7"/><circle cx="380" cy="162" r="6"/><circle cx="350" cy="184" r="5"/><circle cx="396" cy="174" r="6"/></g><g transform="translate(214 182) scale(.6)">${art('happy').replace(/<\/?svg[^>]*>/g,'')}</g></svg>`;
show('stories');drawMake();drawOpts();
fetch('stories.json').then(r=>{if(!r.ok)throw 0;return r.json()}).then(j=>{base=j;drawAll();route()}).catch(()=>{$('count').textContent='The stories did not load. Check your connection and reopen the page.'});
W.ready.then(ok=>{MK.ok=ok;$('mkgo').disabled=!ok;if(!ok)$('mkgo').insertAdjacentHTML('afterend','<p class="fine">Writing new stories needs Claude. Open this page at claude.ai while signed in to use it.</p>')});
const h=self.claude?.hot;h?.snapshot?.(()=>({id:P.s?.id,o:$('mko').value,th:MK.th,d:P.draft,e:P.editing}));
const restore=d=>{if(d?.o)$('mko').value=d.o;if(d?.th){MK.th=d.th;drawMake()}if(d?.d){P.draft=d.d;P.editing=!!d.e}};h?.ready?h.ready(restore):restore(h?.data);
