const {boot}=require('./harness');const assert=require('assert');
let pass=0,fail=0;const T=[];const test=(n,f)=>T.push([n,f]);const now=()=>Math.floor(Date.now()/1000);
// exact posts from the channel screenshots
const READY="⏳ 3 0 M I N U T E S ▷ until today's live trading session!\n\nHere's what you should do before we go live:\n\n1️⃣ Open BINODEX and make sure your balance is funded\n\n2️⃣ Check you balance\n\n3️⃣ Keep my Telegram channel open to follow and copy my signals\n\nQuestions ▷ DM me @ScottTraderRRR";
const PAIR="MY CURRENT SETTINGS - JUST REPEAT ☑️\n\n📈 TRADING PAIR: USD/CHF OTC\nℹ️ SIGNAL TIME - 1 MINUTES\n\nI'll be giving BUY ↗️ and SELL ↘️ signals depending on price reaction. Get ready for quick entries!\n\nFirst signal in 1 min...";
const SIG="ℹ️ 1 min\n💲 350$ trade\n\nSELL NOW ↘️",SIG2="ℹ️ 1 min\n💲 300$ trade\n\nSELL NOW ↘️",BUYS="ℹ️ 1 min\n💲 250$ trade\n\nBUY NOW ↗️";
const NOISE=["✅ 336$","✅ 288$","📊💹 CHALLENGE START\n\nBalance: $8,039 USD\nTarget: $10,000\nDay 4 of 4. Let's go","🚨 START HERE ➡️ WANT ACCESS to my VIP? Register here https://t.me/xyz","",
  "Great session today, thank you all!"];
test('classifies the channel\'s real posts: get ready, pair, signals',()=>{const b=boot(),c=b.BX.classify;
  assert.deepEqual(c(READY),{type:'ready',mins:30});
  assert.deepEqual(c(PAIR),{type:'pair',pair:'USD/CHF',otc:true,dur:60});
  assert.deepEqual(c(SIG),{type:'signal',side:'SELL',dur:60,amt:'350',pair:null});
  assert.deepEqual(c(BUYS),{type:'signal',side:'BUY',dur:60,amt:'250',pair:null});b.close()});
test('filters out profit screenshots, challenge, promo and chatter posts',()=>{const b=boot();NOISE.forEach(n=>assert.equal(b.BX.classify(n).type,null,JSON.stringify(n)));b.close()});
test('other wordings: stylised text, CALL/PUT, seconds, pair in the signal',()=>{const b=boot(),c=b.BX.classify;
  assert.deepEqual(c('𝟯𝟬 𝗠𝗜𝗡𝗨𝗧𝗘𝗦 until today’s live trading session!'),{type:'ready',mins:30});
  assert.equal(c('3️⃣0️⃣ minutes left before we go live').mins,30);
  assert.deepEqual(c('EUR/USD OTC · 30 sec\nPUT now'),{type:'signal',side:'SELL',dur:30,amt:null,pair:'EUR/USD OTC'});
  assert.equal(c('CALL ⬆️ 2 min').side,'BUY');assert.equal(c('SELL won ✅').type,null,'result post, no NOW/duration');b.close()});
test('signals inherit the current pair; feed, current pair and session time are saved',()=>{const b=boot();const t=now()-120;
  b.BX.onPost({id:1,date:t-1700,message:READY},false);b.BX.onPost({id:2,date:t,message:PAIR},false);const e=b.BX.onPost({id:3,date:t+60,message:SIG},false);
  assert.equal(e.pair,'USD/CHF OTC');assert.equal(e.dur,60);assert.equal(b.BX.pair.pair,'USD/CHF');assert.equal(JSON.parse(b.LS.bx_feed).length,3);
  b.run('paint()');const d=b.w.document;assert.equal(d.getElementById('pair').textContent,'USD/CHF OTC');assert.match(d.getElementById('sess').textContent,/Live session (starts|started)/);
  assert.equal(d.querySelectorAll('#feed .ev').length,3);b.close();
  const b2=boot(b.LS);assert.equal(b2.BX.FEED.length,3,'kept after reload');assert.equal(b2.BX.onPost({id:3,date:t+60,message:SIG},true),null,'same post never alerts twice');b2.close()});
test('only the chosen channel is read; a fresh signal alerts full-screen, a late one does not',async()=>{const b=boot();b.BX.setChan({id:'-1001',title:'Scott Reyes | Trade your future'});
  await b.BX.onLive({chatId:'-1009',message:{id:50,date:now(),message:SIG}});assert.equal(b.BX.FEED.length,0,'other channel ignored');
  await b.BX.onLive({chatId:'-1001',message:{id:51,date:now()-3,message:SIG}});const ov=b.w.document.getElementById('ov');
  assert.equal(ov.style.display,'flex');assert.equal(ov.className,'SELL');assert.match(ov.textContent,/SELL NOW.*1 min.*s ago.*channel used \$350/);
  assert.ok(b.notes.some(n=>/SELL NOW/.test(n[0])));b.run("document.querySelector('#ov button').click()");
  await b.BX.onLive({chatId:'-1001',message:{id:52,date:now()-120,message:SIG2}});assert.notEqual(ov.style.display,'flex','late: no full-screen');
  assert.ok(b.BX.FEED[0].late);assert.ok(b.notes.some(n=>/LATE SELL/.test(n[0])));b.close()});
