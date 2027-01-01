# Downtone — to do

## Painted look (Dec 2026)
In `src/city/paint.js`, on by default; the pause menu's Graphics button (or `city.html?look=classic`) goes back to the plain look.
- [x] Opera: the way out clear of its column and two doors at the ground; garlands to the great lamp; a row of clouds to jump to on both sides (she drifts onto them); a comet down from the moon; velvet parapets, newels
- [x] Minster: wheels of light instead of floating candles, pipes that light with the notes (`PIECES.heard`), a great stair instead of the loose rails
- [x] Museum: 永 written in the air to ride instead of the loose line; pearls, spoon and recorder instead of the peel; every painting lends its own instruments to grinds, tricks and landings (`PLACE` in moves.js, also opera and minster); the shapes' tune on vibraphone, piano, clarinet and bass
- [x] Quarry: blasted rock (kind 'rock', `face`, `bank`), a plant after real ones: lorry tipping into the crusher, a 109 m belt that carries you, the great pile with the mine railway in a tunnel under it, a rope shovel loading a giant lorry (`plant`)
- [x] Mine: vaults hewn smooth and higher, two wagons instead of five, solid (on the rail she hops in), her head and the camera stay under the rock (`hollow`, `W.caveRay`)
- [x] Soundtrack page: Instruments, each alone, with a mark to revise and a list to copy (`INS`, `demo`; where they are heard: `python3 tools/instruments.py`)
- [x] The soundtrack page is no longer one long scroll: a bar with places or styles, a search, one place at a time in short lines, the next tune from the player (`FAM`, `GROUPS`, `draw`)
- [x] Riding a line she ducks under what is low, leans from what is close, rides over a parapet, and gets off before a wall (`duck.js`; no tricks meanwhile, a jump waits).
  `python3 tools/rails.py`: every line in the city against everything solid (242 of 5350 end in something). The town wall's handrail draws in at the towers' doors
- [x] The biodome is solid (`W.innerWall`: rounds, decks from below, beasts, the tunnel's walls), its lines cross nothing (`python3 tools/rails.py biodome`), its tunnel has a floor, low walls and
  glass, and the fish keep out of it (`fend`)
- [x] The biodome (`biodome.js`, `zoo.js`), on the lawn between downtown and the market: a ribbed glass dome; inside, a hall of 236 by 168 m with five climates round a rock
  (rainforest, northern woods, sea with a glass tunnel, ice, savanna), a winding way up the rock, bridges between the trees, five long lines down, some sixty kinds of animals and plants.
  The ground in there is a height field (`W.innerLand`, world.js); who is drawn is chosen every picture (`cull`). Music: Ethio-jazz on the way in and on the rock (`biodome`, pieces.js); each climate has its own style:
  cha-cha-cha, jazz waltz, Balearic house, ska, desert blues (`dome_…`; who is heard where: `clim`, biodome.js)
- [x] The museum (`museum.js`), just north of the arcade (it and the radio building had lost their lots: `LOT_NEW`, districts.js; the post office still has none):
  a hall with a skeleton to slide down and four paintings to ride into (dots by a river, ink mountains, floating shapes, a giant still life)
- [x] Each painting in the museum has its own music (`river`, `ink`, `shapes`, `stilllife` in pieces.js; a spot may say how near you are itself: `f`). New instruments: harpsi, zither, xiao
- [x] Two buildings to go into, worlds of their own (`inside.js`): the minster (a 120 m nave under the stars, windows that throw their colours, galleries, bridges, a double
  brass line from the organ to the door) and the opera (five tiers in a zigzag, a chandelier, a stage that runs out to a painted sea, bouncing clouds, a moon, a cable back).
  They stand at x 2600, y 500; the city isn't drawn while you are in one. A new one: a maker() room, `W.doors.push({ key, … })` at its door
- [x] The crystal cave (`cavern.js`): 48 m across, giant crystals (two to slide), a gallery, a lake that mirrors, glow-worms, drops, light that wakes where you pass
- [x] The baths' leads: `haze` (a soft gliding tone) and the electric piano, in place of the soprano and the twang guitar
- [x] Speed: neighbouring triangles share their corners (`shared`, batch.js: under half the corners a picture, a third less memory), crowded blocks are cut in
  quarters and sorted by size (`bySize`: what is under a dot stays out, `W.updateCells`), and the water mirrors a simpler city (`W.mirrored`: plain far copies past 45 m, no
  small things, nobody past 70 m)
- [x] Downtown's landmarks each have an architecture of their own (`landmarks.js`): real building types, no giant props. Their windows are glass by day and lit rooms at night (`pane`, batch.js). Music for the castle's court, the diner, the library, the museum and the baths (events.js)
- [x] Nine downtown landmarks had never found a lot on the compact map (library, hotel, cinema, theatre, bank, diner, post, arcade, Roller Radio): each has one now
  (`LOT_LAND`, fronts.js). Richer opera (`operaFronts`). The old town's station: a stairway from the south platform too, neon, panels, a synth player (`underTown`, fill.js).
  New music spots: `underground`, `arcade`, `cinema` (events.js)
- [x] The isle plays medieval music (estampie, pilgrims' song, chant at night; hurdy-gurdy, shawm, rebec, psaltery, recorder: `stage.js`). The opera has its own
  building (`operaHouse`, fronts.js: it stands on the lot the bank had, by the square with the fountain) and its own music (`opera`, events.js), with a soprano and a violinist outside
- [x] 1. The base: one light for every material (sun, coloured shade, warm lamps, air), cast shadows (still things from a
  map redrawn when you or the sun move on; moving things near you every frame), ink from depth and face direction (no
  outline shells or edge lines are built any more), frames blended so fine detail stays steady.
- [x] 2. Ground (flags, setts, asphalt, coursed stone, roof tiles, two-tone grass), mirrored water, lit hard-edged clouds.
- [x] The quays' floor lay up to 0.3 m under their paving (a ripple in `cityHeight`): flat now. Quay trees, lamps and
  bollards were all ruled out by the quays' own reservation: they stand now.
- [x] 3. Grass (`src/city/leaves.js`): a patch follows you and grows only where the ground is lawn (a map of everything
  paved is drawn while the city is built).
- [x] Leaf clumps: replaced by `trees.js` (23 Dec): crowns of puffs, the same shape near and far, leaves painted on.
- [x] Dusk and dawn: direct light fades as the sun's disc sinks behind the mountains (`uSunK`, `sunShows` in sky.js), about two minutes with no shadows (the
  clock slows down there), then the moon fades in.
- [x] The water put you back in the water: the lake's bed counted as safe ground. Now only dry places do (`safeSpot` in
  game.js), and if you go straight back in, you come out further inland, facing away from the water.
