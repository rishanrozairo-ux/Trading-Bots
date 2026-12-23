const {boot,tick,until}=require('./harness');const assert=require('assert');
let pass=0,fail=0;const T=[];const test=(n,f)=>T.push([n,f]);const now=()=>Math.floor(Date.now()/1000),pad=n=>String(n).padStart(2,'0');
// the exact post from the channel screenshot
const SIGTXT=(pair,hhmm,word,to,g1,g2)=>`${pair}; ${hhmm}; ${word} ${word=='PUT'?'🟥':'🟩'}\n\n🕐 TIME TO ${to}\n\n1st GALE — TIME TO ${g1}\n2nd GALE —> TIME TO ${g2}\n\n📲 Click to open the broker\n🙋‍♂️ Don't know how to trade yet? Click here`;
const SHOT=SIGTXT('USD/INR','09:25','PUT','09:30','09:35','09:40');
// local time today at h:m → unix seconds
const at=(h,m,s)=>{const d=new Date();d.setHours(h,m,s||0,0);return Math.floor(d/1000)};
// a signal whose channel time (8 h behind) is the current minute, posted now
const chNow=(add)=>{const d=new Date(Date.now()+(add||0)*60000-8*3600000);return pad(d.getHours())+':'+pad(d.getMinutes())};
const plus=(hhmm,k)=>{const[h,m]=hhmm.split(':').map(Number),x=(h*60+m+k+1440)%1440;return pad(Math.floor(x/60))+':'+pad(x%60)};
const live=(pair,word)=>{const c=chNow();return SIGTXT(pair,c,word||'PUT',plus(c,5),plus(c,10),plus(c,15))};
async function ready(b,o){o=o||{};const d=b.w.document;d.getElementById('pat').value='tok';d.getElementById('appid').value='1';d.getElementById('late').value='90';d.getElementById('auto').checked=o.auto!==false;if(!o.mode&&o.auto!==false)o.mode='all';if(o.mode){d.getElementById('amode').value=o.mode;d.getElementById('amode').dispatchEvent(new b.w.Event('change'))}
  if(o.gales!=null)d.getElementById('gales').value=String(o.gales);d.getElementById('dcon').click();await until(()=>d.getElementById('acc').options.length>0);
  if(o.real){d.getElementById('acc').value='CR9'}b.MT.setChan({id:'-1001',title:'Magic Trader Signals. 📊',entity:{}})}
const post=(b,id,text,date)=>b.MT.onLive({chatId:'-1001',message:{id,date:date||now(),message:text}});
const has=(s,re)=>assert.ok(s.lines.some(l=>re.test(l.txt)),'no line matching '+re+' in:\n'+s.lines.map(l=>l.txt).join('\n'));
const S=(b,id)=>b.MT.SIGS.find(s=>s.id===id),opened=b=>Object.values(b.D.contracts);

test('reads the channel post: pair, time, PUT/CALL, 5-min length, 2 gales',()=>{const b=boot(),p=b.MT.parseSig(SHOT);
  assert.deepEqual(p,{type:'signal',pair:'USD/INR',otc:false,side:'SELL',word:'PUT',hh:9,mm:25,len:5,gales:2});
  assert.equal(b.MT.parseSig('EUR/USD OTC; 14:05; CALL 🟩\nTIME TO 14:10').side,'BUY');assert.equal(b.MT.parseSig('EUR/USD OTC; 14:05; CALL').otc,true);
  assert.equal(b.MT.parseSig('GBP/JPY - 21:40 - 🟩').side,'BUY','emoji only');assert.equal(b.MT.parseSig('EUR/USD; 07:55; PUT\nM15').len,15);
  ['HOW TO MAKE MONEY? - START HERE!!','','Today we trade EUR/USD and GBP/USD, stay tuned','GAIN'].forEach(x=>assert.notEqual(b.MT.parseSig(x).type,'signal',x));
  assert.deepEqual(b.MT.resultPost('DIRECT WIN ✅'),{res:'win',gale:0,text:'DIRECT WIN ✅'});assert.equal(b.MT.resultPost('WIN WITH GALE ✅').gale,'gale');assert.equal(b.MT.resultPost('WIN IN 2nd GALE ✅').gale,2);assert.equal(b.MT.resultPost('LOSS ❌').res,'loss');b.close()});
test('channel time → your time: posted 17:22, "09:25" = 17:25 your time (channel 8 h behind)',()=>{const b=boot(),p=b.MT.parseSig(SHOT),d=b.w.document;
  let r=b.MT.times(p,at(17,22,14));assert.equal(r.off,480);assert.equal(r.entry,at(17,25));assert.equal(r.exp,at(17,30));
  b.LS.mt_tzdet='480';assert.equal(b.MT.times(p,at(17,40)).entry,at(17,25),'posted 15 min after its time: keeps the 8 h it learned');
  assert.equal(b.MT.times(p,at(18,5)).entry,at(17,25),'… even 40 min late (the bot then skips it as late)');delete b.LS.mt_tzdet;assert.equal(b.MT.times(p,at(17,38)).off,480,'first signal, 13 min late');
  d.getElementById('entry').value='to';r=b.MT.times(p,at(17,22));assert.equal(r.entry,at(17,30),'"TIME TO" entry');assert.equal(r.exp,at(17,35));d.getElementById('entry').value='sig';
  d.getElementById('tz').value='8';assert.equal(b.MT.times(p,at(17,22)).entry,at(17,25));d.getElementById('tz').value='auto';
  const late=b.MT.parseSig(SIGTXT('EUR/USD','16:02','CALL','16:07','16:12','16:17'));r=b.MT.times(late,at(23,58));assert.equal(r.entry,at(0,2)+86400,'just after midnight');
  const ist=b.MT.parseSig(SIGTXT('EUR/USD','09:25','CALL','09:30','09:35','09:40'));b.close()});
test('full chain: PUT at entry → lost → gale 1 ($2) → lost → gale 2 ($4) → won; uses 15 min when Deriv refuses 5',async()=>{const b=boot();await ready(b);
  const s=await post(b,1,live('USD/CHF'));assert.equal(S(b,1).status,'scheduled');await until(()=>S(b,1).dur);assert.equal(S(b,1).dur,15);assert.match(S(b,1).lines.map(l=>l.txt).join('\n'),/USD\/CHF is offered · 15-min Rise\/Fall \(Deriv refused 5 min\) · payout 87%/);
  await until(()=>opened(b).length==1,8000);let c=opened(b)[0];assert.deepEqual([c.stake,c.side,c.sym,c.dur],[1,'PUT','frxUSDCHF',15]);assert.equal(S(b,1).status,'running');
  b.D.settle(c.cid,false);await until(()=>opened(b).length==2);c=opened(b)[1];assert.deepEqual([c.stake,c.side,c.dur],[2,'PUT',15],'gale 1');
  b.D.settle(c.cid,false);await until(()=>opened(b).length==3);c=opened(b)[2];assert.equal(c.stake,4,'gale 2');
  b.D.settle(c.cid,true);await until(()=>S(b,1).status=='won');const d=b.MT.dday();assert.deepEqual([d.n,d.t,d.w,d.l,d.pnl],[1,3,1,2,0.48]);
  assert.equal(b.MT.getOpen().length,0);assert.match(S(b,1).lines.map(l=>l.txt).join('\n'),/Trade LOST -1\.00[\s\S]*Gale 1 LOST -2\.00[\s\S]*Gale 2 WON \+3\.48/);b.close()});
test('all gales lost: stops after gale 2; first trade won: no gale',async()=>{const b=boot(null,{minDur:{frxGBPUSD:1}});await ready(b);
  await post(b,1,live('GBP/USD','CALL'));await until(()=>opened(b).length==1,8000);assert.equal(opened(b)[0].dur,5,'Deriv allows 5 min here');
  for(let i=0;i<3;i++){await until(()=>opened(b).length==i+1);b.D.settle(opened(b)[i].cid,false)}await until(()=>S(b,1).status=='lost');await tick(200);assert.equal(opened(b).length,3);assert.equal(b.MT.dday().pnl,-7);
  await post(b,2,live('GBP/USD','PUT'));await until(()=>opened(b).length==4,8000);b.D.settle(opened(b)[3].cid,true);await until(()=>S(b,2).status=='won');await tick(200);assert.equal(opened(b).length,4);b.close()});
