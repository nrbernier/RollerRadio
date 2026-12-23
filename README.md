# Offbeat — Roller Radio

A mobile-friendly rollerblading game in three.js, inspired by Jet Set Radio: cel-shaded rooftops, grinding, and a soundtrack that plays *with* you.

Gleam City has walked at sixty beats a minute since 2009, and it says it's delighted. The Ministry of Good Vibes has outlawed anything faster (Decree 88). Then a pirate DJ called **Static** turns up on the Ministry's own screen and asks for somebody with quick feet and poor judgement to switch his relays back on. Juno laces up her skates. Her nana's toaster ticks at a hundred and twenty-two.

The story runs across **five worlds** and is one plot: why sixty, whose voice the drones use, who the first pirate was, and what Kevin was humming. It ends with a choice at the Mood Engine. Three of the four answers go wrong and rewind; the fourth plays everything back.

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

## Look

- Every world starts washed out, in the Ministry's pastel. Switch a relay on and colour floods outwards from it; the people inside it stop walking in step and start dancing.
- Sun shadows, pools of lamplight, rim light, bloom, painted skies, façades with shops and lit windows, wet streets, water that ripples.
- 158 people in the five worlds; 28 of them will talk if you stop near them, and say something else once their district is awake.
- PAUSE → GRAPHICS switches between full, light and plain. The game drops a level by itself if the phone can't keep up.
- Progress is kept in the browser: CONTINUE on the title screen brings back the world, its relays, your tapes and the people you've met.

## Worlds

Every world is big and split into districts with their own mood, linked by long rails that bend round corners, climb, dive and hand you on to the next rail. Rail ends point somewhere worth going.

**World 1 — Gleam Civic Park, “Wake Up”.** Sunny shuffle in G with a whistled hook. Walled in, nowhere to fall: the place to learn the controls. Plaza and fountain, skate zone, pond with the Pond Snake rail, bandstand loop, beat-locked shed, a hill-ridge rail, the Hedge Rail lap and the Greenhouse Gardens with a spiral rail round the old tree.

**World 2 — Upper Gleam Rooftops, “Higher Ground”.** Sunset funk in D dorian. Rails that wrap round building corners, Billboard Row, a zipline, a vent duct into a sealed courtyard, a beat lift. Ending: Agent Juno — and the news has a police sketch with very familiar headphones.

**World 3 — The Neon Mile, “Wanted”.** Night, rain, boom bap in F minor. Lantern Market, the Loop Overpass round the Media Tower, Broadcast Avenue with trams to ride, the canal quay and a port crane. Meet **Lull**, leader of the Hush, who talks through an LED sign. Clip Bolt's scramblers onto the relays.

**World 4 — Undergleam, “Underground”.** Drum & bass in D minor. Grand Central, the East Tunnel, the Ministry server hall and abandoned Old Gleam Central. Trains run on both lines (and hit you on the rails, too). Follow the glowing cable through five junctions to a tiny office with an ON AIR sign.

**World 5 — The Deep Beat, “The Beat Below”.** Dub techno in C minor. The Overflow Canals, the Pipe Cathedral with its 3½-turn spiral pipe, the Waterfall Terraces, a Pumping Station whose pistons rise on the beat, and the Mood Engine: a colossal metronome with a pendulum and steam vents that fire on beats 3 and 4. Open five valves on the beat. Then everyone wants to tell you what to play: keep it at sixty, play Gary's tape, break it, or play it back.

Each world has five objectives (relays, scramblers, junctions, valves) and five golden tapes. The tapes are where the real story hides.

## Code

Plain JavaScript, no build tooling beyond a tiny concatenation script.