- [x] 4. House fronts (canal, old town, market), all drawn in the shader (`KIND==8` in paint.js, wall coordinates from `FAC` in
  batch.js): whole windows and storeys on every wall, frames set back in the opening, sills, shutters, flower boxes, doors,
  curtains, rooms that light up one by one at dusk. Gable ends are wall, with an attic window (`H.roof`'s `wall`).
- [x] 5. Downtown (`KIND==9`): offices, glass towers, concrete grids and art deco each have their own windows, mirrored sky and
  skyline, blinds, floors lit at night. Shop windows are real rooms seen through the glass (shelves, goods, lamps), one shop
  every three bays, stepping up the street with the pavement (`band` in fronts.js; you still bump into the one long band).
- [x] 6. The far copies (what stands past 230-360 m, in batch.js `facade`): the same windows, house by house, as the near walls, so the
  skyline lights up at night; the town wall's stone; trees with a trunk and all their crowns (their shape no longer
  changes as you come near, which is what read as odd). `Game.viewR = 360` makes debugView show what the game shows.
- [x] Landmark doors, glass lobbies (`KIND==9`, kinds 5 and 6). Museum and bank: a flight of steps with handrails up to the plinth (their
  doors were half buried, their steps stopped 3 m short), no shop windows behind the columns.
- Frame cost to watch on phones: by the water the mirror draws the city a second time. The quality steps ease it off first.

- [x] 7. Vineyard rows are leafy lengths with real bunches (`VINES`, `GRAPES` in fill.js; `KIND==10`, hedges too); tiled underground
  station (`KIND==11`), shuttered concrete for the viaduct and tunnels (`KIND==12`); undersides get light from the ground
  (they were nearly black); no more stripes where the sun grazes a face.
- [x] 8. Canal boats, moored and moving (`canalBoat` in districts2.js): hull, cabin with windows, pots, rope, tiller.
- [x] 9. The hill where you start: the observatory (plinth, pilasters, windows, door, ribbed dome open towards the city),
  radio dishes with an inside, ribs and a horn, meadow flowers in drifts (`H.drift`), flower beds with leaves and
  blossoms (`H.flower`), reeds at the pond (`H.reed`), trunks under the hill trees, closed roof undersides.
- [x] 10. Bark on trunks, ferns, potted plants with leaves; the market: striped canvas with scalloped flaps (`canvasSheet`,
  `canvasShade` in fronts.js), fruit in crates, folded cloth, spice bowls, flower buckets.
