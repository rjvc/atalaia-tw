const {chromium, devices}=require('playwright');const fs=require('fs');
const src=fs.readFileSync(require('path').resolve(__dirname, '../..') + '/' + 'atalaia.user.js','utf8');
(async()=>{
 const b=await chromium.launch({executablePath:''+(process.env.CHROME||'/usr/bin/google-chrome')+'',args:['--no-sandbox']});
 for (const dev of ['Pixel 7','Desktop Chrome']) {
 const ctx=await b.newContext({...devices[dev]});const p=await ctx.newPage();
 const errs=[];p.on('pageerror',e=>errs.push('PAGEERR '+e.message));p.on('console',m=>{if(m.type()!=='debug')errs.push(m.type()+' '+m.text())});
 await p.route('**/map/village.txt',r=>r.fulfill({contentType:'text/plain',body:'1001,b,352,611,0,39,0\n1002,b,352,613,0,46,0\n1003,b,358,614,0,52,0\n2000,x,356,612,0,50,0\n'}));
 await p.route('**/game.php*',r=>r.fulfill({contentType:'text/html',body:`<!doctype html><html><head><meta name="viewport" content="width=device-width"></head><body><div id="content_value"><table id="plunder_list"><tr><th><img src="/graphic/buildings/wall.webp"></th><th><img src="/graphic/rechts.webp"></th><th></th><th></th></tr><tr id="village_2000"><td>0</td><td>1.0</td><td><a class="farm_icon farm_icon_a" onclick="return Accountmanager.farm.sendUnits(this, 2000, 777)">A</a></td><td><a class="farm_icon farm_icon_b" onclick="return Accountmanager.farm.sendUnits(this, 2000, 888)">B</a></td></tr></table></div></body></html>`}));
 await p.goto('https://pt119.tribalwars.com.pt/game.php?village=50001&screen=am_farm');
 await p.evaluate((src)=>{const S=Math.floor(Date.now()/1000);const store={};
  window.sent=[];window.UI={SuccessMessage:t=>console.log('ok '+t),ErrorMessage:t=>console.log('err '+t)};
  window.Accountmanager={farm:{sendUnits:function(l,t,tp){window.sent.push([t,tp]);if(t===1002)UI.ErrorMessage('Sem tropas');else UI.SuccessMessage('Enviado');return false;}}};
  window.game_data={device:'desktop',screen:'am_farm',player:{id:9,points:'600',incomings:'0',date_started:String(S-6*86400)},village:{id:50001,name:'A',x:355,y:612,wood:900,stone:900,iron:900,wood_prod:0.08,stone_prod:0.08,iron_prod:0.06,storage_max:4247,pop:440,pop_max:600,buildings:{main:'10',farm:'8',storage:'8',wall:'10',stable:'3',smith:'5'}}};
  window.GM_getValue=(k,v)=>k in store?store[k]:v;window.GM_setValue=(k,v)=>store[k]=v;window.GM_notification=()=>{};
  const s=document.createElement('script');s.textContent=src;document.head.appendChild(s);},src);
 await p.waitForTimeout(1500);
 console.log(dev,'rows:',await p.$$eval('#tbp-fn tr',rs=>rs.map(r=>r.innerText.replace(/\s+/g,' ')).join(' / ')));
 await p.click('#tbp-fn [data-fa="a"][data-id="1001"]');await p.click('#tbp-fn [data-fa="b"][data-id="1002"]');
 await p.waitForTimeout(1800);
 console.log(' sent:',JSON.stringify(await p.evaluate(()=>window.sent)),'| after:',await p.$$eval('#tbp-fn tr',rs=>rs.slice(0,2).map(r=>r.innerText.replace(/\s+/g,' ')).join(' / ')));
 console.log(' errs:',errs.filter(e=>/PAGEERR|error/.test(e)).join(' | ')||'none');
 await p.screenshot({path:`fa_${dev.replace(' ','')}.png`});await ctx.close();}
 await b.close();})();
