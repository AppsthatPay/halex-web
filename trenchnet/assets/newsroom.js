/* TrenchNet Newsroom v2: authors, wallet, tips, sharing. v1: masthead, sections, live ticker, article tools, app nav, PWA. */
(function(){'use strict';
var BASE='/halex-web/trenchnet/',here=location.pathname;
var secs=[['Home',''],['Latest','stories/'],['Markets','market/'],['Reviews','reviews/'],['Video','video/'],['TrenchSwap','trenchswap/'],['Exposure','get-your-project-exposure/'],['Write','write/'],['Wallet','wallet/']];
function on(p){return p===''?here===BASE:here.indexOf(BASE+p)===0}
var d=new Date(),date=d.toLocaleDateString('en-US',{weekday:'long',month:'long',day:'numeric',year:'numeric'});
var top=document.createElement('div');top.className='tn-top';
top.innerHTML='<div class="tn-top-in"><a class="tn-logo" href="'+BASE+'"><span class="t">T</span><span><b>TRENCH<i>NET</i></b><small>NEWS</small></span></a><span class="tn-date">'+date+'</span><span class="tn-live">LIVE</span><form class="tn-search" action="'+BASE+'stories/"><input name="q" type="search" placeholder="Search news" aria-label="Search TrenchNet News"></form></div><nav class="tn-nav" aria-label="Sections">'+secs.map(function(s){return '<a class="'+(on(s[1])?'on ':'')+(s[0]==='Exposure'?'cta':'')+'" href="'+BASE+s[1]+'">'+s[0]+'</a>'}).join('')+'</nav>';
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
 var tools=document.createElement('div');tools.className='tn-tools tn-share';
 tools.innerHTML='<span class="tn-share-lab">SHARE</span>'+shares.map(function(x){
   return '<a target="_blank" rel="noopener" href="'+x[1]+'">'+x[0]+'</a>'}).join('')
  +'<button data-a="copy">Copy link</button><button data-a="save">Save</button>'
  +'<button data-a="big">A+</button><button data-a="small">A−</button>'
  +'<button data-a="tip" class="tn-tipbtn">◎ Tip this Author</button>';
 var h1=document.querySelector('h1');if(h1)h1.after(tools);
 var tipbar=document.createElement('div');tipbar.className='tn-tipbar';
 tipbar.innerHTML='<div><b>Enjoyed this reporting?</b><span>Tip the author in Solana. Author receives 99.91%, 0.09% covers gas reserve. No account needed with a TrenchNet Wallet.</span></div><button data-a="tip" class="tn-tipbtn">◎ Tip this Author</button>';
 var art=document.querySelector('article')||document.querySelector('main');if(art)art.appendChild(tipbar);
 function authorWallet(){var el=document.querySelector('[data-author-wallet]');
  return (el&&el.getAttribute('data-author-wallet'))||'utJ3CPNT6zHiaQvr356vURiQVQ3GhobWUDbRMUybHww'}
 function openTip(){
  var m=document.createElement('div');m.className='tn-modal';m.setAttribute('role','dialog');m.setAttribute('aria-label','Tip this author');
  m.innerHTML='<div class="tn-modal-in"><button class="tn-x" aria-label="Close">×</button>'
   +'<h3>◎ Tip this Author</h3><p class="tn-dim">Solana only. Author gets <b>99.91%</b>, 0.09% gas reserve. Tips are voluntary and final.</p>'
   +'<div class="tn-amt">'+[0.01,0.05,0.1,0.5].map(function(v){return '<button data-v="'+v+'">'+v+' SOL</button>'}).join('')+'</div>'
   +'<label>Amount (SOL)<input id="tn-tip-amt" type="number" step="0.001" min="0.001" value="0.05"></label>'
   +'<p class="tn-dim" id="tn-tip-split"></p>'
   +'<label>TrenchNet Wallet password<input id="tn-tip-pw" type="password" autocomplete="current-password" placeholder="Unlock your wallet"></label>'
   +'<button id="tn-tip-go" class="tn-tipbtn wide">Send tip</button>'
   +'<p class="tn-dim">No wallet yet? <a href="'+BASE+'wallet/">Create a free TrenchNet Wallet</a> in seconds, fund it with SOL, tip and earn. Or pay from any Solana wallet app: <a id="tn-tip-uri" href="#">open payment link</a>.</p>'
   +'<p class="tn-dim" id="tn-tip-msg" role="status"></p></div>';
  document.body.appendChild(m);
  var amt=m.querySelector('#tn-tip-amt'),split=m.querySelector('#tn-tip-split'),msg=m.querySelector('#tn-tip-msg');
  function upd(){var v=parseFloat(amt.value)||0;split.textContent=v>0?('Author receives '+(v*0.9991).toFixed(6)+' SOL · gas reserve '+(v*0.0009).toFixed(6)+' SOL'):'';
   m.querySelector('#tn-tip-uri').href='solana:'+authorWallet()+'?amount='+(v*0.9991).toFixed(6)+'&label='+encodeURIComponent('TrenchNet tip')+'&message='+encodeURIComponent('Tip: '+document.title)}
  amt.addEventListener('input',upd);upd();
  m.querySelector('.tn-amt').addEventListener('click',function(e){if(e.target.dataset.v){amt.value=e.target.dataset.v;upd()}});
  m.querySelector('.tn-x').onclick=function(){m.remove()};
  m.addEventListener('click',function(e){if(e.target===m)m.remove()});
  m.querySelector('#tn-tip-go').onclick=function(){
   var v=parseFloat(amt.value),pw=m.querySelector('#tn-tip-pw').value;
   if(!(v>0)){msg.textContent='Enter an amount.';return}
   if(!pw){msg.textContent='Enter your TrenchNet Wallet password, or use the payment link.';return}
   msg.textContent='Unlocking and sending…';
   loadWallet().then(function(W){return W.unlock(pw).then(function(u){
     return W.balance(u.addr).then(function(b){if(b<v+0.00001)throw new Error('Wallet balance '+b.toFixed(4)+' SOL is too low. Fund it first.');
      return W.tip(u.seed,u.addr,authorWallet(),v,'TrenchNet tip: '+location.pathname)})})})
   .then(function(sig){try{var hh=JSON.parse(localStorage.getItem('tn-tip-history')||'[]');hh.push({amt:v,sig:sig,when:new Date().toLocaleString()});localStorage.setItem('tn-tip-history',JSON.stringify(hh))}catch(_){}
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
  if(a==='copy'){navigator.clipboard&&navigator.clipboard.writeText(location.href);e.target.textContent='Link copied ✓'}
  if(a==='save'){var s=[];try{s=JSON.parse(localStorage.getItem('tn-saved')||'[]')}catch(_){}if(!s.includes(location.href))s.push(location.href);localStorage.setItem('tn-saved',JSON.stringify(s));e.target.textContent='Saved ✓'}
  if(a==='big'||a==='small'){var cur=parseFloat(getComputedStyle(document.body).fontSize)||16;document.body.style.fontSize=(cur+(a==='big'?1:-1))+'px'}});
}
var foot=document.createElement('footer');foot.className='tn-foot';
foot.innerHTML='<div class="tn-foot-in"><div><a class="tn-logo" href="'+BASE+'"><span class="t">T</span><span><b>TRENCH<i>NET</i></b><small>NEWS</small></span></a><p style="color:var(--tn-muted);font-size:13.5px;line-height:1.6">Breaking crypto, markets and world news from the trenches. Receipts attached.</p></div>'
+'<div><h4>SECTIONS</h4>'+secs.slice(1,6).map(function(s){return '<a href="'+BASE+s[1]+'">'+s[0]+'</a>'}).join('')+'</div>'
+'<div><h4>COMPANY</h4><a href="'+BASE+'about/">About</a><a href="'+BASE+'editorial-policy/">Editorial Policy</a><a href="'+BASE+'advertise/">Advertise</a><a href="'+BASE+'contact/">Contact</a></div>'
+'<div><h4>FOR BUILDERS</h4><a href="'+BASE+'get-your-project-exposure/">Get Your Project Exposure</a><a href="'+BASE+'embed/">Add TrenchNet News Feed to Your website</a><a href="'+BASE+'api/">News API</a><a href="https://x.com/TrenchNetNews">X @TrenchNetNews</a></div>'
+'<div><h4>LEGAL</h4><a href="'+BASE+'privacy/">Privacy</a><a href="'+BASE+'terms/">Terms</a></div>'
+'<div class="fine">© '+d.getFullYear()+' TrenchNet News. Reporting is for information only and is not financial advice. Sponsored and paid content is labeled. Token reviews are paid engagements; payment never buys a verdict.</div></div>';
document.body.appendChild(foot);
var app=document.createElement('nav');app.className='tn-appnav';app.setAttribute('aria-label','App');
app.innerHTML=[['⌂','Home',''],['◉','Latest','stories/'],['↗','Markets','market/'],['★','Reviews','reviews/'],['▶','Video','video/']].map(function(s){return '<a class="'+(on(s[2])?'on':'')+'" href="'+BASE+s[2]+'"><span>'+s[0]+'</span>'+s[1]+'</a>'}).join('');
document.body.appendChild(app);
if('serviceWorker' in navigator)navigator.serviceWorker.register(BASE+'sw.js').catch(function(){});
})();
