// Try-on. Draws makeup and clothes onto a photo: a built-in model, the visitor's own photo, or the camera.
// Face and body points are found on the visitor's device with MediaPipe (vendor/mediapipe). Nothing is sent or saved.
// The models are AI-made and the clothes are AI-made stand-ins, tinted to match. See tryon/ for the pictures.
const TRY = (() => {
  const W = 900, H = 1200;
  const MODELS = [["m1", "fair skin, long hair", true], ["m2", "medium skin, long hair", true], ["m3", "tan skin, short hair"], ["m4", "deep skin, coily hair tied back"]];
  const BY_SKIN = { "#f0d3bd": 0, "#e9c7ab": 0, "#d2a27c": 1, "#a87350": 1, "#8f5f43": 3, "#5e3d2c": 3, "#f8e3d6": 0, "#e0b58d": 0, "#c68f62": 1, "#b98f63": 1, "#9a6238": 3, "#7a4a2e": 3, "#4a2d20": 3, "#3a241b": 3 };
  const ORDER = ["sneakers", "jeans", "tee", "hoodie", "glow", "blush", "lips", "waves"];
  const T = { items: [], sel: null, adj: {}, close: true, src: "model", model: null, stream: null, shade: {} }; // shade: colors picked under the picture, by product
  const colorOf = (id) => (MEMBER.level > 1 && SHADES.colored(id) && (SHADES.list(id).find((s) => s.name === T.shade[id]) || SHADES.best(id))?.hex) || prod(id).c;
  const mySkin = () => SKINS[SHADES.mine()?.skin] || S.look.skin;
  const kind = (id) => prod(id).wear, isFace = (id) => ["lips", "blush", "glow", "waves"].includes(kind(id));
  const has = (...k) => T.items.some((id) => k.includes(kind(id)));
  const picture = (id) => ({ tee: "tee", hoodie: "hoodie", sneakers: "shoes", jeans: prod(id).fit || "straight" })[kind(id)];
  const adj = (id) => (T.adj[id] ||= { x: 0, y: 0, s: 1, a: 1 });
  const canvas = (w, h) => Object.assign(document.createElement("canvas"), { width: w, height: h });

  /* ---------- Loading pictures and points ---------- */
  const pics = {};
  const pic = (n) => (pics[n] ||= new Promise((ok, no) => { const i = new Image(); i.onload = () => ok(i); i.onerror = () => { delete pics[n]; no(new Error(n)); }; i.src = `tryon/${n}.webp`; }));
  let points; const loadPoints = () => (points ||= fetch("tryon/points.json").then((r) => r.json()).catch((e) => { points = null; throw e; }));
  // scene: the picture being dressed. face is [[x, y]...] and pose is [[x, y, how sure]...], in its pixels.
  let scene = null, wave = false;
  const toPixels = (p, w, h) => ({ face: p.face ? Array.from({ length: p.face.length / 2 }, (_, i) => [p.face[i * 2] * w, p.face[i * 2 + 1] * h]) : null, pose: p.pose.map((q) => [q[0] * w, q[1] * h, q[2]]) });
  async function modelScene() {
    const [m, , long, tee = 1.05] = MODELS[T.model]; wave = has("waves") && !!long;
    const n = (wave ? "w" : "") + (T.close ? "p" : "") + m, [i, all] = await Promise.all([pic(n), loadPoints()]);
    return { img: i, w: i.naturalWidth, h: i.naturalHeight, light: 1, tee, ...toPixels(all[n], i.naturalWidth, i.naturalHeight) };
  }

  /* ---------- Finding a visitor's face, body and hair ---------- */
  let finder, mode = "IMAGE";
  const getFinder = () => (finder ||= (async () => {
    const M = await import("./vendor/mediapipe/vision_bundle.mjs"), base = "vendor/mediapipe/", files = await M.FilesetResolver.forVisionTasks(base + "wasm");
    const opt = (f) => ({ baseOptions: { modelAssetPath: base + f, delegate: "CPU" }, runningMode: "IMAGE" });
    const face = await M.FaceLandmarker.createFromOptions(files, opt("face_landmarker.task")), pose = await M.PoseLandmarker.createFromOptions(files, opt("pose_landmarker_lite.task"));
    const hair = await M.ImageSegmenter.createFromOptions(files, { ...opt("hair_segmenter.tflite"), outputConfidenceMasks: true, outputCategoryMask: false });
    return { face, pose, hair };
  })().catch((e) => { finder = null; throw e; }));
  async function setMode(f, m) { if (mode === m) return; await f.face.setOptions({ runningMode: m }); await f.pose.setOptions({ runningMode: m }); mode = m; }
  function look(f, c, time, body = true) {
    const P = body ? (time ? f.pose.detectForVideo(c, time) : f.pose.detect(c)).landmarks[0] : null; let F = (time ? f.face.detectForVideo(c, time) : f.face.detect(c)).faceLandmarks[0];
    if (!F && P && !time) { // a face in a full-length photo is small, so look again up close
      const w = Math.max(40, Math.abs(P[7].x - P[8].x) * c.width * 3), x = P[0].x * c.width - w / 2, y = P[0].y * c.height - w / 2, k = canvas(600, 600); k.getContext("2d").drawImage(c, x, y, w, w, 0, 0, 600, 600);
      F = f.face.detect(k).faceLandmarks[0]?.map((q) => ({ x: (x + q.x * w) / c.width, y: (y + q.y * w) / c.height }));
    }
    return { face: F ? F.map((q) => [q.x * c.width, q.y * c.height]) : null, pose: P ? P.map((q) => [q.x * c.width, q.y * c.height, q.visibility]) : null };
  }
  // Hair goes back on top of clothes, so a hoodie doesn't cover it.
  function hairMask(f, c) {
    const r = f.hair.segment(c), m = r.confidenceMasks.at(-1), v = m.getAsFloat32Array(), k = canvas(m.width, m.height), x = k.getContext("2d"), d = x.createImageData(m.width, m.height);
    for (let i = 0; i < v.length; i++) d.data[i * 4 + 3] = Math.max(0, Math.min(1, v[i] * 1.6 - .4)) * 255;
    x.putImageData(d, 0, 0); r.close(); return k;
  }
  function lightOf(c) { // how bright the photo is, so clothes aren't brighter than the room
    const k = canvas(8, 8), x = k.getContext("2d"); x.drawImage(c, 0, 0, 8, 8); const d = x.getImageData(0, 0, 8, 8).data; let t = 0;
    for (let i = 0; i < d.length; i += 4) t += d[i] * .3 + d[i + 1] * .59 + d[i + 2] * .11;
    return Math.max(.6, Math.min(1, .62 + (t / 64 / 255) * .5));
  }

  /* ---------- What part of the picture is on show ---------- */
  function viewOf(s) {
    if (T.close && T.src === "photo" && s.face) {
      const top = s.face[10], chin = s.face[152], h = Math.min(Math.hypot(top[0] - chin[0], top[1] - chin[1]) * 2.3, Math.max(s.h, s.w * H / W)), w = h * W / H;
      return { x: (top[0] + chin[0]) / 2 - w / 2, y: (top[1] + chin[1]) / 2 - h * .5, k: W / w };
    }
    const cover = T.src !== "photo", k = (cover ? Math.max : Math.min)(W / s.w, H / s.h);
    return { x: (s.w - W / k) / 2, y: (s.h - H / k) / 2, k };
  }

  /* ---------- Clothes: a photo of the garment bent to follow the body ---------- */
  let gl, glc, prog, textures = {};
  function setupGL() {
    glc = canvas(W, H); gl = glc.getContext("webgl", { premultipliedAlpha: true, antialias: true, preserveDrawingBuffer: true }); if (!gl) return false;
    const sh = (t, s) => { const o = gl.createShader(t); gl.shaderSource(o, s); gl.compileShader(o); return o; };
    prog = gl.createProgram();
    gl.attachShader(prog, sh(gl.VERTEX_SHADER, "attribute vec4 p;varying vec2 t;void main(){t=p.zw;gl_Position=vec4(p.x/450.-1.,1.-p.y/600.,0,1);}"));
    gl.attachShader(prog, sh(gl.FRAGMENT_SHADER, "precision mediump float;varying vec2 t;uniform sampler2D s;uniform vec3 c;void main(){vec4 q=texture2D(s,t);gl_FragColor=vec4(q.rgb*c,q.a);}"));
    gl.linkProgram(prog); gl.useProgram(prog); gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
    const a = gl.getAttribLocation(prog, "p"); gl.enableVertexAttribArray(a); gl.vertexAttribPointer(a, 4, gl.FLOAT, false, 0, 0);
    gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true); textures = {}; glc.addEventListener("webglcontextlost", () => { gl = null; });
    return true;
  }
  function texture(name, img) {
    if (textures[name]) return gl.bindTexture(gl.TEXTURE_2D, textures[name]);
    gl.bindTexture(gl.TEXTURE_2D, textures[name] = gl.createTexture()); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, img);
    for (const [k, v] of [[gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE], [gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR]]) gl.texParameteri(gl.TEXTURE_2D, k, v);
  }
  const mid = (a, b) => [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2], dist = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]);
  // The move that takes three points to three others.
  function affine([a, b, c], [p, q, r]) {
    const u = [b[0] - a[0], b[1] - a[1]], v = [c[0] - a[0], c[1] - a[1]], d = u[0] * v[1] - u[1] * v[0], s = [q[0] - p[0], q[1] - p[1]], t = [r[0] - p[0], r[1] - p[1]];
    return ([x, y]) => { const i = ((x - a[0]) * v[1] - (y - a[1]) * v[0]) / d, j = ((y - a[1]) * u[0] - (x - a[0]) * u[1]) / d; return [p[0] + i * s[0] + j * t[0], p[1] + i * s[1] + j * t[1]]; };
  }
  const side = (a, b, w) => { const l = dist(a, b) || 1; return [a[0] - (b[1] - a[1]) / l * w, a[1] + (b[0] - a[0]) / l * w]; };
  // A limb stretches along its length, but its width follows the size of the body.
  const limb = (r, t, i, j, k) => ({ seg: [r[i], r[j]], move: affine([r[i], r[j], side(r[i], r[j], 50)], [t[i], t[j], side(t[i], t[j], 50 * k)]) });
  // Points outside the picture are guesses, so rebuild hips from the shoulders when they can't be seen.
  function steady(p, rest) {
    const t = p.map((q) => [...q]); if (Math.min(t[23][2], t[24][2]) >= .5) return t;
    const k = dist(t[11], t[12]) / dist(rest[11], rest[12]), m = mid(t[11], t[12]), down = side(m, t[11], dist(mid(rest[11], rest[12]), mid(rest[23], rest[24])) * k), sign = down[1] > m[1] ? 1 : -1;
    const c = [m[0] + (down[0] - m[0]) * sign, m[1] + (down[1] - m[1]) * sign], half = [(t[11][0] - m[0]), (t[11][1] - m[1])], n = dist(rest[23], rest[24]) / dist(rest[11], rest[12]);
    t[23] = [c[0] + half[0] * n, c[1] + half[1] * n, 1]; t[24] = [c[0] - half[0] * n, c[1] - half[1] * n, 1]; return t;
  }
  function toSegment(p, [a, b]) { const l = (b[0] - a[0]) ** 2 + (b[1] - a[1]) ** 2 || 1, t = Math.max(0, Math.min(1, ((p[0] - a[0]) * (b[0] - a[0]) + (p[1] - a[1]) * (b[1] - a[1])) / l)); return Math.hypot(p[0] - a[0] - t * (b[0] - a[0]), p[1] - a[1] - t * (b[1] - a[1])); }
  function toBox(p, a, b, y0, y1) { const lo = Math.min(a[0], b[0]), hi = Math.max(a[0], b[0]); return Math.hypot(Math.max(lo - p[0], 0, p[0] - hi), Math.max(y0 - p[1], 0, p[1] - y1)); }

  function garment(id, img, rest, s, view) {
    if (!gl && !setupGL()) return null;
    const k = kind(id), t = steady(s.pose, rest), size = dist(t[11], t[12]) / dist(rest[11], rest[12]), unit = dist(rest[11], rest[12]);
    let bones, power = 4;
    if (k === "tee" || k === "hoodie") {
      const inset = unit * .12, l = [rest[11][0] - inset, rest[11][1]], r = [rest[12][0] + inset, rest[12][1]];
      bones = [{ far: (p) => toBox(p, l, r, 0, rest[23][1] * 1.2), move: affine([rest[11], rest[12], mid(rest[23], rest[24])], [t[11], t[12], mid(t[23], t[24])]) },
        limb(rest, t, 11, 13, size), limb(rest, t, 13, 15, size), limb(rest, t, 12, 14, size), limb(rest, t, 14, 16, size)];
    } else if (k === "jeans") {
      const hip = affine([rest[23], rest[24], mid(rest[11], rest[12])], [t[23], t[24], mid(t[11], t[12])]), w = dist(t[23], t[24]) / dist(rest[23], rest[24]);
      bones = [{ far: (p) => Math.max(0, p[1] - rest[23][1] - unit * .1), move: hip }, limb(rest, t, 23, 25, w), limb(rest, t, 25, 27, w), limb(rest, t, 24, 26, w), limb(rest, t, 26, 28, w)];
    } else { bones = [limb(rest, t, 27, 31, size), limb(rest, t, 28, 32, size)]; power = 12; }
    const a = adj(id), centre = k === "jeans" ? mid(t[23], t[24]) : k === "sneakers" ? mid(t[27], t[28]) : mid(t[11], t[12]);
    const grow = a.s * (k === "tee" ? s.tee || 1.05 : 1); // enough to cover the top underneath
    const place = (p) => {
      let x = 0, y = 0, n = 0;
      for (const b of bones) { const f = 1 / ((b.far ? b.far(p) : toSegment(p, b.seg)) / unit + .04) ** power, q = b.move(p); x += q[0] * f; y += q[1] * f; n += f; }
      x = centre[0] + (x / n - centre[0]) * grow + a.x * size; y = centre[1] + (y / n - centre[1]) * grow + a.y * size;
      return [(x - view.x) * view.k, (y - view.y) * view.k];
    };
    const NX = 48, NY = 64, w = rest.w, h = rest.h, grid = [], v = [];
    for (let j = 0; j <= NY; j++) for (let i = 0; i <= NX; i++) grid.push([...place([i / NX * w, j / NY * h]), i / NX, j / NY]);
    for (let j = 0; j < NY; j++) for (let i = 0; i < NX; i++) { const o = j * (NX + 1) + i; for (const q of [o, o + 1, o + NX + 1, o + 1, o + NX + 2, o + NX + 1]) v.push(...grid[q]); }
    gl.viewport(0, 0, W, H); gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT); gl.disable(gl.BLEND); texture(picture(id), img);
    const tint = k === "hoodie" ? [1, 3, 5].map((i) => Math.min(1, parseInt(prod(id).c.slice(i, i + 2), 16) / 255 * 1.1)) : [1, 1, 1];
    gl.uniform3f(gl.getUniformLocation(prog, "c"), ...tint.map((x) => x * s.light));
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(v), gl.DYNAMIC_DRAW); gl.drawArrays(gl.TRIANGLES, 0, v.length / 4);
    return glc;
  }

  /* ---------- Makeup: color blended into the skin, so texture still shows ---------- */
  const LIPS = [61, 185, 40, 39, 37, 0, 267, 269, 270, 409, 291, 375, 321, 405, 314, 17, 84, 181, 91, 146], MOUTH = [78, 191, 80, 81, 82, 13, 312, 311, 310, 415, 308, 324, 318, 402, 317, 14, 87, 178, 88, 95];
  const OVAL = [10, 338, 297, 332, 284, 251, 389, 356, 454, 323, 361, 288, 397, 365, 379, 378, 400, 377, 152, 148, 176, 149, 150, 136, 172, 58, 132, 93, 234, 127, 162, 21, 54, 103, 67, 109];
  let layer; const clean = () => { layer ||= canvas(W, H); const x = layer.getContext("2d"); x.setTransform(1, 0, 0, 1, 0, 0); x.clearRect(0, 0, W, H); return x; };
  const trace = (x, pts, dx = 0) => { pts.forEach((p, i) => x[i ? "lineTo" : "moveTo"](p[0] + dx, p[1])); x.closePath(); };
  const blend = (x, passes, a) => { for (const [m, o] of passes) { x.save(); x.globalCompositeOperation = m; x.globalAlpha = Math.min(1, o * a); x.drawImage(layer, 0, 0); x.restore(); } };
  function puff(x, [cx, cy], rx, ry, turn, color) { // a soft oval
    x.save(); x.translate(cx, cy); x.rotate(turn); x.scale(rx, ry); const g = x.createRadialGradient(0, 0, 0, 0, 0, 1), c = (a) => color + Math.round(a * 255).toString(16).padStart(2, "0");
    g.addColorStop(0, c(1)); g.addColorStop(.4, c(.72)); g.addColorStop(.75, c(.2)); g.addColorStop(1, c(0)); x.fillStyle = g; x.fillRect(-1, -1, 2, 2); x.restore();
  }
  function makeup(x, id, f) {
    const c = colorOf(id), a = adj(id).a, wide = dist(f[234], f[454]), turn = Math.atan2(f[454][1] - f[234][1], f[454][0] - f[234][0]), L = clean();
    if (kind(id) === "lips") {
      const far = W * 2; L.shadowColor = c; L.shadowBlur = wide * .016; L.shadowOffsetX = far; L.fillStyle = c; // drawn off to the side, so only its soft shadow lands
      L.beginPath(); trace(L, LIPS.map((i) => f[i]), -far); trace(L, MOUTH.map((i) => f[i]), -far); L.fill("evenodd"); L.shadowColor = "transparent";
      blend(x, [["multiply", .42], ["color", .4], ["source-over", .24]], a);
      const S = clean(), low = mid(f[14], f[17]), up = mid(f[0], f[13]), lip = dist(f[61], f[291]);
      puff(S, low, lip * .2, Math.max(2, dist(f[14], f[17]) * .3), turn, "#ffffff"); puff(S, up, lip * .1, Math.max(1, dist(f[0], f[13]) * .25), turn, "#ffffff"); blend(x, [["soft-light", .55], ["screen", .12]], a);
    }
    if (kind(id) === "blush") {
      for (const [i, o, s] of [[50, 117, 1], [280, 346, -1]]) puff(L, mid(f[i], f[o]), wide * .21, wide * .13, turn + s * .42, c);
      blend(x, [["multiply", .36], ["source-over", .15], ["color", .1]], a);
    }
    if (kind(id) === "glow") {
      for (const [i, s] of [[117, 1], [346, -1]]) puff(L, f[i], wide * .13, wide * .045, turn + s * .5, "#fff1dc");
      puff(L, mid(f[6], f[5]), wide * .022, dist(f[6], f[5]) * .62, turn, "#fff1dc"); puff(L, f[151], wide * .14, wide * .06, turn, "#fff1dc"); puff(L, f[152].map((v, i) => v + (f[17][i] - v) * .4), wide * .06, wide * .035, turn, "#fff1dc");
      blend(x, [["soft-light", .75], ["screen", .2]], a);
    }
  }

  /* ---------- Putting it together ---------- */
  // cut: the person is already cut out of their photo, so leave everything around them see-through.
  function paint(s, imgs, { c = $("#fit"), view = s && viewOf(s), cut = false } = {}) {
    if (!c || !s) return []; const x = c.getContext("2d"), notes = new Set();
    const frame = () => x.drawImage(s.img, -view.x * view.k, -view.y * view.k, s.w * view.k, s.h * view.k);
    x.setTransform(1, 0, 0, 1, 0, 0); x.globalAlpha = 1; if (cut) x.clearRect(0, 0, W, H); else { x.fillStyle = "#e4dfd7"; x.fillRect(0, 0, W, H); } frame();
    const items = [...T.items].sort((a, b) => ORDER.indexOf(kind(a)) - ORDER.indexOf(kind(b))), clothes = items.filter((id) => !isFace(id)), face = s.face?.map((p) => [(p[0] - view.x) * view.k, (p[1] - view.y) * view.k]);
    let dressed = false;
    for (const id of clothes) {
      const k = kind(id), sure = (...i) => s.pose && i.every((n) => s.pose[n][2] > .5);
      if (!sure(11, 12)) { notes.add("We couldn’t find your shoulders. Try a photo from the front, with your arms by your sides."); continue; }
      if (k === "jeans" && !sure(23, 24, 25, 26)) { notes.add(T.src === "model" ? "Choose Full outfit to see jeans and shoes." : "Step back so your legs show, to try jeans."); continue; }
      if (k === "sneakers" && !sure(27, 28)) { notes.add(T.src === "model" ? "Choose Full outfit to see jeans and shoes." : "Step back so your feet show, to try shoes."); continue; }
      const g = imgs[picture(id)] && garment(id, imgs[picture(id)], imgs.rest, s, view); if (!g) { notes.add("This browser can’t show clothes here. Makeup still works."); continue; }
      x.save(); if (cut) x.globalCompositeOperation = "source-atop"; x.shadowColor = "rgba(45,35,25,.24)"; x.shadowBlur = 20; x.shadowOffsetY = 7; x.drawImage(g, 0, 0); x.restore(); if (cut) x.drawImage(g, 0, 0); dressed = true;
    }
    if (dressed && s.hair) { const L = clean(); L.imageSmoothingEnabled = true; L.drawImage(s.hair, -view.x * view.k, -view.y * view.k, s.w * view.k, s.h * view.k); L.globalCompositeOperation = "source-in"; L.drawImage(s.img, -view.x * view.k, -view.y * view.k, s.w * view.k, s.h * view.k); L.globalCompositeOperation = "source-over"; x.drawImage(layer, 0, 0); }
    if (dressed && face) { x.save(); x.beginPath(); trace(x, OVAL.map((i) => face[i])); x.clip(); frame(); x.restore(); }
    let edge; if (cut) { edge = canvas(W, H); edge.getContext("2d").drawImage(c, 0, 0); } // so makeup stays inside the outline
    for (const id of items.filter(isFace)) {
      if (kind(id) === "waves") { if (!(T.src === "model" && wave)) notes.add(T.src === "model" ? "Waves show on the two models with long hair." : "Waves only show on our long-haired models for now."); }
      else if (face) makeup(x, id, face); else notes.add("We couldn’t find a face. Try a bright photo, looking straight at the camera.");
    }
    if (edge) { x.save(); x.globalCompositeOperation = "destination-in"; x.drawImage(edge, 0, 0); x.restore(); }
    return [...notes];
  }
  async function pictures() {
    const need = [...new Set(T.items.filter((id) => !isFace(id)).map(picture))], out = {};
    const [got, all] = await Promise.all([Promise.all(need.map(pic)), need.length ? loadPoints() : null]);
    need.forEach((n, i) => { out[n] = got[i]; });
    if (need.length) { const w = 1200, h = 1600; out.rest = toPixels(all.m2, w, h).pose; out.rest.w = w; out.rest.h = h; } // the clothes were pictured on model 2
    return out;
  }
  const say = (t) => { const el = $("#cammsg"); if (el && el.textContent !== t) el.textContent = t; };
  const tell = (notes) => { const el = $("#trynote"), t = notes.join(" "); if (el && el.textContent !== t) { el.textContent = t; el.hidden = !t; } };
  const wait = (t) => { const el = $("#stagewait"); if (el) { el.textContent = t || ""; el.hidden = !t; } };
  let turn = 0, live = null; // live: pictures the camera loop is using
  async function draw() {
    const me = ++turn; if (!$("#fit")) return;
    try {
      const imgs = await pictures(); if (me !== turn) return;
      if (T.src === "camera") { live = imgs; return; }
      if (T.src === "model") { const s = await modelScene(); if (me !== turn) return; scene = s; }
      tell(paint(scene, imgs));
    } catch { if (me === turn) tell(["Part of the try-on didn’t load. Check your connection and try again."]); }
  }

  /* ---------- For the runway (runway.js): the dressed person, cut out, with the points of their body ---------- */
  function cutOut(img, w, h, mask, level) { // level turns a mask pixel, 0 to 1, into how solid that spot is
    const m = canvas(w, h), k = m.getContext("2d", { willReadFrequently: true }); k.imageSmoothingQuality = "high"; k.drawImage(mask, 0, 0, w, h);
    const d = k.getImageData(0, 0, w, h); for (let i = 0; i < d.data.length; i += 4) d.data[i + 3] = level(d.data[i] / 255) * 255; k.putImageData(d, 0, 0);
    k.globalCompositeOperation = "source-in"; k.drawImage(img, 0, 0, w, h); return m;
  }
  async function photoMask(c) { // on the visitor's device, like everything else here
    const f = await getFinder(); await setMode(f, "IMAGE"); await f.pose.setOptions({ outputSegmentationMasks: true });
    try {
      const r = f.pose.detect(c), m = r.segmentationMasks?.[0]; if (!m) return null; const v = m.getAsFloat32Array(), k = canvas(m.width, m.height), x = k.getContext("2d"), d = x.createImageData(m.width, m.height);
      for (let i = 0; i < v.length; i++) { d.data[i * 4] = v[i] * 255; d.data[i * 4 + 3] = 255; } x.putImageData(d, 0, 0); r.close?.(); return k;
    } finally { await f.pose.setOptions({ outputSegmentationMasks: false }); }
  }
  async function sprite() {
    const out = canvas(W, H), imgs = await pictures(); let s, view;
    if (T.src === "photo") {
      s = scene; const p = s?.pose; if (!p || [11, 12, 23, 24, 25, 26, 27, 28].some((i) => p[i][2] < .5)) throw new Error("The runway needs a full-length photo, from your head to your feet.");
      const mask = await photoMask(s.img); if (!mask) throw new Error("We couldn’t find you in that photo. Try one with a plain background.");
      const top = p[0][1], feet = Math.max(p[27][1], p[28][1]), tall = feet - top, k = H / (tall * 1.32), soft = (v) => Math.max(0, Math.min(1, (v - .4) / .35));
      view = { k, x: (p[23][0] + p[24][0]) / 2 - W / k / 2, y: top - tall * .19 }; s = { ...s, img: cutOut(s.img, s.w, s.h, mask, soft) };
    } else {
      const [m, , long, tee = 1.05] = MODELS[T.model ?? 1], n = (has("waves") && long ? "w" : "") + m, [i, mask, all] = await Promise.all([pic(n), pic("cut-" + n), loadPoints()]);
      s = { img: cutOut(i, W, H, mask, (v) => v), w: W, h: H, light: 1, tee, ...toPixels(all[n], W, H) }; view = { x: 0, y: 0, k: 1 };
    }
    paint(s, imgs, { c: out, view, cut: true });
    return { picture: out, pose: s.pose.map(([x, y]) => [(x - view.x) * view.k, (y - view.y) * view.k]) };
  }

  /* ---------- Photo and camera ---------- */
  function stop() { RUNWAY.stop(); T.stream?.getTracks().forEach((t) => t.stop()); T.stream = null; }
  const SAFE = "Your photo stays on this device. Nothing is saved or sent. Clothes look best over a fitted top.";
  async function photo(file) {
    stop(); const me = ++turn; wait("Finding your face and shoulders. The first time takes a little longer.");
    try {
      const url = URL.createObjectURL(file), i = new Image(); i.src = url;
      try { await i.decode(); } catch { say("That photo couldn’t be opened. Try a JPG or PNG."); return; } finally { URL.revokeObjectURL(url); }
      const k = Math.min(1, 1600 / Math.max(i.naturalWidth, i.naturalHeight)), c = canvas(Math.round(i.naturalWidth * k), Math.round(i.naturalHeight * k)); c.getContext("2d").drawImage(i, 0, 0, c.width, c.height);
      const f = await getFinder(); await setMode(f, "IMAGE"); if (me !== turn || !$("#fit")) return;
      scene = { img: c, w: c.width, h: c.height, light: lightOf(c), ...look(f, c), hair: hairMask(f, c) };
      T.src = "photo"; marks(); say(SAFE); await draw();
    } catch { say("The try-on tools didn’t load. Check your connection and try again."); } finally { if (me <= turn) wait(""); }
  }
  // Which of the six skin tones a selfie is closest to, for "Find your shades". Like everything here, it stays on the device.
  const lab = (rgb) => { // color the way eyes see it: light to dark, green to red, blue to yellow
    const [r, g, b] = rgb.map((v) => { v /= 255; return v > .04045 ? ((v + .055) / 1.055) ** 2.4 : v / 12.92; }), f = (t) => (t > .008856 ? Math.cbrt(t) : 7.787 * t + 16 / 116);
    const x = f((.4124 * r + .3576 * g + .1805 * b) / .9505), y = f(.2126 * r + .7152 * g + .0722 * b), z = f((.0193 * r + .1192 * g + .9505 * b) / 1.089); return [116 * y - 16, 500 * (x - y), 200 * (y - z)];
  };
  async function skin(file) {
    const url = URL.createObjectURL(file), i = new Image(); i.src = url;
    try { await i.decode(); } catch { throw new Error("That photo couldn’t be opened. Try a JPG or PNG."); } finally { URL.revokeObjectURL(url); }
    const k = Math.min(1, 1200 / Math.max(i.naturalWidth, i.naturalHeight)), c = canvas(Math.round(i.naturalWidth * k), Math.round(i.naturalHeight * k)), x = c.getContext("2d", { willReadFrequently: true }); x.drawImage(i, 0, 0, c.width, c.height);
    let face; try { const f = await getFinder(); await setMode(f, "IMAGE"); face = look(f, c).face; } catch { throw new Error("The photo tools didn’t load. Check your connection, or pick a color above."); }
    if (!face) throw new Error("We couldn’t find a face in that photo. Try a bright one, looking straight at the camera, or pick a color above.");
    const r = Math.max(2, Math.round(dist(face[234], face[454]) * .035)), seen = [];
    for (const n of [50, 280, 205, 425, 117, 346, 151]) { // cheeks and forehead
      const d = x.getImageData(Math.round(face[n][0]) - r, Math.round(face[n][1]) - r, r * 2, r * 2).data;
      for (let j = 0; j < d.length; j += 4) if (d[j + 3] > 250) seen.push([d[j], d[j + 1], d[j + 2]]);
    }
    if (!seen.length) throw new Error("Your face is too close to the edge of that photo. Try another, or pick a color above.");
    const light = (q) => q[0] * .3 + q[1] * .59 + q[2] * .11; seen.sort((a, b) => light(a) - light(b)); // leaves out shadows, shine and hair
    const kept = seen.slice(Math.floor(seen.length * .3), Math.ceil(seen.length * .8)), me = lab([0, 1, 2].map((n) => kept.reduce((t, q) => t + q[n], 0) / kept.length));
    // How light or deep skin is, as an angle: the scale skin researchers use ("ITA"). The cut-offs are close to theirs.
    const angle = Math.atan2(me[0] - 50, me[2]) * 180 / Math.PI, step = [52, 42, 29, 9, -30].findIndex((n) => angle > n); return step < 0 ? 5 : step;
  }
  async function camera() {
    if (!navigator.mediaDevices?.getUserMedia) return say("This browser can’t open the camera from here. Choose a photo instead.");
    say("Your browser will ask to use the camera."); const v = document.createElement("video"); v.muted = true; v.playsInline = true;
    try {
      stop(); const s = await navigator.mediaDevices.getUserMedia({ video: { facingMode: "user", width: { ideal: 1280 }, height: { ideal: 960 } }, audio: false });
      if (!$("#fit")) { s.getTracks().forEach((t) => t.stop()); return; } // left the page while waiting
      T.stream = s; v.srcObject = s; await v.play(); wait("Getting ready. The first time takes a little longer.");
      const f = await getFinder(); await setMode(f, "VIDEO"); if (T.stream !== s || !$("#fit")) return stop();
      T.src = "camera"; marks(); live = await pictures(); wait(""); say("Camera is on. Nothing is recorded or sent."); watch(v, f, s);
    } catch { stop(); wait(""); if ($("#fit")) { T.src = "model"; marks(); draw(); say("The camera didn’t open. Check that your browser is allowed to use it, or choose a photo instead."); } }
  }
  function watch(v, f, stream) {
    const c = canvas(720, 960), x = c.getContext("2d", { willReadFrequently: true }); let old = null, n = 0, hair = null, light = 1;
    const calm = (a, b) => (a && b ? b.map((p, i) => [a[i][0] + (p[0] - a[i][0]) * .6, a[i][1] + (p[1] - a[i][1]) * .6, p[2]]) : b); // less jitter
    const step = () => {
      if (T.stream !== stream || T.src !== "camera" || !$("#fit")) { if (T.stream === stream) stop(); return; }
      if (v.videoWidth) {
        const k = Math.max(c.width / v.videoWidth, c.height / v.videoHeight), w = v.videoWidth * k, h = v.videoHeight * k;
        x.setTransform(-1, 0, 0, 1, c.width, 0); x.drawImage(v, (c.width - w) / 2, (c.height - h) / 2, w, h); x.setTransform(1, 0, 0, 1, 0, 0); // like a mirror
        try {
          const dressed = has("tee", "hoodie", "jeans", "sneakers"), body = dressed && n % 2 === 0; // the body moves less than the face, so check it less often
          const p = look(f, c, performance.now(), body); p.face = calm(old?.face, p.face); p.pose = body ? calm(old?.pose, p.pose) : dressed ? old?.pose || null : null; old = p;
          if (n % 30 === 0) light = lightOf(c); if (n++ % 4 === 0) hair = has("tee", "hoodie") ? hairMask(f, c) : null;
          scene = { img: c, w: c.width, h: c.height, light, hair, ...p }; tell(paint(scene, live));
        } catch { /* skip this frame */ }
      }
      requestAnimationFrame(step);
    };
    step();
  }

  /* ---------- Page ---------- */
  function load(arg) {
    if (!arg) return; const l = LOOKS.find((x) => x.id === arg);
    let ids = (l ? l.items : arg.split("+")).filter((id) => prod(id)?.wear);
    if (ids.length && !MEMBER.canWear(ids)) ids = [...(MEMBER.free || [])]; // out of free try-ons, so show the one they had
    T.items = ids; T.close = T.items.length > 0 && T.items.every(isFace); T.adj = {}; T.sel = T.items[0] || null;
  }
  function page(arg) {
    if (MEMBER.ready && T.arg !== arg) { T.arg = arg; load(arg); } if (T.model === null) T.model = BY_SKIN[mySkin()] ?? 1;
    return `<h1>Try it on</h1><div class="try"><section>
    <div id="stage" class="stage"><canvas id="fit" width="${W}" height="${H}" role="img" aria-label="Try-on preview"></canvas><canvas id="walk" width="${W}" height="${H}" role="img" aria-label="Your outfit walking down an AI-made runway" hidden></canvas><p id="stagewait" role="status" hidden></p></div>
    <p id="trynote" class="banner" role="status" hidden></p>
    <div id="runwaybox" class="runwaybox"></div>
    <div class="row center" id="models" role="group" aria-label="Choose a model">${MODELS.map(([m, l], i) => `<button type="button" class="modelpick" data-act="model" data-arg="${i}" aria-label="Model with ${l}"><img src="tryon/p${m}.webp" alt="" width="56" height="56"></button>`).join("")}</div>
    <div class="row center">${btn("Use camera", "camera", "", "small")}<label class="btn small quiet file">Use my photo<input id="file" type="file" accept="image/*"></label></div>
    <p id="cammsg" class="fine" role="status">To place makeup and clothes, glo finds your face and body on this device. Nothing is saved or sent.</p></section>
    <section><div class="toggle" role="group" aria-label="Zoom"><button type="button" data-act="zoom" data-arg="1">Close up</button><button type="button" data-act="zoom" data-arg="0">Full outfit</button></div>
    <div id="trygate" class="adjust trygate"></div>
    <div id="adjust"></div>
    <h2>From people’s profiles</h2><div class="strip" id="looklist"></div>
    <h2>One at a time</h2><div class="strip" id="trylist"></div></section></div>
    <p class="fine">The models are AI-made, not real people. Clothes are lookalikes, not photos of the real products, so color, fit and size will differ.</p>`;
  }
  function marks() {
    if (!$("#fit")) return;
    document.querySelectorAll('[data-act="zoom"]').forEach((b) => b.setAttribute("aria-pressed", (b.dataset.arg === "1") === T.close)); $(".try .toggle").hidden = T.src === "camera";
    document.querySelectorAll(".modelpick").forEach((b) => b.setAttribute("aria-pressed", T.src === "model" && +b.dataset.arg === T.model));
    const shut = (ids) => (MEMBER.locked(ids) ? { c: "shut", i: `<i class="shutmark">${icon("lock")}<span class="sr">Members only: </span></i>` } : { c: "", i: "" });
    $("#looklist").innerHTML = LOOKS.filter((l) => canTry(l.items)).map((l) => { const s = shut(l.items.filter((id) => prod(id).wear)); return `<button type="button" class="${s.c}" data-act="trylook" data-arg="${l.id}">${s.i}${avatar(person(l.by).look)}<span>${l.title}</span></button>`; }).join("");
    $("#trylist").innerHTML = PRODUCTS.filter((p) => p.wear).map((p) => { const s = shut([p.id]); return `<button type="button" class="${s.c}" data-act="wear" data-arg="${p.id}" aria-pressed="${T.items.includes(p.id)}">${s.i}${lazy(p)}<span>${p.brand} ${p.name}</span></button>`; }).join("");
    const g = MEMBER.gate(); $("#trygate").innerHTML = g; $("#trygate").hidden = !g; $("#runwaybox").innerHTML = RUNWAY.box(T.src);
    const p = T.sel && prod(T.sel), a = p && adj(p.id), slide = (k, l, lo, hi) => `<label for="size">${l}</label><input id="size" data-key="${k}" type="range" min="${lo}" max="${hi}" step="0.05" value="${a[k]}">`;
    $("#adjust").innerHTML = p ? `<div class="adjust"><h2>${p.brand} ${p.name}</h2>${p.wear === "waves" ? "" : isFace(p.id) ? slide("a", "Strength", .2, 1.8) : `${slide("s", "Size", .8, 1.3)}<div class="row">${[["Left", "-1,0"], ["Right", "1,0"], ["Up", "0,-1"], ["Down", "0,1"]].map(([l, v]) => btn(l, "nudge", v, "small quiet")).join("")}</div>`}${SHADES.row(p.id, T.shade[p.id])}
    <div class="row">${S.basket.includes(p.id) ? `<a class="btn small" href="#basket">In your basket</a>` : btn(`Add for ${money(p.price)}`, "add", p.id, "small")}${btn("Take off", "wear", p.id, "small quiet")}</div></div>` : MEMBER.level > 0 ? `<p class="adjust">Pick a look or an item below.</p>` : "";
  }
  const refresh = () => { RUNWAY.stop(); marks(); return draw(); };
  // Shows what a membership adds instead of putting the item on.
  const refuse = () => { toast(MEMBER.ready ? "Join Level 1 to try on more" : "Checking your membership. Try again in a moment."); $("#trygate").scrollIntoView({ block: "center", behavior: "smooth" }); };
  const zoom = (close) => { T.close = close; };
  document.addEventListener("input", (e) => { if (e.target.id === "size" && T.sel) { adj(T.sel)[e.target.dataset.key] = +e.target.value; RUNWAY.stop(); draw(); } });
  document.addEventListener("change", (e) => { if (e.target.id !== "file" || !e.target.files[0]) return; const f = e.target.files[0]; e.target.value = ""; photo(f); });
  window.addEventListener("pagehide", stop);

  return {
    page, refresh, sprite, marks, src: () => T.src, shown() { if (T.src === "camera" && !T.stream) T.src = "model"; refresh(); }, // called after the page is drawn
    leave() { stop(); T.src = "model"; scene = null; turn++; }, // forgets the visitor's photo
    clear() { T.items = []; T.arg = undefined; T.model = null; T.adj = {}; T.shade = {}; }, skin,
    forget() { T.shade = {}; T.arg = undefined; if (T.src === "model") T.model = null; }, // new shade answers
    actions: {
      camera, model(i) { stop(); T.src = "model"; T.model = +i; wait(""); say("Showing an AI-made model."); refresh(); },
      zoom(z) { zoom(z === "1"); refresh(); },
      trylook(id) { if (!MEMBER.canWear(LOOKS.find((l) => l.id === id).items.filter((x) => prod(x).wear))) return refuse(); load(id); refresh(); $("#stage").scrollIntoView({ block: "center" }); },
      wear(id) {
        if (!T.items.includes(id) && !MEMBER.canWear([id])) return refuse();
        if (T.items.includes(id)) T.items = T.items.filter((x) => x !== id);
        else { // one of each kind, and a hoodie replaces a tee
          const k = kind(id), same = (w) => w === k || (["tee", "hoodie"].includes(w) && ["tee", "hoodie"].includes(k));
          T.items = [...T.items.filter((x) => !same(kind(x))), id]; if (!isFace(id)) zoom(false);
        }
        T.sel = T.items.includes(id) ? id : T.items.at(-1) || null; refresh();
      },
      tryshade(v) { const [id, name] = v.split("|"); T.shade[id] = name; refresh(); },
      seeshade(v) { const [id, name] = v.split("|"); T.shade[id] = name; T.arg = undefined; if (T.src === "model") T.model = null; location.hash = `tryon/${id}`; }, // from "Find your shades"
      nudge(v) { const [x, y] = v.split(",").map(Number), a = adj(T.sel); a.x += x * 6; a.y += y * 6; draw(); },
    },
  };
})();
