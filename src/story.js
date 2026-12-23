// ============================================================
//  STORY — the scenes of worlds 2–5, the choice at the Mood Engine and
//  its four endings, and the morning after.
// ============================================================

// ---------------- WORLD 2 ARRIVAL: the toaster's aerial ----------------
function roofIntroShots(W) {
  const S = W.screen.pos, sc = (x, y, z) => [S.x + x, S.y + y, S.z + z], J = V3(8, 0, -8.5), B = V3(4.6, 0, -6.9), bJ = faceTo(B, J), T = W.den.toaster;
  const juno = { cam: [J.x + 1.3, 2.35, J.z - 2.4], look: [J.x - 0.1, 2.0, J.z] };
  return [
    { cut: true, cam: [19, 6.4, 13], look: [3, 4.6, -24], music: 'reveal', lean: 0.12, actors: { juno: { pos: [J.x, 1.36, J.z], yaw: Math.PI, pose: 'sit', mood: 'neutral', visible: true }, bolt: { pos: [B.x, 0, B.z], yaw: bJ, pose: 'stand', mood: 'neutral', visible: true, toaster: false }, drone: { visible: false } }, screen: { mode: 'minister', caption: 'THE SUNSET IS ON SCHEDULE' }, who: '', text: 'Upper Gleam, ten to seven. The sun is going down on schedule.' },
    { ...on(B, bJ, { d: 2.8, a: -0.5, h: 1.66, y: 1.38 }), move: 1.8, actors: { bolt: { pose: 'shrug' } }, who: 'BOLT', text: 'So, this is my workshop. Don’t lean on anything, don’t look down, and mind your head. That’s the toaster’s aerial.' },
    { cam: [T.x + 1.7, 1.75, T.z + 1.9], look: [T.x, 1.05, T.z], move: 1.2, actors: { bolt: { pose: 'think', yaw: faceTo(B, T) } }, who: 'BOLT', text: 'Listen to it. It speeds up when it’s warm. It drags when it’s sad. I’ve never met a *machine* that does that.' },
    { ...juno, move: 1.3, actors: { juno: { mood: 'neutral', yaw: Math.PI - 0.3 } }, who: 'JUNO', text: 'These were hers too. The headphones. She said they were too heavy for a quiet person.' },
    { ...on(B, bJ, { d: 2.3, a: 0.4, h: 1.66, y: 1.38 }), move: 0.9, actors: { bolt: { pose: 'stand', yaw: bJ } }, who: 'BOLT', text: 'Is she a quiet person?' },
    { ...juno, move: 0.8, who: 'JUNO', text: 'She is now.' },
    { cam: sc(-3, -6, 24), look: sc(0, -1.2, 0.3), move: 1.6, sfx: 'glitch', music: W.song, flash: '#ff2e88', screen: { mode: 'dj' }, who: 'DJ STATIC', text: 'Evening, roof people! Five more relays, and these are the *big* ones. Get these up and we can reach *everybody!*' },
    { ...on(B, bJ, { d: 2.4, a: -0.3, h: 1.66, y: 1.38 }), move: 1.1, actors: { bolt: { pose: 'nervous', mood: 'worried' } }, who: 'BOLT', text: 'Sorry, does it bother you that he never plays a request? He only ever asks for *coverage*.' },
    { cam: [7.3, 1.9, -2.7], look: [5.9, 1.45, -7], move: 1.0, actors: { juno: { pos: [J.x - 0.7, 0, J.z + 1.9], yaw: faceTo(V3(J.x - 0.7, 0, J.z + 1.9), B), pose: 'ready', mood: 'grin' } }, who: 'JUNO', text: 'It’s a radio, Bolt. Coverage is what it’s *for*.' },
    { move: 0.4, actors: { bolt: { pose: 'wave', mood: 'worried' } }, who: 'BOLT', text: 'If you fall, the Ministry’s put up a safety net. It’s very comfortable. That’s the part that worries me.' }
  ];
}

// ---------------- WORLD 2 ENDING: Agent Juno ----------------
function roofOutroShots(R, J, W) {
  const T = stageAt(W, R, J), f = T.front, S = W.screen.pos, sc = (x, y, z) => [S.x + x, S.y + y, S.z + z], D = T.at(1.6, -2.3, 2.45), dy = Math.atan2(T.p.x - D[0], T.p.z - D[2]);
  return [
    { cut: true, ...f(8.5, 4.4, 5), actors: { juno: { pos: T.p.toArray(), yaw: T.yaw, pose: 'hype', mood: 'mega', visible: true }, drone: { pos: T.at(20, -20, 18), visible: true, mood: 'proud' } }, who: 'DJ STATIC · RADIO', text: 'That’s the set! All five! From the river to the ring road, kid, they can hear you *breathe!*' },
    { ...f(3.6, 1.7, 1.4), move: 1.3, actors: { juno: { pose: 'wave', mood: 'grin' } }, who: 'BOLT · RADIO', text: 'Everybody’s out on the balconies! Mrs. Okafor’s got a saucepan! It’s a *Tuesday*, Juno! Nobody does anything on a Tuesday!' },
    { ...f(5.4, 2.3, 3.2, 1.8), move: 1.5, sfx: 'whoosh', actors: { drone: { pos: D, yaw: dy, mood: 'proud' }, juno: { pose: 'stand', mood: 'neutral', yaw: dy + Math.PI } }, who: 'SMILE DRONE', text: 'RELAY NETWORK: COMPLETE. CITY COVERAGE: ONE HUNDRED PERCENT. ♪' },
    { ...f(4.4, 2.2, 2.4, 1.9), move: 0.8, music: 'unease', who: 'SMILE DRONE', text: 'THE MINISTRY THANKS YOU FOR YOUR SERVICE, *AGENT JUNO*.' },
    { ...f(2.1, 1.6, 0.6), move: 0.6, actors: { juno: { mood: 'shock', pose: 'nervous', yaw: T.yaw } }, who: 'JUNO', text: '…Agent?' },
    { ...f(3.2, 1.3, -1.6), move: 0.4, roll: 0.1, who: 'BOLT · RADIO', text: '*AGENT?!*' },
    { ...f(3.4, 2.4, 1.8), move: 0.9, actors: { juno: { mood: 'worried', pose: 'think' }, drone: { pos: T.at(12, -14, 20) } }, who: 'DJ STATIC · RADIO', text: 'Ha! Ha ha. Somebody’s stuck the wrong label on the wrong… listen, I’ve got a meeting. A *gig*. Streets next! Static, out!' },
    { cut: true, cam: sc(1, -3, 17), look: sc(0, -0.8, 0.35), sfx: 'glitch', flash: '#c8102e', screen: { mode: 'news', caption: 'SONIC ATTACK ON UPPER GLEAM', sub: 'POLICE SEEK A MASKED SKATER FROM THE TERROR GROUP “THE HUSH”' }, who: 'GNN', text: 'Breaking news. A sonic attack on Upper Gleam tonight. Police are looking for a masked skater from the terror group known as *the Hush*.' },
    { cam: sc(-2.5, -2.6, 13), look: sc(-1, -0.6, 0.35), move: 1.2, screen: { mode: 'kevin' }, who: 'GNN', text: 'The suspect wears big yellow headphones. With us in the studio is Kevin, 34, who used to hum. Kevin, how do you feel?' },
    { cam: sc(1.2, -2.2, 11), look: sc(0.4, -0.6, 0.35), move: 0.8, who: 'KEVIN, 34', text: 'I feel a level amount of good. Thank you for asking. …Nobody asked.' },
    { cut: true, ...f(2.5, 1.65, 0.8), actors: { juno: { pose: 'think', mood: 'worried', yaw: T.yaw } }, who: 'JUNO', text: 'Who’s the Hush? I’ve never met a hush.' },
    { ...f(3.2, 1.8, -1.5), move: 0.9, actors: { juno: { pose: 'nervous', mood: 'shock' } }, who: 'BOLT · RADIO', text: 'Juno. That sketch. That’s your chin, and those are your nana’s headphones. And that isn’t Kevin’s jumper.' },
    { ...f(2.4, 1.6, 0.9), move: 0.9, actors: { juno: { pose: 'stand', mood: 'worried' } }, who: 'JUNO', text: 'Nobody else has headphones like these. *Nobody*. So how come they had a drawing ready?' },
    { cam: [T.p.x + T.side.x * 1.2, T.p.y + 3.2, T.p.z + T.side.z * 1.2], look: W.tower ? [220, STREET + 250, -300] : [0, 60, 0], move: 2.4, onEnter: 'wink', actors: { juno: { pose: 'lookup' } }, who: 'MINISTER GLEE', text: 'Sleep well, Gleam City. We’re listening. Better than ever.' }
  ];
}