```
src/core.js        renderer, toon materials, inverted-hull outlines, static geometry batching, canvas textures
src/audio.js       sequencer, synthesized instruments, reactive mix, beat clock & timing judge, SFX
src/characters.js  procedural rigs with IK legs, poses, faces; Smile Drone
src/kit.js         shared level building blocks: colliders, rails, pads, shutter, lift, relays, tapes, drones, sky
src/look.js        Offbeat's picture: colour that wakes up, light pools, shadows, water, bloom, quality levels, mesh baking
src/build.js       Offbeat's architecture: façades, textures, trees, lamps, signs, painted skies, the skyline
src/script.js      every radio line, tape and passer-by; the backstory is in the comment at the top
src/cast.js        the characters' costumes and poses, portraits, the crowd and its speech bubbles
src/screens.js     what plays on the giant screens: the Minister, Kevin, Gary, the Engine
src/world_park.js    World 1, the park
src/world_roofs.js   World 2, the rooftops
src/world_streets.js World 3, the streets
src/world_subway.js  World 4, the subway
src/world_sewers.js  World 5, the sewers
src/player.js      input (touch joystick + buttons, keyboard), physics, grinding, tricks, chase camera
src/cutscene.js    tap-to-advance 3D scenes (camera, cast, choices, rewind) and World 1's story
src/story.js       the scenes of worlds 2–5, the four endings and the morning after
src/game.js        state machine, HUD, scoring, triggers, main loop
src/shell.html     page markup and styles
build.py           assembles everything into index.html
```

Rebuild after editing: `python3 build.py`. three.js r149 loads from jsDelivr. `core.js`, `characters.js`, `kit.js` and `player.js` are shared with Downtone; everything that only Offbeat needs overrides them from its own files. Offbeat's tests are listed in `tools/README.md`.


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
| Lakeshore | slow ambient dub: soft kick, steel-pan pings, long pads, waves |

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

**The band** plays modelled instruments (plucked strings, piano, harp, strings, choir, drums, all worked out in the browser: no samples) on a stereo stage in a room. Every place has two tunes and most have a night version; one melody belongs to the whole city, and each place plays it in its own style when you first arrive, at sunrise and at golden hour.

**Weather** comes and goes by itself, or pick one in the pause menu: rain (puddles, umbrellas, a piano that plays the drops, sometimes a rainbow after), thunderstorms, fog, snow (it settles, keeps your tracks, and the forest pond freezes: skaters, lanterns, a waltz). By itself it only snows in winter.

**The year** turns while you play: every night brings the next season (or pick one in the pause menu). Blossom and petals in spring, meadow flowers in summer, red and gold woods and fallen leaves in autumn, bare branches in winter, and then the old town's square has its winter fair.

**Rides**: a paddle steamer goes round the lake from the end of the lighthouse pier (it waits about half a minute, the trip takes four), with a trio playing on board. The striped balloon by the starting terrace goes up on its rope when you step into the basket.

**Things that happen**: fireworks over the lake around midnight, each burst on a beat; paper lanterns from the beach after dusk; starlings at sunset; northern lights and shooting stars on clear nights; a marching band on the promenade.

**Take a photo** (pause menu): the moment holds still, drag to walk round it, pinch or scroll to come closer, choose a look, press the shutter; share or save the print.

**Code**: `src/city/` — `plan.js` (the map), `terrain.js` (one heightfield for drawing and collision), `relief.js` (the sunken street, the crag, bridges), `fronts.js` (downtown at street level), `places.js` (crag, building site, tower), `paint.js` (how it is drawn: light, shadows, ink, water, house fronts, steady frames), `leaves.js` (grass and meadow flowers), `batch.js` (geometry filed by 128 m cells + an always-on far skyline), `metro.js`, `world.js`, `districts.js` / `districts2.js`, `instruments.js` (the instruments, computed at the start), `stage.js` (where each one stands, the room, voice leading), `songs.js` (second tunes, night music, the city's theme), `music.js` (the generative band), `moves.js` (what your moves play), `weather.js` (weather, the frozen pond, the sounds around you), `events.js` (fireworks, lanterns, birds, the marching band's part), `photo.js`, `trees.js` (every tree: one shape at every distance), `rides.js` (the steamer, the balloons), `fair.js` (the winter fair), `sky.js` (day and night, the mountains), `life.js`, `game.js`, `shell.html`. It shares `core.js`, `characters.js`, `kit.js` and `player.js` with Offbeat. `python3 build.py` writes both pages.
