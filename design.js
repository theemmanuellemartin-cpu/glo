// Designing a tote: a pattern, three colors and up to three letters. For Level 1 and Level 2.
// Level 1 has one design. On Level 2 each tote can have its own, and starts with the Level 1 one. The choices are in data.js.
// The server checks the level and the choices again (netlify/functions/tote-design.mjs).
const DESIGN = (() => {
  let draft = null, draftFor = null, busy = false; // the unsaved design, and the tote it's for
  const PARTS = [["body", "Tote color"], ["accent", "Pattern color"], ["handle", "Strap color"]];
  const allowed = () => MEMBER.ready && MEMBER.level > 0;
  const key = () => (MEMBER.level > 1 && MEMBER.tote()?.id) || "base";
  const saved = () => (allowed() ? cleanTote(MEMBER.designs[key()] || MEMBER.designs.base) : cleanTote());
  const editing = () => Boolean(draft) && draftFor === key() && allowed();
  const now = () => (editing() ? draft : saved());

  function panel() {
    if (!MEMBER.ready) return "";
    if (!allowed()) return `<p class="fine totehint">Want to pick the colors and pattern? <a href="#membership">Design your tote with Level 1 or Level 2</a>.</p>`;
    if (!editing()) return `<p class="designopen">${btn("Design this tote", "design", "", "small quiet")}</p>`;
    const d = draft;
    return `<form id="designform" class="designform" aria-labelledby="designhead"><h2 id="designhead" tabindex="-1">Design ${MEMBER.level > 1 ? `your ${esc(MEMBER.tote()?.name || "")} tote` : "your tote"}</h2>
      <fieldset><legend>Pattern</legend><div class="chips">${TOTE_PATTERNS.map((x) => `<label><input type="radio" name="pattern" value="${x}" ${d.pattern === x ? "checked" : ""}><span>${cap(x)}</span></label>`).join("")}</div></fieldset>
      ${PARTS.map(([part, l]) => `<fieldset><legend>${l}</legend><div class="swatches">${TOTE_COLORS.map(([c, n]) => `<label><input type="radio" name="${part}" value="${c}" ${d[part] === c ? "checked" : ""}><span style="background:${c}"></span><span class="sr">${n}</span></label>`).join("")}</div></fieldset>`).join("")}
      <div class="field"><label for="toteletters">Letters</label><input id="toteletters" class="lo-sensitive" name="letters" maxlength="3" autocomplete="off" autocapitalize="characters" spellcheck="false" value="${d.letters}" aria-describedby="toteletters-hint"><p class="hint" id="toteletters-hint">Up to three, such as your initials. Only you can see them.</p></div>
      <div class="row"><button class="btn small">Save design</button>${btn("Cancel", "designcancel", "", "small quiet")}${btn("Back to the original", "designreset", "", "small text")}</div></form>`;
  }
  const show = () => { const el = $("#main .tote .tote-front"); if (el) el.outerHTML = toteFront(draft); };

  document.addEventListener("input", (e) => {
    if (!e.target.closest("#designform") || !draft) return;
    if (e.target.name === "letters") { const at = e.target.selectionStart, v = e.target.value.toUpperCase().replace(/[^A-Z]/g, ""); if (v !== e.target.value) { e.target.value = v; e.target.setSelectionRange(at, at); } }
    draft = cleanTote({ ...draft, [e.target.name]: e.target.value }); show();
  });
  document.addEventListener("submit", async (e) => {
    if (e.target.id !== "designform") return;
    e.preventDefault(); if (busy || !editing()) return; busy = true;
    const u = ACCOUNT.user()?.id, tote = key(), sent = draft, b = $("button.btn", e.target); b.disabled = true;
    try {
      if (tote !== "base") await MEMBER.flush(); // a brand new tote has to be saved first
      await MEMBER.api("tote-design", "PUT", { tote, design: sent });
      if (ACCOUNT.user()?.id !== u) return;
      MEMBER.designs[tote] = sent; if (draft === sent) draft = null;
      document.activeElement?.blur(); if (route()[0] === "basket") render(); toast("Your tote is saved");
    } catch (err) { toast(err.message); } finally { busy = false; b.disabled = false; }
  });

  return {
    now, panel, clear() { draft = draftFor = null; },
    actions: {
      design() { S.bview = "tote"; draftFor = key(); draft = { ...saved() }; render(); $("#designhead").focus({ preventScroll: true }); $("#main .tote").scrollIntoView({ block: "nearest" }); },
      designcancel() { draft = null; render(); $('[data-act="design"]')?.focus({ preventScroll: true }); },
      designreset() { draft = cleanTote(); render(); },
    },
  };
})();