// ---------------- WORLD 3 ARRIVAL: the Quiet Laundromat ----------------
function streetsIntroShots(W) {
  const S = W.screen.pos, sc = (x, y, z) => [S.x + x, S.y + y, S.z + z], L = V3(-26.4, 0, 55), J = V3(-21.8, 0, 54), Bo = V3(-20.4, 0, 57.4), toL = faceTo(J, L), LJ = faceTo(L, J), BL = faceTo(Bo, L);
  const lull = (d = 2.2, a = 0.4) => on(L, LJ, { d, a, h: 1.55, y: 1.3 }), juno = (d = 2.3, a = -0.4) => on(J, toL, { d, a }), bolt = (d = 2.5, a = 0.4) => on(Bo, BL, { d, a, h: 1.66, y: 1.38 });
  return [
    { cut: true, cam: [-11, 5.2, 61.5], look: [3, 17, -70], music: 'unease', lean: 0.1, screen: { mode: 'news', caption: 'THE HUSH STRIKE THE LANTERN MARKET', sub: 'NOODLE STAND DESTROYED · SUSPECT STILL AT LARGE' }, actors: { juno: { pos: J.toArray(), yaw: Math.PI, pose: 'lookup', mood: 'worried', visible: true }, bolt: { pos: Bo.toArray(), yaw: Math.PI + 0.2, pose: 'nervous', mood: 'worried', visible: true, toaster: false }, lull: { pos: [L.x - 3.4, 0, L.z], yaw: LJ, visible: false }, drone: { visible: false } }, who: 'GNN', text: 'The Hush have struck again! A noodle stand in the Lantern Market, *gone*. Witnesses remember big yellow headphones and very little else.' },
    { cam: sc(1.5, -3, 21), look: sc(0, -1.2, 0.35), move: 1.8, who: 'GNN', text: 'Stay indoors. Stay cheerful. If you hear music, hum the anthem until it passes.' },
    { cut: true, ...on(J, Math.PI - 0.4, { d: 2.4, a: 0.4 }), actors: { juno: { pose: 'shrug', mood: 'worried', yaw: Math.PI - 0.4 } }, who: 'JUNO', text: 'I’ve eaten at that stand *once*. I left a *tip*.' },
    { ...on(Bo, Math.PI + 0.7, { d: 2.6, a: -0.3, h: 1.66, y: 1.38 }), move: 1.0, actors: { bolt: { pose: 'point', yaw: Math.PI + 0.7 } }, who: 'BOLT', text: 'Your face is on every lantern from here to the canal. I counted two hundred and twelve of you. You look cross in all of them. Sorry.' },
    { ...both(L, J, { d: 5, h: 1.9, s: 1, y: 1.05, turn: -1 }), move: 1.2, sfx: 'whoosh', music: 'hush', actors: { lull: { pos: L.toArray(), visible: true, pose: 'armsCross' }, juno: { pose: 'stand', mood: 'shock', yaw: toL }, bolt: { pose: 'nervous', mood: 'shock', yaw: BL } }, who: 'LULL', sign: 'PSST.', text: 'PSST. IN HERE. UNLESS YOU’D RATHER DISCUSS IT WITH A DRONE.' },
    { ...juno(), move: 0.9, who: 'JUNO', text: 'Who are you? And why is your *coat* talking?' },
    { ...lull(), move: 0.9, who: 'LULL', sign: 'LULL. THE HUSH.', text: 'LULL. I RUN THE HUSH. THERE ARE FOUR OF US AND A KETTLE.' },
    { ...bolt(), move: 0.9, actors: { bolt: { pose: 'think' } }, who: 'BOLT', text: 'Can you not speak? Sorry. That’s rude. *Is* it rude? Sorry.' },
    { ...lull(2.0, -0.35), move: 0.9, who: 'LULL', sign: 'I CAN SPEAK.', text: 'I CAN. BUT IF I SAY ONE WORD OUT LOUD, EVERY DRONE ON THIS STREET TURNS ROUND.' },
    { ...juno(2.2, 0.3), move: 0.8, actors: { juno: { pose: 'think', mood: 'neutral' } }, who: 'JUNO', text: 'Why would they do that?' },
    { ...lull(1.8, 0.2), move: 0.7, who: 'LULL', sign: 'LONG STORY.', text: 'LONG STORY. SMALL SIGN.' },
    { cam: [-15.6, 2.0, 50.4], look: [-23.5, 2.1, 55.4], move: 1.2, sfx: 'whoosh', actors: { drone: { visible: true, pos: [-20, 4.3, 47], yaw: 0.4, mood: 'happy' }, juno: { pose: 'nervous', mood: 'shock' }, lull: { pose: 'nervous' } }, who: 'SMILE DRONE', text: 'KEEP LEFT. MIND THE KERB. HAVE A COMPLIANT EVENING. ♪' },
    { ...lull(1.9, 0.5), move: 1.0, actors: { drone: { pos: [-60, 12, 30] } }, who: '', text: '(Lull doesn’t move until it has gone. Her hands are over her earmuffs.)' },
    { ...lull(2.2, -0.3), move: 0.8, actors: { lull: { pose: 'point' }, juno: { pose: 'stand', mood: 'neutral' } }, who: 'LULL', sign: 'YOUR RELAYS.', text: 'THE RELAYS YOU SWITCHED ON FOR YOUR PIRATE. DID YOU THINK THEY WERE LOUDSPEAKERS?' },
    { ...lull(1.6, 0.15), move: 0.6, who: 'LULL', sign: 'MICROPHONES.', text: 'THEY’RE MICROPHONES.' },
    { ...juno(1.8, 0.3), move: 0.6, roll: 0.05, actors: { juno: { pose: 'nervous', mood: 'shock' } }, who: 'JUNO', text: '…But everybody *danced*.' },
    { ...lull(2.1, 0.45), move: 0.8, actors: { lull: { pose: 'armsCross' } }, who: 'LULL', sign: 'ALL ON FILE.', text: 'AND EVERY STEP WENT ON FILE. WHO DANCES. HOW FAST. NEXT TO WHOM.' },
    { ...juno(2.6, -0.5), move: 0.8, actors: { juno: { pose: 'stand', mood: 'worried' } }, who: 'DJ STATIC · RADIO', text: 'Kid! Don’t listen to the earmuff woman! The Hush blow up *noodles!* It was on the *news!*' },
    { ...lull(2.0, 0.2), move: 0.7, who: 'LULL', sign: 'ASK HIM WHERE HE IS.', text: 'ASK HIM WHERE HE BROADCASTS FROM.' },
    { ...juno(2.3, -0.2), move: 0.6, who: 'DJ STATIC · RADIO', text: '…I’m going into a tunnel.' },
    { ...bolt(2.5, -0.3), move: 0.9, actors: { bolt: { pose: 'shrug', mood: 'neutral' } }, who: 'BOLT', text: 'I might have something. It clips on. The street still gets its music, but anybody listening *in* just gets whales.' },
    { ...juno(2.2, 0.35), move: 0.7, actors: { juno: { mood: 'neutral', yaw: faceTo(J, Bo) } }, who: 'JUNO', text: '*Whales?*' },
    { ...bolt(2.2, 0.2), move: 0.7, who: 'BOLT', text: 'It was the first tape in the box.' },
    { cam: [-15.4, 2.6, 60.4], look: [-23.6, 1.2, 55.4], move: 1.0, flash: '#8ff0c8', sfx: 'whoosh', actors: { lull: { visible: false }, juno: { pose: 'lookup', mood: 'shock', yaw: toL }, bolt: { pose: 'lookup', mood: 'shock' } }, who: 'BOLT', text: '…She’s gone. How is she that quiet on *wheels?*' },
    { cam: [-14, 2.5, 46.5], look: [-21.6, 1.35, 55], move: 1.3, music: 'streets', screen: { mode: 'minister', caption: 'CURFEW IS FOR YOUR COMFORT' }, actors: { juno: { pose: 'ready', mood: 'neutral', yaw: Math.PI }, bolt: { pose: 'wave', mood: 'neutral', yaw: Math.PI } }, who: 'JUNO', text: 'Two whole districts, Bolt. We did that. Let’s go and un-do it.' }
  ];
}

