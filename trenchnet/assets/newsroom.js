/* TrenchNet Newsroom v2: authors, wallet, tips, sharing. v1: masthead, sections, live ticker, article tools, app nav, PWA. */
(function(){'use strict';
var BASE='/halex-web/trenchnet/',here=location.pathname;
/* Outgoing app links: obscure redirect + nofollow sponsored ugc noopener noreferrer.
   Internal TrenchNet news links are never touched. */
var OUT=[['/halex-web/trenchnet/trenchswap/','k7x2'],['/halex-web/trenchswap/','k7x2'],
 ['/halex-web/fire-button/','m4q9'],['/halex-web/halex-m/','z8p3'],
 ['/halex-web/zinium/','v5n6'],['/halex-web/serviceplus/','r3t8'],
 ['/halex-web/halex-ai/','h6w4'],['/halex-web/invest/','p2s7']];
var OUTREL='nofollow sponsored ugc noopener noreferrer';
function fixOut(scope){(scope||document).querySelectorAll('a[href]').forEach(function(a){
 var u;try{u=new URL(a.getAttribute('href'),location.href)}catch(_){return}
 if(u.origin!==location.origin)return;
 for(var i=0;i<OUT.length;i++){var p=OUT[i][0];
  if(u.pathname===p.slice(0,-1)||u.pathname.indexOf(p)===0){
   var rest=u.pathname.slice(p.length)+u.search;
   a.setAttribute('href',BASE+'go/'+OUT[i][1]+'/'+(rest?'#'+rest:''));
   a.setAttribute('rel',OUTREL);return}}})}
/* shared guard script, every page */
if(!window.__TN_UXSS__){var ux=document.createElement('script');ux.src=BASE+'assets/uxss-shell.js';document.head.appendChild(ux)}
if(document.querySelector('.tn-top'))return;document.documentElement.classList.add('tn-ready');
var secs=[['Home',''],['Latest','stories/'],['Markets','market/'],['Solana Today','solana-today/'],['CLOUT','clout/'],['Trending','trending/'],['Our Building Blog','reviews/'],['Video','video/'],['TrenchSwap','go/k7x2/'],['Exposure','get-your-project-exposure/'],['Write','write/'],['Wallet','wallet/']];
function on(p){return p===''?here===BASE:here.indexOf(BASE+p)===0}
var d=new Date(),date=d.toLocaleDateString('en-US',{weekday:'long',month:'long',day:'numeric',year:'numeric'});
var top=document.createElement('div');top.className='tn-top';
top.innerHTML='<div class="tn-top-in"><a class="tn-logo" href="'+BASE+'"><img class="tnet-mark" src="'+BASE+'assets/tnet-logo.svg?v=blue2" alt="" width="34" height="34"><span><b>TRENCH<i>NET</i></b><small>NEWS</small></span></a><span class="tn-date">'+date+'</span><span class="tn-live">LIVE</span><form class="tn-search" action="'+BASE+'stories/"><input name="q" type="search" placeholder="Search news" aria-label="Search TrenchNet News"></form></div><nav class="tn-nav" aria-label="Sections">'+secs.map(function(s){return '<a class="'+(on(s[1])?'on ':'')+(s[0]==='Exposure'?'cta':'')+'"'+(on(s[1])?' aria-current="page"':'')+(s[0]==='TrenchSwap'?' rel="'+OUTREL+'"':'')+' href="'+BASE+s[1]+'">'+s[0]+'</a>'}).join('')+'</nav>';
document.body.insertBefore(top,document.body.firstChild);
var onTab=top.querySelector('.tn-nav a.on');if(onTab&&onTab.scrollIntoView)try{onTab.scrollIntoView({block:'nearest',inline:'center'})}catch(_){}
var tick=document.createElement('div');tick.className='tn-ticker';tick.innerHTML='<div class="tn-ticker-in"><b>LATEST</b><a href="'+BASE+'stories/">Loading headlines…</a></div>';
top.after(tick);
fetch(BASE+'feed.json').then(function(r){return r.json()}).then(function(f){var items=(f.items||[]).slice(0,8),i=0,a=tick.querySelector('a');if(!items.length)return;
 function show(){a.textContent=items[i].title;a.href=items[i].url;i=(i+1)%items.length}show();setInterval(show,6000)}).catch(function(){});
var prog=document.createElement('div');prog.className='tn-progress';document.body.appendChild(prog);
addEventListener('scroll',function(){var h=document.documentElement;prog.style.width=(h.scrollTop/(h.scrollHeight-h.clientHeight||1)*100)+'%'},{passive:true});
if(/\/stories\/[^/]+\//.test(here)){
 var url=encodeURIComponent(location.href),ttl=encodeURIComponent(document.title.replace(/\s*\|\s*TrenchNet News\s*$/,''));
 var shares=[['X','https://x.com/intent/post?text='+ttl+'&url='+url],
  ['Facebook','https://www.facebook.com/sharer/sharer.php?u='+url],
  ['Telegram','https://t.me/share/url?url='+url+'&text='+ttl],
  ['WhatsApp','https://wa.me/?text='+ttl+'%20'+url],
  ['Reddit','https://www.reddit.com/submit?url='+url+'&title='+ttl],
  ['LinkedIn','https://www.linkedin.com/sharing/share-offsite/?url='+url],
  ['Email','mailto:?subject='+ttl+'&body='+url]];
 var icons={X:'𝕏',Facebook:'f',Telegram:'➤',WhatsApp:'✆',Reddit:'◉',LinkedIn:'in',Email:'✉'};
 var tools=document.createElement('div');tools.className='tn-tools tn-share';
 tools.innerHTML=shares.map(function(x){
   return '<a target="_blank" rel="noopener" title="Share on '+x[0]+'" aria-label="Share on '+x[0]+'" href="'+x[1]+'">'+icons[x[0]]+'</a>'}).join('')
  +'<button data-a="save" title="Save article" aria-label="Save article">☆</button>'
  +'<span class="tn-tools-sep"></span><button data-a="small" title="Smaller text" aria-label="Smaller text">A−</button><button data-a="big" title="Larger text" aria-label="Larger text">A+</button>'
  +'<span class="tn-tools-spacer"></span><button data-a="radio" class="tn-speaker" title="Read it: TrenchNet AI Radio" aria-label="Open Read it AI radio">\uD83D\uDD0A</button>'
  +'<button data-a="tip" class="tn-tipbtn" title="Tip this Author in SOL, USDC or project tokens">◎ Tip</button>';
 var h1=document.querySelector('h1');if(h1)h1.after(tools);
 var tipbar=document.createElement('div');tipbar.className='tn-tipbar';
 tipbar.innerHTML='<div><b>Enjoyed this reporting?</b><span>Tip the author in SOL, USDC, or a project token. Author receives 99.91%, 0.09% covers gas reserve. No account needed with a TrenchNet Wallet.</span></div><button data-a="tip" class="tn-tipbtn">◎ Tip this Author</button>';
 document.querySelectorAll('img[src*="trenchnet-og.vercel.app/stories-"]').forEach(function(im){var f=im.closest('figure')||im;f.classList.add('tn-ogcard-hide')});
 var meta=document.querySelector('.meta,.byline,[class*=byline]');
 var authorName='TrenchNet News Desk';
 if(meta){var mm=meta.textContent.match(/By\s+([^,·|]+)/);if(mm)authorName=mm[1].trim();
  if(!meta.querySelector('a'))meta.innerHTML=meta.innerHTML.replace(/By\s+([^,·|]+)/,'By <a class="tn-byline-link" href="'+BASE+'authors/">$1</a>')}
 var foot=document.createElement('div');foot.className='tn-author-foot';
 foot.innerHTML='<span class="tn-author-ava"><img src="https://trenchnet-og.vercel.app/tnet-favicon.png" alt="TrenchNet News" width="46" height="46"></span><div><b><a href="'+BASE+'authors/">'+authorName+'</a></b>'
  +'<span>Independent reporting from the trenches. Follow this author, read more of their work, or tip them in SOL, USDC, or project tokens.</span>'
  +'<span class="tn-author-links"><a href="'+BASE+'authors/">Author profile</a> · <a href="'+BASE+'stories/">More stories</a> · <a href="'+BASE+'write/">Write for TrenchNet</a></span></div>';
 var art=document.querySelector('article')||document.querySelector('main')||document.querySelector('.wrap');
 if(art){art.appendChild(foot);art.appendChild(tipbar)}
 /* Quick Hits: small, fine, thin */
 document.querySelectorAll('h2,h3').forEach(function(h){if(/quick hits/i.test(h.textContent)){var q=h.closest('section,div,aside')||h.parentElement;if(q)q.classList.add('tn-quickhits')}});
 /* Rotating ad break inside the article (never at the top) */
 if(art){
  var ads=[
   {t:'Fire Button',s:'Tap. Trade. Powered by TrenchSwap.',u:BASE+'go/m4q9/',img:'https://trench-share.vercel.app/firebutton-og.jpg',c:'Get the app'},
   {t:'TrenchSwap',s:'Trade Solana and EVM tokens from the trenches.',u:BASE+'go/k7x2/',c:'Open TrenchSwap'},
   {t:'HALEX-M',s:'Blockchain AI in your pocket. Research before you ape.',u:BASE+'go/z8p3/',c:'Open HALEX-M'},
   {t:'Your project here',s:'Reach TrenchNet readers from $15 for 5 days.',u:BASE+'buy-an-ad/',c:'Buy this space'}];
  var ad=document.createElement('aside');ad.className='tn-ad';ad.setAttribute('aria-label','Advertisement');
  ad.innerHTML='<div class="tn-ad-head"><span class="tn-ad-tag">AD</span><a href="'+BASE+'buy-an-ad/">Advertise here</a></div>'
   +'<a class="tn-ad-box" target="_blank" rel="nofollow sponsored ugc noopener noreferrer"><span class="tn-ad-txt"><b></b><small></small><em></em></span><img alt="" hidden></a>'
   +'<div class="tn-ad-dots">'+ads.map(function(_,i){return '<i'+(i===0?' class="on"':'')+'></i>'}).join('')+'</div>';
  var paras=[].filter.call(art.querySelectorAll('p'),function(p){return !p.closest('.tn-author-foot,.tn-tipbar,.tn-quickhits')&&p.textContent.trim().length>60});
  var slot=paras[Math.min(3,paras.length-1)];
  if(slot&&paras.length>2)slot.after(ad);else art.insertBefore(ad,foot);
  var ai=0,box=ad.querySelector('.tn-ad-box'),dots=ad.querySelectorAll('.tn-ad-dots i');
  function showAd(){var a=ads[ai];box.href=a.u;box.rel=a.u.indexOf(BASE+'buy-an-ad/')===0?'noopener':OUTREL;box.querySelector('b').textContent=a.t;
   box.querySelector('small').textContent=a.s;box.querySelector('em').textContent=a.c+' →';
   var im=box.querySelector('img');if(a.img){im.src=a.img;im.alt=a.t;im.hidden=false;box.classList.add('has-img')}else{im.hidden=true;box.classList.remove('has-img')}
   dots.forEach(function(d,i){d.classList.toggle('on',i===ai)});ai=(ai+1)%ads.length}
  showAd();setInterval(showAd,6000);
 }
 function authorWallet(){var el=document.querySelector('[data-author-wallet]');
  return (el&&el.getAttribute('data-author-wallet'))||'utJ3CPNT6zHiaQvr356vURiQVQ3GhobWUDbRMUybHww'}
 function projectToken(){var el=document.querySelector('[data-project-token-mint]');
  if(!el)return null;var mint=el.getAttribute('data-project-token-mint');
  if(!mint||!/^[1-9A-HJ-NP-Za-km-z]{32,44}$/.test(mint))return null;
  return{mint:mint,symbol:(el.getAttribute('data-project-token-symbol')||'Project token').slice(0,16),
   name:(el.getAttribute('data-project-token-name')||'').slice(0,40)}}
 function escHtml(t){return String(t).replace(/[<>&"]/g,function(c){
  return{'<':'&lt;','>':'&gt;','&':'&amp;','"':'&quot;'}[c]})}
 function openTip(){
  var proj=projectToken();
  var m=document.createElement('div');m.className='tn-modal';m.setAttribute('role','dialog');m.setAttribute('aria-label','Tip this author');
  m.innerHTML='<div class="tn-modal-in"><button class="tn-x" aria-label="Close">×</button>'
   +'<h3>◎ Tip this Author</h3><p class="tn-dim">Tip in <b>SOL, USDC'+(proj?', or the project token <b>'+escHtml(proj.symbol)+'</b>':'')
   +'</b> — or any token in your TrenchNet Wallet. Author gets <b>99.91%</b>, 0.09% gas reserve, one transaction. Tips are voluntary and final.</p>'
   +'<label>Currency<select id="tn-tip-cur" class="tn-in">'
   +'<option value="SOL" data-sym="SOL" data-dec="9">◎ SOL</option>'
   +'<option value="EPjFWdd5AufqSSqeM2qN1xzybapC8G4wEGGkZwyTDt1v" data-sym="USDC" data-dec="6">$ USDC</option>'
   +(proj?'<option value="'+proj.mint+'" data-sym="'+escHtml(proj.symbol)+'" data-dec="6">◆ '+escHtml(proj.symbol)
     +(proj.name?' · '+escHtml(proj.name):'')+' (project token)</option>':'')
   +'</select></label>'
   +'<div class="tn-amt" id="tn-tip-presets"></div>'
   +'<label>Amount (<span id="tn-tip-unit">SOL</span>)<input id="tn-tip-amt" type="number" step="any" min="0" value="0.05"></label>'
   +'<p class="tn-dim" id="tn-tip-split"></p>'
   +'<label>TrenchNet Wallet password<input id="tn-tip-pw" type="password" autocomplete="current-password" placeholder="Unlock your wallet"></label>'
   +'<button id="tn-tip-go" class="tn-tipbtn wide">Send tip</button>'
   +'<p class="tn-dim">Token tips need a little SOL in the wallet for network fee and, the first time, token-account rent (about 0.002 SOL per new account). No wallet yet? <a href="'+BASE+'wallet/">Create a free TrenchNet Wallet</a>, fund it, tip and earn. Or pay the author share from any Solana wallet app: <a id="tn-tip-uri" href="#">open payment link</a>.</p>'
   +'<p class="tn-dim" id="tn-tip-msg" role="status"></p></div>';
  document.body.appendChild(m);
  var cur=m.querySelector('#tn-tip-cur'),amt=m.querySelector('#tn-tip-amt'),
      split=m.querySelector('#tn-tip-split'),msg=m.querySelector('#tn-tip-msg'),
      presets=m.querySelector('#tn-tip-presets'),unit=m.querySelector('#tn-tip-unit');
  var PRESETS={SOL:[0.01,0.05,0.1,0.5],USDC:[1,5,10,25]};
  function sym(){return cur.options[cur.selectedIndex].dataset.sym}
  function dec(){return parseInt(cur.options[cur.selectedIndex].dataset.dec||'6',10)}
  function drawPresets(){var list=PRESETS[sym()]||[100,1000,10000,100000];
   presets.innerHTML=list.map(function(v){return '<button data-v="'+v+'">'+v.toLocaleString()+' '+escHtml(sym())+'</button>'}).join('')}
  function upd(){var v=parseFloat(amt.value)||0;unit.textContent=sym();
   split.textContent=v>0?('Author receives '+(v*0.9991).toLocaleString(undefined,{maximumFractionDigits:6})+' '+sym()
    +' · gas reserve '+(v*0.0009).toLocaleString(undefined,{maximumFractionDigits:6})+' '+sym()):'';
   var uri='solana:'+authorWallet()+'?amount='+(v*0.9991).toFixed(6)
    +(cur.value!=='SOL'?'&spl-token='+cur.value:'')
    +'&label='+encodeURIComponent('TrenchNet tip')+'&message='+encodeURIComponent('Tip: '+document.title);
   m.querySelector('#tn-tip-uri').href=uri}
  amt.addEventListener('input',upd);
  cur.addEventListener('change',function(){
   amt.value=sym()==='SOL'?'0.05':(sym()==='USDC'?'5':'1000');drawPresets();upd()});
  presets.addEventListener('click',function(e){if(e.target.dataset.v){amt.value=e.target.dataset.v;upd()}});
  drawPresets();upd();
  /* add every token the reader actually holds, with balances */
  loadWallet().then(function(W){var w=W.stored();if(!w)return;
   return Promise.all([W.balance(w.addr).catch(function(){return null}),
    W.tokenAccounts(w.addr).catch(function(){return[]}),
    W.tokenPrices([]).catch(function(){return{}})]).then(function(r){
    if(r[0]!=null)cur.options[0].textContent='◎ SOL · balance '+r[0].toFixed(4);
    var held=r[1];
    return W.tokenPrices(held.map(function(t){return t.mint})).then(function(pr){
     held.forEach(function(t){
      var known=W.KNOWN_TOKENS[t.mint]||{},meta=pr[t.mint]||{};
      var label=known.symbol||meta.symbol||(t.mint.slice(0,4)+'…'+t.mint.slice(-4));
      var bal=t.ui.toLocaleString(undefined,{maximumFractionDigits:4});
      var existing=null;
      for(var i=0;i<cur.options.length;i++)if(cur.options[i].value===t.mint)existing=cur.options[i];
      if(existing){existing.dataset.dec=t.decimals;
       existing.textContent=existing.textContent.split(' · balance')[0]+' · balance '+bal}
      else{var o=document.createElement('option');o.value=t.mint;o.dataset.sym=label;o.dataset.dec=t.decimals;
       o.textContent=label+(meta.name||known.name?' · '+(known.name||meta.name):'')+' · balance '+bal;
       cur.appendChild(o)}})})})}).catch(function(){});
  m.querySelector('.tn-x').onclick=function(){m.remove()};
  m.addEventListener('click',function(e){if(e.target===m)m.remove()});
  m.querySelector('#tn-tip-go').onclick=function(){
   var v=amt.value,pw=m.querySelector('#tn-tip-pw').value,currency=cur.value,unitSym=sym();
   if(!(parseFloat(v)>0)){msg.textContent='Enter an amount.';return}
   if(!pw){msg.textContent='Enter your TrenchNet Wallet password, or use the payment link.';return}
   msg.textContent='Unlocking and sending…';
   loadWallet().then(function(W){return W.unlock(pw).then(function(u){
     if(currency==='SOL')return W.balance(u.addr).then(function(b){
       if(b<parseFloat(v)+0.00001)throw new Error('Wallet balance '+b.toFixed(4)+' SOL is too low. Fund it first.');
       return W.tip(u.seed,u.addr,authorWallet(),parseFloat(v),'TrenchNet tip: '+location.pathname)});
     return W.tipToken(u.seed,u.addr,authorWallet(),currency,v,'TrenchNet tip: '+location.pathname)})})
   .then(function(sig){try{var hh=JSON.parse(localStorage.getItem('tn-tip-history')||'[]');
    hh.push({amt:parseFloat(v),cur:unitSym,sig:sig,when:new Date().toLocaleString()});
    localStorage.setItem('tn-tip-history',JSON.stringify(hh))}catch(_){}
   msg.innerHTML='Tip sent ✓ <a target="_blank" rel="noopener" href="https://solscan.io/tx/'+sig+'">View on Solscan</a>'})
   .catch(function(e){msg.textContent=e.message})};
 }
 var walletP=null;
 function loadWallet(){if(window.TNetWallet)return Promise.resolve(window.TNetWallet);
  if(!walletP)walletP=new Promise(function(res,rej){var sc=document.createElement('script');
   sc.src=BASE+'assets/tnet-wallet.js';sc.onload=function(){res(window.TNetWallet)};sc.onerror=rej;document.head.appendChild(sc)});
  return walletP}
 document.addEventListener('click',function(e){var a=e.target.dataset&&e.target.dataset.a;if(!a)return;
  if(a==='tip')openTip();
  if(a==='copy'){navigator.clipboard&&navigator.clipboard.writeText(location.href);e.target.textContent='✓'}
  if(a==='save'){var s=[];try{s=JSON.parse(localStorage.getItem('tn-saved')||'[]')}catch(_){}if(!s.includes(location.href))s.push(location.href);localStorage.setItem('tn-saved',JSON.stringify(s));e.target.textContent='★'}
  if(a==='big'||a==='small'){var cur=parseFloat(getComputedStyle(document.body).fontSize)||16;document.body.style.fontSize=(cur+(a==='big'?1:-1))+'px'}});
}
var foot=document.createElement('footer');foot.className='tn-foot';
foot.innerHTML='<div class="tn-foot-in"><div><a class="tn-logo" href="'+BASE+'"><img class="tnet-mark" src="'+BASE+'assets/tnet-logo.svg?v=blue2" alt="" width="34" height="34"><span><b>TRENCH<i>NET</i></b><small>NEWS</small></span></a><p style="color:var(--tn-muted);font-size:13.5px;line-height:1.6">Breaking crypto, markets and world news from the trenches. Receipts attached.</p></div>'
+'<div><h4>SECTIONS</h4>'+secs.slice(1,6).map(function(s){return '<a'+(s[0]==='TrenchSwap'?' rel="'+OUTREL+'"':'')+' href="'+BASE+s[1]+'">'+s[0]+'</a>'}).join('')+'</div>'
+'<div><h4>COMPANY</h4><a href="'+BASE+'about/">About</a><a href="'+BASE+'editorial-policy/">Editorial Policy</a><a href="'+BASE+'advertise/">Advertise</a><a href="'+BASE+'contact/">Contact</a></div>'
+'<div><h4>FOR BUILDERS</h4><a href="'+BASE+'get-your-project-exposure/">Get Your Project Exposure</a><a href="'+BASE+'embed/">Add TrenchNet News Feed to Your website</a><a href="'+BASE+'api/">News API</a><a rel="noopener noreferrer" href="https://x.com/TrenchNetNews">X @TrenchNetNews</a></div>'
+ '<div><h4>LEGAL</h4><a href="'+BASE+'terms/">Terms of Use</a><a href="'+BASE+'privacy/">Privacy Policy</a><a href="'+BASE+'cookies/">Cookie Policy</a><a href="'+BASE+'disclaimer/">Disclaimer</a><a href="'+BASE+'author-agreement/">Author Agreement</a><a href="'+BASE+'advertising-policy/">Advertising Policy</a><a href="'+BASE+'copyright/">Copyright / DMCA</a><a href="'+BASE+'buy-an-ad/">Buy an Ad</a></div>'
+'<div class="fine">© '+d.getFullYear()+' TrenchNet News. Reporting is for information only and is not financial advice. Sponsored and paid content is labeled. Our Building Blog posts are first-party build reports from the HALEX team, labeled as such.</div></div>';
document.body.appendChild(foot);
var app=document.createElement('nav');app.className='tn-appnav';app.setAttribute('aria-label','App');
app.innerHTML=[['⌂','Home',''],['◉','Latest','stories/'],['◎','Solana','solana-today/'],['◆','CLOUT','clout/'],['↗','Markets','market/'],['★','OBB','reviews/']].map(function(s){return '<a class="'+(on(s[2])?'on':'')+'" href="'+BASE+s[2]+'"><span>'+s[0]+'</span>'+s[1]+'</a>'}).join('');
document.body.appendChild(app);
try{if(!localStorage.getItem('tn-cookie-ok')){var ck=document.createElement('div');ck.className='tn-cookie';ck.setAttribute('role','region');ck.setAttribute('aria-label','Cookie notice');ck.innerHTML='<span>We use essential storage and third-party embeds. See our <a href="'+BASE+'cookies/">Cookie Policy</a>.</span><button type="button">Accept</button>';ck.querySelector('button').onclick=function(){try{localStorage.setItem('tn-cookie-ok','1')}catch(_){}ck.remove()};document.body.appendChild(ck)}}catch(_){}
fixOut(document);
if('serviceWorker' in navigator)navigator.serviceWorker.register(BASE+'sw.js?v=23',{updateViaCache:'none'}).then(function(reg){if(reg&&reg.update)reg.update()}).catch(function(){});
})();
/* Read it v2 — instant, human-paced. No model download ever blocks playback:
   best natural device voice starts immediately and stays for the whole article
   (no mid-article voice switch). AI prosody preprocessing expands numbers,
   money, dates and acronyms, chunks at clause boundaries, and pauses like a
   newsreader. If the article ships a pre-rendered studio MP3
   (<meta name="tn-audio">), that plays instead — zero synthesis. */
