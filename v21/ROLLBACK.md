# Coffee 360 V2.1 — how to review, apply or roll back

Production: https://yct4792-cpu.github.io/coffee-360/ serves `docs/` from `main` at commit **38d151c** ("Open the app from the site's front page").
Nothing on `main`, in `docs/` or on GitHub was changed by this work. The V2.1 work is on a local branch `v2.1-trainer`
and in the patch file `coffee360-v2.1.patch` (made with `git format-patch 38d151c..v2.1-trainer`).

## Review
    git checkout -b v2.1-trainer 38d151c
    git am coffee360-v2.1.patch        # applies the V2.1 commits on top of the base
    npx http-server src                 # or any static server; open /index.html
    node tools/verify-motion.cjs        # movement checks for all 34 latte art lessons
    node <package>/smoke.cjs src        # V2.1 package smoke test

## Apply to the live site (only after you approve)
    python3 tools/build.py              # builds app/ from src/ with a new service worker version
    rm -rf docs && cp -r app docs && touch docs/.nojekyll
    git add -A && git commit -m "Publish Coffee 360 V2.1" && git push origin main

## Roll back
If V2.1 was merged and pushed and you want the old site back:
    git revert --no-edit 38d151c..HEAD  # makes new commits that undo V2.1, keeping history
    git push origin main
or, to look at the old version without changing anything: `git checkout 38d151c -- docs`.
Phones that installed the app pick up the reverted files on their next online visit, because the build gives the service worker a new version.
