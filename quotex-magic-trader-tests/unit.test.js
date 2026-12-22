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
async function ready(b,o){o=o||{};const d=b.w.document;d.getElementById('pat').value='tok';d.getElementById('appid').value='1';d.getElementById('late').value='90';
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
  await post(b,2,live('GBP/USD','CALL'));await until(()=>opened(b).length==4,8000);b.D.settle(opened(b)[3].cid,true);await until(()=>S(b,2).status=='won');await tick(200);assert.equal(opened(b).length,4);b.close()});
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
  const b2=boot(b.LS),d2=b2.w.document;assert.equal(d2.getElementById('stake').value,'2');assert.equal(d2.getElementById('gales').value,'1');assert.equal(d2.getElementById('tz').value,'8');assert.equal(d2.getElementById('ch').value,'Magic Trader Signals');
  assert.ok(Object.keys(b.LS).every(k=>k.startsWith('mt_')));b2.close()});
test('defaults: demo account, $1 stake, 2 gales ×2, real-account box off',async()=>{const b=boot(),d=b.w.document;await ready(b);
  assert.equal(d.getElementById('acc').value,'VRTC1');assert.equal(d.getElementById('stake').value,'1');assert.equal(d.getElementById('gales').value,'2');assert.equal(d.getElementById('gmult').value,'2');assert.equal(d.getElementById('realok').checked,false);
  b.MT.paintSB();assert.match(d.getElementById('sb3').textContent,/Stake \$1 → gales \$2 → \$4 · worst chain −\$7/);b.close()});
(async()=>{for(const [n,f] of T){try{await f();pass++;console.log('✔',n)}catch(e){fail++;console.log('✘',n,'\n   ',e&&e.stack||e)}}console.log(`\n${pass} passed, ${fail} failed`);process.exit(fail?1:0)})();
