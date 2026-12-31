// Coco, taken apart: css/apart.css moves her. This only lets a name appear once she has moved on, and raises the periscope.
(() => {
  const tower = document.querySelector('.tower');
  if (!tower) return;
  document.documentElement.classList.add('js');
  const D = tower.dataset.d.split(',').map(Number), rest = tower.dataset.rest.split(',').map(Number), side = tower.dataset.side.split(',').map(Number);
  const words = [...tower.querySelectorAll('.row, .call')].map(el => ({ el, k: +el.dataset.k }));
  const still = matchMedia('(prefers-reduced-motion: reduce)'), narrow = matchMedia('(max-width: 980px), (max-aspect-ratio: 1/1)');
  let u = 1, g = 0, stop = 0, asked = 0;
  function measure() { // one millimeter, the gap between rows, and where in the window she stands: all read from the style
    const first = tower.querySelector('.w > img'), w = +first.style.getPropertyValue('--w');
    u = first.getBoundingClientRect().width / w;
    g = parseFloat(getComputedStyle(tower).getPropertyValue('--g'));
    const layer = tower.querySelector('.w > img:not([style*="--x:-222"])');
    stop = parseFloat(getComputedStyle(layer).top) - parseFloat(getComputedStyle(layer.parentElement).paddingTop);
    const top = tower.getBoundingClientRect().top;
    for (const q of words) { const r = q.el.getBoundingClientRect(); q.low = r.bottom - top; }
  }
  function look() {
    asked = 0;
    const gone = stop - tower.getBoundingClientRect().top; // how far she has come down
    for (const { el, k, low } of words) {
      const left = gone >= D[k] * u + k * g - 2;
      const free = gone + (narrow.matches || k === 11 ? rest[k] : side[k]) * u >= low + 2; // the rest of her isn't in front of it any more
      el.classList.toggle('on', still.matches || (left && (free || k === 11)));
    }
    tower.classList.toggle('up', still.matches || gone >= D[6] * u + 6 * g + 50);
  }
  const ask = () => { asked ||= requestAnimationFrame(look); };
  const again = () => { measure(); look(); };
  addEventListener('scroll', ask, { passive: true });
  addEventListener('resize', again);
  document.fonts?.ready.then(again);
  tower.addEventListener('load', again, true);
  again();
})();
