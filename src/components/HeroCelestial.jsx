import { useEffect, useRef, useState } from "react";
import { mountBackground } from './celestial/background.js';
import { mountLetters } from './celestial/letters.js';

const headline = ["INGENIERÍA DIGITAL.", "SOBERANÍA TOTAL."];
const EYEBROW_TEXT = "Firma de Ingeniería Digital & Soberanía Tecnológica";
const LEAD_TEXT =
  "Tu sitio. Tu código. Tus cuentas. Siempre. Desarrollamos plataformas web y sistemas a la medida con validación técnica determinista.";

// Misma paleta de 6 colores que usan las partículas del canvas.
const PALETTE_HEX = ["#346BF1", "#EF4444", "#FCD34D", "#22C55E", "#A855F7", "#FFFFFF"];

function moveButton(event) {
  if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
  const button = event.currentTarget;
  const rect = button.getBoundingClientRect();
  const x = event.clientX - rect.left;
  const y = event.clientY - rect.top;
  button.style.setProperty("--mx", `${(x - rect.width / 2) * 0.14}px`);
  button.style.setProperty("--my", `${(y - rect.height / 2) * 0.18}px`);
  button.style.setProperty("--bx", `${x}px`);
  button.style.setProperty("--by", `${y}px`);
}

function resetButton(event) {
  event.currentTarget.style.setProperty("--mx", "0px");
  event.currentTarget.style.setProperty("--my", "0px");
}

function HeroButton() {
  return (
    <div className="hero__action-shell">
      <a
        href="/contacto"
        className="hero__button"
        aria-label="Iniciar Proyecto con Grupo Castillo"
        onPointerMove={moveButton}
        onPointerLeave={resetButton}
      >
        <span className="hero__button-light" aria-hidden="true" />
        <span>Iniciar Proyecto</span>
      </a>
    </div>
  );
}

function createColors() {
  let wordColorCursor = 0;
  const nextWordColor = () => {
    const color = PALETTE_HEX[wordColorCursor % PALETTE_HEX.length];
    wordColorCursor += 1;
    return color;
  };
  return nextWordColor;
}

function renderLetters(text, nextWordColor, pushLetterRef, lineIndex) {
  const eyebrow = lineIndex === undefined;
  let color = nextWordColor();
  return text.split('').map((ch, i) => {
    const delay = eyebrow ? i * 0.012 : lineIndex * 0.12 + i * 0.018;
    const style = { '--delay': delay + 's' };
    if (ch === ' ') color = nextWordColor();
    else style.color = color;
    return (
      <span className={eyebrow ? 'hero__letter hero__letter--eyebrow' : 'hero__letter'}
        style={style} aria-hidden="true" key={i} ref={pushLetterRef}>
        {ch === ' ' ? '\u00a0' : ch}
      </span>
    );
  });
}

function renderLeadWords(text, nextWordColor) {
  const words = text.split(" ");
  const nodes = [];
  words.forEach((word, i) => {
    nodes.push(
      <span key={`lead-${i}`} style={{ color: nextWordColor() }}>
        {word}
      </span>
    );
    if (i < words.length - 1) nodes.push(" ");
  });
  return nodes;
}

function HeroContent({ letterEls, liquid }) {
  const nextWordColor = createColors();
  let letterRefCursor = 0;
  const pushLetterRef = (el) => {
    letterEls.current[letterRefCursor] = el;
    letterRefCursor += 1;
  };
  return (
    <div className="hero__content">
      <div className="hero__eyebrow">
        <span className="hero__eyebrow-text">{renderLetters(EYEBROW_TEXT, nextWordColor, pushLetterRef)}</span>
      </div>
      <h1 id="hero-title" className={`hero__title ${liquid ? "hero__title--live" : ""}`} aria-label="Ingeniería digital. Soberanía total.">
        {headline.map((line, lineIndex) => (
          <span className="hero__line" key={line}>
            {renderLetters(line, nextWordColor, pushLetterRef, lineIndex)}
          </span>
        ))}
      </h1>
      <p className="hero__lead">{renderLeadWords(LEAD_TEXT, nextWordColor)}</p>
      <HeroButton />
    </div>
  );
}

function useHeroMotion() {
  const sectionRef = useRef(null);
  const canvasRef = useRef(null);
  const letterEls = useRef([]);
  const pointerRef = useRef({ x: -1000, y: -1000, active: false });
  const entranceDoneRef = useRef(false);
  const [entered, setEntered] = useState(false);
  const [liquid, setLiquid] = useState(false);
  useEffect(() => mountBackground({
    sectionRef, canvasRef, pointerRef, entranceDoneRef, setEntered, setLiquid
  }), []);
  useEffect(() => mountLetters(sectionRef, letterEls, pointerRef, entranceDoneRef), []);
  return { sectionRef, canvasRef, letterEls, entered, liquid };
}

