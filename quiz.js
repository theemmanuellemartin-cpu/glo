// "Find your match": four short forms. Each one lights part of the bulb, and the fourth turns it on.
// Everyone who logs in, or continues as a guest, has to finish them before the rest of glo opens. See "locked" below.
// With an account the answers are saved (netlify/functions/style.mjs), so nobody has to do this twice.
// Loaded before app.js, which draws the pages. The words in "options" match the "for" lists in data.js.
const QUIZ = (() => {
  const GROUPS = [
    { id: "hair", name: "Hair", art: "curl", cat: "hair", ask: [
      { id: "type", q: "What’s your hair like?", one: true, options: ["straight", "wavy", "curly", "coily", "locs", "braids or twists", "covered"] },
      { id: "length", q: "How long is it?", one: true, options: ["short", "medium", "long", "extra long"] },
      { id: "want", q: "What do you want for it?", options: ["heatless curls", "quick styles", "shine", "less frizz", "beachy waves", "scalp care"] },
      { id: "time", q: "How long do you like to spend on it?", one: true, options: ["under 5 minutes", "about 15 minutes", "I take my time"] },
      { id: "endofday", q: "How is it by the end of the day?", one: true, options: ["still soft", "dry and frizzy", "oily at the roots", "tangled"] },
      { id: "styles", q: "How do you usually wear it?", options: ["down", "ponytails", "buns", "half up", "protective styles", "under a scarf or hat"] },
      { id: "wash", q: "How often do you wash it?", one: true, options: ["most days", "a few times a week", "once a week", "less than once a week"] },
      { id: "heat", q: "Do you use hot tools?", one: true, options: ["no heat", "now and then", "heat most days"] },
      { id: "add", q: "What do you like to put in it?", options: ["claw clips", "ribbons", "headbands", "scrunchies", "beads or cuffs", "nothing extra"] }] },
    { id: "skincare", name: "Skincare", art: "pump", cat: "skincare", ask: [
      { id: "feel", q: "How does your skin usually feel?", one: true, options: ["dry", "oily", "in between", "not sure"] },
      { id: "want", q: "What do you want help with?", options: ["washing my face", "sun protection", "soft lips", "everyday moisture", "spots", "glowing skin"] },
      { id: "steps", q: "How many steps feels right?", one: true, options: ["one or two", "three or more", "no idea yet"] },
      { id: "scent", q: "Do you like scented products?", one: true, options: ["fragrance-free please", "a scent is fine"] },
      { id: "smell", q: "Which scents do you like?", options: ["vanilla", "fruity", "honey", "fresh and herbal"] },
      { id: "clock", q: "When do you do your skincare?", one: true, options: ["mornings", "bedtime", "morning and night", "when I remember"] },
      { id: "texture", q: "Which textures do you like?", options: ["light and watery", "rich and creamy", "milky", "oils", "face mists"] },
      { id: "sun", q: "How much are you outside?", one: true, options: ["mostly indoors", "outside a little", "outside a lot"] },
      { id: "treats", q: "What else do you like?", options: ["body mist", "lip masks", "face masks", "hand care"] }] },
    { id: "makeup", name: "Makeup", art: "tint", cat: "makeup", ask: [
      { id: "level", q: "How much do you like to wear?", one: true, options: ["just starting", "a little", "a full look"] },
      { id: "want", q: "What do you want to try?", options: ["lip color", "blush", "glow", "makeup that lasts"] },
      { id: "finish", q: "Which finish is more you?", one: true, options: ["barely there", "dewy", "bold"] },
      { id: "when", q: "When would you wear it?", options: ["every day", "weekends", "special events"] },
      { id: "base", q: "What do you like on your skin?", options: ["bare skin", "a little coverage", "more coverage", "primer"] },
      { id: "lips", q: "What do you like on your lips?", options: ["balm", "lip tint", "shiny lips", "lip liner"] },
      { id: "cheeks", q: "Which kind of blush do you like?", options: ["cream blush", "liquid blush", "powder blush"] },
      { id: "eyes", q: "What about your eyes?", options: ["mascara", "eyeliner", "eyeshadow", "brows", "bare eyes"] },
      { id: "minutes", q: "How long do you have to do it?", one: true, options: ["2 minutes", "10 minutes", "as long as it takes"] },
      { id: "tools", q: "How do you put it on?", options: ["fingers", "brushes", "a sponge or puff"] }] },
    { id: "outfit", name: "Outfit", art: "tee", cat: "clothing", ask: [
      { id: "vibes", q: "Which words sound like you?", options: VIBES },
      { id: "wear", q: "What do you wear most?", options: ["tees", "tanks", "hoodies", "cardigans", "jeans", "sweatpants", "skirts", "sneakers"] },
      { id: "fit", q: "How do you like clothes to fit?", options: ["baggy", "relaxed", "fitted"] },
      { id: "colors", q: "Which colors do you reach for?", options: ["neutrals", "black", "white", "browns", "pinks", "reds", "purples", "blues", "greens", "yellows"] },
      { id: "where", q: "Where will you wear it most?", options: ["school", "going out", "sports", "at home"] },
      { id: "extras", q: "Which accessories do you like?", options: ["bags", "jewelry", "sunglasses", "hair clips"] },
      { id: "shoes", q: "Besides sneakers, which shoes do you like?", options: ["ballet flats", "boots", "sandals", "slides"] },
      { id: "carry", q: "What do you carry?", options: ["a tote", "a crossbody", "a shoulder bag", "a belt bag", "a water bottle"] },
      { id: "metal", q: "Gold or silver?", options: ["gold jewelry", "silver jewelry", "no jewelry"] },
      { id: "logos", q: "How do you feel about logos?", one: true, options: ["love a logo", "small logos only", "no logos"] },
      { id: "matters", q: "What matters most in an outfit?", options: ["comfort", "looking put together", "standing out", "wearing it on repeat"] },
      { id: "weather", q: "What’s the weather like where you live?", one: true, options: ["hot most of the year", "cold winters", "a bit of everything"] },
      { id: "spending", q: "How do you like to shop?", one: true, options: ["small treats", "saving up for one thing", "a mix of both"] }] },
  ];
  // The stops on the budget slider: small steps at the start, where most budgets are, then bigger ones.
  const upTo = (from, to, by) => Array.from({ length: (to - from) / by }, (_, i) => from + by * (i + 1));
  const BUDGETS = [15, ...upTo(15, 100, 5), ...upTo(100, 300, 10), ...upTo(300, 1000, 50), ...upTo(1000, 5000, 250)];
  const budgetStep = (n) => BUDGETS.reduce((best, b, i) => (Math.abs(b - n) < Math.abs(BUDGETS[best] - n) ? i : best), 0);
  let open = null, picked = {}, setup = false, begun = false, leaving; // picked: answers not sent yet, kept in case the page redraws
  const group = (id) => GROUPS.find((g) => g.id === id);
  const all = () => S.lit.length === GROUPS.length;
  const next = () => GROUPS.find((g) => !S.lit.includes(g.id))?.id || null;
  const answers = () => Object.values(S.quiz).flatMap((a) => Object.values(a).flat());
  // The answers that a product or creator suits, used to rank them and to say why.
  const shared = (x) => (S.matched ? (x.for || []).filter((t) => answers().includes(t)) : []);
  const status = () => (all() ? "Fully on" : `${S.lit.length} of ${GROUPS.length} parts glowing`);

  /* ---------- The bulb. Its colors and timing are in styles.css under "Lightbulb". ---------- */
  const GLASS = "M120 30C70 30 36 66 36 112c0 34 20 52 34 72 9 13 14 24 16 36h68c2-12 7-23 16-36 14-20 34-38 34-72 0-46-34-82-84-82Z";
  const SPOTS = { hair: [84, 82, "pink"], skincare: [156, 82, "yellow"], makeup: [88, 150, "yellow"], outfit: [152, 150, "pink"] };
  const RAYS = [-120, -90, -60, -30, 0, 30, 60, 90, 120].map((a) => `<path d="M120 0v-24" transform="rotate(${a} 120 112)"/>`).join("");
  const bulb = () => `<svg id="bulb" class="bulb ${all() ? "full" : ""}" style="--lit:${S.lit.length}" viewBox="-60 -50 360 350" role="img" aria-label="Lightbulb. ${status()}.">
    <defs><clipPath id="glassclip"><path d="${GLASS}"/></clipPath>
      <filter id="bulbblur" x="-60%" y="-60%" width="220%" height="220%"><feGaussianBlur stdDeviation="17"/></filter>
      <radialGradient id="bulbfull" cx="50%" cy="48%" r="62%"><stop offset="0" stop-color="#fffbe6"/><stop offset=".38" stop-color="#ffe07a"/><stop offset=".72" stop-color="#ffbfae"/><stop offset="1" stop-color="#ff9fbd"/></radialGradient>
      <radialGradient id="bulbhalo"><stop offset="0" stop-color="#ffe07a" stop-opacity=".9"/><stop offset=".55" stop-color="#ff9fbd" stop-opacity=".5"/><stop offset="1" stop-color="#ff9fbd" stop-opacity="0"/></radialGradient></defs>
    <circle class="halo" cx="120" cy="112" r="165" fill="url(#bulbhalo)"/>
    <g class="rays">${RAYS}</g>
    <path class="glass" d="${GLASS}"/>
    <g clip-path="url(#glassclip)"><g filter="url(#bulbblur)">${Object.entries(SPOTS).map(([id, [x, y, c]]) => `<circle class="spot ${c} ${S.lit.includes(id) ? "on" : ""}" data-spot="${id}" cx="${x}" cy="${y}" r="46"/>`).join("")}</g>
      <path class="fullglow" d="${GLASS}" fill="url(#bulbfull)"/></g>
    <path class="filament" d="M104 220v-42c0-26-22-30-22-52 0-22 28-24 38-4 10-20 38-18 38 4 0 22-22 26-22 52v42"/>
    <path class="outline" d="${GLASS}"/><path class="shine" d="M58 108c1-26 16-45 38-53"/>
    <g class="cap"><path d="M84 220h72v16H84ZM86 236h68v16H86ZM90 252h60v14H90Z"/><path d="M104 266h32c0 14-32 14-32 0Z"/></g></svg>`;

  /* ---------- What sits beside it ---------- */
  const tabs = () => GROUPS.map((g) => { const on = S.lit.includes(g.id); return `<button type="button" class="${on ? "lit" : ""}" data-act="group" data-arg="${g.id}" ${open === g.id ? 'aria-current="step"' : ""}>${art({ art: g.art, c: on ? "#ffe07a" : "#fbf9f5" })}<span>${g.name}</span><small>${on ? "Glowing" : "To do"}</small></button>`; }).join("");
  const form = (g) => { const a = picked[g.id] || { ...S.quiz[g.id], ...(g.id === "outfit" ? { vibes: S.vibes } : {}) };
    return `<form id="groupform" class="form" data-group="${g.id}" aria-labelledby="grouphead"><h2 id="grouphead" tabindex="-1">${g.name}${g.id === "outfit" ? " and accessories" : ""}</h2><p class="hint">${g.ask.length} quick questions. Answer at least one and skip any you like. More answers mean better picks.</p>
      ${g.ask.map((x) => `<fieldset><legend>${x.q}</legend>${chips(x.id, x.options, a[x.id] || [], !x.one)}</fieldset>`).join("")}</form>`; };
  // Kept outside the form so it can stay on screen on phones. The button still sends the form.
  const buttons = () => { if (!open) return ""; const g = group(open);
    return `<p class="error" id="group-error" role="alert" hidden>Pick at least one answer, or choose “Not for me”.</p>
      <div class="row"><button class="btn glowbtn" form="groupform">${S.lit.includes(open) ? "Save" : S.lit.length === GROUPS.length - 1 ? "Turn the light on" : `Light up ${g.name.toLowerCase()}`}</button>${btn("Not for me", "skipgroup", open, "quiet")}</div>`; };
  const result = () => { const m = matches()[0]; return `<section class="result"><h2 id="grouphead" tabindex="-1">You’re all lit up</h2>
    <div class="resultmatch">${avatar(m.c.look)}<div><h3>${m.c.name} is your closest match</h3><ul class="why">${m.why.map((w) => `<li>${w}</li>`).join("")}</ul></div></div>
    <div class="row"><a class="btn" href="#home">See my picks</a><a class="btn quiet" href="#profile/${m.c.id}">See their looks</a></div><p class="fine">Tap a group to change your answers.</p></section>`; };
  const panel = () => (open ? form(group(open)) : result());
  const basics = () => `<div class="form"><fieldset><legend>What are you after?</legend>${chips("goal", GOALS, [S.goal], false)}</fieldset>
      <div class="field"><label for="budget">What’s your budget? <output id="budgetout">${money(S.budget)}</output></label><input id="budget" type="range" min="0" max="${BUDGETS.length - 1}" step="1" value="${budgetStep(S.budget)}" aria-valuetext="${money(S.budget)}"><p class="ends"><span>${money(BUDGETS[0])}</span><span>${money(BUDGETS.at(-1))}</span></p></div></div>`;
  const room = () => `<div class="room ${all() ? "full" : ""}" id="room">${bulb()}<p id="bulbstatus">${status()}</p></div>`;

  /* ---------- The page after logging in: a start screen, one form at a time, then the light and on to For you ---------- */
  const LIT_FOR = 4500; // how long the lit bulb stays up before For you opens
  const lit = () => `<section class="litup"><h2 id="grouphead" tabindex="-1">You’re all lit up</h2><p>Opening your picks…</p><a class="btn" href="#home">Continue</a></section>`;
  function setupPage() {
    const start = !begun && !S.lit.length;
    return `<div class="quiz ${all() ? "done" : start ? "start" : ""}">${room()}
      <div class="quizside">${start
        ? `<h1>First, light up your glo</h1><p class="lead">Four forms, then you’re in. Skip any question you like. Each form adds some glow, and the last one turns the light on.</p><div id="basics">${basics()}</div>`
        : `<h1 class="sr">Light up your glo</h1><div class="groups" id="groups" role="group" aria-label="Forms">${tabs()}</div><div id="grouppanel">${all() ? lit() : panel()}</div>`}</div>
      <div id="groupactions">${start ? `<div class="row">${btn("Start", "startforms", "", "glowbtn")}</div>` : buttons()}</div></div>
    ${ACCOUNT.user() ? `<details class="leaving"><summary>Membership and account</summary><p><a href="#membership">Manage your membership</a></p>${ACCOUNT.settings()}</details>` : ""}`;
  }
  // The menu and the rest of glo arrive by themselves. Replaces this page, so Back doesn't return to it.
  function moveOn() { clearTimeout(leaving); leaving = setTimeout(() => { if (setup && all() && route()[0] === "match") location.replace("#home"); }, LIT_FOR); }

  function page() {
    if (!open || S.lit.includes(open)) open = next();
    if (setup) return setupPage();
    return `<h1>Light up your glo</h1><p class="lead">Four forms, all about you. Each one adds some glow, and the last one turns the light on.</p>
    <div class="quiz">${room()}
      <div class="quizside"><div class="groups" id="groups" role="group" aria-label="Forms">${tabs()}</div><div id="grouppanel">${panel()}</div></div><div id="groupactions">${buttons()}</div></div>
    <section id="basics"><h2>Your goal and budget</h2><p>These help pick your match. Changes save as you go.</p>${basics()}</section>`;
  }

  /* ---------- Finishing a form ---------- */
  function finish(id, given) {
    const wasAll = all(), isNew = !S.lit.includes(id);
    if (given) S.quiz[id] = given; else delete S.quiz[id];
    if (id === "outfit") S.vibes = given?.vibes || [];
    delete picked[id]; if (isNew) S.lit.push(id);
    const cat = group(id).cat; S.cats = given ? [...new Set([...S.cats, cat])] : S.cats.filter((c) => c !== cat);
    if (all()) S.matched = true;
    save(); open = next();
    // Change the bulb in place, so it fades up instead of jumping.
    const el = $("#bulb"); el.style.setProperty("--lit", S.lit.length); $(`[data-spot="${id}"]`).classList.add("on");
    if (isNew) { el.classList.remove("pulse"); void el.getBoundingClientRect(); el.classList.add("pulse"); }
    if (all() && !wasAll) { el.classList.add("full", "ignite"); $("#room").classList.add("full", "ignite"); }
    el.setAttribute("aria-label", `Lightbulb. ${status()}.`); $("#bulbstatus").textContent = status();
    showPanel();
    if (setup && all()) { $(".quiz").classList.add("done"); $("#grouppanel").innerHTML = lit(); $("#grouphead").focus({ preventScroll: true }); moveOn(); }
    if (setup) return window.scrollTo(0, 0);
    $("#room").scrollIntoView({ block: "start", behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth" });
  }
  function showPanel() { $("#groups").innerHTML = tabs(); $("#grouppanel").innerHTML = panel(); $("#groupactions").innerHTML = buttons(); $("#grouphead").focus({ preventScroll: true }); }

  function read(f) { const d = new FormData(f), given = {}; group(f.dataset.group).ask.forEach((x) => { const a = d.getAll(x.id); if (a.length) given[x.id] = a; }); return given; }
  const problem = (text) => { $("#group-error").textContent = text; $("#group-error").hidden = false; };
  // One form can be "not for me", but not all four: there has to be something to match on.
  function skip(id) {
    if (GROUPS.every((g) => g.id === id || (S.lit.includes(g.id) && !S.quiz[g.id]))) { problem("Answer at least one of the four forms, so we can find your match."); return $("#groupform input").focus(); }
    finish(id, null);
  }

  /* ---------- Has to be finished first ---------- */
  // Creators, brands and memberships have their own pages, which stay open. So do the first page, where people can log out, and About, FAQ and Privacy.
  const OPEN = ["welcome", "match", "studio", "brands", "membership", "about", "faq", "privacy"];
  // Only locks once we know an account has no finished answers, so a slow or broken connection never shuts anyone out.
  const locked = () => !S.matched && !BRANDS.approved() && (ACCOUNT.user() ? loaded === ACCOUNT.user().id : S.joined);
  const blocks = (v) => locked() && !OPEN.includes(v);
  // True while the forms have the screen to themselves. Stays true on the last step, so the menu doesn't jump in as the light turns on.
  const alone = (v) => (setup = v === "match" ? setup || locked() : v === "membership" && locked());

  /* ---------- Saving to an account ---------- */
  let loaded = null, loading = null, last = "", timer;
  const bundle = () => ({ quiz: S.quiz, lit: S.lit, goal: S.goal, budget: S.budget, vibes: S.vibes, cats: S.cats, shade: S.shade });
  // Keeps only answers that still exist, in case the questions changed since they were saved.
  function clean(a) {
    const from = (x, options) => (Array.isArray(x) ? options.filter((o) => x.includes(o)) : []), quiz = {};
    for (const g of GROUPS) { const given = Object.fromEntries(g.ask.map((x) => [x.id, from(a.quiz?.[g.id]?.[x.id], x.options)]).filter(([, v]) => v.length)); if (Object.keys(given).length) quiz[g.id] = given; }
    return { quiz, lit: from(a.lit, GROUPS.map((g) => g.id)), goal: GOALS.includes(a.goal) ? a.goal : GOALS[0], budget: Math.min(BUDGETS.at(-1), Math.max(BUDGETS[0], Number(a.budget) || 60)), vibes: from(a.vibes, VIBES), cats: from(a.cats, CATS), shade: SHADES.clean(a.shade) };
  }
  // Waits a few seconds at most. If it takes longer, the answers still arrive when they're ready.
  const load = () => Promise.race([loading ||= get().finally(() => { loading = null; }), new Promise((r) => setTimeout(r, 5000))]);
  async function get() {
    const u = ACCOUNT.user(); if (!u || loaded === u.id) return;
    try {
      const { answers: kept } = await MEMBER.api("style"); if (ACCOUNT.user()?.id !== u.id) return;
      const theirs = kept && clean(kept), mine = !S.quizBy || S.quizBy === u.id, before = JSON.stringify(bundle());
      // The account's answers win, unless this tab has newer ones that didn't save, or a guest finished here first.
      const keep = mine && (!theirs || (S.quizBy && S.unsaved) || (all() && theirs.lit.length < GROUPS.length));
      if (!keep) { const f = fresh(); Object.assign(S, theirs || { quiz: f.quiz, lit: f.lit, goal: f.goal, budget: f.budget, vibes: f.vibes, cats: f.cats, shade: f.shade }); S.matched = all(); picked = {}; }
      if (keep && !S.quizBy) S.shade ||= theirs?.shade || null; // guests can’t have shades, so keep the saved ones
      S.quizBy = u.id; loaded = u.id; last = JSON.stringify(bundle());
      if (keep && S.lit.length && last !== JSON.stringify(theirs)) push();
      save(); const v = route()[0];
      if (blocks(v) || (v === "match" && locked() && !setup)) render(true);
      else if (last !== before && ["home", "creators", "profile", "basket", "match", "me", "shades"].includes(v) && !document.activeElement?.closest("#meform, #toteform")) render();
    } catch { /* nothing is locked, and this tries again next time the page loads */ }
  }
  function sync() { if (!loaded || loaded !== ACCOUNT.user()?.id) return; const now = JSON.stringify(bundle()); if (now !== last) { last = now; push(); } }
  function push() { S.unsaved = true; clearTimeout(timer); timer = setTimeout(flush, 500); }
  async function flush() {
    clearTimeout(timer); if (!S.unsaved || !loaded || loaded !== ACCOUNT.user()?.id) return;
    const sent = last; try { await MEMBER.api("style", "PUT", { answers: bundle() }); if (sent === last) { S.unsaved = false; save(); } } catch { /* tries again on the next change or visit */ }
  }
  function clear() { clearTimeout(timer); loaded = null; loading = null; clearTimeout(leaving); open = null; picked = {}; setup = begun = false; }
  document.addEventListener("visibilitychange", () => { if (document.hidden) flush(); });

  document.addEventListener("submit", (e) => {
    const f = e.target; if (f.id !== "groupform") return;
    e.preventDefault(); const given = read(f);
    if (!Object.keys(given).length) { problem("Pick at least one answer, or choose “Not for me”."); return $("input", f).focus(); }
    finish(f.dataset.group, given);
  });
  document.addEventListener("input", (e) => {
    const f = e.target.closest("#groupform"); if (f) { $("#group-error").hidden = true; picked[f.dataset.group] = read(f); }
    if (!e.target.closest("#basics")) return;
    if (e.target.name === "goal") S.goal = e.target.value;
    if (e.target.id === "budget") { S.budget = BUDGETS[+e.target.value]; $("#budgetout").textContent = money(S.budget); e.target.setAttribute("aria-valuetext", money(S.budget)); }
    save(); if (!open && !setup) $("#grouppanel").innerHTML = panel();
  });
  return { page, answers, shared, groups: GROUPS, load, sync, flush, clear, blocks, alone, locked, untouched: () => setup && !S.lit.length && !Object.keys(picked).length, actions: { group(id) { open = id; showPanel(); }, skipgroup: skip, startforms() { begun = true; render(true); } } };
})();
