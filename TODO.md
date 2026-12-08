# Downtone — to do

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
- [ ] **Leaks still found by `tools/solids.py`** (8 Dec, late: 740 points in 300 spots, none bigger than ~7 m²;
  earlier that day 1 500 / 3 200; 7 Dec 15 000; before 97 000). Fixed late on 8 Dec: no forest tree's crown hangs
  over the metro's deck any more (`H.tree` skips those: you and the trains ran through them), the lean-to slides
  (`catslide`) have a body under the plank, four-sided spires and prisms use their diamond footprint, small low
  street models (bikes, scooters, bins, hydrants, post boxes) get one collider each by default (`kitPut`), lamps
  are solid (the lighthouse lantern), leaning rods and struts get a string of small boxes (ferris wheel legs).
  What's left is a long tail of one-off details: a scooter at (-421, 5, 546), a blue tarp at (392, 5, 213),
  the sunken street's walls (-156, -5, 74), an old-town roof garden or two, the observatory's paving edge
  (-62, 63, -553). `solids.py` also lists ~440 "invisible walls": nearly all the sawtooth edges of turned parts'
  boxes (up to ~0.3 m beyond the drawn face).

## Feedback 25 Nov 2026 (playing `main`) — done 30 Nov
- [x] **The Twist is the tallest tower.** Its sky deck is now 96 m over the plaza (was 80; the gallery ramp has one more
  turn), and every downtown body stops 10 m under the deck; masts and spires that would reach past that are left off
  (an art-deco top gets a short gilt cap instead). Highest box downtown: 10 m under the deck.
- [x] **Old Town station entrances:** it wasn't the parapet. The cobbles over the passage under the street (a slab of
  collision at the hall's ceiling height) stood across the stairs where they rise under it: a wall at head height
  ten metres up. Their underside now climbs with the stairs (2.9 m clear), the passage's roof steps up with them and
  its walls rise to the street. Then the top: the last step stopped at the street's low side and the landing was a
  flat box at its mean height (a 0.3–0.9 m kerb that stopped you dead and slid you back down). The top step now
  meets the street on the stairs' centre line and the landing rides as a slope from it. Ride test (tools/ride.py):
  both stairways skated up and down without stopping. The cobble cells beside the parapets are cut on the parapet's
  line (grass showed through at the top corners).
- [x] **Crate staircase up the market hall:** an even staircase now, 0.4 m steps (under the 0.45 m the skates step up
  on their own) 1.3 m deep, flush, 3.2 m wide, a landing at the top beside the eaves at the roof's own height, a wooden
  rail along the outer edge (grind; it keeps you on the pile). Ride test: straight up at full speed in ~4 s on both
  sides, then sideways onto the roof.
- [x] **Walkway near the lido:** the promenade's walk line ran under the lido's deck; cut there, it left two stubs
  (21 m and 33 m) west of the lido, and every walk route got the same number of people whatever its length — ~50
  people crowded on the stubs. Walkers are now spread by route length, stubs under 40 m get nobody, and the
  promenade (paving, walk line, sea-wall ledge) ends at the lido instead of running under it to the map's edge.
- [x] **Glasshouse:** the cable car's line ran straight over it (the gondolas went through its roof); its glass
  barrel roof was the lower half of the cylinder (a glass trough hanging inside the house); its far copy was a solid
  9 m box that showed through the glass as a flat grey roof. Moved 36 m west onto its knoll (paths bend to the top
  station and to the crag's path), roof the right way up, far copy only the brick plinth.
- [x] **Docks signs:** they were the market's signs (inns, shop boards) whose buildings had been trimmed off at the
  market's edge: lettered signs weren't trimmed with the rest. They are now (`cellExtras` in XF_TRIM).

## Found on the way (30 Nov)
- A downtown lot stood on a 50 m blank block under its twin towers: buildings check for a metro tunnel under them,
  but compared the lot in its district's frame with the line in real coordinates (it found the old town's tunnel).
  Fixed in `bizPodium` and `H.bldg` (also `cuttingSpan`).
