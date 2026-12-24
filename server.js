const express=require('express'),cors=require('cors'),fs=require('fs'),path=require('path'),crypto=require('crypto');
const app=express(),PORT=process.env.PORT||3000,SEC=process.env.SESSION_SECRET||'sp_sec_26',ADM=process.env.ADMIN_PASSWORD||'admin123';
const CK=process.env.CINETPAY_API_KEY||'',CS=process.env.CINETPAY_SITE_ID||'',NPK=process.env.NOWPAYMENTS_API_KEY||'';
const SBU=process.env.SUPABASE_URL||'',SBK=process.env.SUPABASE_SERVICE_KEY||'',OSID=process.env.ONESIGNAL_APP_ID||'',DBF=path.join(__dirname,'db.json');
app.use(cors());app.use(express.json());app.use(express.static(path.join(__dirname,'public')));
app.get('/manifest.json',(q,s)=>s.json({name:'SignalPro',short_name:'SignalPro',start_url:'/',display:'standalone',background_color:'#090d16',theme_color:'#10b981',icons:[{src:'https://cdn-icons-png.flaticon.com/512/825/825508.png',sizes:'512x512',type:'image/png'}]}));
app.get('/sw.js',(q,s)=>s.type('application/javascript').send(`self.addEventListener('install',()=>self.skipWaiting());self.addEventListener('activate',()=>self.clients.claim());`));

const INIT_TR=[['BTC/USDT','Crypto','BUY','96450','99200','95100','1:2.0','10x',89],['ETH/USDT','Crypto','BUY','3340','3520','3260','1:2.2','10x',86],['SOL/USDT','Crypto','SELL','214.5','198.0','221.0','1:2.5','5x',82],['BNB/USDT','Crypto','BUY','682','715','668','1:2.3','10x',84],['XRP/USDT','Crypto','BUY','2.38','2.65','2.27','1:2.4','5x',81],['ADA/USDT','Crypto','BUY','1.02','1.14','0.97','1:2.4','5x',79],['AVAX/USDT','Crypto','SELL','42.8','39.1','44.2','1:2.6','5x',78],['DOGE/USDT','Crypto','BUY','0.365','0.410','0.348','1:2.6','5x',80],['TON/USDT','Crypto','BUY','5.85','6.45','5.60','1:2.4','5x',83],['LINK/USDT','Crypto','BUY','24.1','26.9','23.0','1:2.5','5x',85],['EUR/USD','Forex','SELL','1.0540','1.0450','1.0580','1:2.2','30x',88],['GBP/USD','Forex','BUY','1.2680','1.2790','1.2630','1:2.2','30x',84],['USD/JPY','Forex','BUY','153.40','155.10','152.70','1:2.4','20x',86],['USD/CHF','Forex','SELL','0.8890','0.8810','0.8925','1:2.3','20x',80],['AUD/USD','Forex','BUY','0.6420','0.6510','0.6380','1:2.2','20x',79],['USD/CAD','Forex','SELL','1.4180','1.4060','1.4230','1:2.4','20x',82],['EUR/GBP','Forex','SELL','0.8310','0.8245','0.8340','1:2.1','20x',81],['EUR/JPY','Forex','BUY','161.80','163.50','161.05','1:2.2','20x',83],['GBP/JPY','Forex','BUY','194.50','196.90','193.50','1:2.4','15x',85],['NZD/USD','Forex','BUY','0.5830','0.5920','0.5790','1:2.2','20x',78],['XAU/USD (Or)','Matières','BUY','2652','2695','2633','1:2.2','20x',91],['XAG/USD (Argent)','Matières','BUY','30.40','31.80','29.85','1:2.5','10x',85],['WTI (Pétrole)','Matières','SELL','70.60','68.10','71.70','1:2.2','10x',82],['BRENT','Matières','SELL','74.20','71.60','75.30','1:2.3','10x',81],['NAS100','Matières','BUY','21420','21850','21230','1:2.2','15x',87]].map(([asset,cat,dir,entry,tp,sl,rr,lev,conf])=>({asset,cat,dir,entry,tp,sl,rr,lev,conf}));
let MEM={users:[],payments:[],matches:[],trading:INIT_TR,apiFootballKey:process.env.APIFOOTBALL_KEY||'',supportWa:process.env.SUPPORT_WHATSAPP||'',lastSync:0};
async function loadDB(){
  if(SBU&&SBK){try{const r=await fetch(`${SBU}/rest/v1/app_state?id=eq.1&select=data`,{headers:{apikey:SBK,Authorization:'Bearer '+SBK}}).then(x=>x.json());if(Array.isArray(r)&&r[0]?.data){MEM=r[0].data;return}}catch{}}
  if(fs.existsSync(DBF))try{MEM=JSON.parse(fs.readFileSync(DBF,'utf8'))}catch{}
}
const readDB=()=>MEM;
function writeDB(d){
  MEM=d;try{fs.writeFileSync(DBF,JSON.stringify(d))}catch{}
  if(SBU&&SBK)fetch(`${SBU}/rest/v1/app_state`,{method:'POST',headers:{apikey:SBK,Authorization:'Bearer '+SBK,'Content-Type':'application/json',Prefer:'resolution=merge-duplicates'},body:JSON.stringify({id:1,data:d})}).catch(()=>{});
}

