const express=require('express'),cors=require('cors'),fs=require('fs'),path=require('path'),crypto=require('crypto');
const app=express(),PORT=process.env.PORT||3000,SEC=process.env.SESSION_SECRET||'sp_sec_26',ADM=process.env.ADMIN_PASSWORD||'admin123';
const CK=process.env.CINETPAY_API_KEY||'',CS=process.env.CINETPAY_SITE_ID||'',NPK=process.env.NOWPAYMENTS_API_KEY||'';
const SBU=process.env.SUPABASE_URL||'',SBK=process.env.SUPABASE_SERVICE_KEY||'',OSID=process.env.ONESIGNAL_APP_ID||'',DBF=path.join(__dirname,'db.json');
app.use(cors());app.use(express.json());app.use(express.static(path.join(__dirname,'public')));
app.get('/manifest.json',(q,s)=>s.json({name:'SignalPro',short_name:'SignalPro',start_url:'/',display:'standalone',background_color:'#090d16',theme_color:'#10b981',icons:[{src:'https://cdn-icons-png.flaticon.com/512/825/825508.png',sizes:'512x512',type:'image/png'}]}));
app.get('/sw.js',(q,s)=>s.type('application/javascript').send(`self.addEventListener('install',()=>self.skipWaiting());self.addEventListener('activate',()=>self.clients.claim());`));

const INIT_TR=[['BTC/USDT','Crypto','BUY','96450','99200','95100','1:2.0','10x',89],['ETH/USDT','Crypto','BUY','3340','3520','3260','1:2.2','10x',86],['SOL/USDT','Crypto','SELL','214.5','198.0','221.0','1:2.5','5x',82],['BNB/USDT','Crypto','BUY','682','715','668','1:2.3','10x',84],['XRP/USDT','Crypto','BUY','2.38','2.65','2.27','1:2.4','5x',81],['ADA/USDT','Crypto','BUY','1.02','1.14','0.97','1:2.4','5x',79],['AVAX/USDT','Crypto','SELL','42.8','39.1','44.2','1:2.6','5x',78],['DOGE/USDT','Crypto','BUY','0.365','0.410','0.348','1:2.6','5x',80],['TON/USDT','Crypto','BUY','5.85','6.45','5.60','1:2.4','5x',83],['LINK/USDT','Crypto','BUY','24.1','26.9','23.0','1:2.5','5x',85],['EUR/USD','Forex','SELL','1.0540','1.0450','1.0580','1:2.2','30x',88],['GBP/USD','Forex','BUY','1.2680','1.2790','1.2630','1:2.2','30x',84],['USD/JPY','Forex','BUY','153.40','155.10','152.70','1:2.4','20x',86],['USD/CHF','Forex','SELL','0.8890','0.8810','0.8925','1:2.3','20x',80],['AUD/USD','Forex','BUY','0.6420','0.6510','0.6380','1:2.2','20x',79],['USD/CAD','Forex','SELL','1.4180','1.4060','1.4230','1:2.4','20x',82],['EUR/GBP','Forex','SELL','0.8310','0.8245','0.8340','1:2.1','20x',81],['EUR/JPY','Forex','BUY','161.80','163.50','161.05','1:2.2','20x',83],['GBP/JPY','Forex','BUY','194.50','196.90','193.50','1:2.4','15x',85],['NZD/USD','Forex','BUY','0.5830','0.5920','0.5790','1:2.2','20x',78],['XAU/USD (Or)','Matières','BUY','2652','2695','2633','1:2.2','20x',91],['XAG/USD (Argent)','Matières','BUY','30.40','31.80','29.85','1:2.5','10x',85],['WTI (Pétrole)','Matières','SELL','70.60','68.10','71.70','1:2.2','10x',82],['BRENT','Matières','SELL','74.20','71.60','75.30','1:2.3','10x',81],['NAS100','Matières','BUY','21420','21850','21230','1:2.2','15x',87]].map(([asset,cat,dir,entry,tp,sl,rr,lev,conf])=>({asset,cat,dir,entry,tp,sl,rr,lev,conf}));
let MEM={users:[],payments:[],matches:[],trading:INIT_TR,apiFootballKey:process.env.APIFOOTBALL_KEY||'',supportWa:process.env.SUPPORT_WHATSAPP||'',lastSync:0};
async function loadDB(){if(SBU&&SBK){try{const r=await fetch(`${SBU}/rest/v1/app_state?id=eq.1&select=data`,{headers:{apikey:SBK,Authorization:'Bearer '+SBK}}).then(x=>x.json());if(Array.isArray(r)&&r[0]?.data){MEM=r[0].data;return}}catch{}}if(fs.existsSync(DBF))try{MEM=JSON.parse(fs.readFileSync(DBF,'utf8'))}catch{}}
const readDB=()=>MEM;
function writeDB(d){MEM=d;try{fs.writeFileSync(DBF,JSON.stringify(d))}catch{}if(SBU&&SBK)fetch(`${SBU}/rest/v1/app_state`,{method:'POST',headers:{apikey:SBK,Authorization:'Bearer '+SBK,'Content-Type':'application/json',Prefer:'resolution=merge-duplicates'},body:JSON.stringify({id:1,data:d})}).catch(()=>{})}
const hp=p=>crypto.scryptSync(p,SEC,32).toString('hex'),sTok=p=>{const b=Buffer.from(JSON.stringify(p)).toString('base64url');return`${b}.${crypto.createHmac('sha256',SEC).update(b).digest('base64url')}`},vTok=t=>{if(!t||!t.includes('.'))return null;const[b,s]=t.split('.');return crypto.createHmac('sha256',SEC).update(b).digest('base64url')===s?JSON.parse(Buffer.from(b,'base64url').toString()):null};
const gUsr=(q,db)=>{const d=vTok((q.headers.authorization||'').replace('Bearer ',''));const u=d?db.users.find(x=>x.id===d.id)||null:null;if(u&&u.plan!=='GRATUIT'&&u.planExpiresAt&&Date.now()>u.planExpiresAt){u.plan='GRATUIT';u.planExpiresAt=0;writeDB(db)}return u};
const isAdm=(q,s,n)=>q.headers['x-admin-pass']===ADM?n():s.status(401).json({error:'Mot de passe admin invalide'});
async function apiSp(host,ep,key){const j=await fetch(`https://${host}/${ep}`,{headers:{'x-apisports-key':key}}).then(r=>r.json());if(j.errors&&Object.keys(j.errors).length)throw new Error(Object.values(j.errors).join(', '));return j.response||[]}
const sc=v=>typeof v==='number'?v:(v?.total??null);

