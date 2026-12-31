/* Grok fixes Dec31: persistent swap box, feed stale/skeleton/pause, trust line.
   Validated vs live: 9 tabs, swap buried in tab, feeds no stale state. */
(function(){"use strict";
function $(i){return document.getElementById(i)}
var paused=false,lastFeed=Date.now();
function init(){
 /* Persistent swap: FAB opens the REAL multiswap card (moved, not cloned,
    so IDs/handlers stay single) from any tab; closing returns it. */
 var fab=document.createElement("button");fab.id="tsSwapFab";fab.type="button";
 fab.textContent="⇄ Swap";fab.setAttribute("aria-label","Open swap box");
 var holder=document.createElement("div");holder.id="tsStickySwap";
 document.body.appendChild(holder);document.body.appendChild(fab);
 var home=null;
 fab.onclick=function(){
  var card=$("multiswapCard");if(!card)return;
  if(!home)home={p:card.parentNode,n:card.nextSibling};
  holder.appendChild(card);holder.classList.add("open");
  var x=$("tsSwapClose");if(!x){x=document.createElement("button");x.id="tsSwapClose";
   x.type="button";x.textContent="✕ Close swap";x.style.cssText="width:100%;min-height:44px";
   x.onclick=function(){holder.classList.remove("open");
    if(home)home.p.insertBefore(card,home.n);};
   holder.insertBefore(x,holder.firstChild);}
 };
 /* Swap-first: land on Multiswap when arriving with #swap or first visit flag */
 if(location.hash==="#swap"){var b=document.querySelector('nav button[data-tab="swap"]');if(b)b.click();}
 /* Feed status: stale indicator, pause, skeletons while feed list empty */
 var feed4=$("feed4");
 if(feed4&&!$("tsFeedStatus")){
  var st=document.createElement("div");st.id="tsFeedStatus";
  st.innerHTML='<span id="tsFeedAge">Feed live</span><button type="button" id="tsFeedPause">⏸ Pause feed</button>';
  feed4.parentNode.insertBefore(st,feed4.nextSibling);
  $("tsFeedPause").onclick=function(){paused=!paused;
   this.textContent=paused?"▶ Resume feed":"⏸ Pause feed";
   document.body.classList.toggle("ts-feed-paused",paused);
   if(!paused)lastFeed=Date.now();};
  /* skeleton until first token rows appear */
  var list=document.querySelector("#tab-market .list,#tab-market [id*=list],#tab-home .list");
  var sk=document.createElement("div");sk.id="tsSkel";
  sk.innerHTML='<div class="ts-skel"></div><div class="ts-skel"></div><div class="ts-skel"></div>';
  st.parentNode.insertBefore(sk,st.nextSibling);
  var mo=new MutationObserver(function(){lastFeed=Date.now();
   if(document.querySelectorAll("#tab-market a,#tab-home a").length>3){sk.remove();mo.disconnect();}});
  mo.observe(document.body,{childList:true,subtree:true});
  setTimeout(function(){if(sk.parentNode)sk.remove();},8000);
  setInterval(function(){var a=$("tsFeedAge");if(!a)return;
   var s=Math.round((Date.now()-lastFeed)/1000);
   if(paused){a.textContent="Feed paused — data may be stale";a.className="stale";}
   else if(s>45){a.textContent="⚠ Feed stale — last update "+s+"s ago";a.className="stale";}
   else{a.textContent="Feed live · updated "+s+"s ago";a.className="";}},5000);
 }
 /* Pause guard: while paused, block auto feed-tab re-clicks from timers */
 document.addEventListener("click",function(e){
  if(paused&&e.target.closest&&e.target.closest("#marketJumpTabs")&&!e.isTrusted){e.stopPropagation();e.preventDefault();}
 },true);
}
if(document.readyState==="loading")document.addEventListener("DOMContentLoaded",function(){setTimeout(init,600)});
else setTimeout(init,600);
})();
/* Grok tab-by-tab UI additions (no trade logic) */
document.addEventListener("DOMContentLoaded",function(){setTimeout(function(){
 var mint=document.getElementById("tab-mint");
 if(mint&&!mint.querySelector(".ts-steps")){var d=document.createElement("div");d.className="ts-steps";
  d.innerHTML="<span>1 Details</span><span>2 Image</span><span>3 Preview</span><span>4 Launch</span>";
  mint.insertBefore(d,mint.children[1]||null);}
 var house=document.getElementById("tab-house");
 if(house&&!house.querySelector(".ts-empty-cta")){var b=document.createElement("button");
  b.className="ts-empty-cta";b.type="button";b.textContent="Post your first Trench House update";
  b.onclick=function(){var t=house.querySelector("textarea,input");if(t){t.focus();t.scrollIntoView({behavior:"smooth"});}};
  house.insertBefore(b,house.children[1]||null);}
 var wallet=document.getElementById("tab-wallet");
 if(wallet&&!wallet.querySelector(".ts-empty-cta")){var w=document.createElement("button");
  w.className="ts-empty-cta";w.type="button";w.textContent="⇄ Swap — balance & top holdings above";
  w.onclick=function(){var f=document.getElementById("tsSwapFab");if(f)f.click();};
  wallet.insertBefore(w,wallet.children[1]||null);}
 var ms=document.getElementById("multiswapCard");
 if(ms&&!ms.querySelector(".ts-details")){var det=document.createElement("details");det.className="ts-details";
  det.innerHTML="<summary>Route, slippage & trust details</summary><p>Quote shows per-leg route, minimum received, price impact and explorer verification before any signing in the execution panel.</p>";
  ms.appendChild(det);}
},900);});
/* bootfix2: replace old-flame house ad art with current logo, compact */
document.addEventListener("DOMContentLoaded",function(){setTimeout(function(){
 var m=document.getElementById("tsLogoMaster");if(!m)return;
 document.querySelectorAll('img[src*="promo/trenchswap"]').forEach(function(i){i.src=m.src;i.alt="TrenchSwap";i.style.cssText="width:100%;max-height:150px;object-fit:contain;background:#0b0614;border-radius:12px"});
},700);});
/* bootfix2 ad art swap whenever injected */
(function(){function swap(){var m=document.getElementById("tsLogoMaster");if(!m)return;
 document.querySelectorAll('img[src*="promo/trenchswap"]').forEach(function(i){if(i.src!==m.src){i.src=m.src;i.alt="TrenchSwap";i.style.cssText="width:100%;height:148px;object-fit:contain;background:#0b0614;border-radius:12px"}})}
 var n=0,t=setInterval(function(){swap();if(++n>20)clearInterval(t)},1000);
 if(window.MutationObserver)new MutationObserver(swap).observe(document.body,{childList:true,subtree:true});})();
