const {boot}=require('./harness');
const assert=require('assert');
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
let pass=0,fail=0;const T=[];const test=(n,f)=>T.push([n,f]);
const near=(a,b,e,m)=>assert.ok(Math.abs(a-b)<=e,(m||'')+' expected '+b+' got '+a);
const now=()=>Math.floor(Date.now()/1000);
const S=(credit,side,entry,t,o)=>Object.assign({credit,ch:credit,name:'ch'+credit,side,entry,sl:side=='BUY'?entry-5:entry+5,tps:side=='BUY'?[entry+5,entry+10]:[entry-5,entry-10],t,fp:'msg '+credit+' '+entry},o||{});
const C=(o)=>Object.assign({X:3,Y:30,minCh:2,minScore:1.1,cc:{T:false,E:false,R:false,S:false,dist:2,mode:'block'}},o||{});

function withBot(seed){const b=boot(seed);b.trades=[];b.w.trade=async(p,name,manual,ref)=>{b.trades.push({p,name,manual});if(ref)b.run('setRef')(ref,'Deriv: ✅ '+p.side+' OPEN #'+(1000+b.trades.length));};return b}
function setMode(b,on){b.w.document.getElementById('cmode').checked=on}

/* ---- grouping ---- */
test('setup grouping: same side, entries within X, within Y minutes -> one setup',()=>{const b=boot();const t=1e9;
  const L=b.GX.groupSignals([S('A','BUY',2650,t),S('B','BUY',2651.5,t+300),S('C','BUY',2652,t+600)],3,30);
  assert.equal(L.length,1);assert.equal(L[0].sigs.length,3);b.close()});
test('entries further than X apart or later than Y minutes form a new setup',()=>{const b=boot();const t=1e9;
  const L=b.GX.groupSignals([S('A','BUY',2650,t),S('B','BUY',2656,t+60),S('C','BUY',2650,t+31*60)],3,30);
  assert.equal(L.length,3);b.close()});
test('opposite sides never group',()=>{const b=boot();const t=1e9;
  const L=b.GX.groupSignals([S('A','BUY',2650,t),S('B','SELL',2650,t+10)],3,30);
  assert.equal(L.length,2);assert.deepEqual(L.map(s=>s.side).sort(),['BUY','SELL']);b.close()});

/* ---- distinct channel counting ---- */
test('repeated posts by the same channel count once',()=>{const b=boot();const t=1e9;
  const s={sigs:[S('A','BUY',2650,t),S('A','BUY',2650.5,t+60,{fp:'other'}),S('B','BUY',2651,t+120)]};
  assert.equal(b.GX.distinct(s).length,2);b.close()});
test('forwarded posts are credited to the original channel and count once',()=>{const b=boot();
  const cr=b.GX.creditOf({fwdFrom:{fromId:{channelId:'777'}}},'-100555');
  assert.deepEqual([cr.id,cr.fwd],['-100777',true]);
  assert.equal(b.GX.creditOf({},'-100555').id,'-100555');
  assert.equal(b.GX.creditOf({fwdFrom:{fromName:'Hidden Guy'}},'-100555').id,'name:Hidden Guy');
  const t=1e9,s={sigs:[S('-100777','BUY',2650,t),S('-100777','BUY',2650,t+30,{ch:'-100555',fp:'x'}),S('-100777','BUY',2650,t+40,{ch:'-100999',fp:'y'})]};
  assert.equal(b.GX.distinct(s).length,1);b.close()});
test('copied posts (identical text from another channel) count once',()=>{const b=boot();const t=1e9;
  const s={sigs:[S('A','BUY',2650,t,{fp:'gold buy 2650 sl 2645 tp 2655'}),S('B','BUY',2650,t+60,{fp:'gold buy 2650 sl 2645 tp 2655'}),S('C','BUY',2651,t+90)]};
  const d=b.GX.distinct(s);assert.equal(d.length,2);assert.deepEqual(d.map(x=>x.credit),['A','C']);b.close()});

/* ---- weights ---- */
test('weights and shrinkage toward 50%',()=>{const b=boot();
  near(b.GX.shrink(0,0),0.5,1e-12);near(b.GX.shrink(10,0),0.75,1e-12);near(b.GX.shrink(1,0),6/11,1e-12);near(b.GX.shrink(30,10),35/50,1e-12);
  b.GX.setScan({A:{status:'ok',w:10,l:0},B:{status:'not enough history',w:0,l:0},C:{status:'ok',w:2,l:8}});
  near(b.GX.weightOf('A'),0.75,1e-12);near(b.GX.weightOf('B'),0.5,1e-12);near(b.GX.weightOf('Z'),0.5,1e-12);near(b.GX.weightOf('C'),7/20,1e-12);
  assert.ok(JSON.parse(b.LS.g_chscan).A);
  const t=1e9,sc=b.GX.scoreOf({sigs:[S('A','BUY',2650,t),S('Z','BUY',2650,t+1)]});near(sc.score,1.25,1e-12);assert.equal(sc.n,2);b.close()});

