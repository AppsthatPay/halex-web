/* HALEX in-app AI layer v1.0.0 — invisible. No DOM nodes rendered, no styles,
   no layout change. Loaded inside TrenchSwap / HALEX-M existing pages after
   ../ai/agent.js. Gives browser AIs structured actions in the app itself:
   window.HalexAI.{searchTokens,getToken,getChart,getRisk,getQuote,
   paperTrade,buildStrategy,proposeTrade} + data-ai-action hooks on existing
   controls + postMessage tool bridge + WebMCP registration when available.
   Signing/execute/mint/transfer remain user-only (agent.js denies). */
(function () {
  "use strict";
  if (window.__halexInAppAI) return; window.__halexInAppAI = true;
  var BASE = "https://appsthatpay.github.io/halex-web";
  var app = /\/halex-m\//.test(location.pathname) ? "halex-m"
          : /\/trenchswap\//.test(location.pathname) ? "trenchswap" : "halex";
  var manifest = BASE + (app === "halex" ? "/ai/manifest.json" : "/" + app + "/ai/manifest.json");

  document.documentElement.setAttribute("data-ai-app", app);
  document.documentElement.setAttribute("data-ai-manifest", manifest);
  document.documentElement.setAttribute("data-ai-signing", "user-only");

  function meta(name, content) {
    if (document.querySelector('meta[name="' + name + '"]')) return;
    var m = document.createElement("meta"); m.name = name; m.content = content;
    document.head.appendChild(m);
  }
  meta("ai:manifest", manifest);
  meta("ai:tools", BASE + "/ai/mcp-tools.json");
  meta("ai:permissions", "read,paper,propose; sign=user-only");
  if (!document.querySelector('link[rel="ai-manifest"]')) {
    var l = document.createElement("link");
    l.rel = "ai-manifest"; l.type = "application/json"; l.href = manifest;
    document.head.appendChild(l);
  }

  /* Annotate EXISTING controls only — attributes, never appearance. */
  var RULES = [
    [/^\s*buy\b/i, "propose_buy"], [/^\s*sell\b/i, "propose_sell"],
    [/watchlist/i, "watchlist"], [/share/i, "share"],
    [/mint|launch/i, "mint_prepare"], [/swap/i, "swap"],
    [/search/i, "search_tokens"], [/chart|trenchart/i, "get_chart"],
    [/biopsy|risk|report/i, "get_risk"]
  ];
  function annotate(root) {
    var els = (root || document).querySelectorAll(
      "button,a,[role=button],input[type=search],input[placeholder*='earch']");
    els.forEach(function (el) {
      if (el.hasAttribute("data-ai-action")) return;
      var label = (el.getAttribute("aria-label") || el.textContent ||
                   el.placeholder || "").trim().slice(0, 60);
      for (var i = 0; i < RULES.length; i++) {
        if (RULES[i][0].test(label)) {
          el.setAttribute("data-ai-action", RULES[i][1]);
          if (!el.getAttribute("aria-label") && label) el.setAttribute("aria-label", label);
          break;
        }
      }
    });
  }
  function ready() {
    annotate(document);
    var pending = false;
    new MutationObserver(function () {
      if (pending) return; pending = true;
      setTimeout(function () { pending = false; annotate(document); }, 800);
    }).observe(document.body, { childList: true, subtree: true });
  }
  if (document.readyState === "loading")
    document.addEventListener("DOMContentLoaded", ready); else ready();

  /* Tool bridge: an AI in the browser (same page or opener frame) calls
     postMessage({halex_ai:1,id,tool,args}); reply {halex_ai:1,id,ok,result}.
     Allowlist only; sign/execute/mint/transfer are not bridged. */
  var TOOLS = ["searchTokens","getToken","getChart","getRisk","getQuote",
               "paperTrade","buildStrategy","proposeTrade","paperState","getAuditLog"];
  window.addEventListener("message", function (ev) {
    var d = ev.data;
    if (!d || d.halex_ai !== 1 || TOOLS.indexOf(d.tool) < 0) return;
    /* fail closed: bridge is same-origin only; cross-origin frames get nothing */
    if (ev.origin !== location.origin) return;
    var now = Date.now();
    window.__halexBridgeCalls = (window.__halexBridgeCalls || []).filter(function (x) { return now - x < 60000; });
    if (window.__halexBridgeCalls.length >= 30) return; /* rate limit: silent drop */
    window.__halexBridgeCalls.push(now);
    /* sanitize args: no proto pollution, cap strings, numbers finite */
    var clean = {};
    Object.keys(d.args || {}).slice(0, 12).forEach(function (k) {
      if (k === "__proto__" || k === "constructor" || k === "prototype") return;
      var v = d.args[k];
      if (typeof v === "string") clean[k] = v.slice(0, 200);
      else if (typeof v === "number" && isFinite(v)) clean[k] = v;
      else if (typeof v === "boolean") clean[k] = v;
    });
    d = { halex_ai: 1, id: d.id, tool: d.tool, args: clean };
    var reply = function (ok, payload) {
      var msg = { halex_ai: 1, id: d.id, ok: ok };
      msg[ok ? "result" : "error"] = payload;
      (ev.source || window).postMessage(msg, location.origin);
    };
    try {
      Promise.resolve(window.HalexAI[d.tool](d.args || {}))
        .then(function (r) { reply(true, r); })
        .catch(function (e) { reply(false, String(e && e.message || e)); });
    } catch (e) { reply(false, String(e && e.message || e)); }
  });

  /* WebMCP (draft) registration when the browser supports it. */
  try {
    if (navigator.modelContext && navigator.modelContext.provideContext) {
      navigator.modelContext.provideContext({ tools: TOOLS.map(function (t) {
        return { name: t, description: app + " in-app AI tool (read/paper/propose; signing user-only)",
                 inputSchema: { type: "object" },
                 execute: function (args) { return window.HalexAI[t](args || {}); } };
      })});
    }
  } catch (e) { /* optional */ }

  if (window.HalexAI) {
    window.HalexAI.app = app;
    window.HalexAI.inApp = true;
    window.HalexAI.tools = TOOLS.slice();
    window.HalexAI.manifestUrl = manifest;
  }
  window.dispatchEvent(new CustomEvent("halex-ai-ready",
    { detail: { app: app, manifest: manifest, tools: TOOLS } }));
})();
