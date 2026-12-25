/* TrenchNet Newsroom v1: masthead, sections, live ticker, article tools, app nav, PWA. */
(function(){'use strict';
var BASE='/halex-web/trenchnet/',here=location.pathname;
var secs=[['Home',''],['Latest','stories/'],['Markets','market/'],['Reviews','reviews/'],['Video','video/'],['TrenchSwap','trenchswap/'],['Exposure','get-your-project-exposure/']];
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
if(/\/stories\/[^/]+\//.test(here)){var tools=document.createElement('div');tools.className='tn-tools';
 tools.innerHTML='<button data-a="share">Share</button><button data-a="save">Save</button><button data-a="big">A+</button><button data-a="small">A−</button>';
 var h1=document.querySelector('h1');if(h1)h1.after(tools);
 tools.addEventListener('click',function(e){var a=e.target.dataset.a;if(!a)return;
  if(a==='share'){if(navigator.share)navigator.share({title:document.title,url:location.href});else{navigator.clipboard&&navigator.clipboard.writeText(location.href);e.target.textContent='Link copied'}}
  if(a==='save'){var s=[];try{s=JSON.parse(localStorage.getItem('tn-saved')||'[]')}catch(_){}if(!s.includes(location.href))s.push(location.href);localStorage.setItem('tn-saved',JSON.stringify(s));e.target.textContent='Saved ✓'}
  if(a==='big'||a==='small'){var cur=parseFloat(getComputedStyle(document.body).fontSize)||16;document.body.style.fontSize=(cur+(a==='big'?1:-1))+'px'}})}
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
