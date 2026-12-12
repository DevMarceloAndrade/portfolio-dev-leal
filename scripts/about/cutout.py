"""Recorte do retrato da seção "Quem sou": só a pessoa, com alfa, sem o cenário do estúdio.

Gera o PNG RGBA que scripts/about/build-portrait.mjs recebe como <foto>. Os originais e o modelo
não entram no repositório. Precisa de Python 3 com numpy, pillow, opencv-python-headless e, só
para a etapa seg, onnxruntime, e para a despill, pymatting. Seis etapas (seg roda duas vezes),
nesta ordem:

  python3 scripts/about/cutout.py seg    <modelo.onnx> <foto> <crua.png>
  python3 scripts/about/cutout.py seg    <modelo.onnx> <foto> <cabeca.png> 500 280 1360 1340
  python3 scripts/about/cutout.py merge  <crua.png> <cabeca.png> <crua-fundida.png>
  python3 scripts/about/cutout.py refine <foto> <crua-fundida.png> <mask.png> <foto-rgba.png>
  python3 scripts/about/cutout.py polish <foto> <foto-rgba.png> <foto-rgba-polida.png>
  python3 scripts/about/cutout.py edge   <foto-rgba-polida.png> <foto-rgba-borda.png>
  python3 scripts/about/cutout.py despill <foto> <foto-rgba-borda.png> <foto-rgba-final.png>
  python3 scripts/about/plan-retouch.py <foto> <foto-rgba-final.png> <planta.jpeg> <planta-retocada.png>
  node scripts/about/build-portrait.mjs <foto-rgba-final.png> <planta-retocada.png>

seg: BiRefNet-general (BiRefNet-general-epoch_244.onnx, dos releases do rembg; entrada
1024 × 1024, normalização ImageNet, sigmoide na saída). Rodado na foto inteira e, para o cabelo,
num recorte da cabeça em resolução maior.
merge: a máscara da cabeça entra na inteira com rampa de 60 px (sem rampa embaixo, no pescoço).
refine (gama 1,0 e faixa 8, os padrões): maior componente e furos internos fechados; níveis
0,03 / 0,97; alfa pela cor na faixa de 8 px da borda só no cabelo de cima (rampa y 650–730) e
no lado esquerdo do rosto contra o monitor (x < 820, y < 1460); cor de primeiro plano por blur fusion (raios 91 e 7), presa na faixa
das cores opacas vizinhas (raios 7, 15, 31). Onde alfa = 1 fica o pixel original, bit a bit.
polish: furos com fundo (anel de alfa < 0,98 fechado pela pessoa, abaixo do cabelo, até 0,1% da
área) viram alfa 0 com o que houver dentro; fios do cabelo contra o papel claro (alfa pela cor,
limiar 0,15, até 16 px fora do contorno, acima de y 700) e bolsões azulados do papel entre os
cachos (até 40 px da borda) com a cor do cabelo em volta; no anel semitransparente à direita
(x > 980, y < 1500), 60% da saturação ciano puxada para o cinza.
edge: no contorno do lado direito do cabelo (faixa de até 4 px, x > 1000, 380 < y < 1060), 30% da
saturação ciano puxada para o cinza e a rampa do alfa mais curta.
despill: no contorno direito da cabeça, orelha direita erodida 2 px, cor do anel semitransparente
reestimada pelo pymatting (ML) e a crominância ciano da faixa de borda (até 12 px para dentro)
trocada pela do miolo vizinho ou por cinza; detalhes na função. Coordenadas em px do original
1817 × 2272.
"""
import sys

import cv2
import numpy as np
from PIL import Image

def seg(argv):
    import onnxruntime as ort  # só esta etapa precisa

    model, src, dst = argv[0:3]
    img = Image.open(src).convert("RGB")
    if len(argv) > 3:
        box = tuple(int(v) for v in argv[3:7])
        img = img.crop(box)

    so = ort.SessionOptions()
    so.intra_op_num_threads = 4
    sess = ort.InferenceSession(model, so, providers=["CPUExecutionProvider"])
    inp = sess.get_inputs()[0]
    size = (1024, 1024)
    x = np.asarray(img.resize(size, Image.LANCZOS)).astype(np.float32)
    x = x / max(np.max(x), 1e-6)
    mean, std = (0.485, 0.456, 0.406), (0.229, 0.224, 0.225)  # ImageNet
    x = (x - np.array(mean, np.float32)) / np.array(std, np.float32)
    x = x.transpose(2, 0, 1)[None].astype(np.float32)
    out = sess.run(None, {inp.name: x})[0][0, 0]
    out = 1 / (1 + np.exp(-out))  # o BiRefNet devolve logits
    mi, ma = out.min(), out.max()
    out = (out - mi) / max(ma - mi, 1e-6)
    m = Image.fromarray((out * 255).clip(0, 255).astype(np.uint8)).resize(img.size, Image.LANCZOS)
    m.save(dst)
    print("ok", dst, img.size)


