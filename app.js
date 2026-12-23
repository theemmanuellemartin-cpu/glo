// glo demo. Style choices live in this browser tab only, and photos and the checkout email are never sent or saved.
// Accounts are real: see accounts.js.
const $ = (s, el = document) => el.querySelector(s);
const esc = (s) => String(s).replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);
const money = (n) => "$" + (Number.isInteger(n) ? n : n.toFixed(2));
const cap = (s) => s[0].toUpperCase() + s.slice(1);
const prod = (id) => PRODUCTS.find((p) => p.id === id);
const person = (id) => PEOPLE.find((p) => p.id === id);
const sum = (ids) => Math.round(ids.reduce((t, id) => t + prod(id).price, 0) * 100) / 100;

const fresh = () => ({
  joined: false, name: "", bio: "", goal: GOALS[0], budget: 60, vibes: [], cats: [], matched: false, quiz: {}, lit: [],
  look: { skin: "#d2a27c", hair: "long", hc: "#40302a", top: "#e8c3b6", bg: "#f3dad7", badge: "" },
  basket: [], bview: "tote", friends: ["ivy", "sam", "amina"], invited: [], votes: {}, polls: [], idea: 0,
});
let S = fresh();
try { S = { ...S, ...JSON.parse(sessionStorage.getItem("glo") || "{}") }; } catch { /* starts fresh */ }
// After the front page: the four forms first, then the picks once they’re done.
const onward = () => (S.matched ? "home" : "match");
const save = () => { try { sessionStorage.setItem("glo", JSON.stringify(S)); } catch { /* still works, just not after a refresh */ } };

/* ---------- The three "AI" jobs. Simple rules for now, so a real model can replace them later. ---------- */

// 1. Analysis: compares your answers with a creator's profile and says why they fit.
function analyze(c) {
  const why = [];
  if (c.goals.includes(S.goal)) why.push(`Picks for ${S.goal}`);
  const v = c.vibes.filter((x) => S.vibes.includes(x));
  if (v.length) why.push(`Shares your ${v.join(" and ")} style`);
  const k = c.cats.filter((x) => S.cats.includes(x));
  if (k.length) why.push(`Covers ${k.join(", ")}`);
  const fits = LOOKS.some((l) => l.by === c.id && sum(l.items) <= S.budget);
  if (fits) why.push(`Has a full look under ${money(S.budget)}`);
  const same = QUIZ.shared(c);
  if (same.length) why.push(`Fits your answers: ${same.slice(0, 3).join(", ")}`);
  // Goal and style say the most about a match, so they count double.
  return { c, why, score: same.length + (c.goals.includes(S.goal) ? 2 : 0) + v.length * 2 + (k.length ? 1 : 0) + (fits ? 1 : 0) };
}
const matches = () => PEOPLE.filter((p) => p.kind === "creator").map(analyze).sort((a, b) => b.score - a.score);

// 2. Generation: builds outfits and routines from the basket.
function generate() {
  const type = (t) => S.basket.filter((id) => t.includes(prod(id).wear));
  const pick = (list, n) => (list.length ? [list[n % list.length]] : []);
  const extras = S.basket.filter((id) => prod(id).cat !== "clothing");
  // The first part of each plan is the one it can’t do without.
  const need = (part, ...rest) => (part.length ? [part, ...rest].flat() : []);
  const plans = [
    ["The everyday one", (n) => need(pick(type(["tee"]), n), pick(type(["jeans"]), n), pick(type(["lips"]), n)), "Keep it simple and let one thing stand out."],
    ["The comfy one", (n) => need(pick(type(["hoodie"]), n), pick(type(["jeans"]), n + 1), pick(type(["waves"]), n)), "Soft layers and easy hair."],
    ["The dressed-up one", (n) => need(pick(type(["tee", "hoodie"]), n + 1), pick(type(["sneakers"]), n), pick(type(["blush"]), n), pick(type(["glow", "lips"]), n)), "Same clothes, a little more color on your face."],
    ["The getting-ready one", (n) => [0, 1, 2].flatMap((i) => pick(extras, n + i)), "Everything except the outfit, ready in one go."],
  ];
  const seen = new Set();
  const out = plans.map(([title, f, tip]) => ({ title, tip, items: [...new Set(f(S.idea))] }))
    .filter((x) => { const key = [...x.items].sort().join(); if (x.items.length < 2 || seen.has(key)) return false; seen.add(key); return true; });
  const left = S.budget - sum(S.basket);
  if (out.length < 3 && S.basket.length) {
    const have = new Set(S.basket.map((id) => prod(id).wear || prod(id).art));
    const add = personalize().filter((p) => p.price <= left && !have.has(p.wear || p.art));
    if (add.length) {
      const p = add[S.idea % add.length];
      out.push({ title: "One thing away", tip: `Add the ${p.name} (${money(p.price)}) and you’re still in budget.`, items: [...S.basket.slice(0, 3), p.id], add: p.id });
    }
  }
  return out;
}

