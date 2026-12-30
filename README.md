# Caddie 9.9 and Chasing 9.9

**Caddie 9.9** (root): yardage app for Crow Canyon. **Chasing 9.9** (`/practice/`): strokes-gained practice app (called Grind 9.9 until Dec 23, 2026).

## Caddie 9.9

GPS yardage web app for Crow Canyon CC: front/middle/back, plays-like (weather + elevation), club pick, and a posted-round switch that shows plain yardages only, and a simple scorecard: Start round (course, tees, start on 1 or 10), one number per hole, running score hidden unless you show it, End round with total, front/back, doubles count, time and distance walked, plus recent rounds. Chosen tees set hole lengths and the map tee spot (scorecard yardage back from the green middle along the hole line).

Weather: Open-Meteo. Course data: OpenStreetMap (ODbL). Elevation: USGS 3DEP.

### Aerial photo map
- `photos/` holds one photo per hole (turned so the tee is at the bottom, about 8 in per pixel) and one of the whole course; `photos.js` has their corner coordinates. Source: `Imagery/Aerial_11_18_2019` on gis.sanramon.ca.gov, flown for the Contra Costa County consortium (AES) about Nov 18, 2019, license field "public".
- Edited: the fairway bunkers on 2 (right, about 260 yds from the back tee) and 10 (left, across the cart path by the houses; it was never in the map data) were removed from the course after 2019, so they are painted over with nearby grass in the photos and taken out of `features.js`.
- Saved on the phone with Cache Storage after the app opens (about 10 MB, once). If photos are replaced, change `PHC` in `index.html` so phones fetch the new ones. Settings > Hole map turns the photo off; the drawn map also shows whenever a photo is not ready.

- Expand on the map hides the club, plan and score button so the map fills the screen under the yardages and the quote; Close brings them back.

### Scorecard and round notes
- Opens on a front page (start or resume round, yardages only, settings, scoring average per 18 holes, recent rounds). A running round opens straight to the course.
- Score screen opens on the first unscored hole in playing order and pops up by itself when you reach the next tee. Pad runs to quadruple bogey (More for higher).
- Start on any hole (shotgun). Recent rounds open to the full card and can be edited or deleted.
- Wind compass next to the club box: arrow shows where the wind blows, turned to the way the phone faces (tap once to allow the compass).
- Putt read uses `greens.js`: all 18 green surfaces pre-loaded from USGS 3DEP elevation (EPQS) on a 1.5 m grid, so a read takes well under a second and works with no signal. Off the stored greens it falls back to the live USGS service.


### Stats section (`stats/`)
- Caddie's Stats tab is a simple summary (By area / By club, Last 1 to All). Tapping a number opens `stats/` in a full-screen frame over Caddie, not a page change, so a running round, GPS and scores carry on. Done closes it.
- `calc.js`: all the strokes gained and Big 5 math, no screen code. `bm.js`: your numbers next to the comparison player. `data.js`: loads `data/shots.json` from the private repo with the saved key and keeps a copy for no signal. No personal data in this repo.
- Strokes gained matches Shot Scope: each round scaled to 18 holes, then averaged; short game = inside 50 yards off the green.
- Clubs start in Active or Retired from Shot Scope's tags; the button on a club's page overrides it on that phone.
- If the shot file is missing, the Stats tab falls back to the old summary from `data/slim.json`.
- Release: bump `version.txt`, `APPVER`, `DEEPV` and the `?v=` on the stats scripts (in `index.html` and `stats/index.html`).

## Chasing 9.9: Today (body and training tracking)

`practice/body.js`. Opens on **Today**: elbow and shoulder numbers (0 to 10), hours slept, the day's plan from Golf Body Program v2 (tick each session), the daily lines (PT exercises, 8-minute mobility, shake by 3 pm, 35 g protein at dinner, meals logged) and the week's score against the training-log targets. Warnings for an elbow or shoulder at 5+ and two worsening mornings.

- **Strength A / B**: the program's exercises, sets and reps (phase 2 rep ranges from Jan 18, lighter week Jan 11 to 17), last time's weight and reps, "add 5 to 10 lb" when every set hit the top count.
- **Tests**: leg press and split squat weight for 8, wall jump, side plank each side; first, latest, change, and the "counts as real" threshold.
- **Speed**: club speed, ball speed and carry for driver and 7-iron; speed block shown as locked until the PT clears it.

- **Trends** (`practice/trends.js`): on Progress, an arrow and a small line per strokes-gained area (last 10 rounds vs the 10 before; grey when the 80% range includes zero), arrows on weight and waist, and a history chart when a number is tapped.

Data: `data/body.json` in the private data repo (same key as the game log), merged by day and by entry, so the Room can read it for the Sunday review. Saved on the phone first.
- Backup: rounds, the round in progress and settings save to `data/caddie.json` in the private crow-practice-data repo (key in Settings), and restore on a fresh install.
- **This club to this target** (`shotPick` in `index.html`): one club and one target per shot, no reasons on the screen; the hole plan and water/bunker numbers sit behind "Hole plan". Greens: club from the carries in Settings and the plays-like number, capped so a flushed shot (`FL`, from 60 Crow rounds with the 2026 irons) finishes at most 5 yds past the back edge. Can't reach: closest spot that keeps water, and usually fairway bunkers, out of the landing area. Tee: Playbook club per hole (`TEEC`), "Change club" saves another. "Bad lie": back to the fairway, a fixed rule, not from data. Redo `FL` when new irons have enough shots.
- Hole plan strip on each hole (locked plans from Playbook v2, Instructions v4.3 and the Dec decisions; hole 4 has none yet) and yards to reach and carry water and fairway bunkers in play ahead of you (from the tee spot when GPS is off the hole).

## Side Action (golf games)

`side-action/`: scores 27 golf games and 8 side bets for 2, 3 or 4 players on one phone. Separate home-screen app.

- `engine.js`: all scoring, handicaps and settling, no screen code. `rules.js`: the rules shown in the app; change both together. `app.js`: screens, storage, backup.
- Tests: `node side-action/test/engine.test.js`.
- Player names and balances stay on the phone and in `data/side-action.json` in the private data repo (same key as Caddie 9.9). Never put names in this repo.
- Release: change the version in `version.txt`, `app.js` (`VER`), `sw.js` (`C` and `V`) and the three script tags in `index.html`. A service worker keeps the app working with no signal.
- Another course: add it to `COURSES` in `engine.js` (par, hole handicap ranks, tee ratings and slopes).
