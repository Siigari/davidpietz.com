// The clip only loads and plays while you can see it, and never for people who asked for calm or to save data.
(() => {
  const v = document.querySelector('.film video'); if (!v || matchMedia('(prefers-reduced-motion:reduce)').matches || navigator.connection?.saveData) return;
  new IntersectionObserver(([e]) => { if (e.isIntersecting) { if (!v.src) v.src = v.dataset.src; v.play().catch(() => {}); } else v.pause(); }, { threshold: .15 }).observe(v);
})();
