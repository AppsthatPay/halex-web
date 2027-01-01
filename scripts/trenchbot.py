#!/usr/bin/env python3
"""TrenchNet Wire: automated news, no Allen credits.

Runs on GitHub Actions or anywhere with Python 3.10+. Stdlib only.
With GEMINI_API_KEY set (GitHub Actions secret), Gemini writes a full
original article from source notes. Without a key, or on any Gemini/
validation failure, it falls back to the thin corroboration brief.

Copyright rule: only headlines, links, dates and short RSS summaries are
read from feeds; article bodies are never fetched. Summaries are source
notes for fact extraction only and are never republished verbatim. The
published piece is original synthesis, attributed and linked per outlet.

Quality gates (fail = publish nothing, exit 2):
  >=3 distinct outlets on one story cluster, not already covered,
  verified YouTube embed (oEmbed + title relevance), 6 generated images.
Canonical layout/rules: ARTICLE-TEMPLATE-AND-RULES.md (same template for
Allen/JAK, Gemini Wire, and the no-key brief). Rendered page is
re-validated as a whole before anything is written to the site.
"""
import argparse, html, json, os, re, sys, urllib.error, urllib.parse, urllib.request
import xml.etree.ElementTree as ET
from collections import Counter
from datetime import datetime, timezone
from pathlib import Path

FEEDS = [
    ("Reuters", "https://news.google.com/rss/search?q=site:reuters.com&hl=en-US&gl=US&ceid=US:en"),
    ("Associated Press", "https://news.google.com/rss/search?q=site:apnews.com&hl=en-US&gl=US&ceid=US:en"),
    ("BBC News", "https://feeds.bbci.co.uk/news/world/rss.xml"),
    ("CNN", "http://rss.cnn.com/rss/cnn_topstories.rss"),
    ("New York Times", "https://rss.nytimes.com/services/xml/rss/nyt/HomePage.xml"),
    ("Washington Post", "https://feeds.washingtonpost.com/rss/national"),
    ("Wall Street Journal", "https://feeds.a.dj.com/rss/RSSWorldNews.xml"),
    ("Bloomberg", "https://feeds.bloomberg.com/markets/news.rss"),
    ("CoinDesk", "https://www.coindesk.com/arc/outboundfeeds/rss/"),
    ("Cointelegraph", "https://cointelegraph.com/rss"),
]
STOP = set("the a an and or of to in on for with as at by from is are was were be been it its this that after before over under amid says said say new latest live update updates".split())
BOOST = set("bitcoin crypto ethereum solana etf sec trump war strike missile nuclear market stocks oil dollar fed inflation election court ban hack".split())
UA = {"User-Agent": "Mozilla/5.0 (compatible; TrenchNetWire/1.0)"}
BASE = "https://appsthatpay.github.io/halex-web/trenchnet"
# Schedule (Jeffrey, 2027-01-01): articles 10am + 5pm ET, 10pm ET check for
# a possible 3rd only on strong news. Allen automation is primary at those
# times; Wire runs 30 min after each slot as fallback and publishes only if
# that slot is still missing. Hard cap: 3 articles/day across both systems.
MAX_PER_DAY = 3

def slot_decision(count_today, slot):
    """slot 1/2/3 = 10am/5pm/10pm ET article. Publish only if fewer than
    `slot` articles exist today (slot missing) and under the daily cap."""
    return count_today < min(slot, MAX_PER_DAY)

def count_stories_today(stories_dir, date_str, now):
    """Count distinct story pages published today (Allen + Wire), by
    ISO datePublished or JAK/Wire byline date. This is the cross-system
    dedupe/cap counter; Wire state alone cannot see Allen articles."""
    if not stories_dir.exists():
        return 0
    byline = now.strftime("%B %-d, %Y")
    n = 0
    for page_path in stories_dir.glob("*/index.html"):
        try:
            text = page_path.read_text(errors="ignore")
        except OSError:
            continue
        if (f'"datePublished": "{date_str}"' in text
                or f'"datePublished":"{date_str}"' in text
                or re.search(r"By (?:JAK|TrenchNet)[^<]{0,40}" + re.escape(byline), text)
                or f"TrenchNet Wire · {date_str}" in text):
            n += 1
    return n

def infer_slot(now_utc):
    """Manual runs: map current ET hour to nearest slot (EST approx;
    workflow passes WIRE_SLOT explicitly on schedule)."""
    et_hour = (now_utc.hour - 5) % 24
    return 1 if et_hour < 14 else (2 if et_hour < 20 else 3)

def fetch(url, timeout=20):
    return urllib.request.urlopen(urllib.request.Request(url, headers=UA), timeout=timeout).read()

def clean_title(t, outlet):
    t = html.unescape(re.sub(r"<[^>]+>", "", t or "")).strip()
    t = re.sub(r"\s+-\s+[^-]{2,40}$", "", t) if "google" in outlet else t
    return re.sub(r"\s+", " ", t)