test('poll picks up only new posts, in order',async()=>{const b=boot();const msgs=[{id:12,date:now()-2,message:BUYS},{id:11,date:now()-30,message:PAIR},{id:10,date:now()-60,message:READY}];
  b.run('client={getMessages:async()=>window.__m}');b.w.__m=msgs;b.BX.setChan({id:'-1001',title:'X',entity:{}});await b.BX.poll();
  assert.deepEqual(b.BX.FEED.map(e=>e.id),[12,11,10]);assert.equal(b.BX.FEED[0].pair,'USD/CHF OTC');assert.equal(b.BX.lastId,12);await b.BX.poll();assert.equal(b.BX.FEED.length,3);b.close()});
test('settings persist (channel name, sounds, max age)',()=>{const b=boot();const d=b.w.document;d.getElementById('ch').value='Scott Reyes';d.getElementById('snd_on').checked=false;d.getElementById('maxage').value='30';
  ['ch','snd_on','maxage'].forEach(i=>d.getElementById(i).dispatchEvent(new b.w.Event('change')));b.close();
  const b2=boot(b.LS),d2=b2.w.document;assert.equal(d2.getElementById('ch').value,'Scott Reyes');assert.equal(d2.getElementById('snd_on').checked,false);assert.equal(d2.getElementById('maxage').value,'30');
  assert.ok(Object.keys(b.LS).every(k=>k.startsWith('bx_')),'own keys, never touches the gold bot');b2.close()});
test('Scott Reyes channel is the default and is found even if the title differs a little',async()=>{const b=boot(),d=b.w.document;assert.equal(d.getElementById('ch').value,'Scott Reyes | Trade your future');
  const b0=boot({bx_cfg:JSON.stringify({ch:''})});assert.equal(b0.w.document.getElementById('ch').value,'Scott Reyes | Trade your future','blank saved name keeps the default');b0.close();
  b.w.__d=[{id:-1007,title:'Gold VIP',isChannel:true,entity:{}},{id:-1001,title:'Scott Reyes 📈 Trade Your Future!',isChannel:true,entity:{}}];
  b.run('client={getDialogs:async(o)=>o.folder?[]:window.__d,getMessages:async()=>[]}');const c=await b.BX.findChannel();assert.equal(c.id,'-1001');
  b.w.__d=[{id:-1002,title:'Scott Reyes | Official',isChannel:true,entity:{}}];const c2=await b.BX.findChannel();assert.equal(c2.id,'-1002','falls back to the name before |');b.close()});
// ten days of sessions written the way the channel posts them
function pastDays(n){const out=[];let id=1000;const day0=new Date();day0.setHours(0,0,0,0);
 for(let d=n;d>=1;d--){const b=Math.floor(day0.getTime()/1000)-d*86400,P=(h,m,text)=>out.push({id:id++,t:b+h*3600+m*60,text});
  P(10,0,READY);P(10,25,PAIR);P(10,31,SIG);P(10,33,"ℹ️ 1 min\n💲 700$ trade\n\nSELL AGAIN ↘️");P(10,40,BUYS);P(10,42,"✅ 336$");P(11,0,NOISE[2]);
  P(17,30,READY.replace('3 0','3 0'));P(17,55,PAIR.replace('USD/CHF','EUR/USD'));P(18,1,BUYS);P(18,5,SIG);P(18,9,BUYS);P(18,30,'Thanks everyone, see you tomorrow')}
 return out}
test('history check: AGAIN means the one before lost; finds the weakest and strongest signal number',()=>{const b=boot();const A=b.BX.analyze(pastDays(10));
  assert.equal(A.sessions.length,20);assert.equal(A.nSig,60);
  const s=A.sessions[0];assert.equal(s.pair,'USD/CHF OTC');assert.equal(s.nDay,1);assert.deepEqual(s.sig.map(g=>g.res),['L','W','W']);assert.equal(s.sig[0].how,'next says AGAIN');assert.equal(s.sig[2].how,'channel posted a profit');
  const s2=A.sessions[1];assert.equal(s2.pair,'EUR/USD OTC');assert.equal(s2.nDay,2);assert.deepEqual(s2.sig.map(g=>g.res),['W','W','?']);
  assert.deepEqual([A.pos[0].all.w,A.pos[0].all.l],[10,10]);assert.equal(A.pos[0].all.p,50);assert.equal(A.pos[0].s1.p,0);assert.equal(A.pos[0].s2.p,100);
  assert.equal(A.pos[1].all.p,100);assert.deepEqual([A.pos[2].all.w,A.pos[2].all.u],[10,10]);
  assert.equal(A.verdict.worst.i,1);assert.equal(A.verdict.best.i,2);assert.equal(A.ex.again.p,100);assert.equal(A.ex.fresh.p,Math.round(100*30/40));
  b.close()});