const hp=p=>crypto.scryptSync(p,SEC,32).toString('hex'),sTok=p=>{const b=Buffer.from(JSON.stringify(p)).toString('base64url');return`${b}.${crypto.createHmac('sha256',SEC).update(b).digest('base64url')}`},vTok=t=>{if(!t||!t.includes('.'))return null;const[b,s]=t.split('.');return crypto.createHmac('sha256',SEC).update(b).digest('base64url')===s?JSON.parse(Buffer.from(b,'base64url').toString()):null};
const gUsr=(q,db)=>{const d=vTok((q.headers.authorization||'').replace('Bearer ',''));const u=d?db.users.find(x=>x.id===d.id)||null:null;if(u&&u.plan!=='GRATUIT'&&u.planExpiresAt&&Date.now()>u.planExpiresAt){u.plan='GRATUIT';u.planExpiresAt=0;writeDB(db)}return u};
const isAdm=(q,s,n)=>q.headers['x-admin-pass']===ADM?n():s.status(401).json({error:'Mot de passe admin invalide'});
async function apiSp(host,ep,key){const j=await fetch(`https://${host}/${ep}`,{headers:{'x-apisports-key':key}}).then(r=>r.json());if(j.errors&&Object.keys(j.errors).length)throw new Error(Object.values(j.errors).join(', '));return j.response||[]}
const sc=v=>typeof v==='number'?v:(v?.total??null);

let pxMap={},lastPx=0;
async function getLivePrices(){
  if(Date.now()-lastPx<90000)return pxMap;
  try{const arr=await fetch('https://api.binance.com/api/v3/ticker/price').then(r=>r.json());if(Array.isArray(arr))arr.forEach(x=>pxMap[x.symbol]=parseFloat(x.price))}catch{}
  try{const fx=await fetch('https://open.er-api.com/v6/latest/USD').then(r=>r.json());if(fx?.rates){const r=fx.rates;pxMap['EUR/USD']=(1/r.EUR).toFixed(4);pxMap['GBP/USD']=(1/r.GBP).toFixed(4);pxMap['AUD/USD']=(1/r.AUD).toFixed(4);pxMap['NZD/USD']=(1/r.NZD).toFixed(4);pxMap['USD/JPY']=r.JPY.toFixed(2);pxMap['USD/CHF']=r.CHF.toFixed(4);pxMap['USD/CAD']=r.CAD.toFixed(4);pxMap['EUR/GBP']=(r.GBP/r.EUR).toFixed(4);pxMap['EUR/JPY']=(r.JPY/r.EUR).toFixed(2);pxMap['GBP/JPY']=(r.JPY/r.GBP).toFixed(2)}}catch{}
  lastPx=Date.now();return pxMap;
}

