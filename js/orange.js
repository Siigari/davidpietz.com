// One object, two lives. 16,384 blocks (4 to the 7th) sit on a sphere and make an orange. Scroll, and the same blocks
// go where the proof puts them: cut all three sizes in half, keep four of the eight corners, repeat.
(() => {
  const cv = document.getElementById('orange'), stage = document.getElementById('stage'); if (!cv || !stage) return;
  const still = matchMedia('(prefers-reduced-motion:reduce)').matches, stack = matchMedia('(max-width: 820px), (max-aspect-ratio: 1/1)'), gl = cv.getContext('webgl2', { antialias: true, alpha: true, premultipliedAlpha: true });
  if (!gl) return;
  const L = Math.min(innerWidth, innerHeight) < 600 ? 6 : 7, N = 4 ** L, SM = L === 7 ? 2048 : 1024;

  // where every block lives in each of its two lives
  const rnd = ((s) => () => (s = Math.imul(s ^ (s >>> 15), 1 | s) + 0x6D2B79F5 | 0, ((s ^ (s >>> 14)) >>> 0) / 4294967296))(7);
  const A = new Float32Array(N * 3), B = new Float32Array(N * 3), D = new Float32Array(N), C4 = [[-1, -1, -1], [-1, 1, 1], [1, -1, 1], [1, 1, -1]];
  const ga = Math.PI * (3 - Math.sqrt(5));
  for (let i = 0; i < N; i++) {
    const y = 1 - 2 * (i + .5) / N, r = Math.sqrt(1 - y * y), a = i * ga; A[i * 3] = Math.cos(a) * r; A[i * 3 + 1] = y; A[i * 3 + 2] = Math.sin(a) * r;
    let x = 0, Y = 0, z = 0, h = .5, k = i, m = 1; for (let l = 0; l < L; l++) { const c = C4[k & 3]; x += c[0] * h; Y += c[1] * h; z += c[2] * h; h *= .5; k >>= 2; }
    B[i * 3] = x; B[i * 3 + 1] = Y; B[i * 3 + 2] = z;
  }
  // stand the pyramid on its base: the corner (-1,1,1) goes to the top
  const up = [-1, 1, 1].map((v) => v / Math.sqrt(3)), sx = [1, 0, 1].map((v) => v / Math.SQRT2), fz = [sx[1] * up[2] - sx[2] * up[1], sx[2] * up[0] - sx[0] * up[2], sx[0] * up[1] - sx[1] * up[0]];
  const R = [sx, up, fz], rot = (v) => R.map((q) => q[0] * v[0] + q[1] * v[1] + q[2] * v[2]);
  // neighbours on the peel stay neighbours in the pyramid: split both sets in half again and again, along the same direction
  const ia = Uint32Array.from({ length: N }, (_, i) => i), ib = Uint32Array.from(ia), BR = new Float32Array(N * 3); for (let i = 0; i < N; i++) BR.set(rot([B[i * 3], B[i * 3 + 1], B[i * 3 + 2]]), i * 3);
  (function go(a, b, ax) { if (b - a < 2) return; ia.subarray(a, b).sort((p, q) => A[p * 3 + ax] - A[q * 3 + ax]); ib.subarray(a, b).sort((p, q) => BR[p * 3 + ax] - BR[q * 3 + ax]); const m = (a + b) >> 1; go(a, m, (ax + 1) % 3); go(m, b, (ax + 1) % 3); })(0, N, 1);
  const inst = new Float32Array(N * 9); for (let i = 0; i < N; i++) { const a = ia[i] * 3, b = ib[i] * 3; inst.set([A[a], A[a + 1], A[a + 2], BR[b], BR[b + 1], BR[b + 2], ib[i], rnd(), rnd()], i * 9); }

  const VS = `#version 300 es
  precision highp float; layout(location=0) in vec3 p; layout(location=1) in vec3 n; layout(location=2) in vec3 a; layout(location=3) in vec3 b; layout(location=4) in vec3 k;
  uniform mat4 VP; uniform mat4 LP; uniform mat3 G; uniform mat3 RB; uniform float e, open, T; uniform vec3 ro, rd; uniform float touch;
  out vec3 vn, vs, vw, vl; out vec4 vk; const float S = ${(Math.sqrt(4 * Math.PI / N) * .56).toFixed(6)}, H = ${(.5 ** L).toFixed(8)};
  void main(){
    float t = clamp((e * 1.5 - k.y * .5), 0., 1.); t = t * t * (3. - 2. * t);
    vec3 up = abs(a.y) > .99 ? vec3(1,0,0) : vec3(0,1,0), x = normalize(cross(up, a)), z = cross(x, a);
    // the little star where the stem was
    float th = acos(clamp(a.y, -1., 1.)), an = atan(a.z, a.x), star = th < .034 ? .3 : step(th, .1 * (1. + .42 * cos(an * 5.)));
    float dent = -.075 * exp(-th * th * 26.), pore = (k.z > .9 ? -.010 : 0.) + (k.y - .5) * .012;
    vec3 ca = a * (1. + dent + pore + star * .03) * vec3(1.02, .965, 1.02) * .98;
    vec3 cb = b * .68 - vec3(0., .385, 0.);
    float fly = sin(3.14159 * t); vec3 c = mix(ca, cb, t);
    float spin = fly * (1.1 + k.y * .8); float cs = cos(spin), sn = sin(spin); c.xz = mat2(cs, -sn, sn, cs) * c.xz;
    c += normalize(a + (k.yzy - .5) * .9) * (fly * (.22 + .8 * k.z * k.z) + open * (.05 + .55 * k.z * k.z));
    vec3 w = G * c; float d = length(cross(rd, w - ro)); float push = exp(-d * d * 26.) * touch; w += G * normalize(mix(a, c + 1e-4, t)) * push * (.05 + .2 * k.z) * mix(1., .55, t);
    float s = mix(S * 1.12, H * .68, t); vec3 q = p * vec3(s, mix(s * 2.2, s, t), s);
    mat3 MA = mat3(x, a, z); vec3 qa = MA * q, qb = RB * (p * s); vec3 v = mix(qa, qb, t), nn = normalize(mix(MA * n, RB * n, t));
    w += G * v; vn = G * nn; vs = G * a; vw = w; vk = vec4(t, star, k.y, k.z);
    vec4 l = LP * vec4(w, 1.); vl = l.xyz * .5 + .5; gl_Position = VP * vec4(w, 1.);
  }`;
  const FS = `#version 300 es
  precision highp float; precision highp sampler2DShadow; in vec3 vn, vs, vw, vl; in vec4 vk; uniform sampler2DShadow sh; uniform vec3 eye, Lk; uniform float night; out vec4 o;
  vec3 hex(float r, float g, float b){ return pow(vec3(r, g, b) / 255., vec3(2.2)); }
  float shade(vec3 p, float nl){ float s = 0., b = .0022 + .004 * (1. - nl); for (int x = -1; x < 2; x++) for (int y = -1; y < 2; y++) s += texture(sh, vec3(p.xy + vec2(x, y) * ${(1.35 / SM).toFixed(7)}, p.z - b)); return s / 9.; }
  void main(){
    float t = vk.x; vec3 fn = normalize(vn), sn = normalize(vs), V = normalize(eye - vw);
    float top = smoothstep(.55, .95, dot(fn, sn)); vec3 nA = normalize(mix(fn, sn, .55 + .37 * top)), nm = normalize(mix(nA, fn, t));
    float nl = dot(nm, Lk), s = shade(vl, max(dot(fn, Lk), 0.)); float dif = clamp((nl + .28) / 1.28, 0., 1.) * mix(1., mix(.3, 1., s), mix(.55, 1., t));
    vec3 Hh = normalize(Lk + V); float nh = max(dot(nm, Hh), 0.), fr = pow(1. - max(dot(nm, V), 0.), 3.);
    // the peel: crimson in the shade, orange in the light, never grey
    vec3 sha = hex(122., 6., 22.), mid = hex(250., 84., 4.), lit = hex(255., 158., 40.); vec3 cA = mix(sha, mid, smoothstep(0., .5, dif)); cA = mix(cA, lit, smoothstep(.46, 1., dif)); cA *= 1. - .16 * step(.9, vk.w) + (vk.z - .5) * .1;
    cA += hex(255., 226., 186.) * (pow(nh, 52.) * .62 + pow(nh, 9.) * .15) * (.35 + .65 * s); cA += hex(255., 70., 10.) * fr * .55;
    vec3 leaf = mix(hex(24., 34., 10.), hex(108., 122., 44.), dif) * (.85 + vk.z * .3); leaf = mix(leaf, hex(214., 190., 120.) * (.4 + .6 * dif), step(.1, vk.y) * step(vk.y, .5)); cA = mix(cA, leaf, step(.1, vk.y));
    // the pyramid: blood orange at the foot, gold at the tip
    float h = clamp((vw.y + .77) / 1.54, 0., 1.); vec3 base = mix(hex(206., 8., 36.), hex(255., 92., 0.), smoothstep(-.05, .46, h)); base = mix(base, hex(255., 190., 74.), smoothstep(.42, 1., h));
    vec3 cB = base * (.075 + 1.35 * clamp(nl, 0., 1.) * s) + base * hex(255., 60., 90.) * .55 * clamp(dot(fn, normalize(vec3(.8, -.25, .35))), 0., 1.) + mix(base, hex(255., 220., 170.), .35) * pow(nh, 24.) * .3 * s;
    vec3 c = mix(cA, cB, t); o = vec4(pow(c, vec3(1. / 2.2)), 1.);
  }`;
  const QV = `#version 300 es
  in vec2 p; out vec2 u; void main(){ u = p; gl_Position = vec4(p, .9999, 1.); }`;
  // the soft shadow the orange throws on the wall and on the letters behind it
  const QF = `#version 300 es
  precision highp float; in vec2 u; uniform vec4 disc; uniform float asp, a; out vec4 o; void main(){ vec2 d = (u - disc.xy) * vec2(asp, 1.); d.y *= 1.04; float q = length(d) / disc.z; float s = 1. - smoothstep(.62, 1.5, q); s = s * s * a; o = vec4(vec3(.42, .02, .05) * s, s); }`;
  const mk = (v, f) => { const P = gl.createProgram(); for (const [t, s] of [[gl.VERTEX_SHADER, v], [gl.FRAGMENT_SHADER, f]]) { const x = gl.createShader(t); gl.shaderSource(x, s); gl.compileShader(x); if (!gl.getShaderParameter(x, gl.COMPILE_STATUS)) throw Error(gl.getShaderInfoLog(x)); gl.attachShader(P, x); } gl.linkProgram(P); if (!gl.getProgramParameter(P, gl.LINK_STATUS)) throw Error(gl.getProgramInfoLog(P)); const u = {}; for (let i = 0; i < gl.getProgramParameter(P, gl.ACTIVE_UNIFORMS); i++) { const n = gl.getActiveUniform(P, i).name; u[n] = gl.getUniformLocation(P, n); } return { P, u }; };
  let main, dep, quad; try { main = mk(VS, FS); dep = mk(VS, `#version 300 es\nprecision mediump float; void main(){}`); quad = mk(QV, QF); } catch (x) { console.error(x); return; }

  const cube = []; for (const [n, u, v] of [[[1, 0, 0], [0, 1, 0], [0, 0, 1]], [[-1, 0, 0], [0, 0, 1], [0, 1, 0]], [[0, 1, 0], [0, 0, 1], [1, 0, 0]], [[0, -1, 0], [1, 0, 0], [0, 0, 1]], [[0, 0, 1], [1, 0, 0], [0, 1, 0]], [[0, 0, -1], [0, 1, 0], [1, 0, 0]]]) for (const [a, b] of [[-1, -1], [1, -1], [1, 1], [-1, -1], [1, 1], [-1, 1]]) cube.push(...n.map((x, i) => x + u[i] * a + v[i] * b), ...n);
  const vao = gl.createVertexArray(); gl.bindVertexArray(vao); const buf = (d) => { gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, d, gl.STATIC_DRAW); };
  buf(new Float32Array(cube)); for (const [i, o] of [[0, 0], [1, 12]]) { gl.enableVertexAttribArray(i); gl.vertexAttribPointer(i, 3, gl.FLOAT, false, 24, o); }
  buf(inst); for (const [i, o] of [[2, 0], [3, 12], [4, 24]]) { gl.enableVertexAttribArray(i); gl.vertexAttribPointer(i, 3, gl.FLOAT, false, 36, o); gl.vertexAttribDivisor(i, 1); }
  const qvao = gl.createVertexArray(); gl.bindVertexArray(qvao); buf(new Float32Array([-1, -1, 3, -1, -1, 3])); const ql = gl.getAttribLocation(quad.P, 'p'); gl.enableVertexAttribArray(ql); gl.vertexAttribPointer(ql, 2, gl.FLOAT, false, 0, 0);
  const st = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, st); gl.texStorage2D(gl.TEXTURE_2D, 1, gl.DEPTH_COMPONENT24, SM, SM); for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE], [gl.TEXTURE_COMPARE_MODE, gl.COMPARE_REF_TO_TEXTURE], [gl.TEXTURE_COMPARE_FUNC, gl.LEQUAL]]) gl.texParameteri(gl.TEXTURE_2D, k, v);
  const fb = gl.createFramebuffer(); gl.bindFramebuffer(gl.FRAMEBUFFER, fb); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.TEXTURE_2D, st, 0); gl.drawBuffers([gl.NONE]); gl.bindFramebuffer(gl.FRAMEBUFFER, null);

  const nrm = (v) => { const l = Math.hypot(...v); return v.map((x) => x / l); }, dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
  const mul = (a, b) => { const o = new Float32Array(16); for (let c = 0; c < 4; c++) for (let r = 0; r < 4; r++) o[c * 4 + r] = a[r] * b[c * 4] + a[4 + r] * b[c * 4 + 1] + a[8 + r] * b[c * 4 + 2] + a[12 + r] * b[c * 4 + 3]; return o; };
  const look = (e, t, u) => { const z = nrm(e.map((v, i) => v - t[i])), x = nrm(cross(u, z)), y = cross(z, x); return new Float32Array([x[0], y[0], z[0], 0, x[1], y[1], z[1], 0, x[2], y[2], z[2], 0, -dot(x, e), -dot(y, e), -dot(z, e), 1]); };
  const Lk = nrm([-.52, .72, .62]), or = 1.95, LP = mul(new Float32Array([1 / or, 0, 0, 0, 0, 1 / or, 0, 0, 0, 0, -1 / 4, 0, 0, 0, -1.0, 1]), look(Lk.map((v) => v * 4), [0, 0, 0], [0, 1, 0]));
  const RB = new Float32Array([R[0][0], R[1][0], R[2][0], R[0][1], R[1][1], R[2][1], R[0][2], R[1][2], R[2][2]]);

  let W = 0, H = 0, ry = .55, vis = true, last = 0, touch = 0, want = 0, mx = 0, my = 0, px = 0, py = 0, drag = null, tilt = 0, cur = null, sharp = 1, slow = 0, frames = 0, busy = 0;
  const size = () => { const d = Math.min(2, devicePixelRatio || 1) * sharp; W = cv.clientWidth; H = cv.clientHeight; const w = Math.round(W * d), h = Math.round(H * d); if (cv.width !== w || cv.height !== h) { cv.width = w; cv.height = h; } };
  const cl = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v)), ss = (a, b, v) => { v = cl((v - a) / (b - a)); return v * v * (3 - 2 * v); }, mix = (a, b, t) => a + (b - a) * t;
  // the page says where the orange and the pyramid sit: two empty boxes in the layout
  const box = (id) => { const e = document.getElementById(id), r = e.getBoundingClientRect(), s = cv.getBoundingClientRect(); return { x: r.left - s.left + r.width / 2, y: r.top - s.top + r.height / 2, r: Math.min(r.width, r.height) / 2 }; };
  // scrolling decides everything: the orange waits on the cover, moves over to the question and comes loose, then flies to where the pyramid stands
  function pose() {
    const b0 = box('sit-orange'), bq = box('sit-ask'), b1 = box('sit-pyramid'), q = bq.y / H, c = b1.y / H, tall = stack.matches, k1 = tall ? +(b0.y < -b0.r * 1.3) : ss(1.38, .66, q), k2 = ss(1.25, .62, c), hold = { x: bq.x, y: tall ? bq.y : Math.max(bq.y, H * .5), r: bq.r }, p = {};
    for (const i of ['x', 'y', 'r']) p[i] = mix(mix(b0[i], hold[i], k1), b1[i], k2);
    p.e = still ? (c < 1 ? 1 : 0) : ss(1.25, .56, c); p.open = still ? 0 : ss(1.02, .5, q) * (1 - ss(1.3, 1, c)) * .6; p.night = ss(1.22, .86, c); return p;
  }
  function draw(now) {
    const dt = Math.min(50, now - last), p = pose(); last = now; stage.style.setProperty('--night-k', p.night.toFixed(3));
    touch += (want - touch) * Math.min(1, dt * .006); px += (mx - px) * Math.min(1, dt * .008); py += (my - py) * Math.min(1, dt * .008); if (!still && !drag) ry += dt * mix(.00013, .0002, p.e); render(p);
  }
  function render(p) {
    const { x: cx, y: cy, r: rad, e, open, night } = p, m = ss(.15, .85, e);
    // camera: far away and long, like a portrait lens; the picture is moved with an off-centre window, so nothing bends at the edges
    const dist = 7.2, k = rad * 2 / H / 2, half = 1 / (k * 2), asp = W / H, hh = half / 1; const nr = .1, fr = 40, sc = nr / dist, top = hh * sc, ox = (cx / W * 2 - 1) * hh * asp, oy = (1 - cy / H * 2) * hh, l = (-hh * asp - ox) * sc, rr = (hh * asp - ox) * sc, b = -top - oy * sc, t = top - oy * sc;
    const P = new Float32Array([2 * nr / (rr - l), 0, 0, 0, 0, 2 * nr / (t - b), 0, 0, (rr + l) / (rr - l), (t + b) / (t - b), -(fr + nr) / (fr - nr), -1, 0, 0, -2 * fr * nr / (fr - nr), 0]), eye = [0, 0, dist], VP = mul(P, look(eye, [0, 0, 0], [0, 1, 0]));
    const a = ry + (px - .5) * .3 * (still ? 0 : 1), x = mix(.66, .2, m) + tilt + (py - .5) * .12 * (still ? 0 : 1), z = mix(-.46, 0, m), ca = Math.cos(a), sa = Math.sin(a), cxx = Math.cos(x), sxx = Math.sin(x), cz = Math.cos(z), sz = Math.sin(z);
    const Ry = [[ca, 0, sa], [0, 1, 0], [-sa, 0, ca]], Rx = [[1, 0, 0], [0, cxx, -sxx], [0, sxx, cxx]], Rz = [[cz, -sz, 0], [sz, cz, 0], [0, 0, 1]], mm = (p, q) => p.map((r) => [0, 1, 2].map((j) => r[0] * q[0][j] + r[1] * q[1][j] + r[2] * q[2][j])), g = mm(Rz, mm(Rx, Ry)), G = new Float32Array([g[0][0], g[1][0], g[2][0], g[0][1], g[1][1], g[2][1], g[0][2], g[1][2], g[2][2]]);
    const wx = (px * W - cx) / rad, wy = -(py * H - cy) / rad, rd = nrm([wx, wy, -dist]);
    const set = (p) => { gl.useProgram(p.P); const u = p.u; gl.uniformMatrix4fv(u.VP, false, p === dep ? LP : VP); if (u.LP) gl.uniformMatrix4fv(u.LP, false, LP); gl.uniformMatrix3fv(u.G, false, G); gl.uniformMatrix3fv(u.RB, false, RB); gl.uniform1f(u.e, e); gl.uniform1f(u.open, open); gl.uniform3fv(u.ro, eye); gl.uniform3fv(u.rd, rd); gl.uniform1f(u.touch, touch); };
    gl.enable(gl.DEPTH_TEST); gl.enable(gl.CULL_FACE); gl.disable(gl.BLEND); gl.bindVertexArray(vao);
    gl.bindFramebuffer(gl.FRAMEBUFFER, fb); gl.viewport(0, 0, SM, SM); gl.clear(gl.DEPTH_BUFFER_BIT); gl.enable(gl.POLYGON_OFFSET_FILL); gl.polygonOffset(1.5, 2); set(dep); gl.drawArraysInstanced(gl.TRIANGLES, 0, 36, N); gl.disable(gl.POLYGON_OFFSET_FILL);
    gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.viewport(0, 0, cv.width, cv.height); gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
    const sa0 = (1 - ss(.0, .5, e)) * (1 - night) * (1 - open * .8); if (sa0 > .01) { gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA); gl.depthMask(false); gl.useProgram(quad.P); gl.bindVertexArray(qvao); gl.uniform4f(quad.u.disc, (cx + rad * .3) / W * 2 - 1, 1 - (cy + rad * .42) / H * 2, rad / H * 2, 0); gl.uniform1f(quad.u.asp, W / H); gl.uniform1f(quad.u.a, .8 * sa0); gl.drawArrays(gl.TRIANGLES, 0, 3); gl.depthMask(true); gl.disable(gl.BLEND); gl.bindVertexArray(vao); }
    set(main); gl.uniform3fv(main.u.eye, eye); gl.uniform3fv(main.u.Lk, Lk); if (main.u.night) gl.uniform1f(main.u.night, night); gl.uniform1i(main.u.sh, 0); gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, st); gl.drawArraysInstanced(gl.TRIANGLES, 0, 36, N); cur = p;
  }
  // easy on the machine: nothing runs when it is out of sight, 60 pictures a second at rest and 30 when nobody moves (also on a 240 Hz screen), fewer pixels on a slow one
  let on = false, drawn = 0; const loop = (t) => { if (!vis || document.hidden) { on = false; return; } requestAnimationFrame(loop); const gap = t - last, calm = t - busy, need = calm < 500 ? 7 : calm < 12000 ? 15 : 31; if (gap < need) return; if (need < 31) { if (gap > 26 && gap < 200) slow++; if (++frames === 60) { if (slow > 40 && sharp > .5) { sharp *= .72; size(); } frames = slow = 0; } } drawn++; draw(t); };
  const go = () => { if (still) { requestAnimationFrame(draw); return; } if (!on && vis && !document.hidden) { on = true; last = busy = performance.now(); frames = slow = 0; requestAnimationFrame(loop); } }, wake = () => { busy = performance.now(); };
  new IntersectionObserver(([x]) => { vis = x.isIntersecting; go(); }).observe(stage); document.addEventListener('visibilitychange', go); new ResizeObserver(() => { size(); if (still) go(); }).observe(cv); addEventListener('scroll', still ? go : wake, { passive: true });
  addEventListener('pointermove', (e) => { wake(); const r = cv.getBoundingClientRect(); mx = (e.clientX - r.left) / r.width; my = (e.clientY - r.top) / r.height; want = still || e.pointerType === 'touch' ? 0 : 1; if (drag) { ry += (e.clientX - drag[0]) * .007; tilt = cl(tilt + (e.clientY - drag[1]) * .004, -.7, .9); drag = [e.clientX, e.clientY]; if (still) go(); } }, { passive: true });
  document.documentElement.addEventListener('pointerleave', () => { want = 0; });
  for (const id of ['sit-orange', 'sit-ask', 'sit-pyramid']) { const e = document.getElementById(id); e.addEventListener('pointerdown', (v) => { drag = [v.clientX, v.clientY]; e.setPointerCapture(v.pointerId); }); e.addEventListener('pointerup', () => { drag = null; }); e.addEventListener('pointercancel', () => { drag = null; }); }
  size(); px = py = mx = my = .5; draw(performance.now()); stage.classList.add('live'); go(); window.orange = { state: () => cur, blocks: N, sharp: () => sharp, drawn: () => drawn, view: (a) => { ry = a; },
    snap: (e, px, k = .8, a = ry) => { const o = [W, H, cv.width, cv.height, ry, touch]; ry = a; touch = 0; W = H = cv.width = cv.height = px; render({ x: px / 2, y: px / 2, r: px / 2 * k, e, open: 0, night: 1 }); const u = cv.toDataURL('image/webp', .92); [W, H, cv.width, cv.height, ry, touch] = o; return u; } };
})();
