/* HALEX AI Agent Interface v1.0.0 — TrenchSwap + HALEX-M
   AI-friendly browser SDK. Read + paper + propose only.
   Signing is USER-ONLY: this SDK holds no keys, never requests seeds,
   and cannot execute a trade. A human confirms and signs in the app. */
(function (global) {
  "use strict";
  var VERSION = "1.0.0";
  var BASE = "https://appsthatpay.github.io/halex-web";
  var SOL = "So11111111111111111111111111111111111111112";
  var HOUSE = [
    { symbol: "TRSW", name: "TrenchSwap", mint: "3xCdFjWhtM7jxGFNTmwir1E9mAiEdbQhxtcwghkmpump", verified: true, house: true },
    { symbol: "FIRE", name: "Fire Button", mint: "4xy5prE3gJjgLtA6VPMzSpKQND3mk2GtruBxxfrgpump", verified: true, house: true },
    { symbol: "ZINIUM", name: "ZINIUM⁵", mint: "344NGXNcQcprPySyWz2LnXpnc3bq8urgUvE3atLBpump", verified: true, house: true }
  ];
  var PERMISSIONS = {
    read: "allowed",            // search, token, chart, risk, quote
    paper_trade: "allowed",     // local simulated ledger only
    propose_trade: "human_confirm", // returns unsigned intent + deep link
    sign: "user_only_denied",
    execute: "user_only_denied",
    mint: "user_only_denied",
    transfer: "user_only_denied"
  };

  /* ---------- audit log (local, exportable) ---------- */
  function audit(action, detail) {
    try {
      var k = "halex_ai_audit", log = JSON.parse(localStorage.getItem(k) || "[]");
      log.push({ ts: new Date().toISOString(), action: action, detail: detail || {} });
      localStorage.setItem(k, JSON.stringify(log.slice(-200)));
    } catch (e) { /* storage unavailable: audit is best-effort in browser */ }
  }
  function getAuditLog() {
    try { return JSON.parse(localStorage.getItem("halex_ai_audit") || "[]"); }
    catch (e) { return []; }
  }

  function jget(url) {
    return fetch(url, { headers: { accept: "application/json" }, signal: (typeof AbortSignal !== "undefined" && AbortSignal.timeout) ? AbortSignal.timeout(10000) : undefined }).then(function (r) {
      if (!r.ok) throw new Error("HTTP " + r.status + " " + url.split("?")[0]);
      return r.json();
    });
  }
  function houseOf(mint) { return HOUSE.filter(function (h) { return h.mint === mint; })[0] || null; }
  function stamp(source) { return { source: source, fetched_at: new Date().toISOString(), sdk: VERSION }; }
  /* security: fail-closed input validation + rate limit (pen-test hardening) */
  var MINT_RE = /^[1-9A-HJ-NP-Za-km-z]{32,44}$/;
  function validMint(m) { if (!MINT_RE.test(String(m || ""))) throw new Error("INVALID_MINT"); return String(m); }
  var _calls = [];
  function rateLimit() {
    var now = Date.now(); _calls = _calls.filter(function (t) { return now - t < 60000; });
    if (_calls.length >= 60) throw new Error("RATE_LIMITED: max 60 AI tool calls/minute");
    _calls.push(now);
  }

  /* ---------- read tools ---------- */
  function searchTokens(query) {
    rateLimit(); query = String(query || "").slice(0, 100);
    audit("search_tokens", { query: query });
    var q = String(query || "").trim(), ql = q.toLowerCase();
    var house = HOUSE.filter(function (h) {
      return h.symbol.toLowerCase() === ql || h.name.toLowerCase().indexOf(ql) >= 0 || h.mint === q;
    }).map(function (h) { return Object.assign({}, h, { chain: "solana", match: "house_verified" }); });
    if (/^[1-9A-HJ-NP-Za-km-z]{32,44}$/.test(q)) {
      return getToken(q).then(function (t) { return { results: [t], meta: stamp("exact_mint") }; });
    }
    return jget("https://api.dexscreener.com/latest/dex/search?q=" + encodeURIComponent(q))
      .then(function (d) {
        var pairs = (d.pairs || []).filter(function (p) { return p.chainId === "solana"; });
        var seen = {}, out = house.slice();
        house.forEach(function (h) { seen[h.mint] = 1; });
        pairs.sort(function (a, b) {
          var ea = a.baseToken.symbol.toLowerCase() === ql ? 0 : 1;
          var eb = b.baseToken.symbol.toLowerCase() === ql ? 0 : 1;
          if (ea !== eb) return ea - eb;
          return ((b.liquidity || {}).usd || 0) - ((a.liquidity || {}).usd || 0);
        }).forEach(function (p) {
          if (seen[p.baseToken.address]) return; seen[p.baseToken.address] = 1;
          out.push({
            symbol: p.baseToken.symbol, name: p.baseToken.name, mint: p.baseToken.address,
            chain: "solana", price_usd: p.priceUsd ? +p.priceUsd : null,
            liquidity_usd: (p.liquidity || {}).usd || null,
            volume_24h_usd: (p.volume || {}).h24 || null,
            market_cap_usd: p.marketCap || p.fdv || null, pair: p.pairAddress, dex: p.dexId,
            verified: false,
            copycat_warning: house.length && p.baseToken.symbol.toUpperCase() === house[0].symbol
              ? "Same symbol as a verified house token but different mint. Treat as copycat." : null
          });
        });
        return { results: out.slice(0, 20), meta: stamp("dexscreener+house_registry") };
      })
      .catch(function (e) { return { results: house, meta: stamp("house_registry_only"), error: String(e) }; });
  }

  function getToken(mint) {
    rateLimit(); mint = validMint(mint);
    audit("get_token", { mint: mint });
    var house = houseOf(mint);
    return jget("https://api.dexscreener.com/latest/dex/tokens/" + encodeURIComponent(mint))
      .then(function (d) {
        var pairs = (d.pairs || []).filter(function (p) { return p.chainId === "solana"; });
        if (!pairs.length) throw new Error("no_dexscreener_pair");
        pairs.sort(function (a, b) { return ((b.liquidity || {}).usd || 0) - ((a.liquidity || {}).usd || 0); });
        var p = pairs[0];
        return {
          symbol: house ? house.symbol : p.baseToken.symbol,
          name: house ? house.name : p.baseToken.name, mint: mint, chain: "solana",
          verified: !!house, house: !!house,
          price_usd: p.priceUsd ? +p.priceUsd : null,
          price_change_24h_pct: (p.priceChange || {}).h24 != null ? p.priceChange.h24 : null,
          liquidity_usd: (p.liquidity || {}).usd || null,
          volume_24h_usd: (p.volume || {}).h24 || null,
          market_cap_usd: p.marketCap || p.fdv || null,
          pair: p.pairAddress, dex: p.dexId, pair_created_at: p.pairCreatedAt || null,
          trade_url: BASE + "/trenchswap/?token=" + mint, meta: stamp("dexscreener")
        };
      })
      .catch(function () {
        /* DexScreener misses some Pump.fun pools (incl. house tokens).
           GeckoTerminal fallback keeps identity + price honest. */
        return jget("https://api.geckoterminal.com/api/v2/networks/solana/tokens/" + encodeURIComponent(mint) + "/pools")
          .then(function (d) {
            var pools = d.data || [];
            if (!pools.length) throw new Error("NOT_READ: no pool found for " + mint);
            pools.sort(function (a, b) {
              return (+b.attributes.reserve_in_usd || 0) - (+a.attributes.reserve_in_usd || 0);
            });
            var a = pools[0].attributes;
            return {
              symbol: house ? house.symbol : null, name: house ? house.name : null,
              mint: mint, chain: "solana", verified: !!house, house: !!house,
              price_usd: a.base_token_price_usd ? +a.base_token_price_usd : null,
              price_change_24h_pct: null,
              liquidity_usd: a.reserve_in_usd ? +a.reserve_in_usd : null,
              volume_24h_usd: a.volume_usd && a.volume_usd.h24 ? +a.volume_usd.h24 : null,
              market_cap_usd: a.market_cap_usd ? +a.market_cap_usd : null,
              pair: a.address, dex: "pump.fun (via GeckoTerminal)",
              pair_created_at: a.pool_created_at || null,
              trade_url: BASE + "/trenchswap/?token=" + mint, meta: stamp("geckoterminal_fallback")
            };
          });
      });
  }

  var TF = { "1m": ["minute", 1], "5m": ["minute", 5], "15m": ["minute", 15],
             "1h": ["hour", 1], "4h": ["hour", 4], "1d": ["day", 1] };
  function getChart(mint, timeframe) {
    mint = validMint(mint);
    timeframe = TF[timeframe] ? timeframe : "5m";
    audit("get_chart", { mint: mint, timeframe: timeframe });
    return getToken(mint).then(function (t) {
      if (!t.pair) throw new Error("NOT_READ: no pair for chart");
      var tf = TF[timeframe];
      return jget("https://api.geckoterminal.com/api/v2/networks/solana/pools/" + encodeURIComponent(t.pair) +
                  "/ohlcv/" + tf[0] + "?aggregate=" + tf[1] + "&limit=100")
        .then(function (d) {
          var list = ((d.data || {}).attributes || {}).ohlcv_list || [];
          var candles = list.map(function (c) {
            return { t: c[0], o: c[1], h: c[2], l: c[3], c: c[4], v: c[5] };
          }).sort(function (a, b) { return a.t - b.t; });
          return { mint: mint, pair: t.pair, timeframe: timeframe, candles: candles,
                   candle_count: candles.length, meta: stamp("geckoterminal_ohlcv") };
        });
    });
  }

  function getRisk(mint) {
    mint = validMint(mint);
    audit("get_risk", { mint: mint });
    return getToken(mint).then(function (t) {
      var flags = [], score = 100;
      if (t.house) flags.push("Verified house token (exact mint match).");
      if (t.liquidity_usd == null) { score -= 40; flags.push("Liquidity NOT READ."); }
      else if (t.liquidity_usd < 1000) { score -= 35; flags.push("Very thin liquidity (<$1k): high slippage/exit risk."); }
      else if (t.liquidity_usd < 10000) { score -= 15; flags.push("Thin liquidity (<$10k)."); }
      if (t.volume_24h_usd != null && t.liquidity_usd && t.volume_24h_usd > t.liquidity_usd * 20) {
        score -= 10; flags.push("Volume >> liquidity: possible wash activity.");
      }
      if (t.market_cap_usd && t.liquidity_usd && t.liquidity_usd / t.market_cap_usd < 0.01) {
        score -= 15; flags.push("Liquidity under 1% of market cap.");
      }
      if (!t.house) flags.push("Not in verified registry: check mint address character-for-character (copycats reuse symbols).");
      score = Math.max(0, Math.min(100, score));
      return {
        mint: mint, symbol: t.symbol, score: score,
        verdict: score >= 75 ? "LOWER_RISK" : score >= 50 ? "CAUTION" : "HIGH_RISK",
        flags: flags, token: t,
        note: "Heuristic from public pool data only. Not a guarantee; mint/freeze authority and holder checks live in the TrenchSwap token report.",
        meta: stamp("halex_risk_heuristic_v1")
      };
    });
  }

  function getQuote(opts) {
    opts = opts || {};
    var inputMint = opts.inputMint || SOL, outputMint = opts.outputMint;
    var amount = opts.amountLamports || opts.amount;
    if (!outputMint || !amount) return Promise.reject(new Error("outputMint and amount (smallest units) required"));
    audit("get_quote", { inputMint: inputMint, outputMint: outputMint, amount: String(amount) });
    var url = "https://lite-api.jup.ag/swap/v1/quote?inputMint=" + inputMint +
      "&outputMint=" + outputMint + "&amount=" + amount +
      "&slippageBps=" + (opts.slippageBps || 100);
    return jget(url).then(function (q) {
      return {
        input_mint: q.inputMint, output_mint: q.outputMint,
        in_amount: q.inAmount, out_amount: q.outAmount,
        min_out_amount: q.otherAmountThreshold, slippage_bps: q.slippageBps,
        price_impact_pct: q.priceImpactPct != null ? +q.priceImpactPct : null,
        route: (q.routePlan || []).map(function (r) { return r.swapInfo && r.swapInfo.label; }),
        tradable: true, meta: stamp("jupiter_lite_quote")
      };
    }).catch(function (e) {
      return { input_mint: inputMint, output_mint: outputMint, tradable: false,
               error: String(e), note: "Quote refused/unavailable. Do not retry-sign; surface this to the human.",
               meta: stamp("jupiter_lite_quote") };
    });
  }

  /* ---------- paper trading lab (local only, no funds) ---------- */
  function paperState() {
    try { return JSON.parse(localStorage.getItem("halex_paper") || "null") ||
      { cash_sol: 10, positions: {}, history: [] }; }
    catch (e) { return { cash_sol: 10, positions: {}, history: [] }; }
  }
  function paperSave(s) { try { localStorage.setItem("halex_paper", JSON.stringify(s)); } catch (e) {} }
  function paperTrade(opts) {
    /* opts: {mint, side:'buy'|'sell', sol} priced from live pool price in SOL terms via quote */
    var s = paperState();
    audit("paper_trade", opts);
    if (opts.side === "buy") {
      if (opts.sol > s.cash_sol) return Promise.reject(new Error("paper: insufficient cash"));
      return getQuote({ outputMint: opts.mint, amount: Math.round(opts.sol * 1e9) }).then(function (q) {
        if (!q.tradable) throw new Error("paper: not tradable (" + q.error + ")");
        var qty = +q.out_amount / 1e6;
        var pos = s.positions[opts.mint] || { qty: 0, cost_sol: 0 };
        pos.qty += qty; pos.cost_sol += opts.sol; s.positions[opts.mint] = pos;
        s.cash_sol -= opts.sol;
        s.history.push({ ts: new Date().toISOString(), side: "buy", mint: opts.mint, sol: opts.sol, qty: qty });
        paperSave(s); return { ok: true, paper: s, quote: q };
      });
    }
    var pos2 = s.positions[opts.mint];
    if (!pos2 || !pos2.qty) return Promise.reject(new Error("paper: no position"));
    return getQuote({ inputMint: opts.mint, outputMint: SOL, amount: Math.round(pos2.qty * 1e6) })
      .then(function (q) {
        if (!q.tradable) throw new Error("paper: not tradable (" + q.error + ")");
        var proceeds = +q.out_amount / 1e9;
        s.cash_sol += proceeds;
        s.history.push({ ts: new Date().toISOString(), side: "sell", mint: opts.mint,
                         sol: proceeds, qty: pos2.qty, pnl_sol: proceeds - pos2.cost_sol });
        delete s.positions[opts.mint]; paperSave(s);
        return { ok: true, paper: s, quote: q, pnl_sol: proceeds - pos2.cost_sol };
      });
  }

  /* ---------- strategy builder / export ---------- */
  function buildStrategy(spec) {
    spec = spec || {};
    var strategy = {
      schema: "halex.strategy/1", name: spec.name || "Untitled strategy",
      created_at: new Date().toISOString(), mode: "paper",
      universe: spec.universe || HOUSE.map(function (h) { return h.mint; }),
      entry: spec.entry || { min_liquidity_usd: 1000, min_risk_score: 50, max_price_impact_pct: 2 },
      sizing: spec.sizing || { sol_per_trade: 0.05, max_open_positions: 3 },
      exit: spec.exit || { take_profit_pct: 25, stop_loss_pct: -15, max_hold_days: 7 },
      guardrails: { mayhem_tokens: "never", copycats: "exact_mint_only",
                    signing: "user_only", live_trading: "disabled_until_human_enables" }
    };
    audit("build_strategy", { name: strategy.name });
    return strategy;
  }

  /* ---------- propose (human confirms + signs in app) ---------- */
  function proposeTrade(opts) {
    audit("propose_trade", opts);
    return getQuote(opts).then(function (q) {
      return {
        schema: "halex.trade_intent/1", status: "UNSIGNED_HUMAN_CONFIRM_REQUIRED",
        quote: q,
        confirm_url: BASE + "/trenchswap/?token=" + (opts.outputMint === SOL ? opts.inputMint : opts.outputMint),
        instructions: "Open confirm_url. The human reviews the quote breakdown and signs with their own wallet. The AI must not sign, hold keys, or ask for a seed phrase."
      };
    });
  }
  function denied(action) {
    audit("denied", { action: action });
    return Promise.reject(new Error("PERMISSION_DENIED: " + action +
      " is user-only. AI may read, paper-trade, and propose unsigned intents."));
  }

  global.HalexAI = {
    version: VERSION, permissions: PERMISSIONS, houseTokens: HOUSE,
    searchTokens: searchTokens, getToken: getToken, getChart: getChart,
    getRisk: getRisk, getQuote: getQuote,
    paperTrade: paperTrade, paperState: paperState,
    buildStrategy: buildStrategy, proposeTrade: proposeTrade,
    sign: function () { return denied("sign"); },
    executeTrade: function () { return denied("execute"); },
    mint: function () { return denied("mint"); },
    transfer: function () { return denied("transfer"); },
    getAuditLog: getAuditLog,
    manifestUrl: BASE + "/ai/manifest.json",
    mcpToolsUrl: BASE + "/ai/mcp-tools.json",
    openApiUrl: BASE + "/ai/openapi.json"
  };
})(typeof window !== "undefined" ? window : globalThis);