test('pairs Deriv does not offer (USD/INR) and OTC signals are skipped, not traded',async()=>{const b=boot();await ready(b);
  await post(b,1,live('USD/INR'));await until(()=>S(b,1).status=='skipped');has(S(b,1),/Trading is not offered for this asset/);
  await post(b,2,live('EUR/USD OTC'));assert.equal(S(b,2).status,'skipped');has(S(b,2),/OTC pair/);await tick(300);assert.equal(opened(b).length,0);b.close()});
test('safety: real account needs the box; auto-trade off; late signal; kill switch stops gales; daily loss limit stops gales',async()=>{
  let b=boot();await ready(b,{real:true});await post(b,1,live('USD/CHF'));await until(()=>S(b,1).status=='skipped',8000);has(S(b,1),/REAL account not allowed/);b.close();
  b=boot();await ready(b);b.w.document.getElementById('auto').checked=false;await post(b,1,live('USD/CHF'));await until(()=>S(b,1).status=='skipped',8000);has(S(b,1),/auto-trade is OFF/);b.close();
  b=boot();await ready(b);await post(b,1,live('USD/CHF'),now()+0);const old=SIGTXT('USD/CHF',chNow(-5),'PUT','x','x','x');await post(b,2,old);assert.equal(S(b,2).status,'skipped');has(S(b,2),/after its entry time/);
  await until(()=>opened(b).length==1,8000);b.w.document.getElementById('kill').click();b.D.settle(opened(b)[0].cid,false);await until(()=>S(b,1).status=='lost');await tick(200);assert.equal(opened(b).length,1);has(S(b,1),/Gale 1 not placed — 🛑 kill switch/);b.close();
  b=boot();await ready(b);b.w.document.getElementById('maxl').value='2';await post(b,1,live('USD/CHF'));await until(()=>opened(b).length==1,8000);b.D.settle(opened(b)[0].cid,false);await until(()=>opened(b).length==2);
  b.D.settle(opened(b)[1].cid,false);await until(()=>S(b,1).status=='lost');await tick(200);assert.equal(opened(b).length,2);has(S(b,1),/daily loss limit reached \(-3\.00\)/);b.close()});
test('a new signal while a chain is still running is skipped; only the chosen channel is read',async()=>{const b=boot();await ready(b);
  await b.MT.onLive({chatId:'-1009',message:{id:9,date:now(),message:live('USD/CHF')}});assert.equal(b.MT.SIGS.length,0);
  await post(b,1,live('USD/CHF'));await until(()=>opened(b).length==1,8000);await post(b,2,live('EUR/USD','CALL'));await until(()=>S(b,2).status=='skipped',8000);has(S(b,2),/USD\/CHF trade\/gale .* is still running/);b.close()});
test('page reload mid-trade: the open trade is checked and the gale still goes in',async()=>{let b=boot();await ready(b);await post(b,1,live('USD/CHF'));await until(()=>b.MT.getOpen().length==1,8000);const D1=b.D,cid=opened(b)[0].cid,LS=b.LS;b.close();
  const b2=boot(LS);b2.D.contracts[cid]=Object.assign({},D1.contracts[cid]);b2.D.cid=cid;await ready(b2);b2.D.settle(cid,false,'expire');const L=b2.MT.getOpen();L[0].exp=now()-1;b2.LS.mt_open=JSON.stringify(L);
  await b2.MT.monitor();await until(()=>opened(b2).length==2,4000);const g=opened(b2)[1];assert.equal(g.stake,2);assert.ok(b2.D.sent.some(m=>m.sell==cid),'expired contract settled via sell');b2.close()});
test('channel results are shown next to the signal; settings persist; own storage keys',async()=>{const b=boot();await ready(b);b.w.document.getElementById('auto').checked=false;
  await post(b,1,live('USD/CHF'));await post(b,2,'WIN WITH GALE ✅');assert.equal(S(b,1).chres,'WIN WITH GALE ✅');
  const d=b.w.document;d.getElementById('stake').value='2';d.getElementById('gales').value='1';d.getElementById('tz').value='8';['stake','gales','tz'].forEach(i=>d.getElementById(i).dispatchEvent(new b.w.Event('change')));b.close();
  const b2=boot(b.LS),d2=b2.w.document;assert.equal(d2.getElementById('stake').value,'2');assert.equal(d2.getElementById('gales').value,'1');assert.equal(d2.getElementById('tz').value,'8');assert.equal(d2.getElementById('ch').value,'Quotex AO Vivo, quotex signals bot 1m, @Secret_Quotex_Bot');
  assert.ok(Object.keys(b.LS).every(k=>k.startsWith('mt_')));b2.close()});
test('defaults: demo account, $1 stake, 2 gales ×2, real-account box off, auto-trade off',async()=>{const b=boot(),d=b.w.document;await ready(b);
  assert.equal(d.getElementById('acc').value,'VRTC1');assert.equal(d.getElementById('stake').value,'1');assert.equal(d.getElementById('gales').value,'2');assert.equal(d.getElementById('gmult').value,'2');assert.equal(d.getElementById('realok').checked,false);assert.equal(boot().w.document.getElementById('auto').checked,false,'auto-trade off by default');
  b.MT.paintSB();assert.match(d.getElementById('sb3').textContent,/Stake \$1 → gales \$2 → \$4 · worst chain −\$7/);b.close()});
test('loss watch: a LOSS post alerts, and the next signal alerts as "your trade" (only that one)',async()=>{const b=boot(),d=b.w.document;await ready(b,{auto:false,mode:'loss'});const ov=d.getElementById('ov');
  await post(b,1,live('USD/CHF'));assert.notEqual(ov.style.display,'flex','ordinary signal: no full-screen alert');await post(b,2,'DIRECT WIN ✅');assert.equal(b.MT.armed,null);
  await post(b,3,live('EUR/USD','CALL'));await post(b,4,'LOSS ❌');assert.ok(b.MT.armed);assert.equal(S(b,3).chres,'LOSS ❌');
  assert.equal(ov.style.display,'flex');assert.equal(ov.className,'loss');assert.match(ov.textContent,/LOSS.*NEXT signal is your trade/);assert.ok(b.notes.some(n=>/LOSS posted/.test(n[0])));
  assert.match(d.getElementById('arm1').textContent,/LOSS posted .*\(EUR\/USD\)/);b.run("document.querySelector('#ov button').click()");
  await post(b,5,live('GBP/USD','PUT'));assert.ok(S(b,5).afterLoss);assert.equal(b.MT.armed,null);assert.equal(ov.className,'SELL');assert.match(ov.textContent,/YOUR TRADE.*PUT GBP\/USD.*Enter at \d\d:\d\d \(channel\)/);
  assert.ok(b.notes.some(n=>/YOUR TRADE: PUT GBP\/USD/.test(n[0])));b.run("document.querySelector('#ov button').click()");
  await post(b,7,'WIN WITH GALE ✅');await post(b,6,live('USD/CHF'));assert.ok(!S(b,6).afterLoss);assert.notEqual(ov.style.display,'flex','only the first signal after the loss');
assert.equal(b.MT.AL()[0].res,'win');assert.match(d.getElementById('arm3').textContent,/Signals after a loss .*: 1 · channel posted WIN for 1/);
  const b2=boot(b.LS);assert.equal(b2.MT.AL().length,1,'tally kept after reload');b2.close();await tick(50);b.MT.render();assert.match(d.getElementById('feed').textContent,/after a loss/);b.close()});
test('loss watch: the armed state survives a reload; "no WIN posted" counts as a loss only when ticked',async()=>{let b=boot();await ready(b,{auto:false,mode:'loss'});await post(b,1,live('USD/CHF'));await post(b,2,'LOSS ❌');const LS=b.LS;b.close();
  b=boot(LS);await ready(b,{auto:false,mode:'loss'});assert.ok(b.MT.armed);assert.match(b.w.document.getElementById('arm1').textContent,/LOSS posted/);await post(b,3,live('EUR/USD'));assert.ok(S(b,3).afterLoss);b.close();
  b=boot();await ready(b,{auto:false,mode:'loss'});await post(b,1,live('USD/CHF'));await post(b,2,live('EUR/USD'));assert.ok(!S(b,2).afterLoss,'off by default');
  b.w.document.getElementById('infer').checked=true;await post(b,3,live('GBP/USD'));assert.ok(S(b,3).afterLoss,'EUR/USD had no WIN post → counts as a loss');assert.match(S(b,3).lossText,/no WIN was posted for the EUR\/USD signal/);b.close()});
