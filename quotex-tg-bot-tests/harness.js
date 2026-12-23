// Loads the forex bot's app script into jsdom with Telegram, Deriv (REST + websocket) and localStorage mocked.
const {JSDOM}=require('jsdom'),vm=require('vm'),fs=require('fs'),path=require('path');
const FILE=process.env.BOT||path.join(__dirname,'..','quotex-tg-bot.html');
function boot(seed,opt){opt=opt||{};const html=fs.readFileSync(FILE,'utf8');const scripts=[...html.matchAll(/<script>([\s\S]*?)<\/script>/g)].map(m=>m[1]);
  const dom=new JSDOM(html.replace(/<script>[\s\S]*?<\/script>/g,''),{runScripts:'outside-only',url:'https://bot.local/'});const w=dom.window,store={};
  Object.entries(seed||{}).forEach(([k,v])=>store[k]=String(v));
  Object.defineProperty(w,'localStorage',{value:new Proxy(store,{set(t,k,v){t[k]=String(v);return true},deleteProperty(t,k){delete t[k];return true}}),configurable:true});
  const notes=[];w.Notification=function(t,o){notes.push([t,o&&o.body])};w.Notification.permission='granted';w.confirm=()=>true;
  w.GramJS={TelegramClient:function(){},Api:{contacts:{Search:function(o){Object.assign(this,o)}},auth:{LogOut:function(){}}},StringSession:function(){},NewMessage:function(){}};w.scrollTo=()=>{};
  // ---- fake Deriv ----
  const D={hist:[],trend:{},noPrice:[],gap:null,sent:[],contracts:{},cid:5000,subs:{},minDur:Object.assign({frxUSDCHF:15,frxEURUSD:15},opt.minDur||{}),offered:opt.offered||['frxUSDCHF','frxEURUSD','frxGBPUSD'],accounts:opt.accounts||[{account_id:'VRTC1',account_type:'demo',balance:10000,currency:'USD'},{account_id:'CR9',account_type:'real',balance:50,currency:'USD'}]};
  w.fetch=async(url,o)=>{const ok=(data)=>({ok:true,json:async()=>({data})});if(/\/otp$/.test(url))return ok({url:'wss://fake/'+url.split('/').slice(-2)[0]});return ok(D.accounts)};
  class WS{constructor(u){this.url=u;this.readyState=0;w.setTimeout(()=>{this.readyState=1;this.onopen&&this.onopen()},5)}
   send(s){const m=JSON.parse(s);D.sent.push(m);const R=x=>w.setTimeout(()=>{if(this.readyState==1)this.onmessage&&this.onmessage({data:JSON.stringify(x)})},5);
    if(m.proposal){if(!D.offered.includes(m.underlying_symbol))return R({msg_type:'proposal',error:{message:'Trading is not offered for this asset.'}});
     if(m.duration<(D.minDur[m.underlying_symbol]||1))return R({msg_type:'proposal',error:{message:'Trading is not offered for this duration.'}});
     return R({msg_type:'proposal',proposal:{id:'p'+D.sent.length,ask_price:m.amount,payout:+(m.amount*1.87).toFixed(2)}})}
    if(m.buy){const p=D.sent.filter(x=>x.proposal).pop(),cid=++D.cid;D.contracts[cid]={cid,stake:p.amount,side:p.contract_type,sym:p.underlying_symbol,dur:p.duration,t:Date.now(),sold:0};return R({msg_type:'buy',buy:{contract_id:cid,buy_price:p.amount,payout:+(p.amount*1.87).toFixed(2)}})}
    if(m.proposal_open_contract){const c=D.contracts[m.contract_id];if(m.subscribe)D.subs[m.contract_id]=this;if(c)R({msg_type:'proposal_open_contract',proposal_open_contract:D.poc(c)});return}
    if(m.ticks_history){D.hist.push(m);const end=m.end=='latest'?Math.floor(Date.now()/1000):+m.end,last=Math.floor(end/60)*60,n=+m.count||300,sym=m.ticks_history;if(D.noPrice.includes(sym))return R({msg_type:'candles',req_id:m.req_id,error:{message:'Unknown underlying symbol'}});
     const tr=D.trend[sym]!=null?D.trend[sym]:1,c=[];for(let i=n-1;i>=0;i--){const t=last-i*60;if(D.gap&&t>D.gap[0]&&t<D.gap[1])continue;const k=t/60,b=1+tr*k*0.00002+((k%4)<2?0.00003:-0.00003);c.push({epoch:t,open:b,high:b+0.00004,low:b-0.00004,close:b+tr*0.00001})}
     return R({msg_type:'candles',req_id:m.req_id,echo_req:m,candles:c})}
    if(m.sell){const c=D.contracts[m.sell];if(c&&c.result!=null){c.sold=1;R({msg_type:'sell',sell:{contract_id:c.cid}});R({msg_type:'proposal_open_contract',proposal_open_contract:D.poc(c)})}}}
   close(){if(this.readyState==3)return;this.readyState=3;w.setTimeout(()=>this.onclose&&this.onclose(),1)}}
  D.poc=c=>({contract_id:c.cid,is_sold:c.sold?1:0,is_expired:c.result!=null?1:0,profit:c.result==null?0:(c.result?+(c.stake*0.87).toFixed(2):-c.stake),status:c.sold?(c.result?'won':'lost'):'open'});
  // settle a contract: win true/false; via the live subscription (default) or only mark expired (for the monitor / sell path)
  D.settle=(cid,win,how)=>{const c=D.contracts[cid];c.result=win;if(how=='expire')return;c.sold=1;const s=D.subs[cid];if(s&&s.readyState==1)s.onmessage({data:JSON.stringify({msg_type:'proposal_open_contract',proposal_open_contract:D.poc(c)})})};
  w.WebSocket=WS;w.__D=D;
  const ctx=dom.getInternalVMContext();vm.runInContext(scripts[1],ctx,{filename:'forex-app.js'});
  return{w,D,LS:store,notes,run:c=>vm.runInContext(c,ctx),MT:w.MT,close:()=>w.close()}}
const tick=(ms)=>new Promise(r=>setTimeout(r,ms||30));
async function until(f,ms){const t=Date.now();while(Date.now()-t<(ms||3000)){if(f())return true;await tick(20)}return false}
module.exports={boot,tick,until};