def parse_feed(outlet, url):
    items = []
    root = ET.fromstring(fetch(url))
    for it in root.iter("item"):
        title = clean_title(it.findtext("title"), "google" if "news.google" in url else outlet)
        link = (it.findtext("link") or "").strip()
        date = (it.findtext("pubDate") or "").strip()
        # Short RSS summary = source notes for fact extraction only.
        # Never republished verbatim; capped hard.
        summary = clean_title(it.findtext("description") or "", outlet)[:600]
        if title and link.startswith("http"):
            items.append({"outlet": outlet, "title": title, "link": link, "date": date, "summary": summary})
    return items[:40]

def tokens(title):
    return {w for w in re.findall(r"[a-z0-9$%]+", title.lower()) if len(w) > 2 and w not in STOP}

def cluster(items):
    clusters = []
    for it in items:
        tk = tokens(it["title"])
        best, bestscore = None, 0
        for c in clusters:
            inter = len(tk & c["tokens"]); union = len(tk | c["tokens"]) or 1
            score = inter / union
            if inter >= 3 and score > bestscore:
                best, bestscore = c, score
        if best:
            best["items"].append(it); best["tokens"] |= tk
        else:
            clusters.append({"items": [it], "tokens": set(tk)})
    for c in clusters:
        outlets = {i["outlet"] for i in c["items"]}
        c["outlets"] = outlets
        c["score"] = len(outlets) * 10 + len(c["items"]) + 3 * len(c["tokens"] & BOOST)
    return sorted(clusters, key=lambda c: -c["score"])

def slugify(text, date):
    s = re.sub(r"[^a-z0-9]+", "-", text.lower()).strip("-")[:70].strip("-")
    return f"{s}-{date}"

def youtube_embed(query, want_tokens):
    try:
        page = fetch("https://www.youtube.com/results?search_query=" + urllib.parse.quote(query), 25).decode("utf-8", "ignore")
        seen = []
        for vid in re.findall(r'"videoId":"([\w-]{11})"', page):
            if vid not in seen:
                seen.append(vid)
        for vid in seen[:6]:
            try:
                meta = json.loads(fetch(f"https://www.youtube.com/oembed?url=https://www.youtube.com/watch?v={vid}&format=json", 15))
            except Exception:
                continue
            overlap = len(tokens(meta.get("title", "")) & want_tokens)
            if overlap >= 2:
                return {"id": vid, "title": meta["title"], "author": meta.get("author_name", "")}
    except Exception as e:
        print("youtube lookup failed:", e)
    return None

def svg(path, kicker, lines, accent="#8b5cf6"):
    text = "".join(
        f'<text x="60" y="{250+i*92}" font-family="Arial,sans-serif" font-size="72" font-weight="800" fill="#ffffff">{html.escape(l)}</text>'
        for i, l in enumerate(lines[:4]))
    path.write_text(
        f'<svg xmlns="http://www.w3.org/2000/svg" width="1200" height="630" viewBox="0 0 1200 630">'
        f'<rect width="1200" height="630" fill="#0b0614"/><rect width="1200" height="14" fill="{accent}"/>'
        f'<text x="60" y="110" font-family="Arial,sans-serif" font-size="40" font-weight="800" fill="#c9a7ff">TRENCHNET NEWS · {html.escape(kicker)}</text>'
        f'{text}</svg>')

def wrap_words(text, n=22):
    words, lines, cur = text.split(), [], ""
    for w in words:
        if len(cur) + len(w) + 1 > n and cur:
            lines.append(cur); cur = w
        else:
            cur = f"{cur} {w}".strip()
    if cur:
        lines.append(cur)
    return lines[:4]


GEMINI_MODEL = os.environ.get("GEMINI_MODEL", "gemini-3.8-flash")
BANNED_META = ["as an ai", "created graphic", "created image",
               "generated image", "generated graphic", "guardrail",
               "jeffrey", "allen", "chef", "i cannot", "language model",
               "source notes", "prompt", "phone verdict", "staged",
               "worker report", "todo", "lorem"]

def source_notes(c):
    """Facts legally available: headlines, dates, short RSS summaries.
    Summaries are notes only; the prompt forbids copying their wording."""
    lines = []
    for i in sorted(c["items"], key=lambda x: x["outlet"]):
        lines.append(f"- Outlet: {i['outlet']} | Date: {i.get('date','')} | "
                     f"Headline: {i['title']} | Summary: {i.get('summary','') or '(none)'} | Link: {i['link']}")
    return "\n".join(lines)

