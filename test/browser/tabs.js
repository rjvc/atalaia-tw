const {chromium, devices}=require('playwright');const fs=require('fs');
const src=fs.readFileSync(require('path').resolve(__dirname, '../..') + '/' + 'atalaia.user.js','utf8');
const plan=JSON.parse(fs.readFileSync(require('path').resolve(__dirname, '../..') + '/' + 'plano-pt119.json','utf8'));
(async()=>{
 const b=await chromium.launch({executablePath:''+(process.env.CHROME||'/usr/bin/google-chrome')+'',args:['--no-sandbox']});
 const mode=process.argv[2]||'mobile';
 const ctx=await b.newContext(mode==='mobile'?{...devices['Pixel 7']}:{viewport:{width:1860,height:960}});const p=await ctx.newPage();
 p.on('pageerror',e=>console.log('PAGEERR',e.message));p.on('console',m=>{if(m.type()==='error'&&!/Failed to load/.test(m.text()))console.log('CONSOLE',m.text())});
 await p.route('**/game.php*',r=>r.fulfill({contentType:'text/html',body:`<!doctype html><html><head><meta name="viewport" content="width=device-width"></head><body style="margin:0;background:#c9b48a"><div id="topContainer" style="height:50px;background:#7a1d0d"></div>${mode==='mobile'?'<div id="mobileContent"><div id="content_value" style="height:1500px">jogo</div></div><div id="contentContainer"></div>':'<table id="contentContainer" style="width:1070px;margin:0 auto;height:870px;background:#f4e4bc"><tr><td><div id="content_value">jogo</div></td></tr></table>'}</body></html>`}));
 await p.goto('https://pt119.tribalwars.com.pt/game.php?village=50001&screen=overview');
 await p.evaluate(([src,plan,mode])=>{const S=Math.floor(Date.now()/1000),now=Date.now();const store={tbp_auto:false,plan_50001:plan,
  d_scav_50001:{t:now,home:{spear:40,sword:20,light:12,spy:15},opts:[{locked:false,ret:now+1800000,units:{spear:70,sword:40}},{locked:false},{locked:true,unlock:{c:[250,300,200],dur:3600}},{locked:true}]},
  d_main_50001:{t:now,q:{wall:10},qEnd:now+3600000},d_barracks_50001:{t:now,tot:{spear:110,sword:60},qEnd:0},d_stable_50001:{t:now,tot:{spy:15,light:12},qEnd:0},d_smith_50001:{t:now,lv:{light:[1,1]},qEnd:0},d_cmds_50001:{t:now,out:[{end:now+900000,type:'ataque',to:'349|610'}]},rewards_50001:{r:[2400,2400,1600],t:now,b:16},d_inc_50001:{t:now,out:[{id:'901',end:now+40*60000,from:[362,615],to:[355,612],player:'Vizinho Mau',label:'Ataque'},{id:'902',end:now+70*60000,from:[350,609],to:[355,612],player:'Outro',label:'Ataque'}]},tbp_seen:{'901':{R:40*60,t:now},'902':{R:70*60,t:now}},map_50001:{t:now,R:15,myPts:1400,ring:[],big:[],bonus:[],players:[],tribes:[],nPlayers:0,threats:[{id:5,name:'Grandalhao',tag:'LOL',pts:9800,d:6.3,grow:420}],conq:[{id:77,x:359,y:618,d:7.2,t:now-5*3600000,by:'Grandalhao',byId:5,byPts:9800,fromBarb:true}]}};
  window.UI={SuccessMessage:()=>{},ErrorMessage:()=>{}};
  window.game_data={device:mode,screen:'overview',player:{id:9,ally:'0',points:'1400',incomings:'2',date_started:String(S-6*86400)},village:{id:50001,name:'Aldeia Exemplo',x:355,y:612,wood:1935,stone:1481,iron:132,wood_prod:0.077,stone_prod:0.075,iron_prod:0.075,storage_max:5222,pop:550,pop_max:729,buildings:{main:'10',farm:'9',storage:'9',wall:'9',stable:'3',smith:'5',barracks:'5',place:'1',wood:'11',stone:'11',iron:'8',hide:'3',market:'1',statue:'1'}}};
  window.GM_getValue=(k,v)=>k in store?store[k]:v;window.GM_setValue=(k,v)=>store[k]=v;window.GM_notification=()=>{};
  const s=document.createElement('script');s.textContent=src;document.head.appendChild(s);},[src,plan,mode]);
 await p.waitForTimeout(900);
 const r=await p.evaluate(()=>{const b=document.getElementById('tbp').getBoundingClientRect();const c=document.getElementById('contentContainer').getBoundingClientRect();return {box:[b.x,b.y,b.width,b.height].map(Math.round),overlap:b.x<c.right&&b.right>c.x}});
 console.log(mode,JSON.stringify(r));
 for (const t of ['agora','tropas','mapa','evol','plano','envio']) { await p.click(`[data-tab="${t}"]`); await p.waitForTimeout(250);
   const ov=await p.evaluate(()=>{const wc=document.querySelector('#tbp .widget_content');const bad=[...document.querySelectorAll('#tbp-body *')].filter(e=>{const r=e.getBoundingClientRect();return r.width&&r.right>wc.getBoundingClientRect().right+1}).map(e=>e.tagName+'.'+e.className+':'+(e.id||'')).slice(0,4);const small=[...document.querySelectorAll('#tbp-body a,#tbp-body button,#tbp-body input,#tbp-body select,#tbp-body summary')].filter(e=>{const r=e.getBoundingClientRect();return r.width&&r.height<28}).length;return {overflow:bad,smallTargets:small,scrollH:wc.scrollHeight}});
   console.log(' ',t,JSON.stringify(ov),JSON.stringify(await p.evaluate(()=>{const b=document.getElementById('tbp').getBoundingClientRect();return [b.y,b.height].map(Math.round)})));
   await p.screenshot({path:`${mode}_${t}.png`}); }
 await b.close();})();