- [x] 11. The start: `warmUp` (game.js) draws the terrace behind the loading screen, so nothing arrives late after the tap;
  the terrace's compass is an inlay in the paving (a split star, a ring of ticks, an N).
- [x] The metro met its platforms with a step (2.2 m at Old Town): the difference is spread over the last 70 m.

## Third bug hunt (24 Dec 2026, branch `bug-hunt-3`)
- [x] The white band along the shore: replaced by waves that run up the sand and slide back, wet sand, clear shallows, lit like
  the ground (`shore.js`); round the isle too, and still at the pond. No ink line where water laps on open ground
- [x] The water no longer creeps up the beach depending on where you look from
- [x] Lighthouse beam: soft and fading (was a cone with a hard rim); the pond no longer shines in the dark
- [x] Street corner by the market (cross street and docks road): its asphalt had gone missing in the second bug hunt
- [x] Animals have real shapes (`animals.js`): deer with stags, rabbits, squirrels, dogs, sheep, carousel horses, swans, ducks,
  heron. Swans keep out of the jetties; the heron stands in the shallows, ducks stay on the pond
- [x] Station platforms and the carousel are lit at night
- [x] Gardens outside the old town: vegetable rows and proper sheds (were brown ovals and boxes); trees in tubs have painted crowns
- [x] Reeds in the snow: rimed, no black and white blotches

## Second bug hunt (24 Dec 2026, branch `bug-hunt-2`)
Lost when the map was made compact (21 Nov), found again on 24 Dec:
- [x] The forest crag (the hill with the cliff) lay flat: its rise was looked up where the forest used to be. It stands again,
  with painted rock; the zip line now goes from the prow over the treetops to the pond (its old landing is across the
  railway), the Vineyards station's long ramp goes round the foot, the crag is on the pause map
- [x] The bandstand with its brass band (now on the lawn above the lake road), the saxophone (tower plaza), the flute (by the
  pond), gulls sitting on the quay
- [x] Way to check: compare `W.spots` with an older build; `debug.js` jump list, one picture of each place
Fixed:
- [x] Harbour quay runs straight into the water; street junctions, turning circles and kerbs clean; nothing stands in the road
- [x] Town wall, canal walls and sunken street walls each in one skin (no black seams)
- [x] Jumping into a ceiling no longer puts you out through the wall (you fell out of the world in the record shop); no gap
  under its ramp; wall hits in mid-air push you out on the free side
- [x] Fast into a cliff no longer goes through the ground; the camera stays out of hillsides, station roofs and tunnels are solid
  for it, and posts and lamps no longer make it jump
- [x] Tree crowns trimmed out of houses and roofs; lamplight no longer burns out; paving no longer turns to grass far off
- [x] Walkers keep off the asphalt; pause map shows the real streets, names don't overlap
- [x] Container yard: no gap you can fall into and not get out of; its east edge ends in a guard rail and grass, not a bare apron
Still open:
- [ ] Walking up against a parked car on a slope, you can stand partly in its bonnet for a moment (-83, -394), (-38, -457)
- [ ] The two smaller inns of the market (Caravanserai, Fig Tree) don't fit on the compact map

## Bug hunt (24 Dec 2026, branch `bug-hunt`)
From the four pictures of 24 Dec, and then everything the new detectors and about 200 random street views turned up.
- [x] Tunnel mouths: no hollow under the track, walls level with the block, no loose black lines beside the opening
- [x] Cars, buses and bikes keep to the road, on bridges too (each axle on the ground), stop for each other, go round the turning circles
- [x] Bridges in one piece: deck, pavement and asphalt continuous, no lamps or benches sunk into them, no gap where the street meets them at an angle
- [x] Lamplight stops at walls, and faces turned away from a lamp stay dark
- [x] Balloon: the block under it is solid all round; a jump from 9 m up opens the paraglider by itself
- [x] The camera ducks under low viaducts and bridges (it sat inside them)
- [x] Things that hung in the air: rail posts, half shelters and lamps at the districts' edges, roofs without a house, crane legs, carousel ring, shop awnings
- [x] Things inside each other: far copies poking out (building site, car park, Needle, bridges), market houses, dyers' yard, wild flowers on paving
- [x] Paving that lay on other paving within a finger's width (flicker): market square, docks, downtown
- [x] People step round trees, benches, planters and posts
- [x] No sunbeams in the forest in a storm; dry ground under trees and awnings lies in shade
- [x] Skating into a wall while high up can put a shoulder in it for a moment (roam.py: 20 to 50 places in 2,200 tries)
- [x] A few tree crowns grow into each other or into a roof edge (geom.py: trees)

