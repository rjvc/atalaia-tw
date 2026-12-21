const {chromium, devices}=require('playwright');const fs=require('fs');
const src=fs.readFileSync(require('path').resolve(__dirname, '../..') + '/' + 'atalaia.user.js','utf8');
(async()=>{
 const b=await chromium.launch({executablePath:''+(process.env.CHROME||'/usr/bin/google-chrome')+'',args:['--no-sandbox']});
 for (const mini of [false,true]) {
 const ctx=await b.newContext({...devices['Pixel 7']});const p=await ctx.newPage();
 const errs=[];p.on('pageerror',e=>errs.push('PAGEERR '+e.message));p.on('console',m=>{if(m.type()==='error')errs.push('CONSOLE '+m.text())});
 await p.route('**/*',r=>r.fulfill({contentType:'text/html',body:`<!doctype html><html><head><meta name="viewport" content="width=device-width"></head><body class="mobile"><div id="mobileHeader" style="height:120px;background:#3b2a14;color:#fff">header</div><div id="mobileContent"><div id="content_value" style="height:2000px;background:#f4e4bc">overview</div></div></body></html>`}));
 await p.goto('https://pt119.tribalwars.com.pt/game.php?village=50001&screen=overview');
 await p.evaluate(([src,mini])=>{const S=Math.floor(Date.now()/1000);const store={tbp_min:mini};
  window.game_data={device:'mobile',screen:'overview',player:{id:9,points:'600',incomings:'0',date_started:String(S-6*86400)},village:{id:50001,name:'A',x:355,y:612,wood:900,stone:900,iron:900,wood_prod:0.08,stone_prod:0.08,iron_prod:0.06,storage_max:4247,pop:440,pop_max:600,buildings:{main:'10',farm:'8',storage:'8',wall:'10',stable:'3',smith:'5'}}};
  window.GM_getValue=(k,v)=>k in store?store[k]:v;window.GM_setValue=(k,v)=>store[k]=v;window.GM_notification=()=>{};
  const s=document.createElement('script');s.textContent=src;document.head.appendChild(s);},[src,mini]);
 await p.waitForTimeout(1500);
 const info=await p.evaluate(()=>{const t=document.getElementById('tbp');if(!t)return 'NO BOX';const r=t.getBoundingClientRect();const cs=getComputedStyle(t);return JSON.stringify({r:[r.x,r.y,r.width,r.height].map(Math.round),disp:cs.display,vis:cs.visibility,pos:cs.position,z:cs.zIndex,vh:innerHeight})});
 console.log('min='+mini,info,errs.join(' | ').slice(0,600));
 await p.screenshot({path:`m${mini?1:0}.png`});await ctx.close();}
 await b.close();})();
