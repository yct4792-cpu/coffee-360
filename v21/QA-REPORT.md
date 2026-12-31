# Coffee 360 V2.1 — QA report

Date: Dec 31, 2026. Branch `v2.1-trainer` (local), base commit `38d151c` (production, unchanged).
Tested in headless Chromium 131 (playwright 1.49) at 390×844, software WebGL (SwiftShader) and with WebGL switched off.
Not tested: a real iPhone or Android phone, Safari, tablets, desktop widths, offline after install, real pours.
Status words: PASS, FAIL, BLOCKED, UNTESTED. A model test does not check how anything looks; screenshots were reviewed by eye.

## 1. What a real-cup check would need (not done)

No barista has reviewed any move, no pour was filmed, and no learner has tried a lesson.
Every lesson therefore shows "尚待实杯验证 Pending real-cup validation". 17 lessons whose technique could not be matched to a
professional source are also labelled "示意 Concept". No lesson is marked "Learner reproduced / 学员已复现".

## 2. Movement verification (tools/verify-motion.cjs, results in verify-motion.json)

Checks per lesson: no jumps (tool speed < 60 cm/s), pitcher clears the rim while pouring, tool inside the cup, no volume gain
without flow, no new white without flow (except hand-placed tinted or spooned foam), no chocolate without the sauce bottle,
new white only within 3.2 cm of the stream, no spill, replay and seeking give identical fields, left hand mirrors the design
(IoU > 0.97), aiming 1 cm right moves the design 0.5–1.5 cm right, pouring 2.5 cm too high leaves under half the white, 50% more
flow changes the result, runny and dry milk change the result. Etched flower: 4 petals + 4 untouched dots at 50% of etching,
starting at 12, centre dot kept. Chocolate web: 8 diameters at i·π/8, ±0.84, odd passes reversed; spiral of 4.00 turns.
3D bear: raised foam over 1.2 cm, runny foam stands lower, aim moves the poured base.

Result: **33 of 34 PASS. art-phoenix FAIL**: aiming 1 cm right moves it only 0.42 cm, because its wings already reach the cup wall.

## 3. Does each finished design meet its CSV criterion? (overhead render at completion, judged by eye)

Evidence: shots/all-34-final.png (model render), shots/*-setup/mid/end.png (app screenshots).

| Result | Lessons |
|---|---|
| Meets it in the model | heart, rosetta, etch-flower, solid-heart, heart-stack, wing-tulip, tulip-wings, reverse-rosetta, twin-rosetta, etch-web, etch-star, etch-heart-chain, etch-sun, etch-cat, colour, 3d-bear |
| Partly | tulip-3 (gaps faint), choc-web (spiral bent but jagged), onion-heart and ripple-heart (look alike), tulip-5, wave-tulip, lotus (bud unclear), slowsetta, feather, tulip-rosetta, etch-bear (ears show as rings), phoenix |
| Does not | inverted-heart (no point toward you), tulip-7 (tiers not distinct), inverted-tulip (layers merge), rosetta-heart (no separate heart cap), swan and double-swan (neck and head not readable) |

The model is a simplified surface model. These results say what this model can show, not how a real cup behaves.

## 4. Browser checks on all 100 lessons (qa-nogl.csv, qa-webgl.csv)

| Check | Without WebGL | With WebGL |
|---|---|---|
| Chinese, English and both modes show the right language, no page errors, no sideways overflow | 100/100 PASS | 100/100 PASS (both-language mode only) |
| 3D scene or latte art trainer starts | N/A | 100/100 PASS (66 3D scenes, 34 trainers) |
| No-WebGL step panel works, 3D-only buttons removed | 100/100 PASS | N/A |
| Controls respond (next, play/pause; trainer next and play) | 100/100 PASS | 100/100 PASS |
| Quiz: a wrong tap counts once, second tap changes nothing, explanation shows | 100/100 PASS | 100/100 PASS |

## 5. Other checks

| Check | Result | Notes |
|---|---|---|
| smoke.cjs on src | PASS | lessons 100, steps 654 (was 558: art lessons now list one step per pour move), quiz 300, distinct prompts 299 (was 201: art quizzes are now built from each lesson's own moves; one duplicate prompt remains elsewhere, and a round never shows a prompt twice) |
| Room search stays in its family | PASS by code | the "|| s" bypass removed; home has a global search box; a room search offers "Search all lessons" |
| Language switch keeps state | PASS by test for the trainer and quiz pages (no re-render); 3D lessons rebuild and return to the same step and scroll | not checked with WebGL by eye |
| Saved progress | PASS by code | key cf360-v2, migrates cf360-lang and cf360-best, survives blocked storage, export, import with validation, reset asks first. Downloads do not work inside the claude.ai preview frame. |
| Calculator espresso 1–6 doubles | PASS by code | 6 doubles: 108 g total = 6 × 18 g, 216 g = 6 × 36 g; note says pull separate doubles |
| Practice mode | PASS | drag to aim, hold to pour, sliders; score labelled illustrative; a pour started too early is told the cup is only 13% full |
| Service worker version | PASS | build hash 75b3210f; service workers are refused inside the claude.ai preview, so offline was not tested |
| Offline after install, upgrade from old cache | UNTESTED | needs the GitHub Pages copy |
| Real phones, Safari, tablet, desktop, landscape, frame time | UNTESTED | |
| Materials in kit.js, coffee.js, engine.js (bevels, brushed metal, glass) | NOT DONE | the 3D materials were not changed in this pass |
| GPU ping-pong render targets | NOT DONE | the surface runs on the CPU at 128×128 with a Canvas 2D view on every device |
| Licensed photos beside targets | NOT DONE | none were added; the package JPGs were not used |

## 6. Remaining risks

- All coaching numbers are nominal model settings. They may not transfer to a different cup, pitcher or milk.
- The surface model draws crema lines between pushes as a stand-in; real crema folding is not simulated.
- 6 designs do not reach their target in the model (section 3), and are best treated as concept lessons until reworked.
- Performance: one pour of 10–24 s takes about 2–5 s of CPU to compute the first time on a laptop-class CPU; a slow phone may stutter in Watch mode the first time through. Not measured on phones.
