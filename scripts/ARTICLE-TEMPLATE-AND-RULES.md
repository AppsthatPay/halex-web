# TrenchNet News — Article Template and Publish Rules v2

Canonical template for ALL TrenchNet articles: Allen/JAK, Gemini Wire,
and the no-key Wire brief. Jeffrey's orders, 2027-01-01/02: professional,
real news outlet page for page, good read, never fake convergence.
**Any gate fails = publish nothing.** A held slot beats a wrong article.

## 0. One story = one event (hard gate, added after the Tulsa failure)

On 2027-01-02 the Wire merged three different Trump bill stories
(Chinese autos ban, parks repair backlog, Tulsa national monument)
because they shared the tokens Trump/signs/bill, and published a fake
"4 outlets converge" brief. That must never recur.

- Clustering requires the SAME EVENT, not a shared person or verb.
  Generic actors and process words (Trump, president, signs, bill, law,
  says, announces, court, deal...) never count as corroboration.
- Two headlines are the same event only if they share at least 3
  distinctive subject tokens, distinctive overlap is at least 0.25, and
  they share a proper entity or number when either carries one.
- Complete linkage: an item joins a cluster only if it is the same
  event as EVERY item already in it. No token-union chaining.
- Publish gate re-checks every pair in the cluster. Incoherent cluster
  is rejected and logged; the slot holds.
- Corroboration is a gate, never a headline. "N outlets converge" is
  banned in headlines, deks and body copy.
- Regression test with the exact three bill headlines lives in
  trenchbot.py self-test and must pass before any automation change ships.

## 1. Title templates

Pick the template that fits the story. Specific, searchable, honest.

- **Breaking/action:** `<Subject> <does what> <where/when>: <consequence>`
  Example: "US Strikes Iran Again After 'Nothing Imminent' Assurance"
- **Explainer:** `<Thing> Explained: <what readers need to know>`
- **Accountability/claim check:** `<Claim> vs. the Record: <verdict in plain words>`
- **History/milestone:** `<Place/Subject> <milestone>, <time span> After <event>`
- **Market:** `<Asset> at <price/level> as <driver>: <what it means>`
- Rules: 15-110 chars, original wording, subject + action + consequence,
  no clickbait the body cannot cash, no question headlines unless the
  article answers the question, no "outlets converge", no ALL CAPS,
  no em/en dashes. SEO title may tighten the H1; report both.

## 2. Subtitle/dek template

One or two sentences, 30-220 chars: **what happened, then why it matters.**
- Sentence 1: the news, with the key number or name.
- Sentence 2: the stake, the dispute, or what happens next.
- No throat-clearing ("In a shocking development"), no repeating the
  headline, no meta. If the dek could fit any story, rewrite it.

## 3. Article structure (same order, every article, every writer)

1. **Brand + nav** — glossy compact logo, uniform tabs, blue header
   (Jeffrey, 2027-01-02), white editorial body, black text, black links,
   charcoal visited. No purple mess, no purple block subtitles.
2. **Kicker** — section · topic · type (Analysis / News / History).
3. **H1** — per title templates above.
4. **Dek** — per dek template above.
5. **Byline/date** — Allen: `By JAK, TrenchNet News · Published <date> ·
   Updated <date>` plus short bio (LinkedIn, developer behind HALEX,
   blockchain since 2012; nothing culinary, ever). Wire/Gemini:
   `TrenchNet Wire · <date> · Reporting from N outlets, linked below`.
   Wire/Gemini NEVER uses JAK.
6. **Hero image + caption** — first of exactly 6 editorial image blocks.
   Caption describes content and credits the graphic/source. Never
   process captions ("created graphic").
7. **Key points card** — 3-5 bullets. Label verified facts, estimates
   and analysis as what they are.
8. **Lede nut graf** — who, what, when, where, why it matters, in the
   first two paragraphs. The reader who stops here still got the story.
9. **Body sections, ebb and flow order:**
   a. **What happened** — the event, in order, attributed.
   b. **Context and history** — how we got here, only what the reader needs.
   c. **The evidence** — documents, numbers, charts, primary sources.
   d. **The other side** — dispute, denial, opposing view, fairly stated.
   e. **Why it matters** — consequence for readers, money, safety, power.
   f. **What happens next** — dated next steps and decision points.
   4-7 sections, short headings, remaining 5 images interleaved.
   Full article 750-1100 words (hard gate 650-1400).
10. **What to watch next card** — 3-5 bullets: what would confirm, deny
    or change the story, with dates where known.
11. **Sources** — every outlet/document used, named, dated, linked
    (`rel="nofollow noopener"`). Reader checks the record in one tap.
12. **Watch** — one relevant verified YouTube embed (oEmbed-checked,
    title-relevant) with credit and Watch-on-YouTube fallback. If no
    verified relevant video exists, omit rather than embed junk.
13. **Author/footer line** — reader language only, no meta.

## 4. Storytelling / news-telling flow

