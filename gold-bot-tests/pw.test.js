const {chromium}=require('playwright');const assert=require('assert');
// served over http://127.0.0.1 (headless Chromium can drop file:// localStorage across a reload)
const http=require('http'),fs=require('fs'),path=require('path');let FILE;
const srv=http.createServer((q,r)=>{r.writeHead(200,{'content-type':'text/html; charset=utf-8'});r.end(fs.readFileSync(path.join(__dirname,'..','gold-signal-alert-bot.html')))});
(async()=>{await new Promise(r=>srv.listen(0,'127.0.0.1',r));FILE='http://127.0.0.1:'+srv.address().port+'/';const br=await chromium.launch();const pg=await br.newPage({viewport:{width:420,height:900}});const errs=[];let ok=0;
 pg.on('pageerror',e=>errs.push(e.message));
 await pg.route('**/*',r=>r.request().url().startsWith(FILE)?r.continue():r.abort());
 const t0=Math.floor(Date.now()/1000)-600;
 await pg.addInitScript(([t0])=>{if(!localStorage.g_seed){localStorage.g_seed='1';
   localStorage.g_chscan=JSON.stringify({'-1':{id:'-1',title:'Alpha Gold',found:20,n:18,w:13,l:5,wr:13/18,ue:0.02,ts:Date.now(),status:'ok'},'-2':{id:'-2',title:'Beta FX',found:6,n:5,w:2,l:3,wr:.4,ue:-0.01,ts:Date.now(),status:'ok'},'-3':{id:'-3',title:'Quiet Room',found:0,n:0,w:0,l:0,ts:Date.now(),status:'not enough history'}});
   localStorage.g_setups=JSON.stringify([{id:'s1',side:'BUY',t0,st:'TRADED',why:'✅ BUY OPEN #123',tried:true,traded:true,sigs:[{credit:'-1',name:'Alpha Gold',side:'BUY',entry:2650,sl:2645,tps:[2655],t:t0},{credit:'-2',name:'Beta FX',side:'BUY',entry:2651,sl:2646,tps:[2656],t:t0+60}]},
     {id:'s2',side:'SELL',t0:t0+30,st:'waiting',sigs:[{credit:'-3',name:'Quiet Room',side:'SELL',entry:2660,sl:2665,tps:[2655],t:t0+30}]}])}},[t0]);
 await pg.goto(FILE);await pg.waitForTimeout(1500);
 assert.equal(await pg.title(),'Gold Signal Alert Bot');
 // simulate the logged-in layout (start() removes "hide" from these cards)
 const reveal=async()=>{await pg.evaluate(()=>['sbc','sx','main','dv','dd','wr','feed','cns','cc','stp','chs','bt'].forEach(i=>document.getElementById(i).classList.remove('hide')));await pg.waitForTimeout(700)};
 await reveal();
 const vis=id=>pg.isVisible('#'+id);const tab=async t=>{await pg.click(`#nav button[data-t="${t}"]`);await pg.waitForTimeout(150)};
 await tab('sig');assert.ok(await vis('stp'));assert.ok(!(await vis('cns')));assert.ok(!(await vis('chs')));ok++;
 const setupRows=await pg.$$eval('#stpl tr',r=>r.slice(1).map(x=>x.textContent));assert.ok(setupRows.length>=2,setupRows);assert.match(setupRows[0],/BUY.*2650\.50.*2.*1\.11.*Alpha Gold, Beta FX.*TRADED/);ok++;
 await pg.screenshot({path:''+__dirname+'/sig.png',fullPage:true});
 await tab('trd');assert.ok(await vis('cns'));assert.ok(await vis('cc'));assert.ok(await vis('dv'));assert.ok(!(await vis('stp')));ok++;
 for(const id of ['ccT','ccE','ccR','ccS','cmode'])assert.equal(await pg.isChecked('#'+id),false,id+' must default OFF');
 assert.deepEqual(await pg.evaluate(()=>['cx','cy','cmin','cscore','ccDist','ccMode','chsDelay','btDays'].map(i=>document.getElementById(i).value)),['3','30','2','1.1','2','block','4','14']);
 assert.equal(await pg.isChecked('#chsAuto'),true);ok++;
 await pg.screenshot({path:''+__dirname+'/trd.png',fullPage:true});
 await tab('more');assert.ok(await vis('chs'));assert.ok(await vis('bt'));assert.ok(await vis('wr'));ok++;
 const scanRows=await pg.$$eval('#chsT tr',r=>r.slice(1).map(x=>x.textContent));assert.equal(scanRows.length,3);assert.match(scanRows[0],/Alpha Gold/);assert.match(scanRows[1],/Quiet Room.*not enough history/);assert.match(scanRows[2],/Beta FX.*low sample/);ok++;
 await pg.screenshot({path:''+__dirname+'/more.png',fullPage:true});
 await tab('set');assert.ok(await vis('main'));assert.ok(!(await vis('chs')));ok++;
 // change settings through the UI, reload, verify
 await tab('trd');await pg.check('#cmode');await pg.fill('#cx','5');await pg.press('#cx','Tab');await pg.fill('#cscore','1.4');await pg.press('#cscore','Tab');
 await pg.check('#ccT');await pg.check('#ccS');await pg.selectOption('#ccMode','penalty');await pg.fill('#ccDist','1.5');await pg.press('#ccDist','Tab');
 await tab('more');await pg.uncheck('#chsAuto');await pg.fill('#btDays','7');await pg.press('#btDays','Tab');
 await pg.reload();await pg.waitForTimeout(1200);await reveal();
 assert.equal(await pg.isChecked('#cmode'),true);assert.equal(await pg.isChecked('#ccT'),true);assert.equal(await pg.isChecked('#ccS'),true);assert.equal(await pg.isChecked('#ccE'),false);
 assert.equal(await pg.isChecked('#chsAuto'),false);
 assert.deepEqual(await pg.evaluate(()=>['cx','cscore','ccMode','ccDist','btDays','cy'].map(i=>document.getElementById(i).value)),['5','1.4','penalty','1.5','7','30']);ok++;
 assert.match(await pg.textContent('#stpm'),/Consensus mode ON/);ok++;
 assert.equal(await pg.isVisible('#kill'),false);
 assert.deepEqual(errs,[],'page errors: '+errs.join(' | '));ok++;
 console.log('playwright: '+ok+' checks passed, page errors: '+errs.length);await br.close();srv.close()})().catch(e=>{console.error('FAIL',e);process.exit(1)});
