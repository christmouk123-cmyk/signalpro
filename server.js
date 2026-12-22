const express = require('express');
const cors = require('cors');
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');

const app = express();
const PORT = process.env.PORT || 3000;
const SECRET = process.env.SESSION_SECRET || 'signalpro_secret_2026';
const ADMIN_PASS = process.env.ADMIN_PASSWORD || 'admin123';
const CINETPAY_KEY = process.env.CINETPAY_API_KEY || '';
const CINETPAY_SITE = process.env.CINETPAY_SITE_ID || '';
const DB_FILE = path.join(__dirname, 'db.json');

app.use(cors());
app.use(express.json());
app.use(express.static(path.join(__dirname, 'public')));

app.get('/manifest.json', (req, res) => res.json({
  name: 'SignalPro', short_name: 'SignalPro', start_url: '/', display: 'standalone',
  background_color: '#090d16', theme_color: '#10b981',
  icons: [{ src: 'https://cdn-icons-png.flaticon.com/512/825/825508.png', sizes: '512x512', type: 'image/png' }]
}));
app.get('/sw.js', (req, res) => res.type('application/javascript').send(
  `self.addEventListener('install',()=>self.skipWaiting());self.addEventListener('activate',()=>self.clients.claim());`
));

const INIT_TRADING = [
  ['BTC/USDT','Crypto','BUY','96450','99200','95100','1:2.0','10x',89],['ETH/USDT','Crypto','BUY','3340','3520','3260','1:2.2','10x',86],
  ['SOL/USDT','Crypto','SELL','214.5','198.0','221.0','1:2.5','5x',82],['BNB/USDT','Crypto','BUY','682','715','668','1:2.3','10x',84],
  ['XRP/USDT','Crypto','BUY','2.38','2.65','2.27','1:2.4','5x',81],['ADA/USDT','Crypto','BUY','1.02','1.14','0.97','1:2.4','5x',79],
  ['AVAX/USDT','Crypto','SELL','42.8','39.1','44.2','1:2.6','5x',78],['DOGE/USDT','Crypto','BUY','0.365','0.410','0.348','1:2.6','5x',80],
  ['TON/USDT','Crypto','BUY','5.85','6.45','5.60','1:2.4','5x',83],['LINK/USDT','Crypto','BUY','24.1','26.9','23.0','1:2.5','5x',85],
  ['EUR/USD','Forex','SELL','1.0540','1.0450','1.0580','1:2.2','30x',88],['GBP/USD','Forex','BUY','1.2680','1.2790','1.2630','1:2.2','30x',84],
  ['USD/JPY','Forex','BUY','153.40','155.10','152.70','1:2.4','20x',86],['USD/CHF','Forex','SELL','0.8890','0.8810','0.8925','1:2.3','20x',80],
  ['AUD/USD','Forex','BUY','0.6420','0.6510','0.6380','1:2.2','20x',79],['USD/CAD','Forex','SELL','1.4180','1.4060','1.4230','1:2.4','20x',82],
  ['EUR/GBP','Forex','SELL','0.8310','0.8245','0.8340','1:2.1','20x',81],['EUR/JPY','Forex','BUY','161.80','163.50','161.05','1:2.2','20x',83],
  ['GBP/JPY','Forex','BUY','194.50','196.90','193.50','1:2.4','15x',85],['NZD/USD','Forex','BUY','0.5830','0.5920','0.5790','1:2.2','20x',78],
  ['XAU/USD (Or)','Matières','BUY','2652','2695','2633','1:2.2','20x',91],['XAG/USD (Argent)','Matières','BUY','30.40','31.80','29.85','1:2.5','10x',85],
  ['WTI (Pétrole)','Matières','SELL','70.60','68.10','71.70','1:2.2','10x',82],['BRENT','Matières','SELL','74.20','71.60','75.30','1:2.3','10x',81],
  ['NAS100','Matières','BUY','21420','21850','21230','1:2.2','15x',87]
].map(([asset,cat,dir,entry,tp,sl,rr,lev,conf])=>({asset,cat,dir,entry,tp,sl,rr,lev,conf}));