(function(){'use strict';if(!/\/stories\/[^/]+\//.test(location.pathname))return;
var r=document.createElement('div');r.className='tn-radio closed';r.setAttribute('role','region');r.setAttribute('aria-label','Read it, TrenchNet Radio');
r.innerHTML='<div class="hd"><span class="dot"></span><span class="ttl"><b>READ IT</b><small>TRENCHNET RADIO · HUMAN VOICE</small></span>'
+'<button class="cls" aria-label="Close Read it radio">×</button></div>'
+'<div class="tn-eq" aria-hidden="true">'+'<i></i>'.repeat(14)+'</div>'
+'<div class="row"><button class="play">▶</button><button class="ghost stop" aria-label="Stop">■</button>'
+'<select class="mode" aria-label="Overview or full story"><option value="overview">Overview</option><option value="full">Full story</option></select>'
+'<select class="voice" aria-label="Voice"><option value="maya">🎙 Maya</option><option value="cole">🎙 Cole</option>'
+'<option value="duet">🎙 Duet</option></select>'
+'<select class="spd" aria-label="Speed"><option value="0.9">0.9×</option><option value="1" selected>1×</option><option value="1.12">1.1×</option></select></div>'
+'<div class="bar"><i></i></div><div class="st">Tap ▶ — human overview, about a minute.</div>';
document.body.appendChild(r);
var play=r.querySelector('.play'),stopB=r.querySelector('.stop'),sel=r.querySelector('.voice'),
    spd=r.querySelector('.spd'),modeSel=r.querySelector('.mode'),st=r.querySelector('.st'),bar=r.querySelector('.bar i');
try{sel.value=localStorage.getItem('tn-voice2')||'maya'}catch(_){}
function speakerBtn(){return document.querySelector('.tn-speaker')}
function setOpen(open){r.classList.toggle('closed',!open);
 var b=speakerBtn();if(b)b.classList.toggle('live',playing)}
r.querySelector('.cls').onclick=function(){setOpen(false)};
document.addEventListener('click',function(e){
 if(e.target.closest&&e.target.closest('[data-a="radio"]'))setOpen(r.classList.contains('closed'))});
/* ---- voice ranking: natural/neural first, novelty/robot voices never ---- */
var FEM=/female|zira|samantha|karen|catherine|serena|kate|fiona|moira|tessa|aria|jenny|michelle|emma|amy|joanna|salli|kimberly|nicole|hazel|susan|libby|sonia|natasha|clara|ava|allison|ana|elsa|leah|olivia|neerja|priya|google us english/i;
var MALE=/\bmale\b|david|daniel|alex|fred|thomas|guy|christopher|eric|brian|matthew|justin|joey|kevin|russell|william|arthur|george|ryan|liam|noah|oliver|james|aaron|gordon|roger|steffan/i;
var GOOD=/natural|neural|wavenet|studio|journey|multilingual|online|premium|enhanced/i;
var BEST=/aria|jenny|michelle|emma|ava|joanna|libby|sonia|ryan|samantha|karen|daniel|natasha|william|google us english/i;
var BAD=/espeak|robot|compact|eloquence|bad news|bubbles|cellos|organ|trinoids|whisper|zarvox|boing|bells|hysterical|pipe organ|deranged|good news|fred/i;
function score(v,gender){var n=v.name||'',l=(v.lang||'').replace('_','-').toLowerCase(),sc=0;
 if(l==='en-us')sc+=55;else if(l.indexOf('en')===0)sc+=30;else sc-=60;
 if(gender==='F'&&FEM.test(n))sc+=45;if(gender==='M'&&MALE.test(n))sc+=45;
 if(gender==='F'&&MALE.test(n)&&!FEM.test(n))sc-=50;
 if(gender==='M'&&FEM.test(n)&&!MALE.test(n))sc-=50;
 if(GOOD.test(n))sc+=45;if(BEST.test(n))sc+=22;
 if(/google/i.test(n))sc+=16;if(/microsoft/i.test(n))sc+=12;
 if(v.localService===false)sc+=10;if(BAD.test(n))sc-=120;if(v.default)sc+=2;return sc}
var voiceCache={};
function pick(gender){if(voiceCache[gender])return voiceCache[gender];
 var vs=('speechSynthesis' in window&&speechSynthesis.getVoices())||[];
 if(!vs.length)return null;
 var v=vs.slice().sort(function(a,b){return score(b,gender)-score(a,gender)})[0];
 voiceCache[gender]=v;return v}
if('speechSynthesis' in window){speechSynthesis.getVoices();
 speechSynthesis.onvoiceschanged=function(){voiceCache={};speechSynthesis.getVoices()}}
/* ---- extraction (article only) with element refs for follow-along highlight ---- */
function clean(t){return (t||'').replace(/\s+/g,' ')
 .replace(/https?:\/\/\S+/g,'').replace(/[\u{1F300}-\u{1FAFF}\u{2600}-\u{27BF}]/gu,'').trim()}
function articleParts(){
 var root=document.querySelector('article')||document.querySelector('main')||document.querySelector('.wrap')||document.body;
 var parts=[],h1el=document.querySelector('h1'),h1=clean(h1el&&h1el.textContent);
 if(h1)parts.push({kind:'h1',text:h1,el:h1el});
 root.querySelectorAll('.dek,h2,h3,p,li,blockquote').forEach(function(el){
  if(el.closest('nav,footer,aside,form,figure,.tn-top,.tn-ticker,.tn-tape,.tn-fast,.tn-radio,.tn-tools,.tn-share,.tn-tipbar,.tn-author-foot,.tn-ad,.tn-trending,.tn-callout,[class*=tn-],[class*=related],[class*=share],[class*=tip],[class*=author],[class*=byline],[class*=meta]'))return;
  var t=clean(el.innerText||el.textContent);
  if(!t||t===h1)return;
  if(el.tagName==='P'&&t.length<25)return;
  if(/^(share|tip this|watch the story|keep reading|read more|subscribe|follow us|sources?:|about the author|interactive map|schematic map|florida cuba 90 miles)/i.test(t))return;
  if(parts.length&&parts[parts.length-1].text===t)return;
  parts.push({kind:el.tagName==='H2'||el.tagName==='H3'?'h':(el.classList.contains('dek')?'dek':'p'),text:t,el:el})});
 return parts}
/* ---- AI prosody preprocessing: write it the way a human would say it ---- */
var ACR={BTC:'Bitcoin',ETH:'Ether',SOL:'Solana',USDC:'U S D C',USDT:'U S D T',ETF:'E T F',ETFs:'E T Fs',
 AI:'A I',CEO:'C E O',CFO:'C F O',SEC:'S E C',FBI:'F B I',CIA:'C I A',UN:'U N',US:'U S',USA:'U S A',
 UTC:'U T C',EST:'Eastern',EDT:'Eastern',API:'A P I',NFT:'N F T',DeFi:'Dee Fie',TVL:'T V L',
 CPI:'C P I',GDP:'G D P',IPO:'I P O',ATH:'all-time high',KOL:'K O L',OG:'O G',USD:'U S dollars',
 EUR:'euros',EVM:'E V M',DEX:'dex',CEX:'centralized exchange',APY:'A P Y',APR:'A P R',DAO:'dow',
 NFTS:'N F Ts',RWA:'R W A',ZK:'zero knowledge',L2:'layer two',L1:'layer one',ATHs:'all-time highs'};
function spoken(t){var s=clean(t);
 s=s.replace(/\$([\d,]+(?:\.\d+)?)\s*(trillion|billion|million|thousand|bn|mn|k)\b/gi,function(_,n,u){
   return n+' '+({bn:'billion',mn:'million',k:'thousand'}[u.toLowerCase()]||u.toLowerCase())+' dollars'});
 s=s.replace(/\$([\d,]+(?:\.\d+)?)/g,'$1 dollars');
 s=s.replace(/([\d,]+(?:\.\d+)?)\s*%/g,'$1 percent');
 s=s.replace(/\b(\d{1,2}):(\d{2})\s*(a\.?m\.?|p\.?m\.?)?/gi,function(_,h,m,ap){
   return h+(m==='00'?' o clock':' '+m)+(ap?' '+ap.replace(/\./g,'').toUpperCase():'')});
 s=s.replace(/(\d)\.(\d)/g,'$1 point $2');
 s=s.replace(/(\d)\s*[-–—]\s*(\d)/g,'$1 to $2');
 s=s.replace(/\b(19|20)(\d{2})\b/g,function(_,c,y){return c==='20'&&y==='00'?'two thousand':c+' '+y});
 s=s.replace(/\b([A-Z][A-Za-z0-9]{1,9})\b/g,function(w){return ACR[w]||w});
 s=s.replace(/&/g,' and ').replace(/\s*[—–]\s*/g,', ').replace(/\s*[:;]\s*/g,', ');
 s=s.replace(/\(([^)]+)\)/g,', $1,').replace(/["“”]/g,'').replace(/\s+/g,' ')
    .replace(/,+/g,',').replace(/,\s*([.!?])/g,'$1').trim();
 return s}
/* chunk at clause boundaries, ~200 chars: long enough for natural phrasing,
   short enough to dodge Chrome's long-utterance cutoff */
function sentences(t){var out=[];
 (spoken(t).match(/[^.!?]+[.!?]+["”']?\s*/g)||[spoken(t)]).forEach(function(sent){
  sent=clean(sent);if(!sent)return;
  while(sent.length>205){var cut=sent.lastIndexOf(',',205);
   if(cut<90)cut=sent.lastIndexOf(' ',205);
   if(cut<60)break;
   out.push(sent.slice(0,cut+1).trim());sent=sent.slice(cut+1).trim()}
  if(sent)out.push(sent)});
 return out.filter(Boolean)}
function buildScript(){
 var parts=articleParts(),mode=sel.value,segs=[];
 function add(who,text,kind,el){sentences(text).forEach(function(s,i,arr){
  segs.push({who:who,text:s,kind:kind,el:el,last:i===arr.length-1})})}
 if(!parts.length)return segs;
 var title=parts[0].kind==='h1'?parts[0].text:'this story';
 if(mode==='duet'){
  add('F','Welcome to TrenchNet Radio. I am Maya.','intro',null);
  add('M','And I am Cole. '+title+'.','h1',parts[0].el);
  var turn='F';
  parts.slice(1).forEach(function(p){
   if(p.kind==='h'){add('M',p.text,'h',p.el);turn='F';return}
   add(turn,p.text,p.kind,p.el);turn=turn==='F'?'M':'F'});
  add('F','That is the story, from the TrenchNet desk.','outro',null);
 }else{
  var who=mode==='cole'?'M':'F';
  add(who,title+'.','h1',parts[0].el);
  parts.slice(1).forEach(function(p){add(who,p.text,p.kind,p.el)});
  add(who,'That is the story, from the TrenchNet desk.','outro',null);
 }
 return segs}
/* ---- playback ---- */
var segs=[],idx=0,playing=false,pausedFlag=false,gen=0,audioEl=null,hlEl=null;
function pauseAfter(seg,next){if(!next)return 0;
 if(seg.kind==='h1')return 650;
 if(seg.kind==='h'&&seg.last)return 560;
 if(next.who!==seg.who)return 260;
 if(seg.last)return 420;
 if(/[.!?]$/.test(seg.text))return 190;
 return 90}
function highlight(el){if(hlEl)hlEl.style.outline='';
 hlEl=el||null;
 if(hlEl){hlEl.style.outline='2px solid rgba(139,92,246,.55)';hlEl.style.outlineOffset='4px';
  try{hlEl.scrollIntoView({block:'center',behavior:'smooth'})}catch(_){}}}
function statusSeg(seg){
 r.classList.toggle('cole',seg.who==='M');
 var v=pick(seg.who);
 st.textContent=(sel.value==='duet'?(seg.who==='F'?'🎙 Maya':'🎙 Cole')+' · ':'🎙 ')
  +((v&&v.name)||'device voice')+' · '+(idx+1)+' / '+segs.length;
 bar.style.width=(idx/segs.length*100)+'%'}
function advance(seg,myGen){
 if(!playing||myGen!==gen)return;
 idx++;bar.style.width=(idx/segs.length*100)+'%';
 setTimeout(function(){if(playing&&myGen===gen)speak()},pauseAfter(seg,segs[idx]))}
function speak(){
 if(idx>=segs.length){done('Finished. Thanks for listening to TrenchNet Radio.');return}
 var seg=segs[idx],myGen=gen;
 statusSeg(seg);highlight(seg.el);
 var ut=new SpeechSynthesisUtterance(seg.text);
 ut.lang='en-US';var v=pick(seg.who);if(v)ut.voice=v;
 var base=parseFloat(spd.value)||1;
 ut.rate=base*(seg.kind==='h1'?0.94:seg.kind==='h'?0.96:0.985);
 ut.pitch=seg.who==='F'?1.0:0.96;
 ut.volume=1;
 var doneU=false,watch=setTimeout(function(){if(!doneU){doneU=true;
   try{speechSynthesis.cancel()}catch(_){}advance(seg,myGen)}},
  Math.max(7000,seg.text.length*150/base));
 ut.onend=function(){if(!doneU){doneU=true;clearTimeout(watch);advance(seg,myGen)}};
 ut.onerror=function(e){if(!doneU&&(!e||e.error!=='interrupted')){doneU=true;clearTimeout(watch);advance(seg,myGen)}};
 speechSynthesis.speak(ut)}
function halt(){if(audioEl){audioEl.pause();audioEl.removeAttribute('src')}
 if('speechSynthesis' in window)speechSynthesis.cancel();highlight(null)}
function done(m){playing=false;pausedFlag=false;r.classList.remove('playing','cole');
 play.textContent='▶';st.textContent=m;bar.style.width='0';highlight(null);
 var b=speakerBtn();if(b)b.classList.remove('live')}
play.onclick=function(){
 if(playing&&pausedFlag){pausedFlag=false;r.classList.add('playing');play.textContent='⏸';
  st.textContent='Reading…';
  if(audioEl&&audioEl.src)audioEl.play();
  else if('speechSynthesis' in window)speechSynthesis.resume();
  return}
 if(playing){pausedFlag=true;r.classList.remove('playing');play.textContent='▶';st.textContent='Paused.';
  if(audioEl&&audioEl.src)audioEl.pause();
  else if('speechSynthesis' in window)speechSynthesis.pause();
  return}
 gen++;halt();
 /* pre-rendered studio audio wins when the article ships it */
 var meta=document.querySelector('meta[name="'+(modeSel&&modeSel.value==='overview'?'tn-audio-overview':'tn-audio')+'"]')
  ||document.querySelector('meta[name="tn-audio"]');
 if(meta&&meta.content){
  if(!audioEl)audioEl=new Audio();
  audioEl.preload='metadata';var _parts=meta.content.split(',');var _pi=0;audioEl._parts=[];
 if(_parts[0].slice(-4)==='.b64'){st.textContent='Loading studio audio…';
  Promise.all(_parts.map(function(u){return fetch(u).then(function(r){return r.text()})})).then(function(ts){
   var bin=atob(ts.join('').replace(/\s/g,''));var bytes=new Uint8Array(bin.length);
   for(var i=0;i<bin.length;i++)bytes[i]=bin.charCodeAt(i);
   audioEl.src=URL.createObjectURL(new Blob([bytes],{type:'audio/ogg'}));
   audioEl.playbackRate=parseFloat(spd.value)||1;audioEl.play();
   st.textContent='🎙 TrenchNet studio audio (pre-rendered)';})
  .catch(function(){startSynth()});}
 else audioEl.src=_parts[0];audioEl._parts=_parts;audioEl.playbackRate=parseFloat(spd.value)||1;
  playing=true;r.classList.add('playing');play.textContent='⏸';
  st.textContent='🎙 TrenchNet studio audio (pre-rendered)';
  var b0=speakerBtn();if(b0)b0.classList.add('live');
  audioEl.ontimeupdate=function(){if(audioEl.duration)bar.style.width=(audioEl.currentTime/audioEl.duration*100)+'%'};
  audioEl.onended=function(){var ps=audioEl._parts||[];_pi++;if(_pi<ps.length){audioEl.src=ps[_pi];audioEl.play();st.textContent='🎙 TrenchNet studio audio · part '+(_pi+1)+' of '+ps.length;}else done('Finished. Thanks for listening to TrenchNet Radio.')};
  var pr=audioEl.play();
  if(pr&&pr.catch)pr.catch(function(){audioEl.removeAttribute('src');startSynth()});
  return}
 startSynth()};
function startSynth(){
 segs=buildScript();idx=0;
 if(!segs.length){st.textContent='No article text found to read.';return}
 if(!('speechSynthesis' in window)){st.textContent='This browser has no voice. Try Chrome.';return}
 playing=true;pausedFlag=false;r.classList.add('playing');play.textContent='⏸';
 var b=speakerBtn();if(b)b.classList.add('live');
 speak()}
stopB.onclick=function(){gen++;halt();done('Stopped.')};
sel.onchange=function(){try{localStorage.setItem('tn-voice2',sel.value)}catch(_){}
 voiceCache={};
 if(playing&&!(audioEl&&audioEl.src)){gen++;halt();startSynth()}
 else if(!playing)st.textContent=sel.options[sel.selectedIndex].text+' ready. Tap ▶.'};
spd.onchange=function(){if(audioEl&&audioEl.src)audioEl.playbackRate=parseFloat(spd.value)||1};
addEventListener('beforeunload',function(){halt()});
})();

/* Umami analytics (cookieless pageviews only) */
(function(){if(window.__tnUmami)return;window.__tnUmami=1;var s=document.createElement("script");s.defer=true;s.src="https://cloud.umami.is/script.js";s.dataset.websiteId="71c3bc93-ee2c-41fc-b1e7-d55eaa20effe";document.head.appendChild(s);})();

/* Cloudflare Web Analytics (cookieless pageviews only) */
(function(){if(window.__tnCf)return;window.__tnCf=1;var s=document.createElement("script");s.defer=true;s.src="https://static.cloudflareinsights.com/beacon.min.js";s.setAttribute("data-cf-beacon",'{"token":"3b82ee7618a4498987964bf67e23d5fc"}');document.head.appendChild(s);})();

/* TrenchNet UI lean Jan1: TrenchSwap trending tape + reader callouts +
   article trending/ad blocks + fast buttons. Sitewide via newsroom.js.
   Tape data: TrenchSwap's own Trending list logic (top boosted
   Solana tokens, best pair each, ranked by 24h volume) — the exact
   list TrenchSwap shows in Markets > Trending. Callouts are local to this device (no backend yet)
   and expire after 10 minutes — labeled as such, never faked global. */
(function(){'use strict';
var BASE='/halex-web/trenchnet/';
if(window.__tnLean)return;window.__tnLean=1;
function esc(t){return String(t==null?'':t).replace(/[<>&"]/g,function(c){
 return{'<':'&lt;','>':'&gt;','&':'&amp;','"':'&quot;'}[c]})}
function fmtP(p){p=parseFloat(p);if(!isFinite(p)||p<=0)return'—';
 if(p>=1000)return'$'+p.toLocaleString(undefined,{maximumFractionDigits:0});
 if(p>=1)return'$'+p.toFixed(2);if(p>=0.01)return'$'+p.toFixed(4);
 var d=Math.min(10,Math.max(6,Math.ceil(-Math.log10(p))+3));
 return'$'+p.toFixed(d).replace(/0+$/,'').replace(/\.$/,'')}
function swapLink(mint){return BASE+'go/k7x2/#'+(mint?'?token='+encodeURIComponent(mint):'')}
var OUTREL='nofollow sponsored ugc noopener noreferrer';
/* ---- reader callouts (local, 10 min) ---- */
var CKEY='tn-callouts-v1';
function loadCallouts(){try{var a=JSON.parse(localStorage.getItem(CKEY)||'[]');
 var now=Date.now();a=a.filter(function(c){return c&&c.exp>now&&c.ticker&&c.url});
 localStorage.setItem(CKEY,JSON.stringify(a));return a}catch(_){return[]}}
function saveCallouts(a){try{localStorage.setItem(CKEY,JSON.stringify(a))}catch(_){}}
function sourceOf(u){try{var h=new URL(u).hostname.toLowerCase();
 if(/trenchswap|appsthatpay\.github\.io/.test(h))return'TrenchSwap';
 if(/pump\.fun$/.test(h))return'Pump.fun';
 if(/dexscreener/.test(h))return'DexScreener';
 if(/jup\.ag|jupiter/.test(h))return'Jupiter';
 return h.replace(/^www\./,'')}catch(_){return'link'}}
/* ---- trending fetch (shared by tape + article block) ---- */
var trendP=null;
function trending(){if(trendP)return trendP;
 function get(u){return fetch(u,{headers:{'Accept':'application/json'}})
  .then(function(r){if(!r.ok)throw new Error(r.status);return r.json()})}
 /* Exact TrenchSwap Markets > Trending: DexScreener top boosted Solana
    tokens -> best pair each -> ranked by 24h volume, top 8 shown there;
    tape carries top 12 of the same list. */
 trendP=get('https://api.dexscreener.com/token-boosts/top/v1')
 .then(function(d){var mints=(Array.isArray(d)?d:[])
   .filter(function(t){return t.chainId==='solana'})
   .map(function(t){return t.tokenAddress}).slice(0,30);
  if(!mints.length)throw new Error('no trending');
  return get('https://api.dexscreener.com/latest/dex/tokens/'+mints.join(','))})
 .then(function(d){if(!d||!d.pairs)throw new Error('no pairs');
  var seen={},rows=[];
  d.pairs.forEach(function(p){var a=p.baseToken&&p.baseToken.address;
   if(a&&!seen[a]){seen[a]=1;
    var best=d.pairs.filter(function(x){return x.baseToken&&x.baseToken.address===a})
     .sort(function(x,y){return((y.liquidity&&y.liquidity.usd)||0)-((x.liquidity&&x.liquidity.usd)||0)})[0];
    if(best)rows.push(best)}});
  rows.sort(function(a,b){return((b.volume&&b.volume.h24)||0)-((a.volume&&a.volume.h24)||0)});
  var traction=rows.filter(function(p){var liq=(p.liquidity&&p.liquidity.usd)||0,
   vol=(p.volume&&p.volume.h24)||0,tx=p.txns&&p.txns.h24?((p.txns.h24.buys||0)+(p.txns.h24.sells||0)):0;
   return liq>=5000&&vol>=10000&&tx>=50});
  if(traction.length>=4)rows=traction;
  var out=rows.map(function(p){var ch=p.priceChange&&parseFloat(p.priceChange.h24);
   return{sym:String(p.baseToken.symbol||'').replace(/^\$/,'').slice(0,14),
    price:p.priceUsd,ch:isFinite(ch)?ch:null,mint:p.baseToken.address}})
   .filter(function(t){return t.sym&&t.price}).slice(0,12);
  try{localStorage.setItem('tn-tape-cache',JSON.stringify(out))}catch(_){}
  return out});
 trendP.then(function(){setTimeout(function(){trendP=null},5000)},function(){trendP=null});
 return trendP}
function cachedTape(){try{var a=JSON.parse(localStorage.getItem('tn-tape-cache')||'[]');
 return Array.isArray(a)&&a.length?a:null}catch(_){return null}}
/* ---- tape under header ---- */
function tapeItem(t){var up=t.ch==null?'':(t.ch>=0?' up':' dn');
 var ch=t.ch==null?'':' <i class="tn-tape-ch'+up+'">'+(t.ch>=0?'▲':'▼')+
  Math.abs(t.ch).toFixed(1)+'%</i>';
 return '<a class="tn-tape-item" rel="'+OUTREL+'" href="'+swapLink(t.mint)+
  '" title="Trade $'+esc(t.sym)+' on TrenchSwap"><b>$'+esc(t.sym)+'</b> '+
  '<span class="tn-tape-price'+up+'">'+fmtP(t.price)+'</span>'+ch+'</a>'}
function calloutItem(c){var mins=Math.max(1,Math.ceil((c.exp-Date.now())/60000));
 return '<a class="tn-tape-item callout" target="_blank" rel="nofollow ugc noopener noreferrer" href="'+
  esc(c.url)+'" title="Reader callout via '+esc(sourceOf(c.url))+
  ' — on this device only, not financial advice"><em>CALLOUT</em><b>$'+
  esc(c.ticker)+'</b> <span>'+esc(sourceOf(c.url))+' · '+mins+'m left</span></a>'}
var tape,track,tapeNote;
function renderTape(live){
 if(!track)return;
 var calls=loadCallouts().map(calloutItem);
 var items=(live||[]).map(tapeItem);
 if(live==='loading'&&!calls.length){
  track.innerHTML='<span class="tn-tape-item dim">Loading live trending tokens…</span>';
  track.classList.add('still');if(tapeNote)tapeNote.textContent='Loading TrenchSwap Trending…';return}
 if(!items.length&&!calls.length){
  track.innerHTML='<span class="tn-tape-item dim">Trending feed unavailable right now — '+
   '<a rel="'+OUTREL+'" href="'+swapLink('')+'">open TrenchSwap</a></span>';
  track.classList.add('still');return}
 var seq=calls.concat(items).join('<span class="tn-tape-dot">◆</span>');
 track.innerHTML='<div class="tn-tape-seq">'+seq+'</div><div class="tn-tape-seq" aria-hidden="true">'+seq+'</div>';
 track.classList.remove('still');
 track.style.animationDuration=Math.max(19,(calls.length+items.length)*2)+'s';
 if(tapeNote)tapeNote.textContent=live==='loading'?'Loading live trending…':(live&&live.length?
  'Live · TrenchSwap Trending list · tap to trade on TrenchSwap':
  'Reader callouts on this device · live feed unavailable');
}
function buildTape(){
 var anchor=document.querySelector('.tn-ticker')||document.querySelector('.tn-top');
 if(!anchor||document.querySelector('.tn-tape'))return;
 tape=document.createElement('div');tape.className='tn-tape';
 tape.setAttribute('aria-label','TrenchSwap trending tokens');
 tape.innerHTML='<a class="tn-tape-brand" rel="'+OUTREL+'" href="'+swapLink('')+
  '">TRENCHSWAP<br>TRENDING</a><div class="tn-tape-view"><div class="tn-tape-track">'+
  '<span class="tn-tape-item dim">Loading live trending tokens…</span></div></div>'+
  '<button type="button" class="tn-callout-btn">＋ Call out a token</button>';
 anchor.after(tape);track=tape.querySelector('.tn-tape-track');
 var form=document.createElement('form');form.className='tn-callout-form';form.hidden=true;
 form.innerHTML='<div class="tn-callout-in"><b>Call out a token</b>'+
  '<span>Rides the tape for 10 minutes on this device. No backend yet, so other readers '+
  'won\'t see it — share the link to spread it. Not financial advice; do your own research.</span>'+
  '<label>Ticker<input name="ticker" maxlength="12" placeholder="e.g. TRSW" autocomplete="off" required></label>'+
  '<label>Trading link (https)<input name="url" type="url" inputmode="url" '+
  'placeholder="TrenchSwap, Pump.fun, DexScreener or any https link" required></label>'+
  '<div class="tn-callout-row"><button type="submit" class="tn-callout-go">Put it on the tape · 10 min</button>'+
  '<button type="button" class="tn-callout-cancel">Cancel</button></div>'+
  '<p class="tn-callout-msg" role="status"></p></div>';
 tape.after(form);
 tapeNote=document.createElement('div');tapeNote.className='tn-tape-note';
 tapeNote.textContent='Live · TrenchSwap Trending list · tap to trade on TrenchSwap';
 form.after(tapeNote);
 var btn=tape.querySelector('.tn-callout-btn'),msg=form.querySelector('.tn-callout-msg');
 btn.onclick=function(){form.hidden=!form.hidden;
  if(!form.hidden)form.querySelector('[name=ticker]').focus()};
 form.querySelector('.tn-callout-cancel').onclick=function(){form.hidden=true};
 form.addEventListener('submit',function(e){e.preventDefault();
  var ticker=form.ticker.value.trim().replace(/^\$/,'').toUpperCase();
  var url=form.url.value.trim();
  if(!/^[A-Z0-9][A-Z0-9._-]{1,11}$/.test(ticker)){
   msg.textContent='Ticker: 2–12 letters or numbers.';return}
  var u;try{u=new URL(url)}catch(_){msg.textContent='That link does not parse. Paste the full https link.';return}
  if(u.protocol!=='https:'){msg.textContent='Https links only.';return}
  if(u.username||u.password){msg.textContent='Links with embedded credentials are not accepted.';return}
  var calls=loadCallouts();
  if(calls.length>=3){msg.textContent='Three callouts already riding. Wait for one to expire (10 min each).';return}
  if(calls.some(function(c){return c.ticker===ticker})){
   msg.textContent='$'+ticker+' is already on your tape.';return}
  calls.unshift({ticker:ticker,url:u.href,exp:Date.now()+10*60*1000});
  saveCallouts(calls);form.reset();form.hidden=true;
  trending().then(renderTape).catch(function(){renderTape(null)});
  tape.scrollIntoView({block:'nearest',behavior:'smooth'})});
 var cached=cachedTape();renderTape(cached||'loading');
 function pull(){trending().then(renderTape).catch(function(){if(!cachedTape())renderTape(null);setTimeout(pull,8000)})}
 pull();setInterval(pull,60000);
}
/* ---- article blocks + fast buttons ---- */
function buildArticle(){
 if(!/\/stories\/[^/]+\//.test(location.pathname))return;
 var art=document.querySelector('article')||document.querySelector('main')||document.querySelector('.wrap');
 if(!art||document.querySelector('.tn-fast'))return;
 /* Trending tokens + token ad block, before author foot / tip bar */
 var block=document.createElement('section');block.className='tn-trendblock';
 block.id='tn-trending-tokens';
 block.innerHTML='<div class="tn-sec-head"><h2>TrenchSwap Trending</h2>'+
  '<a rel="'+OUTREL+'" href="'+swapLink('')+'">Trade →</a></div>'+
  '<div class="tn-trend-rows"><p class="tn-trend-note">Loading…</p></div>'+
  '<aside class="tn-tokenad" aria-label="Advertisement"><span class="tn-ad-tag">AD</span>'+
  '<b>Your token here</b><a href="'+BASE+'buy-an-ad/">Buy space →</a></aside>';
 var foot=art.querySelector('.tn-author-foot');
 if(foot)art.insertBefore(block,foot);else art.appendChild(block);
 trending().then(function(live){
  var rows=block.querySelector('.tn-trend-rows');
  if(!live.length){rows.innerHTML='<p class="tn-trend-note">Live feed unavailable right now. '+
   '<a rel="'+OUTREL+'" href="'+swapLink('')+'">See trending on TrenchSwap</a>.</p>';return}
  rows.innerHTML=live.slice(0,5).map(function(t,i){
   var up=t.ch==null?'':(t.ch>=0?' up':' dn');
   return '<a class="tn-trend-row" rel="'+OUTREL+'" href="'+swapLink(t.mint)+'">'+
    '<span class="tn-trend-rank">'+(i+1)+'</span><b>$'+esc(t.sym)+'</b>'+
    '<span class="tn-trend-price">'+fmtP(t.price)+'</span>'+
    '<span class="tn-trend-ch'+up+'">'+(t.ch==null?'—':(t.ch>=0?'▲ ':'▼ ')+
     Math.abs(t.ch).toFixed(1)+'%')+'</span><em>→</em></a>'}).join('');
 }).catch(function(){block.querySelector('.tn-trend-rows').innerHTML=
  '<p class="tn-trend-note">Live feed unavailable right now. <a rel="'+OUTREL+
  '" href="'+swapLink('')+'">See trending on TrenchSwap</a>.</p>'});
 /* second ad space, late in the article (first rotating ad already exists) */
 var paras=[].filter.call(art.querySelectorAll('p'),function(p){
  return !p.closest('.tn-author-foot,.tn-tipbar,.tn-ad,.tn-trendblock')&&
   p.textContent.trim().length>60});
 if(paras.length>=7&&!art.querySelector('.tn-ad2')){
  var ad2=document.createElement('aside');ad2.className='tn-ad tn-ad2';
  ad2.setAttribute('aria-label','Advertisement');
  ad2.innerHTML='<div class="tn-ad-head"><span class="tn-ad-tag">AD</span>'+
   '<a href="'+BASE+'buy-an-ad/">Advertise here</a></div>'+
   '<a class="tn-ad-box" href="'+BASE+'get-your-project-exposure/">'+
   '<span class="tn-ad-txt"><b>Get your project exposure</b>'+
   '<small>Reviews, tape placement and article ads for builders in the trenches.</small>'+
   '<em>See packages →</em></span></a>';
  paras[Math.floor(paras.length*0.72)].after(ad2);
 }
 /* fast buttons */
 var watched=false;
 try{watched=(JSON.parse(localStorage.getItem('tn-watch')||'[]')).indexOf(location.pathname)>=0}catch(_){}
 var fast=document.createElement('nav');fast.className='tn-fast';
 fast.setAttribute('aria-label','Article quick actions');
 fast.innerHTML=
  '<button type="button" data-f="report">⚑ Report</button>'+
  '<button type="button" data-f="tip">◎ Tip</button>'+
  '<button type="button" data-f="share">↗ Share</button>'+
  '<a href="#tn-trending-tokens">▲ Trending</a>'+
  '<button type="button" data-f="watch" aria-pressed="'+watched+'">'+
  (watched?'★ Watching':'☆ Watch')+'</button>';
 document.body.appendChild(fast);
 fast.addEventListener('click',function(e){
  var b=e.target.closest('[data-f]');if(!b)return;var a=b.dataset.f;
  if(a==='tip'){var t=document.querySelector('.tn-tools [data-a="tip"]')||
    document.querySelector('[data-a="tip"]');
   if(t)t.click();else location.href=BASE+'wallet/'}
  if(a==='share'){var data={title:document.title,url:location.href};
   if(navigator.share)navigator.share(data).catch(function(){});
   else if(navigator.clipboard)navigator.clipboard.writeText(location.href)
    .then(function(){b.textContent='✓ Link copied';
     setTimeout(function(){b.textContent='↗ Share'},1800)});
   else prompt('Copy this link:',location.href)}
  if(a==='watch'){try{var w=JSON.parse(localStorage.getItem('tn-watch')||'[]');
    var i=w.indexOf(location.pathname);
    if(i>=0)w.splice(i,1);else w.push(location.pathname);
    localStorage.setItem('tn-watch',JSON.stringify(w));
    var on=i<0;b.textContent=on?'★ Watching':'☆ Watch';
    b.setAttribute('aria-pressed',on)}catch(_){}}
  if(a==='report'){
   var m=document.createElement('div');m.className='tn-modal';
   m.setAttribute('role','dialog');m.setAttribute('aria-label','Report this article');
   m.innerHTML='<div class="tn-modal-in"><button class="tn-x" aria-label="Close">×</button>'+
    '<h3>⚑ Report this article</h3>'+
    '<p class="tn-dim">Wrong fact, broken link, impersonation, or a rights issue? '+
    'Send the desk the article link and what is wrong. Corrections are published, not buried.</p>'+
    '<p><a class="tn-report-go" href="'+BASE+'contact/?report='+
    encodeURIComponent(location.pathname)+'">Open the contact page →</a></p>'+
    '<button type="button" class="tn-report-copy">Copy article link for your report</button>'+
    '<p class="tn-dim" role="status"></p></div>';
   document.body.appendChild(m);
   m.querySelector('.tn-x').onclick=function(){m.remove()};
   m.addEventListener('click',function(ev){if(ev.target===m)m.remove()});
   m.querySelector('.tn-report-copy').onclick=function(){
    if(navigator.clipboard)navigator.clipboard.writeText(location.href);
    m.querySelector('[role=status]').textContent='Link copied: '+location.href};
  }});
}
function init(){buildTape();buildArticle()}
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',init);
else init();
})();
