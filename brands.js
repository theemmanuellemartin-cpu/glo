// The brands' side of glo, at #brands: applying, then a private place for their products, deals, creators and messages.
// Only brands and approved creators see it. Shoppers just see the products, marked "Added by the brand".
// The server decides who gets in and what goes in the shop (netlify/functions/brand.mjs and brand-check.mjs). This file shows it.
const BRANDS = (() => {
  const CACHE = "glo-brand-products", KIND = { paid: "Paid", gifted: "Gifted", ambassador: "Ambassador" };
  let met = false, me = null, failed = false, busy = false, editing = false, touched = false, timer; // me: what the server says about this brand
  let products = null, form = null, deals = null, offer = null; // their products and deals, and the one that's open
  const on = (sub) => { const [v, a] = route(); return v === "brands" && (sub === undefined || (a || "") === sub); };
  const approved = () => me?.status === "approved", day = (d) => new Date(d).toLocaleDateString("en-US", { month: "long", day: "numeric" });
  const typing = () => document.activeElement?.matches("#main input:not([type=radio],[type=checkbox]), #main textarea, #main select");
  const problem = (id, text) => { const e = $(id); if (e) { e.textContent = text; e.hidden = !text; } };
  const mark = (b, cls = "") => `<span class="mark ${cls}" style="background:${b.c}" aria-hidden="true">${esc([...b.name][0].toUpperCase())}</span>`;
  const site = (b) => `<a href="https://${esc(b.site)}" target="_blank" rel="noopener noreferrer nofollow">${esc(b.site)}<span class="sr"> (opens a new tab)</span></a>`;

  /* ---------- Products from brands, for everyone ---------- */
  // They join PRODUCTS, so baskets, looks and try-ons work the same way. The names can't hold < > or quotes: other pages print them as they are.
  const safe = (s) => String(s).replace(/[<>"']/g, "");
  function add(list) {
    for (let i = PRODUCTS.length; i--;) if (PRODUCTS[i].by) PRODUCTS.splice(i, 1);
    for (const p of list) {
      const kind = Object.hasOwn(KINDS, p.kind) && KINDS[p.kind]; if (!kind || !/^b-[0-9a-f-]{36}$/.test(p.id) || !/^#[0-9a-f]{6}$/i.test(p.c) || !/^https:\/\/[^"<>\s]+$/.test(p.url)) continue;
      const { name, ...draw } = kind; PRODUCTS.push({ id: p.id, by: p.by, brand: safe(p.brand), name: safe(p.name), price: Number(p.price), url: p.url, store: new URL(p.url).hostname.replace(/^www\./, ""), c: p.c, vibes: p.vibes || [], for: (p.for || []).map(safe), ...draw });
    }
  }
  function restore() { try { add(JSON.parse(sessionStorage.getItem(CACHE) || "[]")); } catch { /* they load again in a moment */ } }
  async function meet() {
    try {
      const r = await fetch("/api/brand-products"); if (!r.ok) return; const text = await r.text(), list = JSON.parse(text); let was = "[]"; try { was = sessionStorage.getItem(CACHE) || "[]"; sessionStorage.setItem(CACHE, text); } catch { /* private window */ }
      add(list); met = true; if (was === text && !S.basket.some((id) => prod(id)?.gone)) return;
      const v = route()[0]; if (v === "checkout") BUY.redraw(); else if (["home", "basket", "profile", "creators", "shop"].includes(v) && !typing()) render();
    } catch { /* the rest of the shop still works */ }
  }
  // Stands in for a brand's product that's gone or still loading, so a saved basket or look never breaks.
  const missing = (id) => (RETIRED.includes(id) || /^b-[0-9a-f-]{36}$/.test(id) ? { id, gone: true, brand: "", name: met || RETIRED.includes(id) ? "No longer on glo" : "Loading", price: 0, cat: "", art: "bottle", c: "#e2dcd2", vibes: [], for: [] } : undefined);

  /* ---------- Loading ---------- */
  async function load() {
    const u = ACCOUNT.user(); if (!u) { me = null; if (on()) render(); return; }
    try { const d = await MEMBER.api("brand"); if (ACCOUNT.user()?.id === u.id) set(d); } catch (e) { failed = e; if (on()) render(); }
  }
  function set(d) {
    const was = me?.status; me = d; failed = false; if (approved() && was === "checking") toast("Your brand is in. Welcome.");
    clearTimeout(timer); if (me.status === "checking") timer = setTimeout(load, 4000);
    if (approved() && QUIZ.untouched()) { location.hash = "brands"; return; } // brands don't need the style forms
    // Never redraws over changes that aren't saved yet.
    if (on() ? !typing() && !(touched || form || offer) : approved()) (on() ? render : drawNav)();
  }

  /* ---------- Applying ---------- */
  const perks = `<ul class="why"><li>Add your products, with links to your own store</li><li>Post brand deals and ambassador spots for creators</li><li>Message creators, and hear from them</li><li>It’s free</li></ul>`;
  const steps = (n) => `<ol class="steps">${["Apply", "Show it’s yours", "Get a decision"].map((s, i) => `<li class="${i < n ? "done" : ""}" ${i === n ? 'aria-current="step"' : ""}>${s}</li>`).join("")}</ol>`;
  const intro = (extra) => `<h1>Bring your brand to glo</h1><p class="lead">For hair, skincare, makeup and clothing brands with their own website.</p>${perks}${extra}`;
  function applyForm() {
    const a = me.application || { name: "", site: "", about: "" };
    return `${intro(steps(0))}<form id="brandform" class="form lo-sensitive" novalidate>
      <div class="field"><label for="bname">Brand name</label><input id="bname" maxlength="40" autocomplete="organization" value="${esc(a.name)}"></div>
      <div class="field"><label for="bsite">Your website</label><input id="bsite" maxlength="300" inputmode="url" autocomplete="url" autocapitalize="none" spellcheck="false" placeholder="yourbrand.com" value="${esc(a.site)}" aria-describedby="bsite-hint"><p class="hint" id="bsite-hint">Your brand’s own site, not a page on Etsy or Instagram.</p></div>
      <div class="field"><label for="babout">What do you sell, and who is it for?</label><textarea id="babout" rows="4" maxlength="600">${esc(a.about)}</textarea></div>
      <p class="fine">An AI agent reads your website and searches the web for your brand, then writes a report for the glo team. It can let you in, but only a person can turn you down. <a href="#welcome" data-act="privacy">Privacy</a></p>
      <p class="error" id="brand-error" role="alert" hidden></p><div class="row"><button class="btn">Continue</button>${me.application ? btn("Cancel", "brandedit", "", "quiet") : ""}</div></form>`;
  }
  function prove() {
    const a = me.application, check = me.tries ? btn(me.emailProves ? "Check my brand" : "I’ve added it, check now", "brandcheck") : `<p>That’s all the checks for today. Try again tomorrow.</p>`, change = btn("Change my application", "brandedit", "", "quiet");
    if (me.emailProves) return `<h1>Show us it’s yours</h1>${steps(1)}<section class="banner"><p><b>Your email is at ${esc(a.site)}, so that’s done.</b> The agent can look at your brand now.</p></section><div class="row gap">${check}${change}</div>`;
    return `<h1>Show us it’s yours</h1>${steps(1)}
      ${me.notFound ? `<div class="banner" role="status"><p><b>We read ${esc(a.site)}, but your code isn’t there yet.</b> It can take a few minutes to show up after you save.</p></div>` : ""}
      <section class="codebox"><p>Your code</p><p class="code lo-sensitive" id="brandcode">${me.code}</p>${btn("Copy code", "brandcopy", "", "small quiet")}</section>
      <section><h2>Put this code on your website</h2><p>This proves ${esc(a.site)} is yours. You can take it off after we’ve checked.</p>
        <ul class="proofs"><li><b>On your home page</b><span>Anywhere works, even in small text at the bottom.</span></li><li><b>Or in a file</b><span>Put the code in a file at ${esc(a.site)}/glo.txt.</span></li></ul>
        <p class="fine">You can skip the code if you use a glo account with an email that ends in @${esc(a.site)}.</p><div class="row gap">${check}${change}</div></section>`;
  }
  const waiting = () => `<h1>${me.status === "checking" ? "Looking at your brand" : "A person is deciding"}</h1>${steps(2)}
    ${me.status === "checking" ? `<section class="empty"><div class="looking" aria-hidden="true">${icon("brands")}</div><p role="status">The agent is reading your website and searching the web. It usually takes a minute or two.</p><p class="fine">You can close this page and come back.</p></section>`
    : `<section class="banner"><p>The glo team has your application and will decide. You’ll see the answer here when you log in.</p>${me.emailProves ? "" : `<p>Keep your code, <b>${me.code}</b>, on your website until then.</p>`}</section>${btn("Change my application", "brandedit", "", "text")}`}`;
  function outside() {
    const title = "<h1>Bring your brand to glo</h1>";
    if (!ACCOUNT.user()) return `${intro("")}<div class="row gap">${btn("Make an account to apply", "brandjoin", "create")}${btn("Log in", "brandjoin", "login", "quiet")}</div><p class="fine">Use your work email if you have one. If it ends in your website’s name, you can skip a step.</p>`;
    if (failed) return `${title}<div class="banner"><p>We couldn’t load this.</p>${ACCOUNT.trouble(failed, "brandagain", "brands")}</div>`;
    if (!me) return `${title}<p>Loading.</p>`;
    if (me.status === "removed") return `${title}<p class="banner">Your brand is no longer on glo. Your products, deals and messages are hidden.</p>`;
    if (me.status === "declined" && !(editing && new Date(me.again) <= new Date())) return `<h1>Not this time</h1><p class="lead">The glo team decided not to add your brand right now.</p>${new Date(me.again) <= new Date() ? btn("Apply again", "brandedit") : `<p class="banner">You can apply again on ${day(me.again)}.</p>`}`;
    if (!me.oldEnough) return `${intro("")}<p class="banner">Brand accounts are for people who are 18 or older.</p>`;
    if (me.status === "none" || (editing && me.status !== "checking")) return applyForm();
    return me.status === "draft" ? prove() : waiting();
  }

  /* ---------- Home ---------- */
  const card = (b, p) => `<div class="cover brandcard" style="background:${p.c}">${mark({ name: b.name, c: "#fbf9f5" }, "big")}<div><h2>${esc(b.name)}</h2><p>${esc(p.bio || "A line about your brand.")}</p><p>${site(b)}</p><p class="words">${p.cats.map((c) => `<span>${cap(c)}</span>`).join("")}</p></div></div>`;
  function home() {
    const todo = [[me.selling && !me.fix, "products", me.fix ? `${me.fix} ${me.fix === 1 ? "product needs" : "products need"} a fix` : me.selling ? `${me.selling} ${me.selling === 1 ? "product" : "products"} in the shop` : "Add your first product", me.fix ? "The agent left you a note" : "The agent checks each one first", "drops"],
      [!me.asking, "deals", me.asking ? `${me.asking} ${me.asking === 1 ? "creator" : "creators"} applied` : me.open ? `${me.open} open ${me.open === 1 ? "deal" : "deals"}` : "Post a brand deal", "Paid, gifted or ambassador", "deals"], [!me.letters, "messages", me.letters ? `${me.letters} new ${me.letters === 1 ? "message" : "messages"}` : "Messages", "Talk with creators", "mail"]];
    return `<h1>Hi, ${esc(me.name)}</h1><p class="lead">This is your brand’s side of glo. Shoppers only see your products.</p>
      <ul class="todo">${todo.map(([ok, to, title, text, i]) => `<li><a href="#brands/${to}" class="${ok ? "" : "due"}">${icon(i)}<b>${title}</b><span>${text}</span></a></li>`).join("")}</ul>
      <section><h2>What creators see</h2><div id="brandcard">${card(me, me.page)}</div>
      <form id="brandpage" class="form"><div class="field"><label for="bbio">Your brand, in one line</label><input id="bbio" name="bio" maxlength="160" autocomplete="off" value="${esc(me.page.bio)}"></div>
        <fieldset><legend>You sell</legend>${chips("cats", CATS, me.page.cats)}</fieldset>
        <div class="field"><label for="bcolor">Card color</label><input id="bcolor" name="c" type="color" value="${me.page.c}"></div>
        <p class="error" id="bpage-error" role="alert" hidden></p><button class="btn">Save</button></form></section>`;
  }

  /* ---------- Products ---------- */
  const STATE = { checking: "The agent is checking it", live: "In the shop", waiting: "A person on the glo team is deciding", fix: "Needs a fix", stopped: "Not in the shop. The glo team turned it down." };
  const lines = (p) => { const k = KINDS[p.kind]; return { art: k.art, c: p.c }; };
  function fetchProducts() { MEMBER.api("brand/products").then((d) => { const was = JSON.stringify(products); products = d; if (was !== JSON.stringify(d)) { if (products.some((p) => p.showing)) meet(); if (on("products") && !form) render(); } watch(); }).catch((e) => { if (!products) { products = []; toast(e.message); if (on("products")) render(); } }); }
  let watching; function watch() { clearTimeout(watching); if (on("products") && products?.some((p) => p.status === "checking")) watching = setTimeout(fetchProducts, 4000); }
  function productsPage() {
    if (!products) { fetchProducts(); return `<h1>Products</h1><p>Loading.</p>`; }
    return `<div class="head"><h1>Products</h1>${form ? "" : btn("Add a product", "newproduct", "", "small")}</div><p class="lead">People buy these from your store. glo shows the drawing, your price and your link.</p>
      ${form ? productForm() : ""}
      ${products.length ? `<ul class="rows">${products.filter((p) => p.id !== form?.id).map((p) => `<li><div class="tile">${art(lines(p))}</div><div><h3>${esc(p.name)}</h3><p>${money(p.price)}, ${esc(new URL(p.url).hostname.replace(/^www\./, ""))}</p><p class="state ${p.status}">${STATE[p.status]}${p.showing && !["live", "stopped"].includes(p.status) ? ". The last version is still in the shop." : ""}</p>${p.fix ? `<p class="said">${esc(p.fix)}</p>` : ""}
        <div class="row">${p.status === "stopped" ? "" : btn("Edit", "editproduct", p.id, "small quiet")}${btn("Delete", "dropproduct", p.id, "small text")}</div></div></li>`).join("")}</ul>` : form ? "" : `<section class="empty">${icon("drops")}<h2>Nothing here yet</h2><p>Add a product and the agent checks it. If everything matches, it’s in the shop a minute or two later.</p></section>`}`;
  }
  function productForm() {
    return `<form id="productform" class="lookform" novalidate><h2>${form.id ? "Edit this product" : "Add a product"}</h2>
      <div class="previewrow"><div class="tile" id="preview">${art(lines(form))}</div><div class="field"><label for="pkind">What is it?</label><select id="pkind" name="kind">${CATS.map((c) => `<optgroup label="${cap(c)}">${Object.entries(KINDS).filter(([, k]) => k.cat === c).map(([id, k]) => `<option value="${id}" ${form.kind === id ? "selected" : ""}>${k.name}</option>`).join("")}</optgroup>`).join("")}</select></div></div>
      <div class="field"><label for="pname">Name</label><input id="pname" name="name" maxlength="60" autocomplete="off" value="${esc(form.name)}"></div>
      <div class="field"><label for="pprice">Price in US dollars</label><input id="pprice" name="price" inputmode="decimal" autocomplete="off" value="${esc(form.price)}"></div>
      <div class="field"><label for="purl">Link to the product</label><input id="purl" name="url" maxlength="1000" inputmode="url" autocomplete="off" autocapitalize="none" spellcheck="false" placeholder="https://" value="${esc(form.url)}" aria-describedby="purl-hint"><p class="hint" id="purl-hint">The page where people can buy it. A link to your own website gets through fastest.</p></div>
      <div class="field"><label for="pcolor">Color</label><input id="pcolor" name="c" type="color" value="${form.c}"></div>
      <fieldset><legend>Its vibe, up to 2</legend>${chips("vibes", VIBES, form.vibes)}</fieldset>
      <details><summary>Help us show it to the right people</summary><p class="hint">Pick up to 6. These are the answers people give in their style quiz.</p>${QUIZ.groups.map((g) => `<fieldset><legend>${g.name}</legend>${chips("for", [...new Set(g.ask.filter((q) => q.id !== "vibes").flatMap((q) => q.options))].filter((o) => !["not sure", "no idea yet"].includes(o)), form.for)}</fieldset>`).join("")}</details>
      <p class="error" id="product-error" role="alert" hidden></p><div class="row"><button class="btn">${form.id ? "Save" : "Send to the agent"}</button>${btn("Cancel", "closeproduct", "", "quiet")}</div></form>`;
  }

  /* ---------- Deals ---------- */
  const SAY = { sent: "", accepted: "You said yes", declined: "You said no", ended: "This has ended" };
  function dealsPage() {
    if (!deals) { MEMBER.api("brand/deals").then((d) => { deals = d; if (on("deals")) render(); }).catch((e) => { deals = []; toast(e.message); if (on("deals")) render(); }); return `<h1>Deals</h1><p>Loading.</p>`; }
    return `<div class="head"><h1>Deals</h1>${offer ? "" : btn("Post a deal", "newdeal", "", "small")}</div><p class="lead">Only approved creators see these. You agree the details and pay them yourself. glo doesn’t handle the money.</p>${offer ? dealForm() : ""}
      ${deals.length ? deals.filter((d) => d.id !== offer?.id).map((d) => `<section class="dealcard"><div class="head"><h2>${esc(d.title)}</h2><span class="tag">${KIND[d.kind]}${d.open ? "" : ", closed"}</span></div><p class="said">${esc(d.body)}</p><p><b>They get:</b> ${esc(d.pay)}</p>
        <div class="row">${btn("Edit", "editdeal", d.id, "small quiet")}${btn(d.open ? "Close it" : "Open it again", "opendeal", d.id, "small quiet")}${btn("Delete", "dropdeal", d.id, "small text")}</div>
        <h3>${d.people.length ? `${d.people.length} ${d.people.length === 1 ? "creator" : "creators"} applied` : "Nobody has applied yet"}</h3>
        ${d.people.length ? `<ul class="rows">${d.people.map((p) => `<li>${avatar(p.look, "sm")}<div><h4>${p.live ? `<a href="#profile/${p.creator}">${esc(p.name)}</a>` : esc(p.name)}</h4><p class="fine">${p.proof.platform} @${esc(p.proof.handle)}${p.proof.followers ? `, ${p.proof.followers.toLocaleString("en-US")} followers when we checked` : ""}</p><p class="said">${esc(p.note)}</p>${SAY[p.status] ? `<p class="state">${SAY[p.status]}</p>` : ""}
          <div class="row">${p.status === "sent" ? btn("Say yes", "answerdeal", `accept|${p.id}`, "small") + btn("Say no", "answerdeal", `decline|${p.id}`, "small quiet") : ""}<a class="btn small quiet" href="#brands/to-${p.creator}">Message</a>${p.status === "accepted" ? btn("End it", "answerdeal", `end|${p.id}`, "small text") : ""}</div></div></li>`).join("")}</ul>` : ""}</section>`).join("") : offer ? "" : `<section class="empty">${icon("deals")}<h2>No deals yet</h2><p>Offer paid work, a gift to try, or a spot as your ambassador.</p></section>`}`;
  }
  const dealForm = () => `<form id="dealform" class="lookform" novalidate><h2>${offer.id ? "Edit this deal" : "Post a deal"}</h2>
    <fieldset><legend>What kind?</legend><div class="chips">${Object.entries({ paid: "Paid deal", gifted: "Gifted product", ambassador: "Ambassador" }).map(([k, l]) => `<label><input type="radio" name="kind" value="${k}" ${offer.kind === k ? "checked" : ""}><span>${l}</span></label>`).join("")}</div></fieldset>
    <div class="field"><label for="dtitle">Name</label><input id="dtitle" name="title" maxlength="60" autocomplete="off" value="${esc(offer.title)}"></div>
    <div class="field"><label for="dbody">What would the creator do?</label><textarea id="dbody" name="body" rows="4" maxlength="800">${esc(offer.body)}</textarea></div>
    <div class="field"><label for="dpay">What do they get?</label><input id="dpay" name="pay" maxlength="100" autocomplete="off" placeholder="$200 for one video" value="${esc(offer.pay)}"></div>
    <p class="hint">Leave out links and contact details. Some creators are under 18, and a parent or guardian has to agree before they sign anything or get paid.</p>
    <p class="error" id="deal-error" role="alert" hidden></p><div class="row"><button class="btn">${offer.id ? "Save" : "Post it"}</button>${btn("Cancel", "closedeal", "", "quiet")}</div></form>`;

  function creatorsPage() {
    const list = PEOPLE.filter((p) => p.real && p.id !== STUDIO.id());
    return `<h1>Creators</h1><p class="lead">Real creators on glo. Message anyone who fits your brand.</p>${list.length ? `<ul class="rows">${list.map((p) => `<li>${avatar(p.look, "sm")}<div><h3><a href="#profile/${p.id}">${p.name}</a></h3><p>${p.bio}</p><p class="fine">${p.proof.platform} @${esc(p.proof.handle)}${p.proof.followers ? `, ${p.proof.followers.toLocaleString("en-US")} followers when we checked` : ""}</p><p class="words">${[...p.vibes, ...p.cats].map((x) => `<span>${cap(x)}</span>`).join("")}</p><div class="row"><a class="btn small" href="#brands/to-${p.id}" aria-label="Message ${p.name}">Message</a></div></div></li>`).join("")}</ul>` : `<section class="empty">${icon("creators")}<h2>No creators yet</h2><p>They show up here once their page is on. You can post a deal now, so it’s ready for them.</p></section>`}`;
  }

  const talk = (a) => a === "messages" || /^(m|to)-/.test(a || "");
  const page = (a) => (!approved() ? outside() : a === "products" ? productsPage() : a === "deals" ? dealsPage() : a === "creators" ? creatorsPage() : talk(a) ? TALKS.page("brand", a) : home());
  let where = "";
  function shown(a = "") {
    const now = `${a}${me?.status}`; if (now === where) return; where = now; touched = false;
    if (!me && ACCOUNT.user() && !failed) load(); else if (approved() && !a) MEMBER.api("brand").then(set).catch(() => {});
    if (!approved()) return;
    if (a === "products" && products) fetchProducts();
    if (a === "deals" && deals) MEMBER.api("brand/deals").then((d) => { if (JSON.stringify(d) !== JSON.stringify(deals)) { deals = d; if (on("deals") && !offer) render(); } }).catch(() => {});
    if (talk(a)) TALKS.shown("brand", a);
  }

  /* ---------- Forms ---------- */
  const read = (f) => { const d = new FormData(f); return { ...Object.fromEntries(d), vibes: d.getAll("vibes"), for: d.getAll("for"), cats: d.getAll("cats") }; };
  document.addEventListener("submit", async (e) => {
    const f = e.target, spot = { brandform: "#brand-error", brandpage: "#bpage-error", productform: "#product-error", dealform: "#deal-error" }[f.id]; if (!spot) return; e.preventDefault(); if (busy) return; busy = true;
    try {
      if (f.id === "brandform") { const d = await MEMBER.api("brand", "PUT", { name: $("#bname").value, site: $("#bsite").value, about: $("#babout").value }); editing = false; document.activeElement?.blur(); me = d; render(true); }
      if (f.id === "brandpage") { me = await MEMBER.api("brand/page", "PUT", read(f)); touched = false; document.activeElement?.blur(); render(); toast("Saved"); }
      if (f.id === "productform") { const d = read(f); products = await MEMBER.api("brand/products", "PUT", { ...d, id: form.id, price: d.price.replace(/[$,\s]/g, "") }); form = null; document.activeElement?.blur(); render(); scrollTo(0, 0); watch(); meet(); toast(products.some((p) => p.status === "checking") ? "Sent. The agent is checking it." : "Saved"); }
      if (f.id === "dealform") { deals = await MEMBER.api("brand/deals", "PUT", { ...read(f), id: offer.id, open: offer.open }); offer = null; document.activeElement?.blur(); render(); scrollTo(0, 0); toast("Saved. Creators can see it."); }
    } catch (err) { problem(spot, err.message); } finally { busy = false; }
  });
  document.addEventListener("input", (e) => {
    const t = e.target, f = t.closest("#brandform, #brandpage, #productform, #dealform"); if (!f) return; problem({ brandform: "#brand-error", brandpage: "#bpage-error", productform: "#product-error", dealform: "#deal-error" }[f.id], "");
    if (f.id === "brandpage") { touched = true; $("#brandcard").innerHTML = card(me, read(f)); }
    if (f.id === "productform") { for (const [k, n] of [["vibes", 2], ["for", 6]]) if (t.name === k && new FormData(f).getAll(k).length > n) { t.checked = false; toast(`Pick up to ${n}`); } Object.assign(form, read(f)); $("#preview").innerHTML = art(lines(form)); }
    if (f.id === "dealform") Object.assign(offer, read(f));
  });
  const act = async (go) => { if (busy) return; busy = true; try { await go(); } catch (e) { toast(e.message); } finally { busy = false; } };
  // Deleting asks once more, on the same button.
  const twice = (el, go) => { if (el.dataset.sure) return go(); el.dataset.sure = 1; el.textContent = "Tap again to delete"; setTimeout(() => { if (document.contains(el)) { delete el.dataset.sure; el.textContent = "Delete"; } }, 4000); };
  const pressed = (a, id) => document.querySelector(`[data-act="${a}"][data-arg="${id}"]`);

  return {
    restore, meet, missing, load, page, shown, approved, mark, site, KIND, set letters(n) { if (approved()) { me.letters = n; drawNav(); } },
    clear() { me = products = form = deals = offer = null; failed = editing = touched = false; where = ""; clearTimeout(timer); clearTimeout(watching); },
    tabs: () => [["brands", "Home", 0, "home"], ["brands/products", "Products", me.fix, "drops"], ["brands/deals", "Deals", me.asking, "deals"], ["brands/creators", "Creators", 0, "creators"], ["brands/messages", "Messages", me.letters, "mail"]],
    actions: {
      brandjoin(kind) { STUDIO.plan("brands"); location.hash = "welcome"; setTimeout(() => ACCOUNT.actions.entry(kind), 50); },
      brandagain() { failed = false; me = null; render(); load(); },
      brandedit() { editing = !editing; render(true); },
      async brandcopy() { try { await navigator.clipboard.writeText(me.code); toast("Code copied"); } catch { getSelection().selectAllChildren($("#brandcode")); toast("Press copy on your keyboard"); } },
      brandcheck: () => act(async () => { const d = await MEMBER.api("brand/check", "POST", {}); me = null; set(d); scrollTo(0, 0); }),
      newproduct() { form = { kind: "tint", name: "", price: "", url: "", c: "#e8a99f", vibes: [], for: [] }; render(); $("#pkind").focus(); },
      editproduct(id) { form = JSON.parse(JSON.stringify(products.find((p) => p.id === id))); render(); scrollTo(0, 0); $("#pname").focus({ preventScroll: true }); },
      closeproduct() { form = null; render(); },
      dropproduct(id) { twice(pressed("dropproduct", id), () => act(async () => { products = await MEMBER.api(`brand/products?id=${id}`, "DELETE"); render(); meet(); toast("Product deleted"); })); },
      newdeal() { offer = { kind: "paid", title: "", body: "", pay: "", open: true }; render(); $("#dtitle").focus(); },
      editdeal(id) { offer = { ...deals.find((d) => d.id === id) }; render(); scrollTo(0, 0); $("#dtitle").focus({ preventScroll: true }); },
      closedeal() { offer = null; render(); },
      opendeal: (id) => act(async () => { const d = deals.find((x) => x.id === id); deals = await MEMBER.api("brand/deals", "PUT", { ...d, open: !d.open }); render(); toast(d.open ? "Closed. Creators can’t apply now." : "It’s open again"); }),
      dropdeal(id) { twice(pressed("dropdeal", id), () => act(async () => { deals = await MEMBER.api(`brand/deals?id=${id}`, "DELETE"); render(); toast("Deal deleted"); })); },
      answerdeal: (a) => act(async () => { const [say, id] = a.split("|"); deals = await MEMBER.api("brand/answer", "POST", { say, id }); me.asking = deals.flatMap((d) => d.people).filter((p) => p.status === "sent").length; render(); toast({ accept: "You said yes. Send them a message.", decline: "You said no", end: "Ended" }[say]); }),
    },
  };
})();