## Round three (23 Dec 2026, branch `round-three`)
- [x] The isle across the lake (`island.js`), second steamer stop, its own tune; paraglider from the balloon (`glide.js`).
- [x] Skater redrawn, five outfits (`skater.js`); people close up (`people.js`).
- [x] Streets (`details.js`): kerbs, edge lines, parked cars, downtown's empty places filled; doors and shops in the old town.
  Small things go in with `B.fine++ … B.fine--` and are drawn only within 80-95 m.
- [x] Night (`night.js`): neon, light from shops, headlights, lamps on the water.
- [x] Street life (`streetlife.js`): markets, cats, bicycles, games, jets, kites. Hours in `OUT` (life.js).
- [x] Music: seasons (`season`, `lean` in songs.js), night versions for the docks and the observatory.
- [x] Loading: on the test machine 15.7 s to the title (20.9 before), with a progress line.
- [x] Falls through hills, ramps and stairs that climb faster than you (`W.rise`); traps under low crowns and fir skirts; a wall that
  was missing for a frame (each grid counted its own queries and they shared one mark); the camera in the back of your head.
- [ ] Listen to the new music by ear: seasons, the isle, docks and observatory at night (checked by measurement only).
- [ ] Buildings' lamps and neon light the ground as warm white, whatever the sign's colour.
- Cost against `main`, same views: between 10 % less and 12 % more.

## Going wild (23 Dec 2026, branch `going-wild`)
- [x] Rain, snow, ripples, grass and starlings stood still: the painted look had its own clock (`Paint.X.uT`), never wound. Now the sky's.
- [x] Wind times time made rain lurch when the wind changed: the distance blown is added up instead (`uBlown`).
- [x] Trees (`trees.js`), clouds in heaps (`heap` in paint.js), the Alps (`alps` in sky.js), creeper on houses, meadows, less haze.
- [x] Seasons (`WX.year`, `uSeas`): one a night; petals and leaves in the air.
- [x] Rides (`rides.js`): paddle steamer, tethered balloon, others over the town; both on the pause map. Winter fair (`fair.js`).
- [x] The title and pause screens had lost their layout on computers (a stray `body.touch` in the style sheet; also on `main`).
- [x] The lighthouse's red bands were hidden inside its own far copy.
- Cost of this round, same views, against the commit before: town 0-10 %, open views 10-20 %, deep forest about 30 %.
- [x] Instruments computed at the start (`instruments.js`), a stereo stage with a room (`stage.js`), voice leading.
- [x] Second tunes for all nine places, night versions for seven, one melody for the whole city (`songs.js`).
- [x] The band answers a long grind with your own riff (`echo` in moves.js).
- [x] Weather (`weather.js`): rain, storm, fog, snow, each in the picture and in the music; umbrellas, tracks, rainbow.
- [x] The forest pond freezes in deep snow (`freeze`): you glide on it, skaters, lanterns, a music-box waltz.
- [x] Fireworks, lanterns, starlings, shooting stars, northern lights (`events.js`); a marching band (life.js).
- [x] Photo mode (`photo.js`).
- [x] Painted markings on roads glowed at night; people, dogs and ducks had lost their parts' own colours.
- [ ] The music was checked by measurement (loudness, tuning, balance), not by ear: listen to every place, day and night.
- [ ] Cars leave no tracks in snow. Snow on the ground is not in the plain look.
- Cost against `main`, same views: dry within 0-8 %, rain up to 14 % more than dry, snow up to 18 %.

## Feedback 22 Dec 2026
- [x] Freight siding at the docks: each rail was one straight pipe from end to end, in the air over every dip. They follow
  the ground now, on sleepers, with buffer stops, and start inside the docks.
- [x] Half roofs hanging in the air round the old town: houses across the district's outline were trimmed piece by piece
  (walls gone, half a roof left). `xfWhole` (xform.js) keeps or drops a house, with its garden, as a whole.