def gemini_prompt(c, date_str):
    return f"""You are the TrenchNet News desk writer. Write a FULL, original news article for {date_str} from the source notes below.

HARD RULES:
- Use ONLY facts present in the source notes. Never invent names, numbers, quotes, places, dates or outcomes. If a fact is in only one outlet, attribute it to that outlet by name.
- Do NOT copy headline or summary wording. Facts are free; their sentences are not. Write every sentence yourself.
- No meta talk: never mention AI, prompts, source notes, graphics you made, Jeffrey, Allen, or chefs. No first person.
- Professional news voice, plain English, short paragraphs. 750-1100 words total.
- Structure (fixed TrenchNet template): strong original headline 15-110 chars (not copied), a dek 30-220 chars, 4-6 sections with short headings, key_points (3-5 short bullets), what_to_watch (3-5 bullets).
- image_lines: exactly 6 entries, each {{"kicker": "2-3 WORDS", "lines": ["short line", "short line"]}}; max 3 lines per image, max 26 characters per line, large readable few-word text only. No small print.
- seo_keywords: 6-10 search phrases, long-tail and short-tail mixed.
- Plain text only: no markdown, no HTML, no em dashes or en dashes, no duplicate headings or paragraphs.

SOURCE NOTES (headlines + short summaries from {len(c['outlets'])} outlets):
{source_notes(c)}

Return ONLY JSON: {{"headline": str, "dek": str, "sections": [{{"heading": str, "paragraphs": [str]}}], "key_points": [str], "what_to_watch": [str], "image_lines": [{{"kicker": str, "lines": [str]}}], "seo_keywords": [str]}}"""

def call_gemini(c, date_str):
    """Return validated article dict, or None -> thin-brief fallback.
    Mock: TRENCHBOT_GEMINI_MOCK_FILE=<json file> (tests only, never in workflow)."""
    mock = os.environ.get("TRENCHBOT_GEMINI_MOCK_FILE")
    if mock:
        try:
            data = json.loads(Path(mock).read_text())
            return data if validate_gemini(data, c) else None
        except Exception as e:
            print("gemini mock failed:", e); return None
    key = os.environ.get("GEMINI_API_KEY", "").strip()
    if not key:
        print("GEMINI: no GEMINI_API_KEY; thin-brief fallback.")
        return None
    body = json.dumps({
        "contents": [{"parts": [{"text": gemini_prompt(c, date_str)}]}],
        "generationConfig": {"responseMimeType": "application/json",
                             "temperature": 0.4, "maxOutputTokens": 8192},
    }).encode()
    url = f"https://generativelanguage.googleapis.com/v1beta/models/{GEMINI_MODEL}:generateContent"
    req = urllib.request.Request(url, data=body, method="POST", headers={
        "Content-Type": "application/json", "x-goog-api-key": key})
    try:
        resp = json.loads(urllib.request.urlopen(req, timeout=120).read())
        text = "".join(part.get("text", "") for part in
                       resp["candidates"][0]["content"]["parts"])
        data = json.loads(text)
    except Exception as e:
        # Never log the key or request body. Failure = fallback, not a crash.
        print("GEMINI failed (fallback to thin brief):", type(e).__name__, str(e)[:200])
        return None
    if not validate_gemini(data, c):
        print("GEMINI output failed validation gates; thin-brief fallback.")
        return None
    print(f"GEMINI full article accepted ({GEMINI_MODEL}).")
    return data