def merge(argv):
    full, head, dst = argv[0:3]
    x0, y0 = 500, 280
    a = np.asarray(Image.open(full)).astype(np.float32)
    h = np.asarray(Image.open(head)).astype(np.float32)
    H, W = h.shape
    R = 60
    wx = np.clip(np.minimum(np.arange(W), W - 1 - np.arange(W)) / R, 0, 1)
    # a borda de baixo do recorte cai no pescoço/camiseta (os dois dão 1): sem rampa embaixo
    wy = np.clip(np.arange(H) / R, 0, 1)
    w = np.minimum(wy[:, None], wx[None, :])
    reg = a[y0:y0 + H, x0:x0 + W]
    a[y0:y0 + H, x0:x0 + W] = reg * (1 - w) + h * w
    Image.fromarray(a.clip(0, 255).astype(np.uint8)).save(dst)
    print("ok", dst)


def refine(argv):
    src, raw, dst_mask, dst_rgba = argv[0:4]
    LO, HI = 0.03, 0.97
    GAMMA = float(argv[4]) if len(argv) > 4 else 1.0
    BAND = int(argv[5]) if len(argv) > 5 else 8
    HAIR_Y0, HAIR_Y1 = 650, 730  # rampa: pleno acima de 650, nada abaixo de 730 (topo da orelha ~740)
    LEFT_X1, LEFT_Y1 = 820, 1460  # esquerda do rosto até o ombro, sobre o monitor

    I = np.asarray(Image.open(src).convert("RGB")).astype(np.float32) / 255
    a = np.asarray(Image.open(raw).convert("L")).astype(np.float32) / 255

    # 1. maior componente + fechar furos internos
    core = (a > 0.5).astype(np.uint8)
    n, lab, stats, _ = cv2.connectedComponentsWithStats(core, connectivity=8)
    keep = 1 + int(np.argmax(stats[1:, cv2.CC_STAT_AREA]))
    person = (lab == keep).astype(np.uint8)
    # região de influência: a pessoa dilatada (a borda fina de cabelo fica de fora do limiar 0,5)
    reach = cv2.dilate(person, cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (41, 41)))
    a = a * reach
    # furos: o que não é fundo alcançável pela borda da imagem e está cercado pela pessoa
    inv = (1 - person).astype(np.uint8)
    n2, lab2, stats2, _ = cv2.connectedComponentsWithStats(inv, connectivity=4)
    border = set(np.unique(np.concatenate([lab2[0], lab2[-1], lab2[:, 0], lab2[:, -1]])))
    holes = np.isin(lab2, [k for k in range(1, n2) if k not in border])
    a[holes] = 1.0
    print("componentes:", n - 1, "furos fechados px:", int(holes.sum()))

    # 2. níveis + gama leve (aperta a franja semitransparente sem serrilhar)
    a = np.clip((a - LO) / (HI - LO), 0, 1) ** GAMMA

    # 2b. alfa por cor na faixa da borda. A foto é macia: os 3-6 px de fora do contorno do
    # modelo ainda misturam o fundo (azul do papel/parede) e saem como franja clara. Com a cor
    # local do miolo (F) e do fundo (B), alfa_cor = proj(I-B em F-B); na faixa vale o menor entre
    # o do modelo e o da cor (só tira contaminação, não inventa fio), ponderado pela confiança
    # (|F-B| grande). Fora da faixa e no miolo nada muda.
    def nblur(img, w, s):
        num = cv2.GaussianBlur(img * w[..., None], (0, 0), s)
        den = cv2.GaussianBlur(w, (0, 0), s)
        return num / (den[..., None] + 1e-6), den

    ell = lambda r: cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (2 * r + 1, 2 * r + 1))
    inner = cv2.erode((a >= 0.99).astype(np.uint8), ell(BAND)).astype(np.float32)
    outer = cv2.erode((a <= 0.005).astype(np.uint8), ell(2)).astype(np.float32)
    Fm, wf = nblur(I, inner, 10)
    Bm, wb = nblur(I, outer, 10)
    d = Fm - Bm
    dd = (d * d).sum(-1)
    ac = np.clip(((I - Bm) * d).sum(-1) / (dd + 1e-6), 0, 1)
    ac = cv2.GaussianBlur(ac, (0, 0), 0.7)
    conf = np.clip((np.sqrt(dd) * 255 - 40) / 60, 0, 1) * (wf > 0.02) * (wb > 0.02)
    din = cv2.distanceTransform((a >= 0.5).astype(np.uint8), cv2.DIST_L2, 5)
    band = ((din > 0) & (din <= BAND + 2)) | ((a > 0) & (a < 0.5))
    # só no cabelo de cima (acima das orelhas), onde o fundo atrás é o papel claro; na orelha, no
    # pescoço e nos ombros a luz de recorte azul é da própria pessoa e a projeção erraria
    yy = np.arange(a.shape[0], dtype=np.float32)[:, None]
    xx = np.arange(a.shape[1], dtype=np.float32)[None, :]
    hair = np.clip((HAIR_Y1 - yy) / (HAIR_Y1 - HAIR_Y0), 0, 1)
    # lado esquerdo do rosto/barba contra o monitor (azul-petróleo vivo atrás): mesma correção
    left = np.clip((LEFT_X1 - xx) / 60, 0, 1) * np.clip((LEFT_Y1 - yy) / 60, 0, 1)
    conf = conf * np.maximum(hair, left)
    anew = a * (1 - conf) + conf * np.minimum(a, ac)
    a = np.where(band, anew, a).astype(np.float32)

    # 3. cor de primeiro plano (blur fusion)
    def fb_blur(img, F, B, al, r):
        al3 = al[..., None]
        ba = cv2.blur(al, (r, r))[..., None]
        bF = cv2.blur(F * al3, (r, r)) / (ba + 1e-5)
        bB = cv2.blur(B * (1 - al3), (r, r)) / ((1 - ba) + 1e-5)
        F = bF + al3 * (img - al3 * bF - (1 - al3) * bB)
        return np.clip(F, 0, 1), bB

    F, bB = fb_blur(I, I, I, a, 91)
    F, _ = fb_blur(I, F, bB, a, 7)
    # trava a cor da borda na faixa das cores opacas vizinhas (por canal): fio de cabelo escuro
    # não pode sair mais claro que o cabelo em volta só porque havia papel branco atrás dele
    op = (a >= 0.98).astype(np.float32)[..., None]
    for r in (7, 15, 31):
        k = cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (2 * r + 1, 2 * r + 1))
        hi = cv2.dilate(I * op + (op - 1) * 1.0, k)  # fora do opaco vale -1, não ganha o max
        lo = -cv2.dilate(-(I * op + (1 - op) * 2.0), k)  # fora do opaco vale 2, não ganha o min
        has = cv2.dilate(op[..., 0], k)[..., None] > 0
        edge = ((a > 0) & (a < 1))[..., None] & has
        F = np.where(edge, np.clip(F, lo, hi), F)
    # miolo intacto: onde alfa é 1 vale o pixel original, bit a bit
    full = a >= 1.0
    F[full] = I[full]

    a8 = np.round(a * 255).astype(np.uint8)
    Image.fromarray(a8, "L").save(dst_mask)
    rgb8 = np.round(F * 255).astype(np.uint8)
    # onde alfa é 0 a cor não importa; zera para comprimir melhor
    rgb8[a8 == 0] = 0
    Image.fromarray(np.dstack([rgb8, a8]), "RGBA").save(dst_rgba)
    print("ok", dst_mask, dst_rgba, "alfa parcial px:", int(((a8 > 0) & (a8 < 255)).sum()))


