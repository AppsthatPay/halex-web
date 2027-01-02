#!/usr/bin/env python3
"""CLOUT Social Trending Update bot. Runs 5x/day on GitHub Actions.
Sources that work unattended without keys: Google Trends RSS (hot topics),
CoinGecko trending searches (market social signal), DexScreener newest
Solana social profiles. Gates: at least 6 items, every item has a source
link, deduped against the last update. Fail = publish nothing (exit 2).
Editorial CLOUT updates with X/Facebook/Instagram posts are Allen lane;
this bot never invents posts or engagement numbers."""
import argparse, datetime, json, pathlib, re, subprocess, sys
import xml.etree.ElementTree as ET

def fetch(url):
    return subprocess.check_output(["curl","-s","-m","25","-A","Mozilla/5.0",url])

def classify(t):
    t=t.lower()
    if any(k in t for k in ["bitcoin","crypto","solana","ethereum","stock","market","tariff","fed","earnings"]): return "Market News on Social Networks"
    if any(k in t for k in ["ai","grok","openai","google","apple","microsoft","nvidia","tesla","spacex","tech"]): return "Technology"
    if any(k in t for k in ["trump","iran","cuba","war","strike","president","congress"]): return "Breaking Announcements"
    if any(k in t for k in ["ceo","company","business","bank","investor"]): return "Business"
    return "Global"

def items():
    out=[]
    try:
        root=ET.fromstring(fetch("https://trends.google.com/trending/rss?geo=US"))
        ns={"ht":"https://trends.google.com/trending/rss"}
        for it in root.iter("item"):
            title=(it.findtext("title") or "").strip()
            traffic=it.findtext("ht:approx_traffic",namespaces=ns) or ""
            news=it.find("ht:news_item",namespaces=ns)
            link=""; ntitle=""
            if news is not None:
                link=news.findtext("ht:news_item_url",namespaces=ns) or ""
                ntitle=news.findtext("ht:news_item_title",namespaces=ns) or ""
            if title and link:
                out.append({"platform":"Google Trends","account":"Hot topics, United States",
                    "title":title,"what":ntitle or title,"why":"Search interest spiking now"+(f" ({traffic} searches)" if traffic else "")+".",
                    "engagement":traffic+" searches" if traffic else "","link":link,
                    "category":classify(title+" "+ntitle),"label":"Tracker signal"})
            if len(out)>=8: break
    except Exception as e: print("trends fail",e)
    try:
        d=json.loads(fetch("https://api.coingecko.com/api/v3/search/trending"))
        for c in d.get("coins",[])[:5]:
            i=c["item"]
            out.append({"platform":"CoinGecko","account":"Trending searches",
                "title":i["name"]+" ("+i["symbol"]+")","what":"Among the most searched coins on CoinGecko right now.",
                "why":"Retail search demand is a leading social signal for market moves.",
                "engagement":"Market cap rank "+str(i.get("market_cap_rank") or "-"),
                "link":"https://www.coingecko.com/en/coins/"+i["id"],
                "category":"Market News on Social Networks","label":"Tracker signal"})
    except Exception as e: print("coingecko fail",e)
    try:
        profs=json.loads(fetch("https://api.dexscreener.com/token-profiles/latest/v1"))
        n=0
        for p in profs:
            if p.get("chainId")!="solana": continue
            socials=[l.get("url") for l in p.get("links") or [] if l.get("url")]
            if not socials: continue
            out.append({"platform":"DexScreener","account":"New Solana social profile",
                "title":p["tokenAddress"][:8]+"...","what":(p.get("description") or "New token profile with social links.")[:180],
                "why":"Fresh social presence is where memecoin attention starts. Verify before trusting.",
                "engagement":"","link":p.get("url") or socials[0],
                "category":"Businesses","label":"Claim, unverified"})
            n+=1
            if n>=4: break
    except Exception as e: print("dex fail",e)
    seen=set(); ded=[]
    for i in out:
        k=i["title"].lower()
        if k in seen or not i["link"].startswith("http"): continue
        seen.add(k); ded.append(i)
    return ded

def main():
    ap=argparse.ArgumentParser(); ap.add_argument("--site",default="site"); ap.add_argument("--dry-run",action="store_true")
    a=ap.parse_args()
    found=items()
    print(f"CLOUT: {len(found)} sourced items")
    for i in found: print(" -",i["category"],"|",i["platform"],"|",i["title"])
    if len(found)<6:
        print("GATE HOLD: fewer than 6 sourced items, publish nothing."); return 2
    update={"at":datetime.datetime.now(datetime.timezone.utc).isoformat(),
            "title":"Social Trending Update","items":found[:14]}
    if a.dry_run:
        print("DRY RUN ok, nothing written."); return 0
    dest=pathlib.Path(a.site)/"trenchnet/clout/data.json"
    dest.parent.mkdir(parents=True,exist_ok=True)
    old=[]
    if dest.exists():
        try: old=json.loads(dest.read_text()).get("updates",[])
        except Exception: old=[]
    if old and [i["title"] for i in old[0]["items"]]==[i["title"] for i in update["items"]]:
        print("GATE HOLD: identical to last update."); return 2
    dest.write_text(json.dumps({"updates":[update]+old[:19]},indent=1))
    print("Wrote",dest); return 0

if __name__=="__main__":
    sys.exit(main())
