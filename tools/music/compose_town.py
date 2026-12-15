"""Spell Town's own little pieces: music for its shops, the harbor and your room at the Inkpot Inn.
Every melody here is new. Uses the offline orchestra from the Wren Ashby score (synth.py).

    python3 tools/music/compose_town.py            # renders all into music/*.m4a
    python3 tools/music/compose_town.py bakery     # just one
"""
import os, sys, subprocess
HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, os.path.join(HERE, '..', '..', '..', 'Wren Ashby and the Silent Door', 'tools', 'music'))
from synth import Score, write_wav, chime_wind          # noqa: E402
from compose import notes, root, pad, waltz, arp, up      # noqa: E402

OUT = os.path.join(HERE, '..', '..', 'music')


def render(name, sc, **kw):
    os.makedirs(OUT, exist_ok=True)
    st = sc.render(**kw)
    wav = os.path.join(OUT, name + '.wav'); write_wav(wav, st)
    m4a = os.path.join(OUT, name + '.m4a')
    subprocess.run(['ffmpeg', '-y', '-loglevel', 'error', '-i', wav, '-af', 'loudnorm=I=-17:TP=-1.5:LRA=11:linear=true', '-ar', '44100',
                    '-c:a', 'aac', '-b:a', '112k', m4a], check=True)
    os.remove(wav)
    print(f'{name}: {sc.length:.1f} s -> {m4a}')


# ====================================================================== 1. Warm Ovens (the bakery, tea room, sweet shop, florist)
# A light G-major waltz: clarinet first, then the flute and celesta take it, pizzicato underneath.
OV_A = [('D5', 1), ('G5', 1), ('B5', 1), ('A5', 1.5), ('G5', 0.5), ('E5', 1), ('D5', 2), ('B4', 1),
        ('C5', 1), ('E5', 1), ('G5', 1), ('F#5', 1.5), ('E5', 0.5), ('D5', 1), ('A4', 3),
        ('D5', 1), ('G5', 1), ('B5', 1), ('C6', 1.5), ('B5', 0.5), ('A5', 1), ('G5', 1), ('E5', 1), ('C5', 1),
        ('D5', 1), ('F#5', 1), ('A5', 1), ('G5', 3)]
OV_CH = ['G', 'Em', 'C', 'D', 'G', 'C', 'D7', 'G']


def bakery():
    sc = Score(100, 3, 26)
    for b in (1, 2):
        waltz(sc, b, 'G', 0.4)
    sc.line('clarinet', 3, 1, OV_A, 0.55, -0.15)
    for i, ch in enumerate(OV_CH):
        waltz(sc, 3 + i, ch, 0.42); pad(sc, 'strings', 3 + i, 1, ch, [3, 4, 4], 0.14, gain=0.7)
    sc.line('flute', 11, 1, OV_A, 0.42, 0.2); sc.line('celesta', 11, 1, up(OV_A), 0.22, 0.35, 0.5)
    for i, ch in enumerate(OV_CH):
        waltz(sc, 11 + i, ch, 0.42); pad(sc, 'strings', 11 + i, 1, ch, [3, 4, 4], 0.16, gain=0.7)
    for i, ch in enumerate(['C', 'G', 'D', 'G', 'C', 'G', 'D7', 'G']):
        b = 19 + i
        arp(sc, 'harp', b, ch, [4, 4, 5, 4, 4, 5], 0.5, 0.34, 0.2, 0.8); sc.note('cello', b, 1, 3, root(ch, 2), 0.38)
    sc.line('clarinet', 19, 1, [('E5', 3), ('D5', 3), ('A4', 2), ('C5', 1), ('B4', 3), ('E5', 3), ('D5', 3), ('C5', 1.5), ('A4', 1.5), ('G4', 3)], 0.4, -0.15)
    render('bakery', sc, wet=0.24, room=1.8)


# ====================================================================== 2. Wind-Up Parade (the toy shop, the firework stall, the pet shop)
# A bouncy march in C, two beats a bar: glockenspiel and pizzicato, a bassoon-ish clarinet bass and a little snare.
TOY_A = [('G5', 0.5), ('E5', 0.5), ('C5', 0.5), ('E5', 0.5), ('G5', 1), ('G5', 1), ('A5', 0.5), ('G5', 0.5), ('F5', 0.5), ('E5', 0.5), ('D5', 2),
         ('F5', 0.5), ('D5', 0.5), ('B4', 0.5), ('D5', 0.5), ('F5', 1), ('F5', 1), ('G5', 0.5), ('F5', 0.5), ('E5', 0.5), ('D5', 0.5), ('C5', 2)]
