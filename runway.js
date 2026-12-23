// The runway, for Level 2. Takes the dressed, cut-out person from tryon.js and walks them toward the camera.
// The runways are AI-made pictures. The walk is drawn on the visitor's device: their photo is bent like a puppet, never sent.
const RUNWAY = (() => {
  const W = 900, H = 1200, WALK = 9.5, POSE = 3.2, STEPS = 0.92; // seconds walking, seconds posing, strides a second
  // far: where feet start, as a share of the picture's height. point: where the runway's edges would meet. tint: the light on the person.
  const PLACES = [
    { id: "hall", name: "Pink hall", far: .545, point: .47, tint: [1, .94, .9], shine: .13, flash: true },
    { id: "roof", name: "Rooftop", far: .55, point: .478, tint: [.94, .84, .84], shine: .1, flash: true },
    { id: "garden", name: "Garden", far: .575, point: .485, tint: [1, 1, .98], shine: .05 },
  ];
  const NEAR = .895, TALL = 1.5; // where feet stop, and how tall a person looks against the runway
  let place = PLACES[0], state = "off", run = 0, frame = 0; // state: off, loading, walking, done
  const calm = matchMedia("(prefers-reduced-motion: reduce)");
  const mix = (a, b, t) => a + (b - a) * t, clamp = (v) => Math.max(0, Math.min(1, v)), ease = (t) => { t = clamp(t); return t * t * (3 - 2 * t); };
  const mid = (a, b) => [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2], dist = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]);
  const backdrops = {};
  const backdrop = (id) => (backdrops[id] ||= new Promise((ok, no) => { const i = new Image(); i.onload = () => ok(i); i.onerror = () => { delete backdrops[id]; no(new Error("The runway didn’t load. Check your connection and try again.")); }; i.src = `tryon/runway-${id}.webp`; }));

  /* ---------- The puppet: a grid over the picture that follows moving joints ---------- */
  const NX = 54, NY = 72;
  // Numbers [a, b, c, d, e, f] that take three points to three others.
  function move([a, b, c], [p, q, r]) {
    const x1 = b[0] - a[0], y1 = b[1] - a[1], x2 = c[0] - a[0], y2 = c[1] - a[1], d = x1 * y2 - x2 * y1 || 1e-6, out = [];
    for (const i of [0, 1]) { const u = q[i] - p[i], v = r[i] - p[i], m = (u * y2 - v * y1) / d, n = (v * x1 - u * x2) / d; out.push(m, n, p[i] - m * a[0] - n * a[1]); }
    return out;
  }
  const beside = (a, b, w) => { const l = dist(a, b) || 1; return [a[0] - (b[1] - a[1]) / l * w, a[1] + (b[0] - a[0]) / l * w]; };
  const limb = (r, t, i, j, k) => move([r[i], r[j], beside(r[i], r[j], 50)], [t[i], t[j], beside(t[i], t[j], 50 * k)]);
  function toLine(p, a, b) { const l = (b[0] - a[0]) ** 2 + (b[1] - a[1]) ** 2 || 1, t = clamp(((p[0] - a[0]) * (b[0] - a[0]) + (p[1] - a[1]) * (b[1] - a[1])) / l); return Math.hypot(p[0] - a[0] - t * (b[0] - a[0]), p[1] - a[1] - t * (b[1] - a[1])); }
  function toBox(p, x0, x1, y0, y1) { return Math.hypot(Math.max(x0 - p[0], 0, p[0] - x1), Math.max(y0 - p[1], 0, p[1] - y1)); }
  const LIMBS = [[23, 25], [25, 27], [27, 31], [24, 26], [26, 28], [28, 32], [11, 13], [13, 15], [12, 14], [14, 16]];

  function puppet({ picture, pose: r }) {
    const c = Object.assign(document.createElement("canvas"), { width: W, height: H }), gl = c.getContext("webgl", { premultipliedAlpha: true, antialias: true, preserveDrawingBuffer: true });
    if (!gl) return { c: picture, pose: r, draw() {} }; // no bending, but the walk still plays
    const make = (t, s) => { const o = gl.createShader(t); gl.shaderSource(o, s); gl.compileShader(o); return o; }, prog = gl.createProgram();
    gl.attachShader(prog, make(gl.VERTEX_SHADER, "attribute vec4 p;varying vec2 t;void main(){t=p.zw;gl_Position=vec4(p.x/450.-1.,1.-p.y/600.,0,1);}"));
    gl.attachShader(prog, make(gl.FRAGMENT_SHADER, "precision mediump float;varying vec2 t;uniform sampler2D s;uniform vec3 c;void main(){vec4 q=texture2D(s,t);gl_FragColor=vec4(q.rgb*c,q.a);}"));
    gl.linkProgram(prog); gl.useProgram(prog); gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
    const at = gl.getAttribLocation(prog, "p"); gl.enableVertexAttribArray(at); gl.vertexAttribPointer(at, 4, gl.FLOAT, false, 0, 0);
    gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true); gl.bindTexture(gl.TEXTURE_2D, gl.createTexture()); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, picture);
    for (const [k, v] of [[gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE], [gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR]]) gl.texParameteri(gl.TEXTURE_2D, k, v);
    // How much each grid point listens to each joint. This never changes, so it's worked out once.
    const unit = dist(r[11], r[12]) || 1, lo = Math.min(r[11][0], r[12][0]), hi = Math.max(r[11][0], r[12][0]), neck = mid(r[11], r[12])[1] - unit * .22, points = [], weights = [];
    for (let j = 0; j <= NY; j++) for (let i = 0; i <= NX; i++) {
      const p = [i / NX * W, j / NY * H], far = [toBox(p, lo - unit * .1, hi + unit * .1, 0, neck), toBox(p, lo + unit * .12, hi - unit * .12, neck, r[23][1]), ...LIMBS.map(([a, b]) => toLine(p, r[a], r[b]))];
      const w = far.map((d) => 1 / (d / unit + .05) ** 4), n = w.reduce((a, b) => a + b); points.push(p); weights.push(w.map((v) => v / n));
    }
    const v = new Float32Array(NX * NY * 24), grid = points.map(() => [0, 0]);
    return { c, pose: r, draw(t, tilt, light) {
      const hips = mid(r[23], r[24]), hipsNow = mid(t[23], t[24]), neckAt = mid(r[11], r[12]), neckNow = mid(t[11], t[12]), dx = neckNow[0] - neckAt[0], dy = neckNow[1] - neckAt[1], s = Math.sin(tilt), k = Math.cos(tilt);
      const moves = [[k, -s, neckAt[0] + dx - k * neckAt[0] + s * neckAt[1], s, k, neckAt[1] + dy - s * neckAt[0] - k * neckAt[1]], move([r[11], r[12], hips], [t[11], t[12], hipsNow]), ...LIMBS.map(([a, b]) => limb(r, t, a, b, t.size?.[a] || 1))];
      points.forEach(([x, y], i) => { let nx = 0, ny = 0; const w = weights[i]; for (let b = 0; b < moves.length; b++) { const m = moves[b], f = w[b]; if (f < .0005) continue; nx += (m[0] * x + m[1] * y + m[2]) * f; ny += (m[3] * x + m[4] * y + m[5]) * f; } grid[i][0] = nx; grid[i][1] = ny; });
      let o = 0; for (let j = 0; j < NY; j++) for (let i = 0; i < NX; i++) { const q = j * (NX + 1) + i; for (const n of [q, q + 1, q + NX + 1, q + 1, q + NX + 2, q + NX + 1]) { v[o++] = grid[n][0]; v[o++] = grid[n][1]; v[o++] = points[n][0] / W; v[o++] = points[n][1] / H; } }
      gl.viewport(0, 0, W, H); gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT); gl.uniform3f(gl.getUniformLocation(prog, "c"), ...light);
      gl.bufferData(gl.ARRAY_BUFFER, v, gl.DYNAMIC_DRAW); gl.drawArrays(gl.TRIANGLES, 0, NX * NY * 6);
    }, end() { gl.getExtension("WEBGL_lose_context")?.loseContext(); } };
  }

  // Where the joints go. turn: how far through a stride. go: 1 when walking, 0 when stopped. stand: 1 when posing.
  function stride(r, turn, go, stand) {
    const t = r.map((p) => [...p]), hip = mid(r[23], r[24]), leg = (dist(r[23], r[27]) + dist(r[24], r[28])) / 2, wide = dist(r[11], r[12]), arm = dist(r[11], r[15]), left = r[23][0] > r[24][0] ? 1 : -1;
    const s = Math.sin(turn); t.size = {};
    const over = left * (-s * go * .03 + stand * .055) * leg; // hips lean over the leg taking the weight
    for (const i of [23, 24]) { t[i][0] += over; t[i][1] += (i === 23 ? 1 : -1) * (s * go * .012 - stand * .02) * leg; }
    for (const i of [11, 12]) { t[i][0] += over * .25; t[i][1] += (i === 11 ? -1 : 1) * (s * go * .02 - stand * .025) * wide; }
    [[23, 25, 27, 31, 1], [24, 26, 28, 32, -1]].forEach(([h, k, a, toe, side]) => {
      const f = s * side * go, lift = Math.max(0, Math.cos(turn) * side) * go, inward = .3 * go; // f: 1 in front, -1 behind
      const at = (i, by) => t[i][0] + (hip[0] - r[i][0]) * by;
      t[a][0] = at(a, inward) + over * .2; t[a][1] += (f * .035 - Math.max(0, -f) * .035 - lift * .07) * leg;
      t[k][0] = at(k, inward * .45) + over * .55 + (hip[0] - r[k][0]) * stand * (side < 0 ? .35 : 0); t[k][1] += (f * .014 - lift * .035) * leg;
      const drop = [r[toe][0] - r[a][0], r[toe][1] - r[a][1]]; t[toe] = [t[a][0] + drop[0], t[a][1] + drop[1] * (1 + f * .12 + lift * .25)];
      t.size[h] = 1 + f * .03; t.size[k] = 1 + f * .06; t.size[a] = 1 + f * .08;
    });
    [[11, 13, 15, -1], [12, 14, 16, 1]].forEach(([sh, el, wr, side]) => {
      const f = s * side * go, dx = t[sh][0] - r[sh][0], dy = t[sh][1] - r[sh][1]; // arms swing opposite the legs
      t[el][0] += dx + (r[sh][0] - hip[0]) * .1 * go; t[el][1] += dy - Math.abs(f) * .012 * arm;
      t[wr][0] += dx + (hip[0] - r[wr][0]) * (f > 0 ? .12 : -.04) * Math.abs(f) + (r[sh][0] - hip[0]) * .08 * go; t[wr][1] += dy - (f > 0 ? .07 : .04) * Math.abs(f) * arm;
      t.size[el] = 1 + f * .05;
    });
    return t;
  }

  /* ---------- One frame ---------- */
  function scene(x, pic, doll, time, flashes) {
    const p = clamp(time / WALK), posing = ease((time - WALK) / .8), go = ease(time / .5) * (1 - posing), turn = time * STEPS * Math.PI * 2, r = doll.pose;
    // Even steps down a real runway look slow far away and quick up close, so soften that a little.
    const near = NEAR - place.point, far = place.far - place.point, deep = 1 / mix(1 / far, 1 / near, p ** .8), feet = (place.point + deep) * H, tall = deep * H * TALL;
    const zoom = mix(1.95, 1, ease(p * 1.15)) * mix(1, 1.16, ease((time - WALK - .3) / 2.2)), look = mix(place.far * H - 50, H / 2, ease(p * 1.3)), end = ease((time - WALK - .3) / 2.2);
    const cx = W / 2, cy = Math.max(H / 2 / zoom, Math.min(H - H / 2 / zoom, mix(look, feet - tall * .62, end)));
    x.setTransform(zoom, 0, 0, zoom, W / 2 - cx * zoom, H / 2 - cy * zoom);
    x.globalAlpha = 1; x.imageSmoothingQuality = "high"; x.drawImage(pic, 0, 0, W, H);
    // Soft camera flashes in the crowd: small, slow and never full screen.
    for (const f of flashes) { const a = 1 - (time - f.at) / .45; if (a <= 0 || a > 1) continue; const g = x.createRadialGradient(f.x, f.y, 0, f.x, f.y, f.r); g.addColorStop(0, `rgba(255,250,240,${a * .8})`); g.addColorStop(1, "rgba(255,250,240,0)"); x.fillStyle = g; x.fillRect(f.x - f.r, f.y - f.r, f.r * 2, f.r * 2); }
    const base = Math.max(r[27][1], r[28][1], r[31][1], r[32][1]) + 6, head = Math.min(r[7][1], r[8][1]) - dist(r[7], r[8]) * .85, k = tall / (base - head), middle = (r[23][0] + r[24][0]) / 2;
    const bright = mix(.3, 1, ease(time / 1.4)) * (1 + Math.sin(time * 1.7) * .025 * (1 - posing)), bob = Math.abs(Math.cos(turn)) * go * .008 * tall, sway = Math.sin(turn) * go * .006 * tall;
    doll.draw(stride(r, turn, go, posing), Math.sin(turn) * go * .012 - posing * .03, place.tint.map((c) => Math.min(1, c * bright)));
    const px = W / 2 - middle * k + sway, py = feet - base * k - bob;
    x.save(); x.translate(W / 2 + sway, feet - tall * .012); x.scale(tall * .17, tall * .028); const g = x.createRadialGradient(0, 0, 0, 0, 0, 1); g.addColorStop(0, "rgba(25,15,15,.5)"); g.addColorStop(.6, "rgba(25,15,15,.22)"); g.addColorStop(1, "rgba(25,15,15,0)"); x.fillStyle = g; x.fillRect(-1, -1, 2, 2); x.restore();
    x.save(); x.globalAlpha = place.shine; x.translate(0, feet * 2 - tall * .02); x.scale(1, -1); x.drawImage(doll.c, px, py, W * k, H * k); x.restore(); // reflection on the floor
    x.drawImage(doll.c, px, py, W * k, H * k);
  }

  /* ---------- Playing it ---------- */
  function halt() { cancelAnimationFrame(frame); run++; }
  function stop() {
    halt(); if (state === "off") return; state = "off";
    const c = $("#walk"); if (c) { c.hidden = true; $("#fit").hidden = false; }
  }
  async function play() {
    halt(); const me = run; state = "loading"; TRY.marks(); let doll;
    const wait = $("#stagewait"); wait.textContent = "Getting you ready backstage."; wait.hidden = false;
    try {
      const [look, pic] = await Promise.all([TRY.sprite(), backdrop(place.id)]); if (me !== run || !$("#walk")) return;
      doll = puppet(look); wait.hidden = true;
      const c = $("#walk"), x = c.getContext("2d"), flashes = place.flash ? Array.from({ length: 13 }, (_, i) => { const side = i % 2 ? 1 : -1, y = mix(.5, .66, Math.random()); return { at: 1 + i * .82, x: W / 2 + side * mix(.2, .46, (y - .5) / .16) * W, y: y * H, r: 10 + (y - .5) * 170 }; }) : [];
      c.hidden = false; $("#fit").hidden = true; state = "walking"; TRY.marks(); $("#stage").scrollIntoView({ block: "center", behavior: calm.matches ? "auto" : "smooth" });
      const finish = () => { doll.end?.(); state = "done"; TRY.marks(); const say = $("#walksay"); if (say) say.textContent = "The walk is over."; };
      if (calm.matches) { scene(x, pic, doll, WALK + POSE, []); return finish(); } // less motion: just the pose at the end
      let start; const step = (now) => {
        if (me !== run || !document.contains(c)) return doll.end?.(); start ??= now; const time = (now - start) / 1000;
        scene(x, pic, doll, Math.min(time, WALK + POSE), flashes); if (time < WALK + POSE) frame = requestAnimationFrame(step); else finish();
      };
      frame = requestAnimationFrame(step);
    } catch (e) {
      doll?.end?.(); if (me !== run) return; state = "off"; wait.hidden = true; TRY.marks(); const say = $("#walksay");
      if (say) { say.textContent = /runway|photo/.test(e.message) ? e.message : "The runway didn’t load. Check your connection and try again."; say.hidden = false; }
    }
  }
  // Sits under the try-on picture.
  function box(src) {
    if (!MEMBER.ready) return "";
    if (MEMBER.level < 2) return `<a class="runwaytease" href="#membership"><img src="tryon/runway-hall.webp" alt="" width="900" height="1200"><span><b>Walk it down the runway</b><span>Comes with Level 2</span></span>${icon("lock")}</a>`;
    if (src === "camera") return `<p class="fine">To walk the runway, switch from the camera to a model or a photo.</p>`;
    const going = state === "walking" || state === "loading";
    return `<div class="places" role="group" aria-label="Choose a runway">${PLACES.map((p) => `<button type="button" data-act="place" data-arg="${p.id}" aria-pressed="${p === place}"><img src="tryon/runway-${p.id}.webp" alt="" width="900" height="1200"><span>${p.name}</span></button>`).join("")}</div>
      <div class="row center">${going ? btn("Stop", "walkstop", "", "quiet") : btn(state === "done" ? "Walk again" : "Walk the runway", "walk", "", "glowbtn")}${state === "done" ? btn("Back to try-on", "walkstop", "", "quiet") : ""}</div>
      <p id="walksay" class="fine" role="status">${src === "photo" ? "Use a full-length photo. It stays on this device." : "The runway is an AI-made picture."}</p>`;
  }
  return { box, stop, actions: {
    walk: play, walkstop() { stop(); TRY.marks(); $('[data-act="walk"]')?.focus({ preventScroll: true }); },
    place(id) { const again = state !== "off"; stop(); place = PLACES.find((p) => p.id === id); if (again) play(); else TRY.marks(); },
  } };
})();