def validate_gemini(data, c):
    try:
        if not isinstance(data, dict):
            return False
        headline, dek = data["headline"].strip(), data["dek"].strip()
        sections = data["sections"]
        if not (15 <= len(headline) <= 110) or not (30 <= len(dek) <= 220) \
                or not (4 <= len(sections) <= 7):
            print("GEMINI gate: headline/dek/section count"); return False
        headings = [sec["heading"].strip() for sec in sections]
        if any(not (3 <= len(h) <= 80) for h in headings) \
                or len({h.lower() for h in headings}) != len(headings):
            print("GEMINI gate: headings"); return False
        paras = [p.strip() for sec in sections for p in sec["paragraphs"]]
        if len(paras) < 8 or any(len(p) < 40 for p in paras) \
                or len({p.lower() for p in paras}) != len(paras):
            print("GEMINI gate: paragraphs"); return False
        kp, ww = list(data.get("key_points", [])), list(data.get("what_to_watch", []))
        if not (3 <= len(kp) <= 5) or not (3 <= len(ww) <= 5) \
                or any(not (10 <= len(str(x).strip()) <= 220) for x in kp + ww):
            print("GEMINI gate: key points / what to watch"); return False
        kw = list(data.get("seo_keywords", []))
        if not (6 <= len(kw) <= 10) or any(not (3 <= len(str(x).strip()) <= 60) for x in kw):
            print("GEMINI gate: seo keywords"); return False
        plain = " ".join([headline, dek] + headings + paras + kp + ww)
        if re.search(r"(^|\s)(#{1,6}\s|\*\*|__|\[[^\]]+\]\()|<[a-z/][^>]*>|—|–", plain):
            print("GEMINI gate: markdown/HTML/dash"); return False
        words = len(" ".join([headline, dek] + paras +
                             list(data.get("key_points", [])) +
                             list(data.get("what_to_watch", []))).split())
        if not (650 <= words <= 1400):
            print(f"GEMINI gate: word count {words} outside 650-1400"); return False
        imgs = data.get("image_lines", [])
        if len(imgs) != 6:
            print("GEMINI gate: image count"); return False
        for im in imgs:
            lines = [str(x).strip() for x in im.get("lines", [])]
            if not (2 <= len(str(im.get("kicker", "")).strip()) <= 28) \
                    or not (1 <= len(lines) <= 3) \
                    or any(not (1 <= len(x) <= 26) for x in lines):
                print("GEMINI gate: image text too small/long"); return False
        blob = json.dumps(data).lower()
        if any(b in blob for b in BANNED_META):
            print("GEMINI gate: banned meta phrase"); return False
        if "http://" in blob or "https://" in blob:
            print("GEMINI gate: invented URL"); return False
        # Number gate: every number in the article must appear in source
        # notes (or be the outlet count / current year). Kills invented stats.
        src = source_notes(c)
        allowed = {n.replace(",", "") for n in re.findall(r"\d[\d,.]*", src)}
        allowed |= {str(len(c["outlets"])), str(datetime.now(timezone.utc).year)}
        for n in re.findall(r"\d[\d,.]*", " ".join([headline, dek] + paras)):
            if n.replace(",", "").rstrip(".") not in {a.rstrip(".") for a in allowed}:
                print("GEMINI gate: number not in sources:", n); return False
        # Copy gate: no 8-word run copied from any headline/summary.
        src_words = re.findall(r"[a-z0-9']+", src.lower())
        src_runs = {" ".join(src_words[i:i+8]) for i in range(len(src_words) - 7)}
        art_words = re.findall(r"[a-z0-9']+", " ".join(paras).lower())
        if any(" ".join(art_words[i:i+8]) in src_runs for i in range(len(art_words) - 7)):
            print("GEMINI gate: copied 8-word run from source"); return False
        return True
    except Exception as e:
        print("GEMINI validation error:", e); return False

