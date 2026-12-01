import { LIME, pickNearest, showTooltip, ZOOM_MAX, ZOOM_MIN, type GraphEngine, type GraphEngineOptions } from "./graph-engine";
import { createZoomInput } from "./graph-zoom";

/*
 * Fallback sem WebGL: o mesmo grafo projetado num canvas 2D, com sprites de
 * brilho pré-renderizados e composição "lighter". Gira devagar, aceita
 * arrasto horizontal, hover, clique e destaque do graph-bus.
 */

function sprite(color: string, px: number): HTMLCanvasElement {
  const c = document.createElement("canvas");
  c.width = c.height = px;
  const g = c.getContext("2d")!;
  const r = px / 2;
  const grad = g.createRadialGradient(r, r, 0, r, r, r);
  grad.addColorStop(0, "#ffffff");
  grad.addColorStop(0.12, color);
  grad.addColorStop(0.4, color + "55");
  grad.addColorStop(1, color + "00");
  g.fillStyle = grad;
  g.fillRect(0, 0, px, px);
  return c;
}

export function createGraph(opts: GraphEngineOptions): GraphEngine {
  const { canvas, container, data, reduced, mobile } = opts;
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("canvas 2d indisponível");
  const N = data.nodes.length;
  const dpr = Math.min(window.devicePixelRatio || 1, mobile ? 1.5 : 2);
  const sprites = new Map<string, HTMLCanvasElement>();
  for (const k of Object.keys(opts.colors)) sprites.set(k, sprite(opts.colors[k], 64));
  const limeSprite = sprite(LIME, 64);

  const lit = new Float32Array(N);
  const sx = new Float32Array(N);
  const sy = new Float32Array(N);
  const sd = new Float32Array(N);
  const vis = new Uint8Array(N);
  let yaw = 0.4;
  let vyaw = 0;
  let width = 1;
  let height = 1;
  let running = true;
  let motion = true;
  let raf = 0;
  let last = performance.now();
  let hovered = -1;
  let dirty = true;
  const pointer = { x: 0, y: 0, inside: false };
  const drag = { active: false, id: -1, x: 0, sx: 0, moved: false };
  // Zoom: tela = centro + (projeção - centro) * nível + deslocamento.
  let explore = false;
  let level = 1;
  let levelTarget = 1;
  let reported = 1;
  const anchor = { x: 0, y: 0 };
  const pan = { x: 0, y: 0 };
  let panHome = false;
  let cx = 0;
  let cy = 0;

  function resize() {
    width = Math.max(1, container.clientWidth);
    height = Math.max(1, container.clientHeight);
    canvas.width = Math.round(width * dpr);
    canvas.height = Math.round(height * dpr);
    dirty = true;
  }
  resize();
  const ro = new ResizeObserver(resize);
  ro.observe(container);

  function project() {
    const cos = Math.cos(yaw);
    const sin = Math.sin(yaw);
    const offset = !explore && width / height > 1.15 ? width * 0.25 : 0;
    const f = Math.min(width, height) * (mobile ? 1.5 : 1.25);
    const camZ = mobile ? 27 : 22;
    // Retrato (celular): o grafo ocupa o topo, acima do texto, como no WebGL.
    cy = !explore && width / height < 0.8 ? Math.min(height / 2, window.innerHeight * 0.3) : height / 2;
    cx = width / 2 + offset;
    for (let i = 0; i < N; i++) {
      const n = data.nodes[i];
      const x = n.x * cos - n.z * sin;
      const z = n.x * sin + n.z * cos;
      const depth = camZ - z;
      const s = f / depth;
      sx[i] = cx + x * s * level + pan.x;
      sy[i] = cy - n.y * s * level + pan.y;
      sd[i] = depth;
      vis[i] = depth > 1 ? 1 : 0;
    }
  }

  function draw() {
    project();
    ctx!.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx!.fillStyle = "#05060B";
    ctx!.fillRect(0, 0, width, height);
    const anyLit = lit.some((v) => v > 0.01);
    ctx!.globalCompositeOperation = "lighter";
    ctx!.lineWidth = 0.6;
    for (const [a, b] of data.edges) {
      const l = Math.min(lit[a], lit[b]);
      ctx!.strokeStyle = l > 0.2 ? `rgba(198,255,61,${0.5 * l})` : `rgba(124,92,255,${anyLit ? 0.04 : 0.1})`;
      ctx!.beginPath();
      ctx!.moveTo(sx[a], sy[a]);
      ctx!.lineTo(sx[b], sy[b]);
      ctx!.stroke();
    }
    for (let i = 0; i < N; i++) {
      if (!vis[i]) continue;
      const n = data.nodes[i];
      const fog = Math.max(0.15, Math.min(1, (34 - sd[i]) / 20));
      const l = lit[i];
      const size = (n.size * 26 * Math.sqrt(level) * (1 + l * 0.9 + (i === hovered ? 0.8 : 0))) / (sd[i] / 18);
      ctx!.globalAlpha = fog * (anyLit && l < 0.1 ? 0.3 : 1);
      ctx!.drawImage(l > 0.1 ? limeSprite : sprites.get(n.kind)!, sx[i] - size / 2, sy[i] - size / 2, size, size);
    }
    ctx!.globalAlpha = 1;
    ctx!.globalCompositeOperation = "source-over";
    if (pointer.inside && !drag.moved) {
      const i = pickNearest(sx, sy, vis, pointer.x, pointer.y, mobile ? 22 : 16);
      hovered = i;
      canvas.style.cursor = i >= 0 ? "pointer" : "grab";
      showTooltip(opts.tooltip, i >= 0 ? data.nodes[i] : null, sx[i] ?? 0, sy[i] ?? 0, opts);
    }
  }

  function frame(now: number) {
    raf = requestAnimationFrame(frame);
    const dt = Math.min(0.05, (now - last) / 1000);
    last = now;
    if (!running) return;
    const prev = level;
    level += (levelTarget - level) * (reduced ? 1 : Math.min(1, dt * (zoomInput.pinching() ? 22 : 9)));
    if (Math.abs(levelTarget - level) < 0.0005) level = levelTarget;
    if (level !== prev) {
      // Ancorado: o ponto sob o ponteiro fica parado.
      pan.x = anchor.x - cx - (anchor.x - cx - pan.x) * (level / prev);
      pan.y = anchor.y - cy - (anchor.y - cy - pan.y) * (level / prev);
      dirty = true;
    }
    if (panHome) {
      const k = reduced ? 1 : Math.min(1, dt * 4);
      pan.x -= pan.x * k;
      pan.y -= pan.y * k;
      if (Math.abs(pan.x) + Math.abs(pan.y) < 0.5) {
        pan.x = pan.y = 0;
        panHome = false;
      }
      dirty = true;
    }
    if (!reduced) {
      if (!drag.active) {
        vyaw *= 0.94;
        yaw += vyaw + (motion ? dt * 0.08 : 0);
      }
      dirty = true;
    }
    if (dirty) {
      draw();
      dirty = false;
    }
  }
  raf = requestAnimationFrame(frame);

  function report() {
    if (Math.abs(levelTarget - reported) > 0.001) {
      reported = levelTarget;
      opts.onZoom?.(levelTarget);
    }
  }
  function zoomAt(factor: number, x: number, y: number) {
    const next = Math.min(ZOOM_MAX, Math.max(ZOOM_MIN, levelTarget * factor));
    if (next === levelTarget) return;
    levelTarget = next;
    anchor.x = x;
    anchor.y = y;
    panHome = false;
    report();
    dirty = true;
  }
  function panBy(dx: number, dy: number) {
    pan.x += dx;
    pan.y += dy;
    panHome = false;
    dirty = true;
  }
  const zoomInput = createZoomInput({
    canvas,
    isExplore: () => explore,
    level: () => levelTarget,
    zoomAt,
    panBy,
    onHint: () => opts.onWheelHint?.(),
    onEngage: (on) => opts.onWheelEngage?.(on),
    // A página rolou com o grafo ampliado: volta ao enquadramento padrão.
    reset: () => {
      if (levelTarget > 1.001) api.resetView();
    },
    blocked: opts.wheelBlocked,
    surface: opts.container.parentElement,
  });
  const panDrag = { active: false, id: -1, x: 0, y: 0 };
  const onDblClick = (e: MouseEvent) => {
    if (!explore || hovered >= 0) return;
    const r = canvas.getBoundingClientRect();
    zoomAt(1.6, e.clientX - r.left, e.clientY - r.top);
  };
  canvas.addEventListener("dblclick", onDblClick);

  const local = (e: PointerEvent) => {
    const r = canvas.getBoundingClientRect();
    return { x: e.clientX - r.left, y: e.clientY - r.top };
  };
  const onDown = (e: PointerEvent) => {
    if (zoomInput.down(e)) {
      drag.active = false;
      drag.moved = true;
      return;
    }
    const p = local(e);
    if (explore && e.pointerType === "mouse" && (e.shiftKey || e.button === 1 || e.button === 2)) {
      Object.assign(panDrag, { active: true, id: e.pointerId, x: p.x, y: p.y });
      canvas.setPointerCapture(e.pointerId);
      return;
    }
    Object.assign(drag, { active: true, id: e.pointerId, x: p.x, sx: p.x, moved: false });
    Object.assign(pointer, { x: p.x, y: p.y, inside: true });
  };
  const onMove = (e: PointerEvent) => {
    if (zoomInput.move(e)) return;
    const p = local(e);
    if (panDrag.active && e.pointerId === panDrag.id) {
      panBy(p.x - panDrag.x, p.y - panDrag.y);
      panDrag.x = p.x;
      panDrag.y = p.y;
      return;
    }
    Object.assign(pointer, { x: p.x, y: p.y, inside: true });
    if (drag.active && e.pointerId === drag.id) {
      if (Math.abs(p.x - drag.sx) > 6) drag.moved = true;
      if (drag.moved) {
        vyaw = (p.x - drag.x) * 0.006;
        yaw += vyaw;
      }
      drag.x = p.x;
    }
    dirty = true;
  };
  const onUp = (e: PointerEvent) => {
    if (zoomInput.up(e)) return;
    if (panDrag.active && e.pointerId === panDrag.id) {
      panDrag.active = false;
      return;
    }
    if (e.pointerId !== drag.id) return;
    if (!drag.moved) {
      const p = local(e);
      project();
      const i = pickNearest(sx, sy, vis, p.x, p.y, e.pointerType === "mouse" ? 16 : 26);
      if (i >= 0) opts.onNodeClick(data.nodes[i]);
    }
    drag.active = false;
    drag.moved = false;
    if (e.pointerType !== "mouse") pointer.inside = false;
    dirty = true;
  };
  const onLeave = () => {
    pointer.inside = false;
    hovered = -1;
    showTooltip(opts.tooltip, null, 0, 0, opts);
    dirty = true;
  };
  canvas.addEventListener("pointerdown", onDown);
  canvas.addEventListener("pointermove", onMove);
  canvas.addEventListener("pointerup", onUp);
  canvas.addEventListener("pointercancel", onUp);
  canvas.addEventListener("pointerleave", onLeave);
  canvas.style.cursor = "grab";
  opts.onReady?.();

  const api: GraphEngine = {
    zoomBy(factor, at) {
      zoomAt(factor, at?.x ?? width / 2, at?.y ?? height / 2);
    },
    resetView() {
      levelTarget = 1;
      panHome = true;
      report();
      dirty = true;
    },
    setExplore(on) {
      explore = on;
      canvas.style.touchAction = on ? "none" : "";
      dirty = true;
    },
    setLit(ids, weights) {
      lit.fill(0);
      let count = 0;
      ids.forEach((id, k) => {
        const i = data.index.get(id);
        if (i === undefined) return;
        if (lit[i] === 0) count++;
        lit[i] = Math.max(0.5, Math.min(1, weights?.[k] ?? 1));
      });
      opts.onLitChange(count);
      dirty = true;
    },
    setInsets() {
      /* 2D: sem desvio de foco */
    },
    setRunning(r) {
      running = r;
      last = performance.now();
      dirty = true;
    },
    setMotion(on) {
      motion = on;
      dirty = true;
    },
    dispose() {
      cancelAnimationFrame(raf);
      ro.disconnect();
      canvas.removeEventListener("pointerdown", onDown);
      canvas.removeEventListener("pointermove", onMove);
      canvas.removeEventListener("pointerup", onUp);
      canvas.removeEventListener("pointercancel", onUp);
      canvas.removeEventListener("pointerleave", onLeave);
      canvas.removeEventListener("dblclick", onDblClick);
      zoomInput.dispose();
    },
  };
  return api;
}
