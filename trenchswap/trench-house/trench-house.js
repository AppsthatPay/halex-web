/* Trench House v63 - TrenchSwap's social side, as a self-contained module.
   Adapted from the stage-1 round-2 prototype (~/workspace/work/trench-house/).
   - All names live inside this IIFE; nothing here touches TrenchSwap's globals.
   - Data comes from trench-house/published.json (same origin, fetched once).
   - No inline script was added to index.html, so the CSP script hashes are
     untouched. This file is loaded with <script src="trench-house/trench-house.js" defer>.
   - Submissions send the exact review-lane JSON to the review inbox
     (FormSubmit AJAX relay, the same one the candidate's tsTrackPost uses
     for claims, rentals and referrals). Nothing is downloaded unless the
     send fails, and then only as a fallback. v64 (DESIGN.md).
   - v63 changes (see MODULE-RECORD.md): wallet-based profiles (form lives in
     the Wallet tab as #walletHouseProfile), wallet author picker, + compose
     button, persistent likes, flat comments, real share links with the
     author's referral code, algorithmic feed ordering, Refresh feed and
     People I follow buttons, 300 post ads from window.TS_BOOKED_300, the
     user-ads model removed, and a second avatar set (3D Trenchers).
   - v65: a third avatar set (avatars3): Torchie & Trenchy mascots
     (default) plus 20 Fire Tears.
   - v67 (Jeffrey 2026-11-30, from his phone screenshots): House Feed
     first, TrenchNet News under one News section after the feed, TrenchNet
     Updates after news; booked 300 ads at seeded-random slots in the feed;
     review success panel keeps only the inbox paragraph plus a Back to feed
     button (no duplicate line, no file name, no download); the review panel
     is transient, any tab switch or back press returns to the feed. */