// 3. Personalization: puts products that fit your style, interests and budget first.
function personalize() {
  const left = S.budget - sum(S.basket), said = QUIZ.answers();
  const score = (p) => p.vibes.filter((v) => S.vibes.includes(v)).length * 2 + (S.cats.includes(p.cat) ? 3 : 0) + (p.for || []).filter((x) => said.includes(x)).length * 2 + (p.price <= left ? 2 : -3);
  return PRODUCTS.filter((p) => !S.basket.includes(p.id)).sort((a, b) => score(b) - score(a));
}
const swapFor = (id) => PRODUCTS.filter((p) => p.wear && p.wear === prod(id).wear && p.price < prod(id).price && !S.basket.includes(p.id)).sort((a, b) => a.price - b.price)[0];

/* ---------- Pieces used on several pages ---------- */
const btn = (label, act, arg = "", cls = "") => `<button type="button" class="btn ${cls}" data-act="${act}" data-arg="${esc(arg)}">${label}</button>`;
const collage = (ids) => `<div class="collage n${Math.min(ids.length, 4)}">${ids.slice(0, 4).map((id) => art(prod(id))).join("")}</div>`;
const tag = (p) => `<span class="tag">Example ${p.kind === "creator" ? "creator" : "friend"}</span>`;
const canTry = (ids) => ids.some((id) => prod(id).wear);

const because = (p) => { const m = QUIZ.shared(p); return m.length ? `<p class="because">You said: ${m.slice(0, 2).join(", ")}</p>` : ""; };
function productCard(p) {
  const inB = S.basket.includes(p.id);
  return `<article class="product"><div class="tile">${art(p)}</div>
    <p class="brand">${p.brand}</p><h3>${p.name}</h3><p class="price">${money(p.price)}</p>${because(p)}
    <div class="row">${btn(inB ? "Added" : "Add", inB ? "remove" : "add", p.id, inB ? "small on" : "small").replace("<button", `<button aria-pressed="${inB}" aria-label="${inB ? "Remove" : "Add"} ${p.brand} ${p.name}"`)}
    ${p.wear ? `<a class="btn small quiet" href="#tryon/${p.id}" aria-label="Try on ${p.brand} ${p.name}">Try on</a>` : ""}</div>
    <a class="shop" href="${p.url}" target="_blank" rel="noopener noreferrer">See at ${p.store || p.brand}<span class="sr"> (opens a new tab)</span></a></article>`;
}
function lookCard(l) {
  const who = person(l.by), total = sum(l.items);
  return `<article class="look">${collage(l.items)}<div><h3>${l.title}</h3>
    <p>${who.name}, ${l.items.length} items, ${money(total)}</p>
    <p class="fit">${total <= S.budget ? "Fits your budget" : `${money(Math.round((total - S.budget) * 100) / 100)} over your budget`}</p>
    <div class="row">${btn("Add all", "addlook", l.id, "small")}${canTry(l.items) ? `<a class="btn small quiet" href="#tryon/${l.id}" aria-label="Try on ${l.title}">Try on</a>` : ""}</div></div></article>`;
}
function personCard(p, extra = "") {
  return `<a class="person" href="#profile/${p.id}">${avatar(p.look)}<span><b>${p.name}</b><span>${p.bio}</span>${extra}</span></a>`;
}
// Lucky Orange (index.html) skips any browser with this cookie. Elements with class "lo-sensitive" are scrambled in its recordings.
const notRecorded = () => /(^|; )lo-opt-out=1/.test(document.cookie);
const recording = () => (notRecorded() ? `<p><b>Recording is off</b> in this browser.</p>` : `<p>${btn("Don’t record my visits", "norecord", "", "small quiet")}</p>`);
const chips = (name, list, chosen, multi = true) => `<div class="chips">${list.map((x) => `<label><input type="${multi ? "checkbox" : "radio"}" name="${name}" value="${x}" ${chosen.includes(x) ? "checked" : ""}><span>${cap(x)}</span></label>`).join("")}</div>`;