test('edge test: 2 losses in a row, longest losing run, win rate after a loss',()=>{const b=boot();let id=1;const M=[],t0=1.8e9;
  // W W L W L L W ? L W W L L L W  (? = no result posted)
  'WWLWLLW?LWWLLLW'.split('').forEach((r,i)=>{const t=t0+i*1800;M.push({id:id++,t,text:SIGTXT('EUR/USD',vt(i),'CALL','10:05','10:10','10:15')});if(r!='?')M.push({id:id++,t:t+900,text:r=='W'?(i%2?'WIN WITH GALE ✅':'DIRECT WIN ✅'):'LOSS ❌'});
   M.push({id:id++,t:t+1000,text:'HOW TO MAKE MONEY? - START HERE!!'})});
  const A=b.MT.edge(M),R=A.posted;assert.equal(A.n,15);assert.deepEqual(R.C,{W:7,L:7,'?':1});assert.equal(R.seq,'WWLWLLW?LWWLLLW');
  assert.equal(R.pairs,3,'L→L happened 3 times');assert.equal(R.runs2,2);assert.equal(R.maxRun,3);assert.equal(R.pWin,50);
  assert.deepEqual([R.afterLoss.W,R.afterLoss.L,R.afterLoss['?']],[4,3,0]);assert.equal(R.afterLoss.p,57);
  const S2=A.strict;assert.deepEqual(S2.C,{W:7,L:8,'?':0});assert.equal(S2.maxRun,3);assert.equal(S2.pairs,4,'counting the silent one as a loss adds L→L');
  assert.equal(A.direct+A.gale,7);b.close()});
test('edge test reads the channel page by page and shows the result',async()=>{const b=boot();await ready(b,{auto:false,mode:'loss'});const d=b.w.document;let id=1;const M=[],t0=now()-20*86400;
  for(let i=0;i<40;i++){const t=t0+i*7200,r=i%5==1||i%5==2?'L':'W';M.push({id:id++,date:t,message:SIGTXT('EUR/USD','10:00','PUT','10:05','x','x')});M.push({id:id++,date:t+600,message:r=='W'?'DIRECT WIN ✅':'LOSS ❌'})}
  b.w.__all=M.reverse();b.run('client={getMessages:async(e,o)=>window.__all.filter(m=>!o.offsetId||m.id<o.offsetId).slice(0,o.limit)}');d.getElementById('edgo').click();
  assert.ok(await until(()=>/Read 1 channel/.test(d.getElementById('edst').textContent),6000),d.getElementById('edst').textContent);
  const R=JSON.parse(b.LS.mt_edge).posted;assert.equal(R.pairs,8);assert.equal(R.maxRun,2);assert.equal(R.afterLoss.p,50);
  assert.match(d.getElementById('edres').textContent,/Every signal, no gale/);assert.match(d.getElementById('edres').textContent,/24 of 40 won \(60%\) → \+\$4\.40 over the period/);b.close()});
test('the channel\'s real win/loss posts: ❌ sentence = loss, GAIN banner picture = win',async()=>{const b=boot(),d=b.w.document;
  const LOSS="❌ Guys. We're continuing the analysis.",SIG2="💰 5 minute expiration\nNZD/USD; 01:10; PUT 🟥\n\n🕐 TIME TO 01:15\n1st GALE —> TIME TO 01:20\n2nd GALE — TIME TO 01:25\n\n📲 Click to open the broker\n🙋‍♂️ Don't know how to trade yet? Click here";
  assert.equal(b.MT.resultPost(LOSS).res,'loss');assert.deepEqual(b.MT.parseSig(SIG2),{type:'signal',pair:'NZD/USD',otc:false,side:'SELL',word:'PUT',hh:1,mm:10,len:5,gales:2});
  assert.equal(b.MT.times(b.MT.parseSig(SIG2),at(9,9)).entry,at(9,10),'posted 09:09 → enter 09:10 your time');
  await ready(b,{auto:false,mode:'loss'});await post(b,1,live('USD/CHF'),now()-400);await b.MT.onLive({chatId:'-1001',message:{id:2,date:now(),message:'',photo:{}}});assert.equal(S(b,1).chres,'GAIN banner (picture)');
  await post(b,3,'WIN WITH GALE ✅');assert.equal(S(b,1).chres,'WIN WITH GALE ✅','text after the banner adds direct/gale');assert.equal(b.MT.armed,null);
  await post(b,4,live('EUR/USD'));await post(b,5,LOSS);assert.ok(b.MT.armed);assert.equal(d.getElementById('ov').className,'loss');
  // edge test with banners
  const M=[],t0=1.8e9;let id=1;'WWLW'.split('').forEach((r,i)=>{const tt=t0+i*1800;M.push({id:id++,t:tt,text:SIG2.replace('01:10',vt(i))});if(r=='W'){M.push({id:id++,t:tt+900,text:'',pic:true});if(i==1)M.push({id:id++,t:tt+901,text:'DIRECT WIN ✅'})}else M.push({id:id++,t:tt+1500,text:LOSS})});
  const A=b.MT.edge(M);assert.equal(A.posted.seq,'WWLW');assert.equal(A.direct,3,'banner-only wins count as direct unless the text says gale');assert.equal(A.E[1].how,'DIRECT WIN ✅');assert.equal(A.posted.afterLoss.W,1);b.close()});
test('edge test by session: win rate of signal #1/#2/#3, losses in a row inside a session',()=>{const b=boot();let id=1;const M=[],day0=1.8e9;
  // 3 sessions a day for 4 days; each session 4 signals 30 min apart; session pattern fixed so #1 loses often
  const pats=['LWWW','LLWW','WWLW','LWW?','WLWW','LWWL','WWWW','LLLW','WWWL','LWWW','WLLW','LWWW'];
  pats.forEach((pt,k)=>{const st=day0+Math.floor(k/3)*86400+(k%3)*5*3600;pt.split('').forEach((r,i)=>{const t=st+i*1800;M.push({id:id++,t,text:SIGTXT('EUR/USD',vt(k*4+i),'PUT','x','x','x')});if(r!='?')M.push({id:id++,t:t+900,text:r=='W'?'DIRECT WIN ✅':"❌ Guys. We're continuing the analysis."})})});
  const Q=b.MT.edge(M,{gapMin:90}).sess;assert.equal(Q.n,12);assert.equal(Q.avg,4);
  assert.deepEqual([Q.pos[0].W,Q.pos[0].L],[5,7]);assert.equal(Q.pos[0].p,42);assert.deepEqual([Q.pos[1].W,Q.pos[1].L],[8,4]);assert.deepEqual([Q.pos[2].W,Q.pos[2].L,Q.pos[2]['?']],[9,3,0]);assert.deepEqual([Q.pos[3].W,Q.pos[3].L,Q.pos[3]['?']],[9,2,1]);
  assert.equal(Q.worst.i,1);assert.equal(Q.best.i,3);assert.equal(Q.ll,4,'L→L inside sessions');assert.equal(Q.s2,3);assert.equal(Q.maxRun,3);assert.equal(Q.startL,7);
  // a loss at the end of one session followed by a loss at the start of the next is NOT counted as in-session
  const A=b.MT.edge(M,{gapMin:90});assert.ok(A.posted.pairs>Q.ll);assert.equal(Q.list[0].seq.join(''),'LWWW');
  assert.equal(b.MT.edge(M,{gapMin:600}).sess.n,4,'a huge gap setting merges a day into one session');b.close()});
