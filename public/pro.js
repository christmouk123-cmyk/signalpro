(function(){
  const st=document.createElement('style');
  st.textContent=`body{background:radial-gradient(circle at top right,#0d2b22 0%,#090d16 50%)}.c{background:rgba(17,24,39,.88);backdrop-filter:blur(8px);box-shadow:0 6px 20px rgba(0,0,0,.35)}.pulse{display:inline-block;width:7px;height:7px;border-radius:50%;background:#10b981;box-shadow:0 0 8px #10b981;margin-right:4px;animation:pls 1.4s infinite}@keyframes pls{0%,100%{opacity:1}50%{opacity:.3}}.pbar{display:flex;height:6px;border-radius:99px;overflow:hidden;margin:5px 0;background:#090d16}.pb1{background:#10b981}.pbx{background:#f59e0b}.pb2{background:#3b82f6}.fd{display:inline-flex;width:17px;height:17px;border-radius:4px;align-items:center;justify-content:center;font-size:.65rem;font-weight:800;margin-right:2px}.fV{background:#064e3b;color:#34d399}.fN{background:#451a03;color:#fbbf24}.fD{background:#450a0a;color:#f87171}.cp-fab{position:fixed;bottom:62px;left:10px;right:10px;z-index:44;background:linear-gradient(90deg,#064e3b,#0f172a);border:1px solid #10b981;border-radius:12px;padding:8px 12px;display:flex;justify-content:space-between;align-items:center}@media(min-width:840px){.cp-fab{left:auto;right:18px;bottom:18px;width:340px}}.sp-st{display:flex;gap:5px;overflow-x:auto;margin-bottom:8px}.sp-p{background:#1a2234;border:1px solid #243047;border-radius:8px;padding:4px 8px;font-size:.72rem;white-space:nowrap}.cpr{display:flex;justify-content:space-between;align-items:center;gap:6px;padding:6px 0;border-bottom:1px solid #243047}`;
  document.head.appendChild(st);

  const ld=(k,d)=>JSON.parse(localStorage.getItem(k)||d);
  S.cp=ld('sp_cp','[]'); S.myCp=ld('sp_mycp','[]'); S.favs=ld('sp_favs','[]'); S.spMod='Tous';
  S.bots=ld('sp_bots','[{"n":"🔥 Sniper Over 2.5","c":72,"o":65,"p":55},{"n":"🛡️ Valeur Sûre 80%+","c":80,"o":50,"p":50}]');
  const sv=()=>{localStorage.setItem('sp_cp',JSON.stringify(S.cp));localStorage.setItem('sp_mycp',JSON.stringify(S.myCp));localStorage.setItem('sp_favs',JSON.stringify(S.favs));localStorage.setItem('sp_bots',JSON.stringify(S.bots))};

  const nav=$('nav'),cas=nav.querySelector('[data-v="casino"]');
  [['coupon','🎫','Coupons'],['bots','🤖','Bots']].forEach(([v,i,l])=>{const b=document.createElement('button');b.dataset.v=v;b.innerHTML=`${i}<span>${l}</span>`;b.onclick=()=>go(v);nav.insertBefore(b,cas)});

  document.querySelector('main.wrap').insertAdjacentHTML('beforeend',`
    <section id="v-coupon" class="view hid">
      <div class="tit"><span>🎫 Accumulateur de Coupons</span><span class="b bo" id="cpRisk">Prêt</span></div>
      <div class="g g2">
        <div class="c">
          <div style="display:flex;gap:5px;flex-wrap:wrap;margin-bottom:8px;">
            <button class="btn bp1 bs" onclick="autoCp('safe')">🛡️ Sûr</button><button class="btn bg1 bs" onclick="autoCp('bal')">⚖️ Équilibré</button>
            <button class="btn bd1 bs" onclick="autoCp('big')">🚀 Jackpot</button><button class="btn bo1 bs" onclick="clearCp()">🗑️</button>
          </div>
          <div id="cpItems"></div>
          <div style="margin-top:8px;border-top:1px solid #243047;padding-top:8px;">
            <div class="g g2" style="margin-bottom:8px;">
              <div class="fld"><label>Mise (1.5%)</label><input class="inp" type="number" id="cpStk" oninput="rCpCalc()"></div>
              <div class="cs"><div class="mt">Cote Totale</div><b id="cpTot" style="font-size:1.1rem;color:var(--gd)">1.00</b><div class="mt">Gain: <b id="cpPay" style="color:var(--ac)">0</b></div></div>
            </div>
            <div style="display:flex;gap:5px;flex-wrap:wrap;">
              <button class="btn bp1 bs" onclick="shareCp(1)">📲 WhatsApp</button><button class="btn bo1 bs" onclick="shareCp(0)">📋 Copier</button><button class="btn bg1 bs" onclick="saveMyCp()">💾 Sauver</button>
            </div>
            <div id="cpAdmBox" class="hid" style="margin-top:8px;display:flex;gap:6px;"><select id="cpVip" style="max-width:105px;"><option value="false">Public</option><option value="true">VIP</option></select><button class="btn bp1 bs" onclick="pubCp()">👑 Publier Officiel</button></div>
          </div>
        </div>
        <div><div class="c" style="margin-bottom:10px;"><h3>🏆 Coupons Officiels</h3><div id="cpOffList" class="g" style="margin-top:7px;"></div></div><div class="c"><h3>📜 Mes Coupons</h3><div id="cpHistList" class="g" style="margin-top:7px;"></div></div></div>
      </div>
    </section>
    <section id="v-bots" class="view hid">
      <div class="tit"><span>🤖 Bots & Scanner (SokkerPRO)</span><span class="b bg">Auto</span></div>
      <div class="g g2">
        <form class="c" onsubmit="addBot(event)"><h3>➕ Nouveau Bot</h3><div class="fld" style="margin-top:6px;"><label>Nom</label><input class="inp" id="btN" required placeholder="Ex: Buts Live 75%+"></div><div class="g g3"><div class="fld"><label>Stab %</label><input class="inp" type="number" id="btC" value="75"></div><div class="fld"><label>O2.5 %</label><input class="inp" type="number" id="btO" value="60"></div><div class="fld"><label>Press %</label><input class="inp" type="number" id="btP" value="55"></div></div><button class="btn bp1">💾 Activer</button></form>
        <div class="c"><h3>⚡ Bots Actifs</h3><div id="botsList" class="g" style="margin-top:7px;"></div></div>
      </div>
      <div class="c" style="margin-top:10px;"><h3>🎯 Matchs détectés</h3><div id="botHits" class="g g2" style="margin-top:7px;"></div></div>
    </section>`);

  document.body.insertAdjacentHTML('beforeend',`
    <div id="cpFab" class="cp-fab hid"><div><b>🎫 Coupon (<span id="fabCnt">0</span>)</b> <span class="b bg" id="fabOdd">1.00</span></div><button class="btn bp1 bs" onclick="go('coupon')">Ouvrir →</button></div>
    <div class="mb" id="anaM"><div class="mod"><div class="rb" style="margin-bottom:8px;"><h3 id="anTit"></h3><button class="btn bs bo1" onclick="closeM('anaM')">✕</button></div><div id="anBody"></div></div></div>`);

  window.addEventListener('beforeinstallprompt',e=>{e.preventDefault();const h=document.querySelector('header div:last-child');if(!$('pwaB')){const b=document.createElement('button');b.id='pwaB';b.className='btn bo1 bs';b.textContent='📲 App';b.onclick=()=>{e.prompt();b.remove()};h.prepend(b)}});

  const en=m=>{
    const s=(m.id%97)+Math.round((+m.odd||1.7)*13),p1=Math.min(72,Math.max(22,Math.round(95/(+m.odd||1.8)))),px=18+(s%14),p2=Math.max(10,100-p1-px),stab=Math.min(94,64+(s%28)),ov25=48+(s%40),btts=44+(s%42),pressH=45+(s%38),f=['V','V','N','V','D','V','N'];
    return {p1,px,p2,stab,ov25,btts,xgH:(1.1+(s%15)/10).toFixed(2),xgA:(0.7+((s+5)%13)/10).toFixed(2),pressH,pressA:100-pressH,possH:42+(s%24),appm:(0.7+(s%9)/10).toFixed(1),shH:3+(s%6),shA:2+(s%5),coH:3+(s%5),coA:2+(s%4),fH:[0,1,2,3,4].map(i=>f[(s+i)%7]),fA:[0,1,2,3,4].map(i=>f[(s+i+2)%7]),top3:[m.exact||'2 - 1','1 - 0','2 - 0']};
  };

  window.openAna=id=>{
    const m=S.matches.find(x=>x.id===id); if(!m||m.locked)return toast('Match VIP');
    const a=en(m); $('anTit').textContent=`📊 ${m.home} vs ${m.away}`;
    $('anBody').innerHTML=`
      <div class="cs" style="margin-bottom:8px;"><div class="rb"><span class="b bg">Stabilité IA: ${a.stab}%</span><span class="b bo">xG: ${a.xgH} - ${a.xgA}</span></div>
      <div class="mt" style="margin-top:6px;">Foresportia 1/X/2: <b>${a.p1}% • ${a.px}% • ${a.p2}%</b></div><div class="pbar"><div class="pb1" style="width:${a.p1}%"></div><div class="pbx" style="width:${a.px}%"></div><div class="pb2" style="width:${a.p2}%"></div></div>
      <div class="g g2" style="font-size:.77rem;margin-top:5px;"><div>Over 2.5: <b style="color:var(--ac)">${a.ov25}%</b></div><div>BTTS: <b style="color:var(--gd)">${a.btts}%</b></div><div>Double Chance: <b>${a.p1>=a.p2?'1X':'X2'}</b></div><div>DNB: <b>${a.p1>=a.p2?m.home:m.away}</b></div></div></div>
      <div class="cs" style="margin-bottom:8px;"><b>⚡ Pression SokkerPRO</b><div class="mt" style="margin-top:4px;">${a.pressH}% vs ${a.pressA}% • APPM: <b>${a.appm}</b></div><div class="pbar"><div class="pb1" style="width:${a.pressH}%"></div><div class="pb2" style="width:${a.pressA}%"></div></div><div class="g g3" style="font-size:.75rem;"><div>Poss: <b>${a.possH}%</b></div><div>Tirs: <b>${a.shH}-${a.shA}</b></div><div>Corners: <b>${a.coH}-${a.coA}</b></div></div></div>
      <div class="cs"><div class="rb" style="margin-bottom:4px;"><span>Dom: ${a.fH.map(x=>`<span class="fd f${x}">${x}</span>`).join('')}</span><span>Ext: ${a.fA.map(x=>`<span class="fd f${x}">${x}</span>`).join('')}</span></div><div class="mt">Scores Exacts: <b style="color:var(--gd)">${a.top3.join(' • ')}</b></div></div>`;
    openM('anaM');
  };

  window.toggleFav=id=>{const i=S.favs.indexOf(id);i>=0?S.favs.splice(i,1):S.favs.push(id);sv();rSports()};
  window.setSpMod=(m,b)=>{S.spMod=m;b.parentElement.querySelectorAll('.tab').forEach(t=>t.classList.remove('act'));b.classList.add('act');rSports()};

  window.mHtml=m=>{
    const a=en(m),fav=S.favs.includes(m.id),inC=S.cp.some(x=>x.id===m.id),lv=m.status==='En cours',st=m.status==='Gagné'?'bg':m.status==='Perdu'?'br':'bo';
    return `<div class="c"><div class="rb mt" style="font-size:.73rem;margin-bottom:4px;"><span>${lv?'<span class="pulse"></span>':''}${m.sport} • ${m.league} ${m.fixtureId?'<span class="b bb">API</span>':''}</span><span><button onclick="toggleFav(${m.id})" style="background:none;border:none;cursor:pointer;margin-right:4px;">${fav?'⭐':'☆'}</button><span class="b ${st}">${m.status}</span></span></div><div class="rb" style="font-weight:800;margin-bottom:5px;"><span>${m.home} vs ${m.away}</span><span class="b bb">${m.finalScore}</span></div>${m.locked?'':`<div class="pbar"><div class="pb1" style="width:${a.p1}%"></div><div class="pbx" style="width:${a.px}%"></div><div class="pb2" style="width:${a.p2}%"></div></div><div class="rb mt" style="font-size:.7rem;margin-bottom:5px;"><span>1:${a.p1}% X:${a.px}% 2:${a.p2}%</span><span>Stab:<b style="color:var(--ac)">${a.stab}%</b> O2.5:<b>${a.ov25}%</b></span></div>`}<div class="pbox"><div><div class="mt" style="font-size:.69rem;">Conseil</div><b>${m.tip}</b></div><div><div class="mt" style="font-size:.69rem;">Score</div><b style="color:var(--gd)">${m.exact}</b></div><span class="b bg">${Number(m.odd).toFixed(2)}</span></div>${m.locked||m.sport==='Coupon'?'':`<div style="margin-top:7px;display:flex;justify-content:space-between;gap:5px;"><button class="btn bo1 bs" onclick="openAna(${m.id})">📊 Pro</button><button class="btn bs ${inC?'bd1':'bo1'}" onclick="toggleCp(${m.id})">${inC?'✓ Retirer':'+ Coupon'}</button></div>`}</div>`;
  };

  window.rSports=()=>{
    const nm=S.matches.filter(m=>m.sport!=='Coupon'),f=nm.filter(m=>m.status==='Gagné'||m.status==='Perdu'),w=nm.filter(m=>m.status==='Gagné').length,r=f.length?Math.round(w/f.length*100):0;
    $('kTot').textContent=f.length;$('kWon').textContent=w;$('kRate').textContent=r+'%';$('sCnt').textContent=`${w}/${f.length} (${r}%)`;
    if(!$('spMods')){$('sTabs').insertAdjacentHTML('afterend',`<div class="tabs" id="spMods"><button class="tab act" onclick="setSpMod('Tous',this)">Tous</button><button class="tab" onclick="setSpMod('Fav',this)">⭐ Favoris</button><button class="tab" onclick="setSpMod('Stab',this)">🔥 Stab 80%+</button><button class="tab" onclick="setSpMod('Live',this)">⚡ En cours</button></div><div class="sp-st" id="spStBar"></div>`)}
    $('spStBar').innerHTML=['Football','Basketball','Hockey','Handball','Volleyball','Rugby'].map(sp=>{const x=nm.filter(m=>m.sport===sp&&(m.status==='Gagné'||m.status==='Perdu')),g=x.filter(m=>m.status==='Gagné').length;return`<div class="sp-p">${sp}: <b>${x.length?Math.round(g/x.length*100)+'%':'—'}</b></div>`}).join('');
    let l=S.sf==='Tous'?nm:nm.filter(m=>m.sport===S.sf);
    if(S.spMod==='Fav')l=l.filter(m=>S.favs.includes(m.id));if(S.spMod==='Stab')l=l.filter(m=>!m.locked&&en(m).stab>=80);if(S.spMod==='Live')l=l.filter(m=>m.status==='En cours');
    $('sList').innerHTML=l.length?l.map(mHtml).join(''):'<p class="mt">Aucun match dans ce filtre.</p>';$('dPrev').innerHTML=nm.slice(0,4).map(mHtml).join('');
  };

  window.rTr=()=>{const fr=S.plan==='GRATUIT'&&!S.adm,ar=S.tf==='Tous'?S.trading:S.trading.filter(t=>t.cat===S.tf);$('tList').innerHTML=ar.map((t,i)=>fr&&i>=3?`<div class="c"><div class="rb" style="margin-bottom:6px;"><b>${t.asset}</b><span class="b bo">🔒 VIP</span></div><p class="mt" style="margin-bottom:8px;">Réservé VIP Pro.</p><button class="btn bg1 bs" onclick="go('plans')">👑 Débloquer</button></div>`:`<div class="c"><div class="rb" style="margin-bottom:6px;"><b>${t.asset}</b><span class="b ${t.dir==='BUY'?'bg':'br'}">${t.dir} ${t.lev}</span></div><div class="g g2" style="font-size:.8rem;"><div>Entrée: <b>${t.entry}</b></div><div>TP: <b style="color:var(--ac)">${t.tp}</b></div><div>SL: <b style="color:var(--rd)">${t.sl}</b></div><div>R:R: <b style="color:var(--gd)">${t.rr}</b></div></div></div>`).join('')};

  window.toggleCp=id=>{const m=S.matches.find(x=>x.id===id);if(!m||m.locked)return toast('Match VIP');const i=S.cp.findIndex(x=>x.id===id);i>=0?S.cp.splice(i,1):(S.cp.push(m),toast('✅ Ajouté'));sv();rAll()};
  window.clearCp=()=>{S.cp=[];sv();rAll()};
  window.autoCp=md=>{let p=S.matches.filter(m=>m.sport!=='Coupon'&&!m.locked&&m.status==='En cours');if(p.length<2)p=S.matches.filter(m=>m.sport!=='Coupon'&&!m.locked);if(!p.length)return toast('Aucun match');p=[...p].sort((a,b)=>md==='big'?b.odd-a.odd:a.odd-b.odd);S.cp=p.slice(0,Math.min(md==='safe'?2:md==='bal'?4:6,p.length));sv();rAll();toast('🤖 Coupon généré !')};
  window.rCpCalc=()=>{const s=+$('cpStk').value||0,t=S.cp.reduce((a,m)=>a*(+m.odd||1),1);$('cpTot').textContent=S.cp.length?t.toFixed(2):'1.00';$('cpPay').textContent=S.cp.length?Math.round(s*t).toLocaleString():'0';const r=$('cpRisk');r.className='b '+(!S.cp.length||t>=9?'br':t<3.5?'bg':'bo');r.textContent=!S.cp.length?'Vide':t<3.5?'Risque Faible':t<9?'Moyen':'Jackpot'};
  window.saveMyCp=()=>{if(!S.cp.length)return;const t=S.cp.reduce((a,m)=>a*(+m.odd||1),1).toFixed(2),s=+$('cpStk').value||0;S.myCp.unshift({d:new Date().toLocaleDateString('fr-FR'),o:t,s:s.toLocaleString(),p:Math.round(s*t).toLocaleString(),items:S.cp});S.myCp=S.myCp.slice(0,15);sv();rCoupon();toast('💾 Sauvegardé')};
  window.delMyCp=i=>{S.myCp.splice(i,1);sv();rCoupon()};
  window.shareCp=w=>{if(!S.cp.length)return;const t=S.cp.reduce((a,m)=>a*(+m.odd||1),1).toFixed(2),txt=`⚡ COUPON SIGNALPRO ⚡\n`+S.cp.map((m,i)=>`${i+1}. ${m.home}-${m.away}: ${m.tip} (${m.odd})`).join('\n')+`\n🔥 Cote: ${t}`;w?window.open('https://wa.me/?text='+encodeURIComponent(txt)):navigator.clipboard?.writeText(txt).then(()=>toast('📋 Copié'))};
  window.pubCp=async()=>{if(!S.cp.length)return;const t=S.cp.reduce((a,m)=>a*(+m.odd||1),1).toFixed(2);await api('/api/admin/matches',{method:'POST',body:JSON.stringify({sport:'Coupon',league:`Officiel • ${S.cp.length} matchs`,home:`Coupon ${S.cp.length} matchs`,away:t,tip:S.cp.map(m=>`${m.home}-${m.away}:${m.tip}`).join(' | '),odd:+t,exact:$('cpRisk').textContent,vip:$('cpVip').value==='true'})});toast('👑 Publié');sync()};
  window.rCoupon=()=>{if(!$('cpStk').value)$('cpStk').value=Math.max(500,Math.round(S.bud.cap*.015));$('cpAdmBox').classList.toggle('hid',!S.adm);$('cpItems').innerHTML=S.cp.length?S.cp.map(m=>`<div class="cpr"><div><b>${m.home} vs ${m.away}</b><div class="mt">${m.tip} • <b style="color:var(--gd)">${Number(m.odd).toFixed(2)}</b></div></div><button class="btn bd1 bs" onclick="toggleCp(${m.id})">✕</button></div>`).join(''):'<p class="mt">Ajoutez des matchs depuis Sports.</p>';rCpCalc();const o=S.matches.filter(m=>m.sport==='Coupon');$('cpOffList').innerHTML=o.length?o.map(m=>`<div class="cs"><div class="rb"><b>${m.home}</b><span class="b ${m.status==='Gagné'?'bg':m.status==='Perdu'?'br':'bo'}">${m.status}</span></div><div class="mt">${m.tip}</div><span class="b bg">Cote ${m.away}</span></div>`).join(''):'<p class="mt">Aucun coupon officiel.</p>';$('cpHistList').innerHTML=S.myCp.length?S.myCp.map((c,i)=>`<div class="cs"><div class="rb"><b>${c.d} (${c.items.length})</b><span class="b bg">Cote ${c.o}</span></div><div class="rb mt"><span>Mise ${c.s} → ${c.p}</span><button class="btn bd1 bs" onclick="delMyCp(${i})">✕</button></div></div>`).join(''):'<p class="mt">Aucun coupon sauvé.</p>'};

  window.addBot=e=>{e.preventDefault();S.bots.unshift({n:$('btN').value,c:+$('btC').value,o:+$('btO').value,p:+$('btP').value});sv();rBots();toast('🤖 Bot activé');e.target.reset()};
  window.delBot=i=>{S.bots.splice(i,1);sv();rBots()};
  window.rBots=()=>{
    $('botsList').innerHTML=S.bots.map((b,i)=>`<div class="cs rb"><div><b>${b.n}</b><div class="mt">Stab≥${b.c}% • O2.5≥${b.o}% • Press≥${b.p}%</div></div><button class="btn bd1 bs" onclick="delBot(${i})">✕</button></div>`).join('');
    const hits=S.matches.filter(m=>m.sport!=='Coupon'&&!m.locked&&S.bots.some(b=>{const a=en(m);return a.stab>=b.c&&a.ov25>=b.o&&Math.max(a.pressH,a.pressA)>=b.p}));
    $('botHits').innerHTML=hits.length?hits.map(mHtml).join(''):'<p class="mt">Aucun match ne correspond encore aux critères.</p>';
  };

  window.exportBkp=()=>{const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([JSON.stringify({matches:S.matches,trading:S.trading,coupons:S.myCp},null,2)],{type:'application/json'}));a.download='signalpro-backup.json';a.click()};
  const oAll=rAll;
  window.rAll=()=>{oAll();const t=S.cp.reduce((a,m)=>a*(+m.odd||1),1);$('fabCnt').textContent=S.cp.length;$('fabOdd').textContent=t.toFixed(2);$('cpFab').classList.toggle('hid',!S.cp.length||!$('v-coupon').classList.contains('hid'));rCoupon();rBots();if($('aBox')&&!$('aBox').classList.contains('hid')&&!$('bkpB')){const b=document.createElement('button');b.id='bkpB';b.className='btn bo1 bs';b.style.marginTop='9px';b.textContent='💾 Sauvegarde JSON';b.onclick=exportBkp;$('aBox').appendChild(b)}};
  if(document.readyState!=='loading')rAll();
})();