function smartPick(r0,f){
  const p=r0?.predictions,h=parseInt(p?.percent?.home)||34,d=parseInt(p?.percent?.draw)||32,a=parseInt(p?.percent?.away)||34,cH=parseInt(r0?.comparison?.total?.home)||50,cA=parseInt(r0?.comparison?.total?.away)||50;
  const gH=parseFloat(r0?.teams?.home?.league?.goals?.for?.average?.total)||(h>=a?1.6:1.0),gA=parseFloat(r0?.teams?.away?.league?.goals?.for?.average?.total)||(a>h?1.5:0.9),ex=`${Math.min(4,Math.round(gH))} - ${Math.min(4,Math.round(gA))}`,tg=gH+gA;
  if(h>=58&&cH>=62)return{tip:`Victoire ${f.teams.home.name}`,rule:'HOME',exact:ex,odd:1.55,sc:h+15};
  if(a>=58&&cA>=62)return{tip:`Victoire ${f.teams.away.name}`,rule:'AWAY',exact:ex,odd:1.62,sc:a+15};
  if(h+d>=78&&h>=a)return{tip:`1X (${f.teams.home.name} ou Nul)`,rule:'HOME_OR_DRAW',exact:ex,odd:1.34,sc:h+d};
  if(a+d>=78&&a>h)return{tip:`X2 (Nul ou ${f.teams.away.name})`,rule:'AWAY_OR_DRAW',exact:ex,odd:1.36,sc:a+d};
  if(tg>=2.6)return{tip:'Plus de 1.5 Buts',rule:'OVER_1_5',exact:ex,odd:1.35,sc:78};
  if(tg<=2.3)return{tip:'Moins de 3.5 Buts',rule:'UNDER_3_5',exact:ex,odd:1.32,sc:76};
  return{tip:h>=a?`1X (${f.teams.home.name} ou Nul)`:`X2 (Nul ou ${f.teams.away.name})`,rule:h>=a?'HOME_OR_DRAW':'AWAY_OR_DRAW',exact:ex,odd:1.40,sc:Math.max(h+d,a+d)};
}

async function runImport(db,key){
  const now=Date.now(),today=new Date(now).toISOString().split('T')[0],cut30=new Date(now-30*864e5).toISOString().split('T')[0],tom=new Date(now+864e5).toISOString().split('T')[0];
  db.matches=db.matches.filter(m=>!m.matchDate||m.matchDate>=cut30);
  let all=await apiSp('v3.football.api-sports.io',`fixtures?date=${today}`,key),ns=all.filter(f=>['NS','1H','HT','2H'].includes(f.fixture.status.short));
  if(ns.length<8){const t2=await apiSp('v3.football.api-sports.io',`fixtures?date=${tom}`,key);ns=ns.concat(t2.filter(f=>f.fixture.status.short==='NS'))}
  const top=[2,3,39,140,135,78,61,88,94,71,203,307],picks=[...ns.filter(f=>top.includes(f.league.id)),...ns.filter(f=>!top.includes(f.league.id))].slice(0,8),cand=[];
  for(const f of picks){if(db.matches.some(m=>m.fixtureId===f.fixture.id&&m.sport==='Football'))continue;let pk={tip:'Plus de 1.5 Buts',rule:'OVER_1_5',exact:'2 - 1',odd:1.38,sc:70};try{const r0=(await apiSp('v3.football.api-sports.io',`predictions?fixture=${f.fixture.id}`,key))[0];if(r0)pk=smartPick(r0,f)}catch{}cand.push({f,pk})}
  cand.sort((a,b)=>b.pk.sc-a.pk.sc);let added=0;
  for(const{f,pk}of cand){const hh=new Date(f.fixture.date).toLocaleTimeString('fr-FR',{hour:'2-digit',minute:'2-digit'});db.matches.unshift({id:Date.now()+added,fixtureId:f.fixture.id,matchDate:f.fixture.date.split('T')[0],sport:'Football',league:`${f.league.name} • ${hh}`,home:f.teams.home.name,away:f.teams.away.name,tip:pk.tip,rule:pk.rule,odd:pk.odd,exact:pk.exact,finalScore:'En attente',status:'En cours',vip:added%3===1});added++}
  for(const[sp,host,tip,exact,odd,rule]of[['Basketball','v1.basketball.api-sports.io','Victoire Favori','106 - 98',1.55,'HOME'],['Hockey','v1.hockey.api-sports.io','Plus de 3.5 Buts','3 - 2',1.38,'OVER_3_5'],['Handball','v1.handball.api-sports.io','Victoire Domicile','29 - 25',1.55,'HOME'],['Volleyball','v1.volleyball.api-sports.io','Victoire Domicile','3 - 1',1.52,'HOME'],['Rugby','v1.rugby.api-sports.io','Victoire Domicile','24 - 16',1.55,'HOME']]){try{const gs=(await apiSp(host,`games?date=${today}`,key)).filter(g=>['NS','1Q','2Q','1P','1H','LIVE'].includes(g.status?.short||'NS')).slice(0,2);for(const g of gs){if(db.matches.some(m=>m.fixtureId===g.id&&m.sport===sp))continue;const hh=new Date(g.date).toLocaleTimeString('fr-FR',{hour:'2-digit',minute:'2-digit'});db.matches.push({id:Date.now()+added+100,fixtureId:g.id,apiHost:host,matchDate:today,sport:sp,league:`${g.league?.name||sp} • ${hh}`,home:g.teams.home.name,away:g.teams.away.name,tip,rule,odd,exact,finalScore:'En attente',status:'En cours',vip:false});added++}}catch{}}
  writeDB(db);return added;
}