let pxMap={},lastPx=0,lgCache=[],lgTime=0,stCache={};
async function getLivePrices(){
  if(Date.now()-lastPx<90000)return pxMap;
  try{const arr=await fetch('https://api.binance.com/api/v3/ticker/price').then(r=>r.json());if(Array.isArray(arr))arr.forEach(x=>pxMap[x.symbol]=parseFloat(x.price))}catch{}
  try{const fx=await fetch('https://open.er-api.com/v6/latest/USD').then(r=>r.json());if(fx?.rates){const r=fx.rates;pxMap['EUR/USD']=(1/r.EUR).toFixed(4);pxMap['GBP/USD']=(1/r.GBP).toFixed(4);pxMap['AUD/USD']=(1/r.AUD).toFixed(4);pxMap['NZD/USD']=(1/r.NZD).toFixed(4);pxMap['USD/JPY']=r.JPY.toFixed(2);pxMap['USD/CHF']=r.CHF.toFixed(4);pxMap['USD/CAD']=r.CAD.toFixed(4);pxMap['EUR/GBP']=(r.GBP/r.EUR).toFixed(4);pxMap['EUR/JPY']=(r.JPY/r.EUR).toFixed(2);pxMap['GBP/JPY']=(r.JPY/r.GBP).toFixed(2)}}catch{}
  lastPx=Date.now();return pxMap;
}