def polish(argv):
    src, rgba_p, dst = argv[0:3]
    I = np.asarray(Image.open(src).convert("RGB")).astype(np.float32) / 255
    R = np.asarray(Image.open(rgba_p).convert("RGBA")).astype(np.float32) / 255
    F, a = R[..., :3].copy(), R[..., 3].copy()
    H, W = a.shape
    yy = np.arange(H, dtype=np.float32)[:, None]
    xx = np.arange(W, dtype=np.float32)[None, :]
    ell = lambda r: cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (2 * r + 1, 2 * r + 1))

    def nblur(img, w, s):
        num = cv2.GaussianBlur(img * w[..., None], (0, 0), s)
        den = cv2.GaussianBlur(w, (0, 0), s)
        return num / (den[..., None] + 1e-6), den

    # 1. furos com fundo: anel de alfa < 0,98 fechado pela pessoa (não toca a borda da imagem),
    #    com o que estiver dentro dele (uma ilha do fundo entre o braço e a camiseta). Vira alfa 0.
    low = (a < 0.98).astype(np.uint8)
    n, lab, st, _ = cv2.connectedComponentsWithStats(low, connectivity=4)
    border = set(np.unique(np.concatenate([lab[0], lab[-1], lab[:, 0], lab[:, -1]])).tolist())
    MAXA = int(0.001 * H * W)
    holes = 0
    for k in range(1, n):
        if k in border or st[k, 4] < 40 or st[k, 4] > MAXA:
            continue
        x, y, w, h = st[k, :4]
        if y < 760:  # cabelo: os furinhos entre cachos são do próprio cabelo, ficam
            continue
        ring = (lab[y : y + h, x : x + w] == k).astype(np.uint8)
        filled = ring.copy()
        cnts, _ = cv2.findContours(ring, cv2.RETR_EXTERNAL, cv2.CHAIN_APPROX_NONE)
        cv2.drawContours(filled, cnts, -1, 1, thickness=cv2.FILLED)
        sel = filled.astype(bool)
        a[y : y + h, x : x + w][sel] = 0
        holes += 1
    print("furos com fundo abertos:", holes)

    # 2. fios do cabelo de cima contra o papel claro: alfa pela cor (projeção entre a cor local
    #    do cabelo e a do fundo), só numa faixa de até 16 px fora do contorno, só onde o fundo é
    #    claro (contraste alto) e só acima das orelhas. Só soma alfa onde a cor diz "fio"; a cor
    #    do fio é a do cabelo em volta (nunca a do papel).
    din = cv2.distanceTransform((a < 0.5).astype(np.uint8), cv2.DIST_L2, 5)
    band = (din > 0) & (din <= 16)
    hair = np.clip((700 - yy) / 60, 0, 1) * np.ones_like(xx)
    inner = cv2.erode((a >= 0.99).astype(np.uint8), ell(6)).astype(np.float32)
    far = cv2.erode((a <= 0.002).astype(np.uint8), ell(20)).astype(np.float32)
    Fm, wf = nblur(I, inner, 24)
    Bm, wb = nblur(I, far, 14)
    d = Fm - Bm
    dd = (d * d).sum(-1)
    ac = np.clip(((I - Bm) * d).sum(-1) / (dd + 1e-6), 0, 1)
    conf = np.clip((np.sqrt(dd) * 255 - 45) / 70, 0, 1) * (wf > 0.005) * (wb > 0.02)
    # só o que destoa do fundo de verdade (ruído do papel não vira névoa)
    add = np.clip((ac - 0.15) / 0.85, 0, 1) ** 1.1 * conf * hair * band
    # fio fino some com a distância: até 16 px, mais fraco quanto mais longe
    add *= np.clip(1.15 - din / 18, 0, 1)
    gain = add > a
    print("px de fio somados:", int((gain & (add > 0.05)).sum()))
    a = np.where(gain, add, a)
    F = np.where(gain[..., None], Fm, F)

    # 2b. bolsões do papel entre os cachos (manchas azuladas claras dentro do contorno do cabelo):
    #     até 40 px da borda, acima das orelhas, onde a cor é quase a do fundo e puxa para o azul
    #     (pele puxa para o vermelho e não entra), o alfa cai para o da cor
    din2 = cv2.distanceTransform((a >= 0.5).astype(np.uint8), cv2.DIST_L2, 5)
    near_bg = ac < 0.75
    bluish = I[..., 2] > I[..., 0] + 0.035
    conf2 = np.clip((np.sqrt(dd) * 255 - 45) / 70, 0, 1) * (wb > 1e-4)
    pocket = (din2 > 0) & (din2 <= 40) & (hair > 0) & near_bg & bluish & (conf2 > 0.3)
    pocket = cv2.dilate(pocket.astype(np.uint8), ell(1)).astype(bool) & (din2 > 0) & (hair > 0)
    newa = np.minimum(a, ac)
    print("px de bolsão:", int((pocket & (newa < a - 0.1)).sum()))
    a = np.where(pocket, newa, a)
    F = np.where(pocket[..., None], Fm, F)

    # 3. franja ciano à direita do cabelo e da barba: no anel semitransparente, metade da
    #    saturação puxada para o cinza (só onde o tom é ciano/verde, lado direito do rosto)
    ring = (a > 0.03) & (a < 0.7)
    right = np.clip((xx - 980) / 80, 0, 1) * np.clip((1500 - yy) / 80, 0, 1)
    lum = (F * np.array([0.299, 0.587, 0.114], np.float32)).sum(-1, keepdims=True)
    cy = np.clip(((F[..., 1] + F[..., 2]) / 2 - F[..., 0]) * 6, 0, 1)  # quanto mais ciano, mais
    k = (ring * right * cy * 0.6)[..., None]
    F = F * (1 - k) + lum * k

    a8 = np.round(np.clip(a, 0, 1) * 255).astype(np.uint8)
    rgb8 = np.round(np.clip(F, 0, 1) * 255).astype(np.uint8)
    # miolo intacto: onde alfa é 1, o pixel da foto, bit a bit
    full = a8 == 255
    rgb8[full] = np.round(I[full] * 255).astype(np.uint8)
    rgb8[a8 == 0] = 0
    Image.fromarray(np.dstack([rgb8, a8]), "RGBA").save(dst)
    print("ok", dst)