const INIT_MATCHES = [
  {id:1,fixtureId:null,sport:'Football',league:'Ligue 1 • 20:00',home:'PSG',away:'Lyon',tip:'PSG & +1.5 Buts',rule:'HOME',odd:1.68,exact:'3 - 1',finalScore:'3 - 1',status:'Gagné',vip:false},
  {id:2,fixtureId:null,sport:'Football',league:'Premier League • 17:30',home:'Arsenal',away:'Chelsea',tip:'Les 2 marquent',rule:'BTTS',odd:1.72,exact:'2 - 1',finalScore:'2 - 1',status:'Gagné',vip:false},
  {id:3,fixtureId:null,sport:'Basketball',league:'NBA • 22:00',home:'Celtics',away:'Heat',tip:'Celtics -5.5 pts',rule:'MANUAL',odd:1.85,exact:'118 - 109',finalScore:'En attente',status:'En cours',vip:true},
  {id:4,fixtureId:null,sport:'Hockey',league:'NHL • 20:00',home:'Oilers',away:'Flames',tip:'+5.5 Buts',rule:'MANUAL',odd:1.80,exact:'4 - 2',finalScore:'4 - 2',status:'Gagné',vip:false},
  {id:5,fixtureId:null,sport:'Handball',league:'LDC • 18:45',home:'Barcelone',away:'Kielce',tip:'Barcelone gagne',rule:'MANUAL',odd:1.55,exact:'33 - 28',finalScore:'33 - 28',status:'Gagné',vip:false},
  {id:6,fixtureId:null,sport:'Volleyball',league:'SuperLega • 19:00',home:'Perugia',away:'Trentino',tip:'+3.5 Sets',rule:'MANUAL',odd:1.62,exact:'3 - 1',finalScore:'En attente',status:'En cours',vip:true},
  {id:7,fixtureId:null,sport:'Rugby',league:'Top 14 • 21:00',home:'Toulouse',away:'La Rochelle',tip:'Toulouse gagne',rule:'MANUAL',odd:1.50,exact:'27 - 16',finalScore:'24 - 26',status:'Perdu',vip:false}
];

function readDB(){
  if(!fs.existsSync(DB_FILE)){
    const d={users:[],payments:[],matches:INIT_MATCHES,trading:INIT_TRADING,apiFootballKey:process.env.APIFOOTBALL_KEY||'',lastSync:0};
    fs.writeFileSync(DB_FILE,JSON.stringify(d,null,2)); return d;
  }
  return JSON.parse(fs.readFileSync(DB_FILE,'utf8'));
}
const writeDB=(d)=>fs.writeFileSync(DB_FILE,JSON.stringify(d,null,2));
const hashPw=(p)=>crypto.scryptSync(p,SECRET,32).toString('hex');
const signTok=(p)=>{ const b=Buffer.from(JSON.stringify(p)).toString('base64url'); return `${b}.${crypto.createHmac('sha256',SECRET).update(b).digest('base64url')}`; };
const verifyTok=(t)=>{ if(!t||!t.includes('.')) return null; const [b,s]=t.split('.'); return crypto.createHmac('sha256',SECRET).update(b).digest('base64url')===s?JSON.parse(Buffer.from(b,'base64url').toString()):null; };
const getUser=(req,db)=>{ const d=verifyTok((req.headers.authorization||'').replace('Bearer ','')); return d?db.users.find(u=>u.id===d.id)||null:null; };
const isAdm=(req,res,next)=>req.headers['x-admin-pass']===ADMIN_PASS?next():res.status(401).json({error:'Mot de passe admin invalide'});

app.post('/api/register',(req,res)=>{
  const {name,contact,password}=req.body;
  if(!name||!contact||!password) return res.status(400).json({error:'Tous les champs sont requis'});
  const db=readDB();
  if(db.users.find(u=>u.contact===contact)) return res.status(409).json({error:'Compte déjà existant'});
  const u={id:Date.now(),name,contact,passwordHash:hashPw(password),plan:'GRATUIT'};
  db.users.push(u); writeDB(db);
  res.json({token:signTok({id:u.id}),user:{id:u.id,name:u.name,contact:u.contact,plan:u.plan}});
});

app.post('/api/login',(req,res)=>{
  const {contact,password}=req.body, db=readDB();
  const u=db.users.find(x=>x.contact===contact&&x.passwordHash===hashPw(password));
  if(!u) return res.status(401).json({error:'Identifiants invalides'});
  res.json({token:signTok({id:u.id}),user:{id:u.id,name:u.name,contact:u.contact,plan:u.plan}});
});

