// Asks Claude to write, change, lengthen or translate a story. Answers are checked before they are saved.
export function writer({themes,artNames,opt}){
  let S=null;const ready=(async()=>{try{S=await self.claude?.use('sample')}catch{}return !!S})();
  const MOOD=['calm','play','adventure','tender','night'],FX='rain thunder birds wind waves crickets roar crow dog frog pig goat goose train horn engine plane brush water flush drink splash bubbles drop clap laugh cheer knock bell phone footsteps clock snore click crash boom boing pop magic whoosh wings heartbeat rocket'.split(' ');
  const who=()=>`You write audio stories for one listener: a curious, intelligent, talkative 4-year-old boy who lives with his Mamma and Papa in a flat in Bangalore. Unless told otherwise the hero is a 4-year-old boy named ${opt.name}. Usual friends: Zoya, Meera, Tara, Ishaan, Dev. Grandparents: Ajji and Thatha.
Write as an experienced child psychologist and parenting coach would:
- Modern city life. Never a village setting. No gender stereotypes: Mamma may fix things or drive, Papa may cook, boys may cry.
- For self care or feelings: START with a likeable child skipping the habit or feeling the emotion, MIDDLE shows a real but gentle consequence, END has the child understanding for himself why it matters, and acting on it.
- Adults listen first, name the feeling, never shame, threaten, bribe or scare. The child does the solving.
- Safe for age 4: no violence, death, cruelty, romance, brands or scary images. If the request asks for something unsuitable, gently write a suitable story close to it.
- Short spoken sentences, concrete pictures, some humour, dialogue, one repeated phrase. No em dashes, no emoji, no stage directions. End warmly.`;
  const LANG={en:'Simple English a 4-year-old in India follows. Short sentences, everyday words.',hi:'Conversational Hinglish in Roman letters, exactly how a young Bangalore family mixes Hindi and English at home ("Kabir ko bahut gussa aaya, aur usne apne crayons phenk diye"). Only easy everyday Hindi; use the English word whenever the Hindi one is hard or literary.'};
  const shape=l=>`{"title":"...","themes":[1 or 2 of ${Object.keys(themes).join('|')}, most important first],"topic":"one short tag of 1-3 words","mood":"${MOOD.join('|')}","art":"one of: ${artNames.join(' ')}","lines":[{"v":"n","x":"","q":0,"t":"..."${l==='hi'?',"say":"..."':''}}]}
v is who speaks: n narrator, k the hero, m Mamma, p Papa, g a girl, b another boy, o grandmother, t grandfather, f teacher or doctor, s small animal, a other animal or robot, L big animal. Lines by anyone but n hold only the words they speak.
x is a sound played at that line, or "": ${FX.join(' ')}. Use 2 to 6 in all, only where they fit.
q is 1 only for the very last line: a question to the child, for them to answer aloud.
Each line is 1 to 3 sentences.${l==='hi'?'\n"say" is the same line written fully in Devanagari, English words included (toothbrush becomes टूथब्रश), for the voice to read.':''}`;
  const words=m=>Math.round(m*118);
  const plain=(s,l)=>s.lines.map(x=>`${x[1]}: ${x[l==='hi'&&x[6]?6:5]||x[6]}`).join('\n');
  const str=(v,n)=>String(v??'').replace(/\s+/g,' ').trim().slice(0,n);
  function tidy(j,l,len,extra={}){
    const L=(Array.isArray(j?.lines)?j.lines:[]).map(x=>{const t=str(x?.t,900);return t&&[1,/^[nkmpgbotfsaL]$/.test(x.v)?x.v:'n',x.q?1:0,'',FX.includes(x.x)?x.x:'',l==='en'?t:'',l==='hi'?t:'',l==='hi'?str(x.say,900):'']}).filter(Boolean).slice(0,95);
    if(L.length<4)throw{code:'invalid_json'};
    const th=(Array.isArray(j.themes)?j.themes:[]).filter(t=>Object.hasOwn(themes,t)).slice(0,2),ti=str(j.title,70)||'A new story';
    return{id:'my-'+Date.now().toString(36),at:Date.now(),en:l==='en'?ti:'',hi:l==='hi'?ti:'',th:th.length?th:['wonder'],topic:[str(j.topic,24)].filter(Boolean),mood:MOOD.includes(j.mood)?j.mood:'calm',art:artNames.includes(j.art)?j.art:'happy',len,lines:L,...extra}}
  const ask=(p,sig,cb)=>{if(!S)throw{code:'not_granted'};return S.json(p,{signal:sig,cache:false,onText:({text})=>cb((text.match(/[A-Za-z']{2,}/g)||[]).length)})};
  const base=(l,len)=>`\nLanguage: ${LANG[l]}\nLength: about ${words(len)} spoken words in total (${len} minutes read slowly). This matters: change how much happens, do not pad.\nReply with only this JSON:\n${shape(l)}`;
  const quote=t=>`<<<\n${t.slice(0,3000)}\n>>>`;
  return{ready,
    async create(th,idea,l,len,sig,cb){return tidy(await ask(`${who()}\n\nWrite a brand new story.${th?`\nTheme: ${themes[th][0]}`:''}${idea?`\nThe parent's idea:\n${quote(idea)}`:'\nChoose a fresh, specific everyday situation.'}${base(l,len)}`,sig,cb),l,len)},
    async change(s,l,len,t,sig,cb){return tidy(await ask(`${who()}\n\nHere is a story, "${s.en||s.hi}":\n${plain(s,l)}\n\nRewrite it with this change from the parent, and keep everything else that worked:\n${quote(t)}\nGive it a slightly different title.${base(l,len)}`,sig,cb),l,len)},
    async stretch(s,l,len,sig,cb){const n=tidy(await ask(`${who()}\n\nHere is a story, "${s.en||s.hi}":\n${plain(s,l)}\n\nRetell the same story at a new length. Same characters, events and ending. If longer, add real scenes, talk and discoveries. If shorter, keep only the heart of it.${base(l,len)}`,sig,cb),l,len,{of:s.of||s.id});
      return{...n,en:l==='en'?`${s.en||n.en}`.replace(/ \([\d.]+ min\)$/,'')+` (${len} min)`:'',hi:l==='hi'?`${s.hi||n.hi}`.replace(/ \([\d.]+ min\)$/,'')+` (${len} min)`:'',th:s.th,topic:s.topic,mood:s.mood,art:s.art}},
    async translate(s,l,sig,cb){const from=l==='hi'?5:6,j=await ask(`${who()}\n\nTranslate this story line by line. Keep the meaning, warmth and number of lines (${s.lines.length}).\nInto: ${LANG[l]}\n\nTitle: ${s.en||s.hi}\n${s.lines.map((x,i)=>`${i+1}. ${x[from]}`).join('\n')}\n\nReply with only JSON: {"title":"...","lines":[{"t":"..."${l==='hi'?',"say":"the same line fully in Devanagari, English words included"':''}}]}`,sig,cb);
      if(!Array.isArray(j?.lines)||j.lines.length!==s.lines.length)throw{code:'invalid_json'};
      const lines=s.lines.map((x,i)=>{const y=[...x],t=str(j.lines[i]?.t,900);y[l==='hi'?6:5]=t||x[from];if(l==='hi')y[7]=str(j.lines[i]?.say,900);return y});return{...s,[l]:str(j.title,70)||s.en||s.hi,lines}},
    says:e=>({not_granted:'Claude is not allowed on this page, so it cannot write stories here.',sampling_disabled:'Claude is not available for this account.',rate_limited:'Claude is busy or your usage limit is reached. Try again a little later.',refused:'Claude could not write that one. Try a different idea.',invalid_json:'The story came out jumbled. Please try again.',session_expired:'Please sign in to Claude again.'}[e?.code]||'Something interrupted the writing. Please try again.')}}
