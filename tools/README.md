# Test tools (headless Chrome + Playwright)

Run from this folder after `python3 build.py`. All use `dist/city_test.html` (local three.js).
Chrome path is `/usr/bin/google-chrome` with SwiftShader; change it in the script if needed.

| script | what it does |
|---|---|
| `shot.py steps.json W H` | runs a list of `{eval}` / `{wait}` / `{shot: file.png}` steps and takes screenshots |
| `tour.py prefix phase n` | n random street-level shots per district at a time of day (0..1), saved as 2x2 grids |
| `geom.py` | pedestrians' paths through buildings, cars through obstacles, trees in boxes, rails buried in boxes or terrain |
| `q_now.py page.html query.js` | starts the game and prints the result of a JS expression (e.g. `q_tunnel.js`: anything inside the metro tunnels, `q_pipes.js`: pipes through boxes and walkers inside walls) |
| `ride.py rides.json` | puts the player somewhere and skates to a target (steering itself, through `via` points): reached or not, closest distance, height climbed, knocks; a ride can be a JS expression that returns rides |
| `bot.py secs seeds [districts]` | a bot skates each district at random: logs stuck spots, falls through the ground, camera inside boxes or foliage; `BOTJS="WX.set('snow',true)"` runs JS first |
| `audio.py scenario.json` | records the master output (`aud/all.wav`) plus every note (time, pitch, instrument, key, mode) and sfx call (`aud/meta.json`) |
| `aud_off.py outdir secs [-n night] [-s js] [-b bar] [places]` | renders the band offline, faster than real time, to wav files, and prints loudness, peak, stereo width and balance; `-s` runs JS on every tick, e.g. `"c.weather=WX.music;WX.S.rain=1"` or `"if(!window.q){q=1;SONGS.theme('gold')}"` |
| `aud_an.py` | levels per segment, notes outside the current scale by instrument, highest notes |
| `aud_bal.py` | spectral balance per segment (sub-bass vs what a phone speaker plays) |
| `aud_sfxan.py` | loudness of each interaction sound vs the music (with `audio_sfx.json`) |
| `aud_spec.py seg…` | spectrograms with the loudness curve |
| `solids.py [out.json]` | every visible upright surface at body height: does the player skate through it? (the game's own physics, 0.5 m samples). Spots biggest first, by kind (bucket + colour), invisible walls; passable-on-purpose list in `solids_ok.json`. To see why a part got no collider: load the page with `window.SOLID_DEBUG = [x, z, r]` set first (console lines `solid …`) |
| `inside.py [rooms] [starts]` | indoors: does a skater going about at random pass through anything that is drawn? By room and place |
| `roam.py [step] [secs] [seed] [x0 z0 x1 z1]` | sends a robot skater off from every corner of the map (or of a rectangle) without drawing, many times faster than real time: traps, falls through the ground, body or camera inside things, gathered by place. About 5,000 starts a minute |
| `ground.py [min_area] [out.json]` | upward surfaces you see but don't stand on: for every drawn floor, is the ground the game gives you there at the same height? Also finds places where the drawn ground has a hole |
| `farpeek.py [step] [reach]` | far copies (always drawn, also near by) that stick out of the real thing: looks at every one from close up, level with it |
| `floating.py [min_voxels]` | things that hang in the air: fills the city with small cubes and lists every group of them that touches neither the ground nor anything that does |
| `errs.py page.html` | page errors and console errors while loading |

Scenarios: `audio_districts.json` (each district by day and night, a key change), `audio_sfx.json` (each sound alone, then the music).

The three that read the drawn geometry set `window.KEEPGEO = 1` before the page loads: the game otherwise frees its arrays once they are on the graphics card.
