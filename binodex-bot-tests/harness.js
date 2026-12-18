// Loads the Binodex bot's app script into a Node vm context backed by jsdom (GramJS, WebSocket and localStorage mocked).
const {JSDOM}=require('jsdom'),vm=require('vm'),fs=require('fs'),path=require('path');
const FILE=process.env.BOT||path.join(__dirname,'..','binodex-signal-bot.html');
function boot(seed){const html=fs.readFileSync(FILE,'utf8');const scripts=[...html.matchAll(/<script>([\s\S]*?)<\/script>/g)].map(m=>m[1]);
  const dom=new JSDOM(html.replace(/<script>[\s\S]*?<\/script>/g,''),{runScripts:'outside-only',url:'https://bot.local/'});const w=dom.window,store={};
  Object.entries(seed||{}).forEach(([k,v])=>store[k]=String(v));
  Object.defineProperty(w,'localStorage',{value:new Proxy(store,{set(t,k,v){t[k]=String(v);return true},deleteProperty(t,k){delete t[k];return true}}),configurable:true});
  const notes=[];w.Notification=function(t,o){notes.push([t,o&&o.body])};w.Notification.permission='granted';
  w.GramJS={TelegramClient:function(){},Api:{},StringSession:function(){},NewMessage:function(){}};w.scrollTo=()=>{};
  const ctx=dom.getInternalVMContext();vm.runInContext(scripts[1],ctx,{filename:'binodex-app.js'});
  return{w,LS:store,notes,run:c=>vm.runInContext(c,ctx),BX:w.BX,close:()=>w.close()}}
module.exports={boot};