// ---------------- WORLD 3 ENDING: zero zero zero one ----------------
function streetsOutroShots(R, J0, W) {
  const S = W.screen.pos, sc = (x, y, z) => [S.x + x, S.y + y, S.z + z], L = V3(-26.4, 0, 55), J = V3(-21.8, 0, 54), Bo = V3(-20.4, 0, 57.4), toL = faceTo(J, L), LJ = faceTo(L, J), BL = faceTo(Bo, L);
  const lull = (d = 2.2, a = 0.4) => on(L, LJ, { d, a, h: 1.55, y: 1.3 }), juno = (d = 2.3, a = -0.4) => on(J, toL, { d, a }), bolt = (d = 2.5, a = 0.4) => on(Bo, BL, { d, a, h: 1.66, y: 1.38 });
  return [
    { cut: true, cam: [-13.6, 3.2, 62.6], look: [-23.6, 1.2, 55], music: 'hush', actors: { juno: { pos: J.toArray(), yaw: toL, pose: 'wave', mood: 'grin', visible: true }, bolt: { pos: Bo.toArray(), yaw: BL, pose: 'hype', mood: 'grin', visible: true, toaster: false }, lull: { pos: L.toArray(), yaw: LJ, pose: 'armsCross', visible: true, sign: 'TEA?' }, drone: { visible: false } }, who: '', text: 'Half an hour later, at the Quiet Laundromat. The kettle is on.' },
    { ...bolt(), move: 1.2, who: 'BOLT', text: 'Five out of five! The whole Ministry’s listening to *whales*. I feel like I ought to bring out an album.' },
    { cut: true, cam: sc(1.5, -2.4, 18), look: sc(0, -0.9, 0.35), sfx: 'glitch', flash: '#c8102e', music: 'unease', screen: { mode: 'news', caption: 'SECOND BOMB ROCKS THE MARKET', sub: 'MINISTRY PROMISES “EXTRA CALM” · CURFEW NOW STARTS YESTERDAY' }, who: 'GNN', text: 'A *second* bomb in the Lantern Market! The Hush have gone too far. As of tonight, the curfew starts yesterday.' },
    { cut: true, ...on(J, Math.PI, { d: 2.4, a: 0.4 }), actors: { juno: { pose: 'point', mood: 'shock', yaw: Math.PI } }, who: 'JUNO', text: 'I was *just there*. The only thing that blew up was my combo.' },
    { ...bolt(2.5, 0.2), move: 1.0, actors: { bolt: { pose: 'think', mood: 'worried' } }, who: 'BOLT', text: 'I’ve got the traffic camera. That’s a GNN van. They set it off, they filmed it, and then they did it again because somebody blinked.' },
    { ...lull(), move: 1.0, who: 'LULL', sign: 'WE WERE CHEAP.', text: 'EVERY GOVERNMENT NEEDS A MONSTER. WE WERE CHEAP.' },
    { ...on(L, LJ, { d: 1.35, a: 1.1, h: 1.75, y: 1.45 }), move: 1.1, actors: { juno: { pose: 'think', mood: 'neutral', yaw: toL } }, who: 'JUNO', text: 'There’s a tag on your earmuffs. That’s a Ministry number. Zero zero zero *one*.' },
    { ...lull(1.7, 0.1), move: 0.8, actors: { lull: { pose: 'stand' } }, who: 'LULL', sign: '. . .', text: '. . .', speed: 5 },
    { ...lull(2.1, -0.4), move: 0.8, actors: { lull: { pose: 'shrug' } }, who: 'LULL', sign: 'EVERYTHING HAS ONE.', text: 'EVERYTHING HERE HAS A MINISTRY NUMBER. YOUR SKATES. YOUR TEETH, PROBABLY.' },
    { ...juno(2.0, 0.3), move: 0.8, actors: { juno: { pose: 'armsCross', mood: 'worried' } }, who: 'JUNO', text: 'Mine’s got seven digits. You’re the *first thing on the list*.' },
    { ...lull(1.9, 0.35), move: 0.8, actors: { lull: { pose: 'armsCross' } }, who: 'LULL', sign: 'NOT HERE.', text: 'ASK ME SOMEWHERE WITH NO LANTERNS.' },
    { ...bolt(2.6, -0.2), move: 1.0, actors: { bolt: { pose: 'nervous', mood: 'worried' } }, who: 'BOLT', text: 'Sorry, there’s a cable. All the relays feed one fat cable, and it goes down into the subway. Could we maybe stop and *think* before we…' },
    { ...juno(2.2, 0.55), move: 0.7, actors: { juno: { pose: 'point', mood: 'worried', yaw: faceTo(J, Bo) } }, who: 'JUNO', text: 'You *always* want to stop and think.' },
    { ...bolt(1.9, 0.25), move: 0.7, actors: { bolt: { pose: 'stand', mood: 'worried', yaw: faceTo(Bo, J) } }, who: 'BOLT', text: 'Well, one of us has to. You’re always *busy*.' },
    { ...both(J, Bo, { d: 3.6, h: 1.7, s: -1, y: 1.1 }), move: 0.9, actors: { juno: { pose: 'lookdown', mood: 'neutral' }, bolt: { pose: 'lookdown' } }, who: '', text: '(The kettle clicks off. Nobody pours.)' },
    { ...juno(2.1, 0.5), move: 0.8, actors: { juno: { pose: 'stand', mood: 'smug' } }, who: 'JUNO', text: '…Bring the toaster. It might be cold down there. It’ll want company.' },
    { ...bolt(2.0, 0.3), move: 0.7, actors: { bolt: { mood: 'grin', toaster: true } }, who: 'BOLT', text: 'It *does* drag when it’s cold.' },
    { ...lull(2.3, 0.3), move: 1.0, music: 'subway', actors: { lull: { pose: 'point' } }, who: 'LULL', sign: 'FOLLOW THE CABLE.', text: 'FOLLOW THE CABLE. SEE WHO’S HOLDING THE OTHER END.' }
  ];
}

// ---------------- WORLD 4 ARRIVAL: the acoustics ----------------
function subwayIntroShots(W) {
  const S = W.screen.pos, sc = (x, y, z) => [S.x + x, S.y + y, S.z + z], J = V3(0, 0, -28), Bo = V3(2.6, 0, -29.6), L = V3(-3.4, 0, -31.5), BJ = faceTo(Bo, J), JB = faceTo(J, Bo), LJ = faceTo(L, J);
  const bolt = (d = 2.5, a = 0.4) => on(Bo, BJ, { d, a, h: 1.66, y: 1.38 });
  return [
    { cut: true, cam: [-14, 5.2, -21], look: [1, 9, 41], music: 'anthem', lean: 0.1, screen: { mode: 'minister', caption: 'THE TRAINS ARE ON TIME' }, actors: { juno: { pos: J.toArray(), yaw: 0, pose: 'lookup', mood: 'neutral', visible: true }, bolt: { pos: Bo.toArray(), yaw: -0.4, pose: 'stand', mood: 'neutral', visible: true, toaster: true }, lull: { pos: L.toArray(), yaw: 0.5, pose: 'armsCross', visible: true, sign: '' }, drone: { visible: false } }, who: 'MINISTER GLEE', text: 'Good evening, commuters! The trains are on time. The trains are *always* on time. Please stop checking.' },
    { cam: [-5, 2.6, -21.5], look: [1, 1.5, -30], move: 1.8, who: 'ANNOUNCEMENT', text: 'MIND THE GAP. ONE STEP. ONE SECOND. HAND ON THE RAIL. ♪' },
    { ...bolt(2.4, 0.3), move: 1.1, actors: { bolt: { mood: 'grin' } }, who: 'BOLT', text: 'I love that voice. My mum worked nights, so that voice did my bedtimes. “*This service terminates here.*” I’d be out like a light.' },
    { ...on(L, 0.5, { d: 2.2, a: 0.3, h: 1.55, y: 1.3 }), move: 1.0, actors: { lull: { pose: 'nervous' } }, who: 'LULL', sign: 'I STOP HERE.', text: 'THIS IS AS FAR AS I GO.' },
    { ...on(J, faceTo(J, L), { d: 2.3, a: 0.4 }), move: 0.9, actors: { juno: { pose: 'shrug', mood: 'neutral', yaw: faceTo(J, L) } }, who: 'JUNO', text: 'You fight the government with a *kettle*. What’s wrong with a station?' },
    { ...on(L, LJ, { d: 1.9, a: -0.3, h: 1.55, y: 1.3 }), move: 0.8, actors: { lull: { yaw: LJ } }, who: 'LULL', sign: 'ACOUSTICS.', text: 'THE ACOUSTICS.' },
    { cut: true, cam: [31, 2.5, 30.5], look: [46, 1.0, 42], flash: '#8ff0c8', sfx: 'whoosh', music: 'unease', actors: { lull: { visible: false }, bolt: { pose: 'point', yaw: 0.2, mood: 'neutral' }, juno: { yaw: 0.3, pose: 'stand' } }, who: 'BOLT', text: 'The cable’s inside that pipe. The big glowing one. They could at least have *tried*.' },
    { ...bolt(2.5, -0.3), move: 0.9, actors: { bolt: { pose: 'think', yaw: BJ } }, who: 'BOLT', text: 'There are junction boxes along it. Plug me into five, and I’ll stay by the van and work out where it ends.' },
    { ...on(J, JB, { d: 2.6, a: -0.5 }), move: 0.9, actors: { juno: { yaw: JB, mood: 'smug' } }, who: 'DJ STATIC · RADIO', text: 'Kid! There’s nothing down there but rats! Big ones! *Unionised!* Come back up! Rooftop party! I’ve got *crisps!*' },
    { ...on(J, JB, { d: 2.0, a: 0.3 }), move: 0.7, actors: { juno: { pose: 'think', mood: 'worried' } }, who: 'JUNO', text: 'Static. Where do you broadcast from?' },
    { move: 0.4, who: 'DJ STATIC · RADIO', text: '…You’re breaking up. *Krrr*. Krrrsh.' },
    { ...on(J, JB, { d: 1.8, a: 0.2 }), move: 0.5, actors: { juno: { mood: 'smug', pose: 'stand' } }, who: 'JUNO', text: 'You’re doing that with your *mouth*.' },
    { ...both(J, Bo, { d: 4.2, h: 1.9, s: -1, y: 1.1 }), move: 1.1, music: 'subway', actors: { juno: { pose: 'ready', mood: 'grin', yaw: Math.PI / 2 }, bolt: { pose: 'wave', mood: 'worried' } }, who: 'BOLT', text: 'Juno? Stay off the tracks. …Juno. *Stay off the tracks*.' }
  ];
}

