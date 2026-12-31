// Coco, taken apart: css/apart.css moves her. This shows the names of a part first, while it still sits on her, and raises the periscope.
(() => {
  const tower = document.querySelector('.tower');
  if (!tower) return;
  document.documentElement.classList.add('js');
  const list = s => s.split(',').map(Number), edge = tower.dataset.edge.split(';').map(list), num = (el, v) => +el.style.getPropertyValue(v);
  const still = matchMedia('(prefers-reduced-motion: reduce)'), narrow = matchMedia('(max-width: 1100px), (max-aspect-ratio: 5/4)');
  const names = [...tower.querySelectorAll('.s')].map(box => ({ box, k: +box.dataset.k, late: +(box.dataset.late || 0), el: box.querySelector('.row, .call') }));
  const parts = [...tower.querySelectorAll('.w:not(.tall):not(.risen)')].map(box => ({ box, k: num(box, '--k'), low: num(box, '--a') + num(box, '--h'), x: num(box.firstElementChild, '--x'), w: num(box.firstElementChild, '--w') }));
  let D, u = 1, g = 0, stop = 0, asked = 0;
  const loose = (d, k) => d * u + k * g; // she has come down this far when a part comes loose
  function measure() { // one millimeter, the gap between rows, and where in the window she stands: all read from the style
    const first = tower.querySelector('.w > img'), wide = !narrow.matches, far = wide ? '--dw' : '--dn', mid = tower.getBoundingClientRect().left + tower.clientWidth / 2;
    D = list(wide ? tower.dataset.d : tower.dataset.n);
    u = first.getBoundingClientRect().width / num(first, '--w');
    g = parseFloat(getComputedStyle(tower).getPropertyValue('--g'));
    stop = parseFloat(getComputedStyle(first).top) - parseFloat(getComputedStyle(first.parentElement).paddingTop);
    for (const q of names) {
      const y = num(q.box, wide ? '--y' : '--top');
      if (wide && q.el.matches('.row')) for (let e = 0; ;) { // beside her, clear of whatever is still standing there
        const top = y - q.el.firstElementChild.offsetHeight / 2 / u, low = top + (e ? q.el.offsetHeight / u : 40), bin = v => Math.max(0, Math.floor(v / 10 + 1));
        const out = Math.max(...edge[q.k].slice(bin(top), bin(low) + 1)), next = out > 150 ? 203 : out;
        if (next <= e) break;
        q.el.style.setProperty('--e', e = next);
      }
      const r = q.el.getBoundingClientRect(), text = q.el.querySelector('span')?.getBoundingClientRect() ?? r, up = y * u - q.box.firstElementChild.getBoundingClientRect().top, x = mid + num(q.el, '--x') * u * (q.el.matches('.l') ? -1 : 1);
      q.loose = loose(num(q.box, far), q.k);
      q.is = [{ l: text.left, r: text.right, t: text.top + up, b: text.bottom + up }]; // the words, and the line to the part
      if (wide) q.is.push({ l: Math.min(x, text.right), r: Math.max(x, text.left), t: y * u - 6, b: y * u + 6 });
    }
    const old = parts.map(n => ({ k: n.k, l: mid + n.x * u, r: mid + (n.x + n.w) * u, b: loose(num(n.box, far), n.k) + n.low * u }));
    D.forEach((d, k) => { // the names of a part come up a little before it comes loose, but never on top of the part or the names before it
      let at = k ? loose(d, k) - 250 : -80;
      const clear = (a, l, r, b) => { if (l < a.r + 4 && r > a.l - 4) at = Math.max(at, b - a.t + 12); };
      for (const q of names) if (q.k === k) for (const a of q.is) {
        for (const n of names) if (n.k < k) for (const b of n.is) clear(a, b.l, b.r, n.loose + b.b);
        for (const n of old) if (n.k < k) clear(a, n.l, n.r, n.b);
      }
      for (const q of names) if (q.k === k) q.on = q.late ? q.loose + q.late * u : at; // a late one points at something that is still hidden inside her
    });
  }
  function look() {
    asked = 0;
    const gone = stop - tower.getBoundingClientRect().top; // how far she has come down
    for (const { box, on } of names) box.classList.toggle('on', gone >= on);
    tower.classList.toggle('up', still.matches || gone >= loose(D[6], 6) + 50);
  }
  const ask = () => { asked ||= requestAnimationFrame(look); };
  const again = () => { measure(); look(); };
  addEventListener('scroll', ask, { passive: true });
  addEventListener('resize', again);
  document.fonts?.ready.then(again);
  again();
})();