const vt=i=>pad(10+Math.floor(i/12))+':'+pad(i%12*5);
const liveU3=(pair,word)=>{const d=new Date(Date.now()-3*3600e3),c=pad(d.getUTCHours())+':'+pad(d.getUTCMinutes());return SIGTXT(pair,c,word||'PUT',plus(c,5),plus(c,10),plus(c,15))};
const clearOv=b=>{for(let i=0;i<20&&b.w.document.getElementById('ov').style.display=='flex';i++)b.run("document.querySelector('#ov button').click()")};
const SESSPOST=(hhmm,name)=>`‼️ SET YOUR ALARMS ‼️\n\nTHE "${name||'OVERNIGHT SESSION'}" WILL START IN 60 MINUTES\n\nSTARTS AT ${hhmm} (UTC-3)\n\n🇬🇧 UK – Starts at 4:00 AM\n🇺🇸 Miami – Starts at 11:00 PM\n🇮🇳 India – Starts at 8:30 AM\n🇵🇭 Philippines – Starts at 11:00 AM\n\nDuration: 3 hours\n\nWE WILL SEND 5 TO 7 HIGH-QUALITY SIGNALS`;
test('session post: name, start in your time from "UTC-3", get-ready alert; first 3 signals alert, the 4th does not',async()=>{const b=boot(),d=b.w.document;
  assert.deepEqual(b.MT.parseSession(SESSPOST('00:00')),{type:'session',name:'OVERNIGHT SESSION',hh:0,mm:0,utc:-180,mins:60,durH:3,cnt:'5–7'});assert.equal(b.MT.parseSession(SHOT),null);assert.equal(b.MT.parseSig(SESSPOST('00:00')).type,undefined);
  await ready(b,{auto:false,mode:'first'});
  // channel clock = UTC-3; the session starts 60 min after the post
  const utcNow=new Date(Date.now()+60*60e3),ch=new Date(utcNow.getTime()-3*3600e3),hhmm=pad(ch.getUTCHours())+':'+pad(ch.getUTCMinutes());
  await post(b,1,SESSPOST(hhmm));const ss=b.MT.SESS;assert.ok(Math.abs(ss.start-(now()+3600))<=60,'starts in 60 min, your time');assert.equal(ss.end-ss.start,3*3600);assert.equal(b.LS.mt_utc,'-180');
  const ov=d.getElementById('ov');assert.equal(ov.className,'ready');assert.match(ov.textContent,/OVERNIGHT SESSION.*starts .* your time.*lasts 3 h · 5–7 signals.*first 3 signals/);b.run("document.querySelector('#ov button').click()");
  assert.match(d.getElementById('tzst').textContent,/UTC−3/);assert.match(d.getElementById('arm1').textContent,/OVERNIGHT SESSION starts/);
  // signals inside the session (pretend the session started now)
  ss.start=now()-60;ss.end=now()+3*3600;b.LS.mt_sesn=JSON.stringify(ss);const b2=boot(b.LS),d2=b2.w.document;b.close();await ready(b2,{auto:false,mode:'first'});const ov2=d2.getElementById('ov');
  const L=[];for(let i=1;i<=4;i++){await post(b2,10+i,liveU3(['EUR/USD','GBP/USD','USD/CHF','EUR/USD'][i-1]));L.push(ov2.style.display=='flex'?ov2.textContent:'');clearOv(b2)}
  assert.deepEqual([1,2,3,4].map(i=>S(b2,10+i).pos),[1,2,3,4]);assert.deepEqual([1,2,3,4].map(i=>!!S(b2,10+i).take),[true,true,true,false]);
  assert.match(L[0],/YOUR TRADE — signal #1 of the session \(OVERNIGHT SESSION\) · alerting #1–#3.*PUT EUR\/USD/);assert.match(L[2],/signal #3/);assert.equal(L[3],'','#4: no alert');
  assert.match(d2.getElementById('arm1').textContent,/signals so far: 4/);b2.close()});
test('without a session post, a 1.5 h gap starts a new session; "every signal" mode alerts all; auto-trade takes only alerted signals',async()=>{const b=boot(),d=b.w.document;await ready(b,{auto:false,mode:'first'});
  d.getElementById('firstn').value='2';await post(b,1,live('EUR/USD'),now()-7200);await post(b,2,live('EUR/USD'));await post(b,3,live('GBP/USD'));await post(b,4,live('USD/CHF'));
  assert.deepEqual([1,2,3,4].map(i=>S(b,i).pos),[1,1,2,3],'2 h gap → new session');assert.deepEqual([2,3,4].map(i=>!!S(b,i).take),[true,true,false]);
  clearOv(b);d.getElementById('amode').value='all';await post(b,5,live('EUR/USD'));assert.ok(S(b,5).take);assert.match(d.getElementById('ov').textContent,/Signal — signal #4 of the session/);b.close();
  const b2=boot();await ready(b2,{mode:'first'});b2.w.document.getElementById('firstn').value='1';await post(b2,1,live('USD/CHF'));await until(()=>opened(b2).length==1,8000);b2.D.settle(opened(b2)[0].cid,true);await until(()=>S(b2,1).status=='won');
  await post(b2,2,live('USD/CHF','CALL'));await until(()=>S(b2,2).status=='skipped',8000);has(S(b2,2),/not one of the signals you chose/);assert.equal(opened(b2).length,1);b2.close()});
test('edge test: the channel\'s session posts split sessions even without a long gap',()=>{const b=boot();let id=1;const M=[],t0=1.8e9;
  for(let k=0;k<2;k++){M.push({id:id++,t:t0+k*4000-600,text:SESSPOST('00:00')});for(let i=0;i<3;i++){const t=t0+k*4000+i*1200;M.push({id:id++,t,text:SHOT.replace(/\d\d:\d\d/,vt(k*3+i))});M.push({id:id++,t:t+600,text:i==0&&k==1?'❌ Guys. We\'re continuing the analysis.':'DIRECT WIN ✅'})}}
  const Q=b.MT.edge(M,{gapMin:90}).sess;assert.equal(Q.n,2,'two announced sessions, 13 min apart');assert.equal(Q.ann,2);assert.deepEqual([Q.pos[0].W,Q.pos[0].L],[1,1]);assert.equal(Q.startL,1);b.close()});
test('repeated posts (each signal and result posted twice) are counted once — live and in the edge test',async()=>{const b=boot(),d=b.w.document;await ready(b,{auto:false});
  const LOSS="❌ Guys. We're continuing the analysis.";const ss={t:now()-600,name:'OVERNIGHT SESSION',start:now()-300,end:now()+3*3600,n:0,durH:3};b.run('');
  const sig1=live('EUR/USD'),sig2=live('GBP/USD','CALL');await post(b,1,sig1);await post(b,2,sig1);assert.equal(b.MT.SIGS.length,1,'second copy ignored');assert.match(d.getElementById('log').textContent,/already posted/);
  await b.MT.onLive({chatId:'-1001',message:{id:3,date:now(),message:'',photo:{}}});await post(b,4,'WIN WITH GALE ✅');await b.MT.onLive({chatId:'-1001',message:{id:5,date:now(),message:'',photo:{}}});await post(b,6,'WIN WITH GALE ✅');
  await post(b,7,sig2);await post(b,8,sig2);assert.equal(b.MT.SIGS.length,2);assert.equal(S(b,7).pos,2,'the copy does not take a "first 3" slot');assert.equal(S(b,7).chres,undefined,'repeated WIN did not land on the next signal');
  assert.equal(S(b,1).chres,'WIN WITH GALE ✅');b.close();
  // edge test: doubled history
  const b2=boot();let id=1;const M=[],t0=1.8e9;'WLWWLLW'.split('').forEach((r,i)=>{const t=t0+i*1500,txt=SIGTXT('EUR/USD',pad(10+Math.floor(i*25/60))+':'+pad(i*25%60),'PUT','x','x','x');
   M.push({id:id++,t,text:txt},{id:id++,t:t+20,text:txt});const res=r=='W'?'DIRECT WIN ✅':LOSS;M.push({id:id++,t:t+900,text:res},{id:id++,t:t+930,text:res})});
  // banner, text, banner, text for one win
  const M2=[{id:1,t:t0,text:SIGTXT('EUR/USD','10:00','PUT','x','x','x')},{id:2,t:t0+900,text:'',pic:true},{id:3,t:t0+905,text:'WIN WITH GALE ✅'},{id:4,t:t0+930,text:'',pic:true},{id:5,t:t0+935,text:'WIN WITH GALE ✅'},{id:6,t:t0+1500,text:SIGTXT('EUR/USD','10:30','PUT','x','x','x')}];
  const A2=b2.MT.edge(M2);assert.equal(A2.posted.seq,'W?');assert.equal(A2.E[0].how,'WIN WITH GALE ✅');assert.equal(A2.gale,1);assert.equal(A2.dupR,2);
  const A=b2.MT.edge(M,{gapMin:90});assert.equal(A.n,7);assert.equal(A.posted.seq,'WLWWLLW');assert.equal(A.posted.pairs,1,'one real double loss');assert.equal(A.dupS,7);assert.equal(A.dupR,7);b2.close()});
test('edge test: direct vs gale by signal number, and profit from the real counts',async()=>{const b=boot(),d=b.w.document;await ready(b,{auto:false});const MT=b.MT;
  assert.deepEqual(['DIRECT WIN ✅','WIN WITH GALE ✅','WIN 1st GALE ✅','✅ WIN IN 2ND GALE','WIN ✅'].map(h=>MT.lvl({res:'win',how:h})),['d','g','g1','g2','d']);
  assert.equal(MT.lvl({res:'win',how:'GAIN banner (picture)',pic:1}),'u');assert.equal(MT.lvl({res:'loss'}),'L');assert.equal(MT.lvl({res:null}),'q');
  // $1, 85%, 2 gales x2: direct +0.85, gale1 +0.70, gale2 +0.40, loss −7
  const M=MT.money({d:10,g1:2,g2:1,g:1,u:0,L:1,q:2},1,0.85,2,2);assert.equal(+M.withG.toFixed(2),+(8.5+1.4+0.4+0.4-7).toFixed(2));assert.equal(+M.noG.toFixed(2),+(8.5-5).toFixed(2));assert.equal(+M.withGq.toFixed(2),+(3.7-14).toFixed(2));
  assert.equal(+MT.money({d:0,g1:1,g2:1,g:0,u:0,L:0,q:0},10,0.85,1,2).withG.toFixed(2),+(7-30).toFixed(2),'1 gale only: a gale-2 win is a full loss');
  // sessions: #1 direct, gale1, loss · #2 ...
  const LOSS="❌ Guys. We're continuing the analysis.",R=['DIRECT WIN ✅','WIN 1st GALE ✅',LOSS,'WIN WITH GALE ✅'];let id=1;const H=[],t0=1.8e9;
  for(let k=0;k<4;k++)for(let i=0;i<2;i++){const t=t0+k*20000+i*1500;H.push({id:id++,t,text:SIGTXT('EUR/USD',vt(k*2+i),'PUT','x','x','x')},{id:id++,t:t+900,text:i==0?R[k]:'DIRECT WIN ✅'})}
  const A=MT.edge(H,{gapMin:90});assert.deepEqual(A.sess.lv[0],{d:1,g1:1,g2:0,g:1,u:0,L:1,q:0});assert.deepEqual(A.sess.lv[1],{d:4,g1:0,g2:0,g:0,u:0,L:0,q:0});
  b.run('');b.w.EDGE_SET=1;b.LS.mt_edge=JSON.stringify(Object.assign(A,{title:'T'}));const b2=boot(b.LS),d2=b2.w.document;b.close();await ready(b2,{auto:false});
  const tx=d2.getElementById('edres').textContent,ng=A.ng,cnt=c=>ng.split(c).length-1,W=cnt('W'),lost=cnt('G')+cnt('U')+cnt('L'),pf=x=>(x<0?'−$':'+$')+Math.abs(x).toFixed(2);
  assert.ok(cnt('G')>=2,'gale wins are losses with no gale');assert.ok(tx.includes(pf(W*0.85-lost)),tx);d2.getElementById('edstake').value='10';d2.getElementById('edstake').dispatchEvent(new b2.w.Event('input'));assert.ok(d2.getElementById('edres').textContent.includes(pf((W*0.85-lost)*10)));b2.close()});
test('the session tracker never overwrites the Telegram login; a login damaged by the older version is repaired',async()=>{const b=boot(),d=b.w.document;await ready(b,{auto:false});const tg='1AQAOMTQ5LjE1NC4xNjcuNTEBu_fake_login';b.LS.mt_sess=tg;
  await post(b,1,SESSPOST('00:00'));assert.equal(b.LS.mt_sess,tg,'login untouched');assert.ok(JSON.parse(b.LS.mt_sesn).name,'tracker in its own key');b.close();
  const L2={...b.LS};L2.mt_sess=JSON.stringify({t:1,name:'OVERNIGHT SESSION',start:1,end:2,n:0});delete L2.mt_sesn;const b2=boot(L2);await tick(300);
  assert.equal(b2.LS.mt_sess,undefined,'damaged login removed (log in again)');assert.equal(JSON.parse(b2.LS.mt_sesn).name,'OVERNIGHT SESSION');assert.doesNotMatch(b2.w.document.getElementById('lst')?.textContent||'',/not valid/i);b2.close()});
test('default flow: session post → get-ready alert; LOSS → loss alert; next signal → your trade; the one after → no alert',async()=>{const b=boot(),d=b.w.document;await ready(b,{auto:false});const ov=d.getElementById('ov'),shut=()=>clearOv(b);
  assert.equal(d.getElementById('amode').value,'loss','default: first signal after a loss');
  const utcNow=new Date(Date.now()+60*60e3),ch=new Date(utcNow.getTime()-3*3600e3);await post(b,1,SESSPOST(pad(ch.getUTCHours())+':'+pad(ch.getUTCMinutes())));
  assert.equal(ov.className,'ready');assert.match(ov.textContent,/alert you when the channel posts a LOSS, then the next signal/);shut();assert.match(d.getElementById('arm2').textContent,/OVERNIGHT SESSION starts/);
  await post(b,2,live('EUR/USD'));assert.notEqual(ov.style.display,'flex','ordinary signal: no alert');
  await post(b,3,"❌ Guys. We're continuing the analysis.");assert.equal(ov.className,'loss');shut();
  await post(b,4,live('GBP/USD','CALL'));assert.equal(ov.style.display,'flex');assert.match(ov.textContent,/YOUR TRADE — first signal after a loss.*CALL GBP\/USD/);shut();
  await post(b,5,live('USD/CHF'));assert.notEqual(ov.style.display,'flex');b.close()});
test('another channel\'s format (QUOTEX SIGNALS BOT 5M): NZDCHF-OTC / M5 / 02:05:00 / put; "💔 Loss"; "WIN ✅²" = gale 2; after-a-loss profit rows',async()=>{const b=boot(),MT=b.MT;
  const Q5=(pair,hhmm,dir)=>`💳 ${pair}\n🔥 M5\n⌛ ${hhmm}:00\n🔽 ${dir}\n\n🚦 Tendência: venda\n📈 Bkt: 69.87\n💸 Payout: 83.0%\n\n🔗 REGISTER HERE\nCode : (MrSHEKO) 50% Deposit bounus`;
  assert.deepEqual(MT.parseSig(Q5('NZDCHF-OTC','02:05','put')),{type:'signal',pair:'NZD/CHF',otc:true,side:'SELL',word:'PUT',hh:2,mm:5,len:5,gales:0});
  assert.equal(MT.parseSig(Q5('EURNZD-OTC','02:30','call')).side,'BUY');assert.equal(MT.parseSig('QUOTEX SIGNALS BOT 5M register 10:00 call').type,undefined,'QUOTEX is not a pair');
  assert.equal(MT.resultPost('💔 Loss').res,'loss');assert.deepEqual([MT.resultPost('WIN ✅²').gale,MT.resultPost('WIN ✅¹').gale,MT.resultPost('WIN ✅').gale],[2,1,0]);
  assert.deepEqual(['WIN ✅²','WIN ✅¹','WIN ✅'].map(h=>MT.lvl({res:'win',how:MT.resultPost(h).text})),['g2','g1','d']);
  // history: W L W2 L L W1 W  → after a loss: W2, L, W1 · after 2 losses: W1
  const R=['WIN ✅','💔 Loss','WIN ✅²','💔 Loss','💔 Loss','WIN ✅¹','WIN ✅'];let id=1;const H=[],t0=1.8e9;R.forEach((r,i)=>{const t=t0+i*1500;H.push({id:id++,t,text:Q5('NZDCHF-OTC',vt(i),'put')},{id:id++,t:t+1200,text:r})});
  const A=MT.edge(H,{gapMin:90});assert.equal(A.posted.seq,'WLWLLWW');assert.deepEqual(A.lvS[1],{d:0,g1:0,g2:1,g:0,u:0,L:1,q:0});assert.deepEqual(A.lvS[2],{d:0,g1:1,g2:0,g:0,u:0,L:0,q:0});
  b.LS.mt_edge=JSON.stringify(Object.assign(A,{title:'QUOTEX SIGNALS BOT 5M'}));const b2=boot(b.LS);b.close();await ready(b2,{auto:false});const tx=b2.w.document.getElementById('edres').textContent;
  // after a loss with gales: +0.70 (g1) +0.40 (g2) −7 = −5.90
  assert.equal(A.ng,'WLGLLGW');assert.match(tx,/QUOTEX SIGNALS BOT 5M725 \(2 gale\)28\.6%−\$3\.30/,'2 direct wins, the gale wins count as losses');assert.equal(b2.MT.resultPost('HOW TO MAKE MONEY? - START HERE!!'),null);b2.close()});
test('switching to another channel resets the learned time zone, session and loss watch',async()=>{const b=boot(),d=b.w.document;await ready(b,{auto:false});
  b.LS.mt_chid='-1001';b.LS.mt_utc='-180';b.LS.mt_armed=JSON.stringify({t:1,text:'❌'});
  b.run("client={getDialogs:async()=>[{id:'-2002',title:'QUOTEX SIGNALS BOT 5M🤖',isChannel:true,entity:{}}],getMessages:async()=>[]}");d.getElementById('ch').value='QUOTEX SIGNALS BOT';
  const c=await b.MT.findChannel();assert.equal(c.id,'-2002');assert.equal(b.LS.mt_utc,undefined);assert.equal(b.MT.armed,null);assert.equal(b.LS.mt_chid,'-2002');assert.match(d.getElementById('log').textContent,/Watching QUOTEX/);
  b.LS.mt_utc='-180';await b.MT.findChannel();assert.equal(b.LS.mt_utc,'-180','same channel again: kept');b.close()});
test('live: alert only after N losses in a row; a WIN resets the count; a lost "your trade" keeps you armed',async()=>{const b=boot(),d=b.w.document;await ready(b,{auto:false});const ov=d.getElementById('ov'),shut=()=>clearOv(b),open=()=>ov.style.display=='flex';
  d.getElementById('lossn').value='2';d.getElementById('lossn').dispatchEvent(new b.w.Event('change'));assert.match(d.getElementById('arml').textContent,/after 2 losses in a row/);
  const pairs=['EUR/USD','GBP/USD','USD/CHF','AUD/USD','EUR/JPY','USD/CAD','NZD/USD'];let id=1;const sig=async i=>{await post(b,id++,live(pairs[i%7],i%2?'CALL':'PUT'))};
  await sig(0);await post(b,id++,'💔 Loss');assert.ok(!open(),'1 loss of 2: no full alert');assert.equal(b.MT.lstreak,1);assert.match(d.getElementById('arm1').textContent,/1 of 2/);
  await sig(1);assert.ok(!open(),'not armed yet');await post(b,id++,'💔 Loss');assert.equal(ov.className,'loss');shut();assert.ok(b.MT.armed);
  await sig(2);assert.ok(open());assert.match(ov.textContent,/YOUR TRADE — after 2 losses in a row/);shut();
  await post(b,id++,'💔 Loss');assert.equal(b.MT.lstreak,3);assert.ok(b.MT.armed,'streak 3 ≥ 2: next signal alerts too');shut();await sig(3);assert.ok(open());shut();
  await post(b,id++,'WIN ✅');assert.equal(b.MT.lstreak,0);await sig(4);assert.ok(!open());await post(b,id++,'💔 Loss');assert.ok(!open());assert.equal(b.MT.armed,null);b.close()});
test('several channels: each has its own loss count; the same message number in two channels; alerts name the channel; edge test compares them',async()=>{const b=boot(),d=b.w.document;await ready(b,{auto:false});
  const Q5=(pair,hhmm,dir)=>`💳 ${pair}\n🔥 M5\n⌛ ${hhmm}:00\n🔽 ${dir}\n💸 Payout: 83.0%`,nowHM=()=>{const x=new Date(Date.now()-8*3600e3);return pad(x.getUTCHours()+5>23?x.getUTCHours()-19:x.getUTCHours()+5)+':'+pad(x.getUTCMinutes())};
  b.w.__H={'-1001':[],'-2002':[]};b.run("client={getDialogs:async()=>[{id:'-1001',title:'Magic Trader Signals. 📊',isChannel:true,entity:'-1001'},{id:'-2002',title:'QUOTEX SIGNALS BOT 5M🤖',isChannel:true,entity:'-2002'}],getMessages:async(e,o)=>(window.__H[e]||[]).filter(m=>!o.offsetId||m.id<o.offsetId).slice(0,o.limit)}");
  d.getElementById('ch').value='Magic Trader Signals, QUOTEX SIGNALS BOT, Nope Channel';d.getElementById('lossn').value='2';d.getElementById('lossn').dispatchEvent(new b.w.Event('change'));
  await b.MT.findChannel();assert.deepEqual(b.MT.CHANS.map(c=>c.id),['-1001','-2002']);assert.match(d.getElementById('chst').textContent,/✅ Magic Trader.*✅ QUOTEX.*not found: Nope Channel/s);
  const ov=d.getElementById('ov'),open=()=>ov.style.display=='flex',shut=()=>clearOv(b),A=(id,msg)=>b.MT.onLive({chatId:'-1001',message:{id,date:now(),message:msg}}),B=(id,msg)=>b.MT.onLive({chatId:'-2002',message:{id,date:now(),message:msg}});
  await A(5,live('EUR/USD'));await B(5,Q5('NZDCHF-OTC',nowHM(),'put'));assert.equal(b.MT.SIGS.length,2,'same message number in both channels: both read');
  await A(6,"❌ Guys. We're continuing the analysis.");await B(6,'💔 Loss');assert.ok(!open(),'1 of 2 in each channel');assert.match(d.getElementById('arm2').textContent,/Magic Trader Signals: 1\/2 · QUOTEX SIGNALS BOT 5M: 1\/2/);
  await A(7,live('GBP/USD','CALL'));await A(8,"❌ Guys. We're continuing the analysis.");
  assert.equal(ov.className,'loss');assert.match(ov.textContent,/Magic Trader Signals\. 📊 just posted 2 losses in a row/);shut();assert.match(d.getElementById('arm1').textContent,/Magic Trader Signals — 2 losses in a row/);
  await B(7,Q5('EURNZD-OTC',nowHM(),'call'));assert.ok(!open(),'B is only at 1 of 2');await A(9,live('USD/CHF'));assert.ok(open());assert.match(ov.textContent,/YOUR TRADE — after 2 losses in a row.*USD\/CHF.*📣 Magic Trader Signals/);shut();
  await B(8,'💔 Loss');assert.equal(ov.className,'loss');assert.match(ov.textContent,/QUOTEX SIGNALS BOT 5M🤖 just posted 2 losses/);shut();
  // edge test over both
  let id=1;const t0=now()-5*86400;['-1001','-2002'].forEach((ch,k)=>{const H=[];for(let i=0;i<30;i++){const t=t0+i*3000,r=i%4==1||i%4==2?'L':'W';H.push({id:id++,date:t,message:k?Q5('NZDCHF-OTC',vt(i),'put'):SIGTXT('EUR/USD',vt(i),'PUT','x','x','x')},{id:id++,date:t+900,message:r=='W'?(k?'WIN ✅¹':'DIRECT WIN ✅'):(k?'💔 Loss':'LOSS ❌')})}b.w.__H[ch]=H.reverse()});
  d.getElementById('edgo').click();assert.ok(await until(()=>/Read 2 channels/.test(d.getElementById('edst').textContent),8000),d.getElementById('edst').textContent);
  const tx=d.getElementById('edres').textContent;assert.match(tx,/All channels together: 15 of 60 won \(25%\) → −\$32\.25/);assert.match(tx,/Magic Trader Signals/);assert.match(tx,/QUOTEX SIGNALS BOT 5M/);
  const rows=[...d.querySelectorAll('#edres table')[0].querySelectorAll('tr')].slice(1);assert.equal(rows.length,3);rows.find(r=>/QUOTEX/.test(r.textContent)).click();assert.match(d.getElementById('edres').textContent,/Signal by signal — QUOTEX/);b.close()});
test('find channels: Telegram search → check readability → add by @username (no joining) → its signals alert',async()=>{const b=boot(),d=b.w.document;await ready(b,{auto:false});
  const Q5=(pair,hhmm,dir)=>`💳 ${pair}\n🔥 M5\n⌛ ${hhmm}:00\n🔽 ${dir}\n💸 Payout: 83.0%`;let id=1;const H=[];for(let i=0;i<20;i++){const t=now()-86400+i*3000;H.push({id:id++,date:t,message:Q5('NZDCHF-OTC',vt(i),'put')},{id:id++,date:t+900,message:i%3?'WIN ✅':'💔 Loss'})}
  b.w.__QX=H.reverse();assert.equal(b.MT.uname('@qx5m'),'qx5m');assert.equal(b.MT.uname('https://t.me/qx5m'),'qx5m');assert.equal(b.MT.uname('Magic Trader Signals'),null);
  b.run(`client={invoke:async q=>({chats:[{className:'Channel',id:777,title:'QX 5M SIGNALS',username:'qx5m',participantsCount:1234},{className:'Channel',id:778,title:'private one'},{className:'Channel',id:779,title:'Chatty group',username:'chat1',megagroup:true}],users:[{className:'User',bot:true,id:55,firstName:'QX Signal Bot',username:'qxsigbot'},{className:'User',id:56,firstName:'Person',username:'someone'}]}),
    getEntity:async u=>u=='qx5m'?{className:'Channel',id:777,title:'QX 5M SIGNALS',username:'qx5m'}:(()=>{throw new Error('USERNAME_NOT_OCCUPIED')})(),
    getMessages:async(e,o)=>e&&e.username=='qx5m'?window.__QX.filter(m=>!o.offsetId||m.id<o.offsetId).slice(0,o.limit):[],getDialogs:async()=>[{id:'-1001',title:'Magic Trader Signals. 📊',isChannel:true,entity:{}}]}`);
  await b.MT.fcSearch();const FC=b.MT.FC;assert.deepEqual(FC.map(x=>x.username),['qx5m','chat1','qxsigbot'],'only public channels/groups and bots: '+JSON.stringify(FC.map(x=>x.username))+' '+d.getElementById('fcst').textContent);assert.match(d.getElementById('fcres').textContent,/QX 5M SIGNALS.*1,234 members/);
  await b.MT.fcCheck(FC[0]);assert.match(FC[0].chk,/^✅ readable: 20 signals, 13 wins, 7 losses/);await b.MT.fcCheck(FC[2]);assert.match(FC[2].chk,/^❌ no posts readable/);
  d.getElementById('ch').value='Magic Trader Signals';b.MT.fcAdd(FC[0]);await until(()=>b.MT.CHANS.length==2,4000);assert.equal(d.getElementById('ch').value,'Magic Trader Signals, @qx5m');assert.equal(b.MT.CHANS[1].id,'-100777');
  assert.match(d.getElementById('fcres').textContent,/✓ In your list/);
  d.getElementById('ch').value='@nobody_here, @qx5m';await b.MT.findChannel();assert.match(d.getElementById('chst').textContent,/✅ QX 5M SIGNALS[\s\S]*not found: @nobody_here/);
  const x=new Date(Date.now()-8*3600e3);await b.MT.onLive({chatId:'-100777',message:{id:999,date:now(),message:'💔 Loss'}});assert.equal(d.getElementById('ov').className,'loss');b.close()});
test('each channel\'s gale count comes from its own WIN posts: only ✅¹ → 1 gale (loss = 3× stake), never marked → no gale',async()=>{const b=boot();const MT=b.MT;
  const Q5=(hhmm)=>`💳 NZDCHF-OTC\n🔥 M5\n⌛ ${hhmm}:00\n🔽 put`,mk=(res)=>{let id=1;const H=[];res.forEach((r,i)=>{const t=1.8e9+i*1500;H.push({id:id++,t,text:Q5(vt(i))},{id:id++,t:t+1200,text:r})});return H};
  const A1=MT.edge(mk(['WIN ✅','💔 Loss','WIN ✅¹','💔 Loss','💔 Loss','WIN ✅'])),A0=MT.edge(mk(['WIN ✅','💔 Loss','WIN ✅','💔 Loss','💔 Loss','WIN ✅']));
  A1.title='One Gale Bot';A1.chId='-1';A0.title='Plain Bot';A0.chId='-2';b.LS.mt_edges=JSON.stringify([A1,A0]);b.LS.mt_edge=JSON.stringify(A1);const b2=boot(b.LS),d=b2.w.document;b.close();await ready(b2,{auto:false});
  const tx=d.getElementById('edres').textContent;
  // no gale: Plain 3 won 3 lost → −0.45 · One Gale: the ✅¹ win is a loss → 2 won 4 lost → −2.30
  assert.match(tx,/Plain Bot63350%−\$0\.45/);assert.match(tx,/One Gale Bot624 \(1 gale\)33\.3%−\$2\.30/);b2.close()});
test('QUOTEX AO VIVO and @Secret_Quotex_Bot formats: OTCq pairs, RESULT boxes with "WIN 1 MTG"/"LOSS 1 MTG", a chart picture right after the signal is not a win',async()=>{const b=boot(),d=b.w.document,MT=b.MT;
  const AO=(pair,hhmm,dir)=>`QUOTEX AO VIVO\n💳 ${pair}\n🔥 M1\n⌛ ${hhmm}:00\n🔼 ${dir}\n\n↳Main Channel @unstoppable_trader\n1MTG BOT @quotex0o  @binollaofficiall\n@pocketoption0o\n↳https://broker-qx.pro/sign-up/?lid=468148`;
  const SQ=(pair,hhmm,dir)=>`@Secret_Quotex_Bot\n╭━━━━━━━ ◥◆◤ ━━━━━━━╮\n┃ 📊 PAIR      ➔ ${pair}\n┃ 🕐 TIME      ➔ ${hhmm}\n┃ ⏳ EXPIRY    ➔ M1\n┃ 🟢 DIRECTION ➔ ${dir}\n┃ 🎯 PRICE     ➔ 1.27809\n╰━━━━━━━ ◢◆◣ ━━━━━━━╯\n\n------ Trade Summary ------\n✅ Success Rate : 64.29%\n❌ Loss Rate : 35.71%\n---------------------------\n↳\n✅ Signal Sent Successfully`;
  const RES=(pair,hhmm,w)=>`========== RESULT ==========\n╭━━━━ ◥◆◤ ━━━━╮\n┃ 🐯 ${pair} | 🕐 ${hhmm}\n╰━━━━ ◢◆◣ ━━━━╯\n• ${w=='WIN'?'✅✅✅':'❌❌❌'} ${w} 1 MTG ${w=='WIN'?'✅✅✅':'❌❌❌'}\n🔵 Telegram Click Here\n✅ Result Sent Successfully`;
  assert.deepEqual(MT.parseSig(AO('USDCHF-OTCq','07:18','PUT')),{type:'signal',pair:'USD/CHF',otc:true,side:'SELL',word:'PUT',hh:7,mm:18,len:1,gales:0});
  assert.deepEqual(MT.parseSig(SQ('GBPUSD-OTCq','22:33','CALL')),{type:'signal',pair:'GBP/USD',otc:true,side:'BUY',word:'CALL',hh:22,mm:33,len:1,gales:0});
  assert.equal(MT.parseSig(RES('GBPUSD-OTCq','22:33','WIN')).type,undefined,'a RESULT box is not a signal');
  assert.deepEqual(MT.resultPost(RES('GBPUSD-OTCq','22:33','WIN')),{res:'win',gale:1,text:'WIN ✅1'});assert.deepEqual(MT.resultPost(RES('GBPUSD-OTCq','23:00','LOSS')),{res:'loss',text:'LOSS 1 MTG ❌'});
  assert.equal(MT.lvl({res:'win',how:'WIN ✅1'}),'g1');assert.equal(MT.resultPost(SQ('GBPUSD-OTCq','22:33','CALL')),null,'"Loss Rate" in a signal is not a loss');
  // edge: signal, chart picture 20 s later (not a win), result box
  let id=1;const H=[],t0=1.8e9;['WIN','LOSS','LOSS','LOSS','WIN','WIN'].forEach((w,i)=>{const t=t0+i*1800;H.push({id:id++,t,text:SQ('GBPUSD-OTCq',vt(i),'CALL')},{id:id++,t:t+20,text:'',pic:true},{id:id++,t:t+150,text:RES('GBPUSD-OTCq',vt(i),w)})});
  const A=MT.edge(H);assert.equal(A.posted.seq,'WLLLWW');assert.deepEqual(A.lvS[3],{d:0,g1:1,g2:0,g:0,u:0,L:0,q:0},'after 3 losses: won on 1 MTG');
  // live: the chart must not reset the loss count
  await ready(b,{auto:false});d.getElementById('lossn').value='2';const sig=async(i,w)=>{const x=new Date(Date.now());await post(b,id++,live('GBP/USD','CALL'),now()-200+i);await b.MT.onLive({chatId:'-1001',message:{id:id++,date:now(),message:'',photo:{}}})};
  await sig(0);await post(b,id++,RES('GBPUSD-OTCq','22:33','LOSS'));assert.equal(MT.lstreak,1);await post(b,id++,live('EUR/USD','PUT'),now()-30);await b.MT.onLive({chatId:'-1001',message:{id:id++,date:now(),message:'',photo:{}}});
  assert.equal(MT.lstreak,1,'chart right after the signal did not reset the count');await post(b,id++,RES('EURUSD-OTCq','22:40','LOSS'));assert.equal(MT.lstreak,2);assert.equal(d.getElementById('ov').className,'loss');b.close()});
test('edge test: each hour (your time) — no-gale results by the hour the signal was posted, all channels or one',async()=>{const b=boot();const MT=b.MT;
  const Q=(i)=>`💳 NZDCHF-OTC\n🔥 M1\n⌛ ${vt(i)}:00\n🔽 put`,base=Math.floor(1.8e9/3600)*3600;
  const mk=R=>{let id=1;const H=[];R.forEach(([hOff,r],i)=>{const t=base+hOff*3600+i*120;H.push({id:id++,t,text:Q(i)},{id:id++,t:t+60,text:r})});return H};
  const A=MT.edge(mk([[0,'WIN ✅'],[0,'WIN ✅'],[0,'WIN ✅¹'],[1,'💔 Loss'],[1,'WIN ✅']])),B=MT.edge(mk([[0,'💔 Loss'],[1,'WIN ✅']]));
  const h0=new Date(base*1000).getHours(),h1=(h0+1)%24;assert.equal(A.ngh[h0],'WWG');assert.equal(A.ngh[h1],'LW');
  A.title='Chan A';A.chId='-1';B.title='Chan B';B.chId='-2';b.LS.mt_edges=JSON.stringify([A,B]);b.LS.mt_edge=JSON.stringify(A);const b2=boot(b.LS),d=b2.w.document;b.close();await ready(b2,{auto:false});
  const p=n=>String(n).padStart(2,'0'),tx=()=>d.getElementById('edres').textContent;assert.match(tx(),/Each hour \(your time\)/);
  // all channels: hour 0 → W W G L = 2 won 2 lost 50% → +1.70−2 = −0.30 · hour 1 → L W W = 2 won 1 lost
  assert.ok(tx().includes(p(h0)+':00–'+p(h1)+':00'+'42250% (few)−$0.30'),tx());assert.ok(tx().includes(p(h1)+':00–'+p((h1+1)%24)+':00'+'32166.7% (few)+$0.70'));
  const sel=[...d.querySelectorAll('#edres select')][0];sel.value='-2';sel.dispatchEvent(new b2.w.Event('change'));assert.ok(tx().includes(p(h0)+':00–'+p(h1)+':00'+'1010% (few)−$1.00'),'only Chan B');
  assert.match(b2.run('ngText()'),/BY HOUR \(your time, all channels, no gale\):/);b2.close()});
test('indicator check (live): the real pair\'s 1-min candles from Deriv vote on each signal; the result is logged against the WIN/LOSS post',async()=>{const b=boot(),d=b.w.document,D=b.D;await ready(b,{auto:false,mode:'all'});
  assert.equal(d.getElementById('vmode').value,'show','default: show the check');D.trend.frxUSDCHF=1;
  await post(b,1,live('USD/CHF','CALL'));const s=b.MT.SIGS[0];assert.ok(await until(()=>s.v,3000),'checked');assert.ok(s.v.m>0,'uptrend agrees with CALL: '+JSON.stringify(s.v));
  assert.ok(D.hist.some(m=>m.ticks_history=='frxUSDCHF'&&m.style=='candles'&&m.granularity==60),'asked Deriv for 1-min candles');assert.ok(s.lines.some(l=>/✅ Indicators \(real USD\/CHF/.test(l.txt)),'shown on the signal');
  await post(b,2,'WIN ✅');assert.equal(b.run('VLOG.length'),1);assert.equal(b.run('VLOG[0].w'),1);assert.equal(b.run('VLOG[0].pass'),1);
  await post(b,3,live('USD/CHF','PUT'));const s2=b.MT.SIGS[0];assert.ok(await until(()=>s2.v,3000));assert.equal(s2.v.m,-s.v.m,'PUT in an uptrend: same votes, against');
  await post(b,4,'WIN ✅¹');assert.equal(b.run('VLOG[0].w'),0,'a gale win is a loss with no gale');assert.equal(b.run('VLOG[0].pass'),0);
  D.noPrice.push('frxEURUSD');await post(b,5,live('EUR/USD','CALL'));const s3=b.MT.SIGS[0];assert.ok(await until(()=>s3.v,3000));assert.ok(s3.v.nodata,'no price → no data, not a pass');b.close()});
test('indicator check "only alert / trade when it agrees": the alert waits for the check and is dropped when the indicators disagree',async()=>{const b=boot(),d=b.w.document,D=b.D;await ready(b,{auto:false,mode:'all'});
  d.getElementById('vmode').value='only';D.trend.frxUSDCHF=-1;const ov=d.getElementById('ov');
  await post(b,1,live('USD/CHF','CALL'));const s=b.MT.SIGS[0];assert.notEqual(ov.style.display,'flex','no alert before the check');assert.ok(await until(()=>s.v,3000));await new Promise(r=>setTimeout(r,50));
  assert.ok(s.v.m<0);assert.notEqual(ov.style.display,'flex','downtrend: CALL not alerted');assert.ok(s.lines.some(l=>/🔕 No alert/.test(l.txt)));
  await post(b,2,live('USD/CHF','PUT'));const s2=b.MT.SIGS[0];assert.ok(await until(()=>ov.style.display=='flex',3000),'PUT in a downtrend: alerted');assert.match(ov.textContent,/✅ Indicators: PUT: \d+ indicators agree/);
  assert.match(b.run("blockMsg(SIGS[1],0)"),/indicators did not confirm/);b.close()});
test('indicator check on past signals: Deriv candles before each signal, results by score, real-market and OTC apart, your setting vs all',async()=>{const b=boot(),D=b.D;const MT=b.MT;
  const Q=(pair,i,dir)=>`💳 ${pair}\n🔥 M1\n⌛ ${vt(i)}:00\n${dir=='call'?'🔼':'🔽'} ${dir}`,t0=Math.floor(Date.now()/1000)-3*86400;let id=1;const H=[];
  // USD/CHF rises: CALLs win, PUTs lose · EUR/JPY OTC: random-ish
  for(let i=0;i<40;i++){const t=t0+i*1800,call=i%2==0;H.push({id:id++,t,text:Q('USDCHF',i,call?'call':'put')},{id:id++,t:t+90,text:call?'WIN ✅':'💔 Loss'});H.push({id:id++,t:t+600,text:Q('EURJPY-OTC',i,'call')},{id:id++,t:t+690,text:i%3?'WIN ✅':'💔 Loss'})}
  D.trend.frxUSDCHF=1;D.trend.frxEURJPY=-1;const A=MT.edge(H);assert.equal(A.sg.length,80);A.title='QUOTEX SIGNALS BOT 1M';A.chId='-7';
  b.LS.mt_edges=JSON.stringify([A]);b.LS.mt_edge=JSON.stringify(A);const b2=boot(b.LS),d=b2.w.document;b.close();b2.w.__D.trend.frxUSDCHF=1;b2.w.__D.trend.frxEURJPY=-1;await ready(b2,{auto:false});
  const go=[...d.querySelectorAll('#edres button')].find(x=>/Test on past signals/.test(x.textContent));assert.ok(go);go.click();
  assert.ok(await until(()=>/Real-market signals/.test(d.getElementById('edres').textContent),8000),d.getElementById('edres').textContent.slice(-300));
  const E=JSON.parse(b2.LS.mt_edges)[0].vbt;assert.equal(E.real.all.n,40);assert.equal(E.otc.all.n,40);
  const sc=g=>g.s.reduce((a,o,i)=>a+(i-10)*o.n,0);assert.ok(E.real.s.slice(13).reduce((a,o)=>a+o.n,0)==20,'the 20 CALLs score +3 or more');assert.equal(E.real.s.slice(13).reduce((a,o)=>a+o.W,0),20,'…and all won');
  const tx=d.getElementById('edres').textContent;assert.match(tx,/✅ Your setting: score 3\+20200100%/);assert.match(tx,/OTC signals/);assert.match(tx,/With your setting: 20 of 20 won \(100%\) vs 50% for all 40 signals with price data → the check helps/);
  assert.match(b2.run('ngText()'),/INDICATOR CHECK ON PAST SIGNALS — QUOTEX SIGNALS BOT 1M/);
  assert.ok(b2.w.__D.hist.every(m=>m.granularity==60&&m.count==5000&&typeof m.end=='number'),'history: 5000-candle pages before each signal');b2.close()});
(async()=>{for(const [n,f] of T){try{await f();pass++;console.log('✔',n)}catch(e){fail++;console.log('✘',n,'\n   ',e&&e.stack||e)}}console.log(`\n${pass} passed, ${fail} failed`);process.exit(fail?1:0)})();