const FACT=[1,1,2,6,24,120],pois=(l,k)=>Math.exp(-l)*Math.pow(l,k)/FACT[k];
function smartPick(r0,f){
  const p=r0?.predictions,cp=r0?.comparison,th=r0?.teams?.home?.league,ta=r0?.teams?.away?.league;
  const apiH=(parseInt(p?.percent?.home)||34)/100,apiD=(parseInt(p?.percent?.draw)||32)/100,apiA=(parseInt(p?.percent?.away)||34)/100;
  const attH=parseInt(cp?.att?.home)||50,attA=parseInt(cp?.att?.away)||50,frmH=parseInt(cp?.form?.home)||50,frmA=parseInt(cp?.form?.away)||50,totH=parseInt(cp?.total?.home)||50,totA=parseInt(cp?.total?.away)||50;
  const gfH=parseFloat(th?.goals?.for?.average?.home)||parseFloat(th?.goals?.for?.average?.total)||1.35,gaH=parseFloat(th?.goals?.against?.average?.home)||parseFloat(th?.goals?.against?.average?.total)||1.1;
  const gfA=parseFloat(ta?.goals?.for?.average?.away)||parseFloat(ta?.goals?.for?.average?.total)||1.05,gaA=parseFloat(ta?.goals?.against?.average?.away)||parseFloat(ta?.goals?.against?.average?.total)||1.3;
  const xGh=Math.min(3.4,Math.max(0.35,((gfH+gaA)/2)*(0.85+0.3*(attH/100)))),xGa=Math.min(3.2,Math.max(0.3,((gfA+gaH)/2)*(0.85+0.3*(attA/100))));
  let pH=0,pD=0,pA=0,pO15=0,pU35=0,pBT=0,bestP=0,ex='1 - 0';
  for(let i=0;i<=5;i++)for(let j=0;j<=5;j++){const pr=pois(xGh,i)*pois(xGa,j);if(i>j)pH+=pr;else if(i===j)pD+=pr;else pA+=pr;if(i+j>=2)pO15+=pr;if(i+j<=3)pU35+=pr;if(i>=1&&j>=1)pBT+=pr;if(pr>bestP){bestP=pr;ex=`${i} - ${j}`}}
  const h2=(r0?.h2h||[]).slice(0,5),h2O=h2.length?h2.filter(x=>(x.goals.home+x.goals.away)>=2).length/h2.length:0.65;
  const bH=0.5*pH+0.5*apiH,bD=0.5*pD+0.5*apiD,bA=0.5*pA+0.5*apiA,xgTxt=`xG ${xGh.toFixed(1)}-${xGa.toFixed(1)}`;
  const opts=[
    {r:'HOME_OR_DRAW',t:`1X (${f.teams.home.name} ou Nul)`,pr:bH+bD},
    {r:'AWAY_OR_DRAW',t:`X2 (Nul ou ${f.teams.away.name})`,pr:bA+bD},
    {r:'OVER_1_5',t:'Plus de 1.5 Buts',pr:0.75*pO15+0.25*h2O},
    {r:'UNDER_3_5',t:'Moins de 3.5 Buts',pr:pU35}
  ];
  if(bH>=0.57&&totH>=62&&frmH>=58)opts.push({r:'HOME',t:`Victoire ${f.teams.home.name}`,pr:bH+0.12});
  if(bA>=0.57&&totA>=62&&frmA>=58)opts.push({r:'AWAY',t:`Victoire ${f.teams.away.name}`,pr:bA+0.12});
  if(pBT>=0.66)opts.push({r:'BTTS',t:'Les 2 marquent (BTTS)',pr:pBT});
  opts.sort((a,b)=>b.pr-a.pr);
  const w=opts[0],cf=Math.min(93,Math.round(w.pr*100)),odd=+Math.max(1.24,Math.min(2.35,0.96/Math.max(0.42,w.pr))).toFixed(2);
  return{tip:`${w.t} • ${cf}% (${xgTxt})`,rule:w.r,exact:ex,odd,sc:cf};
}