def build_article(c, slug, date_str, video, gem=None):
    items = sorted(c["items"], key=lambda i: i["outlet"])
    lead = max(items, key=lambda i: len(tokens(i["title"])))
    outlets = sorted(c["outlets"])
    numbers = sorted({n for i in items for n in re.findall(r"\$?[\d][\d,.]*%?", i["title"])})
    entities = [w for w, n in Counter(w for i in items for w in re.findall(r"\b[A-Z][a-zA-Z]{2,}\b", i["title"])).most_common(8)]
    # Thin brief headline is original framing, never a copied source headline.
    headline = gem["headline"].strip() if gem else (
        f"{len(outlets)} outlets converge on the {entities[0]} story: what the record shows"
        if entities else f"{len(outlets)} outlets converge on one story: what the record shows")
    dek = gem["dek"].strip() if gem else (f"{len(outlets)} major outlets are reporting this story. TrenchNet Wire compared their headlines, "
           f"separated agreement from framing, and linked every source so you can check the record yourself.")
    src_rows = "".join(
        f'<li><strong>{html.escape(i["outlet"])}</strong>: <a href="{html.escape(i["link"])}" rel="nofollow noopener">{html.escape(i["title"])}</a></li>'
        for i in items)
    agree = ", ".join(sorted(c["tokens"] & BOOST)[:6]) or "the core event"
    num_line = ("Numbers named in the headlines: " + ", ".join(numbers) + ". Treat early figures as provisional until primary sources confirm them."
                if numbers else "No outlet headline carries a hard number yet. That usually means the facts are still moving.")
    ent_line = ("Names in the frame: " + ", ".join(entities) + "." if entities else "")
    title_e, dek_e = html.escape(headline), html.escape(dek)
    url = f"{BASE}/stories/{slug}/"
    ld = json.dumps({"@context": "https://schema.org", "@type": "NewsArticle", "headline": headline,
                     "description": dek, "datePublished": date_str, "dateModified": date_str,
                     "author": {"@type": "Organization", "name": "TrenchNet Wire"},
                     "publisher": {"@type": "Organization", "name": "TrenchNet News"},
                     "image": f"{url}hero.svg", "mainEntityOfPage": url})
    fig_files = ["hero.svg", "corroboration.svg", "timeline.svg", "numbers.svg", "sources.svg", "watch.svg"]
    if gem:
        figs = [(fig_files[i], " ".join(im["lines"])) for i, im in enumerate(gem["image_lines"])]
    else:
        figs = [("hero.svg", headline), ("corroboration.svg", f"{len(outlets)} outlets, one story. Corroboration is the first fact."),
                ("timeline.svg", "How the story surfaced across the wires."),
                ("numbers.svg", num_line), ("sources.svg", "Every source linked. Check the record yourself."),
                ("watch.svg", "What to watch next, and what would change the story.")]
    # Template: hero under byline, remaining 5 interleaved through body.
    fig_list = [f'<figure><img src="{f}" alt="{html.escape(cap)}" width="1200" height="630"'
                f'{" fetchpriority=\"high\"" if i == 0 else " loading=\"lazy\""}>'
                f'<figcaption>{html.escape(cap)}</figcaption></figure>'
                for i, (f, cap) in enumerate(figs)]
    hero_html = fig_list[0]
    if gem:
        kp = "".join(f"<li>{html.escape(x)}</li>" for x in gem["key_points"])
        ww = "".join(f"<li>{html.escape(x)}</li>" for x in gem["what_to_watch"])
        sec_parts = []
        for idx, sec in enumerate(gem["sections"]):
            sec_parts.append(f"<h2>{html.escape(sec['heading'])}</h2>" +
                             "".join(f"<p>{html.escape(p)}</p>" for p in sec["paragraphs"]))
            if idx + 1 < len(fig_list):
                sec_parts.append(fig_list[idx + 1])
        secs = "".join(sec_parts)
        # Sections < 6: remaining figures go before What to watch, still
        # spread through the article, never stacked under the hero.
        used = min(len(gem["sections"]) + 1, len(fig_list))
        secs += "".join(fig_list[used:])
        body_html = (f'<div class="card"><h2>Key points</h2><ul>{kp}</ul></div>{secs}'
                     f'<div class="card"><h2>What to watch next</h2><ul>{ww}</ul></div>'
                     f'<h2>Sources</h2><ul>{src_rows}</ul>'
                     f'<p>Reporting above is synthesized from the outlets linked here. '
                     f'Read the primary reporting for sourcing, caveats and corrections.</p>')
        meta_line = f"TrenchNet Wire · {date_str} · Reporting from {len(outlets)} outlets, linked below"
        foot_line = "TrenchNet Wire synthesizes reporting from the outlets linked above in original words. Facts belong to the sources; the writing is ours."
    else:
        body_html = None
        meta_line = f"TrenchNet Wire · {date_str} · Automated corroboration brief from {len(outlets)} outlets"
        foot_line = "TrenchNet Wire is an automated brief. It compares headlines from the outlets linked above and does not republish their reporting. Facts belong to the sources; the comparison is ours."
    thin_body = f"""<div class="card"><h2>Key points</h2><ul><li>{len(outlets)} major outlets are reporting the same story.</li><li>{html.escape(num_line)}</li><li>Every source is linked below so the record can be checked directly.</li></ul></div>
<p>This story is moving through {html.escape(", ".join(outlets))} at the same time. When that many newsrooms converge, the event itself is rarely in doubt. The fight is over framing: who acted, who pays, and what happens next. TrenchNet Wire reads the headlines against each other so the agreement and the spin are visible in one place.</p>
{fig_list[1]}
<div class="card"><h2>Where the outlets agree</h2><p>The shared core of the coverage is {html.escape(agree)}. Every outlet below is reporting the same underlying event, in its own words, with its own emphasis. {html.escape(num_line)} {html.escape(ent_line)}</p></div>
{fig_list[2]}
<h2>The record, outlet by outlet</h2><ul>{src_rows}</ul>
{fig_list[3]}
<p>Read the primary reporting before you share a screenshot of it. Headlines compress; the linked stories carry the sourcing, the caveats and the corrections. If an outlet updates its story, the link above is where the correction will land.</p>
{fig_list[4]}
<div class="card"><h2>What to watch next</h2><ul><li>Official confirmation or denial from the institutions named above.</li><li>Whether the early numbers hold, shrink or grow as primary documents appear.</li><li>Market and policy reaction in the next full trading session.</li><li>Corrections. A quiet edit is still a change in the record.</li></ul></div>
{fig_list[5]}"""
    if body_html is None:
        body_html = thin_body
    return headline, dek, f"""<!DOCTYPE html><html lang="en"><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>{title_e} | TrenchNet News</title><meta name="description" content="{dek_e}">
<meta property="og:site_name" content="TrenchNet News"><meta property="og:title" content="{title_e}">
<meta property="og:description" content="{dek_e}"><meta property="og:type" content="article">
<meta property="og:url" content="{url}"><meta property="og:image" content="{url}hero.svg">
<meta name="twitter:card" content="summary_large_image"><link rel="canonical" href="{url}">
<meta name="robots" content="index,follow,max-image-preview:large"><meta name="keywords" content="{html.escape(", ".join(gem.get("seo_keywords", [])) if gem else headline)}">
<script type="application/ld+json">{ld}</script>
<style>*{{box-sizing:border-box}}body{{background:#0b0614;color:#f2ecff;font-family:Inter,system-ui,sans-serif;margin:0;line-height:1.75;font-size:19px}}img{{max-width:100%;height:auto;border-radius:14px}}.wrap{{max-width:860px;margin:auto;padding:20px 18px 48px}}a{{color:#c9a7ff}}h1{{line-height:1.12;font-size:2.15rem}}.dek{{font-size:1.18rem;color:#d9ccff}}.brand{{font-weight:800;color:#fff;text-decoration:none}}.brand span{{color:#8b5cf6}}nav{{display:flex;flex-wrap:wrap;gap:8px 16px;margin:14px 0;padding:12px 0;border-top:1px solid #3a2a5e;border-bottom:1px solid #3a2a5e}}.card{{background:#160d2b;border:2px solid #5b3ea8;border-radius:16px;padding:24px 22px;margin:28px 0;font-size:1.22rem;line-height:1.75}}.card li{{margin:14px 0}}.meta{{color:#b7a8d9}}figure{{margin:24px 0}}figcaption{{color:#e6dcff;font-size:1.08rem;line-height:1.55;padding:10px 2px}}.video{{position:relative;padding-top:56.25%}}.video iframe{{position:absolute;inset:0;width:100%;height:100%;border:0;border-radius:14px}}@media(max-width:640px){{h1{{font-size:2.35rem}}.dek{{font-size:1.28rem}}.card{{font-size:1.24rem;padding:22px 18px}}figure{{margin:28px -4px}}img{{width:100%}}}}</style>
<link rel="stylesheet" href="../../assets/newsroom.css"><link rel="manifest" href="../../manifest.webmanifest">
<meta name="theme-color" content="#05030c"></head><body><div class="wrap">
<a class="brand" href="../../">TRENCH<span>NET</span> NEWS</a>
<nav><a href="../../">Home</a><a href="../">Stories</a><a href="../../news/">Curated news</a><a href="../../market/">Market</a><a href="../../reviews/">Reviews</a><a href="../../video/">Video</a><a href="../../subscribe/">Subscribe</a></nav>
<h1>{title_e}</h1><p class="dek">{dek_e}</p>
<p class="meta">{meta_line}</p>
{hero_html}
{body_html}
<h2>Watch</h2><div class="video"><iframe src="https://www.youtube-nocookie.com/embed/{video['id']}" title="{html.escape(video['title'])}" loading="lazy" allowfullscreen></iframe></div>
<p class="meta">Video: {html.escape(video['title'])} · {html.escape(video['author'])} via YouTube.</p>
<p class="meta">{foot_line}</p>
</div><script src="../../assets/newsroom.js" defer></script></body></html>"""