/* ---- trade rule ---- */
test('trade rule: distinct >= MIN_CH and score >= MIN_SCORE',()=>{const b=boot();const c=C();
  assert.equal(b.GX.rule(2,1.1,c),true);assert.equal(b.GX.rule(2,1.0,c),false);assert.equal(b.GX.rule(1,5,c),false);assert.equal(b.GX.rule(3,1.5,c),true);b.close()});
test('merge: median entry, tightest valid SL, median TP list',()=>{const b=boot();const t=1e9;
  const m=b.GX.mergeSetup({side:'BUY',sigs:[S('A','BUY',2650,t,{sl:2640,tps:[2655,2660,2665]}),S('B','BUY',2652,t+1,{sl:2646,tps:[2657,2662]}),S('C','BUY',2651,t+2,{sl:2655,tps:[2656,2661,2670]})]});
  assert.equal(m.entry,2651);assert.equal(m.sl,2646);assert.deepEqual(m.tps,[2656,2661,2667.5]);
  const s=b.GX.mergeSetup({side:'SELL',sigs:[S('A','SELL',2650,t,{sl:2660}),S('B','SELL',2651,t+1,{sl:2655})]});assert.equal(s.sl,2655);b.close()});

/* ---- evaluate (live path, trade() mocked) ---- */
function live(b,credit,entry,ago,o){const t=now()-ago;const s=b.GX.addToSetups(b.GX.SET,S(credit,'BUY',entry,t,o),3,30);return s}
test('consensus: 2 unscanned channels (score 1.0) wait; a good track record makes it trade once',async()=>{const b=withBot();setMode(b,true);
  let s=live(b,'A',2650,120);await b.GX.evaluate(s,null);assert.equal(s.st,'waiting');
  s=live(b,'B',2651,60);await b.GX.evaluate(s,null);assert.equal(b.trades.length,0,'score 1.0 < 1.1');assert.equal(s.st,'waiting');
  b.GX.setScan({A:{status:'ok',w:10,l:0}});s=live(b,'B',2651,30,{fp:'again'});await b.GX.evaluate(s,null);
  assert.equal(b.trades.length,1);assert.equal(s.st,'TRADED');assert.equal(b.trades[0].p.entry,2650.5);assert.equal(b.trades[0].manual,0);b.close()});
test('same setup is never traded twice (more channels joining later do not re-trade)',async()=>{const b=withBot();setMode(b,true);b.GX.setScan({A:{status:'ok',w:20,l:0},B:{status:'ok',w:20,l:0}});
  let s=live(b,'A',2650,100);s=live(b,'B',2650.5,90);await b.GX.evaluate(s,null);assert.equal(b.trades.length,1);
  const s2=live(b,'C',2651,10);assert.equal(s2,s,'joins the same setup');await b.GX.evaluate(s2,null);await b.GX.dup(s2);assert.equal(b.trades.length,1);
  assert.equal(b.GX.SET.length,1);b.close()});
test('stale setup (older than Y minutes) is skipped',async()=>{const b=withBot();setMode(b,true);b.GX.setScan({A:{status:'ok',w:20,l:0},B:{status:'ok',w:20,l:0}});
  const t=now()-40*60;const s=b.GX.addToSetups(b.GX.SET,S('A','BUY',2650,t),3,30);b.GX.addToSetups(b.GX.SET,S('B','BUY',2650,t+60),3,30);
  await b.GX.evaluate(s,null);assert.equal(b.trades.length,0);assert.equal(s.st,'skipped');assert.match(s.why,/min old/);b.close()});
test('consensus OFF: route() calls trade() immediately with the original signal (behaves as before)',()=>{const b=withBot();setMode(b,false);
  const p={side:'BUY',entry:'2650',sl:'2645',tps:['2655'],age:3},ref={msg:'',el:null,el2:null};b.GX.route(p,'Chan',ref,null);
  assert.equal(b.trades.length,1,'synchronous');assert.strictEqual(b.trades[0].p,p);b.close()});
test('consensus ON: a single-channel signal is alerted but not auto-traded',async()=>{const b=withBot();setMode(b,true);
  const s=live(b,'A',2650,5),ref={msg:'',el:null,el2:null};b.GX.route({side:'BUY',entry:'2650',sl:'2645',tps:['2655']},'Chan',ref,s);await sleep(5);
  assert.equal(b.trades.length,0);assert.match(ref.msg,/Consensus mode: not traded alone/);b.close()});
