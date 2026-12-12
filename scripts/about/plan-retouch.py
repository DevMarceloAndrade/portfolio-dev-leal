"""Retoque da planta técnica do retrato ("Quem sou"): redesenha a boca e o cabelo a partir da foto.

A planta veio desenhada sobre a foto, mas em duas regiões não casava com ela: a boca virou uma
fileira de dentes pontudos (as duas arcadas, numa boca larga: lia como careta) e o cabelo virou
cachos fechados, mais volumosos que o cabelo curto e ondulado da foto. Na varredura e na lente,
onde uma camada troca pela outra no mesmo lugar, parecia outra pessoa nessas regiões. Este script
apaga as duas regiões (pinta com o fundo da planta em volta) e desenha de novo, no mesmo traço
(ciano 158/220/240, contorno de 3,4 px, detalhe de 1,3 a 2,2 px):

boca: a borda de cima dos dentes de cima (a linha da boca, de canto a canto), a borda de baixo
deles como uma curva única, o contorno dos dois lábios e só três traços curtos e finos entre os
dentes. Os pontos foram tirados à mão da foto (px do original), canto a canto como nela.
cabelo: a região do cabelo sai da foto (escuro dentro da máscara do recorte, acima das
sobrancelhas, sem a orelha direita). O contorno externo é a borda da própria máscara (o volume
bate com o recorte), suavizado; a linha do cabelo é a borda interna da região (testa e têmporas);
as mechas são linhas de fluxo uniformemente espaçadas (Jobard e Lefer, 1997) no campo de
orientação dos fios da foto (tensor de estrutura, sigma 14): poucas ondas longas, que seguem as
mechas, e traços curtos nas laterais curtas. Tracinhos curtos na linha do cabelo, na direção do
fio, fazem a transição para a testa.

O resultado (PNG, mesmo tamanho da planta) é a <planta> do build-portrait.mjs:

  python3 scripts/about/plan-retouch.py <foto-original> <foto-rgba-final.png> <planta.jpeg> <planta-retocada.png>
  node scripts/about/build-portrait.mjs <foto-rgba-final.png> <planta-retocada.png>

Precisa de numpy, pillow e opencv-python-headless. Determinístico (sementes fixas). Coordenadas em
px do original 1817 × 2272.
"""
import sys

import cv2
import numpy as np
from PIL import Image

INK = np.array([158, 220, 240], np.float32)
ell = lambda r: cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (2 * r + 1, 2 * r + 1))


# ---------------------------------------------------------------- traço
def catmull(pts, n=12):
    pts = np.asarray(pts, np.float64)
    if len(pts) < 3:
        return pts
    P = np.vstack([pts[0], pts, pts[-1]])
    out = []
    for i in range(1, len(P) - 2):
        p0, p1, p2, p3 = P[i - 1], P[i], P[i + 1], P[i + 2]
        for t in np.linspace(0, 1, n, endpoint=False):
            t2, t3 = t * t, t * t * t
            out.append(0.5 * (2 * p1 + (-p0 + p2) * t + (2 * p0 - 5 * p1 + 4 * p2 - p3) * t2 + (-p0 + 3 * p1 - 3 * p2 + p3) * t3))
    out.append(P[-2])
    return np.array(out)


