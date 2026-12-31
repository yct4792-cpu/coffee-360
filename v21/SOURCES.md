# Coffee 360 V2.1 — latte art sources and what each one supports

Read Dec 30, 2026. Nothing here was checked by a barista, filmed, or tried by a learner. Every lesson stays
"Pending real-cup validation / 尚待实杯验证". Lessons whose technique we could not match to a professional
source are labelled "Concept / 示意" in the app.

## Training sources read for the pour model

| Key | Source | What it supports in the model | Limits |
|---|---|---|---|
| clive-heart | Clive Coffee, How to pour a heart — https://clivecoffee.com/blogs/learn/latte-art-how-to-pour-a-heart | Start about 4 in (≈10 cm) up; cup angled toward the pitcher; at half to three-quarters full bring the spout as close as possible; "the white shape appears in front of the spout"; pour steadily without other movement; near full lift a few inches and strike through in one motion. Used for: base height, lowering at ~half full, foam surfacing ahead of the impact, hold-still circle, lift-then-cut. | Written guide, no measured flow, cup size or timings. The model's 9 cm base and 0.9 cm design height are nominal. |
| clive-mistakes | Clive Coffee, The top 6 latte art mistakes — https://clivecoffee.com/blogs/learn/the-top-6-latte-art-mistakes | High to incorporate, low to draw, high to strike through; speed problems; over-aggressive wiggle ("pretend there's a marble in your pitcher"); strike through when nearly full and upright, to the far side. Used for: mistake demos (too high, too fast), ripple-heart cue, cut timing. | Qualitative only. |
| prima-guide | Prima Coffee, The complete guide to pouring latte art — https://prima-coffee.com/blog/the-complete-guide-to-pouring-latte-art/ | Cup tilt 30–45°; pour low and fast to start the design; heart starts above centre; tulip slides dots into the previous one; rosetta wiggle from the fingers, not the wrist; rosetta waves drawn back, pause, small heart, cut through. Used for: cup tilt at the start (30°), tulip push sequence, rosetta finger wiggle and centre start, rosetta-with-heart. | Does not say whether the flow stops between tulip dots; the model stops it, as TEACHING.md asks. No measured wiggle width or frequency: the model's 3 Hz and 2.5 cm are nominal. |
| prima-video | Prima Coffee video overview — https://prima-coffee.com/learn/video/blog/video-overview-how-to-pour-latte-art/how-pour-latte-art-overview | Listed as a further reference for the rosetta. | Not watched frame by frame; nothing in the model was taken from it. |
| flower-study | V2.1 package Flower.html (shape study) | Order of the etched flower: eight dots from 12 o'clock, centre dot, inward pulls with a lift between petals, 4 petals + 4 dots at 50%. Chocolate web: 4-turn spiral, 8 diameters at i·π/8, ±0.84, odd passes reversed (START.md). | A shape interpolation, not a measured pour. |

## Content sources checked for the V2.1 fixes

- US FDA, What you need to know about egg safety — https://www.fda.gov/food/buy-store-serve-safe-food/what-you-need-know-about-egg-safety
  Used for egg coffee: raw or undercooked egg in a served dish → shell eggs treated to destroy Salmonella or pasteurised egg products; children, older adults, pregnant women and people with weakened immune systems at greater risk.
- Kew, Plants of the World Online, Coffea dewevrei — https://powo.science.kew.org/taxon/urn%3Alsid%3Aipni.org%3Anames%3A747092-1
  Accepted species, De Wild. & T.Durand 1899; POWO follows a 2025 publication; synonyms include C. liberica var. dewevrei (Lebrun 1941) and C. excelsa A.Chev. (1903).
  The page names a 2025 publication but I did not read that paper, so the app says "a 2025 revision" without naming it.

## Model assumptions (not from any source)

- Demonstration cup ≈300 ml, 9 cm inner opening, 6.4 cm deep; 350 ml pitcher modelled as a 7.6 cm cylinder, 9 cm tall, pointed spout 1.8 cm ahead of the wall.
- Pitcher tilt from a cylinder plus a weir estimate (q = 26.6·h^1.5 for a 1.5 cm spout). Stream travel from exit speed 9 + 0.55·q cm/s and free fall.
- White foam surfaces when the spout is below about 2.3 cm (just-right milk) and the cup is past ~36% full; it spreads from just ahead of the impact. Crema lines between pushes are a drawn stand-in for crema folding, not a fluid simulation.
- Chocolate and tinted foam are moved only by the pick and by later pours. Spooned foam stands up and is not carried by the flow.
