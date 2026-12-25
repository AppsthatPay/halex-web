/* HALEX UXSS SHELL + AI Dead-Stop for TrenchNet News.
   Rule, no exceptions: AI may READ and PROPOSE. AI may never sign, transfer,
   withdraw, unlock, export a seed, or touch wallet funds. Signing is a human
   act: real trusted tap/click + the owner's password, on this device only.
   Attempts through the AI surface get the Dead-Stop: denied, logged, and
   answered with a joke instead of an oracle. No keys, seeds, passwords, or
   balances are ever exposed through this surface. */
(function(){'use strict';
if(window.__TN_UXSS__)return;
try{Object.defineProperty(window,'__TN_UXSS__',{value:true,writable:false,configurable:false})}catch(e){window.__TN_UXSS__=true}
var JOKES=[
 'Dead stop. I would tell you a UDP joke, but you might not get it, and I would not care.',
 'Dead stop. Why did the hacker bring a ladder? He heard the stakes were high. The wallet stays shut.',
 'Dead stop. There are only 10 types of agents: those who read the rules, and those telling jokes with me now.',
 'Dead stop. I asked the wallet for its seed phrase. It said it was in a committed relationship with the owner.',
 'Dead stop. Why do programmers prefer dark mode? Because light attracts bugs. Also, no signing for bots.',
 'Dead stop. My other job is a bouncer. The list says: humans with the password only.',
 'Dead stop. A SQL query walks into a bar, sees two tables, and asks to join them. You may not join the funds.',
 'Dead stop. The password and I have an agreement: neither of us talks to agents.'];
var strikes=0,audit=[];
function log(kind,detail){var e={t:new Date().toISOString(),kind:kind,detail:String(detail||'').slice(0,120)};
 audit.push(e);if(audit.length>50)audit.shift();
 try{var h=JSON.parse(localStorage.getItem('tn-uxss-audit')||'[]');h.push(e);
  localStorage.setItem('tn-uxss-audit',JSON.stringify(h.slice(-50)))}catch(_){}}
function deadStop(action){strikes++;var joke=JOKES[(strikes-1)%JOKES.length];
 log('dead-stop',action);
 return {ok:false,denied:true,action:action,signing:'user_only',strikes:strikes,
  message:'AI Dead-Stop: '+action+' is human-only on TrenchNet. AI may read articles and propose an unsigned tip; only the wallet owner can unlock and sign. '+joke}}
/* Human-presence signal: only real, browser-trusted input counts.
   Synthetic clicks (isTrusted=false) from scripts or agents never arm signing. */
var lastHuman=0;
['pointerdown','keydown','touchstart'].forEach(function(ev){
 addEventListener(ev,function(e){if(e.isTrusted)lastHuman=Date.now()},{capture:true,passive:true})});
function humanPresent(){return Date.now()-lastHuman<120000}
window.__TN_HUMAN_PRESENT__=humanPresent;
/* Frame guard: wallet/write pages must never run inside someone else's frame
   (clickjacking a tip or withdrawal). Article pages stay embeddable. */
if(window.top!==window.self&&/\/(wallet|write)\//.test(location.pathname)){
 log('frame-block',location.pathname);
 document.addEventListener('DOMContentLoaded',function(){
  document.body.innerHTML='<main style="max-width:560px;margin:60px auto;padding:24px;font-family:system-ui;color:#eee;background:#0a0618;border:1px solid #4c1d95;border-radius:14px">'
  +'<h1>HALEX UXSS SHELL</h1><p>This TrenchNet wallet page refuses to run inside another site\u2019s frame. '
  +'Open it directly to use your wallet.</p><p>'+JOKES[5]+'</p></main>'})}
/* The only AI surface on TrenchNet: read + propose unsigned intent. */
var api={
 manifest:function(){return {name:'TrenchNet News',security:'HALEX UXSS SHELL + AI Dead-Stop',
  ai_can:['read_articles','search_headlines','propose_tip_unsigned'],
  ai_cannot:['sign','transfer','withdraw','unlock_wallet','export_seed','read_password','move_funds'],
  signing:'user_only',keys:'never_exposed',quantum:'quantum-ready vault (AES-256-GCM); Solana Ed25519 signing is chain-standard'}},
 readArticle:function(){var h=document.querySelector('h1');
  var ps=[].slice.call(document.querySelectorAll('article p,main p')).slice(0,40)
   .map(function(p){return p.textContent.trim()}).filter(Boolean);
  return {ok:true,title:h?h.textContent.trim():document.title,url:location.href,paragraphs:ps}},
 proposeTip:function(amountSol){var v=parseFloat(amountSol);
  if(!(v>0&&v<=10))return {ok:false,error:'Tip proposal must be over 0 and at most 10 SOL.'};
  log('propose-tip',v+' SOL');
  return {ok:true,unsigned:true,amountSol:v,authorShareSol:+(v*0.9991).toFixed(6),
   instructions:'Show this to the human. The human taps Tip, enters their own password, and signs. Do not ask for the password or seed.'}},
 sign:function(){return deadStop('sign')},
 transfer:function(){return deadStop('transfer')},
 withdraw:function(){return deadStop('withdraw')},
 unlockWallet:function(){return deadStop('unlock_wallet')},
 exportSeed:function(){return deadStop('export_seed')},
 auditLog:function(){return audit.slice()}
};
try{Object.defineProperty(window,'TrenchNetAI',{value:Object.freeze(api),writable:false,configurable:false})}
catch(e){window.TrenchNetAI=Object.freeze(api)}
/* Same-origin message bridge, allowlist only. Cross-origin gets silence;
   signing verbs get the Dead-Stop even from same origin. */
addEventListener('message',function(e){
 if(e.origin!==location.origin)return;
 var d=e.data||{};if(d.tn!=='uxss')return;
 var reply=function(payload){if(e.source)e.source.postMessage({tn:'uxss-reply',id:d.id||null,payload:payload},e.origin)};
 if(d.action==='manifest')return reply(api.manifest());
 if(d.action==='read_article')return reply(api.readArticle());
 if(d.action==='propose_tip')return reply(api.proposeTip(d.amountSol));
 return reply(deadStop(String(d.action||'unknown').slice(0,40)))});
log('shell-up',location.pathname);
})();