test('consensus trade goes through the real trade(): daily-limit and kill-switch skips are respected',async()=>{
  for(const [seed,re] of [[{g_limhit:new Date().toISOString().slice(0,10)},/daily limit/],[{g_kill:'1'},/kill switch/]]){
    const b=boot(seed);setMode(b,true);const o=b.w.document.createElement('option');o.value='DEMO1';o.dataset.type='demo';b.w.document.getElementById('acc').appendChild(o);
    b.GX.setScan({A:{status:'ok',w:20,l:0},B:{status:'ok',w:20,l:0}});live(b,'A',2650,60);const s=live(b,'B',2650,30);await b.GX.evaluate(s,null);
    assert.equal(s.st,'skipped');assert.match(s.why,re);assert.equal(b.fetches.length,0,'no order sent');b.close()}});
test('record(): signals from the live handler land in the rolling list and in a setup',()=>{const b=boot();setMode(b,true);
  const s=b.GX.record({date:now(),fwdFrom:null},'Chan A',{side:'BUY',entry:'2650',sl:'2645',tps:['2655']},'-1001:55','GOLD BUY 2650 SL 2645 TP 2655');
  assert.ok(s);assert.equal(s.sigs[0].credit,'-1001');assert.equal(JSON.parse(b.LS.g_pool).length,1);
  const s2=b.GX.record({date:now(),fwdFrom:{fromId:{channelId:'1'}}},'Chan B',{side:'BUY',entry:'2650',sl:'2645',tps:['2655']},'-1002:9','fwd text');
  assert.equal(s2,s);assert.equal(b.GX.scoreOf(s).n,1,'forward of A counts once');b.close()});

/* ---- new channel detection ---- */
test('new-channel detection: first run seeds g_seen silently, later new ids are queued with an alert',()=>{const b=boot();const D=(id,title,isChannel)=>({id,title,isChannel,entity:{id}});
  let f=b.GX.onDialogs([D('-1001','One',true),D('-1002','Two',true)]);assert.deepEqual(f,[]);assert.deepEqual(JSON.parse(b.LS.g_seen).sort(),['-1001','-1002']);
  assert.equal(b.GX.Q.length,2,'unscanned channels queued on startup');
  f=b.GX.onDialogs([D('-1001','One',true),D('-1002','Two',true),D('-1003','Three',true),{id:'42',title:'Bob',isUser:true,entity:{}}]);
  assert.deepEqual(f,['-1003'],'private chat ignored with Channels only');assert.ok(b.GX.Q[0].id=='-1003'&&b.GX.Q[0].alert);
  assert.deepEqual(b.GX.detectNew(['-1001','-1009'],b.GX.seen),['-1009']);
  f=b.GX.onDialogs([D('-1003','Three',true)]);assert.deepEqual(f,[]);b.close()});
test('new-channel detection survives reload (g_seen persisted)',()=>{const b=boot({g_seen:JSON.stringify(['-1001'])});
  const f=b.GX.onDialogs([{id:'-1001',title:'One',isChannel:true,entity:{}},{id:'-1005',title:'Five',isChannel:true,entity:{}}]);assert.deepEqual(f,['-1005']);b.close()});

/* ---- indicators against known values ---- */
test('EMA known values',()=>{const b=boot();near(b.GX.ema([1,2,3,4,5,6,7,8,9,10],3),9,1e-12);near(b.GX.ema([5,5,5,5,5],3),5,1e-12);
  near(b.GX.ema([2,4,6,8,10],2),9,1e-12);/* seed 3, k=2/3: 6*2/3+3/3=5, 8*2/3+5/3=7, 10*2/3+7/3=9 */assert.equal(b.GX.ema([1,2],3),null);b.close()});
test('RSI(14) matches the classic Wilder/StockCharts example (70.53, 66.32)',()=>{const b=boot();
  const c=[44.34,44.09,44.15,43.61,44.33,44.83,45.10,45.42,45.84,46.08,45.89,46.03,45.61,46.28,46.28];
  /* hand calc: 14 changes, gains 3.34, losses 1.40 -> avgG .238571, avgL .1 -> RSI 70.464; next change -0.28 -> 66.249. StockCharts publishes 70.53 / 66.32 from rounded intermediates */const g=3.34/14,l=1.40/14;near(b.GX.rsi(c,14),100-100/(1+g/l),1e-9);const g2=g*13/14,l2=(l*13+0.28)/14;near(b.GX.rsi(c.concat([46.00]),14),100-100/(1+g2/l2),1e-9);near(b.GX.rsi(c,14),70.53,0.1);near(b.GX.rsi(c.concat([46.00]),14),66.32,0.1);
  near(b.GX.rsi([1,2,3,4,5,6,7,8,9,10,11,12,13,14,15],14),100,1e-9);assert.equal(b.GX.rsi([1,2,3],14),null);b.close()});