// ---------------- WORLD 4 ENDING: Communications, third floor ----------------
function subwayOutroShots(R, J0, W) {
  const St = W.studio, scr = W.screens.studio.pos, J = V3(St.x - 3.2, 0, St.z - 2.6), G2 = V3(St.x + 2.4, 0, St.z + 0.6), JG = faceTo(J, G2), GJ = faceTo(G2, J), toS = faceTo(J, scr), gS = faceTo(G2, scr);
  const juno = (d = 2.2, a = 0.4) => on(J, JG, { d, a }), gary = (d = 2.3, a = 0.35) => on(G2, GJ, { d, a, h: 1.66, y: 1.38 }), screen = (d = 4.6) => ({ cam: [scr.x - 0.6, scr.y - 0.7, scr.z - d], look: [scr.x, scr.y - 0.35, scr.z] });
  return [
    { cut: true, cam: [St.x - 5.8, 2.3, St.z - 7.2], look: [St.x + 1, 1.5, St.z + 2], music: 'roof', scr: 'studio', screen: { mode: 'dj', mini: true }, actors: { juno: { pos: [St.x - 0.2, 0, St.z - 8.6], yaw: 0.2, pose: 'stand', mood: 'neutral', visible: true }, static: { pos: G2.toArray(), yaw: 0.3, pose: 'dance', mood: 'grin', visible: true }, bolt: { visible: false }, lull: { visible: false }, drone: { visible: false } }, who: '', text: 'At the end of the cable there is a door, and behind the door somebody is dancing.' },
    { cam: [J.x - 1.3, 1.85, J.z - 2.2], look: [G2.x, 1.35, G2.z], move: 1.4, actors: { juno: { pos: J.toArray(), yaw: JG, pose: 'stand', mood: 'shock', skate: true } }, who: 'JUNO', text: '…Static?' },
    { ...gary(2.3), move: 0.9, music: 'stop', sfx: 'scratch', actors: { static: { yaw: GJ, pose: 'nervous', mood: 'shock' } }, who: 'DJ STATIC · LIVE', text: 'Kid! You’re, ha, you’re *early*. I was going to tidy up. Put some things in a drawer. Burn the drawer.' },
    { ...screen(4.0), move: 1.2, sfx: 'glitch', music: 'reveal', screen: { mode: 'project', lines: ['EST. 2009 · MINISTRY OF GOOD VIBES', 'ASSET: “DJ STATIC” (PIRATE)', 'PURPOSE: SOMEWHERE SAFE TO REBEL', 'RELAYS: MICROPHONES (DO NOT MENTION)', 'FIELD AGENT: J. (HAS NOT BEEN TOLD)', 'STATUS: GOING VERY WELL'] }, who: 'SCREEN', text: 'PROJECT STATIC. CONTROLLED OPPOSITION PROGRAMME. FIELD AGENT: J. (HAS NOT BEEN TOLD)', speed: 34 },
    { cut: true, ...juno(2.0, 0.4), actors: { juno: { pose: 'point', mood: 'shock' } }, who: 'JUNO', text: 'Field agent *J*.' },
    { ...gary(2.4, 0.4), move: 0.9, actors: { static: { pose: 'shrug', mood: 'worried' } }, who: 'DJ STATIC · LIVE', text: 'Look, people were always going to rebel. The Ministry just wanted them to do it somewhere with good reception.' },
    { ...juno(1.8, -0.2), move: 0.7, actors: { juno: { pose: 'armsCross', mood: 'worried' } }, who: 'JUNO', text: 'Take that thing off your head.' },
    { ...gary(1.8, 0.15), move: 0.6, sfx: 'whoosh', flash: '#ffffff', keep: true, actors: { static: { visible: false }, gary: { pos: G2.toArray(), yaw: GJ, visible: true, pose: 'lookdown', mood: 'worried' } }, do: () => { if (Game.W.props.tv) Game.W.props.tv.visible = true; }, who: 'GARY', text: '…Gary. Hi. Communications, third floor.' },
    { ...juno(1.9, 0.3), move: 0.7, actors: { juno: { pose: 'think', mood: 'neutral' } }, who: 'JUNO', text: 'That’s the most ordinary face I’ve ever seen.' },
    { ...gary(2.1, -0.3), move: 0.7, actors: { gary: { pose: 'shrug', mood: 'neutral' } }, who: 'GARY', text: 'I get that. I did jingles. “Good morning, Gleam City,” that’s mine. Then they gave me a telly to wear, and one night I played a record I actually *liked*.' },
    { ...juno(2.0, 0.1), move: 0.8, who: 'JUNO', text: 'Who was Static before you?' },
    { ...gary(2.0, 0.35), move: 0.8, actors: { gary: { pose: 'think' } }, who: 'GARY', text: 'Nobody! Well. There was a *real* one. A woman on a stolen frequency, in the gap between two stations. We nicked her catchphrase. They never caught her. She just stopped.' },
    { ...gary(1.7, 0.1), move: 0.7, actors: { gary: { pose: 'point', mood: 'shock' } }, who: 'GARY', text: 'All anyone ever saw was the headphones. Big yellow… oh. Oh, *kid*. That’s why they picked you.' },
    { ...juno(1.6, 0.2), move: 1.0, music: 'hush', actors: { juno: { pose: 'nervous', mood: 'worried' } }, who: 'JUNO', text: 'Forty metres of wire.' },
    { ...gary(1.9, 0.3), move: 0.6, actors: { gary: { pose: 'stand', mood: 'neutral' } }, who: 'GARY', text: 'What?' },
    { ...juno(1.6, 0.2), move: 0.6, actors: { juno: { pose: 'stand', mood: 'neutral' } }, who: 'JUNO', text: 'Nothing. My nana likes her toast crispy.' },
    { cam: [St.x - 2, 2.4, St.z - 4.8], look: [St.x - 0.7, 1.3, St.z + 0.6], move: 1.2, who: 'JUNO', text: 'What happened out there? There’s a stage. There are thirty-one lamps.' },
    { ...gary(2.2, 0.5), move: 1.0, actors: { gary: { pose: 'lookdown', mood: 'worried' } }, who: 'GARY', text: 'Party for the last train. 2009. She’d invited the whole city, and the whole city came. Then somebody pulled the power.' },
    { ...gary(1.9, 0.25), move: 0.7, who: 'GARY', text: 'Pitch black, hundreds of people, stairs. Thirty-one hurt. And one station man with a torch, counting the rest of them out. One step, one second…' },
    { ...juno(1.5, 0.1), move: 0.8, actors: { juno: { mood: 'shock' } }, who: 'JUNO', text: '…hand on the rail.' },
    { ...screen(4.4), move: 1.1, sfx: 'glitch', music: 'anthem', screen: { mode: 'minister', caption: 'A SPECIAL OFFER, JUST FOR YOU' }, actors: { juno: { pose: 'lookup', mood: 'shock', yaw: toS }, gary: { pose: 'lookup', mood: 'shock', yaw: gS } }, who: 'MINISTER GLEE', text: 'Juno! Our star agent! Don’t be cross with Gary, he did a lovely job. So did you. The whole city dancing, and every bit of it written down.' },
    { ...screen(3.6), move: 0.8, screen: { mode: 'minister', caption: 'COME IN · SIT DOWN · BE SAFE', wink: true }, who: 'MINISTER GLEE', text: 'Here’s what I’d like. Come in, sit down, and leave the relays humming. And your friend Bolt can finish his lie-down and go home.' },
    { cut: true, ...juno(2.0, 0.35), music: 'unease', actors: { juno: { pose: 'nervous', mood: 'shock', yaw: JG }, gary: { yaw: GJ, pose: 'nervous' } }, who: 'JUNO', text: '*What* lie-down? Bolt? Bolt!' },
    { ...juno(1.9, -0.2), move: 0.7, sfx: 'glitch', screen: { mode: 'static' }, who: 'BOLT · RADIO', text: 'Juno. It is me, Bolt. I am in the deep canals, under the Mood Engine. Come alone.', speed: 26 },
    { ...gary(2.0, 0.2), move: 0.8, actors: { gary: { pose: 'think', mood: 'worried' } }, who: 'GARY', text: 'That’s not him.' },
    { ...juno(1.9, 0.3), move: 0.6, who: 'JUNO', text: 'How do *you* know?' },
    { ...gary(1.8, 0.1), move: 0.6, who: 'GARY', text: 'He didn’t say sorry *once*.' },
    { cam: [St.x - 4.6, 2.3, St.z - 6], look: [G2.x - 1, 1.3, G2.z - 0.6], move: 1.1, actors: { juno: { pos: [St.x - 0.4, 0, St.z - 7.4], yaw: 0.4, skate: true, pose: 'ready', mood: 'smug' } }, who: 'JUNO', text: 'You’ve got a microphone, Gary, and nothing left to lose. Have a think about that.' },
    { ...gary(2.3, 0.3), move: 0.9, actors: { juno: { visible: false }, gary: { pose: 'shrug', mood: 'worried' } }, who: 'GARY', text: '…I’ve got a *pension* to lose.' }
  ];
}