- [x] Tunnel mouths under the old town: the masonry stopped short of the track, a thin wall hung in the gap (`jamb` in
  metro.js: solid up to the track, trimmed to the block's face).
- [x] Cobbles round the Old Town station: a grid of dark lines, a gutter showing, a 13 m slab standing up as a kerb.
- [x] The sunken street was blocked at its south end by its third bridge (no headroom where it climbs out): it is back at
  street level before that street now, and meets it at a crossing.

## Autonomous pass (8–9 Dec 2026)
- [x] Observatory summit: its fill used the old district's coordinates and nearly all of it was trimmed away; the
  radio dishes, the stone ring, dry stone walls, sheep and pines are now inside the compact summit; telescopes on
  the dome's forecourt (smaller forecourt); the terrace ramp's body is solid.
- [x] Hill trees outside the map sit on the coarse outer mesh (not floating over it) and have trunks.
- [x] Washing lines and plank bridges between roofs never run through anything standing in the gap.
- [x] Benches keep their own colliders (the auto ones on the backrest buried the seat's grind); no tree crown over
  a station's stairs; station ramps never cross a road too low to drive under (one crossed the main street at
  1 m); planters never on a road (one stood in the old town ring's lane).
- [x] Outer hills: by the lake, the row next to the map edge sits just under the city's ground (a strip of lake ran
  along the shore by the docks); big pieces of moved districts are cut along the map edge (saw-tooth paving at the
  docks' east end); ground patches use the terrain's own triangle split.
- [x] Lean-tos under the roof slides are plastered and windowed like their house.
- [x] Allotments on the lawn under the metro west of downtown.
- [x] Leaning slabs and blocks (ramp paving, stringers, sloped decks) get columns of colliders.
- [x] A little square where the main street ends below the observatory terrace.
- [x] The hills round the map use the ground's toon shading and grain, the city's colours fading into theirs (no
  seam at the map's edge).
- [x] `autoSolids` twice as fast (2.1 s → 1.3 s in the headless test browser): floors and overlaps are checked
  against the boxes that were there (small grids of their own), the canal test only near the canal, slab caps only
  where a slab or ramp is near, the ring of floors only for parts that may hang overhead; boxes that line up are
  merged (8 % fewer). The whole city builds in ~7.8 s there (6.0 s before the solids).
- [x] Vineyard rows: the leaves in a few bushy lengths of their own height and width (one long box read as a wall).
- [x] Old town suburb: gravel paths from the houses outside the wall to their lanes, or to their garden's opening.
- [x] The observatory terrace (where you start): a compass rose in the paving, flower planters and trees along its
  back, globe lamps.
- [x] Ramps are their own colliders: as an auto box their wedge stood up to its high end, an invisible flat lid at
  ridge height over every pitched roof drawn with ramps (the market hall's: ~460 points of invisible wall).
- [x] Suburb gardens: where a lane is within ~30 m and nothing stands between, the path goes on to it (few do: the
  suburb's lanes are sparse; more lanes there would help).
- Tried and dropped: a football pitch. The city is on a hillside: no lawn is flat enough (4–6 m of fall over a
  pitch); the only flat spot that came up was the pond.
- Notes: `ride.py` results vary from run to run on the old wall stairs (a ride that passes one run bonks the next);
  the Vineyards' long ramp (126 m) can't be ridden up in 12 s, it isn't broken.
- Still open: the docks' paving now ends in a straight line at the map's edge with sand beyond (outer mesh); the
  park's lawns could take a terraced sports pitch (cut into the slope, a retaining wall on the low side).

## Feedback 2 Dec 2026
- [x] **Coastline outside the playable area is a staircase** (done 8 Dec): the hills outside the map (`hillY` in
  terrain.js) now follow the city's own shore (`shoreZ`, same beach and lake bed as `cityHeight`) and only bend
  south round the headlands well past the edge; their mesh was also tucked under the terrain south of the map
  (where there is none), which drew a straight dark edge across the lake. One small step remains east of the docks,
  where the docks' quay cuts the shore inside the map.
- [x] **Solids you can go through** (done 7 Dec): what you see stops you now, everywhere. Every box, cylinder, blob
  and model part the city draws gets a collider once the city is built (`autoSolids` in world.js), from the floor under
  it up to its top, unless it hangs more than 1.6 m over every floor beside it (awnings, crowns, signs: you pass under)
  or is flat on the ground. Turned or sloped parts are cut into pieces (0.35–1 m, a big one only round its rim); a part
  that leans more than ~14° is left alone (a ramp, a roof, a strut), except blobs (crowns, bushes). Floors and steps
  drawn round a riding slab or ramp stay the slab's. Rail posts stop you too. Not solid on purpose: things added with
  `{ solid: false }`, the kinds water / paint / glow / lamp, anything added while `B.noSolid` is set.
  The Twist: its shaft's glass, the gallery's parapet and the sky deck's rail (now a guard rail: `K.rail(..., { guard:
  true })` stops you even where there's no drop beside it) all stop you. Metro platforms stop you from the track.
  ~98 000 colliders were added (11 600 before); the city takes ~1 s longer to build; a player step costs ~50 µs in the
  vineyard (6 before), ~20 elsewhere. Rides (station stairs and ramps, old wall stairs) unchanged.
- [x] **Leaks found by `tools/solids.py`** (9 Dec: ~100 points in ~40 spots; 8 Dec 740 / 1 500 / 3 200; 7 Dec 15 000;
  before 97 000). Fixed on 9 Dec: the inn's gateways (a band of colour ran across them as a sill), a busker's steel
  pan, crow-stepped gables on roof slopes (a part now counts as under a riding surface only when the surface is, on
  average, within 0.35 m of its top), round downtown towers (a ring of short wall pieces: three boxes left notches
  1–2 m deep), the docks' quay wall (rising from the harbour bed, it found no floor), thick leaning cylinders (the
  big wheel's A-frame). The audit gives its probe a run-up, counts grind pipes like rails, finds washing under its
  sagging line and doesn't stand on trunks or thin wall tops. Left: one-offs under 10 points each (a scaffold brace
  at the building site, a balcony parapet in the old town, under a market stair). `solids.py` also lists ~370
  "invisible walls": nearly all the sawtooth edges of turned parts' boxes (up to ~0.3 m beyond the drawn face).
## Strict review pass (22–25 Nov 2026)
Found and fixed: every pitched roof in the city was drawn inside out and turned 90°; every lettered sign in a shifted district stayed where it was built (invisible or far away: shop signs, MARKET, DYERS, RECORDS, THE TWIST…); old-town shop awnings, flat roofs inside the wall, houses across the wall or crowding the gates, white tubes, seams up the wall, stray eave boards, a fountain with no water; the empty docks yard; Old Town station entrances (raised lid, grass through the cobbles); the sky deck (lift door now faces the way down, a continuous stripe, the gap only where the ramp starts, chevrons on the ramp, the RAMP sign readable); the Market station's ramp ran through the market hall and into a road, the Canal station's into the building site.
- [x] Docks containers read a bit like toy blocks (checker colours on the end faces): doors on the ends, fewer white boxes.
- [x] Market stalls: the goods are single big coloured blocks; the hall's roof underside is very dark.
- [x] Old Town station: at the top end of each stairway there is a small kerb where the street slopes across it (it stopped you dead: fixed, see above).
- [x] Lakeshore lawn between the road and the canal quarter is still mostly bare west of the ferris wheel (the canal quarter's new tree clumps only reach its north edge): paths and trees there.
- [x] Downtown: the block north of the tower plaza and the sky-rail block are still empty paving (pocket parks).
- [x] Reviewed in round 2 (9 Dec): park/forest, observatory hill and vineyards, the suburbs outside the old wall (see the
  autonomous pass above). Still plain: the suburb's garden houses stand at random on open grass, away from any lane.
- [x] Wide empty lawn south of the old town between the roads (about x 100–160, z −250) (an orchard).
- [x] Lift checked in play: you come out on the deck behind your skater, looking down the stripe at the RAMP sign (the camera used to face you at both ends).
- [x] Museum, new wing: six more paintings to ride (golden garden, town on the dark river, great wave, circles that sound when touched, cubist café table, philosopher's room), each with its own tune and grind sounds; a second way out at the far end
- [x] River town painting redrawn: crooked houses with hand-drawn lines and dry brushwork; café table in yellow, burgundy and green
- [x] Museum, new wing: a ribbon of bent plywood down the hall to ride (hump, two-turn coil and slide, two strands that plait)
- [x] Ducking: a cap on a chimney or a wall's coping is no ceiling; lines that run into a roof or a deck end there; canal ropes clear the roofs under them; the painting rooms' lines too
- [x] Review of the last days' work: indoors everything drawn is solid (firm.js), clashes in three tunes taken out, grinds as loud as the music in every place, rose garden's beds above the paving, blossom trees, log and pipe piles solid, calm water in the biodome
- [x] Docks lit to work by at night (floodlight masts, lamps under the container crane, plain dock lamps without banners), the minster's stained glass seen from outside, the workshops' end walls in the canals (cart doors, windows, espaliers)
- [x] Old town revised, Lausanne in mind: the hill 13 m higher, a gorge beside it with a stream, a lane and workshops (vallon.js), a two-tier stone bridge 36 m tall with a gallery half way, covered wooden stairs out of the valley and up to the church terrace, a church with a lantern tower, a castle with four turrets, dormers, new plaster and tile colours (cite.js, roofs.js)

## Compact city: still to place
- Docks and lakeshore along the new shore (they still follow the old one; the lakeshore's pier things sit in
  the water)
- Done: animals (herds, rabbits, fireflies, kites, fisherman, balloon, hat), birds, sailboats, ducks on the
  canal, the pier zone, the carousel (by the ferris wheel), the music garden. debug.js jump list: checked by a test, fixed 30 Nov.

## Fixes and checks
- Pedestrians on the metro rails — fixed 30 Nov (people's points were shifted wrongly in moved districts)
- Central station exits — obsolete (no Central on the compact map)
- Check the new district music on a phone speaker (basses now have harmonics); retune the per-district move sounds (grind, tricks) to the new styles if they clash
- Turning circles at road ends look a bit blobby (make them true circles) — done (none on the map at the moment)
- Physics/camera bot (`tools/bot.py 12 2`) run on the compact map (22 Nov): 16 runs, 3,839 frames, no errors.
  First run: 8 bonks, 6 stuck, 1 below ground (positions not kept); second run: 7 bonks (walls, mostly by the
  viaduct's piers at the canal quarter), nothing stuck. Longer run (28 s, 2 seeds): 27 "stuck", 20 of them on the canal's north quay at (-355..-328, 290) —
  open paving there, the bot pushes against the canal's edge; the rest on the old town's west slope (steep). 1 below.

## Old town & market: life at roof level
- Ways up to the roofs, and pathways at roof level to grind along and rest on
- Bouncy fabric shades over the shops: arrange them as stepping stones, so you can bounce from one to the next up to roof level (alongside the other ways up). No trampolines.
- More grindable things at height, e.g. balconies
- Washing lines (with clothes pegs) and other links between houses at roof level, to grind on
- More natural ways to ride up buildings generally (the old sky-rail pipe was too odd)

## Street-level variety (and easier to find your way)
- Downtown: look over every ground-floor kind on a phone (arcades, stilts, lobbies, plinths, cut corners, forecourts)
- Old town & market: rebuilt (see Done). Still to do: ride them end to end on a phone; thin out anything that
  crowds the lanes; check the far view of the market's domes and wind towers

## Old town & market: life at roof level — what's left
- Shades set out as steps up a wall — DONE 30 Nov (each throws you onto the next, then the roof)
- The roof slides (`catslide`) are drawn by the far copy only, like every roof: check they look right close up
- Roof links (plank bridges, washing lines, lanterns): check none crosses a tower or a chapel roof

## Graphics: model sheets (models/)
In the game since Nov 13 (models/kit*.js are part of the city build; src/city/models.js turns them into geometry):
traffic (city car, saloon, taxi, van, pickup), Nao's body and skates, pedestrians (all variants), bench, lamps
(lantern / double street lamp with banner), litter bin, and the street fronts of 701 old-town houses (light version).
Since 1 Dec also: finger posts, kiosk (newsstand), tram shelter, café table with parasol, bike rack, post box,
hydrant, traffic lights, bus, scooter (src/city/street.js, fill.js, life.js).
Since 1 Dec also: tree in a planter (the avenue east of the docks road).
Not yet used:
- bollards (no lane mouths onto streets in the walled old town: the lanes end at the wall)
- the skater's radio / headphones look (kitOpts); house roofs and back faces from the kit
- market and other districts' houses (flatHouse in oldmarket.js) still have painted windows
- memory after all this: 323 MB of vertex data, 422 MB JS heap at the title screen (was 1,655 MB before Nov 13).
  Measure on a phone before adding more

## Music: move sounds (music/)
- `src/city/moves.js`: grinds, tricks, landings, pushes and runs sound per district (written licks on the district's
  own grid, a figure per trick, cadences, bass riffs). In the game; `music/preview.html` compares with the old code.
  Never listened to: levels are guesses, check on a phone (list in `music/README.md`)

## World
- More relief: only the sunken street so far. More streets at different heights, more bridges

## New places: to check
- Forest crag, building site, tower: built and looked at once each; not yet ridden end to end (path, zip line and
  cliff rail on the crag; ramps, crane and girder on the site; the pipe and the cable down from the tower)
- Their music (crag, site, skydeck in music.js) has not been listened to or balanced
- The cliff rail dips into the rock for a few metres near (-886, -701) — fixed 30 Nov
- `tools/geom.py` reports walkers through 'retain' boxes: those are bridges and the sunken street's walls, which
  walkers cross on the decks (the tool does not know that yet)

## Done
- She wears a skate helmet, in each outfit's own colours (`helmetOn` in skater.js); her hair looks out from under it
- Pieces in place of the old ambiences: samba in the glasshouse, bluegrass in the mine, trip-hop in the baths, a piano after Satie in the
  library (pieces.js; new instruments `banjo`, `grand`)
- Only the people, cars and boats a view can see are drawn in it (`Herd` in paint.js: main picture, shadows and mirror each have their
  own list): less than half the triangles downtown and by the lake. `unseen` in life.js spares the sums for people off to the side
- Quarry: rock (`quarry` in pieces.js, on two new driven guitars, `crunch` and `solo`); crystal cave: Celtic jigs (`crystal`)
- The minster's organ (pieces.js `minster`): a chorale prelude and a four-voice fugue in the manner of Bach, on four new organ stops
  (instruments.js `plein`, `bourdon`, `cornet`, `pedale`); written without parallel fifths or octaves
- Forest (forest.js): a brook from the mountain past the glasshouse and along the crag's foot into the pond, in a bed of its own
  (`TER.fine`: finer ground in the cells it crosses), 20-odd falls, three humpback bridges, stepping stones, trunks to grind; it is
  slippery and takes you along. Nine kinds of tree by height, damp and light; ten clearings (a ring of stones round an old oak, a
  forester's hut, two log circles); four deep woods (`DEEP`) of tall trees whose crowns meet. `Trees.closed` is a map of how closed
  the crowns are: the light, the ground (needles, no grass) and the music (`deepwood`) follow it. The sheets of light in the air are
  gone: flecks of sun now come through the shadow itself (`wooded`, `shadow` in paint.js)
- Boats (boats.js) and roofs (grachten.js `ridgeWay`, `skyways`) in the canal quarter: 52 boats going round and 73 moored to hop
  along, take you with them; 26 stairs and four hoists up to one ridge line per row, ropes across the water
- Quarry and mine (quarry.js): a stone quarry cut into the mountain above the forest (four steps, haul ramps, a gallery on
  pillars, a pool, derrick, cables, crusher, lorries), an old mine railway under the forest and through the crag with three
  junctions, a crystal cave with a lake and a shaft open to the sky, four mouths at the crag's foot. Rails follow on from one
  another (`next`/`prev`, Player.railOn): lean to choose the way; carts carry you and are steered the same way. Underground is
  drawn unlit with its light in the colours (kind `cave`). Music: quarry, mine, crystal (events.js), not yet heard by ear
- Canals (grachten.js): two side canals down to the lake and one across, closed rows of houses in the manner of Basel and
  Strasbourg (timber frames drawn by the shader: house style 6 to 9), long roof ridges, a minster, a covered bridge between two
  water towers with stairs round them, vineyards; the canal comes out of a tunnel in the hill; the beach with a sea wall and boardwalk
- Docks (harbour.js): dry dock to ride like a bowl with a coaster on blocks, container canyon with a way along the top,
  rail yard with turntable and roundhouse, silos with a moving belt up and a gallery down, tanks with spiral stairs, timber quay
- Old town: five quarters with their own colours and house kinds (gabled, timbered, crow-stepped, stone, towers,
  flat terraces); nine open places (chapel, two playgrounds, well, fountain square, two walled gardens, boules,
  a courtyard block); courtyard blocks with galleries and stairs
- Market: one great market round the hall (cloth, spice, fruit, flower rows) under a clock tower; covered lanes
  to the north; three courtyard inns; the dyers' yard; flat roofs with terraces, pergolas, domes, wind towers
- Roof level: outside stairs and low-swept roofs up; plank bridges, washing lines (clothes on pegs) and lanterns
  between roofs, all grindable; galleries on the fronts
- Downtown: library and baths placed; the bank's plinth rail stays off its steps; kit ramps draw in the city
- Sunken street through downtown (twelve metres down, brick walls, three street bridges over it, slide rails, a ramp up)
- Metro crossings: two streets bridge the cutting north of downtown; the line clears the avenue and the street by Hilltop
- Downtown street level: ground floors of seven kinds, landmark fronts with signs (cinema, theatre, opera, hotel, bank,
  diner, museum, post, arcade, Roller Radio), shop awnings and signs
- New places with their own music: forest crag (path with rail, zip line, cliff rail), building site (frame, scaffold,
  crane, girder), the Needle (lift to a sky deck, a pipe five times round the tower, a cable to Central)
- New music in every district: jazz-funk downtown, 5/4 forest, highlife market, arranged dub canals, manouche old town,
  electro breaks docks, bossa lakeshore, phasing mallets at the observatory (A/B page: tools/music_ab)
- Central station: solid walls, safety net if you fall out of the world, entrances on the square with red
  roofs and totems, closer camera indoors
- Record shop: a real roofed cellar, giant record on the roof, RECORDS board and a sign over the door
- Buskers: on little stages with a visible instrument, amp, case and pennant
- Mountains carry on down both lake shores instead of stopping dead
- Canal comes out of a tunnel at its west end
- Streets stay visible in the far view (title screen)
