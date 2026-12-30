# Offbeat — Roller Radio

A mobile-friendly rollerblading game in three.js, inspired by Jet Set Radio: cel-shaded rooftops, grinding, and a soundtrack that plays *with* you.

Gleam City is perfectly happy — it says so on every screen. The Ministry of Good Vibes has outlawed music faster than a resting heartbeat (Decree 88). A pirate DJ called **Static** hijacks the city's giant screen and asks anyone with fast feet to switch his hidden relays back on. Juno laces up her skates. What could go wrong?

The full story runs across **five worlds**. It starts sunny and silly, then gets darker and much less trustworthy: who is Static really, who is the masked Hush, and why do the drones keep thanking Juno for the data?

## Play

Open `index.html` in a browser (or enable GitHub Pages on the `main` branch, root folder). Landscape works best on phones. Headphones on.

| | Touch | Keyboard |
|---|---|---|
| Skate | thumb on the left half, point where you want to go | W (or ↑) |
| Steer / brake | — | A / D steer, S brake |
| Look around | drag on the right half | Q / E, or mouse drag |
| Jump | JUMP | Space |
| Trick / push | TRICK | K or Shift |
| Pause | II | Esc / P |

## Music ↔ gameplay

The soundtrack is generated live with WebAudio (no audio files) and reacts both ways.

**Your actions change the music**
- Speed opens the master filter: stand still and the city sounds muffled, skate and it comes alive.
- Grinding adds an arpeggio layer; being airborne thins out the drums until you land (with a crash).
- On-beat tricks fire scratches, horn stabs and vocal shouts; a high multiplier brings in the lead melody early.
- Each relay you switch on unlocks an instrument for good: keys → percussion → horns → lead → everything.

**The music changes the world**
- Every action is judged against the beat: jumps go higher, ground pushes give a speed boost, air tricks score more.
- Speaker pads only launch you sky-high if you jump on the beat.
- The Ministry storage shutter opens on beats 1–2 of each bar; the Beat Lift rides an 8-beat cycle.
- Smile Drones sweep with spotlights; do an on-beat trick in their light and they start vibing instead of reporting you.

## Worlds

Every world is big and split into districts with their own mood, linked by long rails that bend round corners, climb, dive and hand you on to the next rail. Rail ends point somewhere worth going.

**World 1 — Gleam Civic Park, “Wake Up”.** Sunny shuffle in G with a whistled hook. Walled in, nowhere to fall: the place to learn the controls. Plaza and fountain, skate zone, pond with the Pond Snake rail, bandstand loop, beat-locked shed, a hill-ridge rail, the Hedge Rail lap and the Greenhouse Gardens with a spiral rail round the old tree.

**World 2 — Upper Gleam Rooftops, “Higher Ground”.** Sunset funk in D dorian. Rails that wrap round building corners, Billboard Row, a zipline, a vent duct into a sealed courtyard, a beat lift. Ending: Agent Juno — and the news has a police sketch with very familiar headphones.

**World 3 — The Neon Mile, “Wanted”.** Night, rain, boom bap in F minor. Lantern Market, the Loop Overpass round the Media Tower, Broadcast Avenue with trams to ride, the canal quay and a port crane. Meet **Lull**, leader of the Hush, who talks through an LED sign. Clip Bolt's scramblers onto the relays.

**World 4 — Undergleam, “Underground”.** Drum & bass in D minor. Grand Central, the East Tunnel, the Ministry server hall and abandoned Old Gleam Central. Trains run on both lines (and hit you on the rails, too). Follow the glowing cable through five junctions to a tiny office with an ON AIR sign.

**World 5 — The Deep Beat, “The Beat Below”.** Dub techno in C minor. The Overflow Canals, the Pipe Cathedral with its 3½-turn spiral pipe, the Waterfall Terraces, a Pumping Station whose pistons rise on the beat, and the Mood Engine: a colossal metronome with a pendulum and steam vents that fire on beats 3 and 4. Open five valves on the beat. Then everyone wants to tell you what to play.

Each world has five objectives (relays, scramblers, junctions, valves) and five golden tapes. The tapes are where the real story hides.

## Code

Plain JavaScript, no build tooling beyond a tiny concatenation script.