- Market stalls showed a solid block of the awning's colour inside them (their far copy, a box up to the awning):
  far copy is the counter now, so the goods show. The hall's ceiling (the slab under the roof) was near black: pale
  boards, dark beams over the columns, pendant lamps.
- Containers: doors on one end (two leaves, locking bars), ribs on every long side, the other end ribbed; white ones rare.
- Downtown's east–west street ran straight through the Twist's plaza: streets stop at the places' edges now.
- Empty lots downtown are pocket parks (lawn, trees, benches, a path); the lakeshore lawn west of the carousel is a
  park (a path from the cable car to the carousel, clumps of trees, benches); the lawn south of the old town between
  its roads is an orchard.
- Test views (`debugView`) centre the sky dome on their own camera (a seam ran across the sky in every shot).
- New tool: `tools/ride.py` — puts the player somewhere and skates (steering itself) to a target: reached or not,
  height climbed, knocks, a trace. Use it for any "can you get up there" check.
- The compact city has no turning circles at all now (every street ends on a street or a place); the code makes true
  circles with a round kerbed island if one comes back.

## Second pass (30 Nov, evening)
- **People in odd places:** every person put down in a moved district had their point shifted wrongly (`[x, z, yaw, y]`
  read as a rect: the height got the district's offset — a stander 688 m under the lake; `[x, z, yaw, y, pose]` never
  moved at all — the beach's sunbathers lay out in the lake). Fixed in xfShift; people under the lido's deck, in walls
  or past the map's edge are left out, the pan busker moved off the lido. Walkers go round the open tops of the Old
  Town station's stairs. No walker path crosses a metro track or a stairwell now (checked).
- **Central station exits:** gone with the old map (there is no Central). The Old Town station is checked (see above).
- **Shades set out as steps:** the bounce did work, but the next shade was 2.7 m sideways and nothing carried you
  there. Each now throws you onto the next one and the last onto the roof (no rail grabs you on the way; a gallery
  no longer crosses them). All 17 stacks: dropped on the first, you end up on the roof.
- **Keyboard in the air:** holding forward now drifts you the way you face, as the stick does on a phone.
- **Stations:** every elevated station has a stair at the middle of each platform, along its outer edge, down
  towards the nearest street (Forest's lands by the cross street). Ride test: up, down and onto the platform, all 8.
- **Cliff rail on the crag** lifted wherever the rough rock rose through it between its posts.
- **The arch's ledge** under the stone bridge: 60 m of straight ledge ran out across the quay where the canal bends;
  now 30 m, just under the arch.
- **Marina:** boats with real hulls (pointed bows), a cabin, a 7.5 m mast with a forestay, the sail furled on the
  boom; none left standing on the beach.
- **Bare slopes** between the summit, downtown and the old town, and the strip south of downtown: groves of trees.
- **Debug page:** every jump checked by a test (87 buttons): none lands you in a wall or in the water now (the
  lighthouse, the canal basin and the arch did; the bridge over the sunken street was inside a tower).
- Turning circles, main street at the observatory: the street ends at the terrace's ramp (the old "huge asphalt
  area" is gone); what's left there is the plain junction with the old town's north road (junction work below).

## Third pass (30 Nov, night)
- **Old town, inside the wall:** houses built against the wall where the blocks left gaps along its curve (17,
  fronts to the town, a lane of at least 2.6 m kept to the next house; the gates, the stairs up the wall and the
  station's stairways stay clear). The narrow strip right by the wall is the wall's own walk.
- Checked and left: the open places outside the wall are among village houses (no town-house rows there any more);
  the shops inside the wall are medieval fronts (counter, shutters, hanging sign — no plate glass); south-east of the
  wall are low village houses, the market's flat-roofed rows start 150 m away.
- **Clean district edges:** ground patches and street ribbons trimmed by a district's outline are now cut along it
  (they were kept or dropped triangle by triangle: zig-zag edges round downtown, the market's sand, everywhere).
- **Junctions:** zebra crossings across every arm, just outside each junction (not at shallow merges).

## Fourth pass (30 Nov, late)
- **Street bridges over the canal** carry the street: asphalt, centre dashes and both sidewalks run across (they were
  bare stone slabs as wide as the road alone). Their far copy, a flat box at mid-height, stood up through both ends
  of every arched bridge as a step (now under the deck). The ends meet the quay's paving.
- **Building site** moved 48 m east: its concrete frame stood across the sunken street's southern end (the street
  climbed straight into it). The site — hoarding, yard, huts — stops at the ring street's sidewalk (its south
  hoarding stood in the ring street's lanes: the 2 "cars through walls").
- **Station ramp posts** never stand on a street or a sidewalk (one did on the main street by the canal).
- **Viaduct over streets:** checked everywhere; the lowest is the main street at the forest end (5 m under the deck).
- **Ground ribbons** (streets, sidewalks, paths) have a column every 4 m across: on a sharp change in the ground
  (the cut round the observatory's terrace) the grass poked up through wide ones. The old town's north road now ends
  square on the terrace's east side.
- **Lake shore:** a line of foam and a band of wet sand follow the real waterline smoothly. The marina's pontoon
  starts at the real waterline (it lay 17 m up the beach) and its boats float again.
- **Canal walls:** from the canal you could skate out sideways under the quay and fall out of the world (the bot
  found it at the canal's mouth). The walls now hold you in; jumping out over the coping still works.

## Review with screenshots (30 Nov – 1 Dec)
Fixed during the review:
- Downtown's paving ended in a 6 m staircase against the ring street: cut along the outline now.
- Zebra crossings laid twice where two junctions sit close (main street × ring street), and the junction fillets at
  shallow merges came out as long dark slivers across the lanes: one crossing per arm, no fillet under 37°.
- The docks' container yard was an empty paved field west of x 282: it reaches west to the canal quarter's houses.
- A short stub of downtown street ended against the parapet of the bridge over the sunken street: gone.
Still to do (found in the review):
- (Done 1 Dec: it's the harbour's west embankment, now ending just past the waterline.) A long pale strip runs from the canal mouth's west quay straight south into the lake.
- (Done 1 Dec.) The pond is a flat dark disc from above.
- (Done 1 Dec: the yard and its paving start at the siding.) A lone container stack by the viaduct.
- Debug page: the arch jump lands in the canal (its ledge was shortened); "Sunken street" is fine (below sea level
  by design, the test flags it).
- At night the orchard's blossom crowns read as grey boulders close up.
- (Done 1 Dec.) The canal quarter's rows are very uniform from the air.

## Fifth pass (1 Dec)
- **Pond:** lighter water, a gradient of paler shallows to the bank (wobbly, not one hard ring), lily pads with a few
  flowers, reed beds in clumps at the water's edge (the old reeds stood on the bank, mostly buried in it).
- **Docks' paving** starts at the siding: west of it, it ran under the canal quarter's houses, trees and paths.
- **Canal quarter:** the rows step down away from the water (tall on the quay, lower behind, small at the back
  lane), the odd house a storey taller or lower, some red roofs; trees in the gaps. It was one flat carpet of roofs.
- **Vineyards:** the groves from the last pass had put trees among the vines (removed: groves keep 8 m off them);
  the vineyard's grass layer had a staircase edge and dark patches of terrain poking through (cut along its outline,
  finer); the Vineyards station's forecourt flickered against it (now above it). The same outline cut applies to
  every ground layer (the market's stone too).
- The harbour's west embankment stops 8 m past the waterline, with a green light at its head.
- Checked: the arch jump lands on the ledge under the bridge (it's meant to be low; the test flagged the canal).
Still open from the review: (orchard blossom: specks and fallen petals since 1 Dec, check at night); (paths: darker since 1 Dec);
a few vines overlap the edge of the Vineyards station's forecourt.

## Sixth pass (1 Dec): street furniture from the model sheet, buses
- **No lettered boards** outside the stations any more (cinema, hotel, diner, post, library, arcade, radio, the
  market's tower, the dyers, the record shop's big board, the building site, the twist, lower street). The station
  names stay, and the shops' small signs.
- **Street furniture** (new `src/city/street.js`, laid last on the real map): traffic lights where the side streets
  meet the big ones downtown (one at the right-hand kerb of each way in; one street green, the other red, the
  people's lamps the opposite), finger posts at most crossroads (a board per nearest district, in its banner
  colour, a white line where a name would be; the ball on top in the district's own colour), tram shelters every
  200 m or so along the big streets (the roof is a ledge and its front edge grinds; people wait on the bench),
  hydrants and post boxes at the kerbs, scooters parked in the old town's lanes, newsstands under the elevated
  stations. Downtown's old bus stops are the same shelters now.
- **Cafés** use the model sheet's table, chairs with backs and parasol (it bounces); a table no longer stands in a
  wall (one by the old town's rampart had its parasol inside it). **Bike racks** are the sheet's hoops with bikes.
- **Buses** on the main street, the cross street, downtown's ring and the old town's ring: you can ride on the
  roof. Downtown's ring street had no traffic at all; loops are driven round now (half each way). Every vehicle on
  a street keeps the same speed and gap (they used to drive through each other).
- **Vehicles were half black**: every fixed-colour part (glass, bumpers, hub caps, the bus's cream top) drew black
  — an instanced mesh without instance colours sharing the material with one that has them. Fixed.
- **Grass through the streets**: where the ground bends between a ribbon's samples (the foot of the old town's
  hill by the ring street, the canal's banks) it poked up through streets and sidewalks; those cells are laid again
  finer now (and where the ribbon stood off a hollow, the dashes no longer sink under it). Paint, junction asphalt
  and zebras are a little higher to stay on top.

## Review with screenshots (1 Dec, after the sixth pass)
- **Black awnings from afar**: every thin slab seen at a grazing angle (the market's stall awnings beyond ~30 m,
  canopies, roofs of shelters) showed its black outline shell through its top: the surfaces are pushed back in depth
  (polygonOffset 1, 1), the outline shell wasn't. The outline material has the same offset now.
- **Paving with grass through it** (downtown's north edge, every ground layer): ground layers are laid finer where
  the ground bends, like the streets.
- **The beach** was a broad empty strip: parasols in loose rows with towels and people in the sun, three lifeguard
  chairs (the seat is a ledge), two ice-cream stands by the sea wall (a menu on the back). Picnics and sunbathers go
  home at night.
- Gravel paths a shade darker (from the air they read as white lines); the observatory's terrace too.
- Gardens outside the old town's wall: most have a hedge round them now (a ledge to grind), open towards the town.
- The metro's tunnel portal into the old town's hill was a bare concrete slab on the hillside: its top is planted
  (lawn, shrubs round the edge, two trees).
- East of the docks road the market's stone runs on, a broad empty band: a double row of trees in planters (the
  sheet's, the rims grind) with benches facing the street.
- Debug views (`debugView`, `debugTopDown`) see as far as the game (the far plane at 3 km cut the hills into a pale
  wedge on the lake's horizon and hid the mountains).

## Compact city: clean up every street and bridge (branch `compact-city`)
The street network is decided (PLAN.roads in plan.js); how it looks on the ground is still buggy. Ride every
street end to end on a phone, then fix:
- Junctions: where two streets meet, one clean junction (no overlapping ribbons, no z-fighting, no gaps in the
  sidewalk; the lane dashes stop at the junction). Same where downtown's grid streets meet its ring street.
- Ends: every street ends on another street or at a place (station forecourt, lido, observatory terrace); no
  stubs from the old districts' streets poking out past their new outlines (market lanes, old town lanes,
  park trails, the old canal-quarter quays).
- Ground patches cut by the district outlines (the blotchy grey and sand edges outside downtown's ring and
  round the market): give every district a clean edge (kerb or grass verge) instead.
- Bridges: every street that crosses the canal has a bridge that meets the street at both ends (heights,
  width, sidewalks, parapet rails line up); footbridges land on the quays; nothing dips into the canal.
- Street over or under the metro: the viaduct clears every street with room to spare; where the line is in a
  cutting near a street, the street bridges it. No pier stands in a street or a sidewalk.
- Old town streets (ring, three radials) on the hill: no steps in the ribbon, sidewalks follow the slope.
- Cars: they drive the new streets; check they turn at junctions and never drive through a station or a house.
- Then `tools/geom.py` and the physics/camera bot on the new map.

## Compact city: everything that still looks wrong (review of 21 Nov 2026, from the air and at street level)
Seen in test shots (tools/shot.py with "view" / "top" steps). Fix in roughly this order.

### Streets and junctions
- Junctions: asphalt plates now cover every crossing and T (sidewalks and dashes no longer run through the
  middle). Kerb curves now round every corner (a 4.5 m fillet of asphalt between the two edges). Still missing: (zebra crossings added 30 Nov) a sliver of sidewalk
  shows where a plate meets a curved street at a shallow angle (main street × old town road above downtown).
- Downtown's own grid streets end in slanted cuts where the district outline trims them (north-west corner,
  next to the ring street): end them square on the ring street instead.
- DONE 30 Nov (cut along the outline): Ground patches trimmed by the district outlines have zig-zag triangle edges (downtown's pale ground and its
  sidewalk patches round the ring street, the market's sand ground). Give every district a clean edge (kerb,
  verge, or a hedge) and stop trimming patches triangle by triangle.
- The main street starts on a huge asphalt area at the observatory's terrace (with painted arrows): make the
  terrace a proper end (a little square, steps, the main street's last bend into it).
- Forest station: the cross street just stops under the viaduct. It needs a forecourt and a visible way up to the
  platforms (stairs or ramps) — same check for every elevated station. DONE 30 Nov (stairs at every elevated station).
- The arch spot's low ledge under the main street's stone bridge looks like loose white triangles from the quay. (Shortened to the arch, 30 Nov.)

### Districts
- Old town: blocks now have a second ring of houses round a small court. Still empty patches inside the wall where the blocks meet the curve of the wall and round the
  station's two stairways; fill them with houses that follow the wall. The rows round the open places outside
  the wall (terraceRow) are still tall town houses: make them village houses too. Big shop windows on the
  medieval houses are too large (shopFront glass); make them small medieval shop fronts.
- (Checked 30 Nov: no longer so.) Between the old town and the market (south-east of the wall) the market's houses are tall flat-roofed town
  houses with modern-looking windows: next to the medieval town they look out of place.
- Empty grass: the strip between the forest edge and downtown (under the metro's west side), the slopes between
  the summit and the old town, and the strip between downtown's ring and the canal quarter (under the metro's
  south side) are large plain lawns. Fill them: allotments, a park with paths, sports pitches, trees along the
  viaduct.
- Downtown: several blocks are empty (the cable car's corridor clears a diagonal through the middle); check which
  are empty on purpose. The cable now runs from the Needle down to Canal station across all of downtown: decide
  whether that is wanted.
- Marina: the sailboats are flat slabs with very tall masts; seen from afar the masts read as a grey comb. DONE 30 Nov.

### Water
- The canal now opens into the harbour basin. Still check from the quays: the stretch of quay between the
  embankment and the canal, the embankment's end in the lake, and the docks' quay wall west of x 222.
- The lake's shoreline is drawn by the 8 m terrain grid where it crosses the water: slightly angular up close.
  A smoother waterline (finer terrain along the shore, or a shore strip) would help everywhere.
- The canal's water is darker than the lake's; fine, but a short blend where they meet would look softer.

### Metro
- Check every station from the street: stairs/ramps up, forecourts, nothing of a district built under or into
  the viaduct (houses under the market's side of the line, the market hall's corner).
- The tunnel mouths on the old town's hill: look at them from the lanes (portal blocks, the cut in the slope).

### Playtest tour (22 Nov): 56 views at eye level, every district — what was found
Fixed:
- The game started underground: the spawn point was the old map's, and the summit terrace was built 58 m too low
  (heights in moved districts were shifted twice: the real height functions call each other by their patched names).
- The sky was a dark green sheet: the outer hills mesh assumed the map's width was a multiple of 48 m.
- Black voids across the canal: terrain tile skirts hanging in the open where the canal cuts the terrain.
- Downtown towers drawn black: boxes given with their corners in reverse came out inside out (now any order works).
- The sunken street had no road surface (now asphalt and sidewalks); downtown's open ground was bare sandy earth
  (now paved).
- The skatepark had never been built (the viaduct crossed its spot): now in the north-east corner above the old
  town, with a path from the ring street.
- Street bridges over the canal now follow the street and span the quays (the promenade's bridge stood askew).
- Vineyards: irregular parcels on the real outline, hedge rows on posts with grapes, on grass.
- No junction plates down in the sunken street (its cross streets pass over on bridges).
- Debug views now use the terrain detail of their own camera (coarse far tiles hid roads in the pictures).
Also done after feedback (22 Nov, morning):
- The tower ("The Twist"): 80 m (96 m since 30 Nov), a twisting stack of glass storeys, a spiral gallery ramp from the round sky deck
  to the plaza (ride it down; its parapet top is the grind, nothing above it). The red pipe helix is gone.
- Docks: two container trails (single lines of stacks rising and falling, short gaps, pads at the turns, grinds
  only along the trail so a jump isn't pulled sideways), ramps up, a gantry crane with a high grind beam.
- Grapes on the vines; stone houses outside the wall get windows; the Old Town station's stairs come up inside
  the walls; quay paving never under the grass; paved forecourts under the elevated stations; the mountains
  across the lake taper away at both ends.
Second tour (22 Nov, 11:00), fixed: ground outside downtown was sand (now grass-green); white paving scraps
and straight allotment strips from the old strip fill (gone); the carousel had vanished (canal houses took its
lawn: built first now); brick boxes on the rail siding (now goods wagons); dark bands across the sunken street
(downtown's street ribbons draped into the cut: streets now stop at its rim); music garden gravel darker.
Roof routes (22 Nov): in the old town, planks from eave to eave across the lanes where the houses either side
stand about as high (cross town at roof level), washing lines with laundry under the eaves elsewhere (grinds).
Market: its houses already had stairs up their fronts, roof walkways and roof-to-roof links; an awning staircase
was added where the edge houses are low enough (one so far: most edge houses are too tall for awnings).
Check in play that the planks meet the roofs (no step up) and the lines are reachable from the roofs.
Feedback round (22 Nov, 15:00), done:
- Tower: deck furniture on a ring inside the rail; the gallery ramp now wraps outside the deck and starts flush
  with it at a marked gap (stripe, flags, RAMP sign).
- Record shop cellar: the market's and docks' paving no longer covers its ramp.
- Docks: lighthouse beam pinned to its lamp (it swept a 688 m circle over the docks), no wagons across the street,
  the sawtooth sheds' far model no longer a solid block over the roof.
- Market hall: the floating shade steps replaced by crate piles stepped up to the eaves on both long sides.
- Old town: all stone (a new ashlar texture; far copies were covering the near walls), new gatehouses (square
  towers over a round arch, collision matching what you see), three stairs up the inside of the wall to its walk,
  the wall blocks the camera, the camera checks three sight-lines (narrow lanes), the station's entrances small
  (steeper stairs roofed with cobbles, only the top 7.5 m open, a stone frame).
- Vineyard: trellis wires over every other row (grinds), harvest carts with a tailboard kicker, crate stacks.
Check in play: the stairs up the wall (only one of the three is easy to reach from a lane), the cart kickers'
angle, the old town station's stairs (steep: does skating up them work?).

Third tour (22 Nov, 14:30), 56 views + full map, fixed: a tree crown poking through the old town wall (no
trees in the wall's band now), the empty lawn where the skatepark used to be (a small park of trees), the
market's glaring pale paving (warmer), an orange patch of terrain spreading round the market (now grass).
Seen and left: forest trails that end in the open (north of the pond, west of the vineyards); the summit's two
short paths to nowhere; the cable from the tower deck reads as a thin line across downtown from above.
Still to fix:
- Fixed: the wedge under the canal-mouth bridge was the promenade's road strip draped down into the canal
  (street strips now stop at the canal's edge; bridges carry them).
- Docks: check in play that the trail's gaps are all jumpable and the sawtooth roofs ride well (three sheds,
  loading ramps up; about twenty loose containers now scattered about the yard).
- The tower's gallery: check in play that riding down never drops through between two slope pieces.
- Market: stalls irregular (waving rows, uneven spacing, some turned across, small squares with fountains and
  crate piles); things to ride by trade: spice heaps (soft kickers), barrel lines (grinds) and pyramids, marble
  fish/cheese counters (low ledges), bunting zig-zagging over the aisles (grinds), a loading yard east of the hall
  (sloped bay, dock edge grind, a truck to ride onto). Not yet ridden in play: check the heaps' slopes and the bunting.
- Canal quarter: three rows of houses now follow the winding canal; a few white paving scraps remain on the north
  quay west of the stone bridge; the allotment strips north of the canal still lie on old straight lines.
- Forest: the western strip is wooded now (its trees are smaller than the main forest's); the trails connect the
  glasshouse, the crag, the station and the pond.

### Checks (tools/geom.py, after the fixes below)
- Walkers through walls: 116 → 3; cars through walls: 24 → 2 (downtown loop at z 218, x −150/−183: something
  stands on the street by the building site); people standing in walls: 235 → 26 (mostly canal quarter quays).
  Rails: 92 flagged, 19 running under things: go through them.
- Fixed on the way: walker and stander paths of moved districts are now cut to their district (some ran off
  the map's west edge); the cross street's ribbon no longer dives into the sunken street (the bridge carries
  it, and cars follow bridge decks); every street is reserved before the districts are built (a house and the
  church's square stood on the old town's ring street); the church's square moved north-east of the ring.

### Lido (new)
- The lido's deck is a terrace 2 m above the lawn behind it (it must clear the ground at its back): the brick
  retaining wall faces the cable car's station; a few steps or a lawn bank on that side would soften it.
- The pool is shallow (you skate through it in a spray); deep water is the lake off the diving tower.
- Its record (surf, 138 bpm) takes over within about 60 m; check the crossfade from the lakeshore's 92 bpm.

### Bugs found and fixed in this review
- The move-as-a-block code re-processed every list on every group (a length was compared as an array), so each
  group trimmed away what the earlier groups had registered: most collision boxes, lamps, sounds and spots of
  the city were gone (only the last groups' remained). Fixed: buildings are solid again, 736 sound spots.
- The ferris wheel (and anything else that a builder both added to the scene and registered) was moved twice by
  the move-as-a-block code: a second wheel stood by downtown. Fixed; instanced meshes now stay at the origin.
- Turning circles were drawn where a street ends at a place (station, terrace, lido). Fixed.

## Strict review pass (22–25 Nov 2026)
Found and fixed: every pitched roof in the city was drawn inside out and turned 90°; every lettered sign in a shifted district stayed where it was built (invisible or far away: shop signs, MARKET, DYERS, RECORDS, THE TWIST…); old-town shop awnings, flat roofs inside the wall, houses across the wall or crowding the gates, white tubes, seams up the wall, stray eave boards, a fountain with no water; the empty docks yard; Old Town station entrances (raised lid, grass through the cobbles); the sky deck (lift door now faces the way down, a continuous stripe, the gap only where the ramp starts, chevrons on the ramp, the RAMP sign readable); the Market station's ramp ran through the market hall and into a road, the Canal station's into the building site.
- [x] Docks containers read a bit like toy blocks (checker colours on the end faces): doors on the ends, fewer white boxes.
- [x] Market stalls: the goods are single big coloured blocks; the hall's roof underside is very dark.
- [x] Old Town station: at the top end of each stairway there is a small kerb where the street slopes across it (it stopped you dead: fixed, see above).
- [x] Lakeshore lawn between the road and the canal quarter is still mostly bare west of the ferris wheel (the canal quarter's new tree clumps only reach its north edge): paths and trees there.
- [x] Downtown: the block north of the tower plaza and the sky-rail block are still empty paving (pocket parks).
- [ ] Not yet reviewed in round 2: park/forest, observatory hill and vineyards, the suburbs outside the old wall.
- [x] Wide empty lawn south of the old town between the roads (about x 100–160, z −250) (an orchard).
- [x] Lift checked in play: you come out on the deck behind your skater, looking down the stripe at the RAMP sign (the camera used to face you at both ends).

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
