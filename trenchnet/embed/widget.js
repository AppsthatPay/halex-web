/*! TrenchNet News embed widget v1.0 — drop a live news block into any website or app.
    Usage:
      <div data-trenchnet-news data-count="6"></div>
      <script async src="https://appsthatpay.github.io/halex-web/trenchnet/embed/widget.js"></script>
    Options (data-* on the div, or opts in TrenchNetNews.render(el, opts)):
      count=6  theme=dark|light  layout=list|grid|ticker  images=1|0  summary=1|0
      title="TrenchNet News"  refresh=0 (minutes, 0=off)  feed=<custom feed.json URL>
    No key, no tracking, no cookies. Links open TrenchNet News articles. */
(function () {
  "use strict";
  var DEFAULT_FEED = "https://appsthatpay.github.io/halex-web/trenchnet/feed.json";
  var HOME = "https://appsthatpay.github.io/halex-web/trenchnet/";

  function esc(s) {
    return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c];
    });
  }
  function safeUrl(u) {
    try { var x = new URL(u, HOME); return /^https?:$/.test(x.protocol) ? x.href : HOME; }
    catch (e) { return HOME; }
  }
  function fmtDate(d) {
    if (!d) return "";
    var t = new Date(d + (d.length === 10 ? "T12:00:00" : ""));
    return isNaN(t) ? esc(d) : t.toLocaleDateString(undefined, { month: "short", day: "numeric", year: "numeric" });
  }

  var CSS = [
    ":host{display:block;font-family:Inter,system-ui,-apple-system,Segoe UI,Roboto,sans-serif}",
    "*{box-sizing:border-box}",
    ".tn{background:#05030c;background:linear-gradient(160deg,#05030c,#1c083a);color:#f4f1ff;border:1px solid #3b1d7a;border-radius:16px;padding:16px;overflow:hidden}",
    ".tn.light{background:#fff;color:#160b33;border-color:#ddd3ff}",
    ".hd{display:flex;align-items:center;gap:10px;margin-bottom:12px}",
    ".mark{flex:0 0 auto;width:34px;height:34px;border-radius:9px;background:linear-gradient(145deg,#8b5cf6,#1c083a);color:#fff;font-weight:900;font-size:20px;display:flex;align-items:center;justify-content:center;box-shadow:inset 0 1px 0 rgba(255,255,255,.45)}",
    ".hd b{font-size:17px;letter-spacing:.04em}.hd b span{color:#a78bfa}.light .hd b span{color:#6d28d9}",
    ".hd small{display:block;font-size:10px;letter-spacing:.18em;opacity:.75;font-weight:700}",
    ".live{margin-left:auto;font-size:10px;font-weight:800;letter-spacing:.14em;color:#c4b5fd;border:1px solid #5b21b6;padding:4px 8px;border-radius:999px}.light .live{color:#6d28d9}",
    ".list{display:grid;gap:10px}.grid{display:grid;gap:12px;grid-template-columns:repeat(auto-fill,minmax(210px,1fr))}",
    ".item{display:flex;gap:12px;text-decoration:none;color:inherit;background:rgba(255,255,255,.045);border:1px solid rgba(167,139,250,.25);border-radius:12px;padding:10px;transition:border-color .15s,transform .15s}",
    ".light .item{background:#faf8ff;border-color:#e4dcff}",
    ".item:hover{border-color:#8b5cf6;transform:translateY(-1px)}",
    ".grid .item{flex-direction:column}",
    ".item img{width:96px;height:64px;object-fit:cover;border-radius:8px;flex:0 0 auto;background:#1c083a}",
    ".grid .item img{width:100%;height:auto;aspect-ratio:16/9}",
    ".item h3{margin:0 0 4px;font-size:15px;line-height:1.3;font-weight:750}",
    ".item p{margin:0;font-size:13px;line-height:1.45;opacity:.82;display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden}",
    ".meta{font-size:11px;letter-spacing:.08em;text-transform:uppercase;color:#a78bfa;font-weight:700;margin-bottom:3px}.light .meta{color:#6d28d9}",
    ".ticker{display:flex;gap:28px;white-space:nowrap;overflow:hidden}",
    ".ticker a{color:inherit;text-decoration:none;font-weight:650;font-size:14px}.ticker a:hover{color:#a78bfa}",
    ".ft{margin-top:12px;font-size:12px}.ft a{color:#a78bfa;font-weight:700;text-decoration:none}.light .ft a{color:#6d28d9}",
    ".msg{font-size:14px;opacity:.85;padding:8px 2px}.msg a{color:#a78bfa}"
  ].join("");

  function renderItems(root, items, o) {
    var shown = items.slice(0, o.count);
    var body;
    if (o.layout === "ticker") {
      body = '<div class="ticker">' + shown.map(function (it) {
        return '<a href="' + esc(safeUrl(it.url)) + '" target="_blank" rel="noopener">' + esc(it.title) + "</a>";
      }).join("") + "</div>";
    } else {
      body = '<div class="' + (o.layout === "grid" ? "grid" : "list") + '">' + shown.map(function (it) {
        return '<a class="item" href="' + esc(safeUrl(it.url)) + '" target="_blank" rel="noopener">' +
          (o.images && it.image ? '<img loading="lazy" alt="" src="' + esc(safeUrl(it.image)) + '">' : "") +
          "<div>" + (it.date ? '<div class="meta">' + esc(fmtDate(it.date)) + "</div>" : "") +
          "<h3>" + esc(it.title) + "</h3>" +
          (o.summary && it.summary ? "<p>" + esc(it.summary) + "</p>" : "") + "</div></a>";
      }).join("") + "</div>";
    }
    root.innerHTML = "<style>" + CSS + '</style><section class="tn' + (o.theme === "light" ? " light" : "") +
      '" aria-label="TrenchNet News latest headlines"><div class="hd"><div class="mark">T</div><div><b>TRENCH<span>NET</span> NEWS</b>' +
      "<small>BREAKING CRYPTO · MARKETS · WORLD</small></div>" +
      '<span class="live">● LIVE</span></div>' + body +
      '<div class="ft">More at <a href="' + HOME + '" target="_blank" rel="noopener">TrenchNet News</a></div></section>';
  }

  function optsFrom(el, extra) {
    var d = (el && el.dataset) || {};
    var o = {
      count: parseInt(d.count || "6", 10),
      theme: d.theme || "dark",
      layout: d.layout || "list",
      images: d.images !== "0",
      summary: d.summary !== "0",
      refresh: parseInt(d.refresh || "0", 10),
      feed: d.feed || DEFAULT_FEED
    };
    if (extra) for (var k in extra) o[k] = extra[k];
    o.count = Math.max(1, Math.min(30, o.count || 6));
    if (["list", "grid", "ticker"].indexOf(o.layout) < 0) o.layout = "list";
    return o;
  }

  function render(el, extra) {
    if (!el) return Promise.reject(new Error("TrenchNetNews: no element"));
    var o = optsFrom(el, extra);
    var root = el.shadowRoot || el.attachShadow({ mode: "open" });
    root.innerHTML = "<style>" + CSS + '</style><section class="tn' + (o.theme === "light" ? " light" : "") +
      '"><div class="msg">Loading TrenchNet News…</div></section>';
    function load() {
      return fetch(o.feed, { credentials: "omit" }).then(function (r) {
        if (!r.ok) throw new Error("feed " + r.status);
        return r.json();
      }).then(function (data) {
        var items = (data && data.items) || [];
        if (!items.length) throw new Error("empty feed");
        renderItems(root, items, o);
        return items;
      }).catch(function () {
        root.innerHTML = "<style>" + CSS + '</style><section class="tn' + (o.theme === "light" ? " light" : "") +
          '"><div class="msg">Latest headlines at <a href="' + HOME + '" target="_blank" rel="noopener">TrenchNet News</a></div></section>';
        return [];
      });
    }
    var p = load();
    if (o.refresh > 0) setInterval(load, Math.max(1, o.refresh) * 60000);
    return p;
  }

  function init() {
    var els = document.querySelectorAll("[data-trenchnet-news]");
    for (var i = 0; i < els.length; i++) if (!els[i].dataset.tnDone) { els[i].dataset.tnDone = "1"; render(els[i]); }
  }
  window.TrenchNetNews = { render: render, init: init, version: "1.0.0", feed: DEFAULT_FEED };
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init); else init();
})();
