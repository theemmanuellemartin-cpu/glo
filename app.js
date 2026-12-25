// glo demo. Photos are never sent or saved. Without an account, style choices live in this browser tab only.
// The email and feedback at checkout are sent to the glo team with Netlify Forms: see __forms.html.
// Real creators have their own side of the site: see studio.js.
// So do brands, whose products join the shop: see brands.js, deals.js and talks.js.
// Accounts are real: see accounts.js. So are memberships, and the totes and questions that come with them: see member.js.
const $ = (s, el = document) => el.querySelector(s);
const esc = (s) => String(s).replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);
const money = (n) => "$" + n.toLocaleString("en-US", { minimumFractionDigits: Number.isInteger(n) ? 0 : 2, maximumFractionDigits: 2 });
const cap = (s) => s[0].toUpperCase() + s.slice(1);
const prod = (id) => PRODUCTS.find((p) => p.id === id) || BRANDS.missing(id); // brands' own products load a moment later
const person = (id) => PEOPLE.find((p) => p.id === id);
const sum = (ids) => Math.round(ids.reduce((t, id) => t + prod(id).price, 0) * 100) / 100;

const fresh = () => ({
  joined: false, name: "", bio: "", goal: GOALS[0], budget: 60, vibes: [], cats: [], matched: false, quiz: {}, lit: [],
  look: { skin: "#d2a27c", hair: "long", hc: "#40302a", top: "#e8c3b6", bg: "#f3dad7", badge: "" },
  basket: [], totes: [], tote: null, bview: "tote", friends: ["ivy", "sam", "amina"], invited: [], votes: {}, polls: [], idea: 0, game: GAME.blank(),
  shade: null, // answers from "Find your shades" (shades.js)
  opened: [], payer: "", // at checkout: the stores someone has opened, and who said an adult is paying
});
BRANDS.restore();
let S = fresh();
try { S = { ...S, ...JSON.parse(sessionStorage.getItem("glo") || "{}") }; } catch { /* starts fresh */ }
S.game = GAME.clean(S.game);
S.basket = S.basket.filter((id) => !RETIRED.includes(id));
// After the front page: the four forms first, then the picks once they’re done.
const onward = () => (S.matched ? "home" : "match");
const save = () => { MEMBER.sync(); QUIZ.sync(); try { sessionStorage.setItem("glo", JSON.stringify(S)); } catch { /* still works, just not after a refresh */ } };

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
function ranked() {
  if (!S.matched) return PRODUCTS;
  const left = S.budget - sum(S.basket), said = QUIZ.answers();
  const score = (p) => p.vibes.filter((v) => S.vibes.includes(v)).length * 2 + (S.cats.includes(p.cat) ? 3 : 0) + (p.for || []).filter((x) => said.includes(x)).length * 2 + (p.price <= left ? 2 : -12);
  return [...PRODUCTS].sort((a, b) => score(b) - score(a));
}
const personalize = () => ranked().filter((p) => !S.basket.includes(p.id));
// The first 8 on For you: the best fits, but no more than 2 of one kind, so it isn’t all blush.
function forYou() {
  if (!S.matched) return FIRST_LOOK.map(prod);
  const n = {}, all = personalize(), kind = (p) => p.wear || p.art, some = all.filter((p) => (n[kind(p)] = (n[kind(p)] || 0) + 1) <= 2);
  return [...some, ...all.filter((p) => !some.includes(p))].slice(0, 8);
}
const swapFor = (id) => PRODUCTS.filter((p) => p.wear && p.wear === prod(id).wear && p.price < prod(id).price && !S.basket.includes(p.id)).sort((a, b) => a.price - b.price)[0];

/* ---------- Pieces used on several pages ---------- */
const btn = (label, act, arg = "", cls = "") => `<button type="button" class="btn ${cls}" data-act="${act}" data-arg="${esc(arg)}">${label}</button>`;
const collage = (ids) => `<div class="collage n${Math.min(ids.length, 4)}">${ids.slice(0, 4).map((id) => art(prod(id))).join("")}</div>`;
const tag = (p) => `<span class="tag">${p.real ? "glo creator" : `Example ${p.kind === "creator" ? "creator" : "friend"}`}</span>`;
const canTry = (ids) => ids.some((id) => prod(id).wear);