test('ATR (Wilder) known values',()=>{const b=boot();
  const bars=[{high:10,low:10,close:10},{high:12,low:10,close:11},{high:14,low:11,close:13},{high:13.5,low:12.5,close:13},{high:13,low:9,close:10}];
  near(b.GX.atr(bars,3),(2*2+4)/3,1e-12);/* TR = 2,3,1,4 */
  const flat=Array.from({length:30},()=>({high:11,low:9,close:10}));near(b.GX.atr(flat,14),2,1e-12);b.close()});

/* ---- chart checks ---- */
const up=(n,start,step)=>Array.from({length:n},(_,i)=>{const c=start+i*step;return{epoch:i*60,open:c-step/2,high:c+0.5,low:c-0.5,close:c}});
test('chart checks: trend, entry, room, RSI pass/fail with numbers',()=>{const b=boot();const cc={T:true,E:true,R:true,S:true,dist:2,maxAge:1800};
  const d={m5:up(80,2600,1),m1:up(40,2660,0.2),price:2680,priceAge:5};
  let r=b.GX.chartChecks({side:'BUY',entry:2679,sl:2670,tps:[2681],age:60},d,cc);
  const byK=k=>r.list.find(x=>x.k==k);assert.equal(byK('T').pass,true);assert.equal(byK('E').pass,true);assert.equal(byK('R').pass,true);assert.equal(byK('S').pass,false,'RSI 100 on a straight up move');
  assert.match(byK('T').txt,/EMA20 .* EMA50/);assert.match(byK('S').txt,/RSI 100/);
  r=b.GX.chartChecks({side:'SELL',entry:2690,sl:2700.2,tps:[2600],age:60},d,cc);
  assert.equal(r.list.find(x=>x.k=='T').pass,false);assert.equal(r.list.find(x=>x.k=='E').pass,false);assert.equal(r.list.find(x=>x.k=='R').pass,false,'TP1 > 3x ATR');assert.equal(r.list.find(x=>x.k=='S').pass,true);
  r=b.GX.chartChecks({side:'BUY',entry:2680,sl:2679.9,tps:[2681],age:4000},d,cc);assert.equal(r.list.find(x=>x.k=='R').pass,false,'SL < ATR');assert.match(r.list.find(x=>x.k=='E').txt,/stale/);
  r=b.GX.chartChecks({side:'BUY',entry:2680,sl:2670,tps:[2681]},{m1:[],m5:[],price:null,priceAge:null},cc);assert.equal(r.fails,4,'missing data fails safe');
  r=b.GX.chartChecks({side:'BUY',entry:2680},d,{T:false,E:false,R:false,S:false});assert.equal(r.list.length,0);b.close()});
test('chart-check modes: block vs lower score by 0.25 per failed check',()=>{const b=boot();const res={list:[{pass:false},{pass:true},{pass:false}],fails:2};
  assert.deepEqual(b.GX.applyChart(1.5,res,'block'),{block:true,score:1.5});assert.deepEqual(b.GX.applyChart(1.5,res,'penalty'),{block:false,score:1.0});
  assert.deepEqual(b.GX.applyChart(1.5,{list:[],fails:0},'block'),{block:false,score:1.5});b.close()});
test('chart check in evaluate(): block mode stops the setup; penalty mode trades only if the score stays high enough',async()=>{
  const prep=(mode,wA)=>{const b=withBot();setMode(b,true);const d=b.w.document;d.getElementById('ccT').checked=true;d.getElementById('ccMode').value=mode;
    b.GX.CCL.m5=up(80,2600,-1).map(x=>x);b.GX.CCL.m1=up(40,2650,0);b.GX.CCL.t=Date.now();b.run('px=2650;pxT=Date.now()');
    b.GX.setScan({A:{status:'ok',w:wA,l:0},B:{status:'ok',w:wA,l:0}});live(b,'A',2650,60);return[b,live(b,'B',2650,30)]};
  /* 5m trend is DOWN, signals are BUY -> trend check fails */
  let [b,s]=prep('block',20);await b.GX.evaluate(s,null);assert.equal(b.trades.length,0);assert.equal(s.st,'skipped');assert.match(s.why,/chart check failed: Trend/);assert.match(s.cc,/❌ Trend/);b.close();
  [b,s]=prep('penalty',0);/* score 1.0-0.25 */await b.GX.evaluate(s,null);assert.equal(b.trades.length,0);b.close();
  [b,s]=prep('penalty',20);/* (25/30)*2=1.667-0.25=1.417 >= 1.1 */await b.GX.evaluate(s,null);assert.equal(b.trades.length,1);near(s.score2,2*25/30-0.25,1e-9);b.close()});
