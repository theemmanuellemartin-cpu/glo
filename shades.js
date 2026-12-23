// "Find your shades", for Level 2: a few questions about skin, then the best real shade of each makeup product that has a shade list.
// The shades are in data.js under SHADE_LISTS. The matching is simple rules (see "score"), not advice from the brands.
// Answers are saved with the style answers (quiz.js). A selfie is only read on the visitor's device, in tryon.js. Loaded before app.js.
const SHADES = (() => {
  const ASK = [
    { id: "veins", q: "What color are the veins on your wrist?", hint: "Look in daylight, by a window. On deeper skin they can be hard to see, so it’s fine if you can’t tell.", options: ["blue or purple", "green", "a mix of both", "I can’t tell"] },
    { id: "jewelry", q: "Which jewelry looks better on you?", options: ["silver", "gold", "both", "not sure"] },
    { id: "cloth", q: "Which looks better next to your face?", hint: "Hold up a white T-shirt or a sheet of paper, then something cream.", options: ["bright white", "cream", "both", "not sure"] },
    { id: "look", q: "How do you like your makeup?", options: ["soft and natural", "bright and bold"] },
  ];
  const WARM = ["green", "gold", "cream"], COOL = ["blue or purple", "silver", "bright white"], BLANK = ["I can’t tell", "not sure"];
  const UNDER = { w: "warm", c: "cool", n: "neutral" };
  let draft = null, editing = false, selfie = "", reading = 0; // draft: answers not sent yet, kept in case the page redraws

  const lists = () => PRODUCTS.filter((p) => SHADE_LISTS[p.id]);
  const list = (id) => (SHADE_LISTS[id]?.list || []).map(([name, note, hex, tone, from, to, wear, end]) => ({ name, note, hex, tone, from, to, wear, end }));
  // Keeps only answers that still exist. Null unless every question has one.
  const clean = (a) => (a && Number.isInteger(a.skin) && SKINS[a.skin] && ASK.every((x) => x.options.includes(a[x.id])) ? { skin: a.skin, ...Object.fromEntries(ASK.map((x) => [x.id, a[x.id]])) } : null);
  const mine = () => (MEMBER.level > 1 ? clean(S.shade) : null);
  const skinName = (a) => NAMES[SKINS[a.skin]].toLowerCase();

  /* ---------- Matching ---------- */
  const votes = (a) => [a.veins, a.jewelry, a.cloth].filter((x) => !BLANK.includes(x)).map((x) => (WARM.includes(x) ? 1 : COOL.includes(x) ? -1 : 0));
  function undertone(a) { const v = votes(a), t = v.length ? v.reduce((x, y) => x + y, 0) / v.length : 0; return t >= .5 ? "w" : t <= -.5 ? "c" : "n"; }
  const rgb = (hex) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16));
  const apart = (a, b) => Math.hypot(...rgb(a).map((v, i) => v - rgb(b)[i]));
  const outside = (s, skin) => Math.max(0, s.from - skin, skin - s.to);
  // Undertone and skin tone count the most, then soft or bold. Ties go to the shade made for skin closest to theirs.
  function score(s, a, skinlike) {
    const u = undertone(a), tone = s.tone.includes(u) ? (s.tone.length > 1 ? 2.6 : 3) : u === "n" || s.tone.includes("n") ? 1.5 : 0;
    const wear = !skinlike && s.wear === (a.look === "soft and natural" ? "soft" : "bold") ? 2 : 0;
    return tone + 3 - outside(s, a.skin) * (skinlike ? 4 : 2) + wear - Math.abs((s.from + s.to) / 2 - a.skin) * .1 - (skinlike ? apart(s.hex, SKINS[a.skin]) / 200 : 0);
  }
  const ranked = (id, a) => { const skinlike = SHADE_LISTS[id].skinlike; return list(id).map((s) => ({ ...s, score: score(s, a, skinlike) })).sort((x, y) => y.score - x.score); };
  const best = (id) => { const a = mine(); return a && SHADE_LISTS[id] ? ranked(id, a)[0] : null; };
  function reasons(s, a, skinlike) {
    const u = undertone(a), out = [];
    if (s.tone.includes(u)) out.push(u === "n" ? "Neutral, like your undertone" : `Has a ${UNDER[u]} side, like your undertone`);
    else if (s.tone.includes("n")) out.push("Neutral, so it works with any undertone");
    else if (u === "n") out.push(`A little ${UNDER[s.tone]}, which a neutral undertone can wear`);
    else out.push(`More ${UNDER[s.tone[0]]} than you, but the closest one they make`);
    out.push(outside(s, a.skin) ? `The nearest one to ${skinName(a)} skin that they make` : skinlike ? "Close to your skin tone, so the glow blends in" : `Shows up well on ${skinName(a)} skin`);
    if (s.wear && s.wear === (a.look === "soft and natural" ? "soft" : "bold")) out.push(`${cap(s.wear)}, the way you like it`);
    return out;
  }

  /* ---------- Links and small pieces for other pages ---------- */
  // The store page for the exact shade, where the store has one. Links that earn glo a cut still come first: see buy.js.
  function link(p) {
    const s = p.store ? null : best(p.id), l = SHADE_LISTS[p.id]; if (!s?.end || !l.link) return "";
    return l.link + s.end + (l.unscented?.includes(s.end) && QUIZ.answers().includes("fragrance-free please") ? "-unscented" : "");
  }
  const dot = (hex) => `<i class="shadedot" style="background:${hex}"></i>`;
  const line = (p) => { const s = best(p.id); return s ? `<p class="yourshade">${dot(s.hex)}<span>Your shade: ${esc(s.name)}</span></p>` : ""; };
  const summary = (a) => `${cap(skinName(a))} skin, ${UNDER[undertone(a)]} undertone`;
  function teaser() { // on For you, for members
    if (MEMBER.level < 2) return ""; const a = mine();
    return `<section class="shadetease">${icon("shades")}<div><h2>${a ? "Your shades" : "Which shade is yours?"}</h2><p>${a ? `${summary(a)}. See your best shade of all ${lists().length} products.` : "Answer five quick questions and see your best shade of blush, lip color and glow."}</p></div><a class="btn small" href="#shades">${a ? "See them" : "Find my shades"}</a></section>`;
  }
  // Under the picture on Try on: the shades of whatever is picked. chosen is the one being shown.
  const colored = (id) => !!SHADE_LISTS[id] && !SHADE_LISTS[id].skinlike; // the glow looks the same in every shade
  function row(id, chosen) {
    if (!SHADE_LISTS[id]) return "";
    if (MEMBER.level < 2) return MEMBER.ready ? `<p class="fine">Not sure which shade to get? <a href="#shades">Level 2 finds yours</a>.</p>` : "";
    const top = best(id), ask = `<a href="#shades">Find your shade</a>`; if (!colored(id)) return `<p class="fine">${top ? `Your shade: ${esc(top.name)}. The glow looks the same here in every shade.` : ask}</p>`;
    const now = list(id).find((s) => s.name === chosen) || top;
    return `<div class="shaderow" role="group" aria-label="Shades">${list(id).map((s) => `<button type="button" data-act="tryshade" data-arg="${esc(`${id}|${s.name}`)}" aria-pressed="${s.name === now?.name}" aria-label="${esc(s.name)}, ${s.note}${s.name === top?.name ? ", your best match" : ""}">${dot(s.hex)}</button>`).join("")}</div>
      <p class="fine shadename">${now ? `<b>${esc(now.name)}</b>, ${now.note}. ${now.name === top?.name ? "Your best match." : ""}` : "Tap a color to try it."} ${top ? "" : ask}</p>`;
  }

  /* ---------- The page ---------- */
  const LEAD = "Answer five quick questions and see the best shade for you in popular blushes, lip colors and glow from rhode, Rare Beauty, e.l.f. and Summer Fridays.";
  function page() {
    if (MEMBER.level < 2) return MEMBER.ready ? MEMBER.locks("Find your shades", `${LEAD} Then try your shades on.`) : `<h1>Find your shades</h1><p>Checking your membership.</p>`;
    return mine() && !editing ? results(mine()) : form(draft || clean(S.shade) || {});
  }
  const problem = (id) => `<p class="error" id="${id}-error" role="alert" hidden>Pick one to carry on.</p>`;
  const form = (a) => `<h1>Find your shades</h1><p class="lead">${LEAD}</p>
    <form id="shadeform" class="form lo-sensitive" novalidate>
      <fieldset data-q="skin"><legend>Which is closest to your skin?</legend><p class="hint">Look at your cheek or neck in daylight, with no makeup on.</p>
        <div class="tones">${SKINS.map((c, i) => `<label><input type="radio" name="skin" value="${i}" ${a.skin === i ? "checked" : ""}><span class="tone" style="background:${c}"></span><span>${NAMES[c]}</span></label>`).join("")}</div>
        <div class="selfie"><label class="btn small quiet file">Use a selfie to help<input id="shadefile" type="file" accept="image/*"></label><p class="fine" id="selfiesay" role="status">${selfie || "Your photo stays on this device. It’s never sent or saved."}</p></div>${problem("skin")}</fieldset>
      ${ASK.map((x) => `<fieldset data-q="${x.id}"><legend>${x.q}</legend>${x.hint ? `<p class="hint">${x.hint}</p>` : ""}${chips(x.id, x.options, [a[x.id]], false)}${problem(x.id)}</fieldset>`).join("")}
      <div class="row"><button class="btn">See my shades</button>${mine() ? btn("Keep my old answers", "shadeback", "", "quiet") : ""}</div>
      <p class="fine">Your answers are saved to your account, and only you can see them.</p></form>`;

  function card(p, a) {
    const { skinlike } = SHADE_LISTS[p.id], all = ranked(p.id, a), s = all[0], also = all.slice(1).filter((x) => x.score > s.score - 2.2 && !outside(x, a.skin)).slice(0, 2), store = p.store || p.brand, tryable = colored(p.id);
    const pill = (x) => `${dot(x.hex)}${esc(x.name)}`;
    return `<li><div class="shadepic"><div class="tile">${art(p)}</div><span class="smear" style="background:${s.hex}"></span></div>
      <div><p class="brand">${p.brand} ${p.name}, ${money(p.price)}</p><h3>${esc(s.name)}</h3>${s.note ? `<p>${cap(s.note)}</p>` : ""}
      <ul class="why">${reasons(s, a, skinlike).map((w) => `<li>${w}</li>`).join("")}</ul></div>
      <div class="shadeacts">${also.length ? `<div class="alsogood"><span>Also good:</span>${also.map((x) => (tryable ? `<button type="button" data-act="seeshade" data-arg="${esc(`${p.id}|${x.name}`)}">${pill(x)}<span class="sr">, try it on</span></button>` : `<span class="pill">${pill(x)}</span>`)).join("")}</div>` : ""}
      <div class="row">${tryable ? btn("Try it on", "seeshade", `${p.id}|${s.name}`, "small").replace("<button", `<button aria-label="Try on ${esc(s.name)}"`) : ""}${S.basket.includes(p.id) ? `<a class="btn small on" href="#basket">In your tote</a>` : btn("Add", "add", p.id, "small quiet").replace("<button", `<button aria-label="Add ${p.brand} ${p.name}"`)}<a class="btn small quiet" ${BUY.attrs(p)}>See at ${store}<span class="sr"> (opens a new tab)</span></a></div>
      <p class="fine">Choose ${esc(s.name)} when you get to the store.</p>${BUY.cut(p)}</div></li>`;
  }
  const HELP = { w: "Warm means a hint of gold or peach under your skin.", c: "Cool means a hint of pink or blue under your skin.", n: "Neutral means a mix of warm and cool, so most shades can work." };
  function results(a) {
    const guess = !votes(a).length, u = undertone(a);
    return `<h1>Your shades</h1><section class="shadesum lo-sensitive"><span class="tone" style="background:${SKINS[a.skin]}"></span><div><h2>${summary(a)}</h2><p>${guess ? "You weren’t sure about your undertone, so these are safe picks for most people. Check your wrist by a window to narrow it down." : HELP[u]}</p>${btn("Change my answers", "shadeedit", "", "small")}</div></section>
      <ul class="shadelist">${lists().map((p) => card(p, a)).join("")}</ul>
      <p class="fine">These are a starting point, so wear whatever you love. glo picks them with its own simple rules, not advice from the brands. Screens and lighting change how colors look, and brands change their shades. If you can, test one in a store or check that you can return it.</p>`;
  }

  /* ---------- Answering ---------- */
  function read(f) { const d = new FormData(f), out = {}; if (d.get("skin") !== null) out.skin = +d.get("skin"); ASK.forEach((x) => { if (d.get(x.id)) out[x.id] = d.get(x.id); }); return out; }
  const mark = (id, bad) => { const box = $(`#${id}-error`); if (box) box.hidden = !bad; };
  const say = (t) => { selfie = t; const el = $("#selfiesay"); if (el) el.textContent = t; };
  async function look(file) {
    const me = ++reading; say("Looking at your photo. The first time takes a little longer.");
    try {
      const skin = await TRY.skin(file); if (me !== reading || !$("#shadeform")) return;
      const box = $(`#shadeform [name="skin"][value="${skin}"]`); box.checked = true; draft = read($("#shadeform")); mark("skin", false);
      say(`That looks closest to ${NAMES[SKINS[skin]]}. Light can fool a photo, so change it if it’s not right.`);
    } catch (e) { if (me === reading) say(e.message); }
  }
  document.addEventListener("change", (e) => { if (e.target.id !== "shadefile" || !e.target.files[0]) return; const f = e.target.files[0]; e.target.value = ""; look(f); });
  document.addEventListener("input", (e) => {
    const f = e.target.closest("#shadeform"); if (!f || e.target.type === "file") return;
    draft = read(f); mark(e.target.name, false);
    if (e.target.name === "skin") { reading++; say(""); } // their own pick beats the photo's
  });
  document.addEventListener("submit", (e) => {
    const f = e.target; if (f.id !== "shadeform") return;
    e.preventDefault(); const a = read(f), missing = ["skin", ...ASK.map((x) => x.id)].filter((id) => a[id] === undefined);
    ["skin", ...ASK.map((x) => x.id)].forEach((id) => mark(id, missing.includes(id)));
    if (missing.length) { $(`[name="${missing[0]}"]`, f).focus(); $(`[data-q="${missing[0]}"]`, f).scrollIntoView({ block: "center" }); return; }
    S.shade = clean(a); done(); TRY.forget(); render(true);
  });
  function done() { draft = null; editing = false; selfie = ""; reading++; }

  return { page, clean, best, link, line, teaser, row, list, colored, mine, undertone, ranked, clear: done,
    actions: { shadeedit() { editing = true; render(true); }, shadeback() { done(); render(true); } } };
})();