async function runImport(db,key,lid=0){
  const now=Date.now(),today=new Date(now).toISOString().split('T')[0],cut30=new Date(now-30*864e5).toISOString().split('T')[0],tom=new Date(now+864e5).toISOString().split('T')[0],d2=new Date(now+2*864e5).toISOString().split('T')[0];
  db.matches=db.matches.filter(m=>!m.matchDate||m.matchDate>=cut30);
  let ns=[];
  if(lid){
    for(const dt of[today,tom,d2]){if(ns.length>=6)break;const arr=await apiSp('v3.football.api-sports.io',`fixtures?date=${dt}`,key);ns=ns.concat(arr.filter(f=>f.league.id===lid&&['NS','1H','HT','2H'].includes(f.fixture.status.short)))}
    if(!ns.length)try{ns=await apiSp('v3.football.api-sports.io',`fixtures?league=${lid}&next=6`,key)}catch{}
  }else{
    ns=(await apiSp('v3.football.api-sports.io',`fixtures?date=${today}`,key)).filter(f=>['NS','1H','HT','2H'].includes(f.fixture.status.short));
    if(ns.length<6){const t2=await apiSp('v3.football.api-sports.io',`fixtures?date=${tom}`,key);ns=ns.concat(t2.filter(f=>f.fixture.status.short==='NS'))}
  }
  const top=[2,3,39,140,135,78,61,88,94,71,203,307,6,12],picks=(lid?ns:[...ns.filter(f=>top.includes(f.league.id)),...ns.filter(f=>!top.includes(f.league.id))]).slice(0,6),cand=[];
  for(const f of picks){if(db.matches.some(m=>m.fixtureId===f.fixture.id&&m.sport==='Football'))continue;try{const r0=(await apiSp('v3.football.api-sports.io',`predictions?fixture=${f.fixture.id}`,key))[0];if(r0){const pk=smartPick(r0,f);if(pk.sc>=68||lid)cand.push({f,pk})}}catch{}}
  cand.sort((a,b)=>b.pk.sc-a.pk.sc);let added=0;
  for(const{f,pk}of cand){const hh=new Date(f.fixture.date).toLocaleTimeString('fr-FR',{hour:'2-digit',minute:'2-digit'});db.matches.unshift({id:Date.now()+added,fixtureId:f.fixture.id,kickoff:new Date(f.fixture.date).getTime(),leagueId:f.league.id,leagueName:f.league.name,matchDate:f.fixture.date.split('T')[0],sport:'Football',league:`${f.league.name} • ${hh}`,home:f.teams.home.name,away:f.teams.away.name,tip:pk.tip,rule:pk.rule,odd:pk.odd,exact:pk.exact,finalScore:'En attente',status:'En cours',vip:added%3===1});added++}
  writeDB(db);return added;
}

async function refreshLiveScores(db){
  const key=db.apiFootballKey||process.env.APIFOOTBALL_KEY;if(!key)return{cached:true,updated:0};
  const fb=db.matches.filter(m=>m.fixtureId&&!m.apiHost&&m.status==='En cours'&&(!m.kickoff||Date.now()>m.kickoff)).slice(0,20);
  if(!fb.length)return{ok:true,updated:0};
  const fxs=await apiSp('v3.football.api-sports.io',`fixtures?ids=${fb.map(m=>m.fixtureId).join('-')}`,key);let u=0;
  for(const fx of fxs){const m=db.matches.find(x=>x.fixtureId===fx.fixture.id&&!x.apiHost);if(!m)continue;const h=fx.goals.home,a=fx.goals.away;if(h!==null&&a!==null){m.finalScore=`${h} - ${a}`;u++}if(['FT','AET','PEN'].includes(fx.fixture.status.short)&&h!==null&&a!==null){const w=m.rule==='HOME'?h>a:m.rule==='AWAY'?a>h:m.rule==='HOME_OR_DRAW'?h>=a:m.rule==='AWAY_OR_DRAW'?a>=h:m.rule==='UNDER_3_5'?(h+a)<=3:m.rule==='OVER_2_5'?(h+a)>=3:m.rule==='BTTS'?(h>0&&a>0):(h+a)>=2;m.status=w?'Gagné':'Perdu'}}
  db.lastSync=Date.now();writeDB(db);return{ok:true,updated:u};
}

let bootTried=false;
app.post('/api/register',(q,s)=>{const{name,contact,password,ref}=q.body;if(!name||!contact||!password)return s.status(400).json({error:'Champs requis'});const db=readDB();if(db.users.find(u=>u.contact===contact))return s.status(409).json({error:'Compte existant'});const u={id:Date.now(),name,contact,passwordHash:hp(password),plan:'GRATUIT',planExpiresAt:0,refCode:'SP'+String(Date.now()).slice(-5),referrals:0};if(ref){const inv=db.users.find(x=>x.refCode===ref.trim());if(inv){inv.referrals=(inv.referrals||0)+1;if(inv.referrals%3===0){inv.plan='VIP PRO';inv.planExpiresAt=Math.max(Date.now(),inv.planExpiresAt||0)+7*864e5}}}db.users.push(u);writeDB(db);s.json({token:sTok({id:u.id}),user:{id:u.id,name:u.name,contact:u.contact,plan:u.plan,planExpiresAt:u.planExpiresAt,refCode:u.refCode,referrals:u.referrals}})});
app.post('/api/login',(q,s)=>{const{contact,password}=q.body,db=readDB(),u=db.users.find(x=>x.contact===contact&&x.passwordHash===hp(password));if(!u)return s.status(401).json({error:'Identifiants invalides'});s.json({token:sTok({id:u.id}),user:{id:u.id,name:u.name,contact:u.contact,plan:u.plan,planExpiresAt:u.planExpiresAt||0,refCode:u.refCode||'',referrals:u.referrals||0}})});
app.get('/api/state',async(q,s)=>{const db=readDB(),k=db.apiFootballKey||process.env.APIFOOTBALL_KEY;if(!db.matches.length&&!bootTried&&k){bootTried=true;try{await runImport(db,k)}catch{}}const px=await getLivePrices(),u=gUsr(q,db),adm=q.headers['x-admin-pass']===ADM,plan=adm?'ELITE':(u?u.plan:'GRATUIT'),paid=plan!=='GRATUIT';s.json({user:u?{id:u.id,name:u.name,contact:u.contact,plan:u.plan,planExpiresAt:u.planExpiresAt||0,refCode:u.refCode||'',referrals:u.referrals||0}:null,plan,matches:db.matches.map(m=>(m.vip&&!paid)?{...m,tip:'🔒 Réservé VIP',exact:'🔒 VIP',locked:true}:m),trading:db.trading.map(t=>({...t,livePrice:px[t.asset.replace('/','')]||px[t.asset]||null})),supportWa:db.supportWa||'',oneSignalId:OSID,hasDb:Boolean(SBU&&SBK)})});