app.get('/api/state',(req,res)=>{
  const db=readDB(), u=getUser(req,db), adm=req.headers['x-admin-pass']===ADMIN_PASS;
  const plan=adm?'ELITE':(u?u.plan:'GRATUIT'), paid=plan!=='GRATUIT';
  const matches=db.matches.map(m=>(m.vip&&!paid)?{...m,tip:'🔒 Réservé VIP',exact:'🔒 VIP',locked:true}:m);
  res.json({user:u?{id:u.id,name:u.name,contact:u.contact,plan:u.plan}:null,plan,matches,trading:db.trading});
});

async function apiFootball(ep,key){
  const j=await fetch(`https://v3.football.api-sports.io/${ep}`,{headers:{'x-apisports-key':key}}).then(r=>r.json());
  if(j.errors&&Object.keys(j.errors).length) throw new Error(Object.values(j.errors).join(', '));
  return j.response||[];
}

app.post('/api/admin/config',isAdm,(req,res)=>{
  const db=readDB(); if(req.body.apiFootballKey!==undefined) db.apiFootballKey=req.body.apiFootballKey.trim();
  writeDB(db); res.json({ok:true});
});

app.post('/api/admin/football/import',isAdm,async(req,res)=>{
  const db=readDB(), key=db.apiFootballKey||process.env.APIFOOTBALL_KEY;
  if(!key) return res.status(400).json({error:'Enregistrez d\'abord votre clé API-Football.'});
  try{
    const today=new Date().toISOString().split('T')[0], all=await apiFootball(`fixtures?date=${today}`,key);
    const top=[2,3,39,140,135,78,61,88,94], ns=all.filter(f=>f.fixture.status.short==='NS');
    const picks=[...ns.filter(f=>top.includes(f.league.id)),...ns.filter(f=>!top.includes(f.league.id))].slice(0,5);
    let added=0;
    for(const f of picks){
      if(db.matches.some(m=>m.fixtureId===f.fixture.id)) continue;
      let tip='Plus de 1.5 Buts', exact='2 - 1', rule='OVER_1_5', odd=1.65;
      try{
        const pr=(await apiFootball(`predictions?fixture=${f.fixture.id}`,key))[0]?.predictions;
        if(pr){
          tip=pr.advice||tip;
          if(pr.winner?.id===f.teams.home.id){ rule=pr.win_or_draw?'HOME_OR_DRAW':'HOME'; exact='2 - 1'; odd=1.78; }
          else if(pr.winner?.id===f.teams.away.id){ rule=pr.win_or_draw?'AWAY_OR_DRAW':'AWAY'; exact='1 - 2'; odd=1.95; }
        }
      }catch{}
      const hh=new Date(f.fixture.date).toLocaleTimeString('fr-FR',{hour:'2-digit',minute:'2-digit'});
      db.matches.unshift({id:Date.now()+added,fixtureId:f.fixture.id,sport:'Football',league:`${f.league.name} • ${hh}`,home:f.teams.home.name,away:f.teams.away.name,tip,rule,odd,exact,finalScore:'En attente',status:'En cours',vip:added%2===1});
      added++;
    }
    writeDB(db); res.json({ok:true,added});
  }catch(e){ res.status(500).json({error:e.message}); }
});

app.post('/api/football/refresh-live',async(req,res)=>{
  const db=readDB(), key=db.apiFootballKey||process.env.APIFOOTBALL_KEY;
  if(!key) return res.status(400).json({error:'Clé API-Football non configurée par l\'admin.'});
  if(Date.now()-(db.lastSync||0)<60000) return res.json({ok:true,cached:true,updated:0});
  const list=db.matches.filter(m=>m.fixtureId&&m.status==='En cours').slice(0,20);
  if(!list.length) return res.json({ok:true,updated:0});
  try{
    const fxList=await apiFootball(`fixtures?ids=${list.map(m=>m.fixtureId).join('-')}`,key);
    let updated=0;
    for(const fx of fxList){
      const m=db.matches.find(x=>x.fixtureId===fx.fixture.id); if(!m) continue;
      const h=fx.goals.home, a=fx.goals.away;
      if(h!==null&&a!==null){ m.finalScore=`${h} - ${a}`; updated++; }
      if(['FT','AET','PEN'].includes(fx.fixture.status.short)&&h!==null&&a!==null){
        const w=m.rule==='HOME'?h>a:m.rule==='AWAY'?a>h:m.rule==='HOME_OR_DRAW'?h>=a:m.rule==='AWAY_OR_DRAW'?a>=h:m.rule==='BTTS'?(h>0&&a>0):(h+a)>=2;
        m.status=w?'Gagné':'Perdu';
      }
    }
    db.lastSync=Date.now(); writeDB(db); res.json({ok:true,updated});
  }catch(e){ res.status(500).json({error:e.message}); }
});