```
src/core.js        renderer, toon materials, inverted-hull outlines, static geometry batching, canvas textures
src/audio.js       sequencer, synthesized instruments, reactive mix, beat clock & timing judge, SFX
src/characters.js  procedural rigs with IK legs, poses, faces; Smile Drone
src/kit.js         shared level building blocks: colliders, rails, pads, shutter, lift, relays, tapes, drones, sky
src/world_park.js    World 1, the park
src/world_roofs.js   World 2, the rooftops
src/world_streets.js World 3, the streets
src/world_subway.js  World 4, the subway
src/world_sewers.js  World 5, the sewers
src/player.js      input (touch joystick + buttons, keyboard), physics, grinding, tricks, chase camera
src/cutscene.js    click-to-advance 3D cutscenes, the intro and the first ending
src/story.js       arrival scenes and endings for worlds 2–5, and the finale
src/game.js        state machine, HUD, scoring, triggers, main loop
src/shell.html     page markup and styles
build.py           assembles everything into index.html
```

Rebuild after editing: `python3 build.py`. three.js r149 loads from jsDelivr.


---

# Downtone — the city (`city.html`)

A second game on the same engine: no story, no score, nothing to collect. A hill city that slopes down to a lake, to wander on skates while the music changes with every neighbourhood.

Open `city.html` (on GitHub Pages: `/city.html`). Headphones on.

**Places**, each with its own light, colours and band:

| Place | Music |
|---|---|
| Observatory (the summit, where you start) | no drums: drones, bells, voices |
| Forest park | 12/8 at 66 bpm: marimba, kalimba, wooden flute, a frame-drum heartbeat |
| Business district | 124 bpm, swung: ride cymbal, walking bass, Rhodes comping, muted trumpet answers |
| Old town | a waltz: accordion, glockenspiel, pizzicato bass |
| Market | 12/8 against 2: agogo bell pattern, doum and tek, oud-ish plucks, a call and response |
| Canals | dub: one-drop drums, offbeat skank, melodica, deep bass |
| Docks | techno with a metal pattern on a 5- or 7-step loop over 4/4, acid bass |
| Quarry, above the forest | a work song: one calls on a reed, a choir answers, hammers between |
| Mine, under it | a thumb piano echoing down the tunnels, drips, a cart; glass and voices in the crystal cave |
| Lakeshore | slow ambient dub: soft kick, steel-pan pings, long pads, waves |
| The isle (across the lake, by steamer) | 12/8, dorian: flute, harp, fiddle |

The band is one shared clock. Where you are blends the places' recipes; the tempo glides (through half-time when the jump is big), harmony and key change on bar lines, and in the overlaps the meters run against each other for a while. Energy wanders on 8-bar phrases, so standing still never sounds the same twice.

**Playing the city, with nothing to achieve**
- Everything you touch is quantized to the beat: lamps, lanterns, bollards, planks, containers, rigging, pigeons scattering.
- Grinding plays an arpeggio on the place's own instrument; tricks add a small flourish; landings a soft kick.
- Stop on a bench (or just stand still) to listen: the camera drifts back to the view and the full arrangement comes in.
- Buskers' tunes join the mix as you come close.
- Ride the metro on the roof (the rail joints become the beat) or grind its rails. A train, a car, or a fall stops the record with a scratch; the music starts again on the next bar when you move.
- Hidden spots change the music only while you're there: a music box in the glasshouse, bells by the tower, a trumpet on a rooftop garden, a lo-fi record shop, an echo under the stone bridge, a hum under the water tower, a foghorn at the lighthouse.
- A long grind is remembered: when you step off, the band plays your riff back twice, the second time higher.
- A slow day and night (about 20 minutes): lit windows, lamps, stars, a lighthouse beam.

**The band** plays modelled instruments (plucked strings, piano, harp, strings, choir, drums, all worked out in the browser: no samples) on a stereo stage in a room. Every place has two tunes and a night version; the seasons add players of their own (a flute and a harp in spring, a clarinet and a low string line in autumn, a music box and a choir in winter) and lean on the scale and the tempo; one melody belongs to the whole city, and each place plays it in its own style when you first arrive, at sunrise and at golden hour.

**Weather** comes and goes by itself, or pick one in the pause menu: rain (puddles, umbrellas, a piano that plays the drops, sometimes a rainbow after), thunderstorms, fog, snow (it settles, keeps your tracks, and the forest pond freezes: skaters, lanterns, a waltz). By itself it only snows in winter.

**The year** turns while you play: every night brings the next season (or pick one in the pause menu). Blossom and petals in spring, meadow flowers in summer, red and gold woods and fallen leaves in autumn, bare branches in winter, and then the old town's square has its winter fair.