def validate_rendered(page, headline, video, outlets):
    """Final whole-page gate, run before anything is written/published.
    Template order, readability CSS, SEO, images, sources, video, no meta
    in our own copy (source headlines in the Sources list are exempt)."""
    checks = [
        ("h1", page.count("<h1>") == 1 and html.escape(headline) in page),
        ("dek", 'class="dek"' in page),
        ("byline-wire", "TrenchNet Wire ·" in page and "By JAK" not in page),
        ("figures", page.count("<figure>") == 6 and page.count("<figcaption>") == 6),
        ("alt", len(re.findall(r'<img src="[^"]+\.svg" alt="[^"]+"', page)) == 6),
        ("hero-first", page.find("hero.svg") < page.find("Key points")),
        ("key-points", "Key points" in page),
        ("what-to-watch", "What to watch next" in page),
        ("sources", "Sources" in page or "outlet by outlet" in page),
        ("source-links", page.count('rel="nofollow noopener"') >= len(outlets)),
        ("video", f"youtube-nocookie.com/embed/{video['id']}" in page),
        ("seo", all(x in page for x in ['rel="canonical"', 'property="og:title"',
                 'property="og:image"', 'name="twitter:card"',
                 'application/ld+json', '"@type": "NewsArticle"'])),
        ("readable", "font-size:19px" in page and "font-size:1.22rem" in page
                     and "font-size:1.24rem" in page and "font-size:1.08rem" in page),
        ("no-markdown", "## " not in page and "**" not in page),
    ]
    # Meta check on our copy only: strip the Sources list (source titles).
    own = re.sub(r"<h2>(?:Sources|The record, outlet by outlet)</h2><ul>.*?</ul>",
                 "", page, flags=re.S).lower()
    checks.append(("no-meta", not any(b in own for b in BANNED_META)))
    failed = [name for name, ok in checks if not ok]
    if failed:
        print("RENDER GATE FAIL:", ", ".join(failed))
    return not failed