const PRICES={STANDARD:9000,'VIP PRO':21000,ELITE:120000};
app.post('/api/pay/request',async(req,res)=>{
  const db=readDB(), u=getUser(req,db);
  if(!u) return res.status(401).json({error:'Connectez-vous d\'abord pour payer.'});
  const {plan,method,operator,reference}=req.body, amt=PRICES[plan];
  if(!amt) return res.status(400).json({error:'Plan invalide'});
  const tx={id:'SP-'+Date.now(),userId:u.id,userName:u.name,userContact:u.contact,plan,amountFcfa:amt,method,operator:operator||method,reference,status:'En attente',date:new Date().toISOString()};
  if(CINETPAY_KEY&&CINETPAY_SITE&&method!=='Crypto'){
    try{
      const cp=await fetch('https://api-checkout.cinetpay.com/v2/payment',{
        method:'POST',headers:{'Content-Type':'application/json'},
        body:JSON.stringify({apikey:CINETPAY_KEY,site_id:CINETPAY_SITE,transaction_id:tx.id,amount:amt,currency:'XAF',description:`SignalPro ${plan}`,notify_url:`${req.protocol}://${req.get('host')}/api/cinetpay/notify`,return_url:`${req.protocol}://${req.get('host')}/`,channels:'ALL'})
      }).then(r=>r.json());
      if(cp.data?.payment_url){ db.payments.unshift(tx); writeDB(db); return res.json({ok:true,paymentUrl:cp.data.payment_url}); }
    }catch{}
  }
  db.payments.unshift(tx); writeDB(db);
  res.json({ok:true,message:'Paiement enregistré ! En attente de validation Admin.'});
});

app.post('/api/cinetpay/notify',(req,res)=>{
  const db=readDB(), p=db.payments.find(x=>x.id===req.body.cpm_trans_id);
  if(p&&req.body.cpm_result==='00'){ p.status='Validé'; const u=db.users.find(x=>x.id===p.userId); if(u) u.plan=p.plan; writeDB(db); }
  res.send('OK');
});

app.get('/api/admin/overview',isAdm,(req,res)=>{ const db=readDB(); res.json({payments:db.payments,hasKey:Boolean(db.apiFootballKey)}); });
app.post('/api/admin/payment/:id',isAdm,(req,res)=>{
  const db=readDB(), p=db.payments.find(x=>x.id===req.params.id); if(!p) return res.status(404).json({error:'Introuvable'});
  p.status=req.body.action==='approve'?'Validé':'Refusé';
  if(p.status==='Validé'){ const u=db.users.find(x=>x.id===p.userId); if(u) u.plan=p.plan; }
  writeDB(db); res.json({ok:true});
});
app.post('/api/admin/matches',isAdm,(req,res)=>{ const db=readDB(), m={id:Date.now(),fixtureId:null,rule:'MANUAL',finalScore:'En attente',status:'En cours',...req.body}; db.matches.unshift(m); writeDB(db); res.status(201).json(m); });
app.patch('/api/admin/matches/:id',isAdm,(req,res)=>{ const db=readDB(), m=db.matches.find(x=>x.id===Number(req.params.id)); if(!m) return res.status(404).json({error:'Introuvable'}); Object.assign(m,req.body); writeDB(db); res.json(m); });
app.post('/api/admin/trading',isAdm,(req,res)=>{ const db=readDB(); db.trading.unshift(req.body); writeDB(db); res.status(201).json(req.body); });

app.listen(PORT,()=>console.log('SignalPro actif sur port '+PORT));
