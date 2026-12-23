// Buying: people build a basket on glo, then buy each thing from the store that sells it. Loaded before app.js.
// The store takes the payment, ships it and handles returns. glo never sees the card or the address.
// A link pasted in at /desk replaces the ordinary one, so glo earns a cut. Those links are always labeled.
const BUY = (() => {
  let links = {}, finished = false;
  const storeOf = (p) => p.store || p.brand;
  const attrs = (p) => `href="${esc(links[p.id] || SHADES.link(p) || p.url)}" target="_blank" rel="${links[p.id] ? "sponsored noopener" : "noopener noreferrer"}" data-buy="${p.id}"`;
  const cut = (p) => `<span class="earns" data-earns="${p.id}" ${links[p.id] ? "" : "hidden"}>glo earns a cut if you buy</span>`;

  async function load() {
    try {
      const r = await fetch("/api/store-links"); if (!r.ok) return; links = await r.json();
      // Changes the links already on the page, without redrawing a form someone is filling in.
      document.querySelectorAll("a[data-buy]").forEach((a) => { const url = links[a.dataset.buy]; if (url) { a.href = url; a.rel = "sponsored noopener"; } });
      document.querySelectorAll("[data-earns]").forEach((s) => { s.hidden = !links[s.dataset.earns]; });
    } catch { /* the ordinary store links still work */ }
  }

  /* ---------- Checkout ---------- */
  // Under 18s need a parent or guardian to pay. Guests could be any age, so they're asked too.
  const group = () => ACCOUNT.user()?.userMetadata?.age_group, who = () => ACCOUNT.user()?.id || "guest";
  const ready = () => group() === "18plus" || S.payer === who();
  function list() {
    const here = S.basket.filter((id) => !prod(id).gone); // leaves out anything a brand has taken down
    if (!here.length) return `<p class="lead">${finished ? "That’s everything. Each store looks after your order from here, including shipping and returns." : "Your basket is empty, but you can still tell us what you think."}</p><a class="btn" href="#home">Find something${finished ? " else" : ""}</a>`;
    const stores = {}; here.forEach((id) => { const p = prod(id); (stores[storeOf(p)] ||= []).push(p); });
    return `<p class="lead">Buy each thing from its store. You pay the store, and it handles shipping and returns.</p>
      ${group() === "18plus" ? "" : `<div class="payer"><label class="check"><input id="payer" type="checkbox" ${ready() ? "checked" : ""} aria-describedby="payer-error"><span>${group() ? "A parent or guardian is paying" : "I’m 18 or older, or a parent or guardian is paying"}</span></label><p class="error" id="payer-error" role="alert" hidden></p></div>`}
      ${Object.entries(stores).map(([s, ps]) => `<h2 class="store"><span>${s}</span> <small>${money(sum(ps.map((p) => p.id)))}</small></h2><ul class="list">${ps.map((p) => `<li><div class="tile">${art(p)}</div><div><h3>${p.name}</h3><p>${p.brand}, ${money(p.price)}</p>${SHADES.line(p)}${cut(p)}${S.opened.includes(p.id) ? btn("I bought it", "bought", p.id, "small text").replace("<button", `<button aria-label="I bought it: ${p.brand} ${p.name}"`) : ""}</div><a class="btn small buynow" ${attrs(p)}>Buy<span class="sr"> ${p.brand} ${p.name} at ${s} (opens a new tab)</span></a></li>`).join("")}</ul>`).join("")}
      <p class="total"><span>Total before tax and shipping</span><b>${money(sum(S.basket))}</b></p><p class="fine">Stores change their prices, so check the price there before you pay. Each store charges its own shipping.</p>`;
  }
  const page = () => { finished = false; return `<section id="buylist">${list()}</section>`; };
  // Only the list is redrawn, so an email or feedback being typed beside it is kept.
  function draw(focus) { const box = $("#buylist"); if (!box) return; box.innerHTML = list(); drawNav(); save(); if (focus) (box.querySelector(focus) || $("#main")).focus({ preventScroll: true }); }

  function pressed(e) {
    const a = e.target.closest?.("a.buynow"); if (!a || e.button > 1) return;
    if (!ready()) { e.preventDefault(); showError($("#payer"), group() ? "Ask a parent or guardian to do this part, then tick this box." : "Tick this box first. If you’re under 18, ask a parent or guardian to do this part."); $("#payer").focus(); return; }
    const id = a.dataset.buy; if (!S.opened.includes(id)) { S.opened.push(id); setTimeout(() => draw(`a[data-buy="${id}"]`)); } // after the store has opened
  }
  document.addEventListener("click", pressed);
  document.addEventListener("auxclick", pressed);
  document.addEventListener("change", (e) => { if (e.target.id === "payer") { S.payer = e.target.checked ? who() : ""; showError(e.target, ""); save(); } });

  const actions = {
    bought(id) {
      S.basket = S.basket.filter((x) => x !== id); S.opened = S.opened.filter((x) => x !== id); finished = !S.basket.length;
      draw(finished ? "a.btn" : "a.buynow"); toast(`${prod(id).name} is off your list`);
    },
  };
  return { attrs, cut, page, load, redraw: () => draw(), actions };
})();