function pollCard(p) {
  const mine = S.votes[p.id], own = p.by === "me", by = own ? null : person(p.by);
  const voters = (side) => Object.entries(p.votes).filter(([, v]) => v === side).map(([id]) => avatar(person(id).look, "mini")).join("") + (mine === side ? avatar(S.look, "mini") : "");
  const names = (side) => [...Object.entries(p.votes).filter(([, v]) => v === side).map(([id]) => person(id).name), ...(mine === side ? ["you"] : [])].join(", ");
  const show = mine || own;
  return `<article class="poll"><header>${avatar(own ? S.look : by.look, "sm")}<div><h3>${esc(p.q)}</h3><p>${own ? "You asked" : by.name + " asked"}</p></div></header>
    <div class="versus">${["a", "b"].map((side) => {
      const inner = `${collage(p[side])}<span class="side">${side.toUpperCase()}: ${p[side].map((id) => prod(id).name).join(" + ")}</span>`;
      return `<div>${own ? `<div class="opt">${inner}</div>` : `<button type="button" class="opt" data-act="vote" data-arg="${p.id}|${side}" aria-pressed="${mine === side}">${inner}</button>`}
      <p class="voters">${show ? voters(side) + `<span>${names(side) ? cap(names(side)) : "No votes yet"}</span>` : "Vote to see who picked this"}</p></div>`;
    }).join("")}</div></article>`;
}
function toast(t) {
  const el = $("#toast"); el.textContent = t; el.classList.add("on");
  clearTimeout(toast.t); toast.t = setTimeout(() => el.classList.remove("on"), 2600);
}
function toteView(ids, tappable) {
  const n = Math.min(ids.length, 9);
  return `<div class="tote">${TOTE_BACK}${ids.slice(0, 9).map((id, i) => {
    const back = n > 5 && i % 2 === 1, x = n === 1 ? 50 : 20 + (60 * i) / (n - 1);
    const st = `left:${x}%;bottom:${back ? 58 : 46}%;--r:${Math.round((x - 50) * 0.5)}deg;z-index:${back ? 1 : 2}`;
    return tappable ? `<button type="button" class="peek" style="${st}" data-act="peek" data-arg="${id}" aria-label="${prod(id).brand} ${prod(id).name}, ${money(prod(id).price)}">${art(prod(id))}</button>` : `<span class="peek" style="${st}">${art(prod(id))}</span>`;
  }).join("")}${TOTE_FRONT}</div>`;
}

/* ---------- Pages ---------- */
const V = {};

V.welcome = () => `
<section class="welcome">
  <div class="intro">
    <h1>${LOGO()}</h1>
    <p class="lead">Creator style that fits you, your budget and your friends’ opinions.</p>
    <div class="entry" id="entry">${ACCOUNT.start()}</div>
  </div>
  <aside class="options" aria-label="Start with">
    <a href="#friends"><span class="faces">${["ivy", "sam", "amina"].map((x) => avatar(person(x).look)).join("")}</span><b>Add friends</b><span>Vote on each other’s looks</span></a>
    <a href="#creators"><span class="faces">${["mara", "theo", "zuri"].map((x) => avatar(person(x).look)).join("")}</span><b>Look at creators</b><span>Find someone with your style</span></a>
    <a href="#me"><span class="faces">${["sun", "shell", "heart"].map((b, i) => avatar({ badge: b, bg: ["#ebe0d2", "#f3dad7", "#fbf9f5"][i] })).join("")}</span><b>Customize your profile</b><span>Pick your colors, icon and vibe</span></a>
  </aside>
</section>
<section class="band pinkband"><div class="split">
  <div class="tote-wrap">${toteView(["rhode-tint", "cerave", "uniqlo-tee", "kitsch", "hco-jeans", "elf-blush"], false)}</div>
  <div><h2>You want the trend. You don’t want the search.</h2>
  <dl class="plain">
    <div><dt>No time to shop</dt><dd>See whole looks and add every piece in one tap.</dd></div>
    <div><dt>Trendy, but not you</dt><dd>A few questions match you with a creator who dresses the way you’d like to.</dd></div>
    <div><dt>Hard to find</dt><dd>Hair, skincare, makeup and clothes sit in one basket, with links to the stores.</dd></div>
  </dl></div></div></section>
<section class="band"><h2>Three ways glo thinks for you</h2>
  <div class="three">
    <div><h3>Analysis</h3><p>Compares your goal, budget and taste with each creator, and tells you why they fit.</p></div>
    <div><h3>Generation</h3><p>Turns what’s in your basket into different ways to wear it.</p></div>
    <div><h3>Personalization</h3><p>Moves the picks that suit you, and that you can afford, to the top.</p></div>
  </div><p class="fine">This demo uses simple rules for all three. No AI model is connected yet.</p></section>
<section class="band shellband"><h2>Who glo is for</h2>
  <div class="three">
    <div><h3>Teens who love a creator’s style</h3><p>Get the feeling of the look, made to work for you.</p></div>
    <div><h3>Creators</h3><p>Share your outfits in one place. You could earn a commission when someone buys a pick. Rates and terms are still being planned.</p></div>
    <div><h3>Anyone on a budget</h3><p>Set your number first. If a pick goes over, glo looks for a cheaper swap.</p></div>
  </div></section>
<section class="band" id="about"><div class="split top">
  <div><h2>About glo</h2><p>glo is a style app for teens, and this is an early demo. The people are made up. The products are real, but none of these brands work with glo or have approved it. Prices were checked in December 2026 and may have changed.</p></div>
  <div><h2>Privacy</h2><p><b>If you make an account,</b> we save your email, nickname, age group and a password we can’t read, so you can log in. Netlify, which runs our site, stores them for us. We don’t save your date of birth. You stay logged in on this device until you log out.</p><p><b>If you’re under 13,</b> we ask for a parent or guardian’s email instead of yours, and the account only works once they approve it.</p><p><b>To delete your account,</b> log in, open Me and choose “Delete my account”. A parent can do this too, with their email.</p><p>Your style and basket stay in this browser tab until you close it. If you use your own photo or camera to try things on, glo finds your face and body on your device to place them. glo never sends or saves your photos, those positions or the email at checkout. There are no ads.</p><p><b>To see how people use glo,</b> a service called Lucky Orange records visits: the pages you open, what you tap or click (including your answers in the forms), how you scroll, and details like your device and rough location. It isn’t meant to record what you type or your try-on photo, and we hide names and emails from it.</p>${recording()}<p><b>If you send us feedback,</b> a service called Usersnap gets what you write, any screenshot or recording you add, and basic details like your device and rough location. A screenshot can show your photo if it’s on the screen, so check it before you send.</p><p>Store links open other websites, which have their own rules.</p>${btn("Clear my demo", "reset", "", "small quiet")}</div>
</div></section>`;

