// Memberships and what they unlock. The server decides the level (netlify/functions/membership.mjs); this file shows it.
// Level 1: unlimited try-ons. Level 2: the runway, finding your shades (shades.js), price drops, separate totes and questions for creators.
const MEMBER = (() => {
  const PRICE = { 1: "$1.99", 2: "$4.99" };
  const OCCASIONS = ["School", "Weekend", "Party", "Vacation", "Picture day"];
  const TRY_KEY = "glo-free-try", SEEN_KEY = "glo-drops-seen";
  const blank = () => ({ level: 0, ready: false, failed: false, practice: false, payments: null, adult: false, creator: false, paying: 0, status: null, renewsAt: null, ending: false, questions: [], prices: [], designs: {} });
  let M = blank(), asking = 0, newTote = false, busy = false;
  const stored = (k) => { try { return JSON.parse(localStorage.getItem(k)); } catch { return null; } };
  const store = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch { /* private window */ } };
  let free = stored(TRY_KEY); // the products in the one free try-on, or null when it hasn't been used

  async function api(path, method = "GET", body) {
    await Identity.refreshSession().catch(() => null); // logins last an hour, so renew it first if needed
    const r = await fetch(`/api/${path}`, { method, headers: body ? { "content-type": "application/json" } : {}, body: body && JSON.stringify(body) });
    const data = r.headers.get("content-type")?.includes("json") ? await r.json() : null;
    if (!r.ok || !data) throw Object.assign(new Error(data?.message || "That didn’t work. Check your connection and try again."), { status: r.status }); // 401: the login ran out
    return data;
  }

  /* ---------- Loading ---------- */
  // Back from Stripe: open the membership page and tidy the address.
  const back = new URLSearchParams(location.search).has("joined");
  if (back) history.replaceState(null, "", `${location.pathname}#membership`);
  let returning = back;

  async function load() {
    GAME.load();
    const me = ++asking, user = ACCOUNT.user();
    if (!user) { // guests: nothing to wait for
      M = { ...blank(), ready: true, payments: M.payments }; S.tote = null; S.totes = []; show();
      if (M.payments === null) api("membership").then((d) => { if (me === asking) { M.payments = d.payments; if (route()[0] === "membership") show(); } }).catch(() => {});
      return;
    }
    try {
      let d = await api("membership");
      for (let i = 0; returning && !d.level && i < 3; i++) { await new Promise((r) => setTimeout(r, 2000)); d = await api("membership"); }
      if (me !== asking) return;
      const welcome = returning && d.level; returning = false;
      M = { ...blank(), ...d, ready: false };
      if (d.freeTry) { free = d.freeTry; store(TRY_KEY, free); } else if (free) api("free-try", "POST", { items: free }).catch(() => {});
      const [q, p] = await Promise.all([api("questions").catch(() => []), d.level > 1 ? api("drops").catch(() => []) : [], d.level > 1 ? loadTotes() : (S.tote = null, S.totes = [])]);
      if (me !== asking) return;
      M.questions = q; M.prices = p; M.ready = true; show(); STUDIO.load(); BRANDS.load();
      if (welcome) toast(`You’re on Level ${d.level}`);
    } catch (e) { if (me === asking) { M = { ...blank(), ready: true, failed: e }; show(); STUDIO.load(); BRANDS.load(); } } // those pages don’t need the membership
  }
  // Redraws what the membership changes, but never over something being typed.
  function show() {
    drawNav(); save();
    const typing = document.activeElement?.matches?.("input:not([type=radio],[type=checkbox],[type=range]), textarea");
    if (!["welcome", "match"].includes(route()[0]) && !typing) render(); // the forms don’t depend on it
  }

  /* ---------- One free try-on ---------- */
  // True when these products can be tried on. The first time, that uses up the free one.
  function canWear(ids) {
    if (M.level > 0) return true;
    if (!M.ready || M.failed) return false;
    if (free) return ids.every((id) => free.includes(id));
    free = ids; store(TRY_KEY, free);
    if (ACCOUNT.user()) api("free-try", "POST", { items: ids }).then((d) => { free = d.freeTry || free; store(TRY_KEY, free); }).catch(() => {});
    return true;
  }
  const locked = (ids) => M.level < 1 && !!free && !ids.every((id) => free.includes(id));
  function gate() {
    if (M.level > 0) return "";
    if (!M.ready) return `<p>Checking your membership.</p>`;
    if (M.failed) return `<p>We couldn’t check your membership, so try-ons are paused.</p>${ACCOUNT.trouble(M.failed, "recheck")}`;
    if (!free) return `<h2>Your first try-on is free</h2><p>Pick a whole look or one item. After that, a membership gives you as many as you want.</p>`;
    return `<h2>That was your free try-on</h2><p>You can keep playing with this one. To try on anything else, join Level 1 for ${PRICE[1]} a month.</p><a class="btn small" href="#membership">See memberships</a>`;
  }

  /* ---------- Membership page ---------- */
  const date = (d) => new Date(d).toLocaleDateString("en-US", { month: "long", day: "numeric", year: "numeric" });
  const terms = (level) => (M.payments ? `${PRICE[level]} every month until you cancel. Cancel any time on this page.` : "Practice only. No card needed, and nothing is charged.");
  function standing() {
    if (!M.ready) return `<p class="banner">Checking your membership.</p>`;
    if (M.failed) return `<div class="banner"><p>We couldn’t check your membership.</p>${ACCOUNT.trouble(M.failed, "recheck")}</div>`;
    if (back && !ACCOUNT.user()) return `<p class="banner" role="status">Thank you. If you just paid for someone else’s membership, it’s linked to their account. They can refresh glo to see it.</p>`;
    if (M.creator) return `<div class="banner standing"><div><h2>Level 2 is free for you</h2><p>${M.paying ? `You’re a creator, so you don’t need your paid Level ${M.paying}. ${M.ending ? `It’s canceled and ends ${date(M.renewsAt)}.` : "Cancel it so you’re not charged again."}` : "It comes with being a creator."}</p></div>${M.paying && !M.ending ? btn("Cancel the paid one", "managemember", "", "small") : ""}</div>`;
    if (!M.level) return M.payments === false ? `<p class="banner"><b>Payments aren’t switched on yet.</b> You can join for practice. Nothing is charged.</p>` : "";
    const when = M.practice ? "This is a practice membership. It’s free, and it ends when payments are switched on."
      : M.status === "past_due" ? "Your last payment didn’t go through. Update the card to keep your membership."
      : M.renewsAt ? (M.ending ? `Canceled. It works until ${date(M.renewsAt)}.` : `Renews ${date(M.renewsAt)} for ${PRICE[M.level]}.`) : "";
    return `<div class="banner standing"><div><h2>You’re on Level ${M.level}</h2><p>${when}</p></div>${M.practice ? btn("Leave", "managemember", "", "small quiet") : btn("Cancel or change card", "managemember", "", "small quiet")}</div>`;
  }
  function joinButton(level) {
    if (M.creator) return `<p class="yours">${level > 1 ? "Free for you" : "Included in Level 2"}</p>`;
    if (M.level === level) return `<p class="yours">This is your level</p>`;
    if (!ACCOUNT.user()) return `${btn("Create an account to join", "joinguest")}<p class="fine">${terms(level)}</p>`;
    if (!M.ready || M.failed) return "";
    return `${btn(M.level ? `Move to Level ${level}` : `Join Level ${level}`, "join", level)}<p class="fine">${terms(level)}</p>`;
  }
  const page = () => `<h1>Memberships</h1><p class="lead">Everyone gets one free try-on. Join to keep going.</p>${standing()}
    <div id="parentstep" tabindex="-1" hidden></div>
    <div class="plans">
      <section class="plan"><h2>Level 1</h2><p class="cost"><b>${PRICE[1]}</b> a month</p>
        <ul class="why"><li>Unlimited try-ons, on a model, your photo or the camera</li><li>Design your tote: pattern, colors and your initials</li></ul>${joinButton(1)}</section>
      <section class="plan top2"><p class="ribbon">Best value</p><div class="planpic"><img src="tryon/runway-hall.webp" alt="An AI-made runway with pink curtains and an audience on both sides" width="900" height="1200"></div>
        <div><h2>Level 2</h2><p class="cost"><b>${PRICE[2]}</b> a month</p>
        <ul class="why"><li>Everything in Level 1</li><li>Walk your outfit down an AI-made runway</li><li>${M.level > 1 ? `<a href="#shades">Help finding your best makeup shades</a>` : "Help finding your best makeup shades"}</li><li>Price drops, with their own members-only tab</li><li>Separate totes for school, parties, trips and more, each with its own design</li><li>Send questions to creators</li></ul>${joinButton(2)}</div></section>
    </div>`;

  async function join(level, parent) {
    if (busy) return; busy = true;
    try {
      const d = await api("membership/join", "POST", { level: +level, parent });
      if (d.practice) { await load(); toast(`You’re on Level ${level}, for practice`); return null; }
      return d.url;
    } catch (e) { toast(e.message); return null; } finally { busy = false; }
  }
  function parentStep(level) {
    const el = $("#parentstep"); el.hidden = false;
    el.innerHTML = `<h2>This part is for your parent or guardian</h2><p>Level ${level} costs ${PRICE[level]} every month until it’s canceled. ${level > 1 ? "It includes unlimited try-ons, the runway, help finding makeup shades, price drops, separate totes and questions for creators." : "It includes unlimited try-ons."} You can cancel on this page at any time. Payment is on Stripe’s secure page, and glo never sees the card.</p>
      <div class="row">${btn("I’m the parent or guardian", "parentpay", level)}${btn("Copy a link for them", "parentlink", level, "quiet")}${btn("Not now", "parentclose", "", "text")}</div>`;
    el.focus(); el.scrollIntoView({ block: "center" });
  }

  /* ---------- Totes ---------- */
  const current = () => S.totes.find((t) => t.id === S.tote);
  const onGlo = (ids) => ids.filter((id) => prod(id) && !RETIRED.includes(id)); // leaves out anything glo no longer has
  const same = (a, b) => a.length === b.length && a.every((x, i) => x === b[i]);
  const waiting = new Map(); let timer;
  async function loadTotes() {
    if (waiting.size) await flush();
    const was = current(), changed = was && !same(was.items, S.basket); // something was added before this finished loading
    const list = await api("totes"), kept = list.find((t) => t.id === S.tote);
    if (!list.length) { const t = { id: crypto.randomUUID(), name: "Everyday", items: [...S.basket] }; await api("totes", "PUT", t); list.push(t); }
    S.totes = list; const t = kept || list[0];
    const extra = S.tote ? [] : S.basket.filter((id) => !t.items.includes(id)); // things added before logging in
    S.tote = t.id; if (!(kept && changed)) S.basket = [...onGlo(t.items), ...extra]; sync();
  }
  // Called on every save, so whatever is in the basket is kept in the open tote.
  function sync() {
    const t = current(); if (M.level < 2 || !t || same(t.items, S.basket)) return;
    t.items = [...S.basket]; push(t);
  }
  function push(t) { waiting.set(t.id, t); clearTimeout(timer); timer = setTimeout(flush, 500); }
  async function flush() {
    clearTimeout(timer);
    for (const [id, t] of [...waiting]) { waiting.delete(id); try { await api("totes", "PUT", t); } catch (e) { if (!waiting.has(id)) waiting.set(id, t); toast("Your tote didn’t save. It’ll try again on your next change."); return; } }
  }
  document.addEventListener("visibilitychange", () => { if (document.hidden && waiting.size && ACCOUNT.user()) flush(); });

  function toteTabs() {
    if (M.level < 2) return M.ready ? `<p class="fine totehint">Want one tote for school and another for a party? <a href="#membership">Separate totes come with Level 2</a>.</p>` : "";
    const form = `<form id="toteform" class="toteform"><label for="totename">What’s it for?</label><div class="chips">${OCCASIONS.filter((o) => !S.totes.some((t) => t.name === o)).map((o) => btn(o, "toteidea", o, "small quiet")).join("")}</div>
      <div class="toterow"><input id="totename" maxlength="24" autocomplete="off" required><button class="btn">Make tote</button></div>${btn("Not now", "totenew", "", "text small")}</form>`;
    return `<div class="totes" role="group" aria-label="Your totes">${S.totes.map((t) => `<button type="button" data-act="tote" data-arg="${t.id}" aria-pressed="${t.id === S.tote}">${icon("basket")}<span>${esc(t.name)}</span><small>${t.items.length} ${t.items.length === 1 ? "item" : "items"}</small></button>`).join("")}<button type="button" class="add" data-act="totenew" data-arg="open" aria-expanded="${newTote}">${icon("plus")}<span>New tote</span></button></div>
      ${newTote ? form : ""}${S.totes.length > 1 ? `<div class="row" id="toteedit">${btn(`Delete the ${esc(current()?.name || "")} tote`, "toteask", "", "small text")}</div>` : ""}`;
  }
  function openTote(id) { flush(); S.tote = id; S.basket = onGlo(current().items); S.idea = 0; render(); }
  async function makeTote(name) {
    const t = { id: crypto.randomUUID(), name, items: [] };
    try { await api("totes", "PUT", t); } catch (e) { return toast(e.message); }
    newTote = false; S.totes.push(t); openTote(t.id); toast(`Your ${name} tote is ready`);
  }

  /* ---------- Price drops ---------- */
  const drops = () => M.prices.map((r) => ({ ...r, p: prod(r.id) })).filter((r) => r.p && r.price < r.p.price).sort((a, b) => mine(b.id) - mine(a.id) || new Date(b.changedAt) - new Date(a.changedAt));
  const mine = (id) => S.totes.filter((t) => (t.id === S.tote ? S.basket : t.items).includes(id)).length;
  const unseen = () => { const seen = stored(SEEN_KEY) || {}; return drops().filter((r) => seen[r.id] !== r.changedAt).length; };
  const locks = (title, text) => `<h1>${title}</h1><section class="empty lockpage">${icon("lock")}<h2>This is for Level 2 members</h2><p>${text}</p><a class="btn" href="#membership">See memberships</a></section>`;
  function dropsPage() {
    if (M.level < 2) return M.ready ? locks("Price drops", "Members see when something in glo gets cheaper.") : `<h1>Price drops</h1><p>Checking your membership.</p>`;
    const list = drops(), last = M.prices.map((r) => r.checkedAt).sort().at(-1);
    return `<h1>Price drops</h1><p class="lead">Things that cost less than usual, with anything in your totes first.</p>
      ${list.length ? `<ul class="drops">${list.map(({ p, price, checkedAt }) => { const inTote = mine(p.id); return `<li><div class="tile">${art(p)}</div><div><p class="brand">${p.brand}</p><h3>${p.name}</h3><p class="nowprice"><b>${money(price)}</b> <s><span class="sr">usually </span>${money(p.price)}</s> <span class="off">Save ${money(Math.round((p.price - price) * 100) / 100)}</span></p>
        <p class="fine">${inTote ? "In your totes. " : ""}Checked ${date(checkedAt)}.</p><div class="row">${S.basket.includes(p.id) ? `<a class="btn small on" href="#basket">In this tote</a>` : btn("Add", "add", p.id, "small")}<a class="btn small quiet" ${BUY.attrs(p)}>See at ${p.store || p.brand}<span class="sr"> (opens a new tab)</span></a></div>${BUY.cut(p)}</div></li>`; }).join("")}</ul>`
      : `<section class="empty">${icon("drops")}<h2>No drops right now</h2><p>When a price goes down, it shows up here and on the Drops tab.</p></section>`}
      <p class="fine">${last ? `Prices were last checked ${date(last)}. ` : ""}Stores can change prices at any time, so check before you buy. Totals in your totes use the usual price.</p>`;
  }
  const seenDrops = () => { if (M.level > 1 && unseen()) { store(SEEN_KEY, Object.fromEntries(drops().map((r) => [r.id, r.changedAt]))); drawNav(); } };

  /* ---------- Questions for creators ---------- */
  function ask(c) {
    if (c.id === STUDIO.id()) return ""; // that's you
    const first = c.name.split(" ")[0], sent = M.questions.filter((q) => q.creator === c.id);
    const box = M.level > 1 ? `<form id="askform" class="askform" data-creator="${c.id}"><label for="question">Your question</label><textarea id="question" class="lo-sensitive" rows="3" maxlength="300" required aria-describedby="question-hint question-error"></textarea>
        <p class="hint" id="question-hint">Up to 300 characters. Leave out your full name, school, address and accounts.</p><p class="error" id="question-error" hidden></p><button class="btn">Send question</button></form>`
      : M.ready ? `<div class="askform"><p>Level 2 members can send ${first} questions about looks, products and routines.</p><a class="btn small" href="#membership">See memberships</a></div>` : "";
    return `<section id="asksection"><h2>Ask ${first}</h2>${box}
      ${sent.length ? `<ul class="asked">${sent.map((q) => `<li class="lo-sensitive"><p><b>You asked:</b> ${esc(q.body)}</p>${q.answer ? `<p class="answer"><b>Answer:</b> ${esc(q.answer)}</p>` : `<p class="fine">Waiting for an answer.</p>`}${btn("Delete", "askdeleteq", q.id, "text small")}</li>`).join("")}</ul>` : ""}
      <p class="fine">${c.real ? `${c.name} reads and answers these, but can’t see who asked. The glo team can see them too.` : `${c.name} is a made-up example, so the glo team reads and answers for now. Only you and the team can see your question.`}</p></section>`;
  }

  document.addEventListener("submit", async (e) => {
    if (e.target.id === "toteform") { const n = $("#totename").value.trim(); if (n) makeTote(n); }
    if (e.target.id === "askform") {
      const f = e.target, box = $("#question"), b = $("button", f), text = box.value.trim(); if (b.disabled) return;
      if (text.length < 5) { showError(box, "Write your question first."); return box.focus(); }
      b.disabled = true;
      try { M.questions.unshift(await api("questions", "POST", { creator: f.dataset.creator, body: text })); box.blur(); render(); toast("Question sent"); }
      catch (err) { if (document.contains(box)) showError(box, err.message); } finally { b.disabled = false; }
    }
  });
  document.addEventListener("input", (e) => { if (e.target.id === "question") showError(e.target, ""); });

  return {
    api, load, sync, flush, canWear, locked, gate, page, toteTabs, dropsPage, seenDrops, unseen, ask, locks,
    get level() { return M.level; }, get designs() { return M.designs; }, get ready() { return M.ready; }, get free() { return free; },
    tote: () => (M.level > 1 ? current() : null),
    clear() { M = blank(); waiting.clear(); newTote = false; },
    settings: () => (ACCOUNT.user() && M.ready ? `<section class="account"><h2>Membership</h2><p>${M.failed ? "We couldn’t check your membership." : M.level ? `${M.creator ? "You have Level 2 for free as a creator" : `You’re on Level ${M.level}${M.practice ? ", for practice" : ""}`}.` : "You don’t have one yet."}</p><div class="row accountrow"><a class="btn small" href="#membership">${M.level ? "See your membership" : "See memberships"}</a></div></section>` : ""),
    actions: {
      recheck: load,
      joinguest() { location.hash = "welcome"; setTimeout(() => ACCOUNT.actions.entry("create"), 50); },
      async join(level) {
        if (M.payments && !M.adult) return parentStep(+level);
        const url = await join(level); if (url) location.href = url;
      },
      async parentpay(level) { const url = await join(level, true); if (url) location.href = url; },
      async parentlink(level) {
        const url = await join(level, true); if (!url) return;
        try { await navigator.clipboard.writeText(url); toast("Link copied. It works for 24 hours."); }
        catch { $("#parentstep").insertAdjacentHTML("beforeend", `<p><a href="${esc(url)}">Payment link for your parent or guardian</a></p>`); }
      },
      parentclose() { $("#parentstep").hidden = true; },
      async managemember() {
        try { const d = await api("membership/manage", "POST", {}); if (d.url) location.href = d.url; else { await flush(); await load(); toast("You’ve left the practice membership"); } } catch (e) { toast(e.message); }
      },
      tote: openTote, totenew(open) { newTote = open === "open" && !newTote; render(); if (newTote) $("#totename").focus(); },
      toteidea(name) { makeTote(name); },
      toteask() { $("#toteedit").innerHTML = `<p>Delete the ${esc(current().name)} tote and what’s in it?</p>${btn("Yes, delete it", "totedelete", "", "small")}${btn("Keep it", "totekeep", "", "small quiet")}`; $("#toteedit button").focus(); },
      totekeep() { render(); },
      async totedelete() {
        const t = current(); clearTimeout(timer); waiting.delete(t.id);
        try { await api(`totes?id=${t.id}`, "DELETE"); } catch (e) { return toast(e.message); }
        S.totes = S.totes.filter((x) => x !== t); openTote(S.totes[0].id); toast(`${t.name} tote deleted`);
      },
      async askdeleteq(id) { try { await api(`questions?id=${id}`, "DELETE"); M.questions = M.questions.filter((q) => q.id !== id); render(); toast("Question deleted"); } catch (e) { toast(e.message); } },
    },
  };
})();