TOY_CH = ['C', 'C', 'C', 'G', 'G7', 'G7', 'G7', 'C']
TOY_B = [('E5', 1), ('F5', 0.5), ('G5', 0.5), ('A5', 1), ('C6', 1), ('B5', 0.5), ('A5', 0.5), ('G5', 0.5), ('F5', 0.5), ('E5', 2),
         ('D5', 1), ('E5', 0.5), ('F5', 0.5), ('G5', 1), ('B5', 1), ('C6', 1), ('G5', 1), ('C5', 2)]
TOY_BCH = ['F', 'F', 'C', 'C', 'G', 'G7', 'C', 'C']


def oompah(sc, bar, ch, vel=0.42):
    sc.note('pizz', bar, 1, 0.5, root(ch, 2), vel, -0.2)
    sc.chord('pizz', bar, 1.5, 0.5, notes(ch, [4, 4, 4]), vel * 0.7, 0.2)
    sc.note('pizz', bar, 2, 0.5, notes(ch, [2, 2, 2])[2], vel * 0.9, -0.2)
    sc.chord('pizz', bar, 2.5, 0.5, notes(ch, [4, 4, 4]), vel * 0.7, 0.2)
    sc.note('hat', bar, 1.5, 0.25, 'C6', 0.12, 0.3); sc.note('hat', bar, 2.5, 0.25, 'C6', 0.12, 0.3)


def toyshop():
    sc = Score(112, 2, 36)
    for b in (1, 2): oompah(sc, b, 'C')
    for k, (mel, chs) in enumerate([(TOY_A, TOY_CH), (TOY_A, TOY_CH), (TOY_B, TOY_BCH), (TOY_A, TOY_CH)]):
        b0 = 3 + k * 8
        sc.line('glock' if k != 2 else 'flute', b0, 1, mel, 0.4 if k != 2 else 0.4, 0.15)
        if k == 1: sc.line('clarinet', b0, 1, [(n and n[:-1] + str(int(n[-1]) - 1), d) for n, d in mel], 0.3, -0.25)
        if k == 3: sc.line('celesta', b0, 1, up(mel), 0.2, 0.35, 0.5)
        for i, ch in enumerate(chs):
            oompah(sc, b0 + i, ch)
            if i % 4 == 3: sc.note('snare', b0 + i, 2, 0.5, 'C4', 0.25, 0.1); sc.note('snare', b0 + i, 2.5, 0.5, 'C4', 0.3, 0.1)
    for b in (35, 36): oompah(sc, b, 'C', 0.36)
    render('toyshop', sc, wet=0.2, room=1.4)


# ====================================================================== 3. Quiet Pages (the library, the bookshop, the gazette, the post office)
# Slow D-major harp and celesta with soft strings: a room where everyone is reading.
PG_A = [('F#5', 2), ('E5', 1), ('D5', 1), ('A5', 3), ('F#5', 1), ('G5', 2), ('F#5', 1), ('E5', 1), ('E5', 4),
        ('B4', 2), ('D5', 1), ('G5', 1), ('F#5', 2), ('E5', 1), ('D5', 1), ('C#5', 2), ('E5', 2), ('D5', 4)]
PG_CH = ['D', 'D', 'G', 'A', 'Bm', 'G', 'A', 'D']


