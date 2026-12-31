// Coco, outside and inside: one line you can drag. When you reach her and the page stands still, it goes through her once by itself.
(() => {
  const box = document.querySelector('.xray');
  if (!box) return;
  const knob = box.querySelector('input'), calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
  let held = false, touched = false, run = 0, finger = null;
  const set = v => { v = Math.max(0, Math.min(100, v)); box.style.setProperty('--cut', v + '%'); knob.value = v; };
  const at = e => { const r = box.getBoundingClientRect(); return (e.clientX - r.left) / r.width * 100; };
  const glide = (to, ms, then) => { cancelAnimationFrame(run); const from = +knob.value, t0 = performance.now(); const step = t => { const k = Math.max(0, Math.min(1, (t - t0) / ms)), e = k * k * (3 - 2 * k); set(from + (to - from) * e); if (k < 1) run = requestAnimationFrame(step); else then?.(); }; run = requestAnimationFrame(step); };
  const grab = e => { held = touched = true; try { box.setPointerCapture(e.pointerId); } catch {} glide(at(e), 160); };
  // a finger on her may only want to scroll the page: it counts once it moves sideways, or taps
  box.addEventListener('pointerdown', e => { if (e.button) return; if (e.pointerType === 'touch') finger = e.clientX; else grab(e); });
  box.addEventListener('pointermove', e => { if (finger !== null && Math.abs(e.clientX - finger) > 6) { finger = null; grab(e); } else if (held) { cancelAnimationFrame(run); set(at(e)); } });
  box.addEventListener('pointerup', e => { if (finger !== null) grab(e); finger = null; held = false; });
  box.addEventListener('pointercancel', () => { finger = null; held = false; });
  knob.addEventListener('input', () => { touched = true; cancelAnimationFrame(run); set(+knob.value); });
  if (calm) return;
  set(100);
  let here = 0, still = performance.now(); // since when most of her is on the screen, and since when nobody scrolls
  addEventListener('scroll', () => { still = performance.now(); }, { passive: true });
  const eye = new IntersectionObserver(([e]) => { const most = Math.min(1, innerHeight / e.boundingClientRect.height) * .8, was = here; here = e.intersectionRatio >= most ? here || performance.now() : 0; if (here && !was) wait(); }, { threshold: Array.from({ length: 41 }, (_, i) => i / 40) });
  const wait = () => {
    if (touched) return eye.disconnect();
    if (!here) return;
    const t = performance.now();
    if (t - still < 250 && t - here < 1000) return requestAnimationFrame(wait);
    eye.disconnect(); glide(3, 2800, () => setTimeout(() => touched || glide(48, 1500), 250));
  };
  eye.observe(box);
})();