async function refreshLiveScores(db){
  const key=db.apiFootballKey||process.env.APIFOOTBALL_KEY;if(!key)return{cached:true,updated:0};
  const fb=db.matches.filter(m=>m.fixtureId&&!m.apiHost&&m.status==='En cours').slice(0,20);let u=0;
  if(fb.length){const fxs=await apiSp('v3.football.api-sports.io',`fixtures?ids=${fb.map(m=>m.fixtureId).join('-')}`,key);for(const fx of fxs){const m=db.matches.find(x=>x.fixtureId===fx.fixture.id&&!x.apiHost);if(!m)continue;const h=fx.goals.home,a=fx.goals.away;if(h!==null&&a!==null){m.finalScore=`${h} - ${a}`;u++}if(['FT','AET','PEN'].includes(fx.fixture.status.short)&&h!==null&&a!==null){const w=m.rule==='HOME'?h>a:m.rule==='AWAY'?a>h:m.rule==='HOME_OR_DRAW'?h>=a:m.rule==='AWAY_OR_DRAW'?a>=h:m.rule==='UNDER_3_5'?(h+a)<=3:m.rule==='OVER_2_5'?(h+a)>=3:m.rule==='BTTS'?(h>0&&a>0):(h+a)>=2;m.status=w?'Gagné':'Perdu'}}}
  for(const host of[...new Set(db.matches.filter(m=>m.apiHost&&m.status==='En cours').map(m=>m.apiHost))]){try{const dt=db.matches.find(m=>m.apiHost===host&&m.status==='En cours').matchDate,gs=await apiSp(host,`games?date=${dt}`,key);for(const g of gs){const m=db.matches.find(x=>x.apiHost===host&&x.fixtureId===g.id);if(!m)continue;const h=sc(g.scores?.home),a=sc(g.scores?.away);if(h!==null&&a!==null){m.finalScore=`${h} - ${a}`;u++}if(['FT','AOT','END','FIN'].includes(g.status?.short)&&h!==null&&a!==null)m.status=(m.rule==='OVER_3_5'?(h+a)>=4:h>a)?'Gagné':'Perdu'}}catch{}}
  db.lastSync=Date.now();writeDB(db);return{ok:true,updated:u};
}

