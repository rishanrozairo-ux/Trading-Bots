const {boot}=require('./harness');const assert=require('assert');
const sleep=ms=>new Promise(r=>setTimeout(r,ms));const now=()=>Math.floor(Date.now()/1000);
let pass=0,fail=0;const T=[];const test=(n,f)=>T.push([n,f]);
// Deriv mock: flat 2650 open/close, highs to 2670, lows to 2649 -> BUY 2650/SL2645/TP2655 wins, SELL 2650/SL2655 loses
const candles=m=>{const g=m.granularity||60,end=m.end=='latest'?now():m.end,start=m.start!=null?m.start:end-(m.count||300)*g,out=[];
  for(let t=Math.ceil(start/g)*g;t<=end;t+=g)out.push({epoch:t,open:2650,high:2670,low:2649,close:2650});return out};
const msg=(id,date,text,fwd)=>({id,date,message:text,fwdFrom:fwd||null});
function setup(seed){const b=boot(seed,{candles});const d=b.w.document;d.getElementById('chsDelay').value='0';return b}
const ago=h=>now()-h*3600;
test('channel scanner: scans every channel, FloodWait retried, ranks by shrunk win rate, saves g_chscan',async()=>{const b=setup();
  let flood=1;const H={
   '-1001':()=>[msg(3,ago(10),'GOLD BUY 2650 SL 2645 TP 2655 TP 2660'),msg(2,ago(30),'XAUUSD BUY @2650 SL 2645 TP 2655'),msg(1,ago(50),'gold buy now 2650 sl 2645 tp 2655')],
   '-1002':()=>{if(flood--)throw {errorMessage:'FLOOD_WAIT_0',message:'A wait of 0 seconds is required'};return[msg(2,ago(5),'GOLD SELL 2650 SL 2655 TP 2640'),msg(1,ago(40),'GOLD SELL 2650 SL 2655 TP 2645')]},
   '-1003':()=>[msg(1,ago(3),'good morning traders')],
   '-1004':()=>{throw new Error('CHANNEL_PRIVATE')}};
  b.run('client');b.w.__H=H;b.run("client={getMessages:async(e,o)=>window.__H[e.id](o),addEventHandler(){}}");
  b.GX.onDialogs(['-1001','-1002','-1003','-1004'].map((id,i)=>({id,title:'Chan'+(i+1),isChannel:true,entity:{id}})));
  b.w.document.getElementById('chsGo').click();
  for(let i=0;i<100&&(b.GX.qRun||b.GX.Q.length);i++)await sleep(100);
  const S=JSON.parse(b.LS.g_chscan);
  assert.deepEqual([S['-1001'].w,S['-1001'].l,S['-1001'].status],[3,0,'ok']);
  assert.deepEqual([S['-1002'].w,S['-1002'].l,S['-1002'].status],[0,2,'ok'],'FloodWait was waited out and retried');
  assert.equal(S['-1003'].status,'not enough history');assert.equal(S['-1004'].status,'not enough history');
  assert.ok(Math.abs(b.GX.weightOf('-1001')-8/13)<1e-9);assert.equal(b.GX.weightOf('-1004'),0.5);
  const rows=[...b.w.document.querySelectorAll('#chsT tr')].slice(1).map(r=>r.textContent);
  assert.match(rows[0],/Chan1/);assert.match(rows[0],/low sample/);assert.match(rows[rows.length-1],/Chan2/);assert.match(b.w.document.getElementById('chsT').textContent,/not enough history/);
  assert.match(rows[0],/\+\$/,'P/L shown');b.close()});
test('auto-scan: a newly joined channel is scanned and alerted "New channel: X — N signals, W% win rate"; nothing is traded',async()=>{
  const b=setup({g_seen:JSON.stringify(['-1001'])});const alerts=[];b.w.alertUser=(t)=>alerts.push(t);let traded=0;b.w.trade=async()=>{traded++};
  b.w.__H={'-1009':()=>[msg(1,ago(2),'GOLD BUY 2650 SL 2645 TP 2655')]};b.run("client={getMessages:async(e,o)=>window.__H[e.id](o),addEventHandler(){}}");
  b.GX.setScan({'-1001':{id:'-1001',title:'Old',status:'ok',w:1,l:1,n:2,found:2,ts:Date.now()}});
  b.GX.onDialogs([{id:'-1001',title:'Old',isChannel:true,entity:{id:'-1001'}},{id:'-1009',title:'Fresh Gold',isChannel:true,entity:{id:'-1009'}}]);
  for(let i=0;i<60&&(b.GX.qRun||b.GX.Q.length);i++)await sleep(100);
  assert.ok(alerts.includes('New channel: Fresh Gold — 1 signals, 100% win rate'),alerts.join('|'));assert.equal(traded,0);b.close()});
test('backtest: reads N days from all channels and prints A/B/C/D with a verdict; never switches settings on',async()=>{const b=setup();
  const pages={'-1001':[msg(5,ago(2),'GOLD BUY 2650 SL 2645 TP 2655 TP 2660'),msg(4,ago(26),'GOLD BUY 2650 SL 2645 TP 2655')],
               '-1002':[msg(9,ago(2)+60,'XAUUSD BUY 2651 SL 2645 TP 2656 TP 2661'),msg(8,ago(400),'GOLD SELL 2650 SL 2655 TP 2640')]};
  b.w.__H=pages;b.run("client={getMessages:async(e,o)=>(o.offsetId?[]:window.__H[e.id]),addEventHandler(){}}");
  b.GX.onDialogs(Object.keys(pages).map((id,i)=>({id,title:'Chan'+(i+1),isChannel:true,entity:{id}})));
  b.GX.setScan({'-1001':{status:'ok',w:20,l:0},'-1002':{status:'ok',w:20,l:0}});
  const before=b.LS.g_cfg2;b.w.document.getElementById('btGo').click();
  for(let i=0;i<100&&!/Done|failed|No usable/.test(b.w.document.getElementById('btP').textContent);i++)await sleep(100);
  const d=b.w.document,rows=[...d.querySelectorAll('#btT tr')].slice(1).map(r=>r.textContent);
  assert.equal(rows.length,4,d.getElementById('btP').textContent);assert.match(rows[0],/A\) Every channel/);assert.match(rows[1],/B\) Best single channel/);
  assert.match(rows[2],/C\) Consensus only/);assert.match(rows[3],/D\) Consensus \+ chart check/);
  assert.match(d.getElementById('btV').textContent,/^Verdict: .* did best .*Fewer than 30 trades/);assert.match(d.getElementById('btN').textContent,/400h|last 14 days/);
  assert.equal(d.getElementById('cmode').checked,false);assert.equal(b.LS.g_cfg2,before);b.close()});
(async()=>{for(const [n,f] of T){try{await f();pass++;console.log('✔',n)}catch(e){fail++;console.log('✘',n,'\n   ',e&&e.stack||e)}}
  console.log(`\n${pass} passed, ${fail} failed`);process.exit(fail?1:0)})();
