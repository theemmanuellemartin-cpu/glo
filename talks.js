// Private messages between brands and creators. Both sides use this: studio.js for creators and brands.js for brands.
// #studio/messages and #brands/messages list the conversations. "m-<id>" opens one, and "to-<id>" starts one with that person.
const TALKS = (() => {
  let list = {}, now = null, at = "", typed = {}, timer, busy = false; // now: the open conversation, and at: its address
  const home = { brand: "brands", creator: "studio" }, on = (side, a) => { const [v, b] = route(); return v === home[side] && b === a; };
  const face = (t) => (t.look ? avatar(t.look, "sm") : BRANDS.mark(t)), query = (a) => (a.startsWith("m-") ? `id=${a.slice(2)}` : `to=${a.slice(3)}`);
  const when = (d) => { const t = new Date(d), today = new Date().toDateString() === t.toDateString(); return t.toLocaleString("en-US", today ? { hour: "numeric", minute: "2-digit" } : { month: "short", day: "numeric", hour: "numeric", minute: "2-digit" }); };
  function listPage(side) {
    const l = list[side]; if (!l) return `<h1>Messages</h1><p>Loading.</p>`;
    return `<h1>Messages</h1><p class="lead">Between you and ${side === "brand" ? "creators" : "brands"}. The glo team can read them too.</p>
      ${l.length ? `<ul class="rows talks lo-sensitive">${l.map((t) => `<li class="${t.fresh ? "fresh" : ""}">${face(t)}<div><h2><a href="#${home[side]}/m-${t.id}">${esc(t.name)}</a>${t.fresh ? ` <span class="new">New</span>` : ""}</h2><p>${t.mine ? "You: " : ""}${esc(t.last)}</p><p class="fine">${when(t.at)}${t.blocked === "you" ? ", blocked" : ""}</p></div></li>`).join("")}</ul>`
      : `<section class="empty">${icon("mail")}<h2>No messages yet</h2><p>${side === "brand" ? "Find a creator who fits and say hi." : "Say hi to a brand you like, or apply for a deal."}</p><a class="btn" href="#${side === "brand" ? "brands/creators" : "studio/deals"}">${side === "brand" ? "See creators" : "See brands"}</a></section>`}`;
  }
  const bubbles = () => (now.letters.length ? now.letters.map((m) => `<li class="${m.mine ? "mine" : ""}">${m.mine ? "" : face(now)}<div><p class="fine"><b>${m.mine ? "You" : esc(now.name)}</b> ${when(m.at)}</p><p class="bubble">${esc(m.body)}</p>${m.mine ? "" : m.reported ? `<span class="fine">Reported to the glo team</span>` : btn("Report", "reportletter", m.id, "text small")}</div></li>`).join("") : `<li class="quietroom"><p>Nothing here yet. Say hi.</p></li>`);
  const care = (side) => (side === "brand" ? "Some creators are under 18. A parent or guardian has to agree before they sign anything, get paid or share an address. Keep the talk here, and never ask to meet." : STUDIO.adult() ? "Keep the talk here on glo. Get the details of a deal in writing before you start." : "Brands are businesses run by adults. Show a parent or guardian before you say yes, get paid or share an address. Never agree to meet alone.");
  const foot = (side, a) => (!now.here ? `<p class="banner">${esc(now.name)} isn’t on glo any more.</p>` : now.blocked ? `<p class="banner">${now.blocked === "you" ? "You blocked them, so neither of you can write." : "You can’t write to them right now."}</p>` : `<form id="letterform" class="saybar" data-side="${side}" data-at="${a}"><label for="letter" class="sr">Message</label><textarea id="letter" class="lo-sensitive" rows="1" maxlength="1000" placeholder="Write a message">${esc(typed[a] || "")}</textarea><button class="btn">Send</button></form>`);
  function talkPage(side, a) {
    const back = `<a class="back" href="#${home[side]}/messages">${icon("back")} Messages</a>`; if (!now || at !== a) return `${back}<h1>Messages</h1><p id="talkwait">Loading.</p>`;
    return `${back}<div class="head"><div class="who">${face(now)}<h1>${side === "brand" && now.live ? `<a href="#profile/${now.to}">${esc(now.name)}</a>` : esc(now.name)}</h1></div>${now.id && now.blocked !== "them" ? btn(now.blocked === "you" ? "Unblock" : "Block", "blocktalk", side, "small text") : ""}</div>
      ${now.site ? `<p>${BRANDS.site(now)}</p>` : ""}<p class="banner care">${care(side)} The glo team can read this.</p>
      <ul class="chat lo-sensitive" id="letters" aria-live="polite" aria-label="Messages">${bubbles()}</ul><div id="talkfoot">${foot(side, a)}</div>`;
  }
  const count = (side, n) => { if (side === "brand") BRANDS.letters = n; else STUDIO.letters = n; };
  function show(side, a, d, mine) {
    if (!on(side, a)) return; const first = !now || at !== a, was = !first && JSON.stringify(now), low = innerHeight + scrollY > document.documentElement.scrollHeight - 160; now = d; at = a;
    if (first || JSON.parse(was).blocked !== d.blocked || JSON.parse(was).here !== d.here) render(); else if (was !== JSON.stringify(d)) $("#letters").innerHTML = bubbles(); else return;
    if (first || low || mine) scrollTo(0, document.documentElement.scrollHeight);
  }
  async function hear(side, a) {
    try {
      if (a === "messages") { const l = await MEMBER.api(`talks?side=${side}`), was = JSON.stringify(list[side]); list[side] = l; count(side, l.filter((t) => t.fresh && t.here).length); if (on(side, a) && was !== JSON.stringify(l)) render(); }
      else show(side, a, await MEMBER.api(`talks?side=${side}&${query(a)}`));
    } catch (e) { if (on(side, a) && $("#talkwait")) $("#talkwait").textContent = e.message; else if (on(side, a) && !list[side]) { list[side] = []; render(); toast(e.message); } }
  }
  function shown(side, a) { clearInterval(timer); hear(side, a).then(() => { if (a !== "messages") MEMBER.api(`talks?side=${side}`).then((l) => { list[side] = l; count(side, l.filter((t) => t.fresh && t.here).length); }).catch(() => {}); }); timer = setInterval(() => { const here = route()[1]; if (![home.brand, home.creator].includes(route()[0]) || !(here === "messages" || /^(m|to)-/.test(here || ""))) clearInterval(timer); else if (!document.hidden) hear(side, here); }, 6000); }
  document.addEventListener("submit", async (e) => {
    const f = e.target; if (f.id !== "letterform") return; e.preventDefault(); const { side } = f.dataset, a = at, text = $("#letter").value.trim(); if (busy || !text) return; busy = true;
    typed[a] = $("#letter").value = ""; // cleared first, so the next message can be typed while this one sends
    try {
      const d = await MEMBER.api("talks", "POST", { side, [now.id ? "id" : "to"]: now.id || now.to, body: text });
      if (on(side, a) && a.startsWith("to-")) { const b = `m-${d.id}`; history.replaceState(null, "", `#${home[side]}/${b}`); typed[b] = typed[a]; delete typed[a]; at = b; f.dataset.at = b; show(side, b, d, true); } else show(side, a, d, true);
    } catch (err) { if (!typed[a]) { typed[a] = text; if ($("#letter") && at === a) $("#letter").value = text; } toast(err.message); } finally { busy = false; }
  });
  document.addEventListener("input", (e) => { if (e.target.id === "letter") typed[at] = e.target.value; });
  document.addEventListener("keydown", (e) => { if (e.target.id === "letter" && e.key === "Enter" && !e.shiftKey && !e.isComposing && matchMedia("(hover: hover)").matches) { e.preventDefault(); $("#letterform").requestSubmit(); } });
  const post = async (side, body) => { const a = at; try { show(side, a, await MEMBER.api("talks", "POST", { side, id: now.id, ...body })); return true; } catch (e) { toast(e.message); } };
  return {
    page: (side, a) => (a === "messages" ? listPage(side) : talkPage(side, a)), shown,
    clear() { list = {}; now = null; at = ""; typed = {}; clearInterval(timer); },
    actions: {
      async reportletter(id) { if (await post(route()[0] === "brands" ? "brand" : "creator", { report: id })) toast("Reported. The glo team will look at it."); },
      async blocktalk(side) { const block = now.blocked !== "you"; if (await post(side, { block })) toast(block ? "Blocked. They can’t write to you." : "Unblocked"); },
    },
  };
})();
