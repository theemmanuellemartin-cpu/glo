// Brand deals for creators, in the studio at #studio/deals: apply, become an ambassador, or write to a brand. Used by studio.js.
const DEALS = (() => {
  let all = null, open = null, note = "", busy = false; // every brand with its deals, and the application being written
  const on = () => { const [v, a] = route(); return v === "studio" && a === "deals"; };
  const MINE = { sent: "You applied. The brand can answer you in Messages.", accepted: "They said yes. Work out the details in Messages.", declined: "They picked someone else this time.", ended: "This one has ended." };
  const load = () => MEMBER.api("deals").then((d) => { const was = JSON.stringify(all); all = d; if (on() && !open && was !== JSON.stringify(d)) render(); }).catch((e) => { if (!all) { all = []; toast(e.message); if (on()) render(); } });
  const write = (b) => `<a class="btn small quiet" href="#studio/to-${b.id}" aria-label="Message ${esc(b.name)}">Message</a>`;
  function deal(b, d) {
    const label = d.kind === "ambassador" ? "Become an ambassador" : "Apply";
    return `<section class="dealcard"><div class="head"><div class="who">${BRANDS.mark(b)}<div><h2>${esc(d.title)}</h2><p>${esc(b.name)}</p></div></div><span class="tag">${BRANDS.KIND[d.kind]}${d.open ? "" : ", closed"}</span></div><p class="said">${esc(d.body)}</p><p><b>You get:</b> ${esc(d.pay)}</p>
      ${d.mine ? `<p class="state">${MINE[d.mine]}</p>` : ""}
      ${open === d.id ? `<form id="applydeal" novalidate><label for="dnote">Why are you a good fit?</label><textarea id="dnote" class="lo-sensitive" rows="4" maxlength="500">${esc(note)}</textarea><p class="hint">The brand sees this with your name and verified profile. Leave out links and contact details.</p><p class="error" id="applydeal-error" role="alert" hidden></p><div class="row"><button class="btn small">Send</button>${btn("Cancel", "closeapply", "", "small quiet")}</div></form>`
      : `<div class="row">${!d.mine && d.open ? btn(label, "openapply", d.id, "small") : ""}${write(b)}${d.mine === "sent" ? btn("Take it back", "leavedeal", d.id, "small text") : d.mine === "accepted" ? btn(d.kind === "ambassador" ? "Stop being an ambassador" : "End it", "leavedeal", d.id, "small text") : ""}${d.reported ? `<span class="fine">Reported to the glo team</span>` : btn("Report", "reportdeal", d.id, "small text")}</div>`}</section>`;
  }
  function page() {
    if (!all) { load(); return `<h1>Brand deals</h1><p>Loading.</p>`; }
    const list = all.flatMap((b) => b.deals.map((d) => [b, d])), mine = list.filter(([, d]) => d.mine), rest = list.filter(([, d]) => !d.mine);
    return `<h1>Brand deals</h1><p class="lead">Only approved creators see these. You agree the details with the brand, and glo doesn’t handle the money.</p>
      ${STUDIO.adult() ? "" : `<p class="banner">You’re under 18, so show a parent or guardian any deal before you say yes. They need to agree before you sign anything, get paid or share an address.</p>`}
      ${mine.length ? `<h2 class="part">Yours</h2>${mine.map((x) => deal(...x)).join("")}` : ""}${rest.length ? `${mine.length ? `<h2 class="part">Open now</h2>` : ""}${rest.map((x) => deal(...x)).join("")}` : `<section class="empty">${icon("deals")}<h2>${mine.length ? "Nothing else right now" : "No deals right now"}</h2><p>New ones show up here.${all.length ? " You can also write to a brand yourself." : ""}</p></section>`}
      ${all.length ? `<h2 class="part">Brands on glo</h2><ul class="rows">${all.map((b) => `<li>${BRANDS.mark(b)}<div><h3>${esc(b.name)}</h3>${b.bio ? `<p>${esc(b.bio)}</p>` : ""}<p>${BRANDS.site(b)}${b.products.length ? `, ${b.products.length} ${b.products.length === 1 ? "product" : "products"} on glo` : ""}</p><div class="row">${write(b)}</div></div></li>`).join("")}</ul>` : ""}
      <p class="fine">When a brand says yes, glo marks your looks with its products as “Paid or gifted”, and ambassadors get a label on their page. Shoppers need to know.</p>`;
  }
  const act = async (go, done) => { if (busy) return; busy = true; try { all = await go(); open = null; note = ""; render(); STUDIO.fresh(); toast(done); } catch (e) { const box = $("#applydeal-error"); if (box) { box.textContent = e.message; box.hidden = false; } else toast(e.message); } finally { busy = false; } };
  document.addEventListener("submit", (e) => { if (e.target.id !== "applydeal") return; e.preventDefault(); act(() => MEMBER.api("deals", "POST", { deal: open, note: $("#dnote").value }), "Sent to the brand"); });
  document.addEventListener("input", (e) => { if (e.target.id === "dnote") { note = e.target.value; $("#applydeal-error").hidden = true; } });
  return {
    page, shown() { if (all) load(); }, clear() { all = open = null; note = ""; },
    actions: {
      openapply(id) { open = id; note = ""; render(); $("#dnote").focus(); }, closeapply() { open = null; render(); },
      leavedeal: (id) => act(() => MEMBER.api(`deals?deal=${id}`, "DELETE"), "Done"),
      reportdeal: (id) => act(() => MEMBER.api("deals", "POST", { report: id }), "Reported. The glo team will look at it."),
    },
  };
})();
