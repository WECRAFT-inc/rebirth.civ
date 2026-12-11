#!/usr/bin/env python3
"""Convertit un schematic Minecraft (.schem Sponge v2/v3, celui qu'exporte l'Atelier de plan Meridian)
en modèle 3D léger pour le site : assets/meridian.ship.

Usage : python tools/schem2ship.py vaisseau/meridian-v4.schem assets/meridian.ship [--pas 2]

Format .ship (gzip, petit-boutiste) :
  "RBSH" | u16 version=1 | u16 pas | u16 sx | u16 sy | u16 sz | u16 nc | nc × (u8 r, g, b) | u32 nq | nq × 7 u16 (dir, couleur, x, y, z, w, h)
  dir : 0 +x, 1 -x, 2 +y, 3 -y, 4 +z, 5 -z. La face est posée sur la case (x, y, z) et s'étend
  de w cases et h cases sur les deux autres axes, dans l'ordre (y, z) pour x, (x, z) pour y, (x, y) pour z.
"""
import argparse, gzip, io, re, struct, sys, colorsys
import numpy as np

# ---------------------------------------------------------------- NBT
def read_nbt(raw):
    f = io.BytesIO(raw)
    def rd(n): return f.read(n)
    def s(): (l,) = struct.unpack(">H", rd(2)); return rd(l).decode("utf-8", "replace")
    def pay(t):
        if t == 1: return struct.unpack(">b", rd(1))[0]
        if t == 2: return struct.unpack(">h", rd(2))[0]
        if t == 3: return struct.unpack(">i", rd(4))[0]
        if t == 4: return struct.unpack(">q", rd(8))[0]
        if t == 5: return struct.unpack(">f", rd(4))[0]
        if t == 6: return struct.unpack(">d", rd(8))[0]
        if t == 7: (l,) = struct.unpack(">i", rd(4)); return np.frombuffer(rd(l), dtype=np.uint8)
        if t == 8: return s()
        if t == 9:
            et = rd(1)[0]; (l,) = struct.unpack(">i", rd(4)); return [pay(et) for _ in range(l)]
        if t == 10:
            o = {}
            while True:
                tt = rd(1)[0]
                if tt == 0: return o
                k = s(); o[k] = pay(tt)
        if t == 11: (l,) = struct.unpack(">i", rd(4)); return np.frombuffer(rd(4 * l), dtype=">i4")
        if t == 12: (l,) = struct.unpack(">i", rd(4)); return np.frombuffer(rd(8 * l), dtype=">i8")
        raise ValueError("NBT : étiquette inconnue %d" % t)
    t = rd(1)[0]; s(); return pay(t)

def varints(b):
    """Décode un tableau de varints (BlockData) sans boucle Python."""
    b = np.asarray(b, dtype=np.uint8)
    ends = np.nonzero(b < 0x80)[0]
    starts = np.empty_like(ends); starts[0] = 0; starts[1:] = ends[:-1] + 1
    ln = ends - starts + 1
    if ln.max() > 3: raise ValueError("palette trop grande")
    n = len(b)
    v = (b[starts] & 0x7F).astype(np.uint32)
    i1 = np.minimum(starts + 1, n - 1); v |= np.where(ln > 1, (b[i1] & 0x7F).astype(np.uint32) << 7, 0).astype(np.uint32)
    i2 = np.minimum(starts + 2, n - 1); v |= np.where(ln > 2, (b[i2] & 0x7F).astype(np.uint32) << 14, 0).astype(np.uint32)
    return v

# ---------------------------------------------------------------- couleurs (mêmes règles que l'Atelier de plan)
CW = {"light_blue": (58, 175, 217), "light_gray": (142, 142, 134), "white": (226, 229, 230), "orange": (224, 108, 22),
      "magenta": (169, 48, 159), "yellow": (241, 175, 21), "lime": (94, 169, 24), "pink": (214, 101, 143), "gray": (62, 68, 72),
      "cyan": (21, 119, 136), "purple": (100, 32, 156), "blue": (45, 47, 143), "brown": (96, 60, 32), "green": (73, 91, 36),
      "red": (142, 33, 33), "black": (16, 17, 22)}
