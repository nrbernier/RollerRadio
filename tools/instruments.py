#!/usr/bin/env python3
"""Where each instrument is heard, for the soundtrack page's Instruments pane: writes USES in music/soundtrack/index.html.
The pieces are read from src/city/pieces.js; the districts' own tunes from a recording of which instruments they call (tools/uses.json)."""
import re, json, pathlib
R = pathlib.Path(__file__).resolve().parent.parent; P = (R / 'src/city/pieces.js').read_text(); F = P[P.index('const F = {'):]; F = F[:F.index('\n  };')]
FN = {}
for m in re.finditer(r'(?:^|[ ,\n])(\w+): \(I, t, m, d, v(?:, e)?\) =>', F): FN[m[1]] = m.end()
K = sorted(FN.items(), key=lambda q: q[1]); AL = {}
for i, (k, a) in enumerate(K): AL[k] = set(re.findall(r'\bI\.(\w+)\(', F[a:K[i + 1][1] if i + 1 < len(K) else None]))
AL['nylon'] = AL['strum'] = {'nylon'}; AL['horn1'] = {'horn1'}; AL['klez'] = {'clar'}
NAME = dict(opera='the opera', bandstand='the bandstand', carousel='the carousel', ferrisride='the big wheel', klezmer='the flea market', flamenco='the spice market', musette='the canal market', cumbia='the lakeside market', ship='the ship', stacks='the containers', watertower='the water tower', arch='the arches', belltower='the bell tower', lighthouse='the lighthouse', skydeck='the sky deck', site='the building site', glasshouse='the glasshouse', mine='the mine', baths='the baths', library='the library', cellar='the cellar', minster='the minster', quarry='the quarry', crystal='the crystal cave', biodome='the biodome', dome_rain='the rainforest', dome_wood='the northern woods', dome_sea='the biodome’s sea', dome_ice='the ice', dome_sav='the savanna', river='the river painting', ink='the ink painting', shapes='the shapes painting', stilllife='the still life', klimt='the golden painting', schiele='the river town painting', hokusai='the great wave', kandinsky='the painting that plays', cubist='the café table painting', rembrandt='the philosopher’s room', roman='the Roman theatre')
PL = dict(obs='the Observatory', park='the Forest park', business='Downtown', oldtown='the Old town', market='the Market', canals='the Canals', docks='the Docks', lake='the Lakeshore', lido='the Lido', isle='the Isle')
U = {}; add = lambda i, w: U.setdefault(i, []).append(w) if w not in U.get(i, []) else None
D = json.loads((R / 'tools/uses.json').read_text())
for k, q in D.items():
    for i in sorted(set(q.get('A', []) + q.get('B', []) + q.get('N', []))): add(i, PL[k])
for m in re.finditer(r"\n  piece\('(\w+)'(.*?)\n  \}\);", P, re.S):
    for i in re.findall(r"add\('(\w+)'", m[2]):
        for q in AL.get(i, {i}): add(q, NAME.get(m[1], m[1]))
# (one name, two instruments: the page tells them apart)
f = R / 'music/soundtrack/index.html'; s = f.read_text(); s, n = re.subn(r'/\*USES\*/.*?/\*END\*/', lambda _: '/*USES*/' + json.dumps(U, ensure_ascii=False, separators=(',', ':')) + '/*END*/', s, count=1, flags=re.S); assert n == 1; f.write_text(s)
print({k: len(v) for k, v in U.items()})
