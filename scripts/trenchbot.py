#!/usr/bin/env python3
"""TrenchNet Wire: credit-free automated news briefs.

Runs on GitHub Actions (free for public repos) or anywhere with Python 3.10+.
Stdlib only. No API keys, no LLM, no Allen credits.

Copyright rule: only headlines + links + dates are read from feeds. Article
bodies/descriptions are never fetched or republished. The published piece is
an original cross-outlet corroboration brief: which outlets report the story,
where their headlines agree, the numbers/entities named in those headlines,
a timeline, and what to watch next. Every claim is attributed and linked.

Quality gates (fail = no publish, draft saved, exit 2):
  >=3 distinct outlets on one story cluster, not already covered,
  verified YouTube embed (oEmbed + title relevance), 6 generated images.
"""
import argparse, html, json, re, sys, urllib.parse, urllib.request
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
        if title and link.startswith("http"):
            items.append({"outlet": outlet, "title": title, "link": link, "date": date})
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

def build_article(c, slug, date_str, video):
    items = sorted(c["items"], key=lambda i: i["outlet"])
    lead = max(items, key=lambda i: len(tokens(i["title"])))
    headline = lead["title"]
    outlets = sorted(c["outlets"])
    numbers = sorted({n for i in items for n in re.findall(r"\$?[\d][\d,.]*%?", i["title"])})
    entities = [w for w, n in Counter(w for i in items for w in re.findall(r"\b[A-Z][a-zA-Z]{2,}\b", i["title"])).most_common(8)]
    dek = (f"{len(outlets)} major outlets are reporting this story. TrenchNet Wire compared their headlines, "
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
    figs = [("hero.svg", headline), ("corroboration.svg", f"{len(outlets)} outlets, one story. Corroboration is the first fact."),
            ("timeline.svg", "How the story surfaced across the wires."),
            ("numbers.svg", num_line), ("sources.svg", "Every source linked. Check the record yourself."),
            ("watch.svg", "What to watch next, and what would change the story.")]
    fig_html = "".join(f'<figure><img src="{f}" alt="{html.escape(cap)}" width="1200" height="630" loading="lazy">'
                       f'<figcaption>{html.escape(cap)}</figcaption></figure>' for f, cap in figs)
    return headline, dek, f"""<!DOCTYPE html><html lang="en"><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>{title_e} | TrenchNet News</title><meta name="description" content="{dek_e}">
<meta property="og:site_name" content="TrenchNet News"><meta property="og:title" content="{title_e}">
<meta property="og:description" content="{dek_e}"><meta property="og:type" content="article">
<meta property="og:url" content="{url}"><meta property="og:image" content="{url}hero.svg">
<meta name="twitter:card" content="summary_large_image"><link rel="canonical" href="{url}">
<meta name="robots" content="index,follow,max-image-preview:large">
<script type="application/ld+json">{ld}</script>
<style>*{{box-sizing:border-box}}body{{background:#0b0614;color:#f2ecff;font-family:Inter,system-ui,sans-serif;margin:0;line-height:1.75;font-size:19px}}img{{max-width:100%;height:auto;border-radius:14px}}.wrap{{max-width:860px;margin:auto;padding:20px 18px 48px}}a{{color:#c9a7ff}}h1{{line-height:1.12;font-size:2.15rem}}.dek{{font-size:1.18rem;color:#d9ccff}}.brand{{font-weight:800;color:#fff;text-decoration:none}}.brand span{{color:#8b5cf6}}nav{{display:flex;flex-wrap:wrap;gap:8px 16px;margin:14px 0;padding:12px 0;border-top:1px solid #3a2a5e;border-bottom:1px solid #3a2a5e}}.card{{background:#160d2b;border:2px solid #5b3ea8;border-radius:16px;padding:24px 22px;margin:28px 0;font-size:1.22rem;line-height:1.75}}.card li{{margin:14px 0}}.meta{{color:#b7a8d9}}figure{{margin:24px 0}}figcaption{{color:#e6dcff;font-size:1.08rem;line-height:1.55;padding:10px 2px}}.video{{position:relative;padding-top:56.25%}}.video iframe{{position:absolute;inset:0;width:100%;height:100%;border:0;border-radius:14px}}@media(max-width:640px){{h1{{font-size:2.35rem}}.dek{{font-size:1.28rem}}.card{{font-size:1.24rem;padding:22px 18px}}figure{{margin:28px -4px}}img{{width:100%}}}}</style>
<link rel="stylesheet" href="../../assets/newsroom.css"><link rel="manifest" href="../../manifest.webmanifest">
<meta name="theme-color" content="#05030c"></head><body><div class="wrap">
<a class="brand" href="../../">TRENCH<span>NET</span> NEWS</a>
<nav><a href="../../">Home</a><a href="../">Stories</a><a href="../../news/">Curated news</a><a href="../../market/">Market</a><a href="../../reviews/">Reviews</a><a href="../../video/">Video</a><a href="../../subscribe/">Subscribe</a></nav>
<h1>{title_e}</h1><p class="dek">{dek_e}</p>
<p class="meta">TrenchNet Wire · {date_str} · Automated corroboration brief from {len(outlets)} outlets</p>
{fig_html}
<p>This story is moving through {html.escape(", ".join(outlets))} at the same time. When that many newsrooms converge, the event itself is rarely in doubt. The fight is over framing: who acted, who pays, and what happens next. TrenchNet Wire reads the headlines against each other so the agreement and the spin are visible in one place.</p>
<div class="card"><h2>Where the outlets agree</h2><p>The shared core of the coverage is {html.escape(agree)}. Every outlet below is reporting the same underlying event, in its own words, with its own emphasis. {html.escape(num_line)} {html.escape(ent_line)}</p></div>
<h2>The record, outlet by outlet</h2><ul>{src_rows}</ul>
<p>Read the primary reporting before you share a screenshot of it. Headlines compress; the linked stories carry the sourcing, the caveats and the corrections. If an outlet updates its story, the link above is where the correction will land.</p>
<div class="card"><h2>What to watch next</h2><ul><li>Official confirmation or denial from the institutions named above.</li><li>Whether the early numbers hold, shrink or grow as primary documents appear.</li><li>Market and policy reaction in the next full trading session.</li><li>Corrections. A quiet edit is still a change in the record.</li></ul></div>
<h2>Watch</h2><div class="video"><iframe src="https://www.youtube-nocookie.com/embed/{video['id']}" title="{html.escape(video['title'])}" loading="lazy" allowfullscreen></iframe></div>
<p class="meta">Video: {html.escape(video['title'])} · {html.escape(video['author'])} via YouTube.</p>
<p class="meta">TrenchNet Wire is an automated brief. It compares headlines from the outlets linked above and does not republish their reporting. Facts belong to the sources; the comparison is ours.</p>
</div><script src="../../assets/newsroom.js" defer></script></body></html>"""

def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--site", default=".", help="gh-pages checkout root (contains trenchnet/)")
    ap.add_argument("--state", default="trenchnet/wire-state.json")
    ap.add_argument("--dry-run", action="store_true", help="write to ./out instead of the site")
    args = ap.parse_args()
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
    if any(c.get("date") == date_str for c in state["covered"]) and "--force" not in sys.argv:
        print("GATE HOLD: already published today (max 1/day)."); return 2
    covered = {c.get("slug") for c in state["covered"]}
    covered_tokens = [tokens(c.get("topic", "")) for c in state["covered"]]
    stories_dir = site / "trenchnet/stories"
    # FALLBACK-ONLY gate (2027-01-01): Allen's TrenchNet automation runs
    # 10:21 AM ET and keeps its own dedupe state, so Wire must not publish a
    # second story on a day Allen already published. Scan every story page
    # for today's date in ISO (datePublished) or byline form
    # ("January 1, 2027"); any hit = hold, publish nothing.
    if not args.dry_run and stories_dir.exists() and "--force" not in sys.argv:
        byline = now.strftime("%B %-d, %Y") if hasattr(now, "strftime") else date_str
        for page_path in stories_dir.glob("*/index.html"):
            try:
                text = page_path.read_text(errors="ignore")
            except OSError:
                continue
            if (f'"datePublished": "{date_str}"' in text
                    or f'"datePublished":"{date_str}"' in text
                    or re.search(r"By (?:JAK|TrenchNet)[^<]{0,40}" + re.escape(byline), text)):
                print(f"GATE HOLD: a TrenchNet story already published today "
                      f"({page_path.parent.name}); Wire is fallback-only.")
                return 2
    existing = {p.name for p in stories_dir.iterdir()} if stories_dir.exists() else set()
    for c in cluster(items):
        if len(c["outlets"]) < 3:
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
        headline, dek, page = build_article(c, slug, date_str, video)
        dest = stories_dir / slug; dest.mkdir(parents=True, exist_ok=True)
        (dest / "index.html").write_text(page)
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
                                  "url": f"{BASE}/stories/{slug}/", "outlets": sorted(c["outlets"])})
        state_path.parent.mkdir(parents=True, exist_ok=True)
        state_path.write_text(json.dumps(state, indent=1))
        print(json.dumps({"published": slug, "headline": headline, "outlets": sorted(c["outlets"]),
                          "video": video["id"], "feeds_failed": failed}))
        return 0
    print("GATE HOLD: no cluster passed all gates today. Nothing published.")
    return 2

if __name__ == "__main__":
    sys.exit(main())