def edge(argv):
    """Contorno do lado direito do cabelo: a luz de recorte ciano da foto deixava a borda azulada
    e difusa (em close, parecia sobra de fundo). Só na faixa do contorno (o anel semitransparente
    e até 4 px para dentro, sumindo em rampa), só no tom ciano (pele puxa para o vermelho e fica)
    e só no trecho x > 1000, 380 < y < 1060: 30% da saturação puxada para o cinza e a rampa do
    alfa um pouco mais curta (0,12 vira 0). O miolo do rosto não é tocado."""
    rgba_p, dst = argv[0:2]
    R = np.asarray(Image.open(rgba_p).convert("RGBA")).astype(np.float32) / 255
    F, a = R[..., :3].copy(), R[..., 3].copy()
    H, W = a.shape
    yy = np.arange(H, dtype=np.float32)[:, None]
    xx = np.arange(W, dtype=np.float32)[None, :]
    region = np.clip((xx - 1000) / 60, 0, 1) * np.clip((1060 - yy) / 60, 0, 1) * np.clip((yy - 380) / 40, 0, 1)
    din = cv2.distanceTransform((a >= 0.5).astype(np.uint8), cv2.DIST_L2, 5)
    band = (a > 0) & ((a < 0.5) | (din <= 4))
    w_in = np.where(a < 0.5, 1.0, np.clip((4.5 - din) / 2.5, 0, 1))  # 1 no contorno, 0 a 4,5 px
    lum = (F * np.array([0.299, 0.587, 0.114], np.float32)).sum(-1, keepdims=True)
    cy = np.clip(((F[..., 1] + F[..., 2]) / 2 - F[..., 0]) * 6, 0, 1)
    k = (band * region * w_in * cy * 0.3)[..., None]
    F = F * (1 - k) + lum * k
    rw = region * ((a > 0) & (a < 1))
    a = a * (1 - rw) + np.clip((a - 0.12) / 0.88, 0, 1) * rw
    print("px do contorno acertados:", int((k[..., 0] > 0.01).sum()))
    a8 = np.round(np.clip(a, 0, 1) * 255).astype(np.uint8)
    rgb8 = np.round(np.clip(F, 0, 1) * 255).astype(np.uint8)
    rgb8[a8 == 0] = 0
    Image.fromarray(np.dstack([rgb8, a8]), "RGBA").save(dst)
    print("ok", dst)