app.get('/api/leagues/today',async(q,s)=>{const db=readDB(),k=db.apiFootballKey||process.env.APIFOOTBALL_KEY;if(!k)return s.status(400).json({error:'Clé API manquante'});if(Date.now()-lgTime<600000&&lgCache.length)return s.json(lgCache);try{const td=new Date().toISOString().split('T')[0],arr=await apiSp('v3.football.api-sports.io',`fixtures?date=${td}`,k),mp={};arr.forEach(f=>{const id=f.league.id;if(!mp[id])mp[id]={id,name:f.league.name,country:f.league.country,count:0};mp[id].count++});lgCache=Object.values(mp).sort((a,b)=>b.count-a.count).slice(0,50);lgTime=Date.now();s.json(lgCache)}catch(e){s.status(500).json({error:e.message})}});
app.get('/api/leagues/standings/:id',async(q,s)=>{const db=readDB(),k=db.apiFootballKey||process.env.APIFOOTBALL_KEY,id=Number(q.params.id);if(!k)return s.status(400).json({error:'Clé API manquante'});if(stCache[id]&&Date.now()-stCache[id].t<1800000)return s.json(stCache[id].d);for(const sn of[2026,2025,2024]){try{const r=await apiSp('v3.football.api-sports.io',`standings?league=${id}&season=${sn}`,k);const rows=r[0]?.league?.standings?.[0];if(rows?.length){const d={season:sn,rows:rows.slice(0,20).map(x=>({rank:x.rank,team:x.team.name,pts:x.points,p:x.all.played,gd:x.goalsDiff}))};stCache[id]={t:Date.now(),d};return s.json(d)}}catch{}}s.status(404).json({error:'Classement indisponible sur le plan gratuit ou coupe sans classement.'})});

app.post('/api/admin/config',isAdm,(q,s)=>{const db=readDB();if(q.body.apiFootballKey!==undefined)db.apiFootballKey=q.body.apiFootballKey.trim();if(q.body.supportWa!==undefined)db.supportWa=q.body.supportWa.trim();writeDB(db);s.json({ok:true})});
app.post('/api/admin/football/import',isAdm,async(q,s)=>{const db=readDB(),key=db.apiFootballKey||process.env.APIFOOTBALL_KEY;if(!key)return s.status(400).json({error:'Clé API manquante.'});try{const added=await runImport(db,key,Number(q.body?.leagueId)||0);s.json({ok:true,added})}catch(e){s.status(500).json({error:e.message})}});
app.post('/api/football/refresh-live',async(q,s)=>{const db=readDB();if(Date.now()-(db.lastSync||0)<60000)return s.json({ok:true,cached:true,updated:0});try{s.json(await refreshLiveScores(db))}catch(e){s.status(500).json({error:e.message})}});

