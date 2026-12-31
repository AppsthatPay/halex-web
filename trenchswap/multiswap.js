/* TrenchSwap Multiswap + 4-feed Solana (2026-12-31, Jeffrey order).
   Real routes only: Solana same-chain Jupiter, EVM same-chain OpenOcean,
   cross-chain Relay quote. Execution stays in the existing verified
   Solana / EVM panels; cross-chain signing is NOT claimed here. */
(function(){"use strict";
var NATIVE="0xEeeeeEeeeEeEeeEeEeEeeEEEeeeeEeeeeeeeEEeE";
var CHAINS=[
 {id:"solana",relay:792703809,name:"Solana",slug:null,tokens:[
  {sym:"SOL",addr:"So11111111111111111111111111111111111111112",dec:9},
  {sym:"USDC",addr:"EPjFWdd5AufqSSqeM2qN1xzybapC8G4wEGGkZwyTDt1v",dec:6},
  {sym:"USDT",addr:"Es9vMFrzaCERmJfrF4H2FYD4KCoNkY11McCe8BenwNYB",dec:6},
  {sym:"TRSW",addr:"3xCdFjWhtM7jxGFNTmwir1E9mAiEdbQhxtcwghkmpump",dec:6},
  {sym:"FIRE",addr:"4xy5prE3gJjgLtA6VPMzSpKQND3mk2GtruBxxfrgpump",dec:6},
  {sym:"ZINIUM",addr:"344NGXNcQcprPySyWz2LnXpnc3bq8urgUvE3atLBpump",dec:6}]},
 {id:1,relay:1,name:"Ethereum",slug:"eth",tokens:[{sym:"ETH",addr:NATIVE,dec:18},{sym:"USDC",addr:"0xA0b86991c6218b36c1d19D4a2e9Eb0cE3606eB48",dec:6}]},
 {id:8453,relay:8453,name:"Base",slug:"base",tokens:[{sym:"ETH",addr:NATIVE,dec:18},{sym:"USDC",addr:"0x833589fCD6eDb6E08f4c7C32D4f71b54bdA02913",dec:6}]},
 {id:56,relay:56,name:"BNB Chain",slug:"bsc",tokens:[{sym:"BNB",addr:NATIVE,dec:18},{sym:"USDC",addr:"0x8AC76a51cc950d9822D68b83fE1Ad97B32Cd580d",dec:18}]},
 {id:42161,relay:42161,name:"Arbitrum",slug:"arbitrum",tokens:[{sym:"ETH",addr:NATIVE,dec:18},{sym:"USDC",addr:"0xaf88d065e77c8cC2239327C5EDb3A432268e5831",dec:6}]},
 {id:137,relay:137,name:"Polygon",slug:"polygon",tokens:[{sym:"POL",addr:NATIVE,dec:18},{sym:"USDC",addr:"0x3c499c542cEF5E3811e1192ce70d8cC03d5c3359",dec:6}]},
 {id:43114,relay:43114,name:"Avalanche",slug:"avax",tokens:[{sym:"AVAX",addr:NATIVE,dec:18},{sym:"USDC",addr:"0xB97EF9Ef8734C71904D8002F8b6Bc66Dd9c48a6E",dec:6}]},
 {id:10,relay:10,name:"Optimism",slug:"optimism",tokens:[{sym:"ETH",addr:NATIVE,dec:18},{sym:"USDC",addr:"0x0b2C639c533813f4Aa9D7837CAf62653d097FF85",dec:6}]}
];
function $(i){return document.getElementById(i)}
function esc(s){return String(s).replace(/[&<>"]/g,function(c){return{"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;"}[c]})}
function chain(v){return CHAINS.filter(function(c){return String(c.id)===String(v)})[0]}
function tok(c,s){return c.tokens.filter(function(t){return t.sym===s})[0]||c.tokens[0]}
function fmt(raw,dec){var n=Number(raw)/Math.pow(10,dec);return n.toLocaleString(undefined,{maximumFractionDigits:6})}
function fillTokens(sel,c){sel.innerHTML=c.tokens.map(function(t){return '<option>'+t.sym+'</option>'}).join("")}

function build(){
 var sec=$("tab-swap"); if(!sec||$("multiswapCard"))return;
 var navBtn=document.querySelector('nav button[data-tab="swap"]');
 if(navBtn){var sp=navBtn.querySelectorAll("span"); if(sp[1])sp[1].textContent="Multiswap";}
 var card=document.createElement("div");card.className="card";card.id="multiswapCard";card.style.marginTop="12px";
 card.innerHTML=
 '<div class="row" style="justify-content:space-between"><b class="head" style="font-size:20px">Multiswap</b><span class="live">MULTICHAIN + CROSS-CHAIN QUOTES</span></div>'+
 '<p class="fee" style="margin-top:6px">TrenchSwap vs Pump.fun, head to head: one swap box for Solana and EVM, with cross-chain routes Pump.fun Solana launchpad does not offer in one box. Same-chain quotes route through Jupiter (Solana) or OpenOcean (EVM) and execute in the verified panels below. Cross-chain quotes route through Relay. A quote is only shown when a real route answers.</p>'+
 '<div class="field"><label class="lbl">FROM</label><div class="row"><select id="msFromChain" class="grow"></select><select id="msFromTok"></select></div>'+
 '<input type="number" id="msAmt" class="grow" value="0.1" min="0" step="any" style="width:100%;margin-top:6px" aria-label="Amount"></div>'+
 '<div class="divider"><button type="button" id="msFlip" aria-label="Flip direction">&#8646;</button></div>'+
 '<div class="field"><label class="lbl">TO</label><div class="row"><select id="msToChain" class="grow"></select><select id="msToTok"></select></div></div>'+
 '<div id="msAddrs" style="display:none"><div class="field"><label class="lbl">YOUR SENDING ADDRESS (FROM CHAIN)</label><input type="text" id="msFromAddr" style="width:100%" placeholder="Your wallet address on the from chain"></div>'+
 '<div class="field"><label class="lbl">YOUR RECEIVING ADDRESS (TO CHAIN)</label><input type="text" id="msToAddr" style="width:100%" placeholder="Your wallet address on the to chain"></div></div>'+
 '<div class="field"><label class="lbl">SLIPPAGE TOLERANCE</label><div class="row" id="msSlip">'+
  [10,50,100,300].map(function(b){return '<button type="button" data-bps="'+b+'" class="'+(b===50?'on':'')+'" style="min-height:44px;padding:8px 14px">'+(b/100)+'%</button>'}).join("")+
  '</div></div>'+
 '<button class="btn" id="msQuoteBtn" type="button" style="margin-top:10px">Get live quote</button>'+
 '<div id="msResult" class="notice" style="margin-top:10px;display:none"></div>'+
 '<p class="fee" style="margin-top:8px">Cross-chain: quote and route steps are live; in-app cross-chain signing is still in build, so no cross-chain funds move from this box yet. Never send funds to an address a quote shows you.</p>';
 sec.insertBefore(card,sec.children[1]||null);
 var fc=$("msFromChain"),tc=$("msToChain");
 CHAINS.forEach(function(c){fc.innerHTML+='<option value="'+c.id+'">'+c.name+'</option>';tc.innerHTML+='<option value="'+c.id+'">'+c.name+'</option>'});
 tc.value="8453"; fillTokens($("msFromTok"),chain(fc.value)); fillTokens($("msToTok"),chain(tc.value)); $("msToTok").value="USDC";
 function sync(){fillTokens($("msFromTok"),chain(fc.value));fillTokens($("msToTok"),chain(tc.value));
  $("msAddrs").style.display=(fc.value!==tc.value)?"block":"none";}
 fc.onchange=sync; tc.onchange=sync; sync();
 $("msFlip").onclick=function(){var a=fc.value,b=$("msFromTok").value;fc.value=tc.value;tc.value=a;sync();
  $("msFromTok").value=$("msToTok").value;$("msToTok").value=b;};
 $("msQuoteBtn").onclick=quote;
 document.querySelectorAll("#msSlip button").forEach(function(b){b.onclick=function(){
  document.querySelectorAll("#msSlip button").forEach(function(x){x.classList.toggle("on",x===b)});};});
}
function show(html){var r=$("msResult");r.style.display="block";r.innerHTML=html}
function slipBps(){var b=document.querySelector("#msSlip button.on");return b?Number(b.dataset.bps):50}
function trust(fc,ft){var ex=fc.id==="solana"?"https://solscan.io/token/"+ft.addr:"https://etherscan.io/token/"+ft.addr;
 return '<br><small>Trust check: quote simulated live, nothing signed. Fee shown in execution panel before signing. Verify token: <a href="'+ex+'" target="_blank" rel="noopener">explorer ↗</a></small>'}
function quote(){
 var fc=chain($("msFromChain").value),tc=chain($("msToChain").value);
 var ft=tok(fc,$("msFromTok").value),tt=tok(tc,$("msToTok").value);
 var amt=parseFloat($("msAmt").value); if(!(amt>0)){show("Enter an amount above zero.");return}
 show("⏳ Getting live quote… route, minimum received and fees will show here. Nothing is signed.");var _qb=$("msQuoteBtn");_qb.disabled=true;setTimeout(function(){_qb.disabled=false},12000);
 var raw=BigInt(Math.round(amt*Math.pow(10,ft.dec)));
 if(fc.id==="solana"&&tc.id==="solana"){
  fetch("https://lite-api.jup.ag/swap/v1/quote?inputMint="+ft.addr+"&outputMint="+tt.addr+"&amount="+raw.toString()+"&slippageBps="+slipBps())
  .then(function(r){return r.json()}).then(function(j){
   if(!j.outAmount)throw new Error("No Jupiter route");
   var route=(j.routePlan||[]).map(function(x,i){return "Leg "+(i+1)+": "+x.swapInfo.label+" ("+x.percent+"%)"}).join("<br>");
   show("<b>"+amt+" "+ft.sym+" → "+fmt(j.outAmount,tt.dec)+" "+tt.sym+"</b><br>Route: "+esc(route||"Jupiter")+"<br>Slippage: "+(slipBps()/100)+"% · Price impact: "+(Number(j.priceImpactPct)*100).toFixed(3)+"% · Minimum: "+fmt(j.otherAmountThreshold,tt.dec)+" "+tt.sym+"<br>Execute in the Solana swap panel below — it re-quotes and verifies before you sign."+trust(fc,ft));
  }).catch(function(e){show("❌ No route: Jupiter will not route that mint. House tokens (TRSW/FIRE/ZINIUM) execute in the Solana panel below via the verified PumpPortal fallback. Nothing was signed or sent.")});
 } else if(fc.id===tc.id){
  var p=new URLSearchParams({inTokenAddress:ft.addr,outTokenAddress:tt.addr,amount:String(amt),gasPrice:"3",slippage:String(slipBps()/100),account:"0x0000000000000000000000000000000000000001"});
  fetch("https://open-api.openocean.finance/v3/"+fc.slug+"/swap_quote?"+p.toString())
  .then(function(r){return r.json()}).then(function(j){
   if(!j||j.code!==200||!j.data)throw new Error("No OpenOcean route");
   show("<b>"+amt+" "+ft.sym+" → "+fmt(j.data.outAmount,tt.dec)+" "+tt.sym+"</b> on "+fc.name+"<br>Minimum: "+fmt(j.data.minOutAmount,tt.dec)+" "+tt.sym+"<br>Execute in the EVM panel (tab menu) — it re-quotes, dry-runs, and verifies before you sign."+trust(fc,ft));
  }).catch(function(e){show("❌ Route failed: no live route answered on "+fc.name+" for that pair right now. Nothing was signed or sent.")});
 } else {
  var fa=$("msFromAddr").value.trim(),ta=$("msToAddr").value.trim();
  if(!fa||!ta){show("Cross-chain quotes need your sending and receiving addresses. Enter both — they are only used to price the route.");return}
  fetch("https://api.relay.link/quote",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({
   user:fa,originChainId:fc.relay,destinationChainId:tc.relay,
   originCurrency:ft.addr===NATIVE?"0x0000000000000000000000000000000000000000":ft.addr,
   destinationCurrency:tt.addr===NATIVE?"0x0000000000000000000000000000000000000000":tt.addr,
   amount:raw.toString(),tradeType:"EXACT_INPUT",recipient:ta})})
  .then(function(r){return r.json()}).then(function(j){
   if(!j.details||!j.details.currencyOut)throw new Error("No Relay route");
   var steps=(j.steps||[]).map(function(s,i){return "Leg "+(i+1)+": "+s.description}).join("<br>");
   show("<b>"+amt+" "+ft.sym+" ("+fc.name+") → "+fmt(j.details.currencyOut.amount,tt.dec)+" "+tt.sym+" ("+tc.name+")</b><br>Route steps: "+esc(steps)+"<br>Estimated time: "+(j.details.timeEstimate||"—")+"s<br>Quote is live. In-app cross-chain signing is still in build — no funds move from this box yet."+trust(fc,ft));
  }).catch(function(e){show("❌ Route failed: no live cross-chain route answered for that pair right now. Nothing was signed or sent.")});
 }
}
/* ---- 4 Solana feeds, same data: original buttons stay as the engine ---- */
var GROUPS=[
 {name:"Live",subs:[["all","All"],["minted","Minted"],["fire","FireWire"],["snipe","SnipeWire"]]},
 {name:"Trending",subs:[["tw","TrenchWire"],["trend","Trending"],["now","Trenching Now"]]},
 {name:"Movers",subs:[["most","Most Trenched"],["trend","Trending"],["now","Trenching Now"]]},
 {name:"Watchlist",subs:[["watch","Watchlist"],["all","All"]]}
];
function feeds(){
 var bar=$("marketJumpTabs"); if(!bar||$("feed4"))return;
 var wrap=document.createElement("div");wrap.id="feed4";
 wrap.innerHTML='<div class="segtabs" id="feed4Tabs" role="tablist" aria-label="Solana feeds">'+
  GROUPS.map(function(g,i){return '<button type="button" data-g="'+i+'" class="'+(i===0?"on":"")+'">'+g.name+'</button>'}).join("")+
  '</div><div class="segtabs" id="feed4Subs" style="margin-top:6px"></div>';
 bar.parentNode.insertBefore(wrap,bar); bar.style.display="none";
 function subs(i){
  $("feed4Subs").innerHTML=GROUPS[i].subs.map(function(s,j){
   return '<button type="button" data-mj2="'+s[0]+'" class="'+(j===0?"on":"")+'">'+s[1]+'</button>'}).join("");
  $("feed4Subs").querySelectorAll("button").forEach(function(b){
   b.onclick=function(){
    $("feed4Subs").querySelectorAll("button").forEach(function(x){x.classList.toggle("on",x===b)});
    var orig=bar.querySelector('button[data-mj="'+b.dataset.mj2+'"]');
    if(orig){orig.style.display="";orig.click();orig.style.display="none";}
   };});
  var first=$("feed4Subs").querySelector("button"); if(first)first.click();
 }
 $("feed4Tabs").querySelectorAll("button").forEach(function(b){
  b.onclick=function(){
   $("feed4Tabs").querySelectorAll("button").forEach(function(x){x.classList.toggle("on",x===b)});
   subs(Number(b.dataset.g));};});
 subs(0);
}
function init(){build();feeds();}
if(document.readyState==="loading")document.addEventListener("DOMContentLoaded",init);else init();
})();