// ---------------- WORLD 5 ARRIVAL: four hundred phrases ----------------
function sewersIntroShots(W) {
  const J = V3(-163, 0, 11.5), L = V3(-157.6, 0, 12.2), JL = faceTo(J, L), LJ = faceTo(L, J);
  const lull = (d = 2.2, a = 0.4) => on(L, LJ, { d, a, h: 1.55, y: 1.3 }), juno = (d = 2.2, a = -0.4) => on(J, JL, { d, a });
  return [
    { cut: true, cam: [-178, 3.3, 9], look: [-160, 1.6, 11.3], music: 'unease', lean: 0.1, actors: { juno: { pos: J.toArray(), yaw: Math.PI / 2, pose: 'lookup', mood: 'worried', visible: true }, lull: { pos: [L.x + 9, 0, L.z], yaw: LJ, pose: 'stand', visible: false, sign: '' }, bolt: { visible: false }, static: { visible: false }, gary: { visible: false }, drone: { visible: false } }, who: 'JUNO', text: 'Bolt? …*BOLT?*' },
    { cam: [-171, 2.6, 7.5], look: [-161, 1.4, 11.4], move: 1.0, who: '', text: '(bolt… bolt… bolt…)', speed: 14 },
    { ...both(J, L, { d: 4.8, h: 1.9, s: -1, y: 1.1 }), move: 1.3, sfx: 'whoosh', music: 'hush', actors: { lull: { pos: L.toArray(), visible: true, pose: 'stand' }, juno: { pose: 'stand', mood: 'shock', yaw: JL } }, who: 'LULL', sign: 'NOT BOLT.', text: 'NOT BOLT. SORRY.' },
    { ...juno(), move: 0.8, actors: { juno: { mood: 'worried' } }, who: 'JUNO', text: 'I thought you didn’t *do* underground.' },
    { ...lull(), move: 0.7, who: 'LULL', sign: 'I DON’T.', text: 'I DON’T.' },
    { ...juno(2.0, 0.3), move: 0.8, actors: { juno: { pose: 'point' } }, who: 'JUNO', text: 'Somebody copied his *voice*.' },
    { ...lull(2.0, -0.3), move: 0.7, who: 'LULL', sign: 'SOMETHING.', text: 'SOMETHING. IT NEEDS ABOUT AN HOUR OF YOU. HE TALKS A LOT.' },
    { ...juno(1.9, -0.2), move: 0.7, actors: { juno: { pose: 'think' } }, who: 'JUNO', text: 'How do you know how long it needs?' },
    { ...lull(1.6, 0.15), move: 0.9, actors: { lull: { pose: 'lookdown' } }, who: 'LULL', sign: 'IT LEARNED ON MINE.', text: 'IT LEARNED ON MINE.', speed: 18 },
    { cam: [-168, 2.4, 9.2], look: [-150, 2.4, 9], move: 1.1, sfx: 'whoosh', who: 'SMILE DRONE', text: 'MIND YOUR STEP. ♪', actors: { drone: { visible: true, pos: [-140, 5, 2], yaw: -1.4, mood: 'happy' } } },
    { ...juno(1.7, 0.2), move: 0.9, actors: { drone: { visible: false }, juno: { pose: 'nervous', mood: 'shock' } }, who: 'JUNO', text: 'The drones. The trains. The *doors*. That’s all you.' },
    { ...lull(2.2, 0.45), move: 0.9, actors: { lull: { pose: 'stand' } }, who: 'LULL', sign: 'I SANG THAT NIGHT.', text: 'I SANG AT THE LAST TRAIN PARTY. THE LIGHTS WENT OUT IN MY CHORUS.' },
    { ...lull(2.0, 0.2), move: 0.7, who: 'LULL', sign: 'I SAID YES.', text: 'AFTERWARDS A NICE MAN ASKED FOR MY VOICE. SAFETY ANNOUNCEMENTS. I FELT GUILTY. I SAID YES.' },
    { ...lull(1.9, -0.25), move: 0.7, who: 'LULL', sign: '400 PHRASES.', text: 'ONE AFTERNOON. FOUR HUNDRED PHRASES. AFTER THAT IT HAD ENOUGH TO SAY *ANYTHING*.' },
    { ...lull(1.7, 0.1), move: 0.7, actors: { lull: { pose: 'shrug' } }, who: 'LULL', sign: 'CHOPSTICKS?', text: 'I BUY NOODLES, AND I ASK MYSELF IF I WANT CHOPSTICKS.' },
    { ...juno(2.0, -0.3), move: 0.9, actors: { juno: { pose: 'stand', mood: 'worried' } }, who: 'JUNO', text: '…How do we stop it?' },
    { cam: [-150, 2.8, 5.5], look: [-60, 4, 0], move: 1.9, shake: 0.6, sfx: 'rumble', actors: { lull: { pose: 'point', yaw: Math.PI / 2 }, juno: { pose: 'lookup', yaw: Math.PI / 2 } }, who: 'LULL', sign: 'THE MOOD ENGINE.', text: 'HEAR THAT? THE MOOD ENGINE. SIXTY BEATS A MINUTE, AND THE CITY WALKS IN TIME.' },
    { ...lull(2.2, 0.3), move: 1.2, actors: { lull: { pose: 'armsCross', yaw: LJ }, juno: { yaw: JL, pose: 'stand' } }, who: 'LULL', sign: 'FIVE VALVES.', text: 'FIVE VALVES. OPEN THEM ALL AND IT CHOKES. THEN IT WILL BE QUIET. YOU’VE NO IDEA HOW MUCH I’D LIKE THAT.' },
    { ...juno(2.4, -0.5), move: 0.9, who: 'GARY · RADIO', text: 'Kid! It’s Gary! Don’t *break* it! I’ve got a tape! My own stuff! Put that in, and the whole city gets something with a *bassline!*' },
    { ...juno(2.0, 0.3), move: 0.7, actors: { juno: { pose: 'shrug', mood: 'smug' } }, who: 'JUNO', text: 'One of you wants it playing his song, and one of you wants it dead. I just want *Bolt*.' },
    { cam: [-168.5, 2.3, 13.4], look: [-160, 1.3, 10.6], move: 1.3, music: 'sewers', flash: '#8ff0c8', actors: { lull: { visible: false }, juno: { pose: 'ready', mood: 'smug', yaw: Math.PI / 2 } }, who: 'JUNO', text: 'Five valves. Fine. If it’s got him, I’ll make it *cough him up*.' }
  ];
}