test('consensus OFF + chart check in block mode can block a single-channel auto-trade',async()=>{const b=withBot();setMode(b,false);const d=b.w.document;d.getElementById('ccT').checked=true;
  b.GX.CCL.m5=up(80,2600,-1);b.GX.CCL.m1=up(40,2650,0);b.GX.CCL.t=Date.now();b.run('px=2650;pxT=Date.now()');
  const ref={msg:'',el:null,el2:null};b.GX.route({side:'BUY',entry:'2650',sl:'2640',tps:['2660'],age:2},'Chan',ref,null);await sleep(20);
  assert.equal(b.trades.length,0);assert.match(ref.msg,/chart check failed/);b.close()});

/* ---- FloodWait ---- */
test('FloodWait errors are parsed and retried',async()=>{const b=boot();assert.equal(b.GX.floodSecs({message:'A wait of 17 seconds is required (caused by messages.GetHistory)'}),17);
  assert.equal(b.GX.floodSecs({errorMessage:'FLOOD_WAIT_5',message:'x'}),5);assert.equal(b.GX.floodSecs({message:'CHANNEL_PRIVATE'}),null);
  let n=0;const v=await b.GX.tg(async()=>{if(n++<1)throw {errorMessage:'FLOOD_WAIT_0',message:'FLOOD_WAIT_0'};return 'ok'},()=>{});assert.equal(v,'ok');assert.equal(n,2);
  await assert.rejects(b.GX.tg(async()=>{throw new Error('CHANNEL_PRIVATE')},()=>{}));b.close()});

/* ---- backtest engine ---- */
const k0={stake:10,mult:100,slmode:'signal',sla:2,tpa:2,ladder:true,maxtp:5,tgt:1,minsl:0.5,tol:0.5,holdH:24,cr:0};
const bars=(arr,t0)=>arr.map((x,i)=>({epoch:(t0||0)+i*60,open:x[0],high:x[1],low:x[2],close:x[3]}));
test('backtest sim follows the TP ladder (TP1 hit opens trade 2 with stop at entry)',()=>{const b=boot();
  const sig={side:'BUY',entry:2650,sl:2645,tps:[2655,2660]};
  let r=b.GX.simTrade(sig,bars([[2650,2651,2649,2650],[2650,2656,2650,2655],[2655,2661,2654,2660]]),k0);
  assert.equal(r.legs.length,2);assert.deepEqual(r.legs.map(l=>l.res),['W','W']);assert.equal(r.legs[1].stage,2);near(r.legs[0].pl,r2(1000*5/2650),1e-9);
  r=b.GX.simTrade(sig,bars([[2650,2656,2650,2655],[2655,2655.5,2649,2650]]),k0);assert.deepEqual(r.legs.map(l=>l.res),['W','L'],'trade 2 stopped at entry');
  r=b.GX.simTrade(sig,bars([[2650,2651,2644,2645]]),k0);assert.deepEqual(r.legs.map(l=>l.res),['L']);near(r.legs[0].pl,-r2(1000*5/2650),1e-9);
  r=b.GX.simTrade(sig,bars([[2670,2671,2669,2670]]),k0);assert.equal(r.skip,'entry far from market');
  r=b.GX.simTrade(sig,bars([[2650,2656,2650,2655],[2655,2661,2654,2660]]),Object.assign({},k0,{ladder:false}));assert.equal(r.legs.length,1,'ladder off: one trade');b.close()});
function r2(x){return Math.round(x*100)/100}
test('metrics: total, win rate, max drawdown, max loss streak',()=>{const b=boot();
  const m=b.GX.metrics([1,-2,-1,3,-1].map((pl,i)=>({pl,tc:i})));near(m.pl,0,1e-12);assert.equal(m.n,5);near(m.wr,0.4,1e-12);near(m.dd,3,1e-12);assert.equal(m.ms,2);b.close()});
