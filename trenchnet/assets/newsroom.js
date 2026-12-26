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
var secs=[['Home',''],['Latest','stories/'],['Markets','market/'],['Reviews','reviews/'],['Video','video/'],['TrenchSwap','go/k7x2/'],['Exposure','get-your-project-exposure/'],['Write','write/'],['Wallet','wallet/']];
function on(p){return p===''?here===BASE:here.indexOf(BASE+p)===0}
var d=new Date(),date=d.toLocaleDateString('en-US',{weekday:'long',month:'long',day:'numeric',year:'numeric'});
var top=document.createElement('div');top.className='tn-top';
top.innerHTML='<div class="tn-top-in"><a class="tn-logo" href="'+BASE+'"><span class="t">T</span><span><b>TRENCH<i>NET</i></b><small>NEWS</small></span></a><span class="tn-date">'+date+'</span><span class="tn-live">LIVE</span><form class="tn-search" action="'+BASE+'stories/"><input name="q" type="search" placeholder="Search news" aria-label="Search TrenchNet News"></form></div><nav class="tn-nav" aria-label="Sections">'+secs.map(function(s){return '<a class="'+(on(s[1])?'on ':'')+(s[0]==='Exposure'?'cta':'')+'"'+(s[0]==='TrenchSwap'?' rel="'+OUTREL+'"':'')+' href="'+BASE+s[1]+'">'+s[0]+'</a>'}).join('')+'</nav>';
document.body.insertBefore(top,document.body.firstChild);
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
 document.querySelectorAll('img[src*="trenchnet-og.vercel.app"]').forEach(function(im){var f=im.closest('figure')||im;f.classList.add('tn-ogcard-hide')});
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
foot.innerHTML='<div class="tn-foot-in"><div><a class="tn-logo" href="'+BASE+'"><span class="t">T</span><span><b>TRENCH<i>NET</i></b><small>NEWS</small></span></a><p style="color:var(--tn-muted);font-size:13.5px;line-height:1.6">Breaking crypto, markets and world news from the trenches. Receipts attached.</p></div>'
+'<div><h4>SECTIONS</h4>'+secs.slice(1,6).map(function(s){return '<a'+(s[0]==='TrenchSwap'?' rel="'+OUTREL+'"':'')+' href="'+BASE+s[1]+'">'+s[0]+'</a>'}).join('')+'</div>'
+'<div><h4>COMPANY</h4><a href="'+BASE+'about/">About</a><a href="'+BASE+'editorial-policy/">Editorial Policy</a><a href="'+BASE+'advertise/">Advertise</a><a href="'+BASE+'contact/">Contact</a></div>'
+'<div><h4>FOR BUILDERS</h4><a href="'+BASE+'get-your-project-exposure/">Get Your Project Exposure</a><a href="'+BASE+'embed/">Add TrenchNet News Feed to Your website</a><a href="'+BASE+'api/">News API</a><a rel="noopener noreferrer" href="https://x.com/TrenchNetNews">X @TrenchNetNews</a></div>'
+ '<div><h4>LEGAL</h4><a href="'+BASE+'terms/">Terms of Use</a><a href="'+BASE+'privacy/">Privacy Policy</a><a href="'+BASE+'cookies/">Cookie Policy</a><a href="'+BASE+'disclaimer/">Disclaimer</a><a href="'+BASE+'author-agreement/">Author Agreement</a><a href="'+BASE+'advertising-policy/">Advertising Policy</a><a href="'+BASE+'copyright/">Copyright / DMCA</a><a href="'+BASE+'buy-an-ad/">Buy an Ad</a></div>'
+'<div class="fine">© '+d.getFullYear()+' TrenchNet News. Reporting is for information only and is not financial advice. Sponsored and paid content is labeled. Token reviews are paid engagements; payment never buys a verdict.</div></div>';
document.body.appendChild(foot);
var app=document.createElement('nav');app.className='tn-appnav';app.setAttribute('aria-label','App');
app.innerHTML=[['⌂','Home',''],['◉','Latest','stories/'],['↗','Markets','market/'],['★','Reviews','reviews/'],['▶','Video','video/']].map(function(s){return '<a class="'+(on(s[2])?'on':'')+'" href="'+BASE+s[2]+'"><span>'+s[0]+'</span>'+s[1]+'</a>'}).join('');
document.body.appendChild(app);
try{if(!localStorage.getItem('tn-cookie-ok')){var ck=document.createElement('div');ck.className='tn-cookie';ck.setAttribute('role','region');ck.setAttribute('aria-label','Cookie notice');ck.innerHTML='<span>We use essential storage and third-party embeds. See our <a href="'+BASE+'cookies/">Cookie Policy</a>.</span><button type="button">Accept</button>';ck.querySelector('button').onclick=function(){try{localStorage.setItem('tn-cookie-ok','1')}catch(_){}ck.remove()};document.body.appendChild(ck)}}catch(_){}
fixOut(document);
if('serviceWorker' in navigator)navigator.serviceWorker.register(BASE+'sw.js').catch(function(){});
})();
/* Read it — TrenchNet AI Radio agent: Maya + Cole duet, article-only reading.
   Voices: Kokoro-82M neural (Apache, on-device WebGPU/WASM, lazy-loaded on first
   play and cached by the browser), Piper neural fallback (OPFS-cached), then best
   device voice. No keys, no per-use cost, article text never leaves the device. */