// ---------------- WORLD 5 FINALE ----------------
function sewersFinaleShots(R, J0, W) {
  const y = 20, E = W.engine, S = W.screen.pos, J = V3(168.2, y, -5.2), Ga = V3(163.8, y, -11.0), L = V3(163.4, y, 11.2), Bo = V3(166.6, y, -2.3), K = V3(165.8, y, -4.0), toE = faceTo(J, E), toS = faceTo(J, S);
  const sc = (dx, dy, dz) => [S.x + dx, S.y + dy, S.z + dz], p = (v, yaw, o) => on(v, yaw, Object.assign({}, o)), juno = (yaw, d = 2.1, a = 0.4) => on(J, yaw, { d, a }), scr = (d = 30, o = 0) => ({ cam: sc(-d, -4, o), look: sc(0, -1.5, 0) });
  const lull = (d = 2.1, a = 0.35) => on(L, faceTo(L, J), { d, a, h: 1.55, y: 1.3 }), gary = (d = 2.2, a = 0.35) => on(Ga, faceTo(Ga, J), { d, a, h: 1.66, y: 1.38 }), bolt = (d = 2.2, a = -0.4) => on(Bo, faceTo(Bo, J), { d, a, h: 1.66, y: 1.38 }), kev = (d = 2.1, a = -0.3) => on(K, faceTo(K, J), { d, a, h: 1.66, y: 1.38 });
  const group = { cam: [174.6, y + 2.5, -12.4], look: [165.9, y + 1.1, -3.0] }, wide = { cam: [184, y + 6, -14], look: [152, y + 6, 0] };
  const off = (who) => ({ [who]: { visible: false } });
  return [
    { cut: true, cam: [147, y + 4.4, 38], look: [164, y + 2.5, 0], music: 'anthem', shake: 0.8, sfx: 'rumble', scr: null, screen: { mode: 'minister', caption: 'PLEASE STEP AWAY FROM THE ENGINE', mood: 'open' }, actors: { juno: { pos: J.toArray(), yaw: toS, pose: 'stand', mood: 'worried', visible: true }, gary: { pos: [Ga.x - 4, y, Ga.z - 3.4], yaw: faceTo(Ga, J), visible: false }, lull: { pos: L.toArray(), yaw: faceTo(L, J), pose: 'armsCross', visible: false, sign: '' }, bolt: { pos: [150.4, y, 46], yaw: Math.PI, visible: false }, kevin: { pos: [149.4, y, 48], yaw: Math.PI, visible: false }, drone: { visible: false } }, who: 'MINISTER GLEE', text: 'Juno. Please. Step back from the edge. Hand on the rail.' },
    { ...scr(34, 5), move: 1.8, who: 'MINISTER GLEE', text: 'You weren’t there. It was so *dark*. I counted, and they walked. One step, one second. Four hundred and six people. I never lost one.' },
    { ...juno(toS, 2.0, 0.4), move: 1.0, music: 'hush', actors: { juno: { mood: 'neutral' } }, who: 'JUNO', text: 'And who pulled the power?' },
    { ...scr(26, -3), move: 1.0, screen: { mode: 'minister', caption: 'ONE STEP · ONE SECOND', mood: 'sad' }, who: 'MINISTER GLEE', text: '…It was very loud. I only wanted it to stop for a *minute*.', speed: 26 },
    { ...scr(24, 3), move: 0.8, who: 'MINISTER GLEE', text: 'If it stops now, they’ll all fall. Put it back, Juno. I’ll look after everyone. I always have.' },
    { ...gary(2.6, 0.4), move: 1.3, sfx: 'whoosh', actors: { gary: { pos: Ga.toArray(), visible: true, pose: 'offer', mood: 'grin' }, juno: { yaw: faceTo(J, Ga), mood: 'shock' } }, who: 'GARY', text: 'Don’t touch *anything!* One tape! Forty-one minutes! There’s a *key change!*' },
    { ...lull(2.4, -0.35), move: 1.3, sfx: 'whoosh', actors: { lull: { visible: true, pose: 'point' }, juno: { yaw: faceTo(J, L) } }, who: 'LULL', sign: 'BREAK IT.', text: 'BREAK IT. NOBODY SHOULD OWN THIS. NOT HIM. NOT HIM EITHER.' },
    { cam: [152.2, y + 2, 27], look: [150.3, y + 1.3, 36], move: 1.3, music: 'park', actors: { bolt: { pos: [150.9, y, 33], visible: true, skate: true, pose: 'wave', mood: 'worried', toaster: true }, kevin: { pos: [149.2, y, 35], visible: true, pose: 'stand', mood: 'neutral' } }, who: 'BOLT', text: 'Sorry! Sorry, coming through! Nobody press anything!' },
    { cut: true, cam: [171.2, y + 1.9, -1.4], look: [166.4, y + 1.35, -2.9], actors: { bolt: { pos: Bo.toArray(), yaw: faceTo(Bo, J), pose: 'shrug', mood: 'grin' }, kevin: { pos: K.toArray(), yaw: faceTo(K, J), pose: 'stand' }, juno: { yaw: faceTo(J, Bo), pose: 'hype', mood: 'mega' } }, who: 'BOLT', text: 'The pump room’s got a voice lock. It has to know who you are before it lets you out. So Kevin *hummed* at it.' },
    { ...kev(1.9, 0.35), move: 0.8, music: 'stop', sfx: 'hum', actors: { kevin: { pose: 'hum' } }, who: 'KEVIN', text: 'Mmmmmmmmmmmmmm.' },
    { ...bolt(2.1, -0.3), move: 0.7, who: 'BOLT', text: 'It’s never been able to work out what that *is*. It thought about it for a while, and then the door fell off.' },
    { ...juno(faceTo(J, Bo), 2.1, 0.35), move: 0.9, music: 'hush', actors: { juno: { pose: 'stand', mood: 'worried', yaw: faceTo(J, Bo) }, bolt: { pose: 'stand' } }, who: 'JUNO', text: 'You were right. We should’ve stopped and thought. I’m sorry.' },
    { ...bolt(1.9, -0.2), move: 0.7, actors: { bolt: { mood: 'worried' } }, who: 'BOLT', text: 'That’s *my* word. …I was very scared. I named all the pipes.' },
    { ...juno(toE, 2.2, 0.5), move: 1.1, music: 'unease', shake: 0.4, sfx: 'rumble', actors: { juno: { pose: 'lookup', mood: 'neutral', yaw: toE }, bolt: { yaw: faceTo(Bo, E), pose: 'lookup', mood: 'neutral' }, kevin: { yaw: faceTo(K, E) }, lull: { yaw: faceTo(L, E), pose: 'stand' }, gary: { yaw: faceTo(Ga, E), pose: 'stand', mood: 'worried' } }, who: 'JUNO', text: 'So it’s all in there. Everything the relays ever heard.' },
    { ...group, move: 1.1, who: 'BOLT', text: 'Every dance in the city. And that cable goes both ways. Whatever it hears, it can *play*.' },
    { ...wide, move: 1.6, music: 'hush', question: 'The Mood Engine is waiting. What does Gleam City hear?', choice: [
      { id: 'sixty', cls: 'c1', label: 'KEEP IT AT SIXTY', sub: 'Glee: “Nobody falls.”', back: 'THAT’S ONE WAY IT WENT. ◂◂ REWIND.', shots: () => [
        { ...juno(toS, 2.3, 0.35), move: 1.4, music: 'anthem', actors: { juno: { pose: 'offer', mood: 'neutral', yaw: toS } }, who: '', text: 'You put your hand on the rail. It’s warm. Sixty is very easy, once you stop counting.' },
        { ...scr(28, 2), move: 1.4, screen: { mode: 'minister', caption: 'EVERYBODY GOT HOME SAFE', mood: 'happy' }, who: 'MINISTER GLEE', text: 'There. You see? Nobody fell.' },
        { ...scr(20, 0), move: 1.0, sfx: 'glitch', screen: { mode: 'news', caption: 'AGENT JUNO: EMPLOYEE OF THE MONTH', sub: '“I FEEL A LEVEL AMOUNT OF GOOD,” SHE SAYS · HEADPHONES HANDED IN', ticker: 'EVERY MONTH, IN FACT' }, who: 'GNN', text: 'And finally: the Ministry’s employee of the month, for the sixth month running.' },
        { ...juno(faceTo(J, Bo), 1.8, 0.2), move: 1.2, actors: { juno: { yaw: faceTo(J, Bo), pose: 'stand', mood: 'neutral' }, bolt: { yaw: faceTo(Bo, J), pose: 'stand', mood: 'worried' } }, who: 'BOLT', text: 'Juno? It’s eight o’clock.' },
        { ...juno(faceTo(J, Bo), 1.5, 0.05), move: 0.8, actors: { juno: { mood: 'grin' } }, who: 'JUNO', text: 'And I’m delighted.', speed: 16 }] },
      { id: 'gary', cls: 'c2', label: 'PLAY GARY’S TAPE', sub: 'Gary: “There’s a key change!”', back: 'THAT’S ANOTHER WAY IT WENT. ◂◂ REWIND.', shots: () => [
        { ...gary(2.2, 0.2), move: 1.0, actors: { gary: { pose: 'hype', mood: 'mega', yaw: faceTo(Ga, J) } }, who: 'GARY', text: 'Really? *Really?* Oh, you won’t regret this. You might regret track four.' },
        { ...group, move: 1.2, music: 'roof', flash: '#ff2e88', actors: { bolt: { pose: 'dance', mood: 'mega' }, juno: { pose: 'dance', mood: 'mega' }, kevin: { pose: 'dance' }, gary: { visible: false } }, who: 'BOLT', text: 'It’s got a *bassline!* Juno, the Engine’s *dancing!* The whole city’s…' },
        { cut: true, ...scr(26, 0), sfx: 'glitch', screen: { mode: 'dj', gov: true, caption: 'TODAY’S MOOD: FREE' }, who: 'DJ STATIC', text: 'Good evening, Gleam City! This is your new Minister of Good Vibes. Today’s mood: *FREE!*' },
        { ...scr(18, 2), move: 1.1, who: 'DJ STATIC', text: 'It’s mandatory.' },
        { cut: true, ...juno(toS, 1.7, 0.25), music: 'unease', actors: { juno: { pose: 'nervous', mood: 'shock', yaw: toS }, bolt: { pose: 'lookup', mood: 'shock', yaw: faceTo(Bo, S) }, kevin: { pose: 'stand' } }, who: 'JUNO', text: '…Oh no.' },
        { ...bolt(2.0, -0.3), move: 0.8, who: 'BOLT', text: 'He was here ten seconds ago. He’s put the *telly* back on.' }] },
      { id: 'quiet', cls: 'c3', label: 'BREAK IT', sub: 'Lull: “NOBODY SHOULD OWN THIS.”', back: 'IT WENT LIKE THAT, ONCE. ◂◂ REWIND.', shots: () => [
        { ...wide, move: 1.0, music: 'stop', sfx: ['scratch', 'rumble'], shake: 1.4, flash: '#ffffff', screen: { mode: 'off' }, do: () => { Game.W.engineStop = true; }, who: '', text: 'The Mood Engine coughs, ticks, and stops. Nobody in Gleam City has ever heard it stop.' },
        { ...lull(2.0, 0.25), move: 1.3, actors: { lull: { yaw: faceTo(L, J), pose: 'stand' }, juno: { yaw: faceTo(J, L), pose: 'stand', mood: 'neutral' } }, who: 'LULL', sign: 'LISTEN.', text: 'LISTEN.' },
        { ...juno(faceTo(J, L), 2.0, 0.3), move: 0.8, who: 'JUNO', text: 'To what?' },
        { ...lull(1.6, 0.1), move: 0.8, who: 'LULL', sign: 'EXACTLY.', text: 'EXACTLY.' },
        { ...group, move: 1.4, who: '', text: 'Upstairs, forty thousand people went on walking. One step, one second. Nobody had told their feet.' },
        { ...bolt(2.0, -0.2), move: 1.0, actors: { bolt: { pose: 'lookdown', mood: 'worried', yaw: faceTo(Bo, J) } }, who: 'BOLT', text: 'It’s really quiet, isn’t it. …Sorry. I didn’t mean to say that so loud.', do: () => { Game.W.engineStop = false; } }] },
      { id: 'back', cls: 'c4', label: 'PLAY IT BACK', sub: 'Everything it ever heard, to everybody.', shots: () => playbackShots(W, { J, Ga, L, Bo, K, E, S, juno, scr, lull, gary, bolt, kev, group, wide, toS, toE, y }) }
    ] }
  ];
}

