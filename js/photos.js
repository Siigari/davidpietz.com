// Click a photo to see it big. Arrow keys, a swipe or the buttons go on; Escape closes.
(() => {
  const lb = document.getElementById('lb'), all = [...document.querySelectorAll('.wall a')]; if (!lb || !all.length) return;
  const im = lb.querySelector('img'), cap = lb.querySelector('p span'); let i = 0, x0 = null;
  const show = (n) => { i = (n + all.length) % all.length; const a = all[i]; im.src = a.href; im.alt = a.querySelector('img').alt; cap.textContent = a.querySelector('span').textContent + ' · ' + a.dataset.when; for (const d of [1, -1]) new Image().src = all[(i + d + all.length) % all.length].href; };
  all.forEach((a, n) => a.addEventListener('click', (e) => { if (e.ctrlKey || e.metaKey || e.shiftKey) return; e.preventDefault(); show(n); lb.showModal(); }));
  lb.addEventListener('click', (e) => { const d = e.target.dataset.d; if (d === '0' || e.target === lb) lb.close(); else if (d) show(i + +d); });
  lb.addEventListener('keydown', (e) => { if (e.key === 'ArrowRight') show(i + 1); if (e.key === 'ArrowLeft') show(i - 1); });
  lb.addEventListener('touchstart', (e) => { x0 = e.touches[0].clientX; }, { passive: true }); lb.addEventListener('touchend', (e) => { const d = e.changedTouches[0].clientX - x0; if (Math.abs(d) > 50) show(i + (d < 0 ? 1 : -1)); });
  lb.addEventListener('close', () => { im.removeAttribute('src'); all[i].focus({ preventScroll: false }); });
})();
