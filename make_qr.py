"""Make the WhatsApp QR code used on the page and the site poster. No dependencies.

    python make_qr.py

Writes assets/img/qr-acres-whatsapp.svg. Byte mode, error-correction level M, versions 1 to 6.
Always test the printed code with a phone before it goes on a hoarding.
"""
from pathlib import Path

PAYLOAD = "https://wa.me/6597837782?text=Wildlife%20report%20from%20a%20work%20site"   # ACRES wildlife rescue hotline
OUT = Path(__file__).parent / "assets" / "img" / "qr-acres-whatsapp.svg"

# version: (data codewords, error-correction codewords per block, blocks), level M
VERSIONS = {1: (16, 10, 1), 2: (28, 16, 1), 3: (44, 26, 1), 4: (64, 18, 2), 5: (86, 24, 2), 6: (108, 16, 4)}

EXP, LOG = [0] * 512, [0] * 256
_x = 1
for _i in range(255):
    EXP[_i], LOG[_x] = _x, _i
    _x <<= 1
    if _x & 0x100:
        _x ^= 0x11D
for _i in range(255, 512):
    EXP[_i] = EXP[_i - 255]


def gmul(a, b):
    return 0 if a == 0 or b == 0 else EXP[LOG[a] + LOG[b]]


def rs_generator(n):
    g = [1]
    for i in range(n):
        ng = [0] * (len(g) + 1)
        for j, c in enumerate(g):
            ng[j] ^= c
            ng[j + 1] ^= gmul(c, EXP[i])
        g = ng
    return g


def rs_remainder(data, n):
    g, rem = rs_generator(n), [0] * n
    for d in data:
        f = d ^ rem[0]
        rem = rem[1:] + [0]
        for j in range(n):
            rem[j] ^= gmul(g[j + 1], f)
    return rem


def syndromes_zero(codeword, n):
    for i in range(n):
        v = 0
        for c in codeword:
            v = gmul(v, EXP[i]) ^ c
        if v:
            return False
    return True