class Canvas:
    """Cobertura 0..1 de traços com supersampling 4× numa janela (x0, y0, w, h) do original."""

    def __init__(self, x0, y0, w, h, ss=4):
        self.x0, self.y0, self.ss = x0, y0, ss
        self.c = np.zeros((h * ss, w * ss), np.float32)

    def stroke(self, pts, width, taper=0.25, alpha=1.0, smooth=True):
        p = catmull(pts) if smooth else np.asarray(pts, np.float64)
        d = np.r_[0, np.cumsum(np.hypot(*np.diff(p, axis=0).T))]
        if d[-1] < 1e-3:
            return
        s = np.arange(0, d[-1], 0.35)
        q = np.c_[np.interp(s, d, p[:, 0]), np.interp(s, d, p[:, 1])]
        u = s / d[-1]
        w = np.ones_like(u)
        if taper > 0:  # pontas afinadas, como o traço à mão da planta
            w = 0.35 + 0.65 * np.minimum(1, np.minimum(u, 1 - u) / taper) ** 0.6
        layer = np.zeros_like(self.c)
        ss = self.ss
        for (x, y), ww in zip(q, w):
            r = max(0.5, width * ww / 2) * ss
            c = (int(round((x - self.x0) * ss * 8)), int(round((y - self.y0) * ss * 8)))
            cv2.circle(layer, c, int(round(r * 8)), 1.0, -1, cv2.LINE_AA, 3)
        self.c = np.maximum(self.c, layer * alpha)

    def coverage(self):
        h, w = self.c.shape
        return cv2.resize(self.c, (w // self.ss, h // self.ss), interpolation=cv2.INTER_AREA)


def ink(P, cov, x0, y0):
    h, w = cov.shape
    reg = P[y0 : y0 + h, x0 : x0 + w]
    P[y0 : y0 + h, x0 : x0 + w] = reg * (1 - cov[..., None]) + INK * cov[..., None]


# ---------------------------------------------------------------- boca (px do original)
MOUTH_BOX = (760, 1000, 1060, 1180)
MOUTH_TOP = [(802, 1095), (826, 1092), (858, 1087), (890, 1084), (918, 1080), (940, 1073), (962, 1067), (987, 1061), (1006, 1056), (1024, 1051)]
MOUTH_TEETH = [(802, 1095), (816, 1104), (834, 1110), (860, 1111), (893, 1107), (920, 1102), (946, 1094), (967, 1087), (987, 1079), (1004, 1069), (1016, 1059), (1024, 1051)]
LIP_UPPER = [(838, 1072), (868, 1062), (905, 1057), (942, 1051), (978, 1045)]
LIP_LOWER = [(836, 1127), (868, 1138), (904, 1141), (940, 1135), (968, 1123), (988, 1108)]
TEETH_TICKS = [[(877, 1109), (876, 1097)], [(908, 1105), (907, 1094)], [(938, 1097), (937, 1086)]]
MOUTH_ERASE = [(782, 1100), (795, 1078), (840, 1058), (905, 1046), (960, 1033), (1010, 1026), (1048, 1030), (1046, 1052), (1022, 1080), (990, 1118), (950, 1146), (905, 1156), (855, 1152), (815, 1132), (790, 1115)]


def mouth():
    x0, y0, x1, y1 = MOUTH_BOX
    c = Canvas(x0, y0, x1 - x0, y1 - y0)
    c.stroke(MOUTH_TOP, 3.2, taper=0.12)
    c.stroke(MOUTH_TEETH, 2.2, taper=0.2)
    c.stroke(LIP_UPPER, 1.7, taper=0.35, alpha=0.85)
    c.stroke(LIP_LOWER, 2.6, taper=0.3)
    for t in TEETH_TICKS:
        c.stroke(t, 1.3, taper=0.0, alpha=0.75, smooth=False)
    return c.coverage()


# ---------------------------------------------------------------- cabelo
HAIR_BOX = (520, 300, 1290, 900)
EAR_R = lambda xx, yy: (xx > 1165) & (yy > 745)  # orelha direita: fica como está


def hair_geometry(I, M):
    H, W = M.shape
    yy, xx = np.mgrid[0:H, 0:W]
    lab = cv2.cvtColor(I, cv2.COLOR_RGB2LAB).astype(np.float32)
    L = cv2.GaussianBlur(lab[..., 0], (0, 0), 4)
    zone = (yy < 860) & (xx > 480) & (xx < 1320) & ~EAR_R(xx, yy)
    hair = ((L < 95) & (M > 100) & zone).astype(np.uint8)
    hair = cv2.morphologyEx(hair, cv2.MORPH_CLOSE, ell(7))
    hair = cv2.morphologyEx(hair, cv2.MORPH_OPEN, ell(4))
    n, lb, st, _ = cv2.connectedComponentsWithStats(hair)
    hair = (lb == 1 + np.argmax(st[1:, 4])).astype(np.uint8)
    hair = (cv2.GaussianBlur(hair.astype(np.float32), (0, 0), 3) > 0.5).astype(np.uint8)

    # orientação do fio: perpendicular ao gradiente dominante (tensor de estrutura)
    g = cv2.GaussianBlur(lab[..., 0], (0, 0), 1.6)
    gx = cv2.Sobel(g, cv2.CV_32F, 1, 0, ksize=3)
    gy = cv2.Sobel(g, cv2.CV_32F, 0, 1, ksize=3)
    Jxx, Jyy, Jxy = (cv2.GaussianBlur(v, (0, 0), 14) for v in (gx * gx, gy * gy, gx * gy))
    th = 0.5 * np.arctan2(2 * Jxy, Jxx - Jyy) + np.pi / 2
    DX, DY = np.cos(th), np.sin(th)

    # linhas de fluxo uniformemente espaçadas (dtest 15 px), dentro do cabelo erodido 9 px
    inner = cv2.erode(hair, ell(9)).astype(bool)
    occ = np.zeros((H, W), np.uint8)
    inside = lambda x, y: 0 <= round(x) < W and 0 <= round(y) < H and inner[int(round(y)), int(round(x))]
    fld = lambda x, y: (DX[int(round(y)), int(round(x))], DY[int(round(y)), int(round(x))])

    def trace(x, y, sgn, maxlen=240, step=1.5):
        pts, (px, py), run = [], tuple(sgn * np.array(fld(x, y))), 0
        for _ in range(int(maxlen / step)):
            dx, dy = fld(x, y)
            if dx * px + dy * py < 0:
                dx, dy = -dx, -dy
            mx, my = x + dx * step / 2, y + dy * step / 2
            if not inside(mx, my):
                break
            dx2, dy2 = fld(mx, my)
            if dx2 * dx + dy2 * dy < 0:
                dx2, dy2 = -dx2, -dy2
            nx, ny = x + dx2 * step, y + dy2 * step
            if not inside(nx, ny) or (occ[int(round(ny)), int(round(nx))] and run > 3):
                break
            x, y, px, py = nx, ny, dx2, dy2
            pts.append((x, y))
            run += step
        return pts

    lines = []
    cand = np.argwhere(inner[::12, ::12]) * 12
    np.random.default_rng(7).shuffle(cand)
    for cy, cx in cand:
        if occ[cy, cx]:
            continue
        pts = trace(cx, cy, -1)[::-1] + [(cx, cy)] + trace(cx, cy, 1)
        if len(pts) * 1.5 < 70:
            continue
        p = np.array(pts)
        lines.append(p)
        cv2.polylines(occ, [p.round().astype(np.int32)], False, 1, 30)

    # zona apagada: o cabelo dilatado e toda a cabeça acima de y 712 (os cachos antigos desciam
    # mais que o cabelo da foto), sem a orelha direita
    person = cv2.dilate((M > 0).astype(np.uint8), ell(8)) > 0
    E = (cv2.dilate(hair, ell(14)).astype(bool) | (person & (yy < 712))) & ~EAR_R(xx, yy)

    # contorno externo: a borda da máscara (alfa 50%) dentro de E, suavizada
    mb = (M > 127).astype(np.uint8)
    cnts, _ = cv2.findContours(mb, cv2.RETR_EXTERNAL, cv2.CHAIN_APPROX_NONE)
    cnt = max(cnts, key=len)[:, 0, :].astype(np.float64)
    inE = E[cnt[:, 1].astype(int), cnt[:, 0].astype(int)]
    s0 = np.argmin(inE)
    cnt, inE = np.roll(cnt, -s0, 0), np.roll(inE, -s0)
    idx = np.where(inE)[0]
    outline = cv2.GaussianBlur(cnt[idx[0] : idx[-1] + 1].reshape(-1, 1, 2), (1, 0), 6).reshape(-1, 2)

    # linha do cabelo: o trecho contínuo mais longo da borda do cabelo a mais de 14 px da borda
    # da pessoa (de uma têmpora à outra, pela testa)
    din = cv2.distanceTransform(mb, cv2.DIST_L2, 5)
    hc, _ = cv2.findContours(hair, cv2.RETR_EXTERNAL, cv2.CHAIN_APPROX_NONE)
    hcnt = max(hc, key=len)[:, 0, :]
    ok = din[hcnt[:, 1], hcnt[:, 0]] > 14
    s0 = np.argmin(ok)
    hcnt, ok = np.roll(hcnt, -s0, 0), np.roll(ok, -s0)
    best, cur, bs = (0, 0), 0, 0
    for i, v in enumerate(ok):
        if v:
            bs = i if cur == 0 else bs
            cur += 1
            if cur > best[1] - best[0]:
                best = (bs, i + 1)
        else:
            cur = 0
    hl = cv2.GaussianBlur(hcnt[best[0] : best[1]].astype(np.float64).reshape(-1, 1, 2), (1, 0), 5).reshape(-1, 2)
    return hair, E, outline, hl, lines, DX, DY


def hair_cov(hair, outline, hl, lines, DX, DY):
    x0, y0, x1, y1 = HAIR_BOX
    H, W = hair.shape
    c = Canvas(x0, y0, x1 - x0, y1 - y0)
    c.stroke(outline[::6], 3.4, taper=0.0)
    for p in lines:
        q = p[::7]
        if len(q) >= 3:
            c.stroke(q, 1.9 if np.hypot(*np.diff(p, axis=0).T).sum() > 120 else 1.6, taper=0.35, alpha=0.92)
    c.stroke(hl[::6], 1.7, taper=0.15, alpha=0.9)
    rng = np.random.default_rng(11)
    for x, y in hl[::7]:
        dx, dy = DX[int(y), int(x)], DY[int(y), int(x)]
        for sgn in (1, -1):  # o tracinho entra no cabelo
            tx, ty = int(x + sgn * dx * 8), int(y + sgn * dy * 8)
            if 0 <= tx < W and 0 <= ty < H and hair[ty, tx]:
                break
        else:
            continue
        n = rng.uniform(9, 20)
        c.stroke([(x, y), (x + sgn * dx * n / 2, y + sgn * dy * n / 2), (x + sgn * dx * n, y + sgn * dy * n)], 1.25, taper=0.4, alpha=0.85)
    return c.coverage()


# ---------------------------------------------------------------- composição
def main(photo, rgba, plan, dst):
    I = np.asarray(Image.open(photo).convert("RGB"))
    M = np.asarray(Image.open(rgba).convert("RGBA"))[..., 3]
    P = np.asarray(Image.open(plan).convert("RGB")).astype(np.float32)
    assert P.shape[:2] == M.shape == I.shape[:2], (P.shape, M.shape, I.shape)

    # fundo da planta em volta (média dos pixels escuros, sigma 18) para pintar o que sai
    dark = (P.sum(-1) < 75).astype(np.float32)
    BG = cv2.GaussianBlur(P * dark[..., None], (0, 0), 18) / (cv2.GaussianBlur(dark, (0, 0), 18)[..., None] + 1e-6)
    erase = lambda P, region: P * (1 - (e := cv2.GaussianBlur(region.astype(np.float32), (0, 0), 2.5)[..., None])) + BG * e

    hair, E, outline, hl, lines, DX, DY = hair_geometry(I, M)
    P = erase(P, E)
    em = np.zeros(M.shape, np.uint8)
    cv2.fillPoly(em, [np.array(MOUTH_ERASE, np.int32)], 1)
    P = erase(P, em)
    ink(P, hair_cov(hair, outline, hl, lines, DX, DY), HAIR_BOX[0], HAIR_BOX[1])
    ink(P, mouth(), MOUTH_BOX[0], MOUTH_BOX[1])
    Image.fromarray(P.clip(0, 255).round().astype(np.uint8)).save(dst, optimize=True)
    print("ok", dst, "mechas:", len(lines))


if __name__ == "__main__":
    if len(sys.argv) != 5:
        sys.exit(__doc__)
    main(*sys.argv[1:5])
