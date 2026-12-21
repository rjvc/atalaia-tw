const {chromium, devices}=require('playwright');const fs=require('fs');
const src=fs.readFileSync(require('path').resolve(__dirname, '../..') + '/' + 'atalaia.user.js','utf8');
(async()=>{
 const b=await chromium.launch({executablePath:''+(process.env.CHROME||'/usr/bin/google-chrome')+'',args:['--no-sandbox']});
 const ctx=await b.newContext({...devices['Pixel 7']});const p=await ctx.newPage();
 p.on('pageerror',e=>console.log('PAGEERR',e.message));
 const rows=Array.from({length:40},(_,i)=>i+1).map(i=>`<tr id="village_${2000+i}"><td>0</td><td>${i}.0</td><td><a class="farm_icon farm_icon_a" onclick="return Accountmanager.farm.sendUnits(this, ${2000+i}, 777)">A</a></td><td><a class="farm_icon farm_icon_b" onclick="return Accountmanager.farm.sendUnits(this, ${2000+i}, 888)">B</a></td></tr>`).join('');
 await p.route('**/map/village.txt',r=>r.fulfill({contentType:'text/plain',body:''}));
 await p.route('**/game.php*',r=>r.fulfill({contentType:'text/html',body:`<!doctype html><html><head><meta charset="utf-8"><meta name="viewport" content="width=device-width"></head><body><div id="content_value"><table id="plunder_list"><tr><th><img src="/graphic/buildings/wall.webp"></th><th><img src="/graphic/rechts.webp"></th><th></th><th></th></tr>${rows}</table></div></body></html>`}));
 await p.goto('https://pt119.tribalwars.com.pt/game.php?village=50001&screen=am_farm');
 await p.evaluate((src)=>{const S=Math.floor(Date.now()/1000);const store={tbp_farm:{r:50,wall:1,loss:1}};
  window.sent=[];window.UI={SuccessMessage:()=>{},ErrorMessage:t=>window.sent.push('ERR '+t)};
  window.Accountmanager={farm:{sendUnits:function(l,t,tp){window.sent.push(t);(window.ts=window.ts||[]).push(performance.now());return false;}}};
  window.game_data={device:'mobile',screen:'am_farm',player:{id:9,points:'600',incomings:'0',date_started:String(S-6*86400)},village:{id:50001,name:'A',x:355,y:612,wood:900,stone:900,iron:900,wood_prod:0.08,stone_prod:0.08,iron_prod:0.06,storage_max:4247,pop:440,pop_max:600,buildings:{main:'10',farm:'8',storage:'8',wall:'10',stable:'3',smith:'5'}}};
  window.GM_getValue=(k,v)=>k in store?store[k]:v;window.GM_setValue=(k,v)=>store[k]=v;window.GM_notification=()=>{};
  const s=document.createElement('script');s.textContent=src;document.head.appendChild(s);},src);
 await p.waitForTimeout(1000);
 const bx=await p.locator('[data-tap="a"]').boundingBox();const cx=bx.x+bx.width/2,cy=bx.y+bx.height/2;
 const n=()=>p.evaluate(()=>window.sent.slice());
 await p.mouse.move(cx,cy);await p.mouse.down();await p.mouse.up();await p.waitForTimeout(800);
 console.log('toque simples:',JSON.stringify(await n()));
 await p.mouse.down();await p.waitForTimeout(1500);await p.mouse.up();const a1=await n();await p.waitForTimeout(800);
 var afterRelease=(await n()).length-a1.length;console.log('segurar 1,5 s:',a1.length-1,'envios; depois de largar:',afterRelease,'a mais');
 await p.mouse.down();await p.waitForTimeout(6000);await p.mouse.up();
 console.log('segurar até acabar a lista:',(await n()).length);
 const ts=await p.evaluate(()=>window.ts);let mx=0;for(let i=0;i<ts.length;i++){let c=0;for(let j=i;j<ts.length&&ts[j]-ts[i]<1000;j++)c++;mx=Math.max(mx,c);}
 const gaps=ts.slice(1).map((x,i)=>x-ts[i]).filter(g=>g<600);const bad=mx>5||Math.min(...gaps)<195||(typeof afterRelease!=='undefined'&&afterRelease>0);console.log(bad?'FALHA':'OK','máximo em 1 s:',mx,'| intervalo mínimo:',Math.round(Math.min(...gaps)),'ms | médio:',Math.round(gaps.reduce((a,b)=>a+b,0)/gaps.length),'ms');
 await p.screenshot({path:require('path').join(process.argv[2]||'.','hold.png')});
 await b.close();process.exit(bad?1:0);})();