V.home = () => {
  const m = matches()[0], q = POLLS.find((p) => !S.votes[p.id]);
  return `<h1 class="lo-sensitive">${S.name ? `Hi, ${esc(S.name)}` : "For you"}</h1>
  ${S.matched ? `<section class="hero-match"><div>${avatar({ ...m.c.look, bg: "#fbf9f5" }, "big")}</div><div><h2>${m.c.name} is your closest match</h2><ul class="why">${m.why.map((w) => `<li>${w}</li>`).join("")}</ul><div class="row"><a class="btn" href="#profile/${m.c.id}">See their looks</a><a class="btn quiet" href="#match">Change answers</a></div></div></section>`
  : `<section class="hero-match"><div class="faces large">${["mara", "theo", "zuri", "noa"].map((x) => avatar(person(x).look)).join("")}</div><div><h2>Who’s your style match?</h2><p>Fill in four short forms, light the bulb and we’ll find a creator who fits.</p><a class="btn" href="#match">Find my match</a></div></section>`}
  <section><div class="head"><h2>${S.matched ? "Picked for you" : "Start with these"}</h2><p>Budget ${money(S.budget)}. <a href="#match">Change</a></p></div>
  <div class="products">${(S.matched ? personalize() : PRODUCTS).slice(0, 8).map(productCard).join("")}</div></section>
  ${q ? `<section><div class="head"><h2>Your friends want your opinion</h2><p><a href="#friends">All votes</a></p></div>${pollCard(q)}</section>` : ""}
  <section><h2>Whole looks</h2><div class="looks">${[...LOOKS].sort((a, b) => (sum(a.items) <= S.budget ? 0 : 1) - (sum(b.items) <= S.budget ? 0 : 1)).slice(0, 4).map(lookCard).join("")}</div></section>`;
};

V.match = () => QUIZ.page();

V.creators = () => `<h1>Creators</h1><p class="lead">Full looks with prices, sorted by how well they fit you.</p>
  ${S.matched ? "" : `<p class="banner">Fill in four short forms to see who fits best. <a href="#match">Find my match</a></p>`}
  <div class="people">${matches().map(({ c, why }) => personCard(c, S.matched ? `<span class="fit">${why.length ? why.join(". ") + "." : "A different style from yours, if you want a change."}</span>` : `<span class="fit">${c.vibes.map(cap).join(", ")}</span>`)).join("")}</div>
  <p class="fine">These creators are made-up examples, not real people.</p>`;

V.profile = (id) => {
  const p = person(id); if (!p) return V.creators();
  const looks = LOOKS.filter((l) => l.by === id), items = [...new Set(looks.flatMap((l) => l.items))].map(prod), r = analyze(p), isF = S.friends.includes(id);
  return `<a class="back" href="#${p.kind === "creator" ? "creators" : "friends"}">${icon("back")} ${p.kind === "creator" ? "Creators" : "Friends"}</a>
  <section class="cover" style="background:${p.look.bg}">${avatar({ ...p.look, bg: "#fbf9f5" }, "big")}<div>${tag(p)}<h1>${p.name}</h1><p>${p.bio}</p><p class="words">${[...p.vibes, ...p.cats].map((v) => `<span>${cap(v)}</span>`).join("")}</p>
  ${p.kind === "friend" ? btn(isF ? "Friends" : "Add friend", "friend", id, isF ? "small on" : "small") : ""}</div></section>
  ${S.matched && r.why.length ? `<section><h2>Why you two match</h2><ul class="why">${r.why.map((w) => `<li>${w}</li>`).join("")}</ul></section>` : ""}
  <section><h2>Looks</h2><div class="looks">${looks.map(lookCard).join("")}</div></section>
  <section><h2>Every pick</h2><div class="products">${items.map(productCard).join("")}</div></section>
  <p class="fine">${p.name} is a made-up example. The brands aren’t partners.${p.kind === "creator" ? " In the finished app, a real creator could earn a commission here, and paid picks would be labeled." : ""}</p>`;
};

