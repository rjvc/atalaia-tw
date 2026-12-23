// Edifício principal: a próxima obra do plano fica marcada a verde (linha, etiqueta, botão Construir).
// CHROME=/caminho/chrome node test/browser/main.js [pasta-das-imagens]
const {chromium, devices}=require('playwright');const fs=require('fs');const path=require('path');
const root=path.resolve(__dirname,'../..');const out=process.argv[2]||'.';
const src=fs.readFileSync(root+'/atalaia.user.js','utf8');
const body=fs.readFileSync(root+'/test/fixtures/main.html','utf8');
(async()=>{
 const b=await chromium.launch({executablePath:''+(process.env.CHROME||'/usr/bin/google-chrome')+'',args:['--no-sandbox']});
 for (const mode of ['mobile','desktop']) {
 const ctx=await b.newContext(mode==='mobile'?{...devices['Pixel 7']}:{viewport:{width:1400,height:900}});const p=await ctx.newPage();
 p.on('pageerror',e=>console.log('PAGEERR',e.message));
 await p.route('**/game.php*',r=>r.fulfill({contentType:'text/html',body:`<!doctype html><html><head><meta charset="utf-8"><meta name="viewport" content="width=device-width"><style>body{font:12px Verdana;background:#f4e4bc}table{border-collapse:collapse}td,th{padding:3px 6px;border-bottom:1px solid #c1a264}a.btn,.btn{display:inline-block;padding:3px 8px;background:#6c4824;color:#fff;border-radius:4px;text-decoration:none}</style></head><body style="margin:0"><table id="contentContainer" style="width:${mode==='mobile'?'100%':'1070px'};margin:0 auto"><tr><td><div id="content_value">${body}</div></td></tr></table></body></html>`}));
 await p.goto('https://pt119.tribalwars.com.pt/game.php?village=50001&screen=main');
 await p.evaluate(([src,mode])=>{const S=Math.floor(Date.now()/1000);const store={tbp_auto:false,plan_50001:{sleep:[1,10],steps:[{t:'build',b:'stone',lvl:12}]}};
  window.UI={SuccessMessage:()=>{},ErrorMessage:()=>{}};
  window.game_data={device:mode,screen:'main',player:{id:9,ally:'0',points:'1400',incomings:'0',date_started:String(S-6*86400)},village:{id:50001,name:'A',x:355,y:612,wood:9000,stone:9000,iron:9000,wood_prod:0.077,stone_prod:0.075,iron_prod:0.075,storage_max:20000,pop:550,pop_max:729,buildings:{main:'10',farm:'9',storage:'9',wall:'9',stone:'11',wood:'11',iron:'11'}}};
  window.GM_getValue=(k,v)=>k in store?store[k]:v;window.GM_setValue=(k,v)=>store[k]=v;window.GM_notification=()=>{};
  const s=document.createElement('script');s.textContent=src;document.head.appendChild(s);},[src,mode]);
 await p.waitForTimeout(1200);
 const r=await p.evaluate(()=>{const row=document.getElementById('main_buildrow_stone');return row&&{hl:row.classList.contains('tbp-buildhl'),btn:!!row.querySelector('a.tbp-buildbtn'),txt:row.textContent.replace(/\s+/g,' ').trim(),bg:getComputedStyle(row.cells[0]).backgroundColor,ol:getComputedStyle(row).outlineColor}});
 console.log(mode,JSON.stringify(r));
 const row=await p.$('#main_buildrow_stone');if(row)await row.screenshot({path:path.join(out,`main_${mode}.png`)});
 await p.screenshot({path:path.join(out,`main_${mode}_full.png`)});await ctx.close();}
 // Obra adicionada pelo jogo (ajax): o painel passa logo à obra seguinte do plano, sem esperar pela releitura agrupada
 {
  const jq=fs.readFileSync(require.resolve('jquery/dist/jquery.min.js'),'utf8');let bad=0;
  const ctx=await b.newContext({viewport:{width:1400,height:900}});const p=await ctx.newPage();p.on('pageerror',e=>{bad++;console.log('PAGEERR',e.message)});const hits=[];
  await p.route('**/game.php*',r=>{const u=r.request().url();if(/ajax/.test(u)){hits.push(u);return r.fulfill({contentType:'application/json',body:'{"success":true}'});}r.fulfill({contentType:'text/html',body:`<!doctype html><html><head><meta charset="utf-8"></head><body><div id="content_value">${body}</div></body></html>`})});
  await p.route('**/map/village.txt',r=>r.fulfill({body:''}));
  await p.goto('https://pt119.tribalwars.com.pt/game.php?village=50001&screen=main');
  await p.evaluate(([src,jq])=>{const S=Math.floor(Date.now()/1000);const store={tbp_auto:false,plan_50001:{steps:[{t:'build',b:'stone',lvl:12},{t:'build',b:'farm',lvl:10}]}};window.__st=store;
   const j=document.createElement('script');j.textContent=jq;document.head.appendChild(j);window.UI={SuccessMessage:()=>{},ErrorMessage:()=>{}};
   window.game_data={device:'desktop',screen:'main',player:{id:9,ally:'0',points:'1400',incomings:'0',date_started:String(S-6*86400)},village:{id:50001,name:'A',x:355,y:612,wood:9000,stone:9000,iron:9000,wood_prod:0.077,stone_prod:0.075,iron_prod:0.075,storage_max:20000,pop:550,pop_max:729,buildings:{main:'10',farm:'9',storage:'9',wall:'9',stone:'11',wood:'11',iron:'11'}}};
   window.GM_getValue=(k,v)=>k in store?store[k]:v;window.GM_setValue=(k,v)=>store[k]=v;window.GM_notification=()=>{};
   const s=document.createElement('script');s.textContent=src;document.head.appendChild(s);},[src,jq]);
  await p.waitForTimeout(1200);
  const big=()=>p.evaluate(()=>{const e=document.querySelector('#tbp-ctx .big');return e?e.textContent.replace(/\s+/g,' ').trim():''});
  const before=await big();
  await p.evaluate(()=>$.ajax({url:'game.php?village=50001&screen=main&ajaxaction=upgrade_building&type=main',method:'POST',data:{id:'stone'},success:()=>{const q=document.getElementById('buildqueue');const tr=document.createElement('tr');tr.className='sortable_row buildorder_stone';tr.innerHTML='<td> Poço de Argila<br> Nível 12 </td><td><span class="timer">1:00:00</span></td><td></td><td>hoje</td><td></td>';q.appendChild(tr);}}));
  await p.waitForTimeout(400);const after=await big();
  const hl=await p.evaluate(()=>[...document.querySelectorAll('.tbp-buildhl')].map(r=>r.id));const ok1=/12/.test(before)&&/10/.test(after)&&after!==before&&!hl.includes('main_buildrow_stone')&&hl.length<=1;console.log('marca verde',JSON.stringify(hl));
  console.log((ok1&&!bad?'ok   ':'FALHOU ')+'principal: obra adicionada pelo jogo passa logo à seguinte do plano',JSON.stringify([before,after,hits.length]));
  await p.evaluate(()=>{const q=document.getElementById('buildqueue');const tr=document.createElement('tr');tr.className='sortable_row buildorder_farm';tr.innerHTML='<td> Fazenda<br> Nível 10 </td><td></td><td></td><td></td><td></td>';q.appendChild(tr);});
  await p.waitForTimeout(1300);const t3=await p.evaluate(()=>document.getElementById('tbp-ctx').innerText.replace(/\s+/g,' '));const ok2=/Sem obras pendentes/.test(t3);
  console.log((ok2?'ok   ':'FALHOU ')+'principal: fila mudada na página (sem ajax) também atualiza o painel',t3.slice(0,120));
  await ctx.close();if(!ok1||!ok2||bad){await b.close();process.exit(1);}
 }
 await b.close();})();
