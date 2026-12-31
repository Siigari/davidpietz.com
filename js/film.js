// Clips only load and play while you can see them, and never for people who asked for calm or to save data.
(() => {
  const all = document.querySelectorAll('video[data-src]');
  if (!all.length || matchMedia('(prefers-reduced-motion:reduce)').matches || navigator.connection?.saveData) return;
  const eye = new IntersectionObserver(seen => { for (const { target: v, isIntersecting } of seen) { if (isIntersecting) { if (!v.src) v.src = v.dataset.src; v.play().catch(() => {}); } else v.pause(); } }, { threshold: .15 });
  for (const v of all) eye.observe(v);
})();
