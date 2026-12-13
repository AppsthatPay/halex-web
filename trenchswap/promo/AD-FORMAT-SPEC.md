# TrenchSwap Ad Format Spec

Adopted 2026-12-13 after the $YHCTE ad shipped with cut-off text and a
backwards-looking wordmark. Every TrenchSwap ad, house or guest, follows
this spec. No exceptions, no one-off layouts.

## The two sizes

1. **Square: 300 x 300** (`square-300x300.svg`) - Market rotation slot.
2. **Banner: 1200 x 200** (`banner-1200x200.svg`) - global strip.

Claimed-page header art, when used: 1500 x 500, same rules below.

## Layout (square 300x300)

- Safe margin: **20px on all sides**. Nothing - text, logo, art edge -
  crosses x=20..280 or y=20..280 except the background fill.
- Top zone (y 20-150): project logo/art, centered, `object-fit: contain`
  behaviour. Never crop the logo, never stretch it, never slice a wide
  header into the square.
- Title zone: project name, one line, max 34px, bold, white.
- Ticker line: `$TICKER - Verified on TrenchSwap` only if it fits the
  safe width at 15px; otherwise shorten to `$TICKER - Verified`.
- Tagline: max 2 lines, 14px, each line measured to fit 260px.
  Wrap by hand. Never one long line.
- AD chip is added by the app at top-left; keep the top-left 56x28
  corner free of important art/text.

## Layout (banner 1200x200)

- Safe margin 24px. Logo left in a 176x152 contain box.
- Name 44px, ticker line 24px, tagline 20px, one line each, all
  measured to fit before the CTA.
- CTA pill right, inside safe margin, text measured to fit the pill.

## Hard rules

1. **Measure every text line before shipping.** Estimated width must be
   <= safe width. If it does not fit, shorten the words or drop the
   font size. Cut-off text is a failed ad.
2. **Art orientation check:** view the actual art at phone width before
   shipping. If a wordmark reads backwards, upside down, or confusing
   (example: $YHCTE header art, which is ETCHY reversed), do NOT use
   that wordmark in ads. Use the clean logo plus plain typed name.
3. Logo contain, never cover/crop/stretch. Background may bleed to edges.
4. Embed art as data URI in the SVG so the ad is one self-contained file.
5. Dark background matching the app (#050308 to #150826 family),
   project accent colour allowed.
6. Phone-width QA is mandatory: render at 360px wide (Galaxy A51 class)
   and eyeball it. Desktop QA alone does not pass an ad.
7. Same format for house and guest ads. A guest ad that breaks the
   format does not run until fixed.

## Checklist before an ad goes live

- [ ] 300x300 and 1200x200 both built to this spec
- [ ] Every text line measured inside safe margins
- [ ] Art viewed right-way-up and readable at phone width
- [ ] Logo uncropped, unstretched
- [ ] Rendered QA image at phone width checked by eye
- [ ] Live URL fetched after push and byte/content checked