V.basket = () => {
  const b = S.basket, total = sum(b), over = Math.round((total - S.budget) * 100) / 100;
  if (!b.length) return `<h1>Your basket</h1><section class="empty">${toteView([], false)}<h2>Nothing in here yet</h2><p>Add a whole look or one small thing.</p><a class="btn" href="#home">Find something</a></section>`;
  const ways = generate(), swap = over > 0 ? b.map((id) => [id, swapFor(id)]).filter(([, s]) => s).sort((x, y) => (prod(y[0]).price - y[1].price) - (prod(x[0]).price - x[1].price))[0] : null;
  return `<h1>Your basket</h1><div class="basket"><section>
    <div class="toggle" role="group" aria-label="Basket view">${["tote", "list"].map((v) => `<button type="button" data-act="bview" data-arg="${v}" aria-pressed="${S.bview === v}">${v === "tote" ? "In the tote" : "As a list"}</button>`).join("")}</div>
    ${S.bview === "tote" ? `${toteView(b, true)}<div id="peeked" class="peeked"><p>${b.length > 9 ? `Showing 9 of ${b.length} items. See the rest in the list.` : "Tap something in the tote to see it."}</p></div>`
    : `<ul class="list">${b.map((id) => { const p = prod(id); return `<li><div class="tile">${art(p)}</div><div><p class="brand">${p.brand}</p><h3>${p.name}</h3><p>${money(p.price)}</p></div>${btn("Remove", "remove", id, "text").replace("<button", `<button aria-label="Remove ${p.brand} ${p.name}"`)}</li>`; }).join("")}</ul>`}
    </section>
    <section class="sumup"><p class="total"><span>${b.length} ${b.length === 1 ? "item" : "items"}</span><b>${money(total)}</b></p>
      <div class="meter" role="img" aria-label="${money(total)} of your ${money(S.budget)} budget"><i style="width:${Math.min(100, (total / S.budget) * 100)}%"></i></div>
      <p>${over > 0 ? `${money(over)} over your ${money(S.budget)} budget.` : `${money(Math.round(-over * 100) / 100)} left of your ${money(S.budget)} budget.`} <a href="#match">Change</a></p>
      ${swap ? `<div class="swap"><p>Swap the ${prod(swap[0]).name} for ${swap[1].brand} ${swap[1].name} and save ${money(Math.round((prod(swap[0]).price - swap[1].price) * 100) / 100)}.</p>${btn("Swap it", "swap", swap[0] + "|" + swap[1].id, "small")}</div>` : ""}
      <a class="btn wide" href="#checkout">Check out</a><p class="fine">Before tax and shipping. You won’t be charged in this demo.</p></section></div>
  <section><div class="head"><h2>Ways to style it</h2>${ways.length ? btn("New ideas", "idea", "", "small quiet") : ""}</div>
    ${ways.length ? `<div class="looks">${ways.map((w, i) => `<article class="look">${collage(w.items)}<div><h3>${w.title}</h3><p>${w.items.map((id) => prod(id).name).join(" + ")}</p><p>${w.tip}</p><div class="row">${w.add ? btn("Add it", "add", w.add, "small") : ""}${canTry(w.items) ? `<a class="btn small quiet" href="#tryon/${w.items.join("+")}" aria-label="Try on ${w.title}">Try on</a>` : ""}</div></div></article>`).join("")}</div>
    ${ways.length > 1 ? `<p class="ask">${btn("Ask friends: first or second?", "ask", "", "quiet")}</p>` : ""}` : "<p>Add one or two more things and we’ll put looks together.</p>"}</section>`;
};

V.friends = () => `<h1>Friends</h1>
  <section class="circle"><div class="people small">${S.friends.map((id) => personCard(person(id))).join("")}${S.invited.map((n) => `<div class="person">${avatar({ badge: "heart", bg: "#fbf9f5" })}<span><b class="lo-sensitive">${esc(n)}</b><span>Added in this demo only. No invite was sent.</span></span></div>`).join("")}</div>
  <form id="addfriend" class="inline"><label for="fname">Add a friend by nickname</label><div><input id="fname" maxlength="20" autocomplete="off" required><button class="btn">Add</button></div></form></section>
  <section><h2>Help them choose</h2><div class="polls">${[...S.polls, ...POLLS.filter((p) => S.friends.includes(p.by))].map(pollCard).join("")}</div>
  ${S.basket.length ? "" : `<p class="banner">Want votes on your own look? Fill your basket, then choose “Ask friends”.</p>`}
  <p class="fine">The friends and their votes are examples. Voting with real friends isn’t built yet.</p></section>`;

