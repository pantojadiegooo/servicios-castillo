import { animateField, resizeField } from './particles.js';

function trackPointer(section, pointer) {
  const onPointer = (event) => {
    const rect = section.getBoundingClientRect();
    pointer.x = event.clientX - rect.left;
    pointer.y = event.clientY - rect.top;
    pointer.active = true;
    section.style.setProperty("--cursor-x", `${pointer.x}px`);
    section.style.setProperty("--cursor-y", `${pointer.y}px`);
  };

  const onLeave = () => { pointer.active = false; };
  section.addEventListener("pointermove", onPointer, { passive: true });
  section.addEventListener("pointerleave", onLeave, { passive: true });
  return () => {
    section.removeEventListener("pointermove", onPointer);
    section.removeEventListener("pointerleave", onLeave);
  };
}

function createField(section, canvas, pointer) {
  const ctx = canvas.getContext("2d", { alpha: true });
  const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  let particles = [];
  let frame = 0;
  let active = false;
  function draw(time) {
    if (!active || !ctx) return;
    animateField(ctx, particles, pointer, time, reduced);
    if (!reduced) frame = requestAnimationFrame(draw);
  }
  function resize() {
    if (!ctx) return;
    particles = resizeField(section, canvas, ctx);
    if (reduced) draw(0);
  }
  function setActive(visible) {
    active = visible;
    cancelAnimationFrame(frame);
    if (active) frame = requestAnimationFrame(draw);
  }
  return { resize, setActive };
}

function observeVisibility(section, setActive, setEntered, entranceDoneRef, setLiquid) {
  let timer;
  const observer = new IntersectionObserver(([entry]) => {
    setEntered(entry.isIntersecting);
    setActive(entry.isIntersecting);
    if (entry.isIntersecting && !entranceDoneRef.current && !timer) {
      timer = setTimeout(() => {
        entranceDoneRef.current = true;
        setLiquid(true);
      }, 1600);
    }
  }, { threshold: 0.08 });
  observer.observe(section);
  return () => {
    observer.disconnect();
    clearTimeout(timer);
    setActive(false);
  };
}

export function mountBackground({ sectionRef, canvasRef, pointerRef, entranceDoneRef, setEntered, setLiquid }) {
  const section = sectionRef.current;
  const canvas = canvasRef.current;
  if (!section || !canvas) return;
  const { resize, setActive } = createField(section, canvas, pointerRef.current);
  resize();
  const disconnect = observeVisibility(section, setActive, setEntered, entranceDoneRef, setLiquid);
  const untrack = trackPointer(section, pointerRef.current);
  window.addEventListener("resize", resize, { passive: true });
  return () => {
    disconnect();
    untrack();
    window.removeEventListener("resize", resize);
  };
}