MAT = [(r"glass", (168, 204, 214)), (r"sea_lantern|glowstone|lamp|light$|froglight|shroomlight|lantern", (240, 228, 170)),
       (r"iron|steel|metal|plate|anvil", (196, 199, 202)), (r"quartz|calcite|bone_block", (228, 222, 214)),
       (r"oxidized|weathered", (86, 152, 126)), (r"copper", (190, 108, 78)), (r"netherite|obsidian|crying", (38, 32, 48)),
       (r"deepslate|blackstone|basalt", (72, 72, 78)), (r"smooth_stone", (158, 158, 158)), (r"andesite", (134, 135, 136)),
       (r"diorite", (188, 188, 189)), (r"granite", (149, 104, 86)), (r"tuff", (108, 109, 102)), (r"cobble|stone_brick|stone", (122, 122, 122)),
       (r"prismarine", (95, 152, 146)), (r"sand", (214, 202, 158)), (r"planks|log|wood|stem|hyphae|bamboo", (150, 112, 70)),
       (r"grass_block|moss|leaves", (88, 140, 58)), (r"dirt|mud|soil", (118, 86, 58)), (r"water", (52, 92, 196)), (r"lava|magma", (214, 96, 26)),
       (r"brick", (150, 86, 70)), (r"clay", (158, 164, 176)), (r"snow|ice", (220, 236, 242)), (r"gold", (236, 200, 60)), (r"diamond", (96, 220, 210)),
       (r"emerald", (42, 190, 90)), (r"redstone", (176, 26, 16)), (r"lapis", (36, 70, 152)), (r"coal", (34, 34, 34)), (r"purpur", (168, 124, 168)),
       (r"end_stone", (220, 222, 158)), (r"netherrack|nether_brick", (110, 46, 44)), (r"sculk", (12, 40, 50)), (r"hull|coque", (150, 156, 162))]
AIR = re.compile(r"^(air|cave_air|void_air|structure_void|barrier|light)$")

# couleurs moyennes réelles des textures, pour les blocs de la coque
EXACT = {"polished_andesite": (132, 134, 133), "andesite": (136, 136, 136), "deepslate_tiles": (54, 54, 56), "polished_deepslate": (72, 72, 73),
         "deepslate_bricks": (70, 70, 71), "smooth_basalt": (72, 72, 78), "polished_tuff": (98, 104, 99), "tuff": (108, 109, 102),
         "light_gray_concrete": (125, 125, 115), "light_gray_concrete_powder": (154, 154, 148), "white_concrete": (207, 213, 214),
         "white_concrete_powder": (225, 227, 227), "gray_concrete": (54, 57, 61), "gray_concrete_powder": (76, 81, 84),
         "smooth_stone": (159, 159, 159), "polished_diorite": (193, 193, 195), "calcite": (223, 224, 220), "smooth_quartz": (235, 229, 222),
         "quartz_block": (235, 229, 222), "industrial_iron_block": (108, 112, 114), "black_concrete": (8, 10, 15),
         "orange_terracotta": (161, 83, 37), "red_terracotta": (143, 61, 46), "lime_terracotta": (103, 117, 52), "cyan_terracotta": (86, 91, 91),
         "light_blue_stained_glass": (102, 153, 216), "framed_glass": (150, 180, 190), "sea_lantern": (172, 199, 190),
         "red_concrete": (142, 32, 32), "orange_concrete": (224, 97, 0), "light_blue_concrete": (35, 137, 198), "green_concrete": (73, 91, 36),
         "hazard_blockz_0": (205, 160, 40)}

def color_of(name):
    b = re.sub(r"\[.*$", "", name).split(":")[-1]
    if b in EXACT: return EXACT[b]
    c = None
    for k, v in CW.items():
        if b.startswith(k + "_") or ("_" + k + "_") in b or b == k: c = v; break
    m = next((v for r, v in MAT if re.search(r, b)), None)
    if c and m:
        if "terracotta" in b: c = tuple(round(x * .55 + y * .45) for x, y in zip(c, (150, 92, 66)))
        elif "glass" in b: c = tuple(round(x * .7 + 70) for x in c)
    elif not c and m: c = m
    elif not c:
        h = 0
        for ch in b: h = (h * 31 + ord(ch)) & 0xFFFFFFFF
        r, g, bb = colorsys.hls_to_rgb((h % 360) / 360, (42 + (h >> 15) % 22) / 100, (18 + (h >> 9) % 20) / 100)
        c = (round(r * 255), round(g * 255), round(bb * 255))
    return c

# ---------------------------------------------------------------- lecture
def load_schem(path):
    raw = open(path, "rb").read()
    try: raw = gzip.decompress(raw)
    except OSError: pass
    s = read_nbt(raw)
    if "Schematic" in s: s = s["Schematic"]
    sx, sy, sz = s["Width"] & 0xFFFF, s["Height"] & 0xFFFF, s["Length"] & 0xFFFF
    if "Blocks" in s: pal, data = s["Blocks"]["Palette"], s["Blocks"]["Data"]
    else: pal, data = s["Palette"], s["BlockData"]
    ids = varints(data)[: sx * sy * sz].reshape(sy, sz, sx)   # [y][z][x]
    names = [""] * (max(pal.values()) + 1)
    for n, i in pal.items(): names[i] = n
    return ids, names

# ---------------------------------------------------------------- maillage
def greedy(mask2d, col2d):
    """Fusionne les cases voisines de même couleur en rectangles. Renvoie (i, j, h_i, w_j, couleur)."""
    out = []
    H, W = mask2d.shape
    m = mask2d.copy()
    for i in range(H):
        row = np.nonzero(m[i])[0]
        k = 0
        while k < len(row):
            j = row[k]
            if not m[i, j]: k += 1; continue
            c = col2d[i, j]
            w = 1
            while j + w < W and m[i, j + w] and col2d[i, j + w] == c: w += 1
            h = 1
            while i + h < H and np.all(m[i + h, j:j + w]) and np.all(col2d[i + h, j:j + w] == c): h += 1
            m[i:i + h, j:j + w] = False
            out.append((i, j, h, w, c))
            k += 1
    return out