test('runOptions: A trades every channel, C trades a consensus setup once',()=>{const b=boot();const t0=600000;
  const cs=bars(Array.from({length:200},(_,i)=>[2650+i*0.1,2650+i*0.1+0.3,2650+i*0.1-0.3,2650+i*0.1+0.1]),t0);
  const get=(a,z)=>cs.filter(c=>c.epoch>=a&&c.epoch<=z);
  const sigs=[S('A','BUY',2650,t0,{sl:2645,tps:[2655,2660]}),S('B','BUY',2650.2,t0+60,{sl:2645,tps:[2655,2660]}),S('C','SELL',2650,t0+60,{sl:2655,tps:[2645]})];
  const r=b.GX.runOptions(sigs,get,()=>({m1:[],m5:[],price:null}),k0,C(),()=>0.75);
  assert.equal(r.setups,2);assert.equal(r.qualified,1);assert.ok(r.A.n>=3);assert.ok(r.C.n>=1&&r.C.n<r.A.n);assert.equal(r.D.n,r.C.n,'no checks enabled: D = C');
  const r2b=b.GX.runOptions(sigs,get,()=>({m1:[],m5:[],price:null}),k0,C({cc:{T:true,E:false,R:false,S:false,dist:2,mode:'block'}}),()=>0.75);assert.equal(r2b.D.n,0,'trend check without data blocks');b.close()});
test('verdict flags small samples as noise',()=>{const b=boot();const m=(pl,n)=>({pl,n,wr:0.5,pls:Array(n).fill(pl/n)});
  let v=b.GX.verdict([{label:'A',m:m(5,10)},{label:'C',m:m(9,12)}]);assert.match(v,/C did best/);assert.match(v,/Fewer than 30 trades/);
  v=b.GX.verdict([{label:'A',m:m(0,0)}]);assert.match(v,/no option produced/);b.close()});


/* ---- parser: zone / Stop / Target wording (Elite Trading Signals format) ---- */
test('parser reads "Short Zone a-b / Stop / Target 1,2" and keeps old formats unchanged',()=>{const b=boot();const P=m=>b.w.isSignal(m);
  let p=P('Gold Short Zone:3681.6-3691.7\n\nStop: 3697\n\nTarget 1: 3677.5\nTarget 2: 3672\n\nEase in — layer your entries with proper risk management.');
  assert.deepEqual([p.side,p.entry,p.zone,p.sl,p.tps],['SELL','3686.65',[3681.6,3691.7],'3697',['3677.5','3672']]);
  p=P('GOLD SELL 2650 SL 2658 TP 2640');assert.deepEqual([p.side,p.entry,p.sl,p.tps,p.zone],['SELL','2650','2658',['2640'],null]);
  p=P('XAUUSD SELL STOP 2650 TP 2640');assert.equal(p.sl,null,'"SELL STOP 2650" is an order type, not a stop loss');assert.equal(p.entry,'2650');
  p=P('#GOLD BUY Entry zone 2648 - 2652\nStop loss 2640\nTake profit 2660');assert.deepEqual([p.entry,p.sl,p.tps],['2650','2640',['2660']]);
  assert.equal(P('Lets scalping SELL gold slowly high risk\n\n(SCALPING SETUP)'),null);assert.equal(P('GOLD target 1 hit ✅ +50 pips'),null);b.close()});
test('parser reads "SELL XAUUSD 3660" (symbol between side and price) with TP1..TP6 list',()=>{const b=boot();const P=m=>b.w.isSignal(m);
  let p=P('SIGNAL ALERT 💥💥\n\nGOLD SELL 🔻🔻\n\nSELL XAUUSD 3660 📊📊\n\n🧳TP1: 3655\n🧳TP2: 3650\n🧳TP3: 3645\n🧳TP4: 3640\n🧳TP5: 3635\n🧳TP6: OPEN\n⭕️SL: 3670❌');
  assert.deepEqual([p.side,p.entry,p.sl,p.tps],['SELL','3660','3670',['3655','3650','3645','3640','3635']]);
  assert.equal(P('BUY GOLD 2650 SL 2645 TP 2655').entry,'2650');assert.equal(P('BUY #XAUUSD 2650\nSL 2645\nTP 2655').entry,'2650');assert.equal(P('SELL XAU/USD 2650 SL 2655 TP 2645').entry,'2650');
  assert.equal(P('GOLD SELL 3660'),null,'no levels: still ignored');b.close()});
test('chart Entry check passes when the price is inside the signal zone',()=>{const b=boot();
  const r=b.GX.chartChecks({side:'SELL',entry:3686.65,zone:[3681.6,3691.7],sl:3697,tps:[3677.5]},{m1:[],m5:[],price:3682,priceAge:3},{E:true,dist:2,maxAge:90});
  assert.equal(r.list[0].pass,true);assert.match(r.list[0].txt,/zone 3681\.60–3691\.70/);b.close()});