def despill(argv):
    """Contorno direito da cabeça (cabelo, orelha, barba), contra o fundo azul-petróleo: a cor do
    fundo ainda vazava na borda (contorno ciano no cabelo e na barba, brilho pálido na orelha).
    Só no trecho x > 980, 360 < y < 1480 e só na faixa de borda; o miolo do rosto fica bit a bit.
    1. Orelha direita: alfa erodido EAR_R px (2).
    2. Onde 0 < alfa < 1: a cor de primeiro plano reestimada pelo pymatting (estimate_foreground_ml)
       sobre a foto original, antes de multiplicar pelo alfa.
    3. Faixa opaca até BAND px (12) para dentro, plena até FULL px (3): a crominância ciano dá
       lugar à do miolo vizinho quando ele é quente (pele) ou a um cinza neutro (cabelo, barba),
       a luminância fica (os fios continuam) e o brilho acima do miolo cai pela metade; força STR
       (0,8), proporcional ao excesso de ciano em relação à luminância."""
    from pymatting import estimate_foreground_ml  # só esta etapa precisa

    src, rgba_p, dst = argv[0:3]
    BAND, EAR_R, STR, FULL = 12.0, 2, 0.8, 3.0
    I = np.asarray(Image.open(src).convert("RGB")).astype(np.float64) / 255
    orig = np.asarray(Image.open(rgba_p).convert("RGBA"))
    R = orig.astype(np.float64) / 255
    F, a = R[..., :3].copy(), R[..., 3].copy()
    H, W = a.shape
    yy = np.arange(H, dtype=np.float64)[:, None]
    xx = np.arange(W, dtype=np.float64)[None, :]
    ell = lambda r: cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (2 * r + 1, 2 * r + 1))
    region = np.clip((xx - 980) / 60, 0, 1) * np.clip((1480 - yy) / 60, 0, 1) * np.clip((yy - 360) / 40, 0, 1)

    # 1. orelha direita (caixa x 1150-1300, y 720-1000, borda amaciada)
    ear = np.zeros((H, W))
    ear[720:1000, 1150:1300] = 1
    ear = cv2.GaussianBlur(ear, (0, 0), 8)
    ae = cv2.GaussianBlur(cv2.erode(a.astype(np.float32), ell(EAR_R)).astype(np.float64), (0, 0), 0.6)
    a = a * (1 - ear) + np.minimum(a, ae) * ear

    # 2. primeiro plano reestimado no anel semitransparente
    Fml = estimate_foreground_ml(I, a, n_big_iterations=4, regularization=1e-5)
    semi = ((a > 0) & (a < 1)).astype(np.float64) * region
    F = F * (1 - semi[..., None]) + Fml * semi[..., None]

    # 3. faixa opaca junto à borda
    din = cv2.distanceTransform((a >= 0.999).astype(np.uint8), cv2.DIST_L2, 5).astype(np.float64)
    deep = (din > BAND + 2).astype(np.float64)
    num = cv2.GaussianBlur(I * deep[..., None], (0, 0), 10)
    wr = cv2.GaussianBlur(deep, (0, 0), 10)
    ref = num / (wr[..., None] + 1e-9)
    w_in = np.clip((BAND - din) / (BAND - FULL), 0, 1) ** 1.5 * (a > 0)
    w = w_in * region * (wr > 0.02)
    Lw = np.array([0.299, 0.587, 0.114])
    cyan = lambda c: (c[..., 1] + c[..., 2]) / 2 - c[..., 0]
    lum = (F * Lw).sum(-1, keepdims=True)
    lref = (ref * Lw).sum(-1, keepdims=True)
    warm = np.clip(-cyan(ref) * 25, 0, 1)[..., None]
    chroma_ref = (ref - lref) * np.clip(lum / (lref + 1e-6), 0.3, 1.5)
    chroma_gray = lum * (np.array([1.02, 0.995, 0.985]) - 1.0)
    lum2 = lum - 0.5 * np.clip(lum - lref, 0, None) * w_in[..., None]
    Fn = np.clip(lum2 + warm * chroma_ref + (1 - warm) * chroma_gray, 0, 1)
    excess = (cyan(F) - cyan(Fn)) / (lum[..., 0] + 0.03)
    k = (w * np.clip(excess * 3, 0, 1) * STR)[..., None]
    F = F * (1 - k) + Fn * k

    a8 = np.round(np.clip(a, 0, 1) * 255).astype(np.uint8)
    rgb8 = np.round(np.clip(F, 0, 1) * 255).astype(np.uint8)
    keep = (region <= 0) | ((din > BAND + 1) & (ear <= 0.001))  # fora do trecho e miolo: intactos
    rgb8[keep] = orig[..., :3][keep]
    a8[region <= 0] = orig[..., 3][region <= 0]
    rgb8[a8 == 0] = 0
    print("px de cor:", int((np.abs(rgb8.astype(int) - orig[..., :3]).max(-1) > 2).sum()), "px de alfa:", int((a8 != orig[..., 3]).sum()))
    Image.fromarray(np.dstack([rgb8, a8]), "RGBA").save(dst)
    print("ok", dst)


STAGES = {"seg": seg, "merge": merge, "refine": refine, "polish": polish, "edge": edge, "despill": despill}

if __name__ == "__main__":
    if len(sys.argv) < 2 or sys.argv[1] not in STAGES:
        sys.exit(__doc__)
    STAGES[sys.argv[1]](sys.argv[2:])