def library():
    sc = Score(72, 4, 26)
    for b in (1, 2): arp(sc, 'harp', b, 'Dmaj7', [3, 4, 4, 5], 0.5, 0.34, 0.1)
    sc.line('celesta', 3, 1, PG_A, 0.45, 0.2)
    for i, ch in enumerate(PG_CH):
        arp(sc, 'harp', 3 + i, ch, [3, 4, 4, 5], 0.5, 0.3, -0.1, 0.8); pad(sc, 'strings', 3 + i, 1, ch, [3, 4, 4], 0.14, gain=0.7)
    sc.line('flute', 11, 1, PG_A, 0.34, -0.2); sc.line('celesta', 11, 1, up(PG_A), 0.14, 0.35, 0.4)
    for i, ch in enumerate(PG_CH):
        arp(sc, 'harp', 11 + i, ch, [3, 4, 4, 5], 0.5, 0.3, 0.1, 0.8); pad(sc, 'strings', 11 + i, 1, ch, [3, 4, 4], 0.17, gain=0.75)
        sc.note('cello', 11 + i, 1, 4, root(ch, 2), 0.3)
    for i, ch in enumerate(['G', 'D', 'Em', 'A', 'G', 'D', 'A', 'D']):
        pad(sc, 'strings', 19 + i, 1, ch, [3, 4, 4, 5], 0.2, gain=0.8); arp(sc, 'harp', 19 + i, ch, [4, 4, 5, 5], 1.0, 0.26, 0.2, 0.7)
    sc.line('clarinet', 19, 1, [('B4', 4), ('A4', 4), ('G4', 2), ('B4', 2), ('C#5', 4), ('D5', 4), ('F#5', 2), ('E5', 2), ('E5', 4), ('D5', 4)], 0.32, -0.2)
    render('library', sc, wet=0.34, room=3.0, bright=4800)


# ====================================================================== 4. Bubbling Cauldron (potions, wands, the wonder shop, the hatter)
# E minor in a lilting six: clarinet over celesta ostinato, with a pizzicato bass that creeps.
CA_OST = ['E5', 'B5', 'G5', 'B5', 'E5', 'B5']
CA_A = [('E4', 1.5), ('F#4', 0.5), ('G4', 1), ('B4', 2), ('A4', 1), ('G4', 1.5), ('F#4', 0.5), ('E4', 1), ('F#4', 3),
        ('G4', 1.5), ('A4', 0.5), ('B4', 1), ('E5', 2), ('D5', 1), ('C5', 1.5), ('B4', 0.5), ('A4', 1), ('B4', 3)]
CA_CH = ['Em', 'Em', 'Am', 'B7', 'Em', 'Em', 'Am', 'B7']


def potions():
    sc = Score(84, 3, 34)
    def ost(b, ch, vel=0.22):
        tones = notes(ch, [5, 5, 5])
        for k in range(6): sc.note('celesta', b, 1 + k * 0.5, 0.5, tones[[0, 2, 1, 2, 0, 2][k]], vel, 0.3)
    def bassn(b, ch):
        sc.note('pizz', b, 1, 1, root(ch, 2), 0.4, -0.2); sc.note('pizz', b, 2.5, 0.5, notes(ch, [2, 2, 2])[2], 0.3, -0.2)
    for b in (1, 2): ost(b, 'Em'); bassn(b, 'Em')
    for k in range(4):
        b0 = 3 + k * 8
        mel = CA_A if k != 2 else [(n and n[:-1] + str(int(n[-1]) + 1), d) for n, d in CA_A]
        sc.line(['clarinet', 'clarinet', 'flute', 'strings'][k], b0, 1, mel, [0.5, 0.5, 0.36, 0.4][k], -0.15, attack=0.1) if k == 3 else sc.line(['clarinet', 'clarinet', 'flute'][k], b0, 1, mel, [0.5, 0.5, 0.36][k], -0.15)
        for i, ch in enumerate(CA_CH):
            ost(3 + k * 8 + i, ch); bassn(b0 + i, ch)
            if k >= 1: pad(sc, 'strings', b0 + i, 1, ch, [3, 4, 4], 0.1, gain=0.6)
            if k == 2 and i % 2 == 0: sc.note('glock', b0 + i, 3, 1, notes(ch, [6, 6, 6])[0], 0.12, 0.4)
    sc.raw(chime_wind(4.0, 0.2), 33, 1, 0.3)
    render('potions', sc, wet=0.36, room=2.8, bright=4600)


# ====================================================================== 5. The Harbor (Lake Lumen, the pier, the tackle shop)
# A gentle sea song in D, swaying in six: harp waves, a horn far off, the clarinet telling it.
HB_A = [('A4', 1), ('D5', 2), ('E5', 1), ('F#5', 1.5), ('E5', 0.5), ('D5', 1), ('E5', 3), ('A4', 3),
        ('B4', 1), ('D5', 2), ('F#5', 1), ('A5', 1.5), ('G5', 0.5), ('F#5', 1), ('E5', 3), ('D5', 3)]