let bootTried=false;
app.post('/api/register',(q,s)=>{
  const{name,contact,password,ref}=q.body;if(!name||!contact||!password)return s.status(400).json({error:'Champs requis'});
  const db=readDB();if(db.users.find(u=>u.contact===contact))return s.status(409).json({error:'Compte existant'});
  const u={id:Date.now(),name,contact,passwordHash:hp(password),plan:'GRATUIT',planExpiresAt:0,refCode:'SP'+String(Date.now()).slice(-5),referrals:0};
  if(ref){const inv=db.users.find(x=>x.refCode===ref.trim());if(inv){inv.referrals=(inv.referrals||0)+1;if(inv.referrals%3===0){inv.plan='VIP PRO';inv.planExpiresAt=Math.max(Date.now(),inv.planExpiresAt||0)+7*864e5}}}
  db.users.push(u);writeDB(db);s.json({token:sTok({id:u.id}),user:{id:u.id,name:u.name,contact:u.contact,plan:u.plan,planExpiresAt:u.planExpiresAt,refCode:u.refCode,referrals:u.referrals}});
});
app.post('/api/login',(q,s)=>{const{contact,password}=q.body,db=readDB(),u=db.users.find(x=>x.contact===contact&&x.passwordHash===hp(password));if(!u)return s.status(401).json({error:'Identifiants invalides'});s.json({token:sTok({id:u.id}),user:{id:u.id,name:u.name,contact:u.contact,plan:u.plan,planExpiresAt:u.planExpiresAt||0,refCode:u.refCode||'',referrals:u.referrals||0}})});

app.get('/api/state',async(q,s)=>{
  const db=readDB(),k=db.apiFootballKey||process.env.APIFOOTBALL_KEY;
  if(!db.matches.length&&!bootTried&&k){bootTried=true;try{await runImport(db,k)}catch{}}
  const px=await getLivePrices(),u=gUsr(q,db),adm=q.headers['x-admin-pass']===ADM,plan=adm?'ELITE':(u?u.plan:'GRATUIT'),paid=plan!=='GRATUIT';
  const tr=db.trading.map(t=>{const sym=t.asset.replace('/','');return{...t,livePrice:px[sym]||px[t.asset]||null}});
  s.json({user:u?{id:u.id,name:u.name,contact:u.contact,plan:u.plan,planExpiresAt:u.planExpiresAt||0,refCode:u.refCode||'',referrals:u.referrals||0}:null,plan,matches:db.matches.map(m=>(m.vip&&!paid)?{...m,tip:'🔒 Réservé VIP',exact:'🔒 VIP',locked:true}:m),trading:tr,supportWa:db.supportWa||'',oneSignalId:OSID,hasDb:Boolean(SBU&&SBK)});
});

app.post('/api/admin/config',isAdm,(q,s)=>{const db=readDB();if(q.body.apiFootballKey!==undefined)db.apiFootballKey=q.body.apiFootballKey.trim();if(q.body.supportWa!==undefined)db.supportWa=q.body.supportWa.trim();writeDB(db);s.json({ok:true})});
app.post('/api/admin/football/import',isAdm,async(q,s)=>{const db=readDB(),key=db.apiFootballKey||process.env.APIFOOTBALL_KEY;if(!key)return s.status(400).json({error:'Clé API manquante.'});try{const added=await runImport(db,key);s.json({ok:true,added})}catch(e){s.status(500).json({error:e.message})}});
app.post('/api/football/refresh-live',async(q,s)=>{const db=readDB();if(Date.now()-(db.lastSync||0)<60000)return s.json({ok:true,cached:true,updated:0});try{s.json(await refreshLiveScores(db))}catch(e){s.status(500).json({error:e.message})}});

const PR={STANDARD:{fcfa:9000,usd:15,days:30},'VIP PRO':{fcfa:21000,usd:35,days:30},ELITE:{fcfa:120000,usd:199,days:365}};
const activatePlan=(db,tx)=>{tx.status='Validé';const u=db.users.find(x=>x.id===tx.userId),pr=PR[tx.plan];if(u&&pr){u.plan=tx.plan;u.planExpiresAt=Math.max(Date.now(),u.planExpiresAt||0)+pr.days*864e5}writeDB(db)};