const SKINS = ["#f0d3bd", "#e9c7ab", "#d2a27c", "#a87350", "#8f5f43", "#5e3d2c"], HAIRS = ["long", "bob", "curly", "bun", "short", "scarf"],
  HCS = ["#2b211d", "#6b4a36", "#a8673f", "#d9b27c", "#d9a7a0", "#66718a"], BGS = ["#f3dad7", "#ebe0d2", "#e8c3b6", "#dfe5e8", "#fbf9f5"], TOPS = ["#e8c3b6", "#fbf9f5", "#a9b9c8", "#66718a", "#dc8f92"];
const NAMES = { "#f0d3bd": "Fair", "#e9c7ab": "Light", "#d2a27c": "Medium", "#a87350": "Tan", "#8f5f43": "Brown", "#5e3d2c": "Deep", "#2b211d": "Black", "#6b4a36": "Brown", "#a8673f": "Auburn", "#d9b27c": "Blonde", "#d9a7a0": "Pink", "#66718a": "Blue", "#f3dad7": "Light pink", "#ebe0d2": "Sand", "#e8c3b6": "Blush", "#dfe5e8": "Mist", "#fbf9f5": "Shell", "#a9b9c8": "Denim", "#dc8f92": "Rose" };
const swatches = (key, list) => `<div class="swatches">${list.map((x) => `<label><input type="radio" name="${key}" value="${x}" ${S.look[key] === x ? "checked" : ""}><span style="background:${x}"></span><span class="sr">${NAMES[x]}</span></label>`).join("")}</div>`;
const meCard = () => `<div class="cover" style="background:${S.look.bg}">${avatar({ ...S.look, bg: S.look.bg === "#fbf9f5" ? "#f3dad7" : "#fbf9f5" }, "big")}<div><h2 class="lo-sensitive">${esc(S.name || "Your name")}</h2><p class="lo-sensitive">${esc(S.bio || "A line about your style.")}</p><p class="words">${[...S.vibes, ...S.cats].map((v) => `<span>${cap(v)}</span>`).join("")}</p><p>After ${S.goal}, up to ${money(S.budget)}</p></div></div>`;
V.me = () => `<h1>Your style profile</h1><div class="me"><div id="mecard" class="stick">${meCard()}</div>
<form id="meform" class="form">
  <div class="field lo-sensitive"><label for="mname">Nickname</label><input id="mname" name="name" maxlength="20" autocomplete="off" value="${esc(S.name)}"><p class="hint">Not your full name.</p></div>
  <div class="field lo-sensitive"><label for="mbio">Your style in one line</label><input id="mbio" name="bio" maxlength="80" autocomplete="off" value="${esc(S.bio)}"></div>
  <fieldset><legend>Icon</legend><div class="iconpick">${["", ...Object.keys(BADGES)].map((b) => `<label><input type="radio" name="badge" value="${b}" ${S.look.badge === b ? "checked" : ""}>${b ? avatar({ badge: b, bg: "#fbf9f5" }) : `<span id="facepick">${avatar({ ...S.look, badge: "", bg: "#fbf9f5" })}</span>`}<span>${b ? cap(b) : "Me"}</span></label>`).join("")}</div></fieldset>
  <fieldset><legend>Card color</legend>${swatches("bg", BGS)}</fieldset>
  <fieldset><legend>Hair or scarf</legend>${chips("hair", HAIRS, [S.look.hair], false)}</fieldset>
  <fieldset><legend>Hair or scarf color</legend>${swatches("hc", HCS)}</fieldset>
  <fieldset><legend>Skin tone</legend>${swatches("skin", SKINS)}</fieldset>
  <fieldset><legend>Top</legend>${swatches("top", TOPS)}</fieldset>
  <fieldset><legend>Your vibe</legend>${chips("vibes", VIBES, S.vibes)}</fieldset>
  <fieldset><legend>You’re into</legend>${chips("cats", CATS, S.cats)}</fieldset>
  <p class="fine">Changes show right away and last until you close this tab.</p>
  <div class="row"><a class="btn" href="#home">See my picks</a>${btn("Clear my demo", "reset", "", "quiet")}</div>
</form></div>${ACCOUNT.settings()}`;

