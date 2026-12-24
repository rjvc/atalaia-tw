// Computador: o painel fica sempre do mesmo lado (direito), seja qual for a largura da página do jogo. As Visualizações
// têm tabelas mais largas do que o resto e o painel saltava para a esquerda. CHROME=/caminho/chrome node test/browser/lado.js
const {chromium}=require('playwright');const fs=require('fs');const path=require('path');
const src=fs.readFileSync(path.resolve(__dirname,'../..')+'/atalaia.user.js','utf8');
(async()=>{
 const b=await chromium.launch({executablePath:''+(process.env.CHROME||'/usr/bin/google-chrome')+'',args:['--no-sandbox']});
 let bad=0,n=0;const canto={};
 for(const vw of [1366,1536,1875,1920,2560])for(const w of [850,1000,1180,1206,1207,1250,1400])for(const off of [0,54])for(const mini of [false,true]){
  if(w+off>vw-20)continue; // off: o jogo pode estar deslocado para a direita (ícones das missões à esquerda)
  const p=await b.newPage({viewport:{width:vw,height:900}});const errs=[];p.on('pageerror',e=>errs.push(e.message));
  await p.route('**/map/*',r=>r.fulfill({contentType:'text/plain',body:''}));
  await p.route('**/game.php*',r=>r.fulfill({contentType:'text/html',body:`<!doctype html><html><head><meta charset="utf-8"></head><body style="margin:0;padding-left:${off}px"><div id="topContainer" style="height:50px"></div><table id="contentContainer" style="width:${w}px;margin:0 auto"><tr><td id="content_value" style="height:600px">x</td></tr></table></body></html>`}));
  await p.goto('https://pt119.tribalwars.com.pt/game.php?village=50001&screen=overview_villages&mode=prod');
  await p.evaluate(([src,mini])=>{const S=Math.floor(Date.now()/1000),store={tbp_auto:false,tbp_min:mini};
   window.UI={SuccessMessage:()=>{},ErrorMessage:()=>{}};
   window.game_data={device:'desktop',screen:'overview_villages',mode:'prod',player:{id:9,ally:'0',points:'437',incomings:'0',villages:'1',date_started:String(S-6*86400)},village:{id:50001,name:'A',x:355,y:612,wood:900,stone:900,iron:900,wood_prod:0.08,stone_prod:0.08,iron_prod:0.08,storage_max:9000,pop:300,pop_max:900,buildings:{main:'10',farm:'10',storage:'10',wood:'10',stone:'10',iron:'10'}}};
   window.GM_getValue=(k,v)=>k in store?store[k]:v;window.GM_setValue=(k,v)=>store[k]=v;window.GM_notification=()=>{};
   const s=document.createElement('script');s.textContent=src;document.head.appendChild(s);},[src,mini]);
  await p.waitForTimeout(800);
  const r=await p.evaluate(()=>{const x=document.getElementById('tbp').getBoundingClientRect(),c=document.getElementById('contentContainer').getBoundingClientRect();return {l:Math.round(x.left),r:Math.round(innerWidth-x.right),w:Math.round(x.width),c:Math.round(c.right),t:Math.round(x.top),b:Math.round(innerHeight-x.bottom)};});
  n++;const free=vw-r.c;
  // à direita, junto à borda; e sem tapar a página quando há espaço para o painel (280 px + margens)
  const k=vw+(mini?'m':'a'),q=r.t<100?'cima':'baixo';canto[k]=canto[k]||q; // o canto só depende da janela, não da página
  if(errs.length||canto[k]!==q||r.r<0||r.r>20||(free>=300&&r.l<r.c)){bad++;console.log('FALHA',vw,w,'+'+off,q,mini?'min':'aberto','livre',free,JSON.stringify(r),errs.join('|'));}
  await p.close();
 }
 await b.close();console.log(`${n} combinações, ${bad} falhas`);process.exit(bad?1:0);})();
