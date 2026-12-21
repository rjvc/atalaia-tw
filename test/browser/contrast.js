const {chromium, devices}=require('playwright');const fs=require('fs');
const src=fs.readFileSync(require('path').resolve(__dirname, '../..') + '/' + 'atalaia.user.js','utf8');
// CSS hostil a imitar a versão móvel do jogo: cabeçalhos transparentes e links brancos
const hostile='th{background:transparent;color:#fff} th a, a{color:#fff} td{color:#ddd} .vis td{background:#f4e4bc}';
(async()=>{
 const b=await chromium.launch({executablePath:''+(process.env.CHROME||'/usr/bin/google-chrome')+'',args:['--no-sandbox']});
 const pages=[['overview',''],['am_farm',''],['train',''],['main',''],['place','scavenge']];
 let bad=[];
 for (const dev of ['mobile','desktop']) for (const [sc,md] of pages) {
  const ctx=await b.newContext(dev==='mobile'?{...devices['Pixel 7']}:{viewport:{width:1860,height:960}});const p=await ctx.newPage();
  const fx=n=>fs.readFileSync(require('path').resolve(__dirname, '../..') + '/' + 'test/fixtures/'+n,'utf8');
  const body={overview:fx('overview.html'),am_farm:fx('am_farm.html'),train:fx('train.html'),main:fx('main.html'),place:fx('scavenge.html')}[sc].replace(/ENDTIME\d|RET\d/g,String(Math.floor(Date.now()/1000)+600));
  await p.route('**/game.php*',r=>r.fulfill({contentType:'text/html',body:`<!doctype html><html><head><meta charset="utf-8"><meta name="viewport" content="width=device-width"><style>${hostile}</style></head><body>${body}</body></html>`}));
  await p.route('**/map/*',r=>r.fulfill({contentType:'text/plain',body:'1001,b,252,511,0,39,0\n'}));
  await p.goto(`https://pt119.tribalwars.com.pt/game.php?village=50001&screen=${sc}${md?'&mode='+md:''}`);
  await p.evaluate(([src,sc,dev])=>{const S=Math.floor(Date.now()/1000),now=Date.now();const store={tbp_auto:false,d_scav_50001:{t:now,home:{spear:4,light:1},opts:[{locked:false,ret:now+600000,units:{spear:90}},{locked:false},{locked:true,unlock:{c:[1,1,1],dur:60}},{locked:true}]},d_inc_50001:{t:now,out:[{id:'1',end:now+3600000,from:[362,615],to:[355,612],player:'X'}]},tbp_seen:{1:{R:3000,t:now}},map_50001:{t:now,R:15,myPts:437,ring:[[5,20,53]],big:[{id:1,x:360,y:615,p:174,d:5.8}],bonus:[{id:2,x:349,y:610,p:39,d:3.2,b:6}],players:[{id:5,name:'Z',pts:9000,d:6,grow:100,x:360,y:610,tag:'T',ally:'1'}],nPlayers:1,tribes:[{id:'1',tag:'T',n:1,pts:9000}],conq:[],threats:[{id:5,name:'Z',pts:9000,d:6,grow:100}]},plan_50001:{steps:[{t:'build',b:'stone',lvl:12},{t:'unit',u:'light',n:25}]}};
   window.UI={SuccessMessage:()=>{},ErrorMessage:()=>{}};window.Accountmanager={farm:{sendUnits(){return false}}};
   window.game_data={device:dev,screen:sc,player:{id:9,ally:'0',points:'437',incomings:'1',date_started:String(S-6*86400)},village:{id:50001,name:'A',x:355,y:612,wood:2494,stone:1841,iron:366,wood_prod:0.077,stone_prod:0.086,iron_prod:0.075,storage_max:6420,pop:575,pop_max:854,buildings:{main:'10',farm:'11',storage:'10',wall:'10',stable:'3',smith:'5',barracks:'5'}}};
   window.GM_getValue=(k,v)=>k in store?store[k]:v;window.GM_setValue=(k,v)=>store[k]=v;window.GM_notification=()=>{};
   const s=document.createElement('script');s.textContent=src;document.head.appendChild(s);},[src,sc,dev]);
  await p.waitForTimeout(700);
  const n=await p.$$eval('#tbp-tabs button',x=>x.length);
  for (let i=0;i<n;i++){ await p.click(`#tbp-tabs button >> nth=${i}`); await p.waitForTimeout(150);
   await p.evaluate(()=>document.querySelectorAll('#tbp summary').forEach(s=>{const d=s.parentElement;if(!d.open)d.open=true;}));
   const r=await p.evaluate(()=>{
    const lum=c=>{const m=c.match(/[\d.]+/g).map(Number);const [R,G,B]=m.slice(0,3).map(v=>{v/=255;return v<=0.03928?v/12.92:((v+0.055)/1.055)**2.4});return 0.2126*R+0.7152*G+0.0722*B};
    const bgOf=e=>{for(let x=e;x;x=x.parentElement){const c=getComputedStyle(x).backgroundColor;const m=c.match(/[\d.]+/g);if(m&&(m.length<4||+m[3]>0.5))return c;}return 'rgb(255,255,255)'};
    const out=[];const view=document.querySelector('#tbp-tabs .selected');
    document.querySelectorAll('#tbp th, #tbp td, #tbp a, #tbp b, #tbp span, #tbp label, #tbp summary, #tbp button, #tbp p').forEach(e=>{
     if(!e.offsetParent||!e.textContent.trim()||[...e.children].some(c=>c.textContent.trim()===e.textContent.trim()))return;
     const fg=getComputedStyle(e).color,bg=bgOf(e);const l1=lum(fg),l2=lum(bg);const cr=(Math.max(l1,l2)+0.05)/(Math.min(l1,l2)+0.05);
     if(cr<3.5) out.push((view?view.textContent.trim():'?')+': "'+e.textContent.trim().slice(0,25)+'" contraste '+cr.toFixed(1));});
    return out;});
   bad.push(...r.map(x=>dev+' '+sc+' / '+x));}
  await ctx.close();}
 bad=[...new Set(bad)];console.log(bad.length?bad.slice(0,40).join('\n'):'todos os textos com contraste >= 3,5');
 await b.close();})();