def codewords(payload: bytes):
    version = next(v for v, (cap, _, _) in VERSIONS.items() if len(payload) <= cap - 2)
    cap, ecn, nblocks = VERSIONS[version]
    bits = [0, 1, 0, 0] + [(len(payload) >> i) & 1 for i in range(7, -1, -1)]
    for b in payload:
        bits += [(b >> i) & 1 for i in range(7, -1, -1)]
    bits += [0] * min(4, cap * 8 - len(bits))
    bits += [0] * (-len(bits) % 8)
    data = [int("".join(map(str, bits[i:i + 8])), 2) for i in range(0, len(bits), 8)]
    pad = [0xEC, 0x11]
    while len(data) < cap:
        data.append(pad[(len(data) - len(bits) // 8) % 2])
    size = cap // nblocks
    blocks = [data[i * size:(i + 1) * size] for i in range(nblocks)]
    ecs = [rs_remainder(b, ecn) for b in blocks]
    assert all(syndromes_zero(b + e, ecn) for b, e in zip(blocks, ecs)), "Reed-Solomon check failed"
    out = [b[i] for i in range(size) for b in blocks] + [e[i] for i in range(ecn) for e in ecs]
    return version, out


MASKS = [lambda x, y: (x + y) % 2 == 0, lambda x, y: y % 2 == 0, lambda x, y: x % 3 == 0, lambda x, y: (x + y) % 3 == 0,
         lambda x, y: (x // 3 + y // 2) % 2 == 0, lambda x, y: x * y % 2 + x * y % 3 == 0,
         lambda x, y: (x * y % 2 + x * y % 3) % 2 == 0, lambda x, y: ((x + y) % 2 + x * y % 3) % 2 == 0]


def format_bits(mask):
    data = (0 << 3) | mask            # level M = 00
    rem = data
    for _ in range(10):
        rem = (rem << 1) ^ ((rem >> 9) * 0x537)
    bits = ((data << 10) | rem) ^ 0x5412
    assert bits >> 15 == 0
    return bits


def build(payload: bytes):
    version, cw = codewords(payload)
    n = 17 + 4 * version
    m = [[False] * n for _ in range(n)]       # m[y][x]
    fn = [[False] * n for _ in range(n)]

    def setf(x, y, dark):
        m[y][x], fn[y][x] = dark, True

    for i in range(n):                        # timing
        setf(6, i, i % 2 == 0)
        setf(i, 6, i % 2 == 0)
    for cx, cy in ((3, 3), (n - 4, 3), (3, n - 4)):   # finders with separators
        for dy in range(-4, 5):
            for dx in range(-4, 5):
                x, y = cx + dx, cy + dy
                if 0 <= x < n and 0 <= y < n:
                    setf(x, y, max(abs(dx), abs(dy)) not in (2, 4))
    if version >= 2:                          # one alignment pattern for versions 2 to 6
        c = n - 7
        for dy in range(-2, 3):
            for dx in range(-2, 3):
                setf(c + dx, c + dy, max(abs(dx), abs(dy)) != 1)

    def draw_format(mask):
        bits = format_bits(mask)
        bit = lambda i: (bits >> i) & 1 == 1
        for i in range(6):
            setf(8, i, bit(i))
        setf(8, 7, bit(6)); setf(8, 8, bit(7)); setf(7, 8, bit(8))
        for i in range(9, 15):
            setf(14 - i, 8, bit(i))
        for i in range(8):
            setf(n - 1 - i, 8, bit(i))
        for i in range(8, 15):
            setf(8, n - 15 + i, bit(i))
        setf(8, n - 8, True)

    draw_format(0)                            # reserve the format area
    i, total = 0, len(cw) * 8                 # data, in the zigzag order
    right = n - 1
    while right >= 1:
        if right == 6:
            right = 5
        for vert in range(n):
            for j in range(2):
                x = right - j
                y = n - 1 - vert if ((right + 1) & 2) == 0 else vert
                if not fn[y][x] and i < total:
                    m[y][x] = (cw[i >> 3] >> (7 - (i & 7))) & 1 == 1
                    i += 1
        right -= 2
    assert i == total, "data did not fit"

    def penalty(g):
        p = 0
        for line in g + [list(col) for col in zip(*g)]:
            run = 1
            for a, b in zip(line, line[1:]):
                run = run + 1 if a == b else 1
                if run == 5:
                    p += 3
                elif run > 5:
                    p += 1
        for y in range(n - 1):
            for x in range(n - 1):
                if g[y][x] == g[y][x + 1] == g[y + 1][x] == g[y + 1][x + 1]:
                    p += 3
        dark = sum(map(sum, g))
        return p + 10 * (abs(dark * 20 - n * n * 10) // (n * n))

    best = None
    for mask in range(8):
        g = [[m[y][x] ^ (MASKS[mask](x, y) and not fn[y][x]) for x in range(n)] for y in range(n)]
        saved = [row[:] for row in m]
        m[:] = g
        draw_format(mask)
        g = [row[:] for row in m]
        m[:] = saved
        sc = penalty(g)
        if best is None or sc < best[0]:
            best = (sc, mask, g)
    return version, best[1], best[2], fn, cw


def read_back(g, fn, mask, ncw):
    """Unmask and re-read the data codewords, as a scanner would."""
    n = len(g)
    bits, right = [], n - 1
    while right >= 1:
        if right == 6:
            right = 5
        for vert in range(n):
            for j in range(2):
                x = right - j
                y = n - 1 - vert if ((right + 1) & 2) == 0 else vert
                if not fn[y][x]:
                    bits.append(int(g[y][x] ^ MASKS[mask](x, y)))
        right -= 2
    return [int("".join(map(str, bits[i:i + 8])), 2) for i in range(0, ncw * 8, 8)]


def main():
    payload = PAYLOAD.encode("ascii")
    version, mask, g, fn, cw = build(payload)
    n = len(g)
    assert read_back(g, fn, mask, len(cw)) == cw, "read-back mismatch"
    cap, ecn, nb = VERSIONS[version]
    data = [cw[i] for b in range(nb) for i in range(b, cap, nb)]           # undo the interleave
    ln = ((data[0] & 15) << 4) | (data[1] >> 4)
    text = bytes((((data[i + 1] & 15) << 4) | (data[i + 2] >> 4)) for i in range(ln))
    assert data[0] >> 4 == 4 and text == payload, "decoded text differs"
    q = 4                                                                    # quiet zone, in modules
    path = "".join(f"M{x + q} {y + q}h1v1h-1z" for y in range(n) for x in range(n) if g[y][x])
    svg = (f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {n + 2 * q} {n + 2 * q}" shape-rendering="crispEdges">'
           f'<rect width="100%" height="100%" fill="#fff"/><path d="{path}" fill="#0a120d"/></svg>')
    OUT.write_text(svg, encoding="utf-8")
    print(f"version {version}, {n}x{n} modules, mask {mask}, {len(payload)} bytes -> {OUT.name} ({len(svg) // 1024} KB)")
    print("internal checks passed: Reed-Solomon syndromes, format bits, read-back, decoded text")


if __name__ == "__main__":
    main()