const PR={STANDARD:{fcfa:9000,usd:15,days:30},'VIP PRO':{fcfa:21000,usd:35,days:30},ELITE:{fcfa:120000,usd:199,days:365}},actP=(db,tx)=>{tx.status='Validé';const u=db.users.find(x=>x.id===tx.userId),pr=PR[tx.plan];if(u&&pr){u.plan=tx.plan;u.planExpiresAt=Math.max(Date.now(),u.planExpiresAt||0)+pr.days*864e5}writeDB(db)};
app.post('/api/pay/request',async(q,s)=>{const db=readDB(),u=gUsr(q,db);if(!u)return s.status(401).json({error:'Connectez-vous.'});const{plan,method,operator,reference}=q.body,pr=PR[plan];if(!pr)return s.status(400).json({error:'Plan invalide'});const tx={id:'SP-'+Date.now(),userId:u.id,userName:u.name,userContact:u.contact,plan,amountFcfa:pr.fcfa,method,operator:operator||method,reference,status:'En attente',date:new Date().toISOString()};if(NPK&&method==='Crypto'){try{const np=await fetch('https://api.nowpayments.io/v1/invoice',{method:'POST',headers:{'x-api-key':NPK,'Content-Type':'application/json'},body:JSON.stringify({price_amount:pr.usd,price_currency:'usd',order_id:tx.id,order_description:`SignalPro ${plan}`,ipn_callback_url:`${q.protocol}://${q.get('host')}/api/nowpayments/notify`})}).then(r=>r.json());if(np.invoice_url){db.payments.unshift(tx);writeDB(db);return s.json({ok:true,paymentUrl:np.invoice_url})}}catch{}}if(CK&&CS&&method!=='Crypto'){try{const cp=await fetch('https://api-checkout.cinetpay.com/v2/payment',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({apikey:CK,site_id:CS,transaction_id:tx.id,amount:pr.fcfa,currency:'XAF',description:`SignalPro ${plan}`,notify_url:`${q.protocol}://${q.get('host')}/api/cinetpay/notify`,return_url:`${q.protocol}://${q.get('host')}/`,channels:'ALL'})}).then(r=>r.json());if(cp.data?.payment_url){db.payments.unshift(tx);writeDB(db);return s.json({ok:true,paymentUrl:cp.data.payment_url})}}catch{}}db.payments.unshift(tx);writeDB(db);s.json({ok:true,message:'Paiement enregistré ! Validation Admin en cours.'})});
app.post('/api/cinetpay/notify',(q,s)=>{const db=readDB(),p=db.payments.find(x=>x.id===q.body.cpm_trans_id);if(p&&q.body.cpm_result==='00')actP(db,p);s.send('OK')});
app.post('/api/nowpayments/notify',(q,s)=>{const db=readDB(),p=db.payments.find(x=>x.id===q.body.order_id);if(p&&['finished','confirmed'].includes(q.body.payment_status))actP(db,p);s.send('OK')});
app.get('/api/admin/overview',isAdm,(q,s)=>{const db=readDB();s.json({payments:db.payments,hasKey:Boolean(db.apiFootballKey||process.env.APIFOOTBALL_KEY),supportWa:db.supportWa||'',hasDb:Boolean(SBU&&SBK)})});
app.post('/api/admin/payment/:id',isAdm,(q,s)=>{const db=readDB(),p=db.payments.find(x=>x.id===q.params.id);if(!p)return s.status(404).json({error:'Introuvable'});if(q.body.action==='approve')actP(db,p);else{p.status='Refusé';writeDB(db)}s.json({ok:true})});
app.post('/api/admin/matches',isAdm,(q,s)=>{const db=readDB(),m={id:Date.now(),fixtureId:null,rule:'MANUAL',finalScore:'En attente',status:'En cours',matchDate:new Date().toISOString().split('T')[0],...q.body};db.matches.unshift(m);writeDB(db);s.status(201).json(m)});
app.patch('/api/admin/matches/:id',isAdm,(q,s)=>{const db=readDB(),m=db.matches.find(x=>x.id===Number(q.params.id));if(!m)return s.status(404).json({error:'Introuvable'});Object.assign(m,q.body);writeDB(db);s.json(m)});
app.delete('/api/admin/matches/:id',isAdm,(q,s)=>{const db=readDB();db.matches=db.matches.filter(x=>x.id!==Number(q.params.id));writeDB(db);s.json({ok:true})});
app.post('/api/admin/trading',isAdm,(q,s)=>{const db=readDB();db.trading.unshift(q.body);writeDB(db);s.status(201).json(q.body)});
loadDB().then(()=>{app.listen(PORT,()=>console.log('SignalPro port '+PORT));setInterval(()=>refreshLiveScores(readDB()).catch(()=>{}),3600000)});
