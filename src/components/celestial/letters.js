const RADIUS = 130;
const spring = (s, key, vk, target, k, d) => {
  const force = (target - s[key]) * k;
  s[vk] = (s[vk] + force) * d;
  s[key] += s[vk];
};

const resting = { tx: 0, ty: 0, sx: 1, sy: 1, skew: 0 };

function target(c, p, time, i) {
  if (!p.active) return resting;
  const dx = c.x - p.x;
  const dy = c.y - p.y;
  const dist = Math.hypot(dx, dy);
  if (dist >= RADIUS) return resting;
  const inf = Math.pow(1 - dist / RADIUS, 2);
  const nx = dx / (dist || 1);
  const ny = dy / (dist || 1);
  return {
    tx: nx * inf * 12,
    ty: ny * inf * 12 + Math.sin(time * 0.004 + i) * inf * 5,
    sx: 1 - inf * 0.12,
    sy: 1 + inf * 0.28,
    skew: nx * inf * 7,
  };
}

function updateLetter(el, s, { tx, ty, sx, sy, skew }) {
  spring(s, "tx", "vtx", tx, 0.12, 0.7);
  spring(s, "ty", "vty", ty, 0.12, 0.7);
  spring(s, "sx", "vsx", sx, 0.12, 0.7);
  spring(s, "sy", "vsy", sy, 0.12, 0.7);
  spring(s, "skew", "vskew", skew, 0.12, 0.7);
  el.style.transform = `translate(${s.tx.toFixed(2)}px, ${s.ty.toFixed(2)}px) scale(${s.sx.toFixed(3)}, ${s.sy.toFixed(3)}) skewX(${s.skew.toFixed(2)}deg)`;
}

function moving(s) {
  return Math.abs(s.vtx) > 0.04 || Math.abs(s.vty) > 0.04 || Math.abs(s.vsx) > 0.004 || Math.abs(s.vsy) > 0.004 || Math.abs(s.vskew) > 0.04 || Math.abs(s.tx) > 0.1 || Math.abs(s.ty) > 0.1 || Math.abs(s.skew) > 0.1;
}

function measureCenters(section, letters) {
  const sRect = section.getBoundingClientRect();
  return letters.map((el) => {
    const r = el.getBoundingClientRect();
    return { x: r.left + r.width / 2 - sRect.left, y: r.top + r.height / 2 - sRect.top };
  });
}

function initialState() {
  return { tx: 0, ty: 0, sx: 1, sy: 1, skew: 0, vtx: 0, vty: 0, vsx: 0, vsy: 0, vskew: 0 };
}

function createTicker(letters, pointerRef, entranceDoneRef, centers) {
  const states = letters.map(initialState);
  let frame = 0;
  let running = false;
  function tick(time) {
    if (!entranceDoneRef.current) { running = false; return; }
    const p = pointerRef.current;
    let needsMore = p.active;
    const positions = centers();
    for (let i = 0; i < letters.length; i++) {
      if (!positions[i]) continue;
      updateLetter(letters[i], states[i], target(positions[i], p, time, i));
      if (moving(states[i])) needsMore = true;
    }
    if (needsMore) frame = requestAnimationFrame(tick);
    else running = false;
  }
  const start = () => {
    if (!entranceDoneRef.current || running) return;
    running = true;
    frame = requestAnimationFrame(tick);
  };
  return { start, stop: () => cancelAnimationFrame(frame) };
}

export function mountLetters(sectionRef, letterEls, pointerRef, entranceDoneRef) {
  const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  if (reduced) return;
  const section = sectionRef.current;
  if (!section) return;
  const letters = letterEls.current.filter(Boolean);
  if (!letters.length) return;
  let centers = measureCenters(section, letters);
  const measure = () => { centers = measureCenters(section, letters); };
  window.addEventListener("resize", measure, { passive: true });
  const { start, stop } = createTicker(letters, pointerRef, entranceDoneRef, () => centers);
  section.addEventListener("pointermove", start, { passive: true });
  return () => {
    stop();
    window.removeEventListener("resize", measure);
    section.removeEventListener("pointermove", start);
  };
}