app.post('/api/pay/request',async(q,s)=>{
  const db=readDB(),u=gUsr(q,db);if(!u)return s.status(401).json({error:'Connectez-vous.'});
  const{plan,method,operator,reference}=q.body,pr=PR[plan];if(!pr)return s.status(400).json({error:'Plan invalide'});
  const tx={id:'SP-'+Date.now(),userId:u.id,userName:u.name,userContact:u.contact,plan,amountFcfa:pr.fcfa,method,operator:operator||method,reference,status:'En attente',date:new Date().toISOString()};
  if(NPK&&method==='Crypto'){try{const np=await fetch('https://api.nowpayments.io/v1/invoice',{method:'POST',headers:{'x-api-key':NPK,'Content-Type':'application/json'},body:JSON.stringify({price_amount:pr.usd,price_currency:'usd',order_id:tx.id,order_description:`SignalPro ${plan}`,ipn_callback_url:`${q.protocol}://${q.get('host')}/api/nowpayments/notify`})}).then(r=>r.json());if(np.invoice_url){db.payments.unshift(tx);writeDB(db);return s.json({ok:true,paymentUrl:np.invoice_url})}}catch{}}
  if(CK&&CS&&method!=='Crypto'){try{const cp=await fetch('https://api-checkout.cinetpay.com/v2/payment',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({apikey:CK,site_id:CS,transaction_id:tx.id,amount:pr.fcfa,currency:'XAF',description:`SignalPro ${plan}`,notify_url:`${q.protocol}://${q.get('host')}/api/cinetpay/notify`,return_url:`${q.protocol}://${q.get('host')}/`,channels:'ALL'})}).then(r=>r.json());if(cp.data?.payment_url){db.payments.unshift(tx);writeDB(db);return s.json({ok:true,paymentUrl:cp.data.payment_url})}}catch{}}
  db.payments.unshift(tx);writeDB(db);s.json({ok:true,message:'Paiement enregistré ! Validation Admin en cours.'});
});
app.post('/api/cinetpay/notify',(q,s)=>{const db=readDB(),p=db.payments.find(x=>x.id===q.body.cpm_trans_id);if(p&&q.body.cpm_result==='00')activatePlan(db,p);s.send('OK')});
app.post('/api/nowpayments/notify',(q,s)=>{const db=readDB(),p=db.payments.find(x=>x.id===q.body.order_id);if(p&&['finished','confirmed'].includes(q.body.payment_status))activatePlan(db,p);s.send('OK')});

app.get('/api/admin/overview',isAdm,(q,s)=>{const db=readDB();s.json({payments:db.payments,hasKey:Boolean(db.apiFootballKey||process.env.APIFOOTBALL_KEY),supportWa:db.supportWa||'',hasDb:Boolean(SBU&&SBK)})});
app.post('/api/admin/payment/:id',isAdm,(q,s)=>{const db=readDB(),p=db.payments.find(x=>x.id===q.params.id);if(!p)return s.status(404).json({error:'Introuvable'});if(q.body.action==='approve')activatePlan(db,p);else{p.status='Refusé';writeDB(db)}s.json({ok:true})});
app.post('/api/admin/matches',isAdm,(q,s)=>{const db=readDB(),m={id:Date.now(),fixtureId:null,rule:'MANUAL',finalScore:'En attente',status:'En cours',matchDate:new Date().toISOString().split('T')[0],...q.body};db.matches.unshift(m);writeDB(db);s.status(201).json(m)});
app.patch('/api/admin/matches/:id',isAdm,(q,s)=>{const db=readDB(),m=db.matches.find(x=>x.id===Number(q.params.id));if(!m)return s.status(404).json({error:'Introuvable'});Object.assign(m,q.body);writeDB(db);s.json(m)});
app.delete('/api/admin/matches/:id',isAdm,(q,s)=>{const db=readDB();db.matches=db.matches.filter(x=>x.id!==Number(q.params.id));writeDB(db);s.json({ok:true})});
app.post('/api/admin/trading',isAdm,(q,s)=>{const db=readDB();db.trading.unshift(q.body);writeDB(db);s.status(201).json(q.body)});

loadDB().then(()=>{app.listen(PORT,()=>console.log('SignalPro port '+PORT));setInterval(()=>refreshLiveScores(readDB()).catch(()=>{}),600000)});