(function(){'use strict';if(!/\/stories\/[^/]+\//.test(location.pathname))return;
var r=document.createElement('div');r.className='tn-radio';r.setAttribute('role','region');r.setAttribute('aria-label','Read it, TrenchNet AI Radio');
r.innerHTML='<div class="hd"><span class="dot"></span><span class="ttl"><b>READ IT</b><small>MAYA + COLE · KOKORO NEURAL RADIO</small></span>'
+'<button class="cls" aria-label="Close Read it radio">×</button></div>'
+'<div class="tn-eq" aria-hidden="true">'+'<i></i>'.repeat(14)+'</div>'
+'<div class="row"><button class="play">▶</button><button class="ghost stop" aria-label="Stop">■</button>'
+'<select class="voice" aria-label="Reading mode"><option value="duet">🎙 Duet</option>'
+'<option value="en-AU">🇦🇺 Australian</option><option value="en-GB">🇬🇧 UK</option><option value="en-US">🇺🇸 American</option></select></div>'
+'<div class="bar"><i></i></div><div class="st">Tap ▶ — Maya and Cole read this article. Starts instantly; free neural voices load in the background first time, then cached.</div>';
document.body.appendChild(r);
var play=r.querySelector('.play'),stopB=r.querySelector('.stop'),sel=r.querySelector('.voice'),
    st=r.querySelector('.st'),bar=r.querySelector('.bar i');
try{sel.value=localStorage.getItem('tn-readmode')||'duet'}catch(_){}
function speakerBtn(){return document.querySelector('.tn-speaker')}
function setOpen(open){r.classList.toggle('closed',!open);
 var b=speakerBtn();if(b)b.classList.toggle('live',playing)}
r.querySelector('.cls').onclick=function(){setOpen(false)};
document.addEventListener('click',function(e){
 if(e.target.closest&&e.target.closest('[data-a="radio"]'))setOpen(r.classList.contains('closed'))});
/* ---- voice ranking: real good voices first ---- */
var FEM=/female|zira|samantha|karen|catherine|serena|kate|fiona|moira|tessa|veena|aria|jenny|michelle|emma|amy|joanna|salli|kimberly|nicole|hazel|susan|libby|sonia|natasha|clara|ava|allison|heather|joelle|ana|elsa|leah|olivia|isla|neerja|priya/i;
var MALE=/\bmale\b|david|daniel|alex|fred|jorge|thomas|guy|christopher|eric|brian|matthew|justin|joey|kevin|russell|william|arthur|george|ryan|liam|noah|oliver|james|aaron|gordon|lee|wayne|prabhat|roger|steffan/i;
var GOOD=/natural|neural|wavenet|studio|journey|multilingual|online|premium|enhanced|google|microsoft|siri/i;
var BEST=/natasha|william|libby|sonia|ryan|aria|jenny|michelle|emma|ava|joanna|samantha|karen|daniel|arthur/i;
var BAD=/espeak|robot|compact|eloquence|bad news|bubbles|cellos|organ|trinoids|whisper|zarvox|boing|bells|hysterical|pipe organ|deranged|good news/i;
function score(v,lang,gender){var n=v.name||'',l=(v.lang||'').replace('_','-').toLowerCase(),sc=0;
 if(l.indexOf(lang.toLowerCase())===0)sc+=50;else if(l.indexOf('en')===0)sc+=18;
 if(gender==='F'&&FEM.test(n))sc+=45;if(gender==='M'&&MALE.test(n))sc+=45;
 if(gender==='F'&&MALE.test(n)&&!FEM.test(n))sc-=45;
 if(gender==='M'&&FEM.test(n)&&!MALE.test(n))sc-=45;
 if(GOOD.test(n))sc+=42;if(BEST.test(n))sc+=18;if(v.localService===false)sc+=14;if(BAD.test(n))sc-=90;if(v.default)sc+=3;return sc}
function pick(lang,gender){var vs=('speechSynthesis' in window&&speechSynthesis.getVoices())||[];
 if(!vs.length)return null;
 return vs.slice().sort(function(a,b){return score(b,lang,gender)-score(a,lang,gender)})[0]}
if('speechSynthesis' in window){speechSynthesis.getVoices();
 speechSynthesis.onvoiceschanged=function(){speechSynthesis.getVoices()}}
/* ---- article-only extraction: headline, dek, headings, paragraphs, lists, quotes.
        Never nav, share, tip, author foot, related cards, embeds, tables, captions. ---- */
function clean(t){return (t||'').replace(/\s+/g,' ')
 .replace(/https?:\/\/\S+/g,'').replace(/[\u{1F300}-\u{1FAFF}\u{2600}-\u{27BF}]/gu,'').trim()}
function articleParts(){
 var root=document.querySelector('article')||document.querySelector('main')||document.body;
 var c=root.cloneNode(true);
 c.querySelectorAll('script,style,nav,footer,aside,form,button,iframe,table,figure,figcaption,'
  +'.tn-radio,.tn-tools,.tn-share,.tn-tipbar,.tn-author-foot,.tn-ogcard-hide,.tn-ad,'
  +'[class*=related],[class*=keep],[class*=share],[class*=tip],[class*=author],'
  +'.meta,.byline,.tag,.tags,[class*=byline],[class*=meta]').forEach(function(n){n.remove()});
 var parts=[],h1=clean((document.querySelector('h1')||{}).textContent);
 if(h1)parts.push({kind:'h1',text:h1});
 c.querySelectorAll('.dek,h2,h3,p,li,blockquote').forEach(function(el){
  var t=clean(el.innerText||el.textContent);
  if(!t||t===h1)return;
  if(el.tagName==='P'&&t.length<25)return;
  if(/^(share|tip this|watch the story|keep reading|read more|subscribe|follow us)/i.test(t))return;
  if(parts.length&&parts[parts.length-1].text===t)return;
  parts.push({kind:el.tagName==='H2'||el.tagName==='H3'?'h':(el.classList.contains('dek')?'dek':'p'),text:t})});
 return parts}
/* ---- the agent: builds a Maya/Cole conversation around the article ---- */
function spoken(t){return clean(t)
 .replace(/\bBTC\b/g,'Bitcoin').replace(/\bETH\b/g,'Ether').replace(/\bSOL\b/g,'Solana')
 .replace(/\bUSDC\b/g,'U S D C').replace(/\bUSDT\b/g,'U S D T').replace(/\bETF(s)?\b/g,'E T F$1')
 .replace(/\bAI\b/g,'A I').replace(/\bUTC\b/g,'U T C').replace(/\bCEO\b/g,'C E O')
 .replace(/\$([\d,]+(?:\.\d+)?)\s*(billion|million|trillion)/gi,'$1 $2 dollars')
 .replace(/\$([\d,]+(?:\.\d+)?)/g,'$1 dollars')
 .replace(/(\d+(?:\.\d+)?)\s*%/g,'$1 percent')
 .replace(/(\d+):00\b/g,'$1 o clock').replace(/(\d+):(\d{2})\b/g,'$1 $2')
 .replace(/(\d)\.(\d)/g,'$1 point $2') .replace(/\s*[—–]\s*/g,', ').replace(/\s*[:;]\s*/g,', ')
 .replace(/\(([^)]+)\)/g,', $1,').replace(/\s+/g,' ').replace(/,+/g,',').trim()}
function sentences(t){var out=[];
 (spoken(t).match(/[^.!?]+[.!?]+["”']?\s*/g)||[spoken(t)]).forEach(function(sent){
  sent=clean(sent);if(!sent)return;
  while(sent.length>118){var cut=sent.lastIndexOf(',',118);
   if(cut<55)cut=sent.lastIndexOf(' ',118);
   if(cut<40)break;
   out.push(sent.slice(0,cut+1).trim());sent=sent.slice(cut+1).trim()}
  if(sent)out.push(sent)});
 return out.filter(Boolean)}
var REACT_F=['That is the line I would underline.','Receipts over hype, every time.',
 'That part matters more than the headline suggests.','Okay, that got my attention.'];
var REACT_M=['And that is where the money usually moves.','Worth watching closely, that one.',
 'The trenches will have opinions on that.','No fluff there, just the signal.'];
function statIn(t){var m=t.match(/\$[\d,]+(?:\.\d+)?\s?(?:billion|million|trillion)?|\d+(?:\.\d+)?\s?%|\d+(?:\.\d+)?\s?(?:billion|million)/i);
 return m?m[0]:null}
function buildScript(){
 var parts=articleParts(),mode=sel.value,segs=[];
 function add(who,text,kind){var ss=sentences(text);ss.forEach(function(s,i){if(s)segs.push({who:who,text:s,kind:kind||'p',last:i===ss.length-1})})}
 if(!parts.length)return segs;
 if(mode!=='duet'){parts.forEach(function(p){add('F',p.text,p.kind)});return segs}
 var title=parts[0].kind==='h1'?parts[0].text:'this story';
 add('F','Welcome to TrenchNet Radio, I am Maya.');
 add('M','And I am Cole. Today on the desk: '+title+'.');
 add('F','Receipts out, hype down. Let us get into it.');
 var turn='F',sinceReact=0,ri=0;
 parts.slice(1).forEach(function(p){
  if(p.kind==='h'){add('M','Next up. '+p.text,'h');turn='F';return}
  add(turn,p.text,p.kind);sinceReact++;
  if(sinceReact>=4){var stat=statIn(p.text);
   var other=turn==='F'?'M':'F';
   if(stat)add(other,(other==='F'?REACT_F[ri%4]:REACT_M[ri%4])+' '+stat+', that is a number to remember.');
   else add(other,other==='F'?REACT_F[ri%4]:REACT_M[ri%4]);
   ri++;sinceReact=0}
  turn=turn==='F'?'M':'F'});
 add('F','That is the story, straight from the TrenchNet desk.');
 add('M','If it helped you trade smarter, tip the author in Solana. It keeps independent reporting alive.');
 add('F','I am Maya.');add('M','I am Cole. Stay sharp in the trenches.');
 return segs}
/* ---- playback: Kokoro neural -> Piper neural -> browser voice ---- */
var segs=[],idx=0,playing=false,pausedFlag=false,gen=0;
var engine=null,engineP=null,kokoroTTS=null,piperMod=null,failed={};
var synthCache={},synthQueue=Promise.resolve(),audioEl=null,curUrl=null;
function voiceFor(who){var mode=sel.value;
 if(mode==='duet')return{lang:who==='F'?'en-AU':'en-GB',gender:who};
 return{lang:mode,gender:'F'}}
function neuralVoice(eng,seg){var mode=sel.value;
 if(eng==='kokoro'){
  if(mode==='duet')return seg.who==='F'?'af_heart':'bm_fable';
  return mode==='en-US'?'af_heart':'bf_emma'}
 if(mode==='duet')return seg.who==='F'?'en_GB-jenny_dioco-medium':'en_GB-alan-medium';
 return mode==='en-US'?'en_US-amy-medium':'en_GB-jenny_dioco-medium'}
function pauseAfter(seg,next){if(!next)return 0;
 if(next.who!==seg.who)return 300;
 if(seg.kind==='h'&&seg.last)return 480;
 if(seg.last)return 340;
 if(/[.!?]["”']?$/.test(seg.text))return 210;
 return 105}
function statusSeg(seg){
 r.classList.toggle('cole',seg.who==='M'&&sel.value==='duet');
 var eng=engine==='kokoro'?'Kokoro neural':engine==='piper'?'Piper neural':'device voice';
 st.textContent=(sel.value==='duet'?(seg.who==='F'?'🎙 Maya':'🎙 Cole')+' · ':'Reading · ')
  +eng+' · '+(idx+1)+' / '+segs.length;
 bar.style.width=(idx/segs.length*100)+'%'}
/* lazy-load Kokoro only on first play; model + voices cached by the browser */
function loadKokoro(){
 var lastProgress=Date.now(),stallTimer=null;
 var stall=new Promise(function(_,rej){stallTimer=setInterval(function(){
  if(Date.now()-lastProgress>25000){clearInterval(stallTimer);
   rej(new Error('kokoro download stalled'))}},5000)});
 var load=import('https://cdn.jsdelivr.net/npm/kokoro-js@1.2.1/+esm').then(function(mod){
  var device=('gpu' in navigator)?'webgpu':'wasm';
  return mod.KokoroTTS.from_pretrained('onnx-community/Kokoro-82M-v1.0-ONNX',{
   dtype:'q8',device:device,
   progress_callback:function(pr){lastProgress=Date.now();
    if(pr&&pr.status==='progress'&&pr.total&&!playing)
     st.textContent='Downloading Kokoro neural voices… '+Math.round(pr.loaded/pr.total*100)+'% (one time, then cached)'}});
 }).then(function(tts){kokoroTTS=tts;
  try{localStorage.setItem('tn-neural-ready','kokoro')}catch(_){}
  return'kokoro'});
 return Promise.race([load,stall]).then(function(e){clearInterval(stallTimer);return e},
  function(err){clearInterval(stallTimer);throw err})}
function loadPiper(){
 return import('https://cdn.jsdelivr.net/npm/@diffusionstudio/vits-web@1.0.3/+esm')
 .then(function(mod){piperMod=mod;
  var voices=sel.value==='duet'
   ?['en_GB-jenny_dioco-medium','en_GB-alan-medium']
   :[neuralVoice('piper',{who:'F'})];
  return voices.reduce(function(chain,v){return chain.then(function(){
   return mod.download(v,function(pr){
    if(pr&&pr.total&&!playing)st.textContent='Downloading Piper neural voice… '
     +Math.round(pr.loaded/pr.total*100)+'% (one time, then cached)'})})},Promise.resolve());
 }).then(function(){try{localStorage.setItem('tn-neural-ready','piper')}catch(_){}return'piper'})}
function withTimeout(promise,ms){return Promise.race([promise,
 new Promise(function(_,rej){setTimeout(function(){rej(new Error('voice load timeout'))},ms)})])}
function ensureEngine(){
 if(engine&&engine!=='browser')return Promise.resolve(engine);
 if(engineP)return engineP;
 var cached=false;try{cached=!!localStorage.getItem('tn-neural-ready')}catch(_){}
 /* First time (nothing cached): never block playback on a tens-of-MB download.
    Start on the device voice instantly, load neural in the background, and
    switch at the next segment boundary when it is ready. */
 if(!cached&&!failed.kokoro){
  engine='browser';
  engineP=withTimeout(loadKokoro(),150000)
   .catch(function(){failed.kokoro=true;return withTimeout(loadPiper(),120000)})
   .then(function(eng){engineP=null;
    if(eng&&eng!=='browser'){engine=eng;synthCache={};
     if(playing)st.textContent='Neural voices ready — switching Maya and Cole over…'}
    return engine},
   function(){failed.piper=true;engineP=null;return engine});
  return Promise.resolve('browser')}
 if(!playing)st.textContent='Loading best free neural voices…';
 engineP=(failed.kokoro?Promise.reject(new Error('kokoro unavailable'))
   :withTimeout(loadKokoro(),30000))
  .catch(function(){failed.kokoro=true;
   if(!playing)st.textContent='Kokoro unavailable here. Loading Piper neural voices…';
   return withTimeout(loadPiper(),25000)})
  .catch(function(){failed.piper=true;return'browser'})
  .then(function(eng){engine=eng;engineP=null;return eng});
 return engineP}
function synthRaw(seg){
 if(engine==='kokoro')
  return withTimeout(kokoroTTS.generate(seg.text,{voice:neuralVoice('kokoro',seg),
   speed:seg.who==='F'?0.98:0.96}).then(function(a){return a.toBlob()}),45000);
 return withTimeout(piperMod.predict({text:seg.text,voiceId:neuralVoice('piper',seg)}),45000)}
/* synthesize one segment; on engine failure drop to the next engine and retry */
function synthSegment(seg,myGen){
 return ensureEngine().then(function(eng){
  if(eng==='browser')return null;
  return synthRaw(seg).catch(function(err){
   if(myGen!==gen)throw err;
   failed[eng]=true;engine=null;engineP=null;
   st.textContent=(eng==='kokoro'?'Kokoro':'Piper')+' hit a snag. Switching voices…';
   return synthSegment(seg,myGen)})})}
/* serialized synthesis queue + look-ahead prefetch keeps the duet fluid */
function prefetch(i,myGen){
 if(i>=segs.length||synthCache[i])return;
 var seg=segs[i];
 synthCache[i]=synthQueue.then(function(){
  if(myGen!==gen)return null;
  return synthSegment(seg,myGen)}).catch(function(){return null});
 synthQueue=synthCache[i].then(function(){},function(){})}
function advance(seg,myGen){
 if(!playing||myGen!==gen)return;
 idx++;bar.style.width=(idx/segs.length*100)+'%';
 setTimeout(function(){if(playing&&myGen===gen)speak()},pauseAfter(seg,segs[idx]))}
function speakBrowser(seg,myGen){
 var cfg=voiceFor(seg.who);
 var ut=new SpeechSynthesisUtterance(seg.text);ut.lang=cfg.lang;
 var v=pick(cfg.lang,cfg.gender);if(v)ut.voice=v;
 var wave=Math.sin(idx*1.7)*0.018,question=/\?$/.test(seg.text),numbery=/\d/.test(seg.text);
 ut.rate=(seg.who==='F'?0.955:0.94)+wave-(question?0.025:0)-(numbery?0.02:0);
 ut.pitch=(seg.who==='F'?1.04:0.95)+Math.cos(idx*1.3)*0.025+(question?0.045:0);
 ut.volume=1;
 ut.onend=function(){advance(seg,myGen)};
 ut.onerror=function(){advance(seg,myGen)};
 speechSynthesis.speak(ut)}
function speak(){
 if(idx>=segs.length){done('Finished. Thanks for listening to TrenchNet Radio.');return}
 var seg=segs[idx],myGen=gen;
 statusSeg(seg);
 if(engine==='browser'){speakBrowser(seg,myGen);return}
 prefetch(idx,myGen);prefetch(idx+1,myGen);prefetch(idx+2,myGen);
 synthCache[idx].then(function(blob){
  if(!playing||myGen!==gen)return;
  if(!blob||engine==='browser'){speakBrowser(seg,myGen);return}
  if(curUrl)URL.revokeObjectURL(curUrl);
  curUrl=URL.createObjectURL(blob);
  if(!audioEl)audioEl=new Audio();
  audioEl.src=curUrl;
  audioEl.onended=function(){advance(seg,myGen)};
  audioEl.onerror=function(){advance(seg,myGen)};
  var pr=audioEl.play();
  if(pr&&pr.catch)pr.catch(function(){if(playing&&myGen===gen&&!pausedFlag)speakBrowser(seg,myGen)});
  prefetch(idx+3,myGen)})}
function haltAudio(){
 if(audioEl){audioEl.pause();audioEl.removeAttribute('src')}
 if(curUrl){URL.revokeObjectURL(curUrl);curUrl=null}
 if('speechSynthesis' in window)speechSynthesis.cancel()}
function done(m){playing=false;pausedFlag=false;r.classList.remove('playing','cole');
 play.textContent='▶';st.textContent=m;bar.style.width='0';
 var b=speakerBtn();if(b)b.classList.remove('live')}
play.onclick=function(){
 if(playing&&pausedFlag){pausedFlag=false;r.classList.add('playing');
  play.textContent='⏸';st.textContent='Reading…';
  if(engine==='browser'&&'speechSynthesis' in window)speechSynthesis.resume();
  else if(audioEl)audioEl.play();
  return}
 if(playing){pausedFlag=true;r.classList.remove('playing');
  play.textContent='▶';st.textContent='Paused.';
  if(engine==='browser'&&'speechSynthesis' in window)speechSynthesis.pause();
  else if(audioEl)audioEl.pause();
  return}
 gen++;haltAudio();synthCache={};synthQueue=Promise.resolve();
 segs=buildScript();idx=0;
 if(!segs.length){st.textContent='No article text found to read.';return}
 playing=true;pausedFlag=false;r.classList.add('playing');play.textContent='⏸';
 var b=speakerBtn();if(b)b.classList.add('live');
 var myGen=gen;
 ensureEngine().then(function(){if(playing&&myGen===gen)speak()})};
stopB.onclick=function(){gen++;haltAudio();synthCache={};done('Stopped.')};
sel.onchange=function(){try{localStorage.setItem('tn-readmode',sel.value)}catch(_){}
 if(playing){gen++;haltAudio();synthCache={};synthQueue=Promise.resolve();
  segs=buildScript();idx=0;pausedFlag=false;
  var myGen=gen;
  ensureEngine().then(function(){if(playing&&myGen===gen)speak()})}
 else st.textContent=sel.options[sel.selectedIndex].text+' ready. Tap ▶.'};
addEventListener('beforeunload',function(){haltAudio()});
})();
