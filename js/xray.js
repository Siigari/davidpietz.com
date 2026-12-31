// Coco, outside and inside: one line you can drag. The first time you see her, it slides across once by itself.
(() => {
  const box = document.querySelector('.xray');
  if (!box) return;
  const knob = box.querySelector('input'), calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
  let held = false, touched = false, run = 0;
  const set = v => { v = Math.max(0, Math.min(100, v)); box.style.setProperty('--cut', v + '%'); knob.value = v; };
  const at = e => { const r = box.getBoundingClientRect(); return (e.clientX - r.left) / r.width * 100; };
  const glide = (to, ms, then) => { cancelAnimationFrame(run); const from = +knob.value, t0 = performance.now(); const step = t => { const k = Math.min(1, (t - t0) / ms), e = k * k * (3 - 2 * k); set(from + (to - from) * e); if (k < 1) run = requestAnimationFrame(step); else then?.(); }; run = requestAnimationFrame(step); };
  box.addEventListener('pointerdown', e => { if (e.button) return; held = touched = true; try { box.setPointerCapture(e.pointerId); } catch {} glide(at(e), 160); });
  box.addEventListener('pointermove', e => { if (held) { cancelAnimationFrame(run); set(at(e)); } });
  for (const end of ['pointerup', 'pointercancel']) box.addEventListener(end, () => { held = false; });
  knob.addEventListener('input', () => { touched = true; cancelAnimationFrame(run); set(+knob.value); });
  if (calm) return;
  set(100);
  new IntersectionObserver(([e], me) => { if (!e.isIntersecting) return; me.disconnect(); if (!touched) setTimeout(() => touched || glide(14, 1700, () => touched || glide(48, 1100)), 350); }, { threshold: .55 }).observe(box);
})();
