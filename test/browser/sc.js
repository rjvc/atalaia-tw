// Envio de buscas: o aviso "Lançar busca" some logo que o jogo aceita o envio, sem pedidos extra ao servidor,
// e a página da busca não volta a gravar os dados velhos de quando abriu.
const {chromium, devices}=require('playwright');const fs=require('fs');
const src=fs.readFileSync(require('path').resolve(__dirname, '../..') + '/' + 'atalaia.user.js','utf8'),jq=fs.readFileSync(require.resolve('jquery/dist/jquery.min.js'),'utf8');
let bad=0;const ok=(c,m,x)=>{console.log((c?'ok   ':'FALHA ')+m+(c?'':' '+JSON.stringify(x)));if(!c)bad++;};
(async()=>{
 const b=await chromium.launch({executablePath:''+(process.env.CHROME||'/usr/bin/google-chrome')+'',args:['--no-sandbox']});
 const run=async(screen,reply)=>{
  const ctx=await b.newContext({...devices['Desktop Chrome']});const p=await ctx.newPage();const hits=[];p.on('pageerror',e=>console.log('PAGEERR',e.message));
  const S=Math.floor(Date.now()/1000);
  const squad=(i)=>`{"option_id":${i+1},"is_locked":${i>1},"unlock_time":null,"scavenging_squad":null,"loot_factor":${[0.1,0.25,0.5,0.75][i]},"unlock_cost":{"wood":0,"stone":0,"iron":0},"unlock_duration_seconds":0}`;
  const page=`<!doctype html><html><body><div id="content_value"><div id="scavenge_screen">x</div><script>var v={"unit_counts_home":{"spear":300,"sword":0,"light":0},"options":{${[0,1,2,3].map(i=>'"'+(i+1)+'":'+squad(i)).join(',')}}};var c={"duration_exponent":0.45,"duration_initial_seconds":1800,"duration_factor":0.8};</script></div></body></html>`;
  await p.route('**/game.php*',r=>{const u=r.request().url();hits.push((u.match(/screen=\w+/)||['?'])[0]);if(/scavenge_api/.test(u))return r.fulfill({contentType:'application/json',body:reply});if(/ajax/.test(u))return r.fulfill({contentType:'application/json',body:'{}'});r.fulfill({contentType:'text/html',body:page})});
  await p.goto('https://pt119.tribalwars.com.pt/game.php?village=50001&screen='+screen);
  await p.evaluate(([src,jq,screen,S])=>{const now=Date.now();const store={tbp_auto:false,tbp_tab:'agora',d_main_50001:{t:now,q:{},qEnd:0},d_barracks_50001:{t:now,tot:{},qEnd:0},d_scav_50001:{t:now,home:{spear:300},opts:[{locked:false},{locked:false},{locked:true},{locked:true}]}};
   window.__st=store;const j=document.createElement('script');j.textContent=jq;document.head.appendChild(j);window.UI={SuccessMessage:()=>{},ErrorMessage:()=>{}};
   window.game_data={device:'desktop',screen:screen.split('&')[0],mode:screen.includes('scavenge')?'scavenge':null,player:{id:9,points:'600',incomings:'0',date_started:String(S-6*86400)},village:{id:50001,name:'A',x:355,y:612,wood:100,stone:100,iron:100,wood_prod:0.08,stone_prod:0.08,iron_prod:0.06,storage_max:4247,pop:440,pop_max:600,buildings:{main:'10',farm:'8',storage:'8',wall:'10',stable:'3',smith:'5',barracks:'5',place:'1'}}};
   window.GM_getValue=(k,v)=>k in store?store[k]:v;window.GM_setValue=(k,v)=>store[k]=v;window.GM_notification=()=>{};
   const s=document.createElement('script');s.textContent=src;document.head.appendChild(s);},[src,jq,screen,S]);
  await p.waitForTimeout(800);hits.length=0;
  const txt=()=>p.evaluate(()=>document.querySelector('#tbp-body').innerText.replace(/\s+/g,' '));
  const before=await txt();
  await p.evaluate(()=>{const d={};[[0,1,120],[1,2,180]].forEach(([k,o,n])=>{d[`squad_requests[${k}][village_id]`]=50001;d[`squad_requests[${k}][candidate_squad][unit_counts][spear]`]=n;d[`squad_requests[${k}][candidate_squad][carry_max]`]=n*25;d[`squad_requests[${k}][option_id]`]=o;d[`squad_requests[${k}][use_premium]`]=false;});$.post('game.php?village=50001&screen=scavenge_api&ajaxaction=send_squads',d);});
  await p.waitForTimeout(400);const after=await txt();const st=await p.evaluate(()=>JSON.parse(JSON.stringify((window.__st['pt119:d_scav_50001']||window.__st.d_scav_50001))));
  // a página da busca muda (contadores): não pode voltar a gravar os dados de quando abriu
  await p.evaluate(()=>{const c=document.querySelector('#content_value');for(let i=0;i<5;i++)c.appendChild(document.createElement('span'));});
  await p.waitForTimeout(1500);const st2=await p.evaluate(()=>JSON.parse(JSON.stringify((window.__st['pt119:d_scav_50001']||window.__st.d_scav_50001))));
  await ctx.close();return {before,after,st,st2,hits:[...hits]};
 };
 for(const screen of ['overview_villages','place&mode=scavenge']){
  const r=await run(screen,'{"squad_responses":[{"success":true},{"success":true}]}');
  ok(/Lançar busca/.test(r.before),screen+': antes há "Lançar busca"',r.before.slice(0,200));
  ok(!/Lançar busca/.test(r.after),screen+': o aviso some em menos de meio segundo',r.after.slice(0,200));
  ok(r.st.home.spear===0&&r.st.opts[0].ret>Date.now()&&r.st.opts[1].units.spear===180,screen+': tropas fora e opções ocupadas',r.st);
  ok(r.st2.home.spear===0,screen+': a página não regrava os dados velhos',r.st2.home);
  ok(r.hits.filter(h=>!/scavenge_api/.test(h)).length===0,screen+': nenhum pedido extra ao servidor',r.hits);
 }
 const e=await run('overview_villages','{"error":["Não há tropas suficientes"]}');
 ok(/Lançar busca/.test(e.after)&&e.st.home.spear===300,'erro do jogo: o aviso fica',e.after.slice(0,200));
 ok(e.hits.filter(h=>!/scavenge_api/.test(h)).length<=1,'erro do jogo: no máximo uma leitura da busca',e.hits);
 await b.close();console.log(bad?'FALHOU '+bad:'todas as verificações passaram');process.exit(bad?1:0);})();