const because = (p) => { const m = QUIZ.shared(p); return m.length ? `<p class="because">You said: ${m.slice(0, 2).join(", ")}</p>` : ""; };
function productCard(p, later) { // later: in a long list, so its photo loads when it’s near
  const inB = S.basket.includes(p.id);
  return `<article class="product"><div class="tile">${later === true ? lazy(p) : art(p)}</div>
    <p class="brand">${p.brand}</p><h3>${p.name}</h3><p class="price">${money(p.price)}</p>${SHADES.line(p)}${because(p)}${p.by ? `<p class="because">Added by the brand</p>` : ""}
    <div class="row">${btn(inB ? "Added" : "Add", inB ? "remove" : "add", p.id, inB ? "small on" : "small").replace("<button", `<button aria-pressed="${inB}" aria-label="${inB ? "Remove" : "Add"} ${p.brand} ${p.name}"`)}
    ${p.wear ? `<a class="btn small quiet" href="#tryon/${p.id}" aria-label="Try on ${p.brand} ${p.name}">Try on</a>` : ""}</div>
    ${BUY.cut(p)}<a class="shop" ${BUY.attrs(p)}>See at ${p.store || p.brand}<span class="sr"> (opens a new tab)</span></a></article>`;
}
function lookCard(l) {
  const who = person(l.by), total = sum(l.items);
  return `<article class="look">${collage(l.items)}<div><h3>${l.title}</h3>
    <p>${who.name}, ${l.items.length} items, ${money(total)}</p>${l.note ? `<p class="fine">${l.note}</p>` : ""}${l.paid ? `<span class="tag">Paid or gifted</span>` : ""}
    <p class="fit">${total <= S.budget ? "Fits your budget" : `${money(Math.round((total - S.budget) * 100) / 100)} over your budget`}</p>
    <div class="row">${btn("Add all", "addlook", l.id, "small")}${canTry(l.items) ? `<a class="btn small quiet" href="#tryon/${l.id}" aria-label="Try on ${l.title}">Try on</a>` : ""}</div></div></article>`;
}
function personCard(p, extra = "") {
  return `<a class="person" href="#profile/${p.id}">${avatar(p.look)}<span><b>${p.name}</b><span>${p.bio}</span>${extra}${p.kind === "creator" ? tag(p) : ""}</span></a>`;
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
// extra: shells hanging on the front (see game.js)
// design: how someone made their tote look (see design.js)
function toteView(ids, tappable, extra = "", design = TOTE) {
  const n = Math.min(ids.length, 9);
  return `<div class="tote">${TOTE_BACK}${ids.slice(0, 9).map((id, i) => {
    const back = n > 5 && i % 2 === 1, x = n === 1 ? 50 : 20 + (60 * i) / (n - 1);
    const st = `left:${x}%;bottom:${back ? 58 : 46}%;--r:${Math.round((x - 50) * 0.5)}deg;z-index:${back ? 1 : 2}`;
    return tappable ? `<button type="button" class="peek" style="${st}" data-act="peek" data-arg="${id}" aria-label="${prod(id).brand} ${prod(id).name}, ${money(prod(id).price)}">${art(prod(id))}</button>` : `<span class="peek" style="${st}">${art(GAME.piece(id))}</span>`;
  }).join("")}${toteFront(design)}${extra}</div>`;
}

/* ---------- Pages ---------- */
// On the first page: a phone open on one product, with others coming out of it. [product, left %, top %, width %, turn, in front of the phone?]
const POPPING = [["parke-mock", 0, 9, 35, -12, 0], ["sf-mask", 27, -3, 22, -9, 0], ["gisou", 51, -4, 24, 10, 0], ["vs-pajama", 60, 0, 50, 10, 0], ["sf-balm", 13, 36, 24, -16, 1], ["rhode-blush", 66, 37, 28, 11, 1], ["ed-tote", 1, 61, 33, -8, 1], ["rhode-tint", 61, 58, 24, 17, 1], ["samba", 60, 77, 38, -7, 1], ["prada-symbole", 21, 76, 30, -10, 1]];
function phone() {
  const p = prod("madhappy");
  return `<div class="popphone" role="img" aria-label="glo on a phone, with clothes, makeup, skincare and shoes from different brands coming out of it">${POPPING.map(([id, x, y, w, r, front]) => `<span class="pop ${front ? "front" : ""}" style="left:${x}%;top:${y}%;width:${w}%;--r:${r}deg">${art(prod(id))}</span>`).join("")}
    <div class="handset"><div class="screen">${LOGO()}<div class="shot">${art(p)}</div><p>${p.brand}</p><b>${p.name}</b><i>Add to basket</i></div></div></div>`;
}

const V = {};

// The questions on the first page, under "About glo". Each one is a question and its answer.
const FAQ = [
  ["Is glo free?", `Yes. You can find your match, fill a basket, play and vote for free, and you get one free try-on. Memberships are $1.99 or $4.99 a month and add more, like unlimited try-ons and help finding your makeup shades. <a href="#membership">See memberships</a>`],
  ["Do I need an account?", "No, you can continue as a guest. Without an account, most things are gone when you close the tab, so you’d fill in the style forms again next time. You need one to join a membership or apply to be a creator."],
  ["Can I buy things on glo?", "Yes. Fill your basket, check out, and buy each thing from the store that sells it. You pay the store, and it handles shipping and returns. If you’re under 18, a parent or guardian needs to pay. When glo earns a cut from a link, it says so."],
  ["How do try-ons work?", "Pick a look or one item and see it on a model, your own photo or your camera. The clothes are lookalikes, so color, fit and size will differ from the real thing. Your photo stays on your device."],
  ["Are the creators real?", "Anyone marked “Example creator” is made up. Anyone marked “glo creator” is a real person who applied and was approved."],
  ["How do I become a creator?", `You need to be 13 or older, with 10,000 followers or more on YouTube, TikTok or Instagram. <a href="#studio">Apply to be a creator</a>`],
  ["I have a brand. Can I join?", `Yes, if you sell hair, skincare, makeup or clothes on your own website. You can add products and work with creators. <a href="#brands">Bring your brand to glo</a>`],
  ["Can I play with my real friends?", "Not yet. The friends in the Tote Challenge and the votes are examples for now."],
  ["What if I’m under 13?", "You can look around as a guest. To make an account, you need a parent or guardian’s email, and they have to approve it."],
  ["How do I cancel a membership?", `Log in and open <a href="#membership">Memberships</a>. You can cancel there at any time.`],
];

// The moving strip under the first screen. It holds four copies so it never runs out; only the first can be reached by keyboard or read aloud.
const BELT = [["creators", "Creators who match your style"], ["tryon", "Try it on before you buy"], ["shop", "Hair, skincare, makeup and clothes"], ["play", "Play the Tote Challenge"], ["friends", "Vote on looks with friends"], ["me", "Make your profile yours"]];
const SPARK = '<svg class="spark" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 1c1.400 7 4 9.600 11 11-7 1.400-9.600 4-11 11-1.400-7-4-9.600-11-11 7-1.400 9.600-4 11-11z"/></svg>';
let beltStopped = false;
function belt() {
  const copy = (n) => `<ul ${n ? 'aria-hidden="true"' : ""}>${BELT.map(([id, l]) => `<li><a href="#${id}" ${n ? 'tabindex="-1"' : ""}>${icon(id)}${l}</a>${SPARK}</li>`).join("")}</ul>`;
  return `<section class="belt ${beltStopped ? "stopped" : ""}" aria-label="What you can do on glo"><div class="reel">${[0, 1, 2, 3].map(copy).join("")}</div><button class="beltstop" data-act="belt" aria-pressed="${beltStopped}" aria-label="Stop the moving strip"><svg viewBox="0 0 24 24" aria-hidden="true"><path class="pause" d="M8 5v14M16 5v14"/><path class="play" d="M8 5l11 7-11 7z"/></svg></button></section>`;
}
V.welcome = () => `
<section class="welcome">
  <div class="intro">
    <h1>${LOGO()}</h1>
    <p class="lead">Creator style that fits you, your budget and your friends’ opinions.</p>
    <div class="entry" id="entry">${ACCOUNT.start()}</div>
  </div>
</section>
${belt()}
<section class="band pinkband"><div class="split">
  <div class="tote-wrap">${toteView(["rhode-tint", "cerave", "uniqlo-tee", "kitsch", "ed-jeans", "elf-blush"], false)}</div>
  <div><h2>You want the trend. You don’t want the search.</h2>
  <dl class="plain">
    <div><dt>No time to shop</dt><dd>See whole looks and add every piece in one tap.</dd></div>
    <div><dt>Trendy, but not you</dt><dd>A few questions match you with a creator who dresses the way you’d like to.</dd></div>
    <div><dt>Hard to find</dt><dd>Hair, skincare, makeup and clothes sit in one basket, with links to the stores.</dd></div>
  </dl></div></div></section>
<section class="band"><div class="split">
  ${phone()}
  <div><h2>Three ways glo thinks for you</h2>
  <ul class="starred">
    <li>${SPARK}<div><h3>Analysis</h3><p>Compares your goal, budget and taste with each creator, and tells you why they fit.</p></div></li>
    <li>${SPARK}<div><h3>Generation</h3><p>Turns what’s in your basket into different ways to wear it.</p></div></li>
    <li>${SPARK}<div><h3>Personalization</h3><p>Moves the picks that suit you, and that you can afford, to the top.</p></div></li>
  </ul><p class="fine">This demo uses simple rules for all three, not an AI model.</p></div></div></section>
<section class="band shellband"><h2>Who glo is for</h2>
  <div class="three">
    <div><h3>Teens who love a creator’s style</h3><p>Get the feeling of the look, made to work for you.</p></div>
    <div><h3>Creators</h3><p>Share your outfits in one place. Once you’re in, you can apply for brand deals and message brands.</p><p><a href="#studio">Apply to be a creator</a></p><p><a href="#brands">I have a brand</a></p></div>
    <div><h3>Anyone on a budget</h3><p>Set your number first. If a pick goes over, glo looks for a cheaper swap.</p></div>
  </div></section>`;

// Pages of their own, linked from the footer. They have no side menu, and stay open while someone still has forms to fill in.
const INFO = ["about", "faq", "privacy"];
V.about = () => `<article class="info"><h1>About glo</h1><p>glo is a style app for teens, and this is an early demo. People marked “Example” are made up. The products are real, and you buy them from their stores, not from glo. Products marked “Added by the brand” come from brands that joined glo. No other brand has approved it. The product photos belong to their brands. If glo earns a cut when you use a link, it says so. Prices were checked in December 2026 and may have changed.</p></article>`;
V.faq = () => `<article class="info faq"><h1>FAQ</h1>${FAQ.map(([q, a]) => `<details><summary>${q}${icon("plus")}</summary><p>${a}</p></details>`).join("")}</article>`;
V.privacy = () => `<article class="info"><h1>Privacy</h1><p><b>If you make an account,</b> we save your email, nickname, age group and a password we can’t read, so you can log in. We also save your answers to the style forms, so you only fill them in once. Netlify, which runs our site, stores all of this for us. We don’t save your date of birth. You stay logged in on this device until you log out. We also save which products you picked for your free try-on, and this browser remembers them too.</p><p><b>If you join a membership,</b> we save your level, your totes, how you designed them and any questions you send to creators. The creator you ask can read your question, but not who sent it. The glo team can read it too. If you use Find your shades, we save your skin tone, your undertone answers and how you like your makeup with your style answers. Only you can see them. If you use a selfie there, it’s read on your device and never sent or saved. Payments go through a company called Stripe, which gets your email and the card details. We never see the card.</p><p><b>If you play the Tote Challenge</b> with an account, we save your looks, votes, stamps, shells and the clothes you listed. Only you can see them. Without an account they stay in this browser tab.</p><p><b>If you apply to be a creator,</b> we save your name, your usernames, what you wrote and what we find. Our AI agent, which runs on a model from a company called Anthropic, reads your public profiles and searches the web for you. The glo team sees its report. If you get in, your name, page, looks and one verified profile are public. The glo team can read the creators’ chat.</p><p><b>If you apply as a brand,</b> we save your brand’s name, website, what you wrote, your products and your deals. The AI agent reads your website, checks each product and searches the web for your brand. Shoppers see your products, and approved creators see your brand and deals.</p><p><b>If a brand and a creator message each other,</b> we save the messages. Only the two of them and the glo team can read them. When a creator applies for a deal, the brand sees their name, verified profile and note. If the brand says yes, their looks with its products are marked “Paid or gifted”, and ambassadors get a label on their page.</p><p><b>If you’re under 13,</b> we ask for a parent or guardian’s email instead of yours, and the account only works once they approve it.</p><p><b>To delete your account,</b> log in, open Me and choose “Delete my account”. That also ends any membership and deletes your style and shade answers, totes, questions, game progress, creator or brand page, deals and messages. A parent can do this too, with their email.</p><p>Without Level 2, your basket stays in this browser tab until you close it. So do your profile’s colors and icon, and without an account, your style answers. If you use your own photo or camera to try things on, glo finds your face and body on your device to place them. glo never sends or saves your photos or those positions. </p><p><b>If you leave your email or feedback at checkout,</b> the glo team gets what you send. You can leave feedback without your email. Netlify stores it for us, along with basic details like your IP address. We don’t send your basket with it.</p><p><b>To see how people use glo,</b> a service called Lucky Orange records visits: the pages you open, what you tap or click (including your answers in the forms), how you scroll, and details like your device and rough location. It isn’t meant to record what you type or your try-on photo, and we hide names and emails from it.</p>${recording()}<p><b>If you send us feedback,</b> a service called Usersnap gets what you write, any screenshot or recording you add, and basic details like your device and rough location. A screenshot can show your photo if it’s on the screen, so check it before you send.</p><p><b>If you buy something,</b> you do it on the store’s website, which has its own rules. glo doesn’t see your card, address or order. Links marked “glo earns a cut” go through a company that counts sales for the store. It can see that you came from glo and may use cookies, but we don’t send it your name or email. glo doesn’t show any other ads.</p>${btn("Clear my demo", "reset", "", "small quiet")}</article>`;
const FOOT = [["Explore", [["shop", "Shop"], ["creators", "Creators"], ["tryon", "Try on"], ["play", "Tote Challenge"]]], ["Join in", [["membership", "Memberships"], ["studio", "Apply to be a creator"], ["brands", "Bring your brand"]]], ["Good to know", [["about", "About glo"], ["faq", "FAQ"], ["privacy", "Privacy"]]]];
const footer = () => `<div class="foottop"><div class="footmark">${LOGO()}<p>Creator style that fits you.</p></div><nav class="footcols" aria-label="Footer">${FOOT.map(([t, links]) => `<div><h2>${t}</h2><ul>${links.map(([id, l]) => `<li><a href="#${id}">${l}</a></li>`).join("")}</ul></div>`).join("")}</nav></div><p class="footend">© 2026 glo. This is an early demo.</p>`;

V.home = () => {
  const m = matches()[0], q = POLLS.find((p) => !S.votes[p.id]);
  return `<h1 class="lo-sensitive">${S.name ? `Hi, ${esc(S.name)}` : "For you"}</h1>
  ${S.matched ? `<section class="hero-match"><div>${avatar({ ...m.c.look, bg: "#fbf9f5" }, "big")}</div><div><h2>${m.c.name} is your closest match</h2><ul class="why">${m.why.map((w) => `<li>${w}</li>`).join("")}</ul><div class="row"><a class="btn" href="#profile/${m.c.id}">See their looks</a><a class="btn quiet" href="#match">Change answers</a></div></div></section>`
  : `<section class="hero-match"><div class="faces large">${["mara", "theo", "zuri", "noa"].map((x) => avatar(person(x).look)).join("")}</div><div><h2>Who’s your style match?</h2><p>Fill in four forms, light the bulb and we’ll find a creator who fits.</p><a class="btn" href="#match">Find my match</a></div></section>`}
  ${GAME.teaser()}${SHADES.teaser()}
  <section><div class="head"><h2>${S.matched ? "Picked for you" : "Start with these"}</h2><p>Budget ${money(S.budget)}. <a href="#match">Change</a></p></div>
  <div class="products">${forYou().map(productCard).join("")}</div>
  <a class="shopall" href="#shop">${icon("shop")}<span><b>Shop all ${PRODUCTS.length} products</b><span>From ${SHOP.stores().length} brands and stores</span></span></a></section>
  ${q ? `<section><div class="head"><h2>Your friends want your opinion</h2><p><a href="#friends">All votes</a></p></div>${pollCard(q)}</section>` : ""}
  <section><h2>Whole looks</h2><div class="looks">${[...LOOKS].sort((a, b) => (sum(a.items) <= S.budget ? 0 : 1) - (sum(b.items) <= S.budget ? 0 : 1)).slice(0, 4).map(lookCard).join("")}</div></section>`;
};

V.match = () => QUIZ.page();
V.shop = (a) => SHOP.page(a);

V.creators = () => `<h1>Creators</h1><p class="lead">Full looks with prices, sorted by how well they fit you.</p>
  ${S.matched ? "" : `<p class="banner">Fill in four forms to see who fits best. <a href="#match">Find my match</a></p>`}
  <div class="people">${matches().map(({ c, why }) => personCard(c, S.matched ? `<span class="fit">${why.length ? why.join(". ") + "." : "A different style from yours, if you want a change."}</span>` : `<span class="fit">${c.vibes.map(cap).join(", ")}</span>`)).join("")}</div>
  <p class="fine">Anyone marked “Example creator” is made up, not a real person.</p>${STUDIO.invite()}`;

V.profile = (id) => {
  const p = person(id); if (!p) return V.creators();
  const looks = LOOKS.filter((l) => l.by === id), items = [...new Set(looks.flatMap((l) => l.items))].map(prod), r = analyze(p), isF = S.friends.includes(id);
  return `<a class="back" href="#${p.kind === "creator" ? "creators" : "friends"}">${icon("back")} ${p.kind === "creator" ? "Creators" : "Friends"}</a>
  <section class="cover" style="background:${p.look.bg}">${avatar({ ...p.look, bg: "#fbf9f5" }, "big")}<div>${tag(p)}<h1>${p.name}</h1><p>${p.bio}</p>${p.proof ? `<p><a href="${esc(p.proof.url)}" target="_blank" rel="noopener noreferrer nofollow">${p.proof.platform} @${esc(p.proof.handle)}<span class="sr"> (opens a new tab)</span></a>${p.proof.followers ? `, ${p.proof.followers.toLocaleString("en-US")} followers when we checked` : ""}</p>` : ""}${p.ambassador?.length ? `<p><span class="tag">Ambassador for ${p.ambassador.join(", ")}</span></p>` : ""}<p class="words">${[...p.vibes, ...p.cats].map((v) => `<span>${cap(v)}</span>`).join("")}</p>
  ${p.kind === "friend" ? btn(isF ? "Friends" : "Add friend", "friend", id, isF ? "small on" : "small") : ""}</div></section>
  ${S.matched && r.why.length ? `<section><h2>Why you two match</h2><ul class="why">${r.why.map((w) => `<li>${w}</li>`).join("")}</ul></section>` : ""}
  <section><h2>Looks</h2><div class="looks">${looks.map(lookCard).join("")}</div></section>
  ${p.kind === "creator" ? MEMBER.ask(p) : ""}
  <section><h2>Every pick</h2><div class="products">${items.map(productCard).join("")}</div></section>
  <p class="fine">${p.real ? "Brands on glo add the products marked “Added by the brand”. No other brand has approved this page." : `${p.name} is a made-up example. No brand has approved this page.`}${p.kind === "creator" && !p.real ? " In the finished app, a real creator could earn a commission here, and paid picks would be labeled." : ""}</p>`;
};

V.basket = () => {
  const b = S.basket, total = sum(b), over = Math.round((total - S.budget) * 100) / 100;
  const title = `<h1>${MEMBER.level > 1 ? "Your totes" : "Your basket"}</h1>${MEMBER.toteTabs()}`;
  if (!b.length) return `${title}<section class="empty">${toteView([], false, GAME.charms(), DESIGN.now())}<h2>Nothing in here yet</h2><p>Add a whole look or one small thing.</p><a class="btn" href="#shop">Shop everything</a></section>${DESIGN.panel()}`;
  const ways = generate(), swap = over > 0 ? b.map((id) => [id, swapFor(id)]).filter(([, s]) => s).sort((x, y) => (prod(y[0]).price - y[1].price) - (prod(x[0]).price - x[1].price))[0] : null;
  return `${title}<div class="basket"><section>
    <div class="toggle" role="group" aria-label="Basket view">${["tote", "list"].map((v) => `<button type="button" data-act="bview" data-arg="${v}" aria-pressed="${S.bview === v}">${v === "tote" ? "In the tote" : "As a list"}</button>`).join("")}</div>
    ${S.bview === "tote" ? `${toteView(b, true, GAME.charms(), DESIGN.now())}${DESIGN.panel()}<div id="peeked" class="peeked"><p>${b.length > 9 ? `Showing 9 of ${b.length} items. See the rest in the list.` : "Tap something in the tote to see it."}</p></div>`
    : `<ul class="list">${b.map((id) => { const p = prod(id); return `<li><div class="tile">${art(p)}</div><div><p class="brand">${p.brand}</p><h3>${p.name}</h3><p>${money(p.price)}</p>${SHADES.line(p)}</div>${btn("Remove", "remove", id, "text").replace("<button", `<button aria-label="Remove ${p.brand} ${p.name}"`)}</li>`; }).join("")}</ul>`}
    </section>
    <section class="sumup"><p class="total"><span>${b.length} ${b.length === 1 ? "item" : "items"}</span><b>${money(total)}</b></p>
      <div class="meter" role="img" aria-label="${money(total)} of your ${money(S.budget)} budget"><i style="width:${Math.min(100, (total / S.budget) * 100)}%"></i></div>
      <p>${over > 0 ? `${money(over)} over your ${money(S.budget)} budget.` : `${money(Math.round(-over * 100) / 100)} left of your ${money(S.budget)} budget.`} <a href="#match">Change</a></p>
      ${swap ? `<div class="swap"><p>Swap the ${prod(swap[0]).name} for ${swap[1].brand} ${swap[1].name} and save ${money(Math.round((prod(swap[0]).price - swap[1].price) * 100) / 100)}.</p>${btn("Swap it", "swap", swap[0] + "|" + swap[1].id, "small")}</div>` : ""}
      <a class="btn wide" href="#checkout">Check out</a><p class="fine">Before tax and shipping. You pay each store, not glo.</p></section></div>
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

const SKINS = ["#f0d3bd", "#e9c7ab", "#d2a27c", "#a87350", "#8f5f43", "#5e3d2c"], HAIRS = Object.keys(HAIRDOS),
  // SKINS are the six that shades are matched to (data.js), in order. FACES are all the ones for drawing yourself.
  FACES = ["#f8e3d6", "#f0d3bd", "#e9c7ab", "#e0b58d", "#d2a27c", "#c68f62", "#b98f63", "#a87350", "#9a6238", "#8f5f43", "#7a4a2e", "#5e3d2c", "#4a2d20", "#3a241b"],
  HCS = ["#171311", "#2b211d", "#40302a", "#6b4a36", "#8f6644", "#a8673f", "#b5512f", "#7d2f2b", "#d9b27c", "#ecdcb4", "#a9a49c", "#d9a7a0", "#8e6fa6", "#66718a", "#4f7a6a"], BGS = ["#f3dad7", "#ebe0d2", "#e8c3b6", "#dfe5e8", "#fbf9f5"], TOPS = ["#e8c3b6", "#fbf9f5", "#a9b9c8", "#66718a", "#dc8f92"];
const NAMES = { "#f8e3d6": "Porcelain", "#e0b58d": "Golden", "#c68f62": "Honey", "#b98f63": "Olive", "#9a6238": "Caramel", "#7a4a2e": "Chestnut", "#4a2d20": "Espresso", "#3a241b": "Ebony", "#171311": "Jet black", "#40302a": "Dark brown", "#8f6644": "Light brown", "#b5512f": "Copper", "#7d2f2b": "Burgundy", "#ecdcb4": "Platinum", "#a9a49c": "Gray", "#8e6fa6": "Purple", "#4f7a6a": "Green", "#f0d3bd": "Fair", "#e9c7ab": "Light", "#d2a27c": "Medium", "#a87350": "Tan", "#8f5f43": "Brown", "#5e3d2c": "Deep", "#2b211d": "Black", "#6b4a36": "Brown", "#a8673f": "Auburn", "#d9b27c": "Blonde", "#d9a7a0": "Pink", "#66718a": "Blue", "#f3dad7": "Light pink", "#ebe0d2": "Sand", "#e8c3b6": "Blush", "#dfe5e8": "Mist", "#fbf9f5": "Shell", "#a9b9c8": "Denim", "#dc8f92": "Rose" };
const swatches = (key, list) => `<div class="swatches">${list.map((x) => `<label><input type="radio" name="${key}" value="${x}" ${S.look[key] === x ? "checked" : ""}><span style="background:${x}"></span><span class="sr">${NAMES[x]}</span></label>`).join("")}</div>`;
// Each hair choice is drawn on the person's own face, and redrawn when they change a color.
const hairFace = (look, h) => avatar({ ...look, hair: h, badge: "", bg: "#fbf9f5" });
const hairPicks = (look) => `<div class="iconpick hairpick">${HAIRS.map((h) => `<label><input type="radio" name="hair" value="${h}" ${look.hair === h ? "checked" : ""}>${hairFace(look, h)}<span>${HAIRDOS[h][0]}</span></label>`).join("")}</div>`;
const redrawHair = (look) => document.querySelectorAll(".hairpick label").forEach((l) => { $("svg", l).outerHTML = hairFace(look, $("input", l).value); });
const meCard = () => `<div class="cover" style="background:${S.look.bg}">${avatar({ ...S.look, bg: S.look.bg === "#fbf9f5" ? "#f3dad7" : "#fbf9f5" }, "big")}<div><h2 class="lo-sensitive">${esc(S.name || "Your name")}</h2><p class="lo-sensitive">${esc(S.bio || "A line about your style.")}</p><p class="words">${[...S.vibes, ...S.cats].map((v) => `<span>${cap(v)}</span>`).join("")}</p><p>After ${S.goal}, up to ${money(S.budget)}</p>${S.game.worn.length ? `<p class="wornshells"><span class="sr">Shells from the Tote Challenge</span>${GAME.worn()}</p>` : ""}</div></div>`;
V.me = () => `<h1>Your style profile</h1><div class="me"><div id="mecard" class="stick">${meCard()}</div>
<form id="meform" class="form">
  <div class="field lo-sensitive"><label for="mname">Nickname</label><input id="mname" name="name" maxlength="20" autocomplete="off" value="${esc(S.name)}"><p class="hint">Not your full name.</p></div>
  <div class="field lo-sensitive"><label for="mbio">Your style in one line</label><input id="mbio" name="bio" maxlength="80" autocomplete="off" value="${esc(S.bio)}"></div>
  <fieldset><legend>Icon</legend><div class="iconpick">${["", ...Object.keys(BADGES)].map((b) => `<label><input type="radio" name="badge" value="${b}" ${S.look.badge === b ? "checked" : ""}>${b ? avatar({ badge: b, bg: "#fbf9f5" }) : `<span id="facepick">${avatar({ ...S.look, badge: "", bg: "#fbf9f5" })}</span>`}<span>${b ? cap(b) : "Me"}</span></label>`).join("")}</div></fieldset>
  <fieldset><legend>Card color</legend>${swatches("bg", BGS)}</fieldset>
  <fieldset><legend>Hair or head covering</legend>${hairPicks(S.look)}</fieldset>
  <fieldset><legend>Hair or covering color</legend>${swatches("hc", HCS)}</fieldset>
  <fieldset><legend>Skin tone</legend>${swatches("skin", FACES)}</fieldset>
  <fieldset><legend>Top</legend>${swatches("top", TOPS)}</fieldset>
  <fieldset><legend>Your vibe</legend>${chips("vibes", VIBES, S.vibes)}</fieldset>
  <fieldset><legend>You’re into</legend>${chips("cats", CATS, S.cats)}</fieldset>
  <p class="fine">${ACCOUNT.user() ? "Your vibe and what you’re into are saved to your account. Everything else here lasts until you close this tab." : "Changes show right away and last until you close this tab."}</p>
  <div class="row"><a class="btn" href="#home">See my picks</a>${btn("Clear my demo", "reset", "", "quiet")}</div>
</form></div>${MEMBER.settings()}${ACCOUNT.user() ? `<section class="account"><h2>Creators</h2><p>${STUDIO.approved() ? "You’re a creator on glo." : "Do you have 10,000 followers or more? You can apply."}</p><div class="row accountrow"><a class="btn small" href="#studio">${STUDIO.approved() ? "Open the studio" : "Create with glo"}</a></div></section>` : ""}${ACCOUNT.settings()}`;

// An account we know belongs to someone under 13 can't leave an email here.
const tooYoung = () => ACCOUNT.user()?.userMetadata?.age_group === "under13";
V.checkout = () => {
  return `<a class="back" href="#basket">${icon("back")} Basket</a><h1>Check out</h1><div class="basket">${BUY.page()}<section class="sumup">
  <form id="signup" name="interested" method="POST" novalidate><h2>Tell the glo team</h2>
    <input type="hidden" name="form-name" value="interested"><input type="hidden" name="subject" value="Someone is interested in glo"><p hidden><label>Leave this empty <input name="bot-field" tabindex="-1" autocomplete="off"></label></p>
    ${tooYoung() ? "" : `<div><label for="email">Email, if you’re interested</label><input id="email" name="email" maxlength="254" class="lo-sensitive" type="email" inputmode="email" autocomplete="email" aria-describedby="email-hint email-error"><p class="hint" id="email-hint">You can skip this and only leave feedback.</p><p class="error" id="email-error" hidden></p></div>
    <div id="agerow" hidden><label class="check"><input id="age" type="checkbox" aria-describedby="age-error"><span>I’m 13 or older</span></label><p class="error" id="age-error" hidden></p></div>`}
    <div><label for="feedback">Feedback</label><textarea id="feedback" name="feedback" class="lo-sensitive" rows="4" maxlength="1000" aria-describedby="feedback-hint feedback-error"></textarea><p class="hint" id="feedback-hint">What do you like? What should change? Leave out names, addresses and phone numbers.</p><p class="error" id="feedback-error" hidden></p></div>
    <p class="error" id="signup-error" role="alert" hidden></p><button class="btn wide">Send</button><p id="demo-note">This goes to the glo team. It doesn’t order anything. <a href="#privacy" target="_blank">Privacy</a></p></form>
  <div id="done" tabindex="-1" hidden><h2>Thank you</h2><p id="donetext"></p><a class="btn quiet" href="#home">Keep looking</a></div></section></div>`;
};

V.tryon = (arg) => TRY.page(arg);
V.membership = () => MEMBER.page();
V.play = (a) => GAME.page(a);
V.drops = () => MEMBER.dropsPage();
V.shades = () => SHADES.page();
V.studio = (a) => STUDIO.page(a);
V.brands = (a) => BRANDS.page(a);

/* ---------- Drawing the page ---------- */
const WIDE = ["shop", "tryon", "shades", "studio"]; // in the side menu on laptops, and at the top on phones
const tabs = () => [["home", "For you"], ["shop", "Shop"], ["creators", "Creators"], ["play", "Play"], ...(MEMBER.level > 1 ? [["drops", "Drops"]] : []), ["friends", "Friends"], ["me", "Me"], ["tryon", "Try on"], ...(MEMBER.level > 1 ? [["shades", "Shades"]] : []), ...(STUDIO.approved() ? [["studio", "Studio"]] : [])];
// Membership and the tote sit at the top right on every screen. The rest of these are only there on phones, where the menu has less room.
function topIcons(active) {
  const own = BRANDS.approved() ? ["brands", "My brand"] : STUDIO.approved() ? ["studio", "Studio"] : null;
  const link = ([id, l], kind, n = "") => `<a class="tryicon ${kind}" href="#${id}" ${active === id ? 'aria-current="page"' : ""}><span class="ni">${icon(id)}${n}</span><span class="toplabel">${l}</span></a>`;
  return `${own ? link(own, "phoneonly") : ""}${link(["tryon", "Try on"], "phoneonly")}${link(["shop", "Shop"], "phoneonly")}${link(["membership", "Membership"], own ? "pinned laptoponly" : "pinned")}${link(["basket", MEMBER.level > 1 ? "Totes" : "Basket"], "pinned", counted(S.basket.length, "items"))}`;
}
const counted = (n, what) => (n ? `<i>${n}<span class="sr"> ${what}</span></i>` : "");
function drawNav() {
  const [v, a] = route(), active = { profile: person(a)?.kind === "friend" ? "friends" : "creators", match: "home", checkout: "basket" }[v] || v;
  if ($("#baricons")) $("#baricons").innerHTML = topIcons(active);
  const side = { studio: STUDIO, brands: BRANDS }[v]; const bare = (!!side && !side.approved()) || QUIZ.alone(v) || INFO.includes(v); $("#nav").hidden = v === "welcome" || bare;
  document.body.classList.toggle("no-nav", bare);
  if (side?.approved()) { // creators and brands get their own menus
    $("#nav").classList.toggle("many", side.tabs().length > 6); const here = !a ? v : `${v}/${/^(m|to)-/.test(a) ? "messages" : a}`;
    $("#nav").innerHTML = side.tabs().map(([id, l, n, pic]) => `<a href="#${id}" ${here === id ? 'aria-current="page"' : ""}><span class="ni">${icon(pic || { "studio/page": "me", "studio/questions": "questions", "studio/chat": "chat", "studio/deals": "deals" }[id] || id)}${n === "!" ? `<i>!<span class="sr"> new messages</span></i>` : counted(n, "waiting")}</span>${l}</a>`).join(""); return;
  }
  $("#nav").classList.remove("many");
  $("#nav").innerHTML = tabs().map(([id, l]) => `<a href="#${id}" class="${WIDE.includes(id) ? "wideonly" : ""}" ${active === id ? 'aria-current="page"' : ""}><span class="ni">${icon(id)}${id === "drops" ? counted(MEMBER.unseen(), "new") : ""}</span>${l}</a>`).join("");
}
function route() { const [v, a] = decodeURIComponent(location.hash.slice(1)).split("/"); return [V[v] ? v : "welcome", a]; }
let last = "";
function render(moved) {
  if (QUIZ.blocks(route()[0])) { history.replaceState(null, "", "#match"); moved = true; } // the style forms come first
  const [v, a] = route(), f = document.activeElement, key = f?.dataset?.act && [f.dataset.act, f.dataset.arg];
  if (last.startsWith("tryon") && v !== "tryon") TRY.leave();
  const welcome = v === "welcome";
  document.body.className = welcome ? "is-welcome" : v === "studio" ? "in-studio" : v === "brands" ? "in-studio in-brands" : QUIZ.alone(v) ? "setup" : "";
  if (v === "studio") $("#bar").innerHTML = `<a class="studiologo" href="#studio" aria-label="glo studio">${LOGO()}<span>for creators</span></a><a class="leave" href="#home">Back to glo</a>`;
  else if (v === "brands") $("#bar").innerHTML = `<a class="studiologo" href="#brands" aria-label="glo for brands">${LOGO()}<span>for brands</span></a><a class="leave" href="#home">Back to glo</a>`;
  else if (INFO.includes(v)) $("#bar").innerHTML = `<a href="#welcome" aria-label="glo, first page">${LOGO()}</a><a class="leave" href="#${ACCOUNT.user() || S.joined ? "home" : "welcome"}">Back to glo</a>`;
  else if (QUIZ.alone(v)) $("#bar").innerHTML = `<a href="#welcome" aria-label="glo, first page">${LOGO()}</a>${v === "membership" ? `<a class="leave" href="#match">Back to the forms</a>` : ACCOUNT.user() ? btn("Log out", "logout", "", "text") : `<a class="leave" href="#welcome">Back</a>`}`;
  else $("#bar").innerHTML = welcome ? `<a href="#about">About</a><a href="#faq">FAQ</a>` : `<a href="#welcome" aria-label="glo, first page">${LOGO()}</a><div class="baricons" id="baricons"></div>`;
  drawNav();
  $("#main").innerHTML = V[v](a);
  $("#foot").hidden = !welcome && !INFO.includes(v); if (!$("#foot").hidden) $("#foot").innerHTML = footer();
  if (v === "tryon") TRY.shown();
  if (v === "drops") MEMBER.seenDrops();
  STUDIO.shown(v === "studio" ? a : "-"); BRANDS.shown(v === "brands" ? a : "-");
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
  const t = MEMBER.tote(), place = t ? `your ${t.name} tote` : "your basket";
  toast(!n.length ? `Already in ${place}` : n.length === 1 ? `${prod(n[0]).name} is in ${place}` : `${n.length} items are in ${place}`);
}
const refresh = () => (route()[0] === "tryon" ? (TRY.refresh(), drawNav(), save()) : render());
const ACT = {
  belt() { beltStopped = !beltStopped; $(".belt").classList.toggle("stopped", beltStopped); $(".beltstop").setAttribute("aria-pressed", beltStopped); },
  skip() { $("#main").focus(); $("#main").scrollIntoView(); },
  ...ACCOUNT.actions,
  ...QUIZ.actions,
  ...DESIGN.actions,
  ...TRY.actions,
  ...MEMBER.actions,
  ...RUNWAY.actions,
  ...GAME.actions,
  ...STUDIO.actions,
  ...BUY.actions,
  ...SHADES.actions,
  ...SHOP.actions,
  ...BRANDS.actions,
  ...DEALS.actions,
  ...TALKS.actions,
  async guest() { S.joined = true; await QUIZ.load(); location.hash = onward(); },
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
  vote(a) { const [id, side] = a.split("|"); if (S.votes[id] === side) delete S.votes[id]; else S.votes[id] = side; const found = S.votes[id] ? GAME.earn("cockle") : ""; if (route()[0] === "home" || found) toast(`Vote added.${found}`); render(); },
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
  reset() { S = fresh(); TRY.clear(); GAME.clear(); QUIZ.clear(); SHADES.clear(); SHOP.clear(); MEMBER.load(); QUIZ.load(); try { sessionStorage.removeItem("glo"); } catch { /* nothing stored */ } if (route()[0] === "welcome") render(true); else location.hash = "welcome"; toast("Demo cleared"); },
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
  if (["email", "age", "feedback"].includes(t.id)) showError(t, "");
  if (t.id === "email") { $("#agerow").hidden = !t.value.trim(); if ($("#feedback-error").textContent) showError($("#feedback"), ""); } // the age question is only about the email
  if (t.closest("#meform")) {
    const d = new FormData($("#meform"));
    S.name = d.get("name").trim(); S.bio = d.get("bio").trim(); S.vibes = d.getAll("vibes"); S.cats = d.getAll("cats");
    for (const k of ["bg", "hair", "hc", "skin", "top", "badge"]) S.look[k] = d.get(k) ?? S.look[k];
    $("#mecard").innerHTML = meCard(); $("#facepick").innerHTML = avatar({ ...S.look, badge: "", bg: "#fbf9f5" }); if (["hc", "skin", "top"].includes(t.name)) redrawHair(S.look); save();
  }
});
function showError(input, text) {
  const box = $(`#${input.id}-error`); box.textContent = text; box.hidden = !text;
  if (text) input.setAttribute("aria-invalid", "true"); else input.removeAttribute("aria-invalid");
}
async function sendInterest(f) {
  const button = $("button", f), box = $("#signup-error"), d = new FormData(f), email = String(d.get("email") || "").trim(), said = d.get("feedback").trim();
  if (button.disabled || (email && tooYoung())) return;
  d.set("feedback", said); if (email) d.set("email", email); else { d.delete("email"); d.set("subject", "New feedback about glo"); }
  button.disabled = true; box.hidden = true;
  try {
    const r = await fetch("/", { method: "POST", headers: { "content-type": "application/x-www-form-urlencoded" }, body: new URLSearchParams(d).toString() });
    if (!r.ok) throw new Error(r.status);
    f.reset(); f.hidden = true; if (document.contains(f)) { $("#donetext").textContent = `The glo team has your ${email && said ? "email and feedback" : email ? "email" : "feedback"}. This isn’t an order.`; $("#done").hidden = false; $("#done").focus(); }
  } catch { box.textContent = "That didn’t send. Check your connection and try again."; box.hidden = false; } finally { button.disabled = false; }
}
document.addEventListener("submit", (e) => {
  e.preventDefault(); const f = e.target;
  if (f.id === "addfriend") { const n = $("#fname").value.trim(); if (n) { S.invited.push(n); render(); toast(`${n} added to this demo`); $("#fname").focus(); } }
  if (f.id === "signup") {
    const m = $("#email"), a = $("#age"), v = m?.value.trim() || "", said = $("#feedback").value.trim(); // either one is enough
    if (m) {
      showError(m, v && (m.validity.typeMismatch || !/^\S+@\S+\.[^.\s@]{2,}$/.test(v)) ? "Check your email address. It should look like name@example.com." : "");
      showError(a, v && !a.checked ? "You need to be 13 or older to leave your email." : "");
    }
    showError($("#feedback"), v || said ? "" : m ? "Write some feedback or add your email first." : "Write some feedback first.");
    const bad = $('[aria-invalid="true"]', f); if (bad) return bad.focus();
    sendInterest(f);
  }
});
render();
ACCOUNT.ready();
BRANDS.meet().finally(() => STUDIO.meetEveryone()); // creators' looks can hold brands' products
BUY.load();
