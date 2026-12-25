// Telemóvel: os ícones fixos do jogo no fundo do ecrã (baú, relatórios, correio) não podem tapar os separadores do painel,
// e o botão Construir do painel tem de ser fácil de tocar. CHROME=/caminho/chrome node test/browser/fundo.js [pasta-das-imagens]
const {chromium,devices}=require('playwright');const fs=require('fs');const path=require('path');
const root=path.resolve(__dirname,'../..'),out=process.argv[2]||'';const src=fs.readFileSync(root+'/atalaia.user.js','utf8');
const list=fs.readFileSync(root+'/test/fixtures/main-movel.html','utf8');
(async()=>{
 const b=await chromium.launch({executablePath:''+(process.env.CHROME||'/usr/bin/google-chrome')+'',args:['--no-sandbox']});let bad=0;
 for(const quirks of [false,true])for(const [late,icons,zoom] of [[0,0,1],[0,30,1],[0,48,1],[1500,48,1],[0,48,1.5]]){
  const ctx=await b.newContext({...devices['Pixel 7']});const p=await ctx.newPage();p.on('pageerror',e=>{bad++;console.log('PAGEERR',e.message)});
  await p.route('**/map/*',r=>r.fulfill({contentType:'text/plain',body:''}));
  await p.route('**/game.php*',r=>r.fulfill({contentType:'text/html',body:`${quirks?'':'<!doctype html>'}<html><head><meta charset="utf-8"><meta name="viewport" content="width=device-width"></head><body style="margin:0"><div style="min-height:3000px">${list}<a id="main_buildlink_wood_12" class="btn btn-build" data-building="wood" href="#">Nível 12</a></div></body></html>`}));
  await p.goto('https://pt119.tribalwars.com.pt/game.php?village=50001&screen=main');
  await p.evaluate(([src,late,icons])=>{const S=Math.floor(Date.now()/1000);const store={tbp_auto:false,tbp_min:false,plan_50001:{steps:[{t:'build',b:'wood',lvl:12}]}};
   window.UI={SuccessMessage:()=>{},ErrorMessage:()=>{}};
   window.game_data={device:'mobile',screen:'main',player:{id:9,ally:'0',points:'1400',incomings:'0',date_started:String(S-6*86400)},village:{id:50001,name:'A',x:355,y:612,wood:9000,stone:9000,iron:9000,wood_prod:0.077,stone_prod:0.075,iron_prod:0.075,storage_max:20000,pop:550,pop_max:729,buildings:{main:'10',farm:'9',storage:'9',market:'3',wall:'9',stone:'11',wood:'11',iron:'11'}}};
   window.GM_getValue=(k,v)=>k in store?store[k]:v;window.GM_setValue=(k,v)=>store[k]=v;window.GM_notification=()=>{};
   if(icons)setTimeout(()=>{const f=document.createElement('div');f.id='icones';f.style.cssText='position:fixed;right:0;bottom:0;z-index:99999;display:flex';f.innerHTML=`<i style="width:36px;height:${icons}px;background:#963;border:1px solid"></i>`.repeat(3);document.body.appendChild(f);},late);
   const s=document.createElement('script');s.textContent=src;document.head.appendChild(s);},[src,late,icons]);
  if(zoom!==1){const c=await ctx.newCDPSession(p);await c.send('Emulation.setPageScaleFactor',{pageScaleFactor:zoom});await p.waitForTimeout(200);await p.evaluate(()=>window.scrollTo(0,1200));}
  await p.waitForTimeout(2900);
  const r=await p.evaluate(()=>{const q=e=>{const x=e.getBoundingClientRect();return [x.left,x.top,x.right,x.bottom].map(Math.round)};const ic=document.getElementById('icones'),I=ic&&q(ic),bn=document.getElementById('tbp-bnow'),box=q(document.getElementById('tbp')),v=visualViewport;
   const cover=[...document.querySelectorAll('#tbp-tabs button')].filter(t=>{const x=q(t);return I&&x[2]>I[0]&&x[0]<I[2]&&x[3]>I[1]+1&&x[1]<I[3];}).length;
   return {cover,I,box,bn:bn&&bn.offsetHeight,out:box[3]>v.offsetTop+v.height+1||box[1]<v.offsetTop-1,pad:document.getElementById('tbp-tabs').style.paddingBottom};});
  const ok=!r.cover&&r.bn>=40&&!r.out&&(icons>0||!r.pad);if(!ok)bad++;
  console.log(ok?'ok   ':'FALHA',JSON.stringify({quirks,late,icons,zoom,...r}));
  if(out)await p.screenshot({path:path.join(out,`fundo_${+quirks}_${late}_${icons}_${zoom}.png`)});
  await ctx.close();
 }
 await b.close();console.log(bad+' falhas');process.exit(bad?1:0);})();
