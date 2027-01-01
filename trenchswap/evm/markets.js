/* TrenchSwap Chain Markets (2026-12-11): chain menu above the markets.
   Solana markets first/top by default; tapping a chain button pulls that
   chain's market to the top (below the menu); Mix folds Solana + all 17
   EVM feeds into one feed. Data: GeckoTerminal trending pools + pool
   search (keyless). EVM BUY/SELL hand off to the EVM swap module
   (OpenOcean) prefilled; Solana BUY/SELL open the token report with its
   BUY/SELL buttons. Prices are live reads; unreadable = NOT READ. */
(function () {
"use strict";
var CHAINS = [
 {id:1,name:"Ethereum",sym:"ETH",net:"eth"},
 {id:8453,name:"Base",sym:"ETH",net:"base"},
 {id:56,name:"BNB Chain",sym:"BNB",net:"bsc"},
 {id:42161,name:"Arbitrum",sym:"ETH",net:"arbitrum"},
 {id:137,name:"Polygon",sym:"POL",net:"polygon_pos"},
 {id:43114,name:"Avalanche",sym:"AVAX",net:"avax"},
 {id:10,name:"Optimism",sym:"ETH",net:"optimism"},
 {id:99901,name:"Elysium",sym:"HYPE",net:"elysium"},
 {id:4663,name:"Robinhood Chain",sym:"ETH",net:"robinhood"},
 {id:999,name:"HyperEVM",sym:"HYPE",net:"hyperevm"},
 {id:5042,name:"Arc",sym:"USDC",net:"arc"},
 {id:143,name:"Monad",sym:"MON",net:"monad"},
 {id:146,name:"Sonic",sym:"S",net:"sonic"},
 {id:5000,name:"Mantle",sym:"MNT",net:"mantle"},
 {id:1329,name:"Sei",sym:"SEI",net:"sei-network"},
 {id:9745,name:"Plasma",sym:"XPL",net:"plasma"},
 {id:25,name:"Cronos",sym:"CRO",net:"cro"}
];
var SOLANA = {id:"solana",name:"Solana",sym:"SOL",net:"solana"};
var GT = "https://api.geckoterminal.com/api/v2";
var state = {mode: "solana", chain: CHAINS[1], tokens: [], cache: {}, query: "", loading: false, detail: null};
try {
  var q = new URLSearchParams(location.search);
  var want = (q.get("evmchain") || "").toLowerCase();
  CHAINS.forEach(function (c) {
    if (want && (c.net === want || c.name.toLowerCase() === want || String(c.id) === want)) { state.chain = c; state.mode = "evm"; }
  });
  var mk = (q.get("market") || "").toLowerCase();
  if (mk === "mix") state.mode = "mix";
  else if (mk === "solana") state.mode = "solana";
  else if (mk) CHAINS.forEach(function (c) {
    if (c.net === mk || c.name.toLowerCase() === mk || String(c.id) === mk) { state.chain = c; state.mode = "evm"; }
  });
} catch (e) {}

function esc(s){return String(s==null?"":s).replace(/[&<>"]/g,function(c){return {"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;"}[c];});}
function num(v){var n=parseFloat(v);return isFinite(n)?n:null;}
function fmtUsd(v){
  var n=num(v); if(n===null) return "NOT READ";
  if(n>=1e9) return "$"+(n/1e9).toFixed(2)+"B";
  if(n>=1e6) return "$"+(n/1e6).toFixed(2)+"M";
  if(n>=1e3) return "$"+(n/1e3).toFixed(1)+"K";
  return "$"+n.toFixed(2);
}
function fmtPrice(v){
  var n=num(v); if(n===null||n<=0) return "NOT READ";
  if(n>=1000) return "$"+n.toLocaleString(undefined,{maximumFractionDigits:2});
  if(n>=1) return "$"+n.toFixed(4);
  if(n>=0.01) return "$"+n.toFixed(5);
  return "$"+n.toPrecision(3);
}
function fmtPct(v){
  var n=num(v); if(n===null) return "NOT READ";
  return (n>=0?"+":"")+n.toFixed(1)+"%";
}

function parsePools(json, chain){
  var inc = {};
  (json.included||[]).forEach(function(i){ inc[i.id]=i.attributes||{}; });
  var seen = {}, out = [];
  (json.data||[]).forEach(function(p){
    var a = p.attributes||{};
    var rel = (p.relationships&&p.relationships.base_token&&p.relationships.base_token.data)||{};
    var tok = inc[rel.id]||{};
    var addr = tok.address || (rel.id?rel.id.split("_").slice(1).join("_"):null);
    if(!addr || seen[addr.toLowerCase()]) return;
    seen[addr.toLowerCase()] = 1;
    out.push({
      chain: chain || state.chain,
      address: addr,
      symbol: tok.symbol || (a.name||"").split("/")[0].trim() || "TOKEN",
      name: tok.name || tok.symbol || "Token",
      image: tok.image_url || null,
      price: a.base_token_price_usd,
      change24: a.price_change_percentage && a.price_change_percentage.h24,
      change1: a.price_change_percentage && a.price_change_percentage.h1,
      volume24: a.volume_usd && a.volume_usd.h24,
      liquidity: a.reserve_in_usd,
      fdv: a.fdv_usd,
      mcap: a.market_cap_usd,
      pool: a.address, poolName: a.name
    });
  });
  return out;
}

function fetchJson(url, attempt){
  var ctl = (typeof AbortController!=="undefined") ? new AbortController() : null;
  var timer = ctl ? setTimeout(function(){ctl.abort();},12000) : null;
  return fetch(url,{headers:{"Accept":"application/json"},signal:ctl?ctl.signal:undefined}).then(function(r){
    if(timer)clearTimeout(timer);
    if(!r.ok){
      if((r.status===429||r.status>=500) && !attempt){
        return new Promise(function(res){setTimeout(res,1800);}).then(function(){return fetchJson(url,1);});
      }
      throw new Error("HTTP "+r.status);
    }
    return r.json();
  }).catch(function(e){ if(timer)clearTimeout(timer); throw e; });
}
function saveCache(){ try{ localStorage.setItem("tsMktCacheV1", JSON.stringify(state.cache)); }catch(e){} }
function loadCache(){ try{ var raw=localStorage.getItem("tsMktCacheV1"); if(raw) state.cache=JSON.parse(raw)||{}; }catch(e){} }

function load(){
  if(state.mode === "mix"){ loadMix(); return; }
  var chain = state.mode === "solana" ? SOLANA : state.chain, query = state.query.trim();
  var key = chain.net + "|" + query.toLowerCase();
  var hit = state.cache[key];
  if(hit && Date.now()-hit.at < 60000){ state.tokens = hit.tokens; render(); return; }
  if(hit && hit.tokens && hit.tokens.length){ state.tokens = hit.tokens; }
  state.loading = true; render();
  var url = query
    ? GT+"/search/pools?query="+encodeURIComponent(query)+"&network="+chain.net+"&page=1&include=base_token"
    : GT+"/networks/"+chain.net+"/trending_pools?page=1&include=base_token";
  fetchJson(url).then(function(json){
    if((state.mode==="solana" ? SOLANA : state.chain)!==chain || state.query.trim()!==query) return;
    state.tokens = parsePools(json, chain);
    state.cache[key] = {at: Date.now(), tokens: state.tokens}; saveCache();
    state.loading = false; render();
  }).catch(function(){
    if((state.mode==="solana" ? SOLANA : state.chain)!==chain) return;
    state.loading = false;
    if(!state.tokens.length) render(true); else render();
  });
}

/* Mix: Solana + all 17 EVM trending feeds folded into one feed.
   Round-robin by per-chain rank (volume order inside each round) so
   every chain is represented, not drowned by Ethereum/Solana volume. */
function loadMix(){
  var query = state.query.trim().toLowerCase();
  var key = "mix|";
  var hit = state.cache[key];
  function apply(all){
    var toks = all;
    if(query) toks = toks.filter(function(t){
      return (t.symbol+" "+t.name+" "+t.address+" "+t.chain.name).toLowerCase().indexOf(query) >= 0;
    });
    state.tokens = toks; state.loading = false; render();
  }
  if(hit && Date.now()-hit.at < 60000){ apply(hit.tokens); return; }
  if(hit && hit.tokens && hit.tokens.length){ state.tokens = hit.tokens; }
  state.loading = true; render();
  var allChains = [SOLANA].concat(CHAINS);
  var lists = [];
  function batch(i){
    if(i >= allChains.length) return Promise.resolve(lists);
    return Promise.all(allChains.slice(i, i+6).map(function(c){ return job(c); }))
      .then(function(part){ lists = lists.concat(part); return batch(i+6); });
  }
  function job(c){
    var ck = c.net + "|";
    var ch = state.cache[ck];
    if(ch && Date.now()-ch.at < 60000) return Promise.resolve(ch.tokens);
    return fetchJson(GT+"/networks/"+c.net+"/trending_pools?page=1&include=base_token")
      .then(function(json){
        var toks = parsePools(json, c);
        state.cache[ck] = {at: Date.now(), tokens: toks}; saveCache();
        return toks;
      }).catch(function(){ return []; });
  }
  batch(0).then(function(lists){
    if(state.mode !== "mix") return;
    var mixed = [], maxLen = 0;
    lists.forEach(function(l){ if(l.length > maxLen) maxLen = l.length; });
    for(var rank = 0; rank < Math.min(maxLen, 4); rank++){
      var round = [];
      lists.forEach(function(l){ if(l[rank]) round.push(l[rank]); });
      round.sort(function(a,b){ return (num(b.volume24)||0) - (num(a.volume24)||0); });
      mixed = mixed.concat(round);
    }
    state.cache[key] = {at: Date.now(), tokens: mixed}; saveCache();
    apply(mixed);
  });
}

function trade(side, t){
  if(t && (t.chain||state.chain).net !== "solana" && state.detail !== t){
    state.detail = t; render();
    var d0=document.getElementById("evmDetailChart"); if(d0) d0.scrollIntoView({behavior:"smooth",block:"center"});
    return;
  }
  if(!t) return;
  var c = t.chain || state.chain;
  if(c.net === "solana"){
    if(typeof window.openReport === "function"){
      window.openReport(t.address, null);
      setTimeout(function(){
        var b = document.getElementById(side === "buy" ? "reportBuyBtn" : "reportSellBtn");
        if(b) b.scrollIntoView({behavior:"smooth",block:"center"});
      }, 700);
    }
    return;
  }
  if(window.TrenchSwapEVM && window.TrenchSwapEVM.openTrade){
    window.TrenchSwapEVM.openTrade(c.id, t.address, side, t.symbol);
  }
}

function rowHtml(t, i){
  var ch = num(t.change24);
  var chColor = ch===null ? "var(--muted)" : (ch>=0 ? "#4ADE80" : "#F87171");
  var img = t.image
    ? '<img src="'+esc(t.image)+'" alt="" loading="lazy" style="width:38px;height:38px;border-radius:50%;object-fit:cover;background:#1b1030">'
    : '<span style="width:38px;height:38px;border-radius:50%;background:#2A1B42;display:inline-flex;align-items:center;justify-content:center;font-weight:800">'+esc((t.symbol||"?").slice(0,1))+'</span>';
  return '<div class="evm-mkt-row" data-i="'+i+'" style="display:flex;align-items:center;gap:10px;padding:10px 4px;border-bottom:1px solid var(--line);cursor:pointer">'
    + img
    + '<div style="flex:1;min-width:0"><div style="font-weight:800;white-space:nowrap;overflow:hidden;text-overflow:ellipsis">'+esc(t.symbol)
    + ' <span style="background:rgba(124,58,237,.25);color:#D8CCF5;border-radius:999px;padding:1px 7px;font-size:10px;font-weight:800;vertical-align:middle">'+esc((t.chain||state.chain).name)+'</span>'
    + ' <span style="color:var(--muted);font-weight:600;font-size:12px">'+esc(t.name)+'</span></div>'
    + '<div class="fee">Vol '+fmtUsd(t.volume24)+' · Liq '+fmtUsd(t.liquidity)+'</div></div>'
    + '<div style="text-align:right"><div style="font-weight:800">'+fmtPrice(t.price)+'</div>'
    + '<div style="font-size:12px;font-weight:700;color:'+chColor+'">'+fmtPct(t.change24)+' 24h</div></div>'
    + '<div style="display:flex;flex-direction:column;gap:4px">'
    + '<button type="button" class="evm-buy" data-i="'+i+'" style="background:rgba(74,222,128,.10);color:#86EFAC;border:1px solid rgba(74,222,128,.35);border-radius:9px;padding:6px 14px;font-weight:800;cursor:pointer">BUY</button>'
    + '<button type="button" class="evm-sell" data-i="'+i+'" style="background:rgba(248,113,113,.08);color:#FCA5A5;border:1px solid rgba(248,113,113,.32);border-radius:9px;padding:6px 14px;font-weight:800;cursor:pointer">SELL</button>'
    + '</div></div>';
}

function detailHtml(t){
  var ch = num(t.change24);
  var chColor = ch===null ? "var(--muted)" : (ch>=0 ? "#4ADE80" : "#F87171");
  return '<div style="border:1px solid var(--line);border-radius:14px;padding:12px;margin-top:10px;background:rgba(124,58,237,.08)">'
    + '<div class="row" style="justify-content:space-between"><b style="font-size:17px">'+esc(t.symbol)+' on '+esc((t.chain||state.chain).name)+'</b>'
    + '<button type="button" id="evmDetailClose" class="btn small ghost" style="width:auto">Close</button></div>'
    + '<div class="fee">'+esc(t.name)+' · '+esc(t.poolName||"")+'</div>'
    + '<canvas id="evmDetailChart" width="640" height="260" style="width:100%;height:180px;background:#120826;border:1px solid var(--line);border-radius:12px;margin-top:10px"></canvas>'
    + '<div class="fee" id="evmDetailChartNote">Loading live chart…</div>'
    + '<div class="kv"><span>Price</span><b>'+fmtPrice(t.price)+'</b></div>'
    + '<div class="kv"><span>24h change</span><b style="color:'+chColor+'">'+fmtPct(t.change24)+'</b></div>'
    + '<div class="kv"><span>1h change</span><b>'+fmtPct(t.change1)+'</b></div>'
    + '<div class="kv"><span>24h volume</span><b>'+fmtUsd(t.volume24)+'</b></div>'
    + '<div class="kv"><span>Liquidity</span><b>'+fmtUsd(t.liquidity)+'</b></div>'
    + '<div class="kv"><span>Market cap</span><b>'+fmtUsd(t.mcap)+'</b></div>'
    + '<div class="kv"><span>FDV</span><b>'+fmtUsd(t.fdv)+'</b></div>'
    + '<div class="fee" style="word-break:break-all;margin-top:6px">Contract: '+esc(t.address)+'</div>'
    + '<div style="display:flex;gap:8px;margin-top:10px">'
    + '<button type="button" id="evmDetailBuy" style="flex:1;background:rgba(74,222,128,.10);color:#86EFAC;border:1px solid rgba(74,222,128,.35);border-radius:12px;padding:13px;font-weight:800;cursor:pointer">BUY '+esc(t.symbol)+'</button>'
    + '<button type="button" id="evmDetailSell" style="flex:1;background:rgba(248,113,113,.08);color:#FCA5A5;border:1px solid rgba(248,113,113,.32);border-radius:12px;padding:13px;font-weight:800;cursor:pointer">SELL '+esc(t.symbol)+'</button>'
    + '</div></div>';
}

function modeLabel(){
  if(state.mode === "solana") return "Solana";
  if(state.mode === "mix") return "Mix — Solana + 17 EVM chains";
  return state.chain.name;
}

function loadDetailChart(t){
  var cv=document.getElementById("evmDetailChart"), note=document.getElementById("evmDetailChartNote");
  if(!cv||!t||!t.pool){ if(note)note.textContent="Chart: NOT READ — no pool address."; return; }
  var net=(t.chain||state.chain).net;
  fetchJson(GT+"/networks/"+net+"/pools/"+encodeURIComponent(t.pool)+"/ohlcv/minute?aggregate=15&limit=96").then(function(j){
    var rows=(j&&j.data&&j.data.attributes&&j.data.attributes.ohlcv_list)||[];
    var pts=rows.map(function(r){return num(r[4]);}).filter(function(v){return v!==null&&v>0;}).reverse();
    if(pts.length<2){ if(note)note.textContent="Chart: NOT READ — GeckoTerminal returned no candles for this pool yet."; return; }
    var ctx=cv.getContext("2d"), W=cv.width,H=cv.height,pad=18;
    var mn=Math.min.apply(null,pts),mx=Math.max.apply(null,pts); if(mx===mn){mx=mn*1.01+1e-12;}
    ctx.clearRect(0,0,W,H); ctx.strokeStyle="rgba(167,139,250,.25)"; ctx.lineWidth=1;
    for(var g=1;g<4;g++){ctx.beginPath();ctx.moveTo(pad,H*g/4);ctx.lineTo(W-pad,H*g/4);ctx.stroke();}
    ctx.beginPath();
    pts.forEach(function(v,i){var x=pad+(W-2*pad)*i/(pts.length-1),y=H-pad-(H-2*pad)*(v-mn)/(mx-mn); i?ctx.lineTo(x,y):ctx.moveTo(x,y);});
    ctx.strokeStyle=pts[pts.length-1]>=pts[0]?"#4ADE80":"#F87171"; ctx.lineWidth=3; ctx.stroke();
    ctx.lineTo(W-pad,H-pad);ctx.lineTo(pad,H-pad);ctx.closePath();
    ctx.fillStyle=pts[pts.length-1]>=pts[0]?"rgba(74,222,128,.15)":"rgba(248,113,113,.15)";ctx.fill();
    if(note)note.textContent="Live chart · GeckoTerminal 15m candles · "+pts.length+" points · low "+fmtPrice(mn)+" · high "+fmtPrice(mx);
  }).catch(function(){ if(note)note.textContent="Chart: NOT READ — GeckoTerminal did not answer. Tap token again to retry."; });
}
function render(failed){
  var list = document.getElementById("evmMktList");
  var head = document.getElementById("evmMktHead");
  var card = document.getElementById("evmMarkets");
  var title = document.getElementById("evmMktTitle");
  document.querySelectorAll(".chain-mkt-pill").forEach(function(b){
    var m = b.dataset.mode;
    var on = (m === state.mode) && (m !== "evm" || Number(b.dataset.chain) === state.chain.id);
    b.style.background = on ? "linear-gradient(180deg,#8B5CF6,#6D28D9)" : "rgba(30,20,51,.55)";
    b.style.color = on ? "#fff" : "var(--muted,#9B8FB8)";
    b.style.borderColor = on ? "rgba(167,139,250,.8)" : "rgba(124,58,237,.28)";
    b.style.boxShadow = on ? "0 2px 10px rgba(124,58,237,.45)" : "none";
  });
  if(card) card.style.display = ""; var _sol=document.getElementById("solanaMarkets"); if(_sol) _sol.style.display = state.mode==="solana" ? "" : "none";
  if(title) title.textContent = state.mode === "mix" ? "Mix Market" : state.mode === "solana" ? "Solana Market" : state.chain.name + " Market";
  if(!list) return;
  if(head) head.textContent = (state.query ? "Search" : "Trending") + " — " + modeLabel()
    + (state.loading ? " — loading…" : " — " + state.tokens.length + " tokens live");
  if(state.loading && !state.tokens.length){ var sk=''; for(var i=0;i<6;i++) sk+='<div style="height:58px;border-bottom:1px solid var(--line);opacity:'+(0.5-i*0.06)+';display:flex;align-items:center;gap:10px"><span style="width:38px;height:38px;border-radius:50%;background:#2A1B42"></span><span style="flex:1;height:14px;border-radius:7px;background:#2A1B42"></span><span style="width:64px;height:14px;border-radius:7px;background:#2A1B42"></span></div>'; list.innerHTML='<p class="sub">Fetching live '+esc(modeLabel())+' tokens…</p>'+sk; return; }
  if(failed){ list.innerHTML = '<p class="sub">Feed NOT READ for '+esc(modeLabel())+' right now. Tap the chain again to retry.</p>'; return; }
  if(!state.tokens.length){ list.innerHTML = '<p class="sub">No tokens read for that search in '+esc(modeLabel())+'.</p>'; return; }
  list.innerHTML = state.tokens.map(rowHtml).join("")
    + (state.detail ? detailHtml(state.detail) : "");
  list.querySelectorAll(".evm-buy").forEach(function(b){
    b.addEventListener("click",function(ev){ ev.stopPropagation(); trade("buy", state.tokens[Number(b.dataset.i)]); });
  });
  list.querySelectorAll(".evm-sell").forEach(function(b){
    b.addEventListener("click",function(ev){ ev.stopPropagation(); trade("sell", state.tokens[Number(b.dataset.i)]); });
  });
  list.querySelectorAll(".evm-mkt-row").forEach(function(r){
    r.addEventListener("click",function(){
      var tok=state.tokens[Number(r.dataset.i)];
      if(tok && (tok.chain||state.chain).net==="solana" && typeof window.openReport==="function"){ window.openReport(tok.address,null); return; }
      state.detail = tok; render();
      var d = document.getElementById("evmDetailBuy");
      if(d) d.scrollIntoView({behavior:"smooth",block:"center"});
    });
  });
  var close = document.getElementById("evmDetailClose");
  if(close) close.addEventListener("click",function(){ state.detail=null; render(); });
  var db = document.getElementById("evmDetailBuy"), ds = document.getElementById("evmDetailSell");
  if(db) db.addEventListener("click",function(){ trade("buy", state.detail); });
  if(ds) ds.addEventListener("click",function(){ trade("sell", state.detail); });
  if(state.detail) loadDetailChart(state.detail);
}

function pillHtml(mode, chain, label){
  return '<button type="button" class="chain-mkt-pill" data-mode="'+mode+'"'
    + (chain ? ' data-chain="'+chain.id+'"' : '')
    + ' style="border:1px solid var(--line);background:var(--raised);color:var(--muted);'
    + 'border-radius:999px;padding:5px 9px;font-size:12px;line-height:1.2;font-weight:800;flex:0 0 auto;cursor:pointer;white-space:nowrap">'
    + esc(label)+'</button>';
}

/* Pull the selected market to the top, directly under the chain menu.
   Solana: Solana sections first, chain card hidden. Chain/Mix: that
   market card first, Solana markets below it. */
function applyOrder(scroll){
  var menu = document.getElementById("chainMarketMenu");
  var card = document.getElementById("evmMarkets");
  var sol = document.getElementById("solanaMarkets");
  if(!menu || !card || !sol) return;
  /* Header tab menu: chain tabs pinned at top of Market, selected
     market renders directly under it. No scroll jump on switch. */
  var market = document.getElementById("tab-market");
  if(market && market.firstChild !== menu) market.insertBefore(menu, market.firstChild);
  menu.after(card); card.after(sol);
  var hd=document.querySelector("header");
  menu.style.position="sticky"; menu.style.zIndex="21";
  menu.style.background="var(--bg)"; menu.style.paddingTop="8px";
  if(hd) menu.style.top=Math.round(hd.getBoundingClientRect().height)+"px";
  /* Uniform rendering: same market card, fields and order for
     Solana, Mix and every EVM chain. Solana-only feeds sit below
     the uniform card, never instead of it. */
  sol.style.display = state.mode==="solana" ? "" : "none";
  card.style.display = "";
  var track=document.getElementById("chainTrack");
  if(track && track.scrollWidth && track.scrollLeft < track.scrollWidth/6) track.scrollLeft = track.scrollWidth/3;
  var shown = card;
  shown.style.transition="opacity .18s ease"; shown.style.opacity="0.35";
  requestAnimationFrame(function(){requestAnimationFrame(function(){shown.style.opacity="1"})});
}

function selectMode(mode, chain, scroll){
  state.mode = mode;
  if(chain) state.chain = chain;
  state.detail = null;
  applyOrder(scroll);
  load();
}

function build(){
  var market = document.getElementById("tab-market");
  if(!market || document.getElementById("chainMarketMenu")) return;

  /* Chain menu — above the Solana markets. Solana first, then Mix,
     then every EVM chain. */
  var menu = document.createElement("div");
  menu.id = "chainMarketMenu";
  menu.style.marginTop = "12px";
  var pills = pillHtml("solana", null, "Solana")
    + pillHtml("mix", null, "Mix")
    + CHAINS.map(function(c){ return pillHtml("evm", c, c.name); }).join("");
  /* Triple set = wrap-around spin: scroll either way forever,
     Solana flows into Base and every chain, no dead end. */
  menu.innerHTML =
    '<div id="chainTrack" style="display:flex;gap:4px;overflow-x:auto;padding:2px 0 6px;-webkit-overflow-scrolling:touch;scrollbar-width:none;scroll-behavior:auto">'
    + pills + pills + pills + '</div>';

  /* Chain/Mix market card (hidden while Solana is selected). */
  var card = document.createElement("div");
  card.className = "section card";
  card.id = "evmMarkets";
  card.style.marginTop = "8px";
  card.innerHTML =
    '<div class="row" style="justify-content:space-between"><h2 style="margin:0;font-size:18px" id="evmMktTitle">Mix Market</h2>'
    + '<span class="live">● LIVE</span></div>'
    + '<p class="sub" style="margin-top:6px">Pick a chain above and its market renders right here. '
    + 'Mix folds Solana and all 17 EVM feeds into one feed. BUY / SELL on every row.</p>'
    + '<div class="row"><input type="text" id="evmMktSearch" class="grow" placeholder="Search this market — name, ticker, or contract…">'
    + '<button class="btn small" id="evmMktSearchBtn" style="width:auto" type="button">Search</button></div>'
    + '<div class="row" style="justify-content:space-between;margin-top:12px"><span class="lbl" id="evmMktHead">Trending</span>'
    + '<span class="stamp">GeckoTerminal live</span></div>'
    + '<div id="evmMktList"><p class="sub">Fetching live tokens…</p></div>';

  /* Wrap the existing Solana market sections so they move as one block.
     Everything from the feed jump tabs through the watchlist. */
  var sol = document.createElement("div");
  sol.id = "solanaMarkets";
  var jump = document.getElementById("marketJumpTabs");
  var watch = document.getElementById("mktWatchSection");
  if(jump && watch){
    var nodes = [], n = jump;
    while(n){ nodes.push(n); if(n === watch) break; n = n.nextSibling; }
    jump.before(menu);
    menu.after(sol);
    nodes.forEach(function(node){ sol.appendChild(node); });
    sol.after(card);
  } else {
    market.appendChild(menu);
    market.appendChild(sol);
    market.appendChild(card);
  }

  menu.querySelectorAll(".chain-mkt-pill").forEach(function(b){
    b.addEventListener("click",function(){
      var mode = b.dataset.mode;
      var chain = mode === "evm"
        ? CHAINS.filter(function(c){return c.id===Number(b.dataset.chain);})[0]
        : null;
      selectMode(mode, chain, false);
    });
  });
  var track=document.getElementById("chainTrack");
  if(track){
    var setW=function(){return track.scrollWidth/3};
    requestAnimationFrame(function(){track.scrollLeft=setW()});
    var wrapping=false;
    track.addEventListener("scroll",function(){
      if(wrapping)return; var w=setW(); if(!w)return;
      if(track.scrollLeft < w*0.5){wrapping=true;track.scrollLeft+=w;requestAnimationFrame(function(){wrapping=false})}
      else if(track.scrollLeft > w*1.5){wrapping=true;track.scrollLeft-=w;requestAnimationFrame(function(){wrapping=false})}
    },{passive:true});
  }
  var input = document.getElementById("evmMktSearch");
  var timer = null;
  function doSearch(){ state.query = input.value; state.detail = null; load(); }
  document.getElementById("evmMktSearchBtn").addEventListener("click", doSearch);
  input.addEventListener("keydown",function(e){ if(e.key==="Enter") doSearch(); });
  input.addEventListener("input",function(){
    clearTimeout(timer);
    timer = setTimeout(doSearch, 600);
  });
  window.tsMarketTabsFirst=function(){applyOrder(false)};
  loadCache();
  applyOrder(false);
  load();
  /* Refresh the open chain/Mix market every 60s while Market tab is open. */
  setInterval(function(){
    if(market.classList.contains("active") && !state.query){
      if(state.mode === "mix") delete state.cache["mix|"];
      else delete state.cache[(state.mode==="solana" ? "solana" : state.chain.net)+"|"];
      load();
    }
  }, 60000);
}

if(document.readyState==="loading") document.addEventListener("DOMContentLoaded",build);
else build();
})();
