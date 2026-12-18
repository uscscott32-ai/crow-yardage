# Caddie 9.9 and Grind 9.9

**Caddie 9.9** (root): yardage app for Crow Canyon. **Grind 9.9** (`/practice/`): strokes-gained practice app.

## Caddie 9.9

GPS yardage web app for Crow Canyon CC: front/middle/back, plays-like (weather + elevation), club pick, and a posted-round switch that shows plain yardages only, and a simple scorecard: Start round (course, tees, start on 1 or 10), one number per hole, running score hidden unless you show it, End round with total, front/back, doubles count, time and distance walked, plus recent rounds. Chosen tees set hole lengths and the map tee spot (scorecard yardage back from the green middle along the hole line).

Weather: Open-Meteo. Course data: OpenStreetMap (ODbL). Elevation: USGS 3DEP.

### Scorecard and round notes
- Opens on a front page (start or resume round, yardages only, settings, scoring average per 18 holes, recent rounds). A running round opens straight to the course.
- Score screen opens on the first unscored hole in playing order and pops up by itself when you reach the next tee. Pad runs to quadruple bogey (More for higher).
- Start on any hole (shotgun). Recent rounds open to the full card and can be edited or deleted.
- Wind compass next to the club box: arrow shows where the wind blows, turned to the way the phone faces (tap once to allow the compass).
- Putt read uses `greens.js`: all 18 green surfaces pre-loaded from USGS 3DEP elevation (EPQS) on a 1.5 m grid, so a read takes well under a second and works with no signal. Off the stored greens it falls back to the live USGS service.

