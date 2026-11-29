Tests of the game mechanics (Node, no installs).

Run from the package folder:   node tests/test_engine.js
Exit code 0 = all fine, 1 = something broke (the failing checks are listed).

Checks: data integrity (moves, species, dimensions, evolutions), stats and IVs, buffs, types, damage, accuracy,
spawn roll, healing, Level Up Seed, evolution, fight setup with IV cap, leaving a fight / respawn / defeat,
battle actions (moves, AP, serums, chip, swap), poison and paralysis, XP and level ups,
Morty ids, shop, team and storage, Move Lab (equip moves), the 9 decks and the test account (firejane).

Run it after every change to shared/AttackInfo.js, shared/MortyInfo.js, shared/data.js or shared/engine.js. If you change a rule on purpose,
update the expected value in the test.
The page itself (index.html) is not covered: after changes in it, click through the screens in a browser.

Walking (added with the walk system):
  node tests/test_walkmaps.js        data checks of modules/map/walkmaps.js (every dimension has exactly one storage/shop/heal/lab/portal, all reachable,
                                     4 wild spots reachable, NPC lines in English, sprite sheet files exist). Run it after changing a map.
  node tools/e2e_walk.js . out       real-browser test (needs Playwright + Chromium): walking, collisions, A on every place, Salesman Rick,
                                     wild Morty -> battle -> back, defeat -> Healing Center door, portal trips, device panel pause. Screenshots go to out/.

Screens (added in v41):
  node tools/screens_snapshot.js . | diff - tests/screens_baseline.txt
                                     renders every screen (with and without Mortys) and compares one hash per screen with the saved baseline
                                     (needs Playwright + Chromium). No output = the player sees exactly what he saw before. Run it after moving code
                                     between files. If you change a screen on purpose, regenerate the baseline:  node tools/screens_snapshot.js . > tests/screens_baseline.txt

Storage (added in v42):
  node tools/e2e_storage.js .        real-browser test of modules/storage/storage.js: hub buttons and resize, team / storage room actions, Level Up Seed, Evolve Mortys,
                                     decks (select, edit, add, withdraw), My Team (tap, drag), device panel. 43 checks. Run it after every change of storage.js.

Places (added in v43):
  node tools/e2e_places.js .         real-browser test of modules/shop/shop.js, modules/heal/heal.js, modules/lab/lab.js, modules/portal/portal.js: shop front, buying (with and without money), customize screen, healing
                                     (question / flash / Done, also after a lost fight), lab (list, equip / unequip moves, the 4-move limit, reset), portal (enter, level gate,
                                     already here), button placement and window resize on every picture screen. 38 checks.

Map (v44): the wild Mortys standing on the map are private to modules/map/map.js. Tests read them with mapSpawns() and forget them with mapReset() (they used to touch the variable SPN).

Menus (v45): title, device, settings, mba (with movelabels.js); in v54 each lives in modules/<name>/.
  node tools/e2e_menus.js .          real-browser test: title and account (name filter, errors, create), device panel (open/close, Items, My Team, 'nothing added yet'),
                                     Settings (reset with confirmation, wipe saved), Mortys & Attacks (search, filters, level slider, Attacks tab). 42 checks.

CSS (v46): the inline <style> was split into css/*.css (one per module + base + gamelook). Checked by comparing screenshots of 19 screens x 2 themes x portrait/landscape with v45: no visible difference.

v47: node tools/check_modules.js . (static checks + Node tests, 'pack' makes the zip), dev/*.html and modules/*/sandbox.html (per-module test pages), node tools/dev_smoke.js . (opens every dev page and runs its smoke test).

v49: Storage moved to modules/storage/ (storage.js, storage.css, sandbox.html, README.md); dev/harness.js is now shared/harness.js and also serves the sandboxes.
v50: Shop moved to modules/shop/ (shop.js, shop.css, sandbox.html, README.md).
v51: Healing Center moved to modules/heal/ (heal.js, sandbox.html, README.md; no own CSS). Sandbox button "After a lost fight" now also calls R(), like the page does.
v52: Morty Lab moved to modules/lab/ (lab.js, sandbox.html, README.md; no own CSS).
v53: Portal moved to modules/portal/ (portal.js, sandbox.html, README.md; no own CSS).
v54: the rest moved too: Settings (modules/settings/), Mortys & Attacks with move labels (modules/mba/), Title and account (modules/title/), Device panel (modules/device/), Map and walking: map.js, walk.js, walkmaps.js (modules/map/). js/ now holds only core.js, css/ only base.css and gamelook.css. dev/ has only index.html (links to every sandbox). Script and style order in index.html is unchanged. All checks were green before and after.