def self_test():
    """Offline proof: (1) mock Gemini full article passes gates + renders,
    (2) no key + no mock = thin fallback, (3) bad output rejected."""
    items = [
        {"outlet": o, "title": t, "link": "https://example.com/x", "date": "Fri, 01 Jan 2027",
         "summary": sm}
        for o, t, sm in [
            ("Reuters", "Harbor bridge reopens after storm repairs finish", "Crews finished repairs and the harbor bridge reopened to traffic on Friday after storm damage closed it."),
            ("BBC News", "Bridge linking harbor towns opens again following storm", "The bridge between the harbor towns reopened Friday, restoring the main road link after storm repairs."),
            ("CNN", "Traffic returns to harbor bridge after storm closure", "Drivers crossed the harbor bridge again Friday as officials lifted the storm closure.")]]
    c = {"items": items, "outlets": {i["outlet"] for i in items}, "tokens": set()}
    gem = call_gemini(c, "2027-01-01")
    if os.environ.get("TRENCHBOT_GEMINI_MOCK_FILE"):
        assert gem, "mock Gemini article should pass gates"
        headline, dek, page = build_article(c, "self-test-2027-01-01", "2027-01-01",
                                            {"id": "dQw4w9WgXcQ", "title": "t", "author": "a"}, gem)
        assert headline == gem["headline"] and "Key points" in page and page.count("<figure>") == 6
        vid = {"id": "dQw4w9WgXcQ", "title": "t", "author": "a"}
        assert validate_rendered(page, headline, vid, c["outlets"])
        # Images interleaved: hero before Key points, last figure after body start.
        assert page.find("hero.svg") < page.find("Key points") < page.rfind("<figure>")
        print(f"SELF-TEST mock-gemini PASS: full article, {len(page)} bytes, 6 figures, template gate")
        # Thin brief: original headline + same template gate.
        th, td, tpage = build_article(c, "self-test-thin-2027-01-01", "2027-01-01", vid, None)
        assert th not in {i["title"] for i in items}
        assert validate_rendered(tpage, th, vid, c["outlets"])
        print("SELF-TEST thin-template PASS: original headline, same layout/gates")
        # Bad writer output: meta / tiny image text / markdown all rejected.
        import copy
        for mutate in (lambda d: d.update(dek=d["dek"] + " Created graphic for Jeffrey."),
                       lambda d: d["image_lines"][0].update(lines=["x" * 40]),
                       lambda d: d["sections"][0].update(heading="## Bad heading")):
            bad = copy.deepcopy(gem); mutate(bad)
            assert not validate_gemini(bad, c)
        print("SELF-TEST writer-rules PASS: meta, image text, markdown rejected")
    saved = os.environ.pop("GEMINI_API_KEY", None)
    saved_mock = os.environ.pop("TRENCHBOT_GEMINI_MOCK_FILE", None)
    try:
        assert call_gemini(c, "2027-01-01") is None, "no key must fall back"
        print("SELF-TEST no-key PASS: thin-brief fallback")
        bad = {"headline": "x" * 20, "dek": "y" * 40, "sections": [], "key_points": [],
               "what_to_watch": [], "image_lines": []}
        assert not validate_gemini(bad, c)
        print("SELF-TEST bad-output PASS: rejected")
        assert slot_decision(0,1) and not slot_decision(1,1)
        assert slot_decision(1,2) and not slot_decision(2,2)
        assert slot_decision(2,3) and not slot_decision(3,3)
        print("SELF-TEST schedule PASS: 10am/5pm slots + 10pm 3rd, max 3/day")
    finally:
        if saved: os.environ["GEMINI_API_KEY"] = saved
        if saved_mock: os.environ["TRENCHBOT_GEMINI_MOCK_FILE"] = saved_mock
    return 0