**Rides**: a paddle steamer goes from the end of the lighthouse pier to the isle across the lake and back, with a trio playing on board. The isle has a landing, a few houses and a small castle whose wall you can grind all the way round; a lift goes up the keep, a cable runs back down to the landing. The striped balloon by the starting terrace goes up on its rope when you step into the basket. Step out at the top and a **paraglider** opens: steer left and right, push forward to dive, pull back to brake, circle where the kites (the birds) circle to climb. The band stays on the ground; up there it is strings, a harp and the wind. (Jump again while high in the air and it opens there too.)

**Outfits**: five to choose from in the pause menu.

**Things that happen**: fireworks over the lake around midnight, each burst on a beat; paper lanterns from the beach after dusk; starlings at sunset; northern lights and shooting stars on clear nights; a marching band on the promenade.

**In the streets**: who is out depends on the hour (joggers and commuters early, full café terraces in the evening, hardly anyone after midnight). Market days: antiques on the old town's square every other morning, flowers and books by the canal on the days between, fruit on the market's own square every morning, hot food under lanterns by the lake every evening. Cats on ridges, benches and warm bonnets (rush at one and it jumps over you; stop beside one and it purrs), bicycles, children with kites, free throws and table tennis played on the beat, jets of water that dance to the music.

**At night**: neon signs downtown, a chain of light running up the needle's ramp, coloured edges on the towers, light from shop windows on the pavement, headlights, lamps drawn out on the water.

**Take a photo** (pause menu): the moment holds still, drag to walk round it, pinch or scroll to come closer, choose a look, press the shutter; share or save the print.

**Offline**: add `city.html` to the home screen. The first launch saves the whole game on the device (`city-sw.js`, `src/city/offline.js`); from then on it opens without a connection. With one, it only reads `city-version.json` (a few hundred bytes) to see whether a newer version exists, and offers it on the title screen and at the bottom of the pause menu; nothing is downloaded until you ask, and only the files that changed. `build.py` writes the version, so commit `city.html` and `city-version.json` together. three.js and the fonts are in `lib/`.

**The balance**: `src/city/mix.js` has the level of every instrument in every place, spot and move, in dB. `python3 tools/aud_mix.py out.json [place]` measures each one alone. The tune is on top, then the bass, the drums and the chords; the band steps back for buskers and grinds.

**Listen to it all**: `music/soundtrack/` is a page with every tune, variant and music spot, played live by the same band, with a picture of where each one is heard. After changing the music, the page or a picture, run `python3 music/soundtrack/build.py`: it also writes `sw.js`, which saves the page on the device so that it opens without a connection (`sw.src.js`). It has its own icon for the home screen (`tools/soundtrack_icon.py`).

**Code**: `src/city/` — `plan.js` (the map), `terrain.js` (one heightfield for drawing and collision), `relief.js` (the sunken street, the crag, bridges), `fronts.js` (downtown at street level), `places.js` (crag, building site, tower), `paint.js` (how it is drawn: light, shadows, ink, water, house fronts, steady frames), `leaves.js` (grass and meadow flowers), `batch.js` (geometry filed by 128 m cells + an always-on far skyline), `metro.js`, `world.js`, `districts.js` / `districts2.js`, `instruments.js` (the instruments, computed at the start), `stage.js` (where each one stands, the room, voice leading), `songs.js` (second tunes, night music, the city's theme), `music.js` (the generative band), `moves.js` (what your moves play), `weather.js` (weather, the frozen pond, the sounds around you), `events.js` (fireworks, lanterns, birds, the marching band's part), `photo.js`, `glide.js` (the paraglider), `island.js` (the isle), `skater.js` (her shape, moves and outfits), `people.js` (people close up), `buskers.js` (the street musicians, their instruments and stages), `details.js` (small things in the streets), `streetlife.js` (markets, cats, bicycles, games, water jets, kites), `night.js` (neon, light from the shops, headlights, lamps on the water), `trees.js` (every tree: one shape at every distance), `animals.js` (their shapes), `shore.js` (waves on the sand), `rides.js` (the steamer, the balloons), `fair.js` (the winter fair), `sky.js` (day and night, the mountains), `life.js`, `game.js`, `shell.html`. It shares `core.js`, `characters.js`, `kit.js` and `player.js` with Offbeat. `python3 build.py` writes both pages.