export default function HeroCelestial() {
  const { sectionRef, canvasRef, letterEls, entered, liquid } = useHeroMotion();
  return (
    <section ref={sectionRef} className={`hero ${entered ? "is-entered" : ""}`} aria-labelledby="hero-title">
      <canvas ref={canvasRef} className="hero__dust" aria-hidden="true" />
      <div className="hero__grain" aria-hidden="true" />
      <div className="hero__hex hero__hex--left" aria-hidden="true" />
      <div className="hero__hex hero__hex--right" aria-hidden="true" />
      <HeroContent letterEls={letterEls} liquid={liquid} />

            <style>{`
        @import url('https://fonts.googleapis.com/css2?family=Poppins:wght@400;500;600;700;800&display=swap');
        @property --angle {
          syntax: '<angle>';
          inherits: false;
          initial-value: 0deg;
        }
        .hero { --z-bg: 0; --z-geometry: 1; --z-content: 2; --cursor-x: 50%; --cursor-y: 50%; position: relative; isolation: isolate; min-height: 100svh; overflow: hidden; display: grid; place-items: center; padding: 7rem 1.25rem 5rem; color: #FFFFFF; background: #000000; font-family: "Google Sans", "Product Sans", "Poppins", ui-sans-serif, system-ui, sans-serif; clip-path: polygon(0 0, 100% 0, 100% 92%, 93% 100%, 7% 100%, 0 92%); }
        .hero::before { content: ""; position: absolute; inset: 0; z-index: var(--z-bg); background: radial-gradient(circle at var(--cursor-x) var(--cursor-y), rgba(255,255,255,.05), transparent 26rem), linear-gradient(120deg, transparent 35%, rgba(255,255,255,.02) 50%, transparent 65%); }
        .hero__dust, .hero__grain { position: absolute; inset: 0; width: 100%; height: 100%; pointer-events: none; }
        .hero__dust { z-index: var(--z-bg); opacity: .9; }
        .hero__grain { z-index: var(--z-geometry); opacity: .16; background-image: url("data:image/svg+xml,%3Csvg viewBox='0 0 180 180' xmlns='http://www.w3.org/2000/svg'%3E%3Cfilter id='n'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='.9' numOctaves='3' stitchTiles='stitch'/%3E%3C/filter%3E%3Crect width='100%25' height='100%25' filter='url(%23n)' opacity='.34'/%3E%3C/svg%3E"); mix-blend-mode: soft-light; }
        .hero__content { position: relative; z-index: var(--z-content); width: min(72rem, 100%); text-align: center; }
        .hero__eyebrow { display: flex; justify-content: center; align-items: center; margin-bottom: clamp(2rem, 6vw, 4.5rem); color: #FFFFFF; font-family: "Google Sans", "Product Sans", "Poppins", ui-sans-serif, system-ui, sans-serif; font-size: .72rem; font-weight: 600; letter-spacing: .18em; text-transform: uppercase; }
        .hero__eyebrow-text { display: inline; }
        .hero__title { margin: 0; font-size: clamp(2.9rem, 8.8vw, 8.4rem); font-weight: 800; line-height: .86; letter-spacing: -.075em; text-transform: uppercase; text-wrap: balance; }
        .hero__line { display: flex; justify-content: center; white-space: nowrap; }
        .hero__letter { display: inline-block; min-width: .18em; opacity: 0; color: #FFFFFF; transform: translateY(1.3em); transition: opacity .5s ease var(--delay), transform .55s cubic-bezier(.16,1,.3,1) var(--delay); }
        .hero__letter--eyebrow { min-width: .12em; }
        .hero.is-entered .hero__letter { opacity: 1; transform: translateY(0); }
        .hero__title--live .hero__letter { transition: none; will-change: transform; transform: translate(0,0) scale(1,1) skewX(0deg); }
        .hero.is-entered .hero__lead, .hero.is-entered .hero__action-shell { opacity: 1; transform: translateY(0); }
        .hero__lead { max-width: 44rem; margin: 2rem auto 0; color: #FFFFFF; font-size: clamp(1rem, 2vw, 1.25rem); line-height: 1.6; opacity: 0; transform: translateY(1.2rem); transition: opacity .5s ease .72s, transform .55s cubic-bezier(.16,1,.3,1) .72s; }
        .hero__action-shell { margin-top: clamp(2.5rem, 6vw, 4.5rem); opacity: 0; transform: translateY(1.6rem); transition: opacity .5s ease .92s, transform .6s cubic-bezier(.34,1.4,.64,1) .92s; }
        .hero__button { --mx: 0px; --my: 0px; --bx: 50%; --by: 50%; position: relative; isolation: isolate; display: inline-flex; align-items: center; justify-content: center; gap: .6rem; min-width: min(23rem, 88vw); padding: 1.35rem 2.25rem; overflow: visible; border: none; border-radius: 999px; color: #FFFFFF; background: transparent; font-family: "Google Sans", "Product Sans", "Poppins", ui-sans-serif, system-ui, sans-serif; font-size: .9rem; font-weight: 700; letter-spacing: .12em; text-transform: uppercase; text-decoration: none; transform: translate(var(--mx), var(--my)); transition: transform .22s cubic-bezier(.2,.8,.2,1); cursor: pointer; }
        .hero__button::before { content: ""; position: absolute; inset: -2px; z-index: 0; border-radius: 999px; padding: 2px; background: conic-gradient(from var(--angle), #346BF1, #9B72CB, #D96570, #F2A93B, #34A853, #346BF1); -webkit-mask: linear-gradient(#000 0 0) content-box, linear-gradient(#000 0 0); -webkit-mask-composite: xor; mask-composite: exclude; animation: hero-aura-spin 3.2s linear infinite; }
        .hero__button::after { content: ""; position: absolute; inset: -14px; z-index: -1; border-radius: 999px; background: conic-gradient(from var(--angle), rgba(52, 107, 241, .55), rgba(155,114,203,.55), rgba(217,101,112,.55), rgba(242,169,59,.55), rgba(52,168,83,.55), rgba(52, 107, 241, .55)); filter: blur(20px); opacity: .55; animation: hero-aura-spin 3.2s linear infinite; transition: opacity .3s ease, filter .3s ease; }
        .hero__button:hover::after { opacity: .9; filter: blur(24px); }
        .hero__button:focus-visible { outline: 3px dashed #FFFFFF; outline-offset: 6px; }
        .hero__button > span:not(.hero__button-light) { position: relative; z-index: 2; }
        .hero__button-light { position: absolute; z-index: 1; width: 7rem; height: 7rem; left: var(--bx); top: var(--by); border-radius: 50%; background: rgba(255,255,255,.35); filter: blur(24px); transform: translate(-50%,-50%); opacity: .4; pointer-events: none; }
        .hero__hex { position: absolute; z-index: var(--z-geometry); width: clamp(8rem, 18vw, 16rem); aspect-ratio: .866; border: 1px solid rgba(255,255,255,.12); background: linear-gradient(135deg, rgba(255,255,255,.03), transparent 56%); clip-path: polygon(25% 6.7%,75% 6.7%,100% 50%,75% 93.3%,25% 93.3%,0 50%); pointer-events: none; }
        .hero__hex--left { left: -5rem; top: 16%; transform: rotate(20deg); border-color: rgba(168,85,247,.55); background: linear-gradient(135deg, rgba(168,85,247,.08), transparent 56%); box-shadow: 0 0 44px rgba(168,85,247,.22); }
        .hero__hex--right { right: -4rem; bottom: 12%; transform: rotate(-16deg); border-color: rgba(52, 107, 241, .55); background: linear-gradient(135deg, rgba(52, 107, 241, .08), transparent 56%); box-shadow: 0 0 44px rgba(52, 107, 241, .22); }
        @keyframes hero-aura-spin { to { --angle: 360deg; } }
        @media (max-width: 640px) { .hero { min-height: 92svh; padding-inline: 1rem; clip-path: polygon(0 0, 100% 0, 100% 95%, 92% 100%, 8% 100%, 0 95%); } .hero__title { font-size: clamp(2.4rem, 13vw, 4.6rem); line-height: .92; } .hero__eyebrow { font-size: .6rem; letter-spacing: .12em; } .hero__lead { max-width: 30rem; } }
        @media (prefers-reduced-motion: reduce) { .hero *, .hero *::before, .hero *::after { animation: none !important; scroll-behavior: auto !important; transition-duration: .12s !important; } .hero__letter, .hero__lead, .hero__action-shell { opacity: 1 !important; transform: none !important; } .hero__button { transform: none !important; } .hero__button::before, .hero__button::after { animation: none !important; } }
        @media (max-width: 640px) { .hero__letter { transition-duration: .42s, .46s; } }
      `}</style>
    </section>
  );
}
