# TrenchNet News — Article Template and Publish Rules

Canonical template for ALL automated TrenchNet articles: Allen automation
(JAK byline), Gemini Wire (TrenchNet Wire label), and the no-key Wire brief.
Jeffrey's order, 2027-01-01: professionally done, consistent looking,
high quality, real images, no meta talk. **Any gate fails = publish
nothing.** A held slot is always better than a wrong article.

## The template (same order, every article, every writer)

1. **Brand + nav** — TRENCHNET NEWS, Home / Stories / Curated news /
   Market / Reviews / Video / Subscribe. Glossy black / deep purple.
   No orange. Clean professional font (Inter/system), never informal.
2. **Headline** — original, never copied from a source. 15–110 chars.
   States the news plainly; no clickbait the body cannot cash.
3. **Dek** — one or two sentences, 30–220 chars, the whole story in brief.
4. **Byline line** — Allen articles: `By JAK · <date>` (+ short bio:
   LinkedIn, developer behind HALEX, blockchain since 2012; nothing
   culinary, ever). Gemini/Wire articles: `TrenchNet Wire · <date> ·
   Reporting from N outlets, linked below`. Wire/Gemini NEVER uses JAK.
   No-key fallback adds `Automated corroboration brief`.
5. **Hero image** — first of exactly 6 image blocks.
6. **Key points card** — 3–5 short bullets, framed block, readable type.
7. **Body** — 4–7 sections, each a clear heading + short paragraphs.
   Full article 750–1100 words (hard gate 650–1400). Remaining 5 image
   blocks interleaved through the body, never stacked at the top.
8. **What to watch next card** — 3–5 bullets: what would confirm, deny,
   or change the story.
9. **Sources** — every outlet used, named and linked (`rel="nofollow
   noopener"`). Reader can check the record in one tap.
10. **Watch** — one relevant, verified YouTube embed (oEmbed-checked,
    title-relevant), credited `Video: <title> · <author> via YouTube.`
11. **Footer line** — who synthesized what, in reader language only.

Read It audio stays **closed by default**; the speaker button opens it.
It must never cover article text on load.

## Readability rules (phone is ground truth)

- Body text 19px, line-height 1.75. Dek 1.18rem (1.28rem mobile).
- Framed/card blocks at least 1.22rem (1.24rem mobile), line-height
  1.7+, generous padding. No small-print framed blocks, ever.
- Captions 1.08rem+, reader-facing, describing the image content.
  Never process captions ("created graphic", "generated image").
- Image blocks: exactly 6, external files (not OG-only, not data-URI
  thumbnails), HTTP 200, 1200×630, large few-word text only: kicker
  2–3 words, max 3 lines, max 26 chars per line. If it cannot be read
  at arm's length on a phone, it does not publish.
- Alt text on every image. Lazy-load below the hero.

## Fact and originality rules

- Facts only from sources actually read. Never invent names, numbers,
  quotes, places, dates, or outcomes.
- Every number in the article must appear in the source material
  (outlet count and current year excepted). Estimates are labelled as
  estimates with their source. Allegations are attributed.
- Single-outlet facts are attributed to that outlet by name.
  Material facts cross-checked in 2+ outlets or a primary source.
- Original writing: no copied headline, no copied 8-word run from any
  source, no copied structure. Facts are free; sentences are not.
- Source article bodies/images are never republished. Headlines, dates,
  links, and short summaries are source notes only.
- No raw markdown, no raw HTML in writer output, no em/en dashes,
  no first person, no security-weakness disclosure, no fake users.

## No-meta rule (hard fail)

Nothing in the published page talks about how it was made or to Jeffrey:
no "as an AI", "created graphic/image", "guardrail", "proof", "staged",
"worker", "phone verdict", "source notes", "prompt", "TODO", no
Jeffrey/Allen/chef references in Wire/Gemini copy, no Allen-to-Jeffrey
asides in Allen copy. Captions and footers speak to readers only.

## SEO / sharing rules

- Title tag, meta description (= dek), canonical URL, robots index/follow.
- OG + Twitter card with PNG/SVG hero image that returns 200
  (article previews never rely on an image that 404s).
- JSON-LD NewsArticle: headline, description, datePublished/Modified,
  author (JAK person or TrenchNet Wire organization, matching byline),
  publisher TrenchNet News, image, mainEntityOfPage.
- Keywords: 6–10 phrases mixing long-tail and short-tail.
- Stories index card + sitemap entry added on publish; dedupe state
  recorded (date, slug, topic, URL, outlets, slot, mode).

## Slot, dedupe, and hold rules

- Slots 10am / 5pm ET, 10pm ET check for a possible 3rd. Hard cap
  3 articles/day across Allen + Wire combined. Wire runs 30 minutes
  after each slot and publishes only if that slot is still missing.
- 10pm third article: strong news only (4+ outlets corroborating one
  story) plus every other gate, else no third article.
- At least 3 distinct outlets on one story (slots 1–2). More than
  4 of the top-10 feeds down = hold.
- Dedupe against state + live listings: same slug/topic covered in the
  prior 14 days = skip, unless a major new development, labelled as an
  update and linking the prior piece.
- No strong story = publish nothing. Never filler.
- Allen credit guard: usage 90%+ of weekly limit (10% or less left) =
  Allen holds, Wire/Gemini covers. One lean lane.
- Jeffrey's phone verdict gates sharing/marketing. No social post
  unless Jeffrey ordered that run.

## Pre-publish checklist (all must pass, in code where possible)

1. Slot open and under the 3/day cap. 2. 3+ outlets (4+ at 10pm).
3. Not a duplicate. 4. Headline/dek/body within length gates, 4–7
sections, 8+ real paragraphs, no duplicate headings/paragraphs.
5. Every number sourced; no copied 8-word run; no invented URL.
6. No meta phrases. 7. Exactly 6 readable image blocks with alt text.
8. Key points + what-to-watch cards present. 9. Sources linked.
10. Verified relevant YouTube embed. 11. SEO/OG/JSON-LD complete.
12. Rendered page re-validated as a whole before anything is written.
Any fail: fix once if the fix is obvious, otherwise hold the slot and
report the blocker plainly. Never claim done from code alone.

## AVA READBACK (2027-01-01, Jeffrey approved sample)
- Every NEW article ships AvaMultilingualNeural overview + full read-back,
  article body only (never ads/tags/embeds/share/trending/captions/sources),
  tap-to-play, no autoplay. Overview = headline+dek+key points+what to watch.
- Render at publish: trenchnet_readback.py <story-dir> overview|full
  (emits audio-overview.b64 / audio-full*.b64 + tn-audio-overview/tn-audio meta).
- Player: Overview/Full selector in Read It, pre-rendered human audio first,
  device voice only as labeled fallback. Link previews cannot carry audio.
- OG card: PNG 1200x630 only, never SVG og:image; absolute https og:image +
  title/description/url/type/site_name + twitter summary_large_image.