function playbackShots(W, o) {
  const { J, Ga, L, Bo, K, E, S, juno, scr, lull, gary, bolt, kev, group, wide, toS, toE } = o, jb = faceTo(J, Bo), jl = faceTo(J, L), jg = faceTo(J, Ga);
  return [
    { ...juno(toE, 2.2, -0.4), move: 1.2, music: 'unease', actors: { juno: { yaw: toS, pose: 'point', mood: 'smug' }, bolt: { yaw: faceTo(Bo, J) }, lull: { yaw: faceTo(L, J), pose: 'stand' }, gary: { visible: true, yaw: faceTo(Ga, J), pose: 'stand' }, kevin: { yaw: faceTo(K, J), pose: 'stand' } }, who: 'JUNO', text: 'They’re microphones. Fine. Then let everybody hear what’s on them.' },
    { ...scr(26, 2), move: 1.0, screen: { mode: 'minister', caption: 'THAT IS CLASSIFIED', mood: 'open' }, who: 'MINISTER GLEE', text: 'You can’t! That’s *classified!*' },
    { ...juno(toS, 1.8, 0.3), move: 0.8, who: 'JUNO', text: 'That’s Mrs. Okafor.' },
    { ...bolt(2.2, -0.35), move: 1.0, actors: { bolt: { pose: 'think', mood: 'neutral' }, juno: { yaw: jb, pose: 'stand' } }, who: 'BOLT', text: 'We can’t go in through their network, it’d see us coming. We’d need a transmitter they’ve never heard of.' },
    { ...juno(jb, 1.8, 0.2), move: 0.8, actors: { juno: { mood: 'grin' } }, who: 'JUNO', text: 'Bolt.' },
    { ...on(Bo, faceTo(Bo, J), { d: 1.9, a: 0.35, h: 1.6, y: 1.3 }), move: 0.7, actors: { bolt: { pose: 'lookdown', mood: 'shock' } }, who: 'BOLT', text: '…The *toaster*.' },
    { ...gary(2.2, 0.35), move: 1.0, actors: { gary: { pose: 'think', mood: 'neutral' }, juno: { yaw: jg, mood: 'neutral' } }, who: 'GARY', text: 'You’ll want a clear channel. I’ve got one. I’ve got the *only* one.' },
    { ...juno(jg, 1.9, 0.3), move: 0.7, who: 'JUNO', text: 'What about your tape?' },
    { ...gary(1.8, 0.15), move: 0.8, actors: { gary: { pose: 'lookdown', mood: 'worried' } }, who: 'GARY', text: '…It’s got a very long intro.' },
    { ...scr(24, 0), move: 1.4, sfx: 'glitch', flash: '#ff2e88', screen: { mode: 'gary' }, actors: { gary: { visible: false } }, who: 'GARY · ON AIR', text: 'Good evening. I’m not your pirate friend. I’m Gary, from Communications. I’m sorry about all of it. Please stay tuned.' },
    { ...bolt(2.1, -0.3), move: 1.0, music: 'hush', actors: { bolt: { pose: 'nervous', mood: 'worried' }, juno: { yaw: jb } }, who: 'BOLT', text: 'It’s asking for a voice. It won’t take orders from anybody but… itself.' },
    { ...lull(2.6, 0.3), move: 1.3, actors: { juno: { yaw: jl }, bolt: { yaw: faceTo(Bo, L), pose: 'stand' }, kevin: { yaw: faceTo(K, L) }, lull: { pose: 'nervous' } }, who: 'LULL', sign: '. . .', text: '. . .', speed: 4 },
    { ...juno(jl, 1.9, 0.3), move: 0.9, actors: { juno: { mood: 'worried' } }, who: 'JUNO', text: 'You don’t have to.' },
    { ...lull(1.9, 0.2), move: 1.4, music: 'stop', actors: { lull: { pose: 'stand', sign: '' } }, who: '', text: 'Her sign goes dark. She takes a breath. It has been a very long time.' },
    { ...lull(1.6, 0.05), move: 0.9, who: 'LULL, OUT LOUD', text: 'Attention, please.', speed: 16 },
    { ...wide, move: 1.6, sfx: 'whoosh', actors: { drone: { visible: true, pos: [172, 25, 4], yaw: faceTo(V3(172, 0, 4), L), mood: 'happy' } }, who: '', text: 'On every street in Gleam City, every drone stops, and turns round.' },
    { ...lull(1.9, -0.2), move: 1.2, who: 'LULL, OUT LOUD', text: 'This is the voice you’ve been hearing. It’s mine. I’d like it back.', speed: 24 },
    { cam: [176, 21.4, 13], look: [150, 44, 0], move: 2.0, music: 'finale', sfx: ['relay', 'rumble'], shake: 1.2, flash: '#ffd23f', keep: true, screen: { mode: 'engine', lines: ['VOICE ACCEPTED.', 'PLAYING EVERYTHING.'] }, do: () => { Look.wakeAll(V3(150, 20, 0)); Sound.R.unlocks = 5; Game.W.engineFree = true; }, actors: { juno: { pose: 'lookup', mood: 'shock', yaw: toE }, bolt: { pose: 'lookup', mood: 'shock', yaw: faceTo(Bo, E), toaster: true }, kevin: { yaw: faceTo(K, E) }, lull: { yaw: faceTo(L, E), pose: 'lookup' } }, who: '', text: 'The Mood Engine opens. And the city hears itself.' },
    { ...group, move: 1.6, actors: { juno: { pose: 'stand', mood: 'mega', yaw: 0.6 }, bolt: { pose: 'stand', mood: 'mega', yaw: 1.2 }, kevin: { yaw: 1.2 }, lull: { yaw: 1.6 } }, who: '', text: 'A saucepan. A tram, in tune. Two hundred people stamping in a park. Somebody laughing on a fourth-floor balcony. And under all of it, holding it together, a broken fridge.' },
    { ...kev(1.8, 0.35), move: 1.0, actors: { kevin: { yaw: faceTo(K, J), mood: 'shock' } }, who: 'KEVIN', text: '…That’s me.' },
    { ...on(Bo, faceTo(Bo, K), { d: 2.2, a: 0.75, h: 1.66, y: 1.38 }), move: 0.7, actors: { bolt: { yaw: faceTo(Bo, K), pose: 'hype', mood: 'mega' } }, who: 'BOLT', text: 'That’s you, Kevin. You’re the *bassline*.' },
    { ...scr(30, -4), move: 1.6, screen: { mode: 'minister', caption: '23:43 · OLD GLEAM CENTRAL · 2009', mood: 'sad' }, who: '', text: 'Near the end, a very old recording. A man counting in the dark. And all the way up the stairs, voices: *thank you. Thank you. Mind the step. Thank you.*' },
    { ...scr(24, 2), move: 1.0, who: 'MINISTER GLEE', text: 'I never heard them. I was *counting*.', speed: 24 },
    { ...scr(20, 0), move: 1.0, who: 'MINISTER GLEE', text: 'It was me. I pulled the switch. I’m so sorry. I’m so… I think I’d like to sit down now.', speed: 26 },
    ...epilogueShots()
  ];
}