def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--site", default=".", help="gh-pages checkout root (contains trenchnet/)")
    ap.add_argument("--state", default="trenchnet/wire-state.json")
    ap.add_argument("--dry-run", action="store_true", help="write to ./out instead of the site")
    ap.add_argument("--self-test", action="store_true",
                    help="offline test: mock Gemini (env file) + no-key fallback, publish nothing")
    args = ap.parse_args()
    if args.self_test:
        return self_test()
    now = datetime.now(timezone.utc)
    date_str = now.strftime("%Y-%m-%d")
    items, failed = [], []
    for outlet, url in FEEDS:
        try:
            got = parse_feed(outlet, url); items += got
            print(f"{outlet}: {len(got)} headlines")
        except Exception as e:
            failed.append(outlet); print(f"{outlet}: FAILED {e}")
    if len(failed) > 4:
        print("GATE FAIL: too many feeds down", failed); return 2
    site = Path("out") if args.dry_run else Path(args.site)
    state_path = site / args.state if not args.dry_run else Path("out/wire-state.json")
    state = json.loads(state_path.read_text()) if state_path.exists() else {"covered": []}
    slot = int(os.environ.get("WIRE_SLOT") or infer_slot(now))
    slot = max(1, min(3, slot))
    covered = {c.get("slug") for c in state["covered"]}
    covered_tokens = [tokens(c.get("topic", "")) for c in state["covered"]]
    stories_dir = site / "trenchnet/stories"
    # SLOT + CAP gate: max 3/day across Allen + Wire; Wire fills only a
    # missing slot (10am=1st, 5pm=2nd, 10pm=3rd). Dry-run uses Wire state.
    if "--force" not in sys.argv:
        if args.dry_run:
            count_today = sum(1 for c in state["covered"] if c.get("date") == date_str)
        else:
            count_today = max(count_stories_today(stories_dir, date_str, now),
                              sum(1 for c in state["covered"] if c.get("date") == date_str))
        print(f"slot={slot} articles_today={count_today} cap={MAX_PER_DAY}")
        if not slot_decision(count_today, slot):
            print("GATE HOLD: slot already filled or daily cap reached."); return 2
    existing = {p.name for p in stories_dir.iterdir()} if stories_dir.exists() else set()
    for c in cluster(items):
        # 10pm 3rd article: strong news only (>=4 outlets corroborating).
        if len(c["outlets"]) < (4 if slot == 3 else 3):
            continue
        lead = max(c["items"], key=lambda i: len(tokens(i["title"])))
        slug = slugify(lead["title"], date_str)
        if slug in covered or slug in existing:
            continue
        if any(len(tokens(lead["title"]) & t) >= 4 for t in covered_tokens):
            continue
        video = youtube_embed(lead["title"], tokens(lead["title"]))
        if not video:
            print("GATE HOLD: no verified YouTube embed for", lead["title"]); continue
        gem = call_gemini(c, date_str)
        headline, dek, page = build_article(c, slug, date_str, video, gem)
        if not validate_rendered(page, headline, video, c["outlets"]):
            print("GATE HOLD: rendered page failed template rules; nothing published.")
            return 2
        dest = stories_dir / slug; dest.mkdir(parents=True, exist_ok=True)
        (dest / "index.html").write_text(page)
        if gem:
            for fname, im in zip(["hero.svg","corroboration.svg","timeline.svg","numbers.svg","sources.svg","watch.svg"], gem["image_lines"]):
                svg(dest / fname, im["kicker"].upper()[:28], [str(x)[:26] for x in im["lines"][:4]])
        else:
            svg(dest / "hero.svg", "WIRE BRIEF", wrap_words(headline))
            svg(dest / "corroboration.svg", "CORROBORATION", [f"{len(c['outlets'])} outlets.", "One story."])
            svg(dest / "timeline.svg", "TIMELINE", ["The story", "surfaces."])
            svg(dest / "numbers.svg", "NUMBERS", ["Early figures.", "Check them."])
            svg(dest / "sources.svg", "SOURCES", ["Every source", "linked."])
            svg(dest / "watch.svg", "WATCH NEXT", ["What changes", "the story."])
        # stories index card
        idx = stories_dir / "index.html"
        if idx.exists():
            s = idx.read_text()
            card = (f'<div class="card"><p class="tag">Wire</p><h2><a href="{slug}/">{html.escape(headline)}</a></h2>'
                    f'<p>{html.escape(dek)}</p><img src="{slug}/hero.svg" alt="{html.escape(headline)}" width="1200" height="630" loading="lazy"></div>\n')
            anchor = "<h1>TrenchNet stories</h1>"
            if anchor in s and slug not in s:
                idx.write_text(s.replace(anchor, anchor + card, 1))
        sm = site / "trenchnet/sitemap.xml"
        if sm.exists() and slug not in sm.read_text():
            s = sm.read_text()
            sm.write_text(s.replace("</urlset>", f"<url><loc>{BASE}/stories/{slug}/</loc><lastmod>{date_str}</lastmod></url></urlset>"))
        state["covered"].append({"date": date_str, "slug": slug, "topic": headline,
                                  "url": f"{BASE}/stories/{slug}/", "outlets": sorted(c["outlets"]),
                                  "slot": slot, "mode": "gemini-full" if gem else "thin-brief",
                                  "model": GEMINI_MODEL if gem else None})
        state_path.parent.mkdir(parents=True, exist_ok=True)
        state_path.write_text(json.dumps(state, indent=1))
        print(json.dumps({"published": slug, "headline": headline, "outlets": sorted(c["outlets"]),
                          "mode": "gemini-full" if gem else "thin-brief",
                          "video": video["id"], "feeds_failed": failed}))
        return 0
    print(f"GATE HOLD: no cluster passed all gates for slot {slot}. Nothing published.")
    return 2

if __name__ == "__main__":
    sys.exit(main())