(function () {
"use strict";
var AV_BASE = "trench-house/avatars/";
var AV_BASE2 = "trench-house/avatars2/";
var AV_BASE3 = "trench-house/avatars3/";
var AV_BASE4 = "trench-house/avatars4/";
var AV_BASE5 = "trench-house/avatars5/";
var AV_BASE6 = "trench-house/avatars6/";
var AVATARS6 = ["tough-01-purple","tough-02-cyan","tough-03-emerald","tough-04-ruby","tough-05-gold","tough-06-sapphire","tough-07-magenta","tough-08-obsidian","tough-09-teal","tough-10-violet","tough-f01-amethyst","tough-f02-crimson","tough-f03-ice","tough-f04-gold","tough-f05-emerald"];
/* Minor PFP customization (cosmetic only): avatar id may carry
   ~bg-<id>~ring-<id>~badge-<id>; plain ids render as before. */
var AV_BG={black:"#000",violet:"radial-gradient(circle at 50% 35%,#4c1d95,#000 72%)",ember:"radial-gradient(circle at 50% 35%,#7c2d12,#000 72%)",teal:"radial-gradient(circle at 50% 35%,#134e4a,#000 72%)",midnight:"radial-gradient(circle at 50% 35%,#1e3a8a,#000 72%)"};
var AV_RING={purple:"#a855f7",orange:"#f97316",cyan:"#22d3ee",gold:"#facc15",magenta:"#e879f9"};
var AV_BADGES={none:"",flame:'<svg viewBox="0 0 24 24"><path fill="#f97316" d="M12 2c1 4-4 6-4 10a4.5 4.5 0 0 0 9 0c0-2-1-3.5-2-5-.3 1.2-1 2-2 2.5C13.5 6.5 13 4 12 2z"/></svg>',bolt:'<svg viewBox="0 0 24 24"><path fill="#facc15" d="M13 2 4 14h6l-1 8 9-12h-6z"/></svg>',crown:'<svg viewBox="0 0 24 24"><path fill="#facc15" d="M3 18h18l-1.5-9L14 13l-2-7-2 7-5.5-4z"/></svg>',star:'<svg viewBox="0 0 24 24"><path fill="#e879f9" d="m12 2 3 7 7 .8-5.2 4.7L18.2 22 12 18.3 5.8 22l1.4-7.5L2 9.8 9 9z"/></svg>'};
var pickedCustom={bg:"black",ring:"purple",badge:"none"};
function thParseAvatar(v){ var p=String(v||"").split("~"),o={id:p[0],bg:"black",ring:"purple",badge:"none"}; p.slice(1).forEach(function(x){var kv=x.split("-"); if(kv[0]==="bg"&&AV_BG[kv[1]])o.bg=kv[1]; if(kv[0]==="ring"&&AV_RING[kv[1]])o.ring=kv[1]; if(kv[0]==="badge"&&AV_BADGES[kv[1]]!==undefined)o.badge=kv[1];}); return o; }
function thAvatarValue(){ return pickedAvatar+"~bg-"+pickedCustom.bg+"~ring-"+pickedCustom.ring+"~badge-"+pickedCustom.badge; }
var AVATARS5 = ["trench-01-purple","trench-02-cyan","trench-03-emerald","trench-04-ruby","trench-05-gold","trench-06-sapphire","trench-07-pink","trench-08-obsidian","trench-09-teal","trench-10-violet"];
var AVATARS4 = ["crystal-amethyst","crystal-emerald","crystal-ruby","crystal-sapphire","crystal-gold","crystal-teal","crystal-pink","crystal-obsidian","crystal-ember","crystal-cyan"];
var AVNAMES4 = {"crystal-amethyst":"Amethyst Hacker","crystal-emerald":"Emerald Skater","crystal-ruby":"Ruby Mohawk","crystal-sapphire":"Sapphire Gamer","crystal-gold":"Gold Queen","crystal-teal":"Teal Fox","crystal-pink":"Pink Skater","crystal-obsidian":"Obsidian Ninja","crystal-ember":"Ember Chef","crystal-cyan":"Cyan Robot"};
var AVATARS3 = ["torchie","trenchy-boy","trenchy-girl"];
var AVNAMES3 = {"torchie":"Torchie","trenchy-boy":"Trenchy Boy","trenchy-girl":"Trenchy Girl"};
var AVTEARS = ["tear-purple","tear-violet","tear-indigo","tear-magenta","tear-pink","tear-rose","tear-ember","tear-gold","tear-amber","tear-crimson","tear-teal","tear-cyan","tear-ice","tear-blue","tear-green","tear-lime","tear-mint","tear-silver","tear-copper","tear-void"];
var AVTEARNAMES = {"tear-purple":"Royal Purple Tear","tear-violet":"Violet Haze Tear","tear-indigo":"Deep Indigo Tear","tear-magenta":"Magenta Blaze Tear","tear-pink":"Bubblegum Pink Tear","tear-rose":"Rose Ember Tear","tear-ember":"Ember Orange Tear","tear-gold":"Molten Gold Tear","tear-amber":"Amber Flame Tear","tear-crimson":"Crimson Burn Tear","tear-teal":"Trench Teal Tear","tear-cyan":"Ice Cyan Tear","tear-ice":"Glacier Ice Tear","tear-blue":"Electric Blue Tear","tear-green":"Trench Green Tear","tear-lime":"Acid Lime Tear","tear-mint":"Mint Frost Tear","tear-silver":"Moon Silver Tear","tear-copper":"Copper Forge Tear","tear-void":"Void Night Tear"};
var DATA_URL = "trench-house/published.json";
var AVATARS = ["trencher","sniper","diver","miner","sentry","scout","sapper","medic","comms","chef","captain","grenadier","lookout","tunneler","skytrencher","signaler","quartermaster","engineer","nightwatch","standardbearer"];
var AVNAMES = {trencher:"The Trencher",sniper:"Sniper",diver:"Deep Diver",miner:"Miner",sentry:"Sentry",scout:"Scout",sapper:"Sapper",medic:"Medic",comms:"Comms Op",chef:"Field Chef",captain:"Captain",grenadier:"Grenadier",lookout:"Lookout",tunneler:"Tunneler",skytrencher:"Sky Trencher",signaler:"Signaler",quartermaster:"Quartermaster",engineer:"Engineer",nightwatch:"Night Watch",standardbearer:"Standard Bearer"};
var AVATARS2 = ["punk-trencher","devil","tiger","professor","card-player","gambler","businessman","cook","doctor","chef-3d","football-helmet","football-player","soccer-player","golfer","diamond-ape","rug-survivor","degen-knight","chart-wizard","whale-hunter","trench-bull"];
var AVNAMES2 = {"punk-trencher":"Punk Trencher",devil:"Devil",tiger:"Tiger",professor:"Professor","card-player":"Card Player",gambler:"Gambler",businessman:"Businessman",cook:"Cook",doctor:"Doctor","chef-3d":"Chef","football-helmet":"US Football Helmet","football-player":"Football Player","soccer-player":"Soccer Player",golfer:"Golfer","diamond-ape":"Diamond Hands Ape","rug-survivor":"Rug Survivor","degen-knight":"Degen Knight","chart-wizard":"Chart Wizard","whale-hunter":"Whale Hunter","trench-bull":"Trench Bull"};
var LIKES_KEY = "trenchswap.house.likes.v1";
var LIKES_TALLY_KEY = "trenchswap.house.likes.tally.v1";
var FOLLOWS_KEY = "trenchswap.house.follows.v1";
var PENDING_COMMENTS_KEY = "trenchswap.house.comments.pending.v1";
var DATA = null, loaded = false, loadFailed = false;
var lastView = "feed", pickedAvatar = "tough-01-purple", quotingId = null;
var mediaState = {kind:null, ok:true, info:"", files:[]};
var liked = {};
var follows = [];
var followsOn = false;
var openThreads = {};
var profileWallet = "";
var profileOrigin = "";
/* v64: intake endpoint. The same FormSubmit AJAX relay the candidate's
   tsTrackPost already uses for claims, rentals and referrals (CSP already
   allows formsubmit.co in connect-src). No secret lives in this file: the
   only identifier is the destination address, and FormSubmit issues a
   random-string alias after activation to replace it (DESIGN.md section 5).
   Attachments: multipart, 10 MB total per submission, emailed not stored. */
var TH_INTAKE_ENDPOINT = "https://formsubmit.co/ajax/sharpchefjeff@gmail.com";
var TH_INTAKE_MAX_ATTACH = 10*1024*1024;

function $(id){ return document.getElementById(id); }
function thEsc(s){ return (s||"").replace(/&/g,"&amp;").replace(/</g,"&lt;").replace(/>/g,"&gt;"); }
function thShort(w){ return w && w.length>14 ? w.slice(0,6)+"..."+w.slice(-4) : w; }
function thProf(w){ return (DATA.profiles||[]).filter(function(p){ return p.wallet===w; })[0]; }
function thById(id){ return (DATA.posts||[]).filter(function(x){ return x.id===id; })[0]; }
function thAvaImg(p,size){ var c=thParseAvatar(p.avatar), id=c.id; var base = AVATARS6.indexOf(id) >= 0 ? AV_BASE6 : (AVATARS5.indexOf(id) >= 0 ? AV_BASE5 : (AVATARS4.indexOf(id) >= 0 ? AV_BASE4 : ((AVATARS3.indexOf(id) >= 0 || AVTEARS.indexOf(id) >= 0) ? AV_BASE3 : (AVATARS2.indexOf(id) >= 0 ? AV_BASE2 : AV_BASE)))); var z=size||44; return '<span class="th-ava-wrap" style="width:'+z+'px;height:'+z+'px;background:'+AV_BG[c.bg]+';box-shadow:inset 0 0 0 2px '+AV_RING[c.ring]+'"><img src="'+base+id+'.svg" alt="" width="'+z+'" height="'+z+'">'+(AV_BADGES[c.badge]?'<span class="th-ava-badge">'+AV_BADGES[c.badge]+'</span>':'')+'</span>'; }
function thRelTs(ts){
  var now = DATA && DATA.generated_at ? new Date(DATA.generated_at) : new Date();
  var d = Math.max(0,(now - new Date(ts))/1000);
  if(d < 3600) return Math.max(1,Math.floor(d/60)) + "m";
  if(d < 86400) return Math.floor(d/3600) + "h";
  return new Date(ts).toLocaleDateString();
}
function thFmtN(n){ if(n==null) return "0"; if(n>=1000) return (Math.round(n/100)/10) + "k"; return ""+n; }
function thCopyText(t, btn){
  function done(){ if(btn){ var o = btn.textContent; btn.textContent = "Copied"; setTimeout(function(){ btn.textContent = o; },1400); } }
  if(navigator.clipboard && navigator.clipboard.writeText){ navigator.clipboard.writeText(t).then(done, done); }
  else { window.prompt("Copy this:", t); }
}
/* v63: referral code for a wallet, from the candidate's tsRefCodeFor. If the
   candidate does not expose it, compute nothing and leave the code out
   rather than inventing one. */
function thRefCode(wallet){
  try{
    if(typeof window.tsRefCodeFor === "function"){
      var c = window.tsRefCodeFor(wallet);
      if(c) return c;
    }
  }catch(e){}
  return null;
}
/* v63: wallets on this device, from the candidate's state.wallets. */
function thDeviceWallets(){
  try{
    var st = window.state;
    if(st && Array.isArray(st.wallets)) return st.wallets.filter(function(w){ return w && w.address; });
  }catch(e){}
  return [];
}
function thActiveWalletAddr(){
  try{
    var st = window.state;
    if(st && Array.isArray(st.wallets)){
      var w = st.wallets[st.activeWallet];
      if(w && w.address) return w.address;
    }
  }catch(e){}
  return null;
}
/* v63: wallet the profile form is locked to, set by openProfileForm. Falls
   back to the hidden input value so the form keeps working if it was
   opened without openProfileForm. */
function thFormWallet(){
  if(profileWallet) return profileWallet;
  var el = $("th-j-wallet");
  return el && el.value ? el.value.trim() : "";
}
function thLoadLikes(){
  try{
    var o = JSON.parse(localStorage.getItem(LIKES_KEY) || "{}");
    liked = (o && typeof o === "object" && !Array.isArray(o)) ? o : {};
  }catch(e){ liked = {}; }
}
function thSaveLikes(){
  try{ localStorage.setItem(LIKES_KEY, JSON.stringify(liked)); }catch(e){}
}
function thLoadFollows(){
  try{
    var a = JSON.parse(localStorage.getItem(FOLLOWS_KEY) || "[]");
    follows = Array.isArray(a) ? a.filter(function(w){ return typeof w === "string"; }) : [];
  }catch(e){ follows = []; }
}
function thSaveFollows(){
  try{ localStorage.setItem(FOLLOWS_KEY, JSON.stringify(follows)); }catch(e){}
}
function thIsFollowing(w){ return follows.indexOf(w) >= 0; }
/* v64: is this wallet one of the wallets on this device? The referral code
   is shown on your own profile only; other members' profiles never show it. */
function thIsOwnWallet(w){
  if(!w) return false;
  return thDeviceWallets().some(function(x){ return x.address === w; });
}
function thLoadPending(){
  try{
    var a = JSON.parse(localStorage.getItem(PENDING_COMMENTS_KEY) || "[]");
    return Array.isArray(a) ? a : [];
  }catch(e){ return []; }
}
function thSavePending(a){
  try{ localStorage.setItem(PENDING_COMMENTS_KEY, JSON.stringify(a)); }catch(e){}
}
thLoadLikes();
thLoadFollows();

/* ---------- card pieces ---------- */
function thHeadRow(p, ts, extra){
  var f = thIsFollowing(p.wallet) ? "Following" : "Follow";
  return '<div class="th-phead"><span class="th-h" data-th-action="profile" data-th-wallet="'+p.wallet+'">'+thEsc(p.handle)+'</span><span class="th-meta">@'+thEsc(p.handle)+' &middot; '+thRelTs(ts)+'</span>'+(extra||"")+'<button type="button" class="th-mini th-followbtn" data-th-action="follow" data-th-wallet="'+p.wallet+'">'+f+'</button></div>';
}
function thMediaHtml(m){
  if(!m) return "";
  var h = '<div class="th-media">';
  if(m.kind==="image"){
    var imgs = m.images || (m.url ? [m.url] : []);
    if(imgs.length) h += '<div class="th-grid">' + imgs.map(function(u){ return '<img src="'+u+'" alt="">'; }).join("") + '</div>';
    if(m.sample_label) h += '<div class="th-cap">'+thEsc(m.sample_label)+'</div>';
  } else if(m.kind==="video"){
    h += '<div class="th-vidslot">&#9654; '+thEsc(m.sample_label||("Video, "+m.seconds+"s"))+'</div>';
  }
  return h + '</div>';
}
function thLinkCardHtml(lc){
  if(!lc) return "";
  if(lc.kind==="pumpfun"){
    return '<div class="th-tokencard"><span class="th-tag ad">PUMP.FUN LINK</span><div style="margin-top:6px"><span class="th-tk-sym">'+thEsc(lc.token_symbol||"")+'</span> <span style="color:var(--th-mut)">'+thEsc(lc.token_name||"")+'</span></div>'
      + '<div class="th-mintline">mint: '+thShort(lc.mint)+'<button class="th-copybtn" data-th-action="copy" data-th-text="'+thEsc(lc.mint)+'">Copy mint</button></div>'
      + '<div class="th-adfoot">Shared link, rendered as a token card. No price, no chart, no buy button - trading stays in TrenchSwap.</div></div>';
  }
  if(lc.kind==="article" && lc.title){
    return '<a class="th-linkcard" href="'+thEsc(lc.url)+'" target="_blank" rel="noopener">'
      + (lc.image ? '<img src="'+lc.image+'" alt="">' : '')
      + '<div class="th-lc-body"><div class="th-lc-site">'+thEsc(lc.site||"LINK")+'</div><div class="th-lc-title">'+thEsc(lc.title)+'</div><div class="th-lc-desc">'+thEsc(lc.description||"")+'</div></div></a>';
  }
  return '<a class="th-linkcard" href="'+thEsc(lc.url)+'" target="_blank" rel="noopener"><div class="th-lc-body"><div class="th-lc-site">LINK</div><div class="th-lc-title">'+thEsc(lc.url)+'</div><div class="th-lc-desc">No preview could be fetched for this link - it renders plain, never with an invented preview.</div></div></a>';
}
function thContentHtml(post){
  var h = "";
  if(post.type==="callout"){
    h += '<div class="th-mintline">Watching <b>'+thEsc(post.token_symbol||"")+'</b> - '+thEsc(post.token_name||"")+'<br>mint: '+thEsc(post.mint)+'<button class="th-copybtn" data-th-action="copy" data-th-text="'+thEsc(post.mint)+'">Copy mint</button></div>';
    h += '<div class="th-txt">'+thEsc(post.reason)+'</div>';
  } else {
    if(post.text) h += '<div class="th-txt">'+thEsc(post.text)+'</div>';
    if(post.link_card) h += thLinkCardHtml(post.link_card);
  }
  h += thMediaHtml(post.media);
  if(post.type==="quote"){
    var q = thById(post.quote_of);
    if(q) h += thQuoteEmbedHtml(q);
  }
  return h;
}
function thQuoteEmbedHtml(post){
  var p = thProf(post.wallet); if(!p) return "";
  var body = post.type==="callout" ? ("Watching " + (post.token_symbol||"") + " - " + (post.reason||"")) : (post.text||"");
  return '<div class="th-quoteembed" data-th-action="profile" data-th-wallet="'+p.wallet+'">' + thHeadRow(p, post.ts)
    + '<div class="th-txt">'+thEsc(body)+'</div>'
    + (post.type==="callout" ? '<div class="th-mintline">mint: '+thShort(post.mint)+'</div>' : '')
    + '</div>';
}
function thActBar(post){
  var e = post.engagement || {replies:0, reposts:0, quotes:0, likes:0, views:0};
  var lk = liked[post.id] ? 1 : 0;
  return '<div class="th-actbar">'
    + '<button class="th-act" title="Read replies and write your own" data-th-action="comments" data-th-id="'+post.id+'">&#128172; '+thFmtN(e.replies)+'</button>'
    + '<button class="th-act" title="Repost to your page (no added text)" data-th-action="repost" data-th-id="'+post.id+'">&#128257; '+thFmtN(e.reposts)+'</button>'
    + '<button class="th-act" title="Quote with your own words" data-th-action="quote" data-th-id="'+post.id+'">&#9998; '+thFmtN(e.quotes)+'</button>'
    + '<button class="th-act'+(lk?' th-liked':'')+'" title="Likes (publish-time tally, approximate)" data-th-action="like" data-th-id="'+post.id+'">'+(lk?'&#10084;':'&#9825;')+' <span>'+thFmtN(e.likes+lk)+'</span></button>'
    + '<span class="th-act th-static" title="Views (publish-time tally, approximate)">&#128065; '+thFmtN(e.views)+'</span>'
    + '<button class="th-act" title="Share this post" data-th-action="share" data-th-id="'+post.id+'">&#128228;</button>'
    + '</div>';
}
/* v63: published comments on a post, newest first. Pending own comments are
   kept separately and are never counted here. */
function thCommentsFor(id){
  return (DATA.comments||[]).filter(function(c){ return c.comment_of===id && c.status==="published"; }).sort(function(a,b){ return a.ts<b.ts?1:-1; });
}
function thPendingFor(id){
  return thLoadPending().filter(function(c){ return c.comment_of===id; }).sort(function(a,b){ return a.ts<b.ts?1:-1; });
}
/* v63: the pipeline counting rule for engagement.replies: published comments
   on the post plus published quotes that reference it. The card display and
   the ordering score use the published engagement.replies tally; this
   helper states the rule so the probe can verify it against fixture data. */
function thCountReplies(id){
  var n = (DATA.comments||[]).filter(function(c){ return c.comment_of===id && c.status==="published"; }).length;
  n += (DATA.posts||[]).filter(function(x){ return x.type==="quote" && x.quote_of===id; }).length;
  return n;
}
function thCommentHtml(c, pending){
  var p = thProf(c.wallet);
  var who = p ? thEsc(p.handle) : "wallet " + thShort(c.wallet);
  var av = p ? '<div class="th-cm-av">'+thAvaImg(p,32)+'</div>' : "";
  var h = '<div class="th-comment">'+av+'<div class="th-cm-body"><div class="th-phead">';
  if(p) h += '<span class="th-h" data-th-action="profile" data-th-wallet="'+p.wallet+'">'+who+'</span>';
  else h += '<span class="th-h" style="cursor:default">'+who+'</span>';
  h += '<span class="th-meta">'+thRelTs(c.ts)+'</span></div><div class="th-txt">'+thEsc(c.text)+'</div>';
  if(pending) h += '<div class="th-note">Waiting for review.</div>';
  return h + '</div></div>';
}
function thCommentThreadHtml(post){
  var cs = thCommentsFor(post.id);
  var pend = thPendingFor(post.id);
  var h = '<div class="th-thread">';
  if(!cs.length && !pend.length) h += '<p class="th-note">No comments yet. Be the first to reply.</p>';
  cs.forEach(function(c){ h += thCommentHtml(c, false); });
  pend.forEach(function(c){ h += thCommentHtml(c, true); });
  h += '<p class="th-note">Comments go through the same review as posts. Write it, submit it, and it appears here after a reviewer checks it. Nothing goes live at once.</p>'
    + '<label>Comment as</label><select class="th-author-select"></select>'
    + '<textarea class="th-cm-text" rows="2" maxlength="280" placeholder="Write a reply."></textarea>'
    + '<div class="th-count">0 / 280</div>'
    + '<button class="th-mini" type="button" data-th-action="comment-submit" data-th-id="'+post.id+'">Post comment</button>'
    + '<div class="th-cm-out"></div></div>';
  return h;
}
function thToggleComments(id, btn){
  var post = thById(id); if(!post) return;
  openThreads[id] = !openThreads[id];
  /* Scoped to the clicked card: the same post can appear in the feed, in a
     repost, in a quote embed and on a profile page, so the thread box is
     found from the button, never by a page-wide id. */
  var box = btn && btn.closest ? btn.closest(".th-card").querySelector(".th-comments") : document.querySelector('[data-th-thread="'+id+'"]');
  if(!box) return;
  if(openThreads[id]){
    box.innerHTML = thCommentThreadHtml(post);
    box.style.display = "block";
    thInitAuthors();
    var ta = box.querySelector("textarea"); if(ta) ta.focus();
  } else {
    box.style.display = "none";
    box.innerHTML = "";
  }
}
function thPostCard(post){
  var p = thProf(post.wallet); if(!p) return "";
  var h = '<div class="th-card" data-th-post="'+post.id+'">';
  if(post.type==="repost"){
    var orig = thById(post.repost_of);
    h += '<div class="th-rpline">&#128257; '+thEsc(p.handle)+' reposted</div>';
    if(!orig) return h + '<p class="th-note">Original post not in this bundle.</p></div>';
    var op = thProf(orig.wallet); if(!op) return h + '</div>';
    h += '<div class="th-post"><div class="th-pava" data-th-action="profile" data-th-wallet="'+op.wallet+'">'+thAvaImg(op)+'</div><div class="th-pbody">'
      + thHeadRow(op, orig.ts, orig.type==="callout" ? ' <span class="th-tag co" data-th-action="callouts">TRENCHER CALL OUT</span>' : '')
      + thContentHtml(orig) + thActBar(orig)
      + '</div></div>';
    h += '<div class="th-comments" data-th-thread="'+orig.id+'"'+(openThreads[orig.id]?'':' style="display:none"')+'>'+(openThreads[orig.id]?thCommentThreadHtml(orig):"")+'</div>';
    return h + '</div>';
  }
  var tag = post.type==="callout" ? ' <span class="th-tag co" data-th-action="callouts">TRENCHER CALL OUT</span>' : '';
  h += '<div class="th-post"><div class="th-pava" data-th-action="profile" data-th-wallet="'+p.wallet+'">'+thAvaImg(p)+'</div><div class="th-pbody">'
    + thHeadRow(p, post.ts, tag)
    + thContentHtml(post) + thActBar(post)
    + '</div></div>';
  h += '<div class="th-comments" data-th-thread="'+post.id+'"'+(openThreads[post.id]?'':' style="display:none"')+'>'+(openThreads[post.id]?thCommentThreadHtml(post):"")+'</div>';
  return h + '</div>';
}
function thNewsCard(n){
  var href = thEsc(n.article_url || n.url || "https://appsthatpay.github.io/halex-web/trenchswap/trench-news/");
  var vis = n.thumb ? '<img class="th-nthumb" src="'+thEsc(n.thumb)+'" alt="" loading="lazy">' : '<div class="th-nicon">&#128240;</div>';
  var sample = (n.sample === true) ? ' <span class="th-tag sample">SAMPLE</span>' : '';
  return '<div class="th-card" data-th-news="'+n.id+'"><div class="th-newscard">'+vis+'<div class="th-pbody">'
    + '<div class="th-phead"><span class="th-h" style="cursor:default">'+thEsc(n.outlet)+'</span><span class="th-meta">'+thRelTs(n.ts)+'</span> <span class="th-tag news">NEWS</span>'+sample+'</div>'
    + '<div style="margin-top:5px"><a class="th-headline" href="'+href+'" target="_blank" rel="noopener">'+thEsc(n.headline)+'</a></div>'
    + '<div class="th-adfoot">Headline and link only, baked in from the outlet\'s feed at publish time. The article itself lives at the outlet.</div>'
    + '</div></div></div>';
}

function thUpdateCard(u){
  var badge = u.status === 'in-progress'
    ? ' <span class="th-tag progress">IN PROGRESS</span>'
    : ' <span class="th-tag live">LIVE</span>';
  return '<div class="th-card" data-th-update="'+u.id+'"><div class="th-newscard"><div class="th-pbody">'
    + '<div class="th-phead"><span class="th-h" style="cursor:default">TrenchNet Updates</span><span class="th-meta">'+thRelTs(u.ts)+'</span>'+badge+'</div>'
    + '<div style="margin-top:5px"><a class="th-headline" href="'+thEsc(u.article_url)+'" target="_blank" rel="noopener">'+thEsc(u.title)+'</a></div>'
    + '<div class="th-adfoot">'+thEsc(u.summary)+'</div>'
    + '</div></div></div>';
}
/* v67: TrenchNet News renders as its own section AFTER the House Feed
   (Jeffrey 2026-11-30: the social feed is #1 and the rest follows).
   News renders only here, never mixed into the algorithmic feed. */
function thLoadLiveNews(){
  var lane=document.getElementById('th-news-lane'); if(!lane) return;
  fetch('https://trench-share.vercel.app/api/news?limit=8').then(function(r){return r.json()}).then(function(d){
    if(!d||!d.ok||!d.items||!d.items.length) throw new Error('empty');
    lane.innerHTML=d.items.slice(0,8).map(function(i,idx){return thNewsCard({id:'live-'+idx,outlet:i.source||'News',headline:i.title,article_url:i.link,ts:i.publishedAt})}).join('');
    var note=document.getElementById('th-news-note'); if(note) note.textContent='Updated hourly';
  }).catch(function(){ lane.innerHTML='<div class="th-card"><p class="th-empty">Live headlines NOT READ right now. Retrying shortly.</p></div>'; setTimeout(thLoadLiveNews,60000); });
}
function thNewsSectionHtml(){
  var news = (DATA && DATA.news) || [];
  var h = '<div class="th-newssec"><h2 class="th-sec">News <span class="th-note" id="th-news-note">Live headlines</span></h2><div class="th-newslane" id="th-news-lane">';
  h += news.length ? news.map(thNewsCard).join("") : '<div class="th-card"><p class="th-empty">Loading live headlines...</p></div>';
  h += '</div><div class="th-adfoot">Headlines refresh hourly from CoinDesk, Cointelegraph, Decrypt, The Block and Bitcoin Magazine. The article itself lives at the outlet.</div></div>';
  setTimeout(thLoadLiveNews,0);
  return h;
}
/* v67: TrenchNet Updates (the blog lane) renders after News. */
function thUpdatesSectionHtml(){
  var ups = (DATA && DATA.updates) || [];
  var h = '<div class="th-newssec"><h2 class="th-sec">TrenchNet Updates</h2><div class="th-updanelane" id="th-updates-lane">';
  if(ups.length){ h += ups.map(thUpdateCard).join(""); }
  h += '</div><div class="th-adfoot">Project updates open on TrenchNet News.</div></div>';
  return h;
}
/* v63: 300 post ad card. Flat-rate rental, not a per-view buy, so the footer
   is the flat-rate line and never a views-served tally. */
function thAd300Card(ad){
  return '<div class="th-card th-ad300" data-th-ad300="'+thEsc(ad.id||"")+'"><div class="th-post"><div class="th-pbody">'
    + '<div class="th-phead"><span class="th-tag ad">AD</span></div>'
    + '<a href="'+thEsc(ad.link)+'" target="_blank" rel="noopener" data-th-action="ad300" data-th-link="'+thEsc(ad.link)+'"><img src="'+thEsc(ad.img)+'" alt="'+thEsc(ad.alt||"")+'"></a>'
    + '<div class="th-adfoot">Paid placement. Flat rate rental, not pay per view.</div>'
    + '</div></div></div>';
}
/* v63: the booked 300 pool, read from the candidate's window.TS_BOOKED_300.
   Active means now is before the run end. Empty or undefined pool means no
   300 card renders anywhere. */
function thBooked300(){
  try{
    var pool = window.TS_BOOKED_300;
    if(!Array.isArray(pool)) return [];
    var now = Date.now();
    return pool.filter(function(a){ return a && a.img && a.link && (!a.end || Date.parse(a.end) > now); });
  }catch(e){ return []; }
}

/* ---------- feeds ---------- */
/* v63: algorithmic ordering. score = points / (1 + ageHours/12) where
   points = 2*likes + 3*comments + 2*reposts + 2*quotes from the published
   engagement tallies (a local like adds 1 to likes for scoring; pending
   comments add nothing; views are not in the formula).
   Ties break by ts, newest first, so an all-zero bundle renders in exactly
   the v62 newest-first order. News never enters this list: it renders in
   its own section below the feed (v67). */
function thPostScore(post, gen){
  var e = post.engagement || {};
  var likes = (e.likes||0) + (liked[post.id] ? 1 : 0);
  var points = 2*likes + 3*(e.replies||0) + 2*(e.reposts||0) + 2*(e.quotes||0);
  var g = gen || (DATA && DATA.generated_at ? new Date(DATA.generated_at) : new Date());
  var ageHours = Math.max(0, (g - new Date(post.ts)) / 3600000);
  return points / (1 + ageHours/12);
}
/* v67: 300-ad slot rng, seeded once per page load (mulberry32). The seed
   is fixed for the load; each thFeedItems call rebuilds a fresh rng from
   that seed, so the arrangement is identical across re-renders in the
   same load and different on the next load. A shared stream would drift
   on every re-render, which is exactly what this avoids. */
var thAdSeed = null;
function thAdSeedInit(){
  if(thAdSeed === null){ thAdSeed = (Date.now() ^ Math.floor(Math.random() * 0x7fffffff)) >>> 0; }
  return thAdSeed;
}
function thAdRng(seed){
  var s = seed >>> 0;
  return function(){
    s = (s + 0x6D2B79F5) >>> 0;
    var t = s;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
function thFeedItems(){
  var gen = DATA && DATA.generated_at ? new Date(DATA.generated_at) : new Date();
  var items = [];
  (DATA.posts||[]).forEach(function(x){
    if(followsOn && follows.indexOf(x.wallet) < 0) return;
    items.push({ts:x.ts, kind:"member", rec:x, score:thPostScore(x, gen)});
  });
  items.sort(function(a,b){ if(b.score!==a.score) return b.score-a.score; return a.ts<b.ts?1:(a.ts>b.ts?-1:0); });
  /* v67: 300 ads at RANDOM slots in the feed (Jeffrey 2026-11-30), one ad
     per chosen slot, drawn from the booked pool in order. Candidate slots
     are "insert after member index i" for i >= 2, so no ad ever lands
     before the 3rd member post; chosen slots are at least 2 apart, so ads
     never cluster and never sit adjacent. Empty pool contributes nothing. */
  var pool = thBooked300();
  if(!pool.length) return items;
  var rnd = thAdRng(thAdSeedInit());
  var slots = [];
  for(var i = 2; i < items.length; i++) slots.push(i);
  for(var j = slots.length - 1; j > 0; j--){
    var k = Math.floor(rnd() * (j + 1));
    var tmp = slots[j]; slots[j] = slots[k]; slots[k] = tmp;
  }
  var chosen = [];
  slots.forEach(function(s){
    if(chosen.length >= pool.length) return;
    if(chosen.some(function(c){ return Math.abs(c - s) < 2; })) return;
    chosen.push(s);
  });
  chosen.sort(function(a, b){ return a - b; });
  var out = [], ai = 0, ci = 0;
  items.forEach(function(it, idx){
    out.push(it);
    if(ci < chosen.length && chosen[ci] === idx){ out.push({ts:it.ts, kind:"ad300", rec:pool[ai % pool.length]}); ai++; ci++; }
  });
  return out;
}
function thEmptyState(){
  return '<div class="th-card"><p class="th-empty">No posts yet. Be the first trencher to post.<br>Write a post or a call-out and it appears here after review.</p></div>';
}
function thRenderFeed(){
  var el = $("th-view-feed"); if(!el) return;
  /* v67 order (Jeffrey 2026-11-30): House Feed first, then News under one
     News section, then TrenchNet Updates (the blog lane). The v66 news
     lanes sat above the feed; they are flipped below it here. */
  var h = '<div class="th-feedhead"><h2 class="th-sec">House Feed</h2><button type="button" id="th-compose-btn" class="th-compose-fab" aria-label="Write a post" data-th-action="compose">+</button></div>'
    + '<div class="th-feedbtns"><button type="button" class="th-mini" id="th-feed-refresh" data-th-action="refresh-feed">Refresh feed</button>'
    + '<button type="button" class="th-mini" id="th-feed-follows" data-th-action="toggle-follows">People I follow' + (followsOn ? ' (on)' : '') + '</button>'
    + '<span class="th-note" id="th-feed-status"></span></div>';
  if(followsOn && !follows.length){
    el.innerHTML = h + '<div class="th-card"><p class="th-empty">You are not following anyone yet. Open a member\'s profile and tap Follow, and their posts will show here.</p></div>' + thNewsSectionHtml() + thUpdatesSectionHtml();
    return;
  }
  var items = thFeedItems();
  if(!items.length){ el.innerHTML = h + thEmptyState() + thNewsSectionHtml() + thUpdatesSectionHtml(); return; }
  h += items.map(function(it){
    if(it.kind==="ad300") return thAd300Card(it.rec);
    return thPostCard(it.rec);
  }).join("");
  h += thNewsSectionHtml() + thUpdatesSectionHtml();
  el.innerHTML = h;
}
function thRenderCallouts(){
  var el = $("th-view-callouts"); if(!el) return;
  var cos = (DATA.posts||[]).filter(function(x){ return x.type==="callout"; }).sort(function(a,b){ return a.ts<b.ts?1:-1; });
  var h = '<button class="th-mini th-back" data-th-action="back-feed">Back to feed</button>'
    + '<div class="th-feedhead"><h2 class="th-sec">Call-Out Feed</h2><button type="button" id="th-compose-btn-co" class="th-compose-fab" aria-label="Write a post" data-th-action="compose">+</button></div>'
    + "<p class='th-note'>Call-outs from the TrenchSwap Trenching tab, mirrored here after review. A call-out is the member's own posted words about a token - it is not a holdings display and shows no balances.</p>";
  el.innerHTML = h + (cos.length ? cos.map(thPostCard).join("") : thEmptyState());
}

/* ---------- profile ---------- */
function thFinBlock(title, rows){
  if(!rows || !rows.length) return "";
  return '<div class="th-fin"><h4>'+title+' - shown by the member\'s choice (SAMPLE read)</h4>'+rows+'</div>';
}
function thOpenProfile(w){
  var p = thProf(w); if(!p) return;
  var mine = (DATA.posts||[]).filter(function(x){ return x.wallet===w; }).sort(function(a,b){ return a.ts<b.ts?1:-1; });
  var h = '<button class="th-mini th-back" data-th-action="back-feed">Back to feed</button><div class="th-card">';
  h += '<div class="th-post"><div class="th-pava">'+thAvaImg(p,56)+'</div><div class="th-pbody"><div style="display:flex;align-items:center;gap:10px;flex-wrap:wrap"><div class="th-h" style="font-weight:800;font-size:18px">'+thEsc(p.handle)+'</div><button type="button" class="th-mini th-followbtn" data-th-action="follow" data-th-wallet="'+p.wallet+'">'+(thIsFollowing(p.wallet) ? "Following" : "Follow")+'</button></div><div class="th-meta" style="color:var(--th-dim);font-size:13px">@'+thEsc(p.handle)+' &middot; '+thShort(p.wallet)+'</div></div></div>';
  var code = thRefCode(p.wallet);
  if(code && thIsOwnWallet(p.wallet)) h += '<div style="margin-top:8px">Your referral code: <b class="mono">'+thEsc(code)+'</b> <button class="th-mini" type="button" data-th-action="copy" data-th-text="'+thEsc(code)+'">Copy</button><div class="th-note">Share this code with your posts and call-outs. It credits this wallet.</div></div>';
  h += '<div class="th-txt">'+thEsc(p.bio)+'</div>';
  (p.links||[]).forEach(function(l){ if(l.url) h += '<a class="th-lk" href="'+thEsc(l.url)+'" target="_blank" rel="noopener">'+thEsc(l.label||l.url)+' '+(l.safe_checked?'<span class="th-ver">safety checked</span>':'')+'</a>'; });
  h += '<div style="margin-top:8px">';
  if(p.socials && p.socials.x && p.socials.x.url) h += '<div>X: <a href="'+thEsc(p.socials.x.url)+'" target="_blank" rel="noopener">'+thEsc(p.socials.x.url)+'</a> '+(p.socials.x.verified?'<span class="th-ver">'+thXVerLabel(p.socials.x)+'</span>':'<span class="th-unv">not verified</span>')+'</div>';
  if(p.socials && p.socials.facebook && p.socials.facebook.url) h += '<div>Facebook: <a href="'+thEsc(p.socials.facebook.url)+'" target="_blank" rel="noopener">'+thEsc(p.socials.facebook.url)+'</a> '+(p.socials.facebook.verified?'<span class="th-ver">verified by code-post</span>':'<span class="th-unv">not verified</span>')+'</div>';
  h += '</div>';
  var fd = p.financial_display||{}, sf = p.sample_financial||{};
  if(fd.holdings){
    if(sf.holdings) h += thFinBlock("Holdings", sf.holdings.map(function(x){ return '<div>'+thEsc(x.amount)+' '+thEsc(x.symbol)+'</div>'; }).join(""));
    else h += '<div class="th-fin"><h4>Holdings - shown by the member\'s choice</h4><div>NOT READ</div></div>';
  }
  if(fd.recent_trades){
    if(sf.recent_trades) h += thFinBlock("Recent trades", sf.recent_trades.map(function(x){ return '<div>'+thEsc(x.text)+' - '+thEsc(x.when)+'</div>'; }).join(""));
    else h += '<div class="th-fin"><h4>Recent trades - shown by the member\'s choice</h4><div>NOT READ</div></div>';
  }
  if(fd.minted_tokens){
    if(sf.minted_tokens) h += thFinBlock("Tokens minted", sf.minted_tokens.map(function(x){ return '<div>'+thEsc(x.symbol)+' - '+thEsc(x.via)+'</div>'; }).join(""));
    else h += '<div class="th-fin"><h4>Tokens minted - shown by the member\'s choice</h4><div>NOT READ</div></div>';
  }
  if(!fd.holdings && !fd.recent_trades && !fd.minted_tokens) h += '<p class="th-note" style="margin-top:10px">This member shows no financial information, by their choice.</p>';
  h += '</div><h2 class="th-sec">Their posts, reposts, quotes and call-outs</h2>' + (mine.length ? mine.map(thPostCard).join("") : '<p class="th-note">Nothing yet.</p>');
  $("th-view-profile").innerHTML = h;
  thShow("profile");
}
function thToggleFollow(w){
  if(!w) return;
  var i = follows.indexOf(w);
  if(i >= 0) follows.splice(i, 1); else follows.push(w);
  thSaveFollows();
  thRenderFeed();
  var pv = $("th-view-profile");
  if(pv && !pv.classList.contains("th-hidden")) thOpenProfile(w);
}
function thToggleFollows(){
  followsOn = !followsOn;
  thRenderFeed();
}
function thRefreshFeed(){
  thLoad(true, true).then(function(){
    var s = $("th-feed-status");
    if(s){
      s.textContent = "Feed updated.";
      setTimeout(function(){ var s2 = $("th-feed-status"); if(s2 && s2.textContent === "Feed updated.") s2.textContent = ""; }, 2500);
    }
  }).catch(function(){
    var s = $("th-feed-status");
    if(s) s.textContent = "Could not refresh the feed. Check your connection and try again.";
  });
}

/* ---------- social actions ---------- */
function thRecordLikeTally(id, likedNow){
  /* No tally lane exists in the module, so the tally entry is recorded in
     localStorage for the publish pipeline to fold in. A like is never a
     submission and never enters the review lane. */
  try{
    var arr = JSON.parse(localStorage.getItem(LIKES_TALLY_KEY) || "[]");
    if(!Array.isArray(arr)) arr = [];
    arr.push({post_id:id, liked:likedNow, wallet:thActiveWalletAddr(), ts:new Date().toISOString()});
    if(arr.length > 500) arr = arr.slice(-500);
    localStorage.setItem(LIKES_TALLY_KEY, JSON.stringify(arr));
  }catch(e){}
}
function thToggleLike(id, btn){
  liked[id] = !liked[id];
  if(!liked[id]) delete liked[id];
  thSaveLikes();
  thRecordLikeTally(id, !!liked[id]);
  var post = thById(id); var e = post.engagement || {likes:0};
  btn.classList.toggle("th-liked", !!liked[id]);
  btn.innerHTML = (liked[id] ? '&#10084;' : '&#9825;') + ' <span>' + thFmtN((e.likes||0) + (liked[id]?1:0)) + '</span>';
}
function thSharePost(id, btn){
  var post = thById(id); if(!post) return;
  var code = thRefCode(post.wallet);
  var link = "https://appsthatpay.github.io/halex-web/trenchswap/" + (code ? "?ref=" + code : "") + "#house/p/" + id;
  var text = (post.type === "callout" ? (post.reason || "") : (post.text || "")).slice(0, 200);
  if(navigator.share){
    navigator.share({title:"Trench House post", text:text, url:link}).catch(function(){});
    return;
  }
  thCopyText(link, btn);
  if(btn) btn.setAttribute("title", "Link copied. It carries the author's referral code.");
}
function thOpenQuote(id){
  quotingId = id;
  var post = thById(id);
  $("th-q-embed").innerHTML = post ? '<div class="th-card" style="margin-top:12px">'+thPostCard(post)+'</div>' : "";
  $("th-q-out").innerHTML = "";
  $("th-q-text").value = "";
  thCountChars('th-q-text','th-q-count');
  thShow("quote");
}
function thBuildQuote(){
  var t = $("th-q-text").value.trim();
  if(!quotingId) { $("th-q-out").innerHTML = '<p class="th-err">Pick a post to quote first.</p>'; return; }
  if(!t) { $("th-q-out").innerHTML = '<p class="th-err">A quote needs your own words - for no added text, use a plain repost.</p>'; return; }
  if(t.length > 280) { $("th-q-out").innerHTML = '<p class="th-err">Over 280 characters.</p>'; return; }
  var rec = {type:"quote", wallet:$("th-q-wallet").value, ts:new Date().toISOString(), quote_of:quotingId, text:t, status:"pending-review"};
  var code = thRefCode(rec.wallet); if(code) rec.referral_code = code;
  thPayload("quote-" + Date.now() + ".json", rec);
}
function thBuildRepost(id){
  var rec = {type:"repost", wallet:$("th-p-wallet").value, ts:new Date().toISOString(), repost_of:id, status:"pending-review"};
  var code = thRefCode(rec.wallet); if(code) rec.referral_code = code;
  thPayload("repost-" + Date.now() + ".json", rec);
}
function thBuildComment(id, btn){
  var box = btn && btn.closest ? btn.closest(".th-card").querySelector(".th-comments") : document.querySelector('[data-th-thread="'+id+'"]');
  if(!box) return;
  var ta = box.querySelector("textarea");
  var sel = box.querySelector("select.th-author-select");
  var out = box.querySelector(".th-cm-out");
  function err(m){ if(out) out.innerHTML = '<p class="th-err">'+thEsc(m)+'</p>'; }
  var t = ta ? ta.value.trim() : "";
  var w = sel ? sel.value : "";
  if(!w){ err("Pick one of your wallets first. No wallet set up yet - create or import one from the Wallet tab."); return; }
  if(!t){ err("Write something first."); return; }
  if(t.length > 280){ err("Over 280 characters."); return; }
  var rec = {type:"comment", comment_of:id, wallet:w, ts:new Date().toISOString(), text:t, status:"pending-review"};
  var code = thRefCode(w); if(code) rec.referral_code = code;
  /* v64: comments send inline in the thread. The pending copy is saved
     only after the send succeeds, so "Waiting for review" never shows for
     a comment the inbox never got. */
  if(out) out.innerHTML = '<p class="th-note">Sending to the review inbox…</p>';
  var post = thById(id);
  thSendIntake("comment-" + Date.now() + ".json", rec, null).then(function(ok){
    if(ok){
      var pend = thLoadPending(); pend.push(rec); thSavePending(pend);
      var box2 = btn && btn.closest ? btn.closest(".th-card").querySelector(".th-comments") : document.querySelector('[data-th-thread="'+id+'"]');
      if(box2 && post){ box2.innerHTML = thCommentThreadHtml(post); thInitAuthors(); }
    } else if(out){
      out.innerHTML = '<p class="th-err">Could not reach the review inbox. Your words are still in the box above. <button class="th-mini" type="button" data-th-action="comment-retry" data-th-id="'+id+'">try again</button>.</p>';
    }
  });
}

/* ---------- navigation + payload ---------- */
/* v67: the review panel is transient. Opening it pushes one history entry
   so the system back button returns to the feed; any tab switch clears it
   the same way. thPayloadPushed tracks whether that entry is live. */
var thPayloadPushed = false;
function thPayloadViewOpen(){
  var el = $("th-view-payload");
  return !!(el && !el.classList.contains("th-hidden"));
}
function thClearPayloadView(){
  if(thPayloadViewOpen()) thShow("feed");
}
function thShow(v){
  var views = ["feed","callouts","post","profile","quote","payload"];
  if(views.indexOf(v) < 0) return;
  if(v === "payload" && !thPayloadPushed){
    try{ history.pushState({th:"payload"}, ""); thPayloadPushed = true; }catch(e){}
  }
  lastView = (v==="profile" || v==="payload" || v==="quote") ? lastView : v;
  views.forEach(function(x){
    var el = $("th-view-"+x); if(el) el.classList.toggle("th-hidden", x!==v);
    var t = $("th-tab-"+x); if(t) t.classList.toggle("on", x===v);
  });
  window.scrollTo(0,0);
}
/* ---------- intake send (v64) ---------- */
/* The review inbox is the FormSubmit AJAX relay the candidate's tsTrackPost
   already uses for claims, rentals and referrals. One submission per intake:
   _subject names the kind and the member, summary is the one-line preview,
   submission_json is the full record, media_1..n carry the attached files.
   One retry after 2s on failure, mirroring tsTrackPost. The download
   survives only as a fallback link in the failure state, never the path. */
function thIntakeSummary(kind, obj){
  if(kind==="post") return "House post: " + String(obj.text || obj.link_url || "").slice(0, 100);
  if(kind==="callout") return "Call-out: " + (obj.mint || "") + " - " + String(obj.reason || "").slice(0, 80);
  if(kind==="profile") return "Profile: " + (obj.handle || "") + " (" + thShort(obj.wallet) + ")";
  if(kind==="quote") return "Quote of " + (obj.quote_of || "") + ": " + String(obj.text || "").slice(0, 80);
  if(kind==="repost") return "Repost of " + (obj.repost_of || "");
  if(kind==="comment") return "Comment on " + (obj.comment_of || "") + ": " + String(obj.text || "").slice(0, 80);
  return kind;
}
function thSendIntake(name, obj, files){
  var kind = obj.type || "submission";
  var who = (obj.handle || "") + (obj.wallet ? " " + thShort(obj.wallet) : "");
  /* Fresh FormData per attempt: reusing one across retries is spec-legal
     but needlessly doubtful, and a fresh build costs nothing. */
  function buildFd(){
    var fd = new FormData();
    fd.append("_subject", "[TrenchSwap Review] " + kind + " - " + who.trim() + " - " + new Date().toISOString().slice(0, 10));
    fd.append("_template", "table");
    fd.append("summary", thIntakeSummary(kind, obj));
    fd.append("submission_json", JSON.stringify(obj));
    (files || []).forEach(function(f, i){ fd.append("media_" + (i + 1), f.file, f.name); });
    return fd;
  }
  /* 30 s per attempt: a hung request now fails instead of sitting on
     "Sending…" forever. Text-first parsing: a Cloudflare challenge / 403 /
     429 / 5xx HTML page no longer throws inside r.json() looking exactly
     like a network outage — it becomes a named http-<status> reason. */
  function sendOnce(){
    var ctrl = ("AbortController" in window) ? new AbortController() : null;
    var timer = null;
    if(ctrl) timer = setTimeout(function(){ try{ ctrl.abort(); }catch(e){} }, 30000);
    var opts = {method:"POST", body:buildFd()};
    if(ctrl) opts.signal = ctrl.signal;
    return fetch(TH_INTAKE_ENDPOINT, opts).then(function(r){
      return r.text().then(function(t){
        if(timer) clearTimeout(timer);
        var d = null;
        try{ d = JSON.parse(t); }catch(e){}
        if(d && (d.success === "true" || d.success === true)) return {ok:true};
        if(!r.ok) return {ok:false, reason:"http-" + r.status};
        if(!d) return {ok:false, reason:"non-json-response"};
        return {ok:false, reason:"intake-rejected"};
      });
    }).catch(function(err){
      if(timer) clearTimeout(timer);
      if(err && err.name === "AbortError") return {ok:false, reason:"timeout-30s"};
      return {ok:false, reason:"network-error"};
    }).then(function(res){
      if(res.ok) return true;
      throw new Error(res.reason || "send-failed");
    });
  }
  /* 3 attempts total, backoff 2 s then 5 s: a blip longer than the old
     single 2 s retry no longer kills the post. Last reason persisted. */
  var delays = [2000, 5000], lastReason = "send-failed";
  function attempt(i){
    return sendOnce().then(function(){ return true; }).catch(function(err){
      lastReason = (err && err.message) || "send-failed";
      if(i < 2) return new Promise(function(res){ setTimeout(function(){ attempt(i + 1).then(res); }, delays[i]); });
      window._thLastSendFailure = {reason:lastReason, at:new Date().toISOString(), name:name};
      try{ localStorage.setItem("trenchswap.house.lastSendFailure.v1", JSON.stringify(window._thLastSendFailure)); }catch(e){}
      return false;
    });
  }
  /* Dec 10 2026: dual-submit to the share backend (Option 1 auto-approve
     + scam screen) alongside the browser email relay, which stays the
     lane that delivers media and the Dev email today (FormSubmit blocks
     the backend's IPs). Success if either lane lands. */
  var backendKind = kind === "callout" ? "callout"
    : kind === "profile-submission" ? "profile" : "house";
  var backend = fetch("https://trench-share.vercel.app/api/intake/" + backendKind, {
    method: "POST", headers: {"Content-Type": "application/json"},
    body: JSON.stringify({app: "TrenchSwap", kind: backendKind, record: obj})
  }).then(function(r){ return r.json(); }).then(function(d){
    if(d && d.ok){
      window._thLastBackendReceipt = d;
      try{ localStorage.setItem("trenchswap.house.lastBackendReceipt.v1", JSON.stringify(d)); }catch(e){}
      return true;
    }
    return false;
  }).catch(function(){ return false; });
  return Promise.all([backend, attempt(0)]).then(function(r){ return !!(r[0] || r[1]); });
}
/* Re-encode one picture on the device: max 1600px long edge, JPEG 0.82.
   This strips EXIF (location included) and shrinks phone photos so four of
   them fit the 10 MB FormSubmit cap. Returns a Promise of a Blob. */
function thReencodeImage(file, maxEdge, quality){
  function encodeFrom(source, w, h){
    var s = Math.min(1, maxEdge / Math.max(w, h));
    var cv = document.createElement("canvas");
    cv.width = Math.max(1, Math.round(w * s));
    cv.height = Math.max(1, Math.round(h * s));
    cv.getContext("2d").drawImage(source, 0, 0, cv.width, cv.height);
    return new Promise(function(res){ cv.toBlob(function(b){ res(b); }, "image/jpeg", quality); });
  }
  function fromImage(){
    return new Promise(function(res, rej){
      var u = URL.createObjectURL(file);
      var im = new Image();
      im.onload = function(){ URL.revokeObjectURL(u); encodeFrom(im, im.naturalWidth, im.naturalHeight).then(res, rej); };
      im.onerror = function(){ URL.revokeObjectURL(u); rej(new Error("unreadable image")); };
      im.src = u;
    });
  }
  if(window.createImageBitmap){
    return createImageBitmap(file).then(function(bmp){
      return encodeFrom(bmp, bmp.width, bmp.height);
    }).catch(fromImage);
  }
  return fromImage();
}
/* Prepare the attachments for a post. Video attaches as-is (already capped
   at 10s / 6 MB). Pictures are re-encoded; one step down if still over the
   cap; still over means metadata-only with media_omitted set on the record
   so the reviewer knows to ask the member for the pictures. */
function thPrepareMedia(obj){
  if(obj.type !== "post" || !mediaState.kind) return Promise.resolve(null);
  if(mediaState.kind === "video"){
    var vf = mediaState.files[0];
    return Promise.resolve({list:[{file:vf.file, name:vf.name}], omitted:null});
  }
  function encodeAll(maxEdge, quality){
    return Promise.all(mediaState.files.map(function(f){
      return thReencodeImage(f.file, maxEdge, quality).then(function(blob){
        return {file:blob, name:f.name.replace(/\.[^.]+$/, "") + ".jpg", bytes:blob.size};
      });
    }));
  }
  return encodeAll(1600, 0.82).then(function(list){
    var total = list.reduce(function(a, x){ return a + x.bytes; }, 0);
    if(total <= TH_INTAKE_MAX_ATTACH) return {list:list, omitted:null};
    return encodeAll(1280, 0.75).then(function(list2){
      var total2 = list2.reduce(function(a, x){ return a + x.bytes; }, 0);
      if(total2 <= TH_INTAKE_MAX_ATTACH) return {list:list2, omitted:null};
      return {list:null, omitted:"pictures over the 10 MB email cap (" + (total2 / 1048576).toFixed(1) + " MB after re-encode)"};
    });
  });
}
function thPayloadState(state, note){
  var out = $("th-payload-out"); if(!out) return;
  var p = window._thPayload; if(!p) return;
  if(state === "sending"){
    out.innerHTML = '<p class="th-note">Sending to the review inbox…</p>';
  } else if(state === "sent"){
    /* v67 (Jeffrey 2026-11-30): success shows only a Back to feed button.
       The static panel paragraph above already says it went straight to
       the review inbox. No duplicate "Sent for review" line, no file name,
       no download button on success; download survives only in the
       failure state below, as the v64 fallback. */
    out.innerHTML = '<p><button class="th-bigbtn" type="button" data-th-action="back-feed">&larr; Back to feed</button></p>';
  } else {
    out.innerHTML = '<p class="th-err"><b>Could not reach the review inbox.</b> ' + thEsc(note || "Check your connection and try again.") + '</p>'
      + '<p><button class="th-bigbtn" type="button" data-th-action="retry-payload">Try sending again</button></p>'
      + '<p class="th-note">Or download the file and send it to Allen another way:</p>'
      + '<p><button class="th-mini" type="button" data-th-action="download-payload">Download this submission file</button></p>';
  }
}
function thPayload(name, obj){
  var txt = JSON.stringify(obj, null, 1);
  window._thPayload = {name:name, txt:txt, obj:obj};
  thShow("payload");
  thPayloadState("sending");
  thPrepareMedia(obj).then(function(prep){
    var rec = window._thPayload.obj;
    if(prep && prep.omitted) rec.media_omitted = prep.omitted;
    window._thPayload.txt = JSON.stringify(rec, null, 1);
    return thSendIntake(name, rec, prep ? prep.list : null);
  }, function(prepErr){
    /* Media could not be read/re-encoded on this device: no network attempt
       was made, so say so — it is a different problem from the inbox. */
    window._thPayload.prepFailed = true;
    throw new Error("media-prep-failed");
  }).then(function(ok){
    if(ok){
      try{ localStorage.removeItem("trenchswap.house.draft.v1"); }catch(e){}
      thPayloadState("sent", null);
    } else {
      var r = (window._thLastSendFailure && window._thLastSendFailure.reason) || "send-failed";
      try{ localStorage.setItem("trenchswap.house.draft.v1", JSON.stringify(window._thPayload.obj)); }catch(e){}
      thPayloadState("failed", "The review inbox did not answer. (" + r + ") Your post is saved on this device — tap Try sending again, or download the file.");
    }
  }).catch(function(err){
    try{ localStorage.setItem("trenchswap.house.draft.v1", JSON.stringify(window._thPayload.obj)); }catch(e){}
    if(window._thPayload && window._thPayload.prepFailed){
      thPayloadState("failed", "The photo or video could not be read on this device. Try the post again without media, or pick a different photo.");
    } else {
      var r2 = (window._thLastSendFailure && window._thLastSendFailure.reason) || "send-failed";
      thPayloadState("failed", "The review inbox did not answer. (" + r2 + ") Your post is saved on this device — tap Try sending again, or download the file.");
    }
  });
}
function thDownloadPayload(){
  var b = new Blob([window._thPayload.txt], {type:"application/json"});
  var a = document.createElement("a"); a.href = URL.createObjectURL(b); a.download = window._thPayload.name; a.click();
}

/* ---------- profile setup ---------- */
function thGenCode(){
  var c = "TH-" + Math.random().toString(36).slice(2,6).toUpperCase();
  window._thVcode = c;
  $("th-j-code").textContent = " Your code: " + c + " - post it from your X or Facebook account and include the post link when you submit.";
}

/* v62: X bio-code verification (Jeffrey 2026-11-27): a second way to prove
   the X link is yours. We issue a one-off TSH- code; the user puts it in
   their X bio for about 12 hours, then submits. The reviewer opens the X
   profile and checks the code is in the bio. The code is a one-time proof
   token, never a password, never published. Format: TSH- + 12 unambiguous
   lowercase chars + dash + 5 mixed-case chars, drawn with
   crypto.getRandomValues. Rate limit: 3 codes per 24 hours per wallet
   (localStorage counter, honest limit). See DESIGN.md in
   ~/workspace/work/x-bio-code-verification/. */
var TH_BIO_MID="abcdefghjkmnpqrstuvwxyz23456789";
var TH_BIO_TAIL="ABCDEFGHJKLMNPQRSTUVWXYZabcdefghjkmnpqrstuvwxyz23456789";
function thBioCodeGen(){
 var rnd=new Uint8Array(17);
 if(window.crypto&&crypto.getRandomValues)crypto.getRandomValues(rnd);
 else{for(var i=0;i<17;i++)rnd[i]=Math.floor(Math.random()*256)}
 var mid="",tail="";
 for(var i=0;i<12;i++){var m=rnd[i];while(m>=248){m=Math.floor(Math.random()*256)}mid+=TH_BIO_MID[m%31]}
 for(var k=0;k<5;k++){var b=rnd[12+k];while(b>=220){b=Math.floor(Math.random()*256)}tail+=TH_BIO_TAIL[b%55]}
 return "TSH-"+mid+"-"+tail;
}
function thBioCodeValid(code){return /^TSH-[abcdefghjkmnpqrstuvwxyz23456789]{12}-[ABCDEFGHJKLMNPQRSTUVWXYZabcdefghjkmnpqrstuvwxyz23456789]{5}$/.test(code||"")}
function thBioCodeRate(scope){
 try{
  var store=JSON.parse(localStorage.getItem("trenchswap.biocode.v1")||"{}");
  var now=Date.now(),rec=store[scope];
  if(!rec||now-rec.start>24*3600*1000){store[scope]={n:1,start:now};localStorage.setItem("trenchswap.biocode.v1",JSON.stringify(store));return true}
  if(rec.n>=3)return false;
  rec.n++;localStorage.setItem("trenchswap.biocode.v1",JSON.stringify(store));return true;
 }catch(e){return true}
}
function thBioMethod(){var r=document.querySelector('input[name="th-j-method"]:checked');return r?r.value:"post"}
function thBioIssue(){
 var msg=$("th-j-biomsg");
 var w=thFormWallet();
 var x=$("th-j-x").value.trim();
 if(!w){if(msg)msg.textContent="Enter your wallet address first.";return}
 if(!/^https:\/\/(x\.com|twitter\.com)\/[A-Za-z0-9_]{1,15}\/?$/.test(x)){if(msg)msg.textContent="Enter your X profile link first, like https://x.com/yourhandle.";return}
 if(!thBioCodeRate("TSH:"+w)){if(msg)msg.textContent="You have used 3 codes in the last 24 hours. Wait a while and try again.";return}
 var code=thBioCodeGen();
 window._thBioCode=code;window._thBioCodeIssuedAt=Date.now();
 var el=$("th-j-biocode");if(el){el.style.display="block";el.textContent=code}
 var cp=$("th-j-biocopy");if(cp)cp.style.display="inline-block";
 var hp=$("th-j-biohelp");if(hp)hp.style.display="block";
 if(msg)msg.textContent="Code issued. It is valid for 24 hours from now.";
}
function thBioToggle(){
 var bio=thBioMethod()==="bio";
 var blk=$("th-j-bioblock");if(blk)blk.style.display=bio?"block":"none";
}
function thXVerLabel(x){
 if(x.method==="bio-code") return "verified by bio code"+(x.verified_at?", "+String(x.verified_at).slice(0,10):"");
 return "verified by code-post";
}
function thClaimMessage(){
  var w = thFormWallet(), hd = $("th-j-handle").value.trim();
  return "TRENCH HOUSE profile claim\nwallet: " + w + "\nhandle: " + hd + "\nnonce: " + (window._thVcode || "TH-XXXX");
}
/* v63: if the candidate's moved form has no referral row yet (pre-patch
   base), build it under the wallet field so openProfileForm can fill it. */
function thEnsureRefRow(){
  if($("th-j-refcode")) return;
  var wInput = $("th-j-wallet"); if(!wInput || !wInput.parentNode) return;
  var row = document.createElement("div");
  row.className = "th-note"; row.style.marginTop = "8px";
  row.innerHTML = 'My referral code for this wallet: <b class="mono" id="th-j-refcode"></b> <button class="th-mini" type="button" id="th-j-refcopy">Copy code</button>';
  var anchor = $("th-j-wallet-show") || wInput;
  anchor.parentNode.insertBefore(row, anchor.nextSibling);
  var cp = $("th-j-refcopy");
  if(cp) cp.addEventListener("click", function(){ var c = $("th-j-refcode"); if(c && c.textContent) thCopyText(c.textContent, cp); });
}
/* v63: open the House profile form for one wallet. Called by the candidate
   from wallet onboarding and from each wallet row. Sets the locked wallet,
   shows name plus short address, fills the referral code, prefills handle
   and X link from the local Wallet-tab profile when one exists, then shows
   the form section in the Wallet tab. */
function thOpenProfileForm(walletAddress, walletName, origin){
  profileWallet = walletAddress || "";
  profileOrigin = origin || "";
  var wInput = $("th-j-wallet"); if(wInput) wInput.value = profileWallet;
  var wShow = $("th-j-wallet-show");
  if(wShow) wShow.textContent = (walletName ? walletName + " " : "") + "(" + thShort(profileWallet) + ")";
  thEnsureRefRow();
  var code = thRefCode(profileWallet);
  var rc = $("th-j-refcode"); if(rc) rc.textContent = code || "";
  try{
    var all = JSON.parse(localStorage.getItem("trenchswap.profiles.v1") || "{}");
    var lp = (all && all[profileWallet]) || {};
    var hEl = $("th-j-handle");
    if(hEl && !hEl.value && lp.name){
      var hn = String(lp.name).replace(/[^A-Za-z0-9_]/g, "").slice(0, 20);
      if(/^[A-Za-z0-9_]{3,20}$/.test(hn)) hEl.value = hn;
    }
    var xEl = $("th-j-x");
    if(xEl && !xEl.value && lp.x) xEl.value = lp.x;
  }catch(e){}
  var msg = $("th-j-message"); if(msg) msg.textContent = thClaimMessage();
  var sec = $("walletHouseProfile");
  if(sec){
    if(typeof window.goTab === "function"){ try{ window.goTab("wallet"); }catch(e){} }
    sec.style.display = "block";
    sec.classList.remove("th-hidden");
    try{ sec.scrollIntoView({behavior:"smooth", block:"start"}); }catch(e){ sec.scrollIntoView(); }
    return;
  }
  /* Pre-patch fallback: the form still lives in the House tab as
     #th-view-join (v62 base). Show it there. */
  var jv = $("th-view-join");
  if(jv){
    if(typeof window.goTab === "function"){ try{ window.goTab("house"); }catch(e){} }
    jv.classList.remove("th-hidden");
    try{ jv.scrollIntoView({behavior:"smooth", block:"start"}); }catch(e){ jv.scrollIntoView(); }
  }
}
function thBuildProfile(){
  var w = thFormWallet(), hd = $("th-j-handle").value.trim();
  $("th-j-message").textContent = thClaimMessage();
  if(!w || !hd) { $("th-j-out").innerHTML = '<p class="th-err">Wallet and handle are required.</p>'; return; }
  if(!/^[a-zA-Z0-9_]{3,20}$/.test(hd)) { $("th-j-out").innerHTML = '<p class="th-err">Handle must be 3 to 20 chars: letters, numbers, underscore.</p>'; return; }
  var links = [];
  ["th-j-link1","th-j-link2"].forEach(function(id){ var u = $(id).value.trim(); if(u) links.push({label:"", url:u, safe_checked:false}); });
  for(var i=0;i<links.length;i++){ if(links[i].url.indexOf("https://")!==0){ $("th-j-out").innerHTML = '<p class="th-err">Links must start with https:// - anything else is dropped at review.</p>'; return; } }
  var rec = {type:"profile-submission", wallet:w, handle:hd, avatar:thAvatarValue(),
    bio:$("th-j-bio").value.trim(), links:links,
    socials:{x:{url:$("th-j-x").value.trim(), verified:false, method:null},
             facebook:{url:$("th-j-fb").value.trim(), verified:false, method:null}},
    verification_code: window._thVcode || null,
    financial_display:{holdings:$("th-j-fin-h").checked,
                       recent_trades:$("th-j-fin-t").checked,
                       minted_tokens:$("th-j-fin-m").checked},
    claim_message: thClaimMessage(),
    signature: $("th-j-sig").value.trim() || "NOT PROVIDED - reviewer cannot publish without it",
    status:"pending-review"};
  var code = thRefCode(w); if(code) rec.referral_code = code;
  if(profileOrigin) rec.profile_origin = profileOrigin;
  /* v62: bio-code branch. The code travels in the intake only, never in a
     published record. An expired code is refused here, not submitted. */
  if(thBioMethod()==="bio"){
   var bx=$("th-j-x").value.trim();
   if(!/^https:\/\/(x\.com|twitter\.com)\/[A-Za-z0-9_]{1,15}\/?$/.test(bx)){$("th-j-out").innerHTML='<p class="th-err">Enter your X profile link first, like https://x.com/yourhandle.</p>';return}
   if(!window._thBioCode||!thBioCodeValid(window._thBioCode)){$("th-j-out").innerHTML='<p class="th-err">Get your verification code first, then put it in your X bio.</p>';return}
   if(Date.now()-window._thBioCodeIssuedAt>24*3600*1000){$("th-j-out").innerHTML='<p class="th-err">This code expired after 24 hours. Tap Get my verification code for a fresh one.</p>';return}
   rec.socials.x.method="bio-code";rec.socials.x.bio_code=window._thBioCode;rec.socials.x.bio_code_issued_at=new Date(window._thBioCodeIssuedAt).toISOString();
  }
  thPayload("profile-" + w.slice(0,8) + ".json", rec);
}

/* ---------- composer ---------- */
function thCountChars(textId, countId){
  var n = $(textId).value.length;
  var el = $(countId);
  el.textContent = n + " / 280"; el.classList.toggle("th-over", n>280);
}
function thCheckMedia(){
  mediaState = {kind:null, ok:true, info:"", files:[]};
  var imgs = $("th-p-img").files, vid = $("th-p-vid").files[0];
  var info = $("th-p-media-info");
  if(imgs.length && vid){ info.innerHTML = '<span class="th-err">Pick pictures OR a video, not both.</span>'; mediaState.ok=false; return; }
  if(imgs.length){
    if(imgs.length > 4){ info.innerHTML = '<span class="th-err">Max 4 pictures per post.</span>'; mediaState.ok=false; return; }
    for(var i=0;i<imgs.length;i++){
      if(imgs[i].size > 5*1024*1024){ info.innerHTML = '<span class="th-err">Picture '+(i+1)+' ('+imgs[i].name+') is over the 5 MB cap.</span>'; mediaState.ok=false; return; }
      mediaState.files.push({name:imgs[i].name, bytes:imgs[i].size, file:imgs[i]});
    }
    mediaState.kind = "image";
    info.textContent = imgs.length + " picture(s) ready, all within the 5 MB cap. The pictures travel with this submission and are re-encoded on this device before sending.";
    return;
  }
  if(vid){
    if(vid.size > 6*1024*1024){ info.innerHTML = '<span class="th-err">Video is over the 6 MB cap ('+(vid.size/1048576).toFixed(1)+' MB). Shorter or lower-resolution clips fit - 5 seconds or less is the sweet spot.</span>'; mediaState.ok=false; return; }
    /* Fail-closed while the length is being read: a post cannot be built with
       an unchecked video, and an undecodable video is rejected loudly instead
       of being silently dropped. */
    mediaState = {kind:"video", ok:false, files:[{name:vid.name, bytes:vid.size, file:vid}]};
    var v = document.createElement("video"); v.preload = "metadata";
    v.onloadedmetadata = function(){
      var d = v.duration; URL.revokeObjectURL(v.src);
      if(d > 10.05){ info.innerHTML = '<span class="th-err">Video is ' + d.toFixed(1) + 's - over the 10 second cap. Trim it and try again.</span>'; mediaState.ok=false; }
      else { mediaState = {kind:"video", ok:true, files:[{name:vid.name, bytes:vid.size, file:vid}], seconds:Math.round(d*10)/10}; info.textContent = "Video ready: " + vid.name + ", " + d.toFixed(1) + "s, " + (vid.size/1048576).toFixed(1) + " MB. Within both caps."; }
    };
    v.onerror = function(){
      URL.revokeObjectURL(v.src);
      info.innerHTML = '<span class="th-err">This video could not be read - try a different file (MP4 or WebM).</span>';
      mediaState.ok = false;
    };
    v.src = URL.createObjectURL(vid);
    info.textContent = "Checking video length...";
  }
}
function thBuildPost(){
  var t = $("th-p-text").value.trim();
  var link = $("th-p-link").value.trim();
  if(!t && !link) { $("th-p-out").innerHTML = '<p class="th-err">Write something, or share a link.</p>'; return; }
  if(t.length > 280) { $("th-p-out").innerHTML = '<p class="th-err">Over 280 characters.</p>'; return; }
  if(link && link.indexOf("https://")!==0 && link.indexOf("http://")!==0) { $("th-p-out").innerHTML = '<p class="th-err">Links must start with http:// or https://.</p>'; return; }
  if(!mediaState.ok) { $("th-p-out").innerHTML = '<p class="th-err">Fix the media problem first.</p>'; return; }
  var rec = {type:"post", wallet:$("th-p-wallet").value, ts:new Date().toISOString(), text:t,
    link_url: link || null,
    media: mediaState.kind==="image" ? {kind:"image", files:mediaState.files.map(function(f){ return {name:f.name, bytes:f.bytes}; })}
         : mediaState.kind==="video" ? {kind:"video", file_name:mediaState.files[0].name, bytes:mediaState.files[0].bytes, seconds:mediaState.seconds||0} : null,
    status:"pending-review"};
  var code = thRefCode(rec.wallet); if(code) rec.referral_code = code;
  thPayload("post-" + Date.now() + ".json", rec);
}
function thBuildCallout(){
  var mint = $("th-c-mint").value.trim(), r = $("th-c-reason").value.trim();
  if(!mint || !r) { $("th-c-out").innerHTML = '<p class="th-err">Mint and reason are both required.</p>'; return; }
  if(r.length > 280) { $("th-c-out").innerHTML = '<p class="th-err">Reason is over 280 characters.</p>'; return; }
  var rec = {type:"callout", wallet:$("th-p-wallet").value, ts:new Date().toISOString(), mint:mint, reason:r,
    source:"trenchswap-trenching-tab", status:"pending-review"};
  var code = thRefCode(rec.wallet); if(code) rec.referral_code = code;
  thPayload("callout-" + Date.now() + ".json", rec);
}

/* ---------- boot ---------- */
function thCustomRow(label,kind,opts){
  return '<div class="th-custom-row"><span>'+label+'</span>'+opts.map(function(o){
    var sw=kind==="bg"?AV_BG[o]:(kind==="ring"?AV_RING[o]:"#120826");
    var inner=kind==="badge"?(AV_BADGES[o]||'<i>None</i>'):"";
    return '<button type="button" class="th-custom-opt'+(pickedCustom[kind]===o?" th-sel":"")+'" style="background:'+sw+'" data-th-action="avatar-custom" data-th-kind="'+kind+'" data-th-val="'+o+'" aria-label="'+label+" "+o+'">'+inner+'</button>';
  }).join("")+'</div>';
}
function thInitAvatars(){
  var el = $("th-j-avatars"); if(!el) return;
  el.innerHTML = AVATARS6.map(function(a){
    return '<button type="button" data-a="'+a+'" data-th-action="avatar" data-th-a="'+a+'" aria-label="Use this profile picture"><img src="'+AV_BASE6+a+'.svg" alt="" loading="lazy"></button>';
  }).join("");
  var box=$("th-j-custom");
  if(!box){ box=document.createElement("div"); box.id="th-j-custom"; box.className="th-custom"; el.parentNode.insertBefore(box, el.nextSibling); }
  box.innerHTML='<div class="th-custom-preview" id="th-custom-preview"></div>'
    +thCustomRow("Background","bg",Object.keys(AV_BG))
    +thCustomRow("Accent","ring",Object.keys(AV_RING))
    +thCustomRow("Badge","badge",Object.keys(AV_BADGES));
  thPickAvatar(pickedAvatar);
}
function thPickAvatar(a){
  pickedAvatar = a;
  Array.prototype.forEach.call(document.querySelectorAll("#th-j-avatars > button"), function(b){ b.classList.toggle("th-sel", b.getAttribute("data-a")===a); });
  var pv=$("th-custom-preview"); if(pv) pv.innerHTML=thAvaImg({avatar:thAvatarValue()},96);
}
function thPickCustom(kind,val){
  if(!pickedCustom.hasOwnProperty(kind)) return;
  pickedCustom[kind]=val; thInitAvatars();
}
/* v63: the author picker is populated from the device's wallets, not from
   the published profiles. One option per real wallet, labelled with its
   name and short address. With no wallet on the device the picker says so
   honestly and stays disabled. */
function thInitAuthors(){
  var ws = thDeviceWallets();
  Array.prototype.forEach.call(document.querySelectorAll(".th-author-select"), function(s){
    if(ws.length){
      s.disabled = false;
      s.innerHTML = ws.map(function(w){ return '<option value="'+thEsc(w.address)+'">'+thEsc(w.name||"Wallet")+' ('+thShort(w.address)+')</option>'; }).join("");
    } else {
      s.innerHTML = '<option value="">No wallet set up yet - create or import one from the Wallet tab</option>';
      s.disabled = true;
    }
  });
  Array.prototype.forEach.call(document.querySelectorAll('label[for="th-p-wallet"],label[for="th-q-wallet"]'), function(l){ l.textContent = "Post as (pick one of your wallets)"; });
}
function thInjectComposerNote(){
  if($("th-p-note")) return;
  var h2 = document.querySelector("#th-view-post .th-card h2");
  if(!h2) return;
  var p = document.createElement("p");
  p.className = "th-note"; p.id = "th-p-note";
  p.textContent = "Posts appear after review, like everything else in the House. Nothing you write here goes live at once.";
  h2.parentNode.insertBefore(p, h2.nextSibling);
}
function thRenderAll(){
  var banner = $("th-samplebar");
  if(banner) banner.style.display = DATA._sample_note ? "" : "none";
  thRenderFeed(); thRenderCallouts(); thInitAvatars(); thInitAuthors(); thInjectComposerNote();
}
function thLoadError(){
  var el = $("th-view-feed");
  if(el) el.innerHTML = '<h2 class="th-sec">House Feed</h2><div class="th-card"><p class="th-empty">Could not load the House feed.<br><button class="th-mini" data-th-action="reload">Try again</button></p></div>';
}
function thLoad(force, quiet){
  if(loaded && !force){ thRenderAll(); return Promise.resolve(); }
  var opts = force ? {cache:"no-store"} : undefined;
  return fetch(DATA_URL, opts).then(function(r){ if(!r.ok) throw new Error("HTTP "+r.status); return r.json(); }).then(function(j){
    DATA = j; loaded = true; thRenderAll();
  }).catch(function(e){
    loadFailed = true;
    if(!quiet) thLoadError();
    if(quiet) throw e;
  });
}
function thSetData(j){ DATA = j; loaded = true; thRenderAll(); }
/* ---------- swipe ---------- */
/* The app's V50 swipe list is a closure inside its own script block, not a
   global, so the module cannot splice "house" into it. Instead, mirror the
   app's gesture rule (same guard, same 700ms / 80px / 2x-vertical thresholds)
   on the same element and correct the landing only when the house-aware next
   tab differs from the app's. The app's handler runs first (registered
   first); this one fires after it and only re-navigates when the two disagree,
   so no tab is ever navigated twice. */
var TH_TABS = ["home","wallet","market","house","search","swap","stake","mint","info"];
var APP_TABS = ["home","wallet","market","search","swap","stake","mint","info"];
function thNextTab(list, current, dx){
  var i = list.indexOf(current);
  if(i < 0) return current;
  if(dx < 0) return list[Math.min(list.length - 1, i + 1)];
  return list[Math.max(0, i - 1)];
}
function thInitSwipe(){
  var main = document.querySelector("main");
  if(!main || main.__thSwipe) return;
  main.__thSwipe = true;
  var start = null;
  main.addEventListener("pointerdown", function(e){
    if(e.pointerType && e.pointerType !== "touch" && e.pointerType !== "mouse") return;
    var t = e.target;
    if(t && t.closest && t.closest("input,select,textarea,button,a,canvas,.swipe,.dexcar,.strip,.segtabs")) return;
    start = { x: e.clientX, y: e.clientY, t: performance.now() };
  });
  main.addEventListener("pointerup", function(e){
    if(!start) return;
    var s = start; start = null;
    var dx = e.clientX - s.x, dy = e.clientY - s.y;
    if(performance.now() - s.t < 700 && Math.abs(dx) > 80 && Math.abs(dx) > 2 * Math.abs(dy)){
      var cur = null;
      document.querySelectorAll("nav button").forEach(function(b){ if(b.classList.contains("on")) cur = b.dataset.tab; });
      if(!cur) return;
      var mine = thNextTab(TH_TABS, cur, dx), theirs = thNextTab(APP_TABS, cur, dx);
      if(mine !== theirs) window.goTab(mine);
    }
  });
  main.addEventListener("pointercancel", function(){ start = null; });
}

function thBoot(){
  if(!$("tab-house")) return; /* module loaded on a page without the tab */
  /* re-render when the tab is opened (data may have been refreshed) */
  try {
    if(typeof window.goTab === "function" && !window.goTab.__thWrapped){
      var orig = window.goTab;
      var wrapped = function(name){ orig(name); thClearPayloadView(); if(name === "house") thLoad(); };
      wrapped.__thWrapped = true;
      window.goTab = wrapped;
    }
  } catch(e) {}
  thInitSwipe();
  /* Delegated clicks: the app's CSP blocks inline event-handler attributes,
     so every House control is wired here, never with onclick in markup.
     Generated cards carry data-th-action / data-th-id / data-th-wallet.
     Bound on document because the profile form lives in the Wallet tab
     (#walletHouseProfile) while the feed lives in #tab-house. */
  if(!document.__thDelegated){
    document.__thDelegated = true;
    document.addEventListener("click", function(e){
      var t = e.target && e.target.closest ? e.target.closest("[data-th-action]") : null;
      if(!t) return;
      var a = t.getAttribute("data-th-action");
      if(a === "profile") thOpenProfile(t.getAttribute("data-th-wallet"));
      else if(a === "copy") thCopyText(t.getAttribute("data-th-text"), t);
      else if(a === "repost") thBuildRepost(t.getAttribute("data-th-id"));
      else if(a === "quote") thOpenQuote(t.getAttribute("data-th-id"));
      else if(a === "like") thToggleLike(t.getAttribute("data-th-id"), t);
      else if(a === "share") thSharePost(t.getAttribute("data-th-id"), t);
      else if(a === "avatar") thPickAvatar(t.getAttribute("data-th-a"));
      else if(a === "avatar-custom") thPickCustom(t.getAttribute("data-th-kind"), t.getAttribute("data-th-val"));
      else if(a === "back-feed"){
        /* v67: from the review panel, consume the pushed history entry so
           a later system back is not swallowed; the popstate handler
           brings the feed back. Everywhere else, show the feed directly. */
        if(thPayloadPushed && t.closest && t.closest("#th-view-payload")){ thPayloadPushed = false; try{ history.back(); }catch(e){ thShow("feed"); } }
        else thShow("feed");
      }
      else if(a === "download-payload") thDownloadPayload();
      else if(a === "retry-payload") {
        if(window._thPayload) thPayload(window._thPayload.name, window._thPayload.obj);
        else {
          try{
            var d = JSON.parse(localStorage.getItem("trenchswap.house.draft.v1") || "null");
            if(d) thPayload("post-" + Date.now() + ".json", d);
          }catch(e){}
        }
      }
      else if(a === "comment-retry") thBuildComment(t.getAttribute("data-th-id"), t);
      else if(a === "reload") thLoad();
      else if(a === "compose") thShow("post");
      else if(a === "callouts") thShow("callouts");
      else if(a === "refresh-feed") thRefreshFeed();
      else if(a === "toggle-follows") thToggleFollows();
      else if(a === "follow") thToggleFollow(t.getAttribute("data-th-wallet"));
      else if(a === "comments") thToggleComments(t.getAttribute("data-th-id"), t);
      else if(a === "comment-submit") thBuildComment(t.getAttribute("data-th-id"), t);
      else if(a === "ad300"){
        /* Booked-300 records carry link "park:" for the Park promo. That
           opens the in-app Park featured view, never a navigation to the
           literal string. Real URLs keep plain-anchor behavior. */
        if(t.getAttribute("data-th-link") === "park:"){
          e.preventDefault();
          if(typeof window.openParkView === "function"){ try{ window.openParkView(); }catch(err){} }
        }
      }
    });
    /* v67: system back while the review panel is open returns to the
       feed (the back press itself consumes the pushed state). Any other
       popstate is a no-op here: the panel is the only view that pushes. */
    window.addEventListener("popstate", function(){
      thPayloadPushed = false;
      if(thPayloadViewOpen()) thShow("feed");
    });
    /* Comment box counters on dynamically rendered threads. */
    document.addEventListener("input", function(e){
      var t = e.target;
      if(t && t.classList && t.classList.contains("th-cm-text")){
        var box = t.closest ? t.closest(".th-comments") : null;
        var c = box ? box.querySelector(".th-count") : null;
        if(c){ c.textContent = t.value.length + " / 280"; c.classList.toggle("th-over", t.value.length > 280); }
      }
    });
    /* Static form controls in the section HTML (also no inline handlers). */
    function bind(id, evt, fn){ var el = $(id); if(el) el.addEventListener(evt, fn); }
    bind("th-j-gen", "click", thGenCode);
    bind("th-j-biogen", "click", thBioIssue);
    bind("th-j-biocopy", "click", function(){ if(window._thBioCode) thCopyText(window._thBioCode, $("th-j-biocopy")); });
    bind("th-j-refcopy", "click", function(){ var c = $("th-j-refcode"); if(c && c.textContent) thCopyText(c.textContent, $("th-j-refcopy")); });
    bind("th-j-skip", "click", function(){
      var s = $("walletHouseProfile");
      if(s){ s.style.display = "none"; s.classList.add("th-hidden"); }
      var jv = $("th-view-join"); if(jv) jv.classList.add("th-hidden");
    });
    Array.prototype.forEach.call(document.querySelectorAll('input[name="th-j-method"]'), function(r){ r.addEventListener("change", thBioToggle); });
    bind("th-j-submit", "click", thBuildProfile);
    bind("th-p-submit", "click", thBuildPost);
    bind("th-c-submit", "click", thBuildCallout);
    bind("th-q-submit", "click", thBuildQuote);
    bind("th-p-text", "input", function(){ thCountChars("th-p-text", "th-p-count"); });
    bind("th-c-reason", "input", function(){ thCountChars("th-c-reason", "th-c-count"); });
    bind("th-q-text", "input", function(){ thCountChars("th-q-text", "th-q-count"); });
    bind("th-p-img", "change", thCheckMedia);
    bind("th-p-vid", "change", thCheckMedia);
    thEnsureRefRow();
  }
  /* The candidate deletes the .th-subnav row and its pills
     (th-tab-feed, th-tab-callouts, th-tab-join, th-tab-post,
     th-tab-advertise). No pill binds remain; thShow guards the pill
     lookup for any pill that is still present. */
  thInjectComposerNote();
  thLoad();
}

window.TrenchHouse = {
  load: thLoad, show: thShow, openProfile: thOpenProfile, openQuote: thOpenQuote,
  openProfileForm: thOpenProfileForm,
  buildRepost: thBuildRepost, buildQuote: thBuildQuote, toggleLike: thToggleLike,
  sharePost: thSharePost, copyText: thCopyText, genCode: thGenCode, buildProfile: thBuildProfile, bioCodeIssue: thBioIssue, bioCode: function(){ return window._thBioCode ? {code: window._thBioCode, issuedAt: window._thBioCodeIssuedAt} : null; }, bioMethod: thBioMethod,
  countChars: thCountChars, checkMedia: thCheckMedia, buildPost: thBuildPost,
  buildCallout: thBuildCallout, buildComment: thBuildComment, toggleComments: thToggleComments,
  pickAvatar: thPickAvatar, downloadPayload: thDownloadPayload,
  sendIntake: thSendIntake, prepareMedia: thPrepareMedia, isOwnWallet: thIsOwnWallet,
  getPayload: function(){ return window._thPayload || null; },
  refreshFeed: thRefreshFeed, toggleFollow: thToggleFollow, isFollowing: thIsFollowing,
  toggleFollows: thToggleFollows, followsOn: function(){ return followsOn; },
  getLikes: function(){ return JSON.parse(JSON.stringify(liked)); },
  getFollows: function(){ return follows.slice(); },
  feedItems: thFeedItems, scorePost: function(p){ return thPostScore(p); },
  countReplies: thCountReplies, booked300: thBooked300, ad300Card: thAd300Card,
  refCodeFor: thRefCode, deviceWallets: thDeviceWallets,
  renderAll: thRenderAll, initAuthors: thInitAuthors, initAvatars: thInitAvatars,
  setData: thSetData, getData: function(){ return DATA; },
  isLoaded: function(){ return loaded; }, hasFailed: function(){ return loadFailed; },
  tabOrder: function(){ return TH_TABS.slice(); },
  swipeNext: function(cur, dx){ return thNextTab(TH_TABS, cur, dx); }
};
if(document.readyState === "loading") document.addEventListener("DOMContentLoaded", thBoot);
else thBoot();
})();
