/* Boot rescue bootfix2: purge stale caches/SW once, never leave banner forever. No trade logic. */
(function(){"use strict";
try{
 if(!sessionStorage.getItem("ts-bootfix2-purged")){
  sessionStorage.setItem("ts-bootfix2-purged","1");
  var purged=false;
  var jobs=[];
  if(window.caches&&caches.keys)jobs.push(caches.keys().then(function(ks){return Promise.all(ks.map(function(k){purged=true;return caches.delete(k)}))}).catch(function(){}));
  if(navigator.serviceWorker&&navigator.serviceWorker.getRegistrations)jobs.push(navigator.serviceWorker.getRegistrations().then(function(rs){return Promise.all(rs.map(function(r){purged=true;return r.unregister()}))}).catch(function(){}));
  Promise.all(jobs).then(function(){if(purged&&!window.__tsBooted){/* stale shell removed; next load is clean, do not force reload mid-boot */}});
 }
}catch(e){}
function rescue(){
 if(window.__tsBooted)return;
 var bb=document.getElementById("bootBanner");if(!bb)return;
 var ob=document.getElementById("onboardOverlay"),lk=document.getElementById("lockOverlay");
 if((ob&&ob.classList.contains("open"))||(lk&&lk.classList.contains("open"))){bb.parentNode&&bb.parentNode.removeChild(bb);return}
 var vault=false;try{vault=!!localStorage.getItem("trenchswap.vault.v1")}catch(e){}
 if(!vault&&ob)ob.classList.add("open");
 if(bb.parentNode)bb.parentNode.removeChild(bb);
}
setTimeout(rescue,10000);
setTimeout(function(){var bb=document.getElementById("bootBanner");if(bb&&!window.__tsBooted){bb.style.cursor="pointer";bb.title="Tap to continue";bb.addEventListener("click",rescue)}},4000);
})();
