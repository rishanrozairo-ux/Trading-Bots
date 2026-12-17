// Loads the bot's app scripts into a Node vm context backed by a jsdom document, with mocked
// WebSocket, fetch, localStorage and GramJS. The GramJS bundle itself is not loaded.
const {JSDOM}=require('jsdom'),vm=require('vm'),fs=require('fs');
const FILE=process.env.BOT||require('path').join(__dirname,'..','gold-signal-alert-bot.html');
function boot(seed,opts){opts=opts||{};
  const html=fs.readFileSync(FILE,'utf8');
  const scripts=[...html.matchAll(/<script>([\s\S]*?)<\/script>/g)].map(m=>m[1]);
  const bare=html.replace(/<script>[\s\S]*?<\/script>/g,'').replace(/<link[^>]*>/g,'');
  const dom=new JSDOM(bare,{runScripts:'outside-only',url:'https://bot.local/'});
  const w=dom.window,store={};
  Object.entries(seed||{}).forEach(([k,v])=>store[k]=String(v));
  const LS=new Proxy(store,{set(t,k,v){t[k]=String(v);return true},deleteProperty(t,k){delete t[k];return true}});
  Object.defineProperty(w,'localStorage',{value:LS,configurable:true});
  const sockets=[],fetches=[];
  class MockWS{constructor(url){this.url=url;this.sent=[];this.ls={};this.readyState=0;sockets.push(this);w.setTimeout(()=>{if(this.closed)return;this.readyState=1;try{this.onopen&&this.onopen()}catch(e){}},5)}
    send(s){const m=JSON.parse(s);this.sent.push(m);if(m.ticks_history&&opts.candles)w.setTimeout(()=>this.emit({req_id:m.req_id,candles:opts.candles(m)}),1)}close(){if(this.closed)return;this.closed=true;this.readyState=3;w.setTimeout(()=>{try{this.onclose&&this.onclose()}catch(e){}},1)}
    addEventListener(t,f){(this.ls[t]=this.ls[t]||[]).push(f)}removeEventListener(t,f){this.ls[t]=(this.ls[t]||[]).filter(x=>x!==f)}
    emit(obj){const ev={data:JSON.stringify(obj)};this.onmessage&&this.onmessage(ev);(this.ls.message||[]).forEach(f=>f(ev))}}
  w.WebSocket=MockWS;
  w.fetch=async(url,o)=>{fetches.push({url,o});return{ok:true,json:async()=>(/\/otp$/.test(url)?{data:{url:'wss://trade.mock/'+fetches.length}}:{data:[]})}};
  w.GramJS={TelegramClient:function(){},Api:{},StringSession:function(){},NewMessage:function(){}};
  w.scrollTo=()=>{};w.matchMedia=()=>({matches:false});
  const ctx=dom.getInternalVMContext();
  vm.runInContext(scripts[1],ctx,{filename:'app.js'});
  vm.runInContext(scripts[2],ctx,{filename:'gx.js'});
  return{w,dom,LS:store,sockets,fetches,run:c=>vm.runInContext(c,ctx),GX:w.GX,close:()=>w.close()};
}
module.exports={boot};