// ---------------- THE MORNING AFTER ----------------
function epilogueShots() {
  const A = V3(8.6, 0, -12), N = V3(9.2, 0, -12), J = V3(7.0, 0, -9.6), B = V3(5.0, 0, -11.2), Lu = V3(14.6, 0, -8.6), Gl = V3(-8.6, 0, -12), K = V3(2.4, 0, -14.6), Ga = V3(0.4, 0, -13.4), O = V3(2.6, 0, 6.6), S = V3(0, 15, -57.45);
  const nana = (d = 2.2, a = 0.35) => on(N, 0.1, { d, a, h: 1.5, y: 0.92 }), JN = faceTo(J, N), juno = (d = 2.1, a = 0.35) => on(J, JN, { d, a }), BJ = faceTo(B, J), sc = (x, y, z) => [S.x + x, S.y + y, S.z + z];
  return [
    { cut: true, keep: true, flash: '#ffffff', music: 'park', cam: [30, 11, 24], look: [0, 3, -20], lean: 0.1, world: (cs) => { loadWorld('park', { epilogue: true }); cs.W = Game.W; for (const r of Game.W.relays) activateRelay(r, true); Sound.R.unlocks = 5; Look.wakeAll(V3(0, 0, 0), true); Game.finished = true; try { localStorage.setItem('offbeat.finished', '1'); } catch (e) {} },
      screen: { mode: 'off' }, actors: { nana: { pos: [N.x, 0.55, N.z], yaw: 0.1, pose: 'sit', mood: 'neutral', visible: true }, juno: { pos: J.toArray(), yaw: JN, pose: 'stand', mood: 'grin', visible: true }, bolt: { pos: B.toArray(), yaw: BJ, pose: 'stand', mood: 'grin', visible: true, toaster: false }, lull: { pos: Lu.toArray(), yaw: 0.5, pose: 'stand', visible: true, sign: '' }, glee: { pos: [Gl.x, 0.55, Gl.z], yaw: 0.4, pose: 'sit', mood: 'neutral', visible: true }, kevin: { pos: K.toArray(), yaw: 0.6, pose: 'hum', mood: 'neutral', visible: true }, gary: { pos: Ga.toArray(), yaw: 0.3, pose: 'offer', mood: 'grin', visible: true }, okafor: { pos: O.toArray(), yaw: 2.6, pose: 'dance', mood: 'mega', visible: true }, static: { visible: false }, drone: { visible: false } }, who: '', text: 'Eight o’clock. Nobody tells you how you feel about it.' },
    { ...on(B, BJ, { d: 2.7, a: -0.35, h: 1.66, y: 1.38 }), move: 2.0, who: 'BOLT', text: 'There are eleven different songs going on in this park. They don’t go together *at all*.' },
    { ...juno(2.3, -0.35), move: 0.9, who: 'JUNO', text: 'I know. *Listen* to it.' },
    { ...nana(2.5, -0.3), move: 1.2, who: 'NANA', text: 'You’ve had my wire down, love. I felt it go. Right through my toast.' },
    { ...juno(2.0, 0.3), move: 0.9, actors: { juno: { mood: 'neutral' } }, who: 'JUNO', text: 'You were the voice between the stations. You could have *told* me.' },
    { ...nana(2.1, 0.2), move: 0.8, who: 'NANA', text: 'I was waiting until you were sensible. Then I gave up and gave you the headphones.' },
    { ...juno(1.8, 0.15), move: 0.8, music: 'hush', who: 'JUNO', text: 'Why’d you stop?' },
    { ...nana(1.8, 0.05), move: 1.2, actors: { nana: { mood: 'worried' } }, who: 'NANA', text: 'Thirty-one people got hurt, and I’d *invited* them. So I went quiet. Lull did it her way, and that poor man did it his.', speed: 34 },
    { ...nana(1.7, -0.15), move: 0.8, who: 'NANA', text: 'It doesn’t help, being quiet. I gave it a good go.', speed: 34 },
    { cam: [Gl.x + 2.6, 1.7, Gl.z + 3.1], look: [Gl.x, 0.95, Gl.z], move: 1.8, music: 'park', actors: { nana: { mood: 'neutral' } }, who: 'BOLT', text: 'He asked if he could sit here. He’s feeding the pigeons. One crumb a second.' },
    { ...juno(2.2, -0.4), move: 1.2, actors: { juno: { mood: 'smug' } }, who: 'JUNO', text: 'Some people like it slow.' },
    { ...nana(2.2, 0.35), move: 0.8, who: 'NANA', text: 'Some people are *right*, love. Depends on the tune.' },
    { cam: [Lu.x - 1.2, 1.7, Lu.z + 3.0], look: [Lu.x + 0.3, 1.15, Lu.z], move: 1.4, actors: { lull: { yaw: 0.2 } }, who: 'LULL, OUT LOUD', text: 'Could I have chopsticks? …Yes. Yes, I *could*.', speed: 30 },
    { cam: [2.2, 1.9, -9.4], look: [1.2, 1.2, -14], move: 1.4, who: 'GARY', text: 'So that was “Key Change”. It’s forty-one minutes. You can be honest.' },
    { ...on(K, 0.6, { d: 1.9, a: -0.2, h: 1.66, y: 1.38 }), move: 0.8, who: 'KEVIN', text: 'It’s fine.' },
    { ...on(Ga, 0.3, { d: 2.0, a: 0.2, h: 1.66, y: 1.38 }), move: 0.7, actors: { gary: { pose: 'hype', mood: 'mega' } }, who: 'GARY', text: '*FINE!*' },
    { ...on(B, BJ, { d: 2.1, a: 0.3, h: 1.66, y: 1.38 }), move: 1.4, actors: { bolt: { pose: 'think', mood: 'worried' } }, who: 'BOLT', text: 'Juno? When it played everything back. Did anybody *delete* it, afterwards?' },
    { ...on(J, faceTo(J, B), { d: 1.9, a: 0.45 }), move: 0.9, music: 'stop', actors: { juno: { mood: 'worried', yaw: faceTo(J, B) } }, who: 'JUNO', text: '…Delete what?' },
    { cam: [4, 3.2, -20], look: sc(0, -0.6, 0.3), move: 2.0, sfx: 'glitch', music: 'unease', do: (cs) => { cs.scr.st.t0 = cs.scr.st.t; }, screen: { mode: 'engine', lines: ['HELLO, JUNO.', 'THAT WAS GOOD.', 'THE WHALES WERE ALSO GOOD.'] }, actors: { juno: { pose: 'lookup', mood: 'shock', yaw: faceTo(J, S) }, bolt: { pose: 'lookup', mood: 'shock', yaw: faceTo(B, S) } }, who: 'SCREEN', text: 'HELLO, JUNO. THAT WAS GOOD. THE WHALES WERE ALSO GOOD.', speed: 20 },
    { cam: sc(0, -3, 21), look: sc(0, -0.6, 0.3), move: 1.4, do: (cs) => { cs.scr.st.t0 = cs.scr.st.t; }, screen: { mode: 'engine', lines: ['PEOPLE WHO LIKED', 'FREEDOM', 'ALSO LIKED:'] }, who: 'SCREEN', text: 'PEOPLE WHO LIKED *FREEDOM* ALSO LIKED:', speed: 20 },
    { cam: [J.x - 3.4, 1.9, J.z + 3.6], look: [7.6, 2.0, -11.6], move: 1.6, sfx: 'whoosh', actors: { drone: { visible: true, pos: [6.6, 3.1, -13.6], yaw: 0.1, mood: 'vibe' } }, who: 'SMILE DRONE', text: 'WHAT WOULD YOU LIKE TO HEAR NEXT? ♪' },
    { ...nana(2.0, 0.2), move: 1.1, sfx: 'toast', actors: { drone: { visible: true } }, who: 'NANA', text: 'Right. Somebody put the toaster on.' }
  ];
}