test('the zone post goes from the live handler to a Deriv order (SELL, ladder to TP1)',async()=>{const b=boot();const d=b.w.document;
  const o=d.createElement('option');o.value='DEMO1';o.dataset.type='demo';d.getElementById('acc').appendChild(o);d.getElementById('pat').value='x';
  const text='Gold Short Zone:3681.6-3691.7\n\nStop: 3697\n\nTarget 1: 3677.5\nTarget 2: 3672\n\nEase in — layer your entries with proper risk management.';
  b.run('handle')({id:7,date:Math.floor(Date.now()/1000)-5,message:text},'❗Elite Trading Signals❗',false,'live','-100123:7');
  for(let i=0;i<60&&!b.sockets.some(s=>/trade\.mock/.test(s.url)&&s.sent.length);i++)await sleep(100);
  const q=b.sockets.find(s=>/public/.test(s.url));q&&q.emit({tick:{quote:3684.2}});
  for(let i=0;i<60&&!b.sockets.some(s=>/trade\.mock/.test(s.url)&&s.sent.length);i++)await sleep(100);
  const ws=b.sockets.find(s=>/trade\.mock/.test(s.url));assert.ok(ws,'order socket opened');const pr=ws.sent[0];
  assert.equal(pr.contract_type,'MULTDOWN');assert.ok(pr.limit_order.stop_loss>0&&pr.limit_order.take_profit>0);
  assert.match(d.getElementById('list').textContent,/SELL GOLD.*Entry 3686.65 \(zone 3681.6–3691.7\) · SL 3697 · TP 3677.5, 3672/);b.close()});
test('defaults: multiplier 200, TP ladder off, sounds off (and the sound switch works)',async()=>{const b=boot();const d=b.w.document,g=i=>d.getElementById(i);
  assert.equal(g('mult').value,'200');assert.equal(g('ladder').checked,false);assert.equal(g('sndOn').checked,false);assert.equal(g('rep').checked,false);assert.equal(g('spk').checked,false);
  assert.equal(g('realok').checked,false,'real account still needs the box');assert.ok([...g('acc').options].every(o=>o.dataset.type!='real'));
  b.w.__n=0;b.run('AC={state:"running",currentTime:0,resume(){},destination:{},createOscillator(){window.__n++;return{frequency:{},connect(){},start(){},stop(){}}},createGain(){return{gain:{setValueAtTime(){},exponentialRampToValueAtTime(){}},connect(){}}}}');
  b.run('startSound("BUY");resSound(true)');assert.equal(b.w.__n,0,'silent by default');
  g('sndOn').checked=true;b.run('startSound("BUY");stopSound()');assert.ok(b.w.__n>0,'plays when Alert sounds is ticked');
  g('sndOn').dispatchEvent(new b.w.Event('change'));assert.equal(JSON.parse(b.LS.g_cfg2).sndOn,true,'choice remembered');b.close()});
/* ---- price feed: Deriv account stream, keep-alive, watchdog, fallback ---- */
async function waitFor(f,ms){for(let i=0;i<(ms||3000)/50;i++){if(f())return true;await sleep(50)}return false}
function derivConnected(b){const d=b.w.document,o=d.createElement('option');o.value='DEMO1';o.dataset.type='demo';d.getElementById('acc').appendChild(o);d.getElementById('pat').value='x'}
test('price feed: public before Deriv is connected, your Deriv account stream after',async()=>{const b=boot();
  await waitFor(()=>b.run('pws'));assert.match(b.run('pws').url,/options\/ws\/public/);
  derivConnected(b);b.run('startPrice()');assert.ok(await waitFor(()=>{const w=b.run('pws');return w&&/trade\.mock/.test(w.url)&&w.sent.length}),'account socket subscribed');
  const w=b.run('pws');assert.deepEqual(w.sent[0],{ticks:'frxXAUUSD',subscribe:1});assert.ok(b.fetches.some(f=>/DEMO1\/otp$/.test(f.url)));
  w.emit({msg_type:'tick',tick:{quote:3661.25}});assert.equal(b.run('px'),3661.25);assert.match(b.w.document.getElementById('px').textContent,/3661\.25.*Deriv account/);b.close()});
test('price feed: keep-alive ping, and the watchdog reconnects a silent connection',async()=>{const b=boot();derivConnected(b);b.run('startPrice()');
  await waitFor(()=>{const w=b.run('pws');return w&&/trade\.mock/.test(w.url)&&w.sent.length});const w1=b.run('pws');
  b.run('pxWatch()');assert.deepEqual(w1.sent[w1.sent.length-1],{ping:1});w1.emit({msg_type:'ping',ping:'pong'});assert.ok(Date.now()-b.run('pxLast')<1000,'pong counts as alive');
  b.run('pxLast=Date.now()-60000;pxWatch()');assert.ok(w1.closed,'silent socket closed');
  assert.ok(await waitFor(()=>{const w=b.run('pws');return w&&w!==w1&&w.sent.length}),'reconnected');b.close()});
