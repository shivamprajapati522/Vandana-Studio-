// Marigold petals (haldi) and sparkler sparks (reception), drawn on a small 2D canvas.
export function particleField(canvas, kind) {
  const ctx = canvas.getContext('2d');
  const colours = kind === 'sparks' ? ['#fff4dc', '#e2cba1', '#ffffff'] : ['#e3b04b', '#cf8d2c', '#f0d596', '#b9681f'];
  let list = [], raf = 0, last = 0, w = 0, h = 0, source = null;

  function fit() {
    const d = Math.min(devicePixelRatio || 1, 2);
    w = canvas.clientWidth; h = canvas.clientHeight;
    canvas.width = w * d; canvas.height = h * d;
    ctx.setTransform(d, 0, 0, d, 0, 0);
  }
  new ResizeObserver(fit).observe(canvas);
  fit();

  function add(x, y, n) {
    for (let i = 0; i < n && list.length < 700; i++) {
      const a = -Math.PI / 2 + (Math.random() - 0.5) * (kind === 'sparks' ? 0.75 : 2.4);
      const v = kind === 'sparks' ? h * (0.7 + Math.random() * 0.75) : 260 + Math.random() * 520;
      list.push({
        x, y, vx: Math.cos(a) * v * (kind === 'sparks' ? 0.6 : 1), vy: Math.sin(a) * v,
        s: kind === 'sparks' ? 1 + Math.random() * 1.6 : 7 + Math.random() * 11,
        r: Math.random() * 6, vr: (Math.random() - 0.5) * 9, flip: Math.random() * 6,
        life: 0, max: kind === 'sparks' ? 0.6 + Math.random() * 0.6 : 3.4 + Math.random() * 1.6,
        c: colours[(Math.random() * colours.length) | 0],
      });
    }
    start();
  }

  function frame(now) {
    const dt = Math.min(0.04, (now - last) / 1000 || 0.016);
    last = now;
    ctx.clearRect(0, 0, w, h);
    if (source) add(source.x * w, source.y * h, 7);
    list = list.filter((p) => (p.life += dt) < p.max && p.y < h + 40);
    for (const p of list) {
      const left = 1 - p.life / p.max;
      if (kind === 'sparks') {
        p.vy += h * 1.1 * dt;
        ctx.strokeStyle = p.c; ctx.lineWidth = p.s; ctx.globalAlpha = Math.min(1, left * 1.6);
        ctx.beginPath(); ctx.moveTo(p.x, p.y); ctx.lineTo(p.x - p.vx * 0.022, p.y - p.vy * 0.022); ctx.stroke();
      } else {
        p.vy += 620 * dt;
        const drag = Math.pow(0.22, dt); p.vx *= drag; p.vy *= drag;   // petals float, they do not drop
        p.r += p.vr * dt; p.flip += dt * 7;
        ctx.save(); ctx.translate(p.x, p.y); ctx.rotate(p.r); ctx.scale(1, 0.25 + 0.75 * Math.abs(Math.cos(p.flip)));
        ctx.globalAlpha = Math.min(1, left * 4); ctx.fillStyle = p.c;
        ctx.beginPath(); ctx.moveTo(-p.s, 0);
        ctx.quadraticCurveTo(0, -p.s * 0.9, p.s, -p.s * 0.15);
        ctx.quadraticCurveTo(p.s * 0.8, p.s * 0.55, -p.s, 0); ctx.fill(); ctx.restore();
      }
      p.x += p.vx * dt; p.y += p.vy * dt;
    }
    ctx.globalAlpha = 1;
    raf = list.length || source ? requestAnimationFrame(frame) : 0;
  }
  function start() { if (!raf) { last = performance.now(); raf = requestAnimationFrame(frame); } }

  return {
    burst: add,
    emit(from) { source = from; if (from) start(); },
  };
}
