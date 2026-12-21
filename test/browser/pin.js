// Telemóvel: o balão minimizado e o painel ficam presos à parte visível do ecrã, com zoom, depois de rolar
// e quando o body do jogo tem transform. CHROME=/caminho/chrome node test/browser/pin.js [pasta-das-imagens]
const {chromium, devices}=require('playwright');const fs=require('fs');const path=require('path');
const src=fs.readFileSync(path.resolve(__dirname,'../..')+'/atalaia.user.js','utf8');const out=process.argv[2]||'.';
(async()=>{
 const b=await chromium.launch({executablePath:''+(process.env.CHROME||'/usr/bin/google-chrome')+'',args:['--no-sandbox']});
 let fails=0;
 for (const [mini,zoom,trap,quirks] of [[true,1,false],[true,1.6,false],[true,1,true],[false,1.6,false],[false,1,false,true],[true,1,false,true],[false,1.6,false,true]]) {
  const ctx=await b.newContext({...devices['Pixel 7']});const p=await ctx.newPage();
  p.on('pageerror',e=>{fails++;console.log('PAGEERR',e.message)});
  await p.route('**/*',r=>r.fulfill({contentType:'text/html',body:`${quirks?"":"<!doctype html>"}<html><head><meta name="viewport" content="width=device-width"></head><body class="mobile" style="margin:0${trap?';transform:translateZ(0)':''}"><div style="height:120px;background:#3b2a14"></div><div id="content_value" style="height:3000px;background:linear-gradient(#f4e4bc,#c9a86a)">overview</div></body></html>`}));
  await p.goto('https://pt119.tribalwars.com.pt/game.php?village=50001&screen=overview');
  await p.evaluate(([src,mini])=>{const S=Math.floor(Date.now()/1000);const store={tbp_min:mini,tbp_auto:false};
   window.game_data={device:'mobile',screen:'overview',player:{id:9,points:'600',incomings:'0',date_started:String(S-6*86400)},village:{id:50001,name:'A',x:355,y:612,wood:900,stone:900,iron:900,wood_prod:0.08,stone_prod:0.08,iron_prod:0.06,storage_max:4247,pop:440,pop_max:600,buildings:{main:'10',farm:'8',storage:'8',wall:'10',stable:'3',smith:'5'}}};
   window.GM_getValue=(k,v)=>k in store?store[k]:v;window.GM_setValue=(k,v)=>store[k]=v;window.GM_notification=()=>{};
   const s=document.createElement('script');s.textContent=src;document.head.appendChild(s);},[src,mini]);
  await p.waitForTimeout(800);
  if (zoom!==1){const c=await ctx.newCDPSession(p);await c.send('Emulation.setPageScaleFactor',{pageScaleFactor:zoom});}
  await p.evaluate(()=>window.scrollTo(0,1200));await p.waitForTimeout(500);
  const r=await p.evaluate(()=>{const v=visualViewport,e=document.getElementById('tbp').getBoundingClientRect();
   return {vv:[v.offsetLeft,v.offsetTop,v.width,v.height,v.scale].map(x=>Math.round(x*10)/10),box:[e.left,e.top,e.right,e.bottom].map(Math.round),parent:document.getElementById('tbp').parentElement.tagName};});
  const [ol,ot,w,h]=r.vv,[l,t,rr,bb]=r.box;
  const inside=l>=ol-1&&rr<=ol+w+1&&t>=ot-1&&bb<=ot+h+1, nearBottom=Math.abs(ot+h-bb)<(mini?40:4);
  const ok=inside&&nearBottom; if(!ok)fails++;
  console.log(ok?'OK  ':'FALHA',`min=${mini} zoom=${zoom} transform=${trap} quirks=${!!quirks}`,JSON.stringify(r));
  await p.screenshot({path:path.join(out,`pin_${mini?"min":"open"}_${zoom}_${trap?"trap":"ok"}${quirks?"_q":""}.png`)});
  await ctx.close();
 }
 await b.close();console.log(fails?fails+' falhas':'tudo certo');process.exit(fails?1:0);})();