test('price feed: a dropped connection reconnects; if the account refuses ticks it falls back to the public feed',async()=>{const b=boot();derivConnected(b);b.run('startPrice()');
  await waitFor(()=>{const w=b.run('pws');return w&&/trade\.mock/.test(w.url)&&w.sent.length});let w=b.run('pws');
  w.emit({msg_type:'tick',tick:{quote:3660}});w.close();assert.ok(await waitFor(()=>{const x=b.run('pws');return x&&x!==w&&/trade\.mock/.test(x.url)},4000),'reconnected to the account feed after a drop');
  w=b.run('pws');await waitFor(()=>w.sent.length);w.emit({msg_type:'ticks',echo_req:{ticks:'frxXAUUSD'},error:{message:'Permission denied'}});
  assert.ok(await waitFor(()=>{const x=b.run('pws');return x&&/public/.test(x.url)},4000),'fell back to public');b.close()});
test('price feed: account connection that opens but never sends a price falls back to public and says why',async()=>{const b=boot();derivConnected(b);b.run('pxFirstMs=300;startPrice()');
  await waitFor(()=>{const w=b.run('pws');return w&&/trade\.mock/.test(w.url)&&w.sent.length});const w=b.run('pws');
  w.emit({msg_type:'ping',ping:'pong'});w.emit({msg_type:'ticks',echo_req:{ticks:'frxXAUUSD'},subscription:{id:'x'}});
  assert.match(b.w.document.getElementById('px').textContent,/waiting for first tick.*Deriv account/);
  assert.ok(await waitFor(()=>{const x=b.run('pws');return x&&/public/.test(x.url)},3000),'switched to public');
  assert.match(b.w.document.getElementById('tl').textContent,/sent no prices within 0 s .*replied “ticks” instead of prices.*public price feed/);
  const x=b.run('pws');await waitFor(()=>x.sent.length);x.emit({msg_type:'tick',tick:{quote:3650.5}});assert.match(b.w.document.getElementById('px').textContent,/3650\.50.*public feed/);
  b.run('startPrice()');await sleep(200);assert.match(b.run('pws').url,/public/,'remembers: no 12 s stall on the next reconnect');assert.ok(+b.LS.g_pxno>0);b.close()});
test('quote() uses the live price when it is fresh (no extra connection)',async()=>{const b=boot();await waitFor(()=>b.run('pws'));
  b.run('px=3662.5;pxT=Date.now()');const n=b.sockets.length;const q=await b.run('quote')('frxXAUUSD');assert.equal(q,3662.5);assert.equal(b.sockets.length,n);b.close()});
/* ---- daily limit still closes everything with consensus mode ON ---- */
test('daily loss limit (incl. floating) still closes ALL open trades while Consensus mode is on',async()=>{
  const b=boot({g_open:JSON.stringify([{cid:11,acct:'DEMO1',side:'BUY',stage:1,stake:10,mult:100,tp:2,sl:2},{cid:12,acct:'DEMO1',side:'BUY',stage:1,stake:10,mult:100,tp:2,sl:2}])});
  setMode(b,true);b.w.document.getElementById('maxl').value='10';b.run('opens[11]=-6;opens[12]=-5');
  await sleep(1300);
  assert.equal(b.LS.g_limhit,new Date().toISOString().slice(0,10));assert.ok(b.fetches.some(f=>/DEMO1\/otp$/.test(f.url)),'opened a trading socket');
  await sleep(50);const ws=b.sockets.find(s=>/trade\.mock/.test(s.url));assert.ok(ws);
  assert.deepEqual(ws.sent.map(x=>x.sell).sort(),[11,12]);assert.match(b.w.document.getElementById('tl').textContent,/Daily LOSS limit hit/);
  /* and new consensus setups are refused afterwards through the normal path */
  const o=b.w.document.createElement('option');o.value='DEMO1';o.dataset.type='demo';b.w.document.getElementById('acc').appendChild(o);
  b.GX.setScan({A:{status:'ok',w:20,l:0},B:{status:'ok',w:20,l:0}});live(b,'A',2650,60);const s=live(b,'B',2650,30);await b.GX.evaluate(s,null);assert.equal(s.st,'skipped');assert.match(s.why,/daily limit/);b.close()});

(async()=>{for(const [n,f] of T){try{await f();pass++;console.log('✔',n)}catch(e){fail++;console.log('✘',n,'\n   ',e&&e.stack||e)}}
  console.log(`\n${pass} passed, ${fail} failed`);process.exit(fail?1:0)})();
