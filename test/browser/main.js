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
 await b.close();})();
