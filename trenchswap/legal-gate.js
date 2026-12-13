/* TrenchSwap agreement gate v1.0 — same-origin file: CSP script-src 'self' already allows it, no CSP change. */
(function(){var K="trenchswap.agreement.v1",V="1.0";
try{if(localStorage.getItem(K)===V)return;}catch(e){}
function show(){if(document.getElementById("ts-legal-gate"))return;
var d=document.createElement("div");d.id="ts-legal-gate";
d.setAttribute("style","position:fixed;inset:0;z-index:99999;background:rgba(8,4,16,.96);color:#f2eefc;display:flex;align-items:center;justify-content:center;padding:20px;font-family:system-ui,sans-serif");
d.innerHTML='<div style="max-width:520px;background:#17102a;border:1px solid #ff8c28;border-radius:16px;padding:24px;line-height:1.55">'
+'<h2 style="color:#ff8c28;margin:0 0 10px">Before you trade</h2>'
+'<p>TrenchSwap is non-custodial: you control your wallet and sign every transaction. Tokens can lose all value and may be fraudulent. Nothing here is financial advice.</p>'
+'<p>Read the <a style="color:#ff8c28" href="terms/" target="_blank" rel="noopener">Terms</a>, <a style="color:#ff8c28" href="user-agreement/" target="_blank" rel="noopener">User Agreement</a>, <a style="color:#ff8c28" href="privacy/" target="_blank" rel="noopener">Privacy Policy</a> and <a style="color:#ff8c28" href="risk/" target="_blank" rel="noopener">Risk Disclosure</a>.</p>'
+'<label style="display:block;margin:14px 0"><input type="checkbox" id="ts-legal-check"> I am legally allowed to use this where I live, I understand I can lose everything I trade, and I accept version '+V+'.</label>'
+'<button id="ts-legal-accept" disabled style="width:100%;padding:13px;border:0;border-radius:10px;background:#ff8c28;color:#1a0d00;font-weight:800">Accept and continue</button></div>';
document.body.appendChild(d);
var c=d.querySelector("#ts-legal-check"),b=d.querySelector("#ts-legal-accept");
c.addEventListener("change",function(){b.disabled=!c.checked;});
b.addEventListener("click",function(){try{localStorage.setItem(K,V);localStorage.setItem(K+".at",new Date().toISOString());}catch(e){}d.remove();});}
if(document.body)show();else document.addEventListener("DOMContentLoaded",show);})();
