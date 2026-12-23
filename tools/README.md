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
| `errs.py page.html` | page errors and console errors while loading |

Scenarios: `audio_districts.json` (each district by day and night, a key change), `audio_sfx.json` (each sound alone, then the music).

## Offbeat

These use `dist/test.html`. The draw loop is stopped, so only the frames asked for are drawn. `SHOT_OUT` is the output folder, `OFFBEAT_FONTS` an optional folder of local fonts.

| script | what it does |
|---|---|
| `offbeat_shot.py steps.json W H` | runs `{eval}` / `{wait}` / `{shot}` / `{cam: [[x,y,z],[x,y,z]], name}` steps |
| `offbeat_scenes.py world which W H` | every shot of a scene on contact sheets; `which` is `intro`, `outro`, or an ending of world 5: `sixty`, `gary`, `quiet`, `back`. `SHOTS=n` for long ones |
| `offbeat_play.js` | (as an `eval`) a bot plays the whole game: skates each world, takes every tape and relay, taps through all scenes and all four endings, checks the save and the end panel |
| `offbeat_clear.js` | (as an `eval`) every rail, relay, tape, pad and spawn: is there room for a skater? |
| `offbeat_cost.js` | (as an `eval`) draw calls and triangles from 24 views per world |