- Inverted pyramid: most important fact first, detail after.
- One idea per paragraph. Short paragraphs. Concrete nouns, active verbs.
- Scenes and quotes only when sourced; never invent color.
- Transitions carry the reader: time, cause, contrast, consequence.
- Numbers get context: compared to what, over what period, whose estimate.
- Claims are attributed; verdicts are labelled (false / failed /
  unproven / overstated are different words for different things).
- End on what would change the story, not a summary of the summary.
- Opinion is allowed in analysis and labelled as analysis. News copy
  stays factual. JAK voice: direct, thoughtful, professional, factual.

## 5. Content creation guidelines

- Research first from primary/reputable sources. Verify every quote,
  number, date and name. Distinguish proven false vs unproven vs
  failed prediction. Never invent lies, quotes, numbers or outcomes.
- Every number in the article appears in source material (outlet count
  and current year excepted). Estimates labelled with their source.
  Single-outlet facts attributed to that outlet by name.
- Original writing: no copied headline (thin brief excepted: it uses
  the lead headline as a factual label), no copied 8-word run, no
  copied structure. Source bodies/images never republished.
- Images: exactly 6, editorial white/black/red graphics or real photos,
  large readable type, alt text, captions with credit, lazy below hero.
  No slogan posters, no small print, no purple junk.
- Chart rule: when a story turns on claims vs facts, one solid chart
  (dated rows, said vs happened, verdict) beats six decorative graphics.
- Ava readback on every new article: overview + full, article body
  only, tap to play, no autoplay. Link previews carry no audio.
- OG/Twitter: PNG 1200x630, never SVG. Per-story card when deployable,
  otherwise the live generic PNG. Fresh cache-bust share URLs.
- No raw markdown, no em/en dashes in copy, no first person in Wire
  copy, no security-weakness disclosure, no fake users or testimonials.

## 6. No-meta rule (hard fail)

Nothing published talks about how it was made or to Jeffrey: no "as an
AI", "created graphic/image", "guardrail", "staged", "worker", "phone
verdict", "source notes", "prompt", "TODO", no Jeffrey/Allen/chef
references in Wire/Gemini copy, no Allen-to-Jeffrey asides anywhere.

## 7. SEO / sharing

- Title tag, meta description = dek, canonical, robots index/follow,
  keywords 6-10 long-tail + short-tail, JSON-LD NewsArticle matching
  byline, OG + Twitter PNG card returning 200 image/png.
- Home/latest/stories index + sitemap + news sitemap updated on publish.
- Cache shake on every push: service worker version bump + cache-bust
  query on shared links, so phones see the newest build.

## 8. Slot, dedupe, hold rules

- Slots 10am / 5pm ET, 10pm ET check for a possible 3rd. Hard cap
  3 articles/day Allen + Wire combined. Wire runs 30 minutes after
  each slot and publishes only if that slot is missing.
- At least 3 distinct outlets on ONE event (4+ at 10pm), cluster
  coherence gate passed, not a duplicate of the prior 14 days.
- No strong story = publish nothing. Never filler, never convergence
  framing, never three stories wearing one headline.
- Allen credit guard: 10% or less weekly credits left = Allen holds,
  Wire/Gemini covers. Jeffrey's phone verdict gates sharing/marketing.

## 9. Pre-publish checklist (machine gates where possible)

1. Same-event cluster coherence, 3+ outlets. 2. Slot open, under cap.
3. Title/dek fit templates and length gates. 4. Structure order complete:
kicker, H1, dek, byline, hero, Key points, lede, sections, What to
watch, Sources. 5. Every number sourced; no copied 8-word run; no
invented URL. 6. No meta, no converge framing, no dashes. 7. Exactly 6
readable images with alt + captions. 8. Verified video or none.
9. SEO/OG PNG/JSON-LD complete. 10. Ava overview + full wired.
11. Rendered page re-validated whole before anything is written.
Any fail: fix once if obvious, otherwise hold and report plainly.

## 10. CLOUT (Social Trending Updates, 5x/day)
- Tab /trenchnet/clout/: Trending Online Social Behavior across X,
  Facebook, Instagram, Threads, TikTok, YouTube. Categories: Global,
  Business, Businesses, Technology, Breaking Announcements, Investor
  Calls, Market News on Social Networks, News Created by Posts Online.
- CLOUT updates are short sourced updates, separate from the 3/day
  article cap. Every item: platform, account, what posted, why it
  matters, engagement only if verified, original link, category,
  fact vs claim label. No invented posts or engagement numbers.
- Unattended lane: scripts/cloutbot.py via .github/workflows/
  clout-wire.yml at 7am/10am/1pm/4pm/7pm EST (UTC cron, EDT +1h).
  Sources: Google Trends RSS, CoinGecko trending, DexScreener social
  profiles. Gates: 6+ sourced items, all links present, not identical
  to last update, else publish nothing.
- Editorial lane (Allen): X/Facebook/Instagram post research with
  embeds. The bot never claims to read those platforms directly.
