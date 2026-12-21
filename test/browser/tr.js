const {chromium, devices}=require('playwright');const fs=require('fs');
const src=fs.readFileSync(require('path').resolve(__dirname, '../..') + '/' + 'atalaia.user.js','utf8');
(async()=>{
 const b=await chromium.launch({executablePath:''+(process.env.CHROME||'/usr/bin/google-chrome')+'',args:['--no-sandbox']});
 for (const mode of ['mobile','desktop']) {
 const ctx=await b.newContext(mode==='mobile'?{...devices['Pixel 7']}:{viewport:{width:1860,height:960}});const p=await ctx.newPage();
 p.on('pageerror',e=>console.log('PAGEERR',e.message));p.on('console',m=>{if(m.type()==='error'&&!/Failed to load/.test(m.text()))console.log('CONSOLE',m.text())});
 const row=(u,a,t)=>`<tr><td>${u}</td><td>${a}/${t}</td><td><input name="${u}" value=""></td></tr>`;
 await p.route('**/game.php*',r=>r.fulfill({contentType:'text/html',body:`<!doctype html><html><head><meta charset="utf-8"><meta name="viewport" content="width=device-width"></head><body style="margin:0"><div id="topContainer" style="height:50px"></div><table id="contentContainer" style="width:${mode==='mobile'?'100%':'1070px'};margin:0 auto"><tr><td><div id="content_value"><form id="train_form"><table>${row('spear',40,110)}${row('sword',20,60)}${row('spy',15,15)}${row('light',12,12)}</table></form><div id="trainqueue_wrap_barracks"><table><tr><td>Lanceiro</td><td>hoje às 23:10:00</td><td>Cancelar</td></tr></table></div><div id="trainqueue_wrap_stable"></div></div></td></tr></table></body></html>`}));
 await p.goto('https://pt119.tribalwars.com.pt/game.php?village=50001&screen=train');
 await p.evaluate(([src,mode])=>{const S=Math.floor(Date.now()/1000);const store={tbp_auto:false};
  window.UI={SuccessMessage:()=>{},ErrorMessage:()=>{}};
  window.game_data={device:mode,screen:'train',player:{id:9,ally:'0',points:'1400',incomings:'0',date_started:String(S-6*86400)},village:{id:50001,name:'A',x:355,y:612,wood:4935,stone:4481,iron:4132,wood_prod:0.077,stone_prod:0.075,iron_prod:0.075,storage_max:8222,pop:550,pop_max:729,buildings:{main:'10',farm:'9',storage:'9',wall:'9',stable:'3',smith:'5',barracks:'5'}}};
  window.GM_getValue=(k,v)=>k in store?store[k]:v;window.GM_setValue=(k,v)=>store[k]=v;window.GM_notification=()=>{};window._st=store;
  const s=document.createElement('script');s.textContent=src;document.head.appendChild(s);},[src,mode]);
 await p.waitForTimeout(1200);
 console.log(mode,'nav:',await p.$$eval('#tbp-tabs button',bs=>bs.map(b=>b.innerText.replace(/\s+/g,' ')).join(' | ')));
 console.log(' ctx:',(await p.$eval('#tbp-ctx',e=>e.innerText.replace(/\s+/g,' '))).slice(0,260));
 console.log(' dbg:',await p.evaluate(()=>{const w=document.querySelector('#trainqueue_wrap_barracks');return w?[...w.querySelectorAll('tr')].map(r=>r.textContent).join('/'):'nowrap'}));console.log(' stored:',JSON.stringify(await p.evaluate(()=>[_st['pt119:d_barracks_50001']&&_st['pt119:d_barracks_50001'].tot,_st['pt119:d_stable_50001']&&_st['pt119:d_stable_50001'].tot,!!(_st['pt119:d_barracks_50001']&&_st['pt119:d_barracks_50001'].qEnd)])));
 await p.screenshot({path:`train_${mode}.png`});await ctx.close();}
 await b.close();})();