V.checkout = () => {
  const stores = {}; S.basket.forEach((id) => { const p = prod(id); (stores[p.store || p.brand] ||= []).push(p); });
  return `<a class="back" href="#basket">${icon("back")} Basket</a><h1>Check out</h1><div class="basket"><section>
  ${S.basket.length ? `<p class="lead">glo can’t sell these yet. Leave your email to show you’re interested, or shop at each store now.</p>${Object.entries(stores).map(([s, ps]) => `<h2 class="store">${s}</h2><ul class="list">${ps.map((p) => `<li><div class="tile">${art(p)}</div><div><h3><a href="${p.url}" target="_blank" rel="noopener noreferrer">${p.name}<span class="sr"> (opens a new tab)</span></a></h3><p>${p.brand}, ${money(p.price)}</p></div></li>`).join("")}</ul>`).join("")}<p class="total"><span>Total before tax and shipping</span><b>${money(sum(S.basket))}</b></p>` : `<p class="lead">Your basket is empty, but you can still say you’re interested in glo.</p>`}
  </section><section class="sumup">
  <form id="signup" novalidate><h2>I’m interested</h2>
    <label for="email">Email</label><input id="email" class="lo-sensitive" type="email" inputmode="email" autocomplete="email" required aria-describedby="email-error demo-note"><p class="error" id="email-error" hidden></p>
    <label class="check"><input id="age" type="checkbox" required aria-describedby="age-error"><span>I’m 13 or older</span></label><p class="error" id="age-error" hidden></p>
    <button class="btn wide">I’m interested</button><p id="demo-note"><b>This is a demo.</b> Your email isn’t sent or saved.</p></form>
  <div id="done" tabindex="-1" hidden><h2>That’s how it will work</h2><p>Because this is a demo, your email wasn’t sent or saved, and nothing was ordered.</p><a class="btn quiet" href="#home">Keep looking</a></div></section></div>`;
};

V.tryon = (arg) => TRY.page(arg);

/* ---------- Drawing the page ---------- */
const TABS = [["home", "For you"], ["creators", "Creators"], ["basket", "Basket"], ["friends", "Friends"], ["me", "Me"], ["tryon", "Try on"]];
function route() { const [v, a] = decodeURIComponent(location.hash.slice(1)).split("/"); return [V[v] ? v : "welcome", a]; }
let last = "";
function render(moved) {
  const [v, a] = route(), f = document.activeElement, key = f?.dataset?.act && [f.dataset.act, f.dataset.arg];
  if (last.startsWith("tryon") && v !== "tryon") TRY.leave();
  const welcome = v === "welcome", active = { profile: person(a)?.kind === "friend" ? "friends" : "creators", match: "home", checkout: "basket" }[v] || v;
  document.body.className = welcome ? "is-welcome" : "";
  $("#bar").innerHTML = welcome ? `<a href="#about" data-act="about">About and privacy</a>` : `<a href="#welcome" aria-label="glo, first page">${LOGO()}</a><a class="tryicon" href="#tryon">${icon("tryon")} Try on</a>`;
  $("#nav").hidden = welcome;
  $("#nav").innerHTML = TABS.map(([id, l]) => `<a href="#${id}" class="${id === "tryon" ? "wideonly" : ""}" ${active === id ? 'aria-current="page"' : ""}><span class="ni">${icon(id)}${id === "basket" && S.basket.length ? `<i>${S.basket.length}</i>` : ""}</span>${l}</a>`).join("");
  $("#main").innerHTML = V[v](a);
  if (v === "tryon") TRY.shown();
  document.title = welcome ? "glo: creator style that fits you and your budget" : `${$("#main h1").textContent} | glo`;
  if (moved) { window.scrollTo(0, 0); $("#main").focus({ preventScroll: true }); }
  else if (key) {
    const all = [...document.querySelectorAll("[data-act]")];
    (all.find((e) => e.dataset.act === key[0] && e.dataset.arg === key[1]) || all.find((e) => e.dataset.arg === key[1] && key[1]) || $("#main")).focus({ preventScroll: true });
  }
  last = v; save();
}
window.addEventListener("hashchange", () => render(true));

