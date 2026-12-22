// Blindagem da interface: o painel, o cabeçalho, a navegação e o menu "Ecrãs" ficam sempre dentro da parte visível.
// Vários ecrãs (telemóvel de pé e deitado, tablet, portátil, monitor), com e sem doctype (a versão móvel do jogo não tem),
// aberto e minimizado, todos os separadores, zoom no telemóvel, posição e tamanho guardados fora do ecrã, página rolada.
// CHROME=/caminho/chrome node test/browser/ui.js [pasta-das-imagens]
const {chromium}=require('playwright');const fs=require('fs');const path=require('path');
const src=fs.readFileSync(path.resolve(__dirname,'../..')+'/atalaia.user.js','utf8');const out=process.argv[2]||'';
const VP=[[320,568,1],[360,640,1],[412,915,1],[768,1024,1],[915,412,1],[1024,600,0],[1366,768,0],[1920,1080,0],[800,500,0]];
(async()=>{
 const b=await chromium.launch({executablePath:''+(process.env.CHROME||'/usr/bin/google-chrome')+'',args:['--no-sandbox']});
 let fails=0,checks=0;const bad=[];
 const cases=[];
 for(const [w,h,touch] of VP)for(const quirks of [false,true])for(const mini of [false,true])for(const zoom of (w<700?[1,1.75,'larga']:[1]))for(const saved of (w<700?[false]:[false,true]))cases.push({w,h,touch,quirks,mini,zoom,saved});
 for(const [w,h,touch] of VP)for(const quirks of [false,true])for(const zoom of (w<700?[1,1.75]:[1]))cases.push({w,h,touch,quirks,mini:false,zoom,saved:false,lang:'en'}); // painel em inglês (textos mais compridos)
 for(const c of cases){
  const mob=c.w<700;
  const ctx=await b.newContext({viewport:{width:c.w,height:c.h},isMobile:!!c.touch,hasTouch:!!c.touch,deviceScaleFactor:c.touch?2:1});
  const p=await ctx.newPage();const errs=[];p.on('pageerror',e=>errs.push(e.message));
  await p.route('**/map/*',r=>r.fulfill({contentType:'text/plain',body:''}));
  await p.route('**/game.php*',r=>r.fulfill({contentType:'text/html',body:`${c.quirks?'':'<!doctype html>'}<html><head><meta charset="utf-8"><meta name="viewport" content="width=device-width"></head><body style="margin:0;background:#c9a86a"><div id="topContainer" style="height:${mob?90:130}px;background:#3b2a14"></div><table id="contentContainer" style="width:${c.zoom==='larga'?'640px':mob?'100%':'1070px'};margin:0 auto"><tr><td><div id="content_value" style="height:3000px;background:#f4e4bc">jogo</div></td></tr></table></body></html>`}));
  await p.goto('https://pt119.tribalwars.com.pt/game.php?village=50001&screen=overview');
  await p.evaluate(([src,c,mob])=>{const S=Math.floor(Date.now()/1000),now=Date.now();
   const store={tbp_auto:false,tbp_min:c.mini,...(c.lang?{tbp_lang:c.lang}:{}),'pt119:plan_50001':{sleep:[1,10],steps:[{t:'build',b:'wall',lvl:12},{t:'unit',u:'sword',n:60},{t:'note',txt:'Nota'}]},'pt119:d_barracks_50001':{t:now,tot:{spear:135,sword:57},qEnd:now+3600000,q:{sword:26}}};
   if(c.saved){store.tbp_pos={x:3000,y:2000};store.tbp_size={w:900,h:1500};}
   window.UI={SuccessMessage:()=>{},ErrorMessage:()=>{}};
   window.game_data={device:mob?'mobile':'desktop',screen:'overview',player:{id:9,ally:'0',points:'437',incomings:'0',villages:'1',date_started:String(S-6*86400)},village:{id:50001,name:'A',x:355,y:612,wood:900,stone:900,iron:900,wood_prod:0.08,stone_prod:0.08,iron_prod:0.06,storage_max:4247,pop:440,pop_max:600,buildings:{main:'10',farm:'8',storage:'8',wall:'10',stable:'3',smith:'5',barracks:'5',market:'1'}}};
   window.GM_getValue=(k,v)=>k in store?store[k]:v;window.GM_setValue=(k,v)=>store[k]=v;window.GM_notification=()=>{};
   const s=document.createElement('script');s.textContent=src;document.head.appendChild(s);},[src,c,mob]);
  await p.waitForTimeout(900);
  if(typeof c.zoom==='number'&&c.zoom!==1){const cdp=await ctx.newCDPSession(p);await cdp.send('Emulation.setPageScaleFactor',{pageScaleFactor:c.zoom});}
  await p.evaluate(()=>window.scrollTo(0,1200));await p.waitForTimeout(400);
  const look=async(tag)=>{const r=await p.evaluate(()=>{
    const v=visualViewport,vis={l:v.offsetLeft,t:v.offsetTop,r:v.offsetLeft+v.width,b:v.offsetTop+v.height};
    const R=e=>{if(!e)return null;const x=e.getBoundingClientRect();return x.width&&x.height?{l:x.left,t:x.top,r:x.right,b:x.bottom}:null;};
    const box=document.getElementById('tbp'),go=document.getElementById('tbp-go');
    return {vis,box:R(box),head:R(box&&box.querySelector('h4')),nav:box.classList.contains('min')?null:R(document.getElementById('tbp-tabs')),go:go&&!go.hidden?R(go):null};});
   const inside=(x)=>!x||(x.l>=r.vis.l-1&&x.t>=r.vis.t-1&&x.r<=r.vis.r+1&&x.b<=r.vis.b+1);
   for(const k of ['box','head','nav','go']){checks++;if(!inside(r[k])){fails++;bad.push(`${tag} ${k} fora: ${JSON.stringify(r[k])} vis=${JSON.stringify(r.vis)}`);}}
   if(!r.box||!r.head){fails++;bad.push(tag+' painel invisível');}
  };
  const tag=`${c.w}x${c.h}${c.quirks?' quirks':''}${c.mini?' min':''}${c.zoom!==1?' zoom-'+c.zoom:''}${c.lang?' '+c.lang:''}${c.saved?' guardado-fora':''}`;
  await look(tag);
  if(!c.mini){
   const tabs=await p.$$eval('#tbp-tabs [data-tab]',bs=>bs.map(x=>x.dataset.tab));
   for(const t of tabs){
    await p.evaluate(t=>{const x=document.querySelector(`#tbp-tabs [data-tab="${t}"]`);x&&x.click();},t);await p.waitForTimeout(250);
    await look(tag+' sep:'+t);
    const goOpen=await p.evaluate(()=>{const g=document.getElementById('tbp-go');return !!(g&&!g.hidden);});
    if(goOpen){await p.evaluate(()=>{const g=document.getElementById('tbp-go');g.hidden=true;});}
   }
  } else {
   // tocar no balão abre e o painel aberto também cabe
   await p.evaluate(()=>{const h=document.querySelector('#tbp h4');const m=document.getElementById('tbp-min');(window.matchMedia('(max-width: 700px)').matches?h:m).click();});await p.waitForTimeout(400);
   await look(tag+' aberto');
  }
  if(errs.length){fails++;bad.push(tag+' erros: '+errs.join(' | '));}
  if(out&&(c.zoom!==1||c.saved||c.w===320||c.lang))await p.screenshot({path:path.join(out,'ui_'+tag.replace(/[^\w.]+/g,'_')+'.png')});
  await ctx.close();
 }
 await b.close();
 bad.forEach(x=>console.log('FALHA',x));
 console.log(`${cases.length} combinações, ${checks} verificações, ${fails} falhas`);process.exit(fails?1:0);})();
