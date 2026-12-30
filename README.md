# 咖啡 360 · Coffee 360

A bilingual (Chinese / English) 3D coffee encyclopedia, from bean to cup. 100 items, each with a moving 3D scene, step captions, an X-ray view, a control that changes the result, facts, history and a quiz.

- **Beans and processing (14):** the coffee bean, grinding, arabica, robusta, liberica, excelsa, washed, natural, honey, anaerobic, wet-hulled, water, freshness, decaf
- **Brewing (20):** pour-over, French press, cold brew, moka pot, phin, kopi, drip machine, Chemex, Kalita, Clever, AeroPress, siphon, percolator, Turkish, Napoletana, Indian filter, cold drip, Japanese iced, cowboy, capsule
- **Espresso drinks (10):** espresso, ristretto, lungo, doppio, americano, long black, macchiato, cortado, piccolo, affogato
- **Milk drinks (14):** latte, cappuccino, dry cappuccino, flat white, mocha, café au lait, breve, Spanish latte, dirty latte, iced latte, latte macchiato, oat, soy and almond milk lattes
- **World drinks (8):** Irish coffee, dalgona, café de olla, egg coffee, yuanyang, Ipoh white coffee, café cubano, Greek frappé
- **Latte art (34):** hearts, tulips, rosettas, swans and etching, each with move-by-move guides for cup tilt, jug angle, spout height and position, seen from the side, the top and the barista's view
- **Tools page:** a brew-ratio calculator for 11 methods and a "fix my coffee" helper

## Play it
Once GitHub Pages is on, the app runs from the `docs/` folder at https://yct4792-cpu.github.io/coffee-360/

## Run it locally
Open `src/index.html` through any local web server, for example:

```
cd src && python3 -m http.server 8000
```

Then open http://localhost:8000 on a computer or phone. It installs as an app (PWA) and works offline after the first visit when served over https.

## Build and test
```
python3 tools/build.py          # builds app/ (installable, with service worker) and app.zip; copy app/ to docs/ for GitHub Pages
npm install                     # only for the test tools
node tools/check.js src         # headless check of every item, step and slider
node tools/shot.js --file c-drinks3.js --steps   # screenshots into test/shots/
```

Item-writing notes are in `AUTHORS.md`. three.js r149 (MIT licence) is included in `src/lib/`.

Numbers such as ratios, times and temperatures are common starting points for learning, not exact rules.
