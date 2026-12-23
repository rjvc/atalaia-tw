// Recrutar: depois de o jogo pôr tropas na fila (sem recarregar a página), a sugestão do painel muda logo.
// CHROME=/caminho/chrome node test/browser/trq.js
const {chromium, devices}=require('playwright');const fs=require('fs');
const jq=fs.readFileSync(require.resolve('jquery/dist/jquery.min.js'),'utf8');const src=fs.readFileSync(require('path').resolve(__dirname, '../..') + '/' + 'atalaia.user.js','utf8');
let bad=0;const ok=(c,m,x)=>{console.log((c?'ok   ':'FALHOU ')+m+(c?'':' '+JSON.stringify(x)));if(!c)bad++;};
(async()=>{
 const b=await chromium.launch({executablePath:''+(process.env.CHROME||'/usr/bin/google-chrome')+'',args:['--no-sandbox']});
 for (const mode of ['mobile','desktop']) {
 const ctx=await b.newContext(mode==='mobile'?{...devices['Pixel 7']}:{viewport:{width:1860,height:960}});const p=await ctx.newPage();
 p.on('pageerror',e=>{bad++;console.log('PAGEERR',e.message)});
 const row=(u,a,t)=>`<tr><td>${u}</td><td>${a}/${t}</td><td><input name="${u}" value=""></td></tr>`;
 await p.route('**/game.php*',r=>/ajax/.test(r.request().url())?r.fulfill({contentType:'application/json',body:'{}'}):r.fulfill({contentType:'text/html',body:`<!doctype html><html><head><meta charset="utf-8"><meta name="viewport" content="width=device-width"></head><body style="margin:0"><div id="topContainer" style="height:50px"></div><table id="contentContainer" style="width:${mode==='mobile'?'100%':'1070px'};margin:0 auto"><tr><td><div id="content_value"><form id="train_form"><table>${row('spear',40,110)}${row('sword',20,60)}${row('spy',15,15)}${row('light',12,12)}</table></form><div id="trainqueue_wrap_barracks"><table><tr><td>Lanceiro</td><td>hoje às 23:10:00</td><td>Cancelar</td></tr></table></div><div id="trainqueue_wrap_stable"></div></div></td></tr></table></body></html>`}));
 await p.goto('https://pt119.tribalwars.com.pt/game.php?village=50001&screen=train');
 await p.evaluate(([src,mode,jq])=>{const j=document.createElement('script');j.textContent=jq;document.head.appendChild(j);const S=Math.floor(Date.now()/1000);const store={tbp_auto:false};
  window.UI={SuccessMessage:()=>{},ErrorMessage:()=>{}};
  window.game_data={device:mode,screen:'train',player:{id:9,ally:'0',points:'1400',incomings:'0',date_started:String(S-6*86400)},village:{id:50001,name:'A',x:355,y:612,wood:4935,stone:4481,iron:4132,wood_prod:0.077,stone_prod:0.075,iron_prod:0.075,storage_max:8222,pop:550,pop_max:729,buildings:{main:'10',farm:'9',storage:'9',wall:'9',stable:'3',smith:'5',barracks:'5'}}};
  window.GM_getValue=(k,v)=>k in store?store[k]:v;window.GM_setValue=(k,v)=>store[k]=v;window.GM_notification=()=>{};window._st=store;
  const s=document.createElement('script');s.textContent=src;document.head.appendChild(s);},[src,mode,jq]);
 await p.waitForTimeout(1200);
 const c=()=>p.$eval('#tbp-ctx table',e=>e.innerText.replace(/\s+/g,' '));
 const before=await c();
 await p.evaluate(()=>$.ajax({url:'game.php?village=50001&screen=train&ajaxaction=train&mode=train',method:'POST',data:{spear:13},success:()=>{const v=Object.assign({},game_data.village,{wood:40,stone:40,iron:40,pop:+game_data.village.pop+30});game_data.village=v;const t=document.querySelector('#trainqueue_wrap_barracks table');const tr=document.createElement('tr');tr.innerHTML='<td>13 Lanceiros</td><td>hoje às 23:50:00</td><td>Cancelar</td>';t.appendChild(tr);}}));
 await p.waitForTimeout(400);const after=await c();
 ok(before!==after,mode+' recrutar: fila nova muda logo a sugestão',[before,after]);
 ok(/Nada a recrutar|População/.test(after),mode+' recrutar: sem recursos depois do envio, deixa de sugerir',after);
 await ctx.close();}
 await b.close();console.log(bad?'FALHOU '+bad:'todas as verificações passaram');process.exit(bad?1:0);})();
