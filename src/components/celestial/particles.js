const palette = [[52, 107, 241],[239,68,68],[250,204,21],[34,197,94],[168,85,247],[255,255,255]];

function particle(x, y) {
  return {
    x, y, homeX: x, homeY: y, vx: 0, vy: 0,
    phase: Math.random() * Math.PI * 2,
    twinkleSpeed: 0.35 + Math.random() * 0.9,
    color: palette[Math.floor(Math.random() * palette.length)],
    ring: false,
  };
}

function createGrid(rect) {
  const particles = [];
  const gap = rect.width < 640 ? 34 : 42;
  for (let y = gap / 2, row = 0; y < rect.height; y += gap * 0.86, row += 1) {
    for (let x = gap / 2; x < rect.width; x += gap) {
      const homeX = x + (row % 2 ? gap / 2 : 0);
      if (homeX < rect.width) particles.push(particle(homeX, y));
    }
  }
  return particles;
}

function addOrbit(particles, rect, radius, speed) {
  const cx = rect.width / 2;
  const cy = rect.height / 2;
  const spacing = rect.width < 640 ? 12 : 15;
  const count = Math.max(40, Math.floor((2 * Math.PI * radius) / spacing));
  for (let i = 0; i < count; i += 1) {
    const angle = (i / count) * Math.PI * 2;
    const point = particle(cx + Math.cos(angle) * radius, cy + Math.sin(angle) * radius);
    particles.push({ ...point, ring: true, angle, cx, cy, radius, ringSpeed: speed });
  }
}

export function resizeField(section, canvas, ctx) {
  const dpr = Math.min(window.devicePixelRatio || 1, 1.5);
  const rect = section.getBoundingClientRect();
  canvas.width = rect.width * dpr;
  canvas.height = rect.height * dpr;
  canvas.style.width = `${rect.width}px`;
  canvas.style.height = `${rect.height}px`;
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  const particles = createGrid(rect);
  const size = Math.min(rect.width, rect.height);
  addOrbit(particles, rect, size * 0.34, 0.00028);
  addOrbit(particles, rect, size * 0.46, -0.00019);
  return particles;
}

function updatePosition(p, pointer) {
  if (p.ring) {
    p.angle += p.ringSpeed;
    p.homeX = p.cx + Math.cos(p.angle) * p.radius;
    p.homeY = p.cy + Math.sin(p.angle) * p.radius;
  }
  const dx = p.x - pointer.x;
  const dy = p.y - pointer.y;
  const distance = Math.max(Math.hypot(dx, dy), 1);
  if (pointer.active && distance < 170) {
    const force = (170 - distance) / 170;
    p.vx += (dx / distance) * force * 2.1;
    p.vy += (dy / distance) * force * 2.1;
  }
  applySpring(p);
}

function applySpring(p) {
  p.vx += (p.homeX - p.x) * 0.016;
  p.vy += (p.homeY - p.y) * 0.016;
  p.vx *= 0.9;
  p.vy *= 0.9;
  p.x += p.vx;
  p.y += p.vy;
}

function brightness(p, time, reduced, offset) {
  const base = p.ring ? 0.3 : 0.18;
  const twinkle = Math.sin(time * 0.001 * p.twinkleSpeed + p.phase) * 0.12;
  const intensity = reduced ? (p.ring ? 0.5 : 0.32) : base + twinkle + Math.min(offset / 90, 0.5);
  return Math.min(Math.max(intensity, 0.05), 0.85);
}

function paint(ctx, p, time, reduced) {
  const offset = Math.hypot(p.x - p.homeX, p.y - p.homeY);
  const size = (p.ring ? 1.5 : 0.8) + Math.min(offset / 60, 1.4);
  ctx.beginPath();
  ctx.fillStyle = `rgba(${p.color[0]},${p.color[1]},${p.color[2]},${brightness(p, time, reduced, offset)})`;
  ctx.arc(p.x, p.y, size, 0, Math.PI * 2);
  ctx.fill();
}

export function animateField(ctx, particles, pointer, time, reduced) {
  const { width, height } = ctx.canvas.getBoundingClientRect();
  ctx.clearRect(0, 0, width, height);
  for (const p of particles) {
    if (!reduced) updatePosition(p, pointer);
    paint(ctx, p, time, reduced);
  }
}