def build(ids, names, pas):
    pal_col, solid_pal = [], np.zeros(len(names), bool)
    cmap = {}
    pal_ci = np.zeros(len(names), np.int32)
    for i, n in enumerate(names):
        b = re.sub(r"\[.*$", "", n).split(":")[-1]
        if not n or AIR.match(b): continue
        solid_pal[i] = True
        c = color_of(n)
        c = tuple(int(round(v / 3) * 3) if v < 254 else 255 for v in c)   # regroupe les teintes très proches
        if c not in cmap: cmap[c] = len(cmap); pal_col.append(c)
        pal_ci[i] = cmap[c]
    solid = solid_pal[ids]
    ci = pal_ci[ids]
    # rognage
    nz = np.argwhere(solid)
    if not len(nz): raise SystemExit("schematic vide")
    lo, hi = nz.min(0), nz.max(0) + 1
    solid = solid[lo[0]:hi[0], lo[1]:hi[1], lo[2]:hi[2]]
    ci = ci[lo[0]:hi[0], lo[1]:hi[1], lo[2]:hi[2]]
    if pas > 1:
        Y, Z, X = (-(-d // pas) * pas for d in solid.shape)
        S = np.zeros((Y, Z, X), bool); S[:solid.shape[0], :solid.shape[1], :solid.shape[2]] = solid
        C = np.zeros((Y, Z, X), np.int32); C[:ci.shape[0], :ci.shape[1], :ci.shape[2]] = ci
        S = S.reshape(Y // pas, pas, Z // pas, pas, X // pas, pas)
        C = C.reshape(Y // pas, pas, Z // pas, pas, X // pas, pas)
        # une case est pleine si un de ses blocs l'est ; sa couleur est la teinte la plus fréquente parmi ses blocs
        sub = np.where(S, C, -1).transpose(0, 2, 4, 1, 3, 5).reshape(Y // pas, Z // pas, X // pas, pas ** 3)
        sol = (sub >= 0).any(-1)
        srt = np.sort(sub, axis=-1)
        best = srt[..., -1].copy(); bestn = np.zeros(sol.shape, np.int16)
        run = np.ones(sol.shape, np.int16)
        for k in range(1, pas ** 3):
            same = (srt[..., k] == srt[..., k - 1]) & (srt[..., k] >= 0)
            run = np.where(same, run + 1, 1).astype(np.int16)
            better = (srt[..., k] >= 0) & (run > bestn)
            best = np.where(better, srt[..., k], best); bestn = np.where(better, run, bestn)
        col = np.maximum(best, 0).astype(np.int32)
        solid, ci = sol, col
    # repère du site : x = longueur, y = hauteur, z = largeur
    vox = np.transpose(solid, (2, 0, 1))      # [x][y][z]
    col = np.transpose(ci, (2, 0, 1))
    sx, sy, sz = vox.shape
    P = np.pad(vox, 1)
    quads = []
    for d, (ax, sgn) in enumerate([(0, 1), (0, -1), (1, 1), (1, -1), (2, 1), (2, -1)]):
        sh = [slice(1, -1)] * 3
        nb = list(sh); nb[ax] = slice(1 + sgn, P.shape[ax] - 1 + sgn)
        face = vox & ~P[tuple(nb)]
        for k in range(vox.shape[ax]):
            sl = [slice(None)] * 3; sl[ax] = k
            m2, c2 = face[tuple(sl)], col[tuple(sl)]
            if not m2.any(): continue
            for i, j, h, w, c in greedy(m2, c2):
                # axes restants dans l'ordre (a, b) ; i sur a, j sur b
                if ax == 0: quads.append((d, c, k, i, j, h, w))
                elif ax == 1: quads.append((d, c, i, k, j, h, w))
                else: quads.append((d, c, i, j, k, h, w))
    return (sx, sy, sz), pal_col, quads

def write(path, dims, pal, quads, pas):
    q = np.array(quads, dtype="<u2").reshape(-1, 7)
    head = b"RBSH" + struct.pack("<6H", 1, pas, *dims, len(pal))
    body = bytes(v for c in pal for v in c) + struct.pack("<I", len(q)) + q.tobytes()
    open(path, "wb").write(gzip.compress(head + body, 9, mtime=0))

if __name__ == "__main__":
    ap = argparse.ArgumentParser()
    ap.add_argument("entree"); ap.add_argument("sortie")
    ap.add_argument("--pas", type=int, default=0, help="taille d'une case en blocs (0 = automatique)")
    a = ap.parse_args()
    ids, names = load_schem(a.entree)
    pas = a.pas or max(1, -(-max(ids.shape) // 560))
    dims, pal, quads = build(ids, names, pas)
    write(a.sortie, dims, pal, quads, pas)
    print(f"{a.entree} : {dims[0]}×{dims[1]}×{dims[2]} cases de {pas} bloc(s), {len(pal)} teintes, {len(quads)} faces")