/* ---------- Taps ---------- */
function addItems(ids) {
  const n = ids.filter((id) => !S.basket.includes(id)); S.basket.push(...n);
  toast(!n.length ? "Already in your basket" : n.length === 1 ? `${prod(n[0]).name} is in your basket` : `${n.length} items are in your basket`);
}
const refresh = () => (route()[0] === "tryon" ? (TRY.refresh(), $("#nav").querySelector('[href="#basket"] .ni').innerHTML = icon("basket") + (S.basket.length ? `<i>${S.basket.length}</i>` : ""), save()) : render());
const ACT = {
  skip() { $("#main").focus(); $("#main").scrollIntoView(); },
  about() { $("#about").scrollIntoView(); },
  ...ACCOUNT.actions,
  ...QUIZ.actions,
  ...TRY.actions,
  guest() { S.joined = true; location.hash = onward(); },
  add(id) { addItems([id]); refresh(); },
  remove(id) { S.basket = S.basket.filter((x) => x !== id); toast(`${prod(id).name} removed`); refresh(); },
  addlook(id) { addItems(LOOKS.find((l) => l.id === id).items); refresh(); },
  swap(a) { const [from, to] = a.split("|"); S.basket = S.basket.map((x) => (x === from ? to : x)); toast(`Swapped for ${prod(to).name}`); render(); },
  bview(v) { S.bview = v; render(); },
  idea() { S.idea++; render(); },
  peek(id) {
    const p = prod(id);
    document.querySelectorAll(".peek").forEach((e) => e.classList.toggle("up", e.dataset.arg === id));
    $("#peeked").innerHTML = `<div><p class="brand">${p.brand}</p><h3>${p.name}</h3><p>${money(p.price)}</p></div><div class="row">${p.wear ? `<a class="btn small quiet" href="#tryon/${id}">Try on</a>` : ""}${btn("Remove", "remove", id, "small quiet")}</div>`;
  },
  vote(a) { const [id, side] = a.split("|"); if (S.votes[id] === side) delete S.votes[id]; else S.votes[id] = side; route()[0] === "home" ? (toast("Vote added"), render()) : render(); },
  ask() {
    const [x, y] = generate(), id = "me" + Date.now();
    S.polls.unshift({ id, by: "me", q: "Which one should I wear?", a: x.items, b: y.items, votes: {} });
    location.hash = "friends";
    setTimeout(() => { // example friends answer, so you can see how results look
      const p = S.polls.find((q) => q.id === id); if (!p) return;
      S.friends.forEach((f, i) => { p.votes[f] = i % 3 === 1 ? "b" : "a"; }); save();
      if (route()[0] === "friends") { render(); toast("Your example friends voted"); }
    }, 2200);
  },
  friend(id) { S.friends = S.friends.includes(id) ? S.friends.filter((x) => x !== id) : [...S.friends, id]; render(); },
  norecord() { document.cookie = "lo-opt-out=1; path=/; max-age=63072000; SameSite=Lax"; location.reload(); }, // the reload ends the current recording
  reset() { S = fresh(); TRY.clear(); try { sessionStorage.removeItem("glo"); } catch { /* nothing stored */ } if (route()[0] === "welcome") render(true); else location.hash = "welcome"; toast("Demo cleared"); },
};
document.addEventListener("click", (e) => {
  const el = e.target.closest("[data-act]"); if (!el) return;
  if (el.tagName === "A") e.preventDefault();
  const act = el.dataset.act, arg = el.dataset.arg; ACT[act](arg);
  if (!document.contains(el) && route()[0] === "tryon") [...document.querySelectorAll(`[data-act="${act}"]`)].find((x) => x.dataset.arg === arg)?.focus({ preventScroll: true });
});

/* ---------- Forms ---------- */
document.addEventListener("input", (e) => {
  const t = e.target;
  if (t.id === "budget") $("#budgetout").textContent = money(+t.value);
  if (t.id === "email" || t.id === "age") showError(t, "");
  if (t.closest("#meform")) {
    const d = new FormData($("#meform"));
    S.name = d.get("name").trim(); S.bio = d.get("bio").trim(); S.vibes = d.getAll("vibes"); S.cats = d.getAll("cats");
    for (const k of ["bg", "hair", "hc", "skin", "top", "badge"]) S.look[k] = d.get(k) ?? S.look[k];
    $("#mecard").innerHTML = meCard(); $("#facepick").innerHTML = avatar({ ...S.look, badge: "", bg: "#fbf9f5" }); save();
  }
});
function showError(input, text) {
  const box = $(`#${input.id}-error`); box.textContent = text; box.hidden = !text;
  if (text) input.setAttribute("aria-invalid", "true"); else input.removeAttribute("aria-invalid");
}
document.addEventListener("submit", (e) => {
  e.preventDefault(); const f = e.target;
  if (f.id === "addfriend") { const n = $("#fname").value.trim(); if (n) { S.invited.push(n); render(); toast(`${n} added to this demo`); $("#fname").focus(); } }
  if (f.id === "signup") {
    const m = $("#email"), a = $("#age"), v = m.value.trim();
    showError(m, !v ? "Enter your email address." : m.validity.typeMismatch || !/^\S+@\S+\.[^.\s@]{2,}$/.test(v) ? "Check your email address. It should look like name@example.com." : "");
    showError(a, a.checked ? "" : "You need to be 13 or older.");
    const bad = $('[aria-invalid="true"]', f); if (bad) return bad.focus();
    f.reset(); f.hidden = true; $("#done").hidden = false; $("#done").focus(); // the email is cleared, never sent
  }
});
render();
ACCOUNT.ready();
