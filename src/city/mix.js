// ============================================================
//  THE MIX — how loud each instrument is in each place, in dB on top of its own level (stage.js, LV).
//  Set by measuring every instrument alone (tools/aud_mix.py): the tune on top, then a second voice, then the bass,
//  the drums, the chords. A place's name: its band ('canalsN': at night) · '@' and a spot's name: what is added there · '>': your moves ·
//  '~': seasons, weather, the evening. '_' is for every instrument not named.
// ============================================================
const MIX = {
  T: {
    obs: { marimba: 13, glock: 8, drone: -3, sub: -12, seq: 6, bell: 9.5, kalimba: 6, piano: 12, strings: -0.5, harp: 8.5, flute: 5.5, musicbox: 11, upright: -3.5 },
    park: { frame: -1, shaker: 4, pluck: 5, upright: -5, drone: 3.5, rim: 3.5, kalimba: 4, strings: 0.5, harp: 4 },
    business: { kick: -4.5, hat: 5.5, ebass: -9.5, ep: 2, shaker: 6, chop: 13, snare: 3.5, brush: -2, conga: -4, vibes: 5, trumpet: 0.5, crash: 13.5, tamb: 7, flute: 10.5, strings: 3.5, ride: 3.5, upright: -5.5, piano: 9 },
    oldtown: { chop: 9, upright: -5, brush: 3.5, clar: 0.5, accordion: 2.5, glock: 6.5, fiddle: 4, harp: 1, musicbox: 1 },
    market: { agogo: 2.5, shaker: 3, chop: 5, kick: -3, ebass: -9, tek: 4, hat: 2, organ: 4.5, rim: 1, conga: -1.5, snare: 12, brass: 2, vox: 5.5, pluck: 9, tamb: 3.5, doum: -5, drone: -1, upright: -3, flute: 1 },
    canals: { hat: 6, sub: -7.5, ebass: -6, organ: 5, chop: 5.5, kick: -7, rim: 0.5, melodica: 4, conga: -3, metal: 4.5, trumpet: -1, strings: 6, piano: 13.5, skank: 13 },
    docks: { kick: -3, hat: 4.5, ebass: -7, clap: 8.5, snare: 8, seq: 9, sub: -5, pad: -4, crash: 6, chop: 5.5, clar: 6, rim: 5, bell: 16.5, waves: 9.5, foghorn: -2, shaker: 16, vibes: 8 },
    lake: { rim: 3.5, shaker: 2.5, chop: 4, upright: -5.5, steelpan: 7, pad: 4.5, conga: -1.5, waves: -3, flute: 1, vibes: 6, strings: 2.5, piano: 10.5, brush: 6 },
    lido: { ebass: -8.5, twang: 8, vibes: 7, pluck: 4, organ: 2, kick: -3 },
    isle: { recorder: -3.5, shawm: 5, rebec: 5, psalt: 6, trompette: 5, hurdy: 1.5, pluck: 9, frame: -4, waves: 3, tamb: 5, bell: 4.5 },
    canalsN: { hat: 6, sub: -8.5, ebass: -3, organ: 5, chop: 5.5, kick: -7, rim: 0.5, melodica: 10.5, conga: -3, metal: 4.5, trumpet: -1, strings: 9, piano: 16, skank: 13 },
    '~': { _: 4 },
    '@frogs': { _: 4 },
    '@busk_trumpet': { _: 1.5 },
    '@busk_sax': { _: 3 },
    '@busk_flute': { _: 1.5 },
    '@busk_oud': { _: 12.5 },
    '@busk_accordion': { _: 9 },
    '@busk_pan': { _: 8.5 },
    '@rooftop': { _: -1 },
    '@march': { _: -3.5, ebass: -8.5 },
    '@crag': { _: 4, brass: 0 },
    '@rink': { _: 3 },
    '@fair': { _: 0.5 },
    '@castle': { _: 0, recorder: -3.5, cello: 2, frame: -2, pluck: 8 },
    '@diner': { _: 0, upright: -9, choir: 2, rag: 5, brush: 6, ride: 11, crackle: 8 },
    '@museum': { _: 6, cello: 4 },
    '@underground': { _: 0, glow: -9.5, kick: -7, sub: -15, dub: -3, seq: 9, hat: 5, clap: 8, shaker: 10, rim: 5, glock: 6 },
    '@arcade': { _: 0, chip: 2, kick: -5, snare: 5, hat: 10 },
    '@cinema': { _: 0, rag: 4.5, shaker: 14, woodblock: 0 },
    '@salon': { _: 2, ebass: -3 },
    '@gondolaride': { _: 7 },
    '>obs': { bell: 6, musicbox: 8, drone: 3, pad: 5, _: 4 },
    '>park': { marimba: 16, kalimba: 11, upright: -2, frame: 0, pluck: 10, _: 4 },
    '>business': { ep: 16, vibes: 12, ebass: -5, brass: 10, conga: 2, kick: 0, _: 4 },
    '>market': { pluck: 17, ebass: -4, organ: 12, doum: 2, _: 4 },
    '>canals': { vibes: 13, chop: 12, sub: -8.5, skank: 15, kick: -2, _: 4 },
    '>oldtown': { pluck: 16, glock: 11, upright: -1, accordion: 12, chop: 12, _: 4 },
    '>docks': { acid: 9, seq: 18, metal: 2, skank: 15, clap: 8, kick: -1, _: 4 },
    '>lake': { pluck: 17, kalimba: 11, upright: 0, chop: 11, _: 4 },
    '>lido': { sax: 10.5, tamb: 0, twang: 10, ebass: -4, conga: 0, brass: 10, organ: 10, _: 4 },
    '>isle': { psalt: 16, pluck: 14, recorder: 6, frame: 0, _: 4 },
  },
  // how far the band steps back for a spot, when you stand right in it (1: silent)
  ROOM: { biodome: 0.97, dome_rain: 0.97, dome_wood: 0.97, dome_sea: 0.97, dome_ice: 0.97, dome_sav: 0.97, river: 0.97, ink: 0.97, shapes: 0.97, stilllife: 0.97, klimt: 0.97, schiele: 0.97, hokusai: 0.97, kandinsky: 0.97, cubist: 0.97, rembrandt: 0.97, quarry: 0.97, mine: 0.97, crystal: 0.97, castle: 0.95, diner: 0.93, museum: 0.93, baths: 0.97, library: 0.97, opera: 0.96, underground: 0.97, arcade: 0.92, cinema: 0.93, busk_trumpet: 0.5, busk_oud: 0.5, busk_accordion: 0.5, busk_pan: 0.5, busk_flute: 0.5, busk_sax: 0.5, rooftop: 0.5, bandstand: 0.96, carousel: 0.96, march: 0.45, rink: 0.4, fair: 0.4, ferrisride: 0.96, stalls: 0.96, belltower: 0.96, crag: 0.5, glasshouse: 0.96, ship: 0.96, stacks: 0.96, watertower: 0.96, arch: 0.96, lighthouse: 0.96, skydeck: 0.96, site: 0.96, cellar: 0.96, roman: 0.96, minster: 0.97 },
  GRIND: 0.7,      // … and while you grind (3 dB)
  // your moves in places with an instrument of their own ('>business@klimt'): how much louder than that instrument comes by itself, in dB, so that
  // a grind stands beside the tune there as it does in the street (measured)
  UP: { klimt: 6.5, schiele: 3, hokusai: 9, cubist: 4, rembrandt: 8, river: 4, ink: 1.5, stilllife: 5.5, shapes: 3, opera: 5.5, ship: 2.5, stacks: 2.5, watertower: 2, skydeck: 4, site: 4.5, roman: 4.5, minster: 10, biodome: -1.5, dome_sea: -3, library: -3, baths: -1.5 },
  db(who, k) { const at = who.indexOf('@', 1), T = MIX.T[at > 0 ? who.slice(0, at) : who], up = at > 0 ? MIX.UP[who.slice(at + 1)] || 0 : 0; return (T ? T[k] ?? T._ ?? 0 : 0) + up; },
  gain: (who, k) => Math.pow(10, MIX.db(who, k) / 20),
  room(spots) { let r = 1; for (const k in spots) if (MIX.ROOM[k]) r *= 1 - MIX.ROOM[k] * Math.min(1, spots[k]); return r; },
};