test('history check: doubled stake, loss posts, gaps without a get-ready post',()=>{const b=boot(),t0=1.8e9;
  const A=b.BX.analyze([{id:1,t:t0,text:'1 min 100$ trade BUY NOW'},{id:2,t:t0+120,text:'1 min 200$ trade BUY NOW'},{id:3,t:t0+300,text:'1 min 100$ trade SELL NOW'},{id:4,t:t0+400,text:'LOSS ❌'},{id:5,t:t0+600,text:'1 min BUY NOW'},
   {id:6,t:t0+4*3600,text:'1 min SELL NOW'}]);
  assert.equal(A.sessions.length,2,'a 4 h gap starts a new session');assert.deepEqual(A.sessions[0].sig.map(g=>g.res+':'+g.how.split(/[ ,]/)[1]),['L:stake','W:moved','L:posted','?:signal']);
  assert.equal(b.BX.resultOf('✅ 336$'),'win');assert.equal(b.BX.resultOf('+250$'),'win');assert.equal(b.BX.resultOf('-350$'),'loss');assert.equal(b.BX.resultOf(PAIR),null);assert.equal(b.BX.resultOf(NOISE[2]),null);
  assert.equal(b.BX.classify('BUY AGAIN').again,true);b.close()});
test('history check reads the channel page by page, shows the result, and live alerts show the signal number',async()=>{const b=boot();const all=pastDays(14).reverse().map(m=>({id:m.id,date:m.t,message:m.text}));let calls=0;
  b.w.__all=all;b.w.__calls=()=>calls++;b.run('client={getMessages:async(e,o)=>{window.__calls();const a=window.__all.filter(m=>!o.offsetId||m.id<o.offsetId);return a.slice(0,o.limit)}}');
  b.BX.setChan({id:'-1001',title:'Scott Reyes | Trade your future',entity:{}});const d=b.w.document;d.getElementById('andays').value='7';
  d.getElementById('ango').click();for(let i=0;i<100&&!/Read \d+ posts/.test(d.getElementById('anst').textContent);i++)await new Promise(r=>setTimeout(r,50));
  assert.match(d.getElementById('anst').textContent,/Read \d+ posts/);assert.ok(calls>=1);const A=JSON.parse(b.LS.bx_an),cut=now()-7*86400,E=b.BX.analyze(all.filter(m=>m.date>=cut).map(m=>({id:m.id,t:m.date,text:m.message})));
  assert.equal(A.sessions.length,E.sessions.length,'7 days only');assert.ok(A.sessions.length>=13&&A.sessions.length<=15);assert.ok(A.from>=cut);const w1=E.pos[0].all,w3=E.pos[2].all;
  assert.match(d.getElementById('anres').textContent,new RegExp('Most reliable: signal #2.*Weakest: signal #1 — won '+w1.w+' of '+(w1.w+w1.l)+' \\('+w1.p+'%\\)'));
  // live: today's session
  const t=now()-200;b.BX.onPost({id:1,date:t-1800,message:READY},false);b.BX.onPost({id:2,date:t,message:PAIR},false);
  b.BX.setChan({id:'-1001',title:'X'});await b.BX.onLive({chatId:'-1001',message:{id:3,date:now()-2,message:SIG}});
  const ov=d.getElementById('ov');assert.match(ov.textContent,new RegExp('Signal #1 of this session · past: won '+w1.w+'/'+(w1.w+w1.l)+' \\('+w1.p+'%\\)'));b.run("document.querySelector('#ov button').click()");
  d.getElementById('skip2').checked=true;await b.BX.onLive({chatId:'-1001',message:{id:4,date:now()-1,message:"ℹ️ 1 min\n💲 700$ trade\n\nSELL AGAIN ↘️"}});
  assert.notEqual(ov.style.display,'flex','#2 skipped: no full-screen');assert.ok(b.notes.some(n=>/signal #2 \(quiet/.test(n[0])));assert.equal(b.BX.FEED[0].pos,2);assert.ok(b.BX.FEED[0].again);
  await b.BX.onLive({chatId:'-1001',message:{id:5,date:now(),message:BUYS}});assert.match(ov.textContent,new RegExp('Signal #3 of this session · past: won '+w3.w+'/'+(w3.w+w3.l)));b.close()});
(async()=>{for(const [n,f] of T){try{await f();pass++;console.log('✔',n)}catch(e){fail++;console.log('✘',n,'\n   ',e&&e.stack||e)}}console.log(`\n${pass} passed, ${fail} failed`);process.exit(fail?1:0)})();