HB_CH = ['D', 'D', 'A', 'A', 'G', 'D', 'A', 'D']


def harbor():
    sc = Score(96, 3, 34)
    def wave(b, ch, vel=0.3):
        arp(sc, 'harp', b, ch, [3, 4, 4, 5, 4, 4], 0.5, vel, 0.15, 0.8); sc.note('cello', b, 1, 3, root(ch, 2), 0.3)
    for b in (1, 2): wave(b, 'D')
    for k in range(4):
        b0 = 3 + k * 8
        if k == 0: sc.line('clarinet', b0, 1, HB_A, 0.5, -0.15)
        if k == 1: sc.line('flute', b0, 1, HB_A, 0.38, 0.15); sc.line('clarinet', b0, 1, [(n and n[:-1] + str(int(n[-1]) - 1), d) for n, d in HB_A], 0.22, -0.25)
        if k == 2:
            for i, ch in enumerate(HB_CH): sc.note('horn', b0 + i, 1, 3, notes(ch, [4, 4, 4])[i % 3], 0.32, -0.4, 0.7)
        if k == 3: sc.line('strings', b0, 1, HB_A, 0.42, -0.1, attack=0.12); sc.line('celesta', b0, 1, up(HB_A), 0.16, 0.35, 0.4)
        for i, ch in enumerate(HB_CH):
            wave(b0 + i, ch); pad(sc, 'strings', b0 + i, 1, ch, [3, 4, 4], 0.1 + 0.03 * k, gain=0.6)
    render('harbor', sc, wet=0.36, room=3.2, bright=4800)


# ====================================================================== 6. Inkpot Lullaby (your room at the Inn)
# A slow F-major waltz on soft electric piano and celesta: the fire crackling, the day done.
IN_A = [('C5', 2), ('A4', 1), ('F5', 2), ('E5', 1), ('D5', 1), ('C5', 1), ('Bb4', 1), ('A4', 3),
        ('Bb4', 2), ('G4', 1), ('E5', 2), ('D5', 1), ('C5', 1), ('Bb4', 1), ('G4', 1), ('F4', 3)]
IN_CH = ['F', 'Dm', 'Bb', 'F', 'Gm', 'C7', 'C7', 'F']


def inn():
    sc = Score(76, 3, 28)
    def bed(b, ch, vel=0.3):
        sc.note('epiano', b, 1, 3, root(ch, 2), vel); sc.chord('epiano', b, 2, 2, notes(ch, [4, 4, 4]), vel * 0.6, 0.1)
    for b in (1, 2): bed(b, 'F')
    sc.line('epiano', 3, 1, IN_A, 0.45, 0.15)
    for i, ch in enumerate(IN_CH): bed(3 + i, ch)
    sc.line('celesta', 11, 1, IN_A, 0.38, 0.25); sc.line('flute', 11, 1, IN_A, 0.2, -0.2, 0.6)
    for i, ch in enumerate(IN_CH): bed(11 + i, ch); pad(sc, 'strings', 11 + i, 1, ch, [3, 4, 4], 0.12, gain=0.6)
    for i, ch in enumerate(['Bb', 'F', 'Gm', 'C', 'Bb', 'F', 'C7', 'F']):
        bed(19 + i, ch, 0.26); pad(sc, 'strings', 19 + i, 1, ch, [3, 4, 4], 0.15, gain=0.7)
    sc.line('clarinet', 19, 1, [('D5', 3), ('C5', 3), ('Bb4', 2), ('A4', 1), ('G4', 3), ('F5', 3), ('C5', 3), ('Bb4', 1.5), ('G4', 1.5), ('A4', 3)], 0.34, -0.15)
    for b in (27, 28): bed(b, 'F', 0.24)
    render('inn', sc, wet=0.3, room=2.2, bright=4400)


TRACKS = dict(bakery=bakery, toyshop=toyshop, library=library, potions=potions, harbor=harbor, inn=inn)
if __name__ == '__main__':
    for name in (sys.argv[1:] or TRACKS):
        TRACKS[name]()
