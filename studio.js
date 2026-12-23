// The creators' side of glo, at #studio: applying, then a private studio with their page, questions and a group chat.
// The server decides who gets in (netlify/functions/creator.mjs and creator-check.mjs). This file shows it.
// Also adds approved creators to PEOPLE and LOOKS, so they show up and match with people like the examples in data.js.
const STUDIO = (() => {
  const SITES = { youtube: ["YouTube", "channel description"], tiktok: ["TikTok", "bio"], instagram: ["Instagram", "bio"] };
  const NEXT_KEY = "glo-next", CHAT_SEEN = "glo-chat-seen", DAY = 864e5;
  const HAIR_WORDS = { long: "Long", bob: "Bob", curly: "Curly", bun: "Bun", short: "Short", scarf: "Scarf" };
  let me = null, failed = false, busy = false, editing = false, timer, chatTimer; // me: what the server says about this person
  let P = null, look = null, dirty = false; // the page being edited, and the look that's open
  let asked = null, talk = null, note = "", typed = {}; // questions, chat, the unsent message and unsent answers
  const on = (sub) => { const [v, a] = route(); return v === "studio" && (sub === undefined || (a || "") === sub); };
  const get = (k) => { try { return localStorage.getItem(k); } catch { return null; } }, put = (k, v) => { try { localStorage.setItem(k, v); } catch { /* private window */ } };
  const many = (n) => n.toLocaleString("en-US"), day = (d) => new Date(d).toLocaleDateString("en-US", { month: "long", day: "numeric" });
  const approved = () => me?.status === "approved";

  /* ---------- Loading ---------- */
  async function load() {
    const u = ACCOUNT.user(); if (!u) { me = null; if (on()) render(); return; }
    try { const d = await MEMBER.api("creator"); if (ACCOUNT.user()?.id === u.id) set(d); }
    catch (e) { failed = e; if (on()) render(); }
  }
  function set(d) {
    const was = me?.status; me = d; failed = false;
    if (approved() && !P) P = JSON.parse(JSON.stringify({ page: d.page, live: d.live }));
    if (approved() && was === "checking") { MEMBER.load(); toast("You’re in. Welcome to the studio."); }
    clearTimeout(timer); if (me.status === "checking") timer = setTimeout(load, 4000);
    if (on() ? !document.activeElement?.matches("#main input:not([type=radio],[type=checkbox]), #main textarea") : approved()) (on() ? render : drawNav)();
  }
  // Everyone sees approved creators. Their words are made safe here, because the other pages print them as they are.
  async function meetEveryone() {
    try {
      const r = await fetch("/api/creators"); if (!r.ok) return; const list = await r.json();
      for (const a of [PEOPLE, LOOKS]) for (let i = a.length; i--;) if (a[i].real) a.splice(i, 1);
      for (const c of list) {
        const looks = c.looks.map((l) => ({ id: l.id, by: c.id, title: esc(l.title), note: esc(l.note), items: l.items.filter((id) => prod(id) && !prod(id).gone), paid: l.paid, real: true })).filter((l) => l.items.length); if (!looks.length) continue;
        PEOPLE.push({ id: c.id, real: true, kind: "creator", name: esc(c.name), bio: esc(c.bio), vibes: c.vibes, cats: c.cats, goals: c.goals, for: c.suits, spend: Math.max(...looks.map((l) => sum(l.items))), look: c.look, proof: c.proof, ambassador: (c.ambassador || []).map(esc) }); LOOKS.push(...looks);
      }
      if (list.length && ["home", "creators", "profile"].includes(route()[0]) && !document.activeElement?.matches("#main input, #main textarea")) render();
    } catch { /* the examples still show */ }
  }
  // Someone who makes an account to apply comes back here after logging in, even from the link in their email.
  const plan = (to = "studio") => put(NEXT_KEY, `${Date.now()} ${to}`);
  function next(page) { const [time, to] = (get(NEXT_KEY) || "").split(" "), at = Number(time); if (!at) return page; try { localStorage.removeItem(NEXT_KEY); } catch { /* nothing stored */ } return Date.now() - at < DAY ? (to === "brands" ? "brands" : "studio") : page; }

  /* ---------- Applying ---------- */
  const perks = `<ul class="why"><li>Your own page on glo, with looks that people can match with</li><li>Questions from members, for you to answer</li><li>Brand deals, ambassador spots and messages with brands</li><li>A private chat with other creators</li><li>Level 2 membership for free, with unlimited try-ons and the runway</li></ul>`;
  const steps = (n) => `<ol class="steps">${["Apply", "Show it’s you", "Get a decision"].map((s, i) => `<li class="${i < n ? "done" : ""}" ${i === n ? 'aria-current="step"' : ""}>${s}</li>`).join("")}</ol>`;
  const intro = (extra) => `<h1>Create with glo</h1><p class="lead">For people with 10,000 followers or more on YouTube, TikTok or Instagram.</p>${perks}${extra}`;
  function form() {
    const a = me.application || { name: "", about: "", profiles: [] }, had = (p) => a.profiles.find((x) => x.platform === p)?.handle || "";
    return `${intro(steps(0))}<form id="applyform" class="form" novalidate>
      <div class="field lo-sensitive"><label for="cname">Creator name</label><input id="cname" maxlength="40" autocomplete="off" value="${esc(a.name)}" aria-describedby="cname-hint"><p class="hint" id="cname-hint">The name people know you by. It’s public if you get in.</p></div>
      <fieldset class="lo-sensitive"><legend>Where you post</legend><p class="hint">Add at least one. Use the one with 10,000 followers or more.</p>${Object.entries(SITES).map(([id, [n]]) => `<div class="handle"><label for="h-${id}">${n}</label><input id="h-${id}" maxlength="200" autocomplete="off" autocapitalize="none" spellcheck="false" placeholder="@yourname" value="${had(id) ? `@${esc(had(id))}` : ""}"></div>`).join("")}</fieldset>
      <div class="field lo-sensitive"><label for="cabout">What do you make?</label><textarea id="cabout" rows="4" maxlength="600" aria-describedby="cabout-hint">${esc(a.about)}</textarea><p class="hint" id="cabout-hint">A few sentences about your posts and who watches them.</p></div>
      <p class="fine">An AI agent looks up your public profiles and searches the web for you, then writes a report for the glo team. It can let you in, but only a person can turn you down. <a href="#welcome" data-act="privacy">Privacy</a></p>
      <p class="error" id="apply-error" role="alert" hidden></p><div class="row"><button class="btn">Continue</button>${me.application ? btn("Cancel", "studioedit", "", "quiet") : ""}</div></form>`;
  }
  const PROBLEM = { nocode: "we read it, but the code isn’t there yet", missing: "we couldn’t find this account", login: "we can’t read this one", private: "this account is private", unreadable: "the page didn’t load" };
  function prove() {
    const sites = me.application.profiles, readable = sites.some((p) => p.platform !== "instagram");
    return `<h1>Show us it’s you</h1>${steps(1)}
      ${me.checked.length ? `<div class="banner" role="status"><p><b>We didn’t find your code.</b> It can take a few minutes to show up after you save.</p><ul>${me.checked.map((c) => `<li>${SITES[c.platform][0]} @${esc(c.handle)}: ${PROBLEM[c.problem]}.</li>`).join("")}</ul></div>` : ""}
      <section class="codebox"><p>Your code</p><p class="code lo-sensitive" id="thecode">${me.code}</p>${btn("Copy code", "copycode", "", "small quiet")}</section>
      <section><h2>Put this code on your profile</h2><p>This proves the account is yours. You can take it off after we’ve checked.</p>
        <ul class="proofs">${sites.map((p) => `<li><b>${SITES[p.platform][0]} @${esc(p.handle)}</b><span>Add it to your ${SITES[p.platform][1]}.${p.platform === "instagram" ? " A person on the glo team checks this one, so keep the code there until you hear back." : ""}</span></li>`).join("")}</ul>
        ${sites.length > 1 ? `<p class="fine">One is enough. Pick ${readable && sites.some((p) => p.platform === "instagram") ? "YouTube or TikTok for the fastest answer, and make sure it’s" : "the"} one with 10,000 followers or more.</p>` : ""}
        <div class="row gap">${me.tries ? btn("I’ve added it, check now", "checkme") : `<p>That’s all the checks for today. Try again tomorrow.</p>`}${btn("Change my application", "studioedit", "", "quiet")}</div></section>`;
  }
  const waitingPage = () => `<h1>${me.status === "checking" ? "Looking you up" : "A person is deciding"}</h1>${steps(2)}
    ${me.status === "checking" ? `<section class="empty"><div class="looking" aria-hidden="true">${icon("creators")}</div><p role="status">The agent is reading your profiles and searching the web. It usually takes a minute or two.</p><p class="fine">You can close this page and come back.</p></section>`
    : `<section class="banner"><p>The glo team has your application and will decide. You’ll see the answer here when you log in.</p><p>Keep your code, <b>${me.code}</b>, on your profile until then.</p></section>${btn("Change my application", "studioedit", "", "text")}`}`;
  function outside() {
    if (!ACCOUNT.user()) return `${intro("")}<div class="row gap">${btn("Make an account to apply", "studiojoin", "create")}${btn("Log in", "studiojoin", "login", "quiet")}</div>`;
    if (failed) return `<h1>Create with glo</h1><div class="banner"><p>We couldn’t load this.</p>${ACCOUNT.trouble(failed, "studioagain", "studio")}</div>`;
    if (!me) return `<h1>Create with glo</h1><p>Loading.</p>`;
    if (me.status === "removed") return `<h1>Create with glo</h1><p class="banner">You’re no longer a creator on glo, and your page is hidden.</p>`;
    if (me.status === "declined" && !(editing && new Date(me.again) <= new Date())) return `<h1>Not this time</h1><p class="lead">The glo team decided not to add you as a creator right now.</p>${new Date(me.again) <= new Date() ? btn("Apply again", "studioedit") : `<p class="banner">You can apply again on ${day(me.again)}.</p>`}`;
    if (!me.oldEnough) return `${intro("")}<p class="banner">Creators have to be 13 or older. You can still use everything else on glo.</p>`;
    if (me.status === "none" || (editing && me.status !== "checking")) return form();
    return me.status === "draft" ? prove() : waitingPage();
  }

  /* ---------- The studio ---------- */
  const unread = () => approved() && me.lastChat && me.lastChat > (get(CHAT_SEEN) || "");
  function home() {
    const todo = [[me.live, "page", me.live ? "Your page is showing" : "Set up your page", me.live ? `${me.looks.length} ${me.looks.length === 1 ? "look" : "looks"} for people to find` : "Nobody can see it until you turn it on"], [!me.open, "questions", me.open ? `${me.open} ${me.open === 1 ? "question" : "questions"} to answer` : "No questions waiting", `${me.answered} answered so far`], [!unread(), "chat", unread() ? "New in the chat" : "Creators’ chat", "Talk with other creators"], [!me.openDeals, "deals", me.openDeals ? `${me.openDeals} brand ${me.openDeals === 1 ? "deal" : "deals"} to look at` : "Brand deals", "Apply, or become an ambassador"], [!me.letters, "messages", me.letters ? `${me.letters} new ${me.letters === 1 ? "message" : "messages"} from brands` : "Messages from brands", "Write to a brand, or answer one"]];
    return `<h1 class="lo-sensitive">Hi, ${esc(me.name)}</h1><p class="lead">This is your studio. Only approved creators can open it.</p>
      <ul class="todo">${todo.map(([ok, to, title, text]) => `<li><a href="#studio/${to}" class="${ok ? "" : "due"}">${icon({ page: "me", messages: "mail" }[to] || to)}<b>${title}</b><span>${text}</span></a></li>`).join("")}</ul>
      <section><h2>Level 2 is on us</h2><p>Unlimited try-ons, the runway, your best makeup shades, price drops and separate totes are free while you’re a creator.</p><div class="row gap"><a class="btn small" href="#tryon">Try something on</a><a class="btn small quiet" href="#shades">Find your shades</a><a class="btn small quiet" href="#drops">See price drops</a></div></section>
      <p class="fine">Verified with ${me.proof.platform} @${esc(me.proof.handle)}${me.proof.followers ? `, ${many(me.proof.followers)} followers when we checked` : ""}.</p>`;
  }

  const colors = (key, list) => `<div class="swatches">${list.map((x) => `<label><input type="radio" name="${key}" value="${x}" ${P.page.look[key] === x ? "checked" : ""}><span style="background:${x}"></span><span class="sr">${NAMES[x]}</span></label>`).join("")}</div>`;
  const card = () => `<div class="cover lo-sensitive" style="background:${P.page.look.bg}">${avatar({ ...P.page.look, bg: "#fbf9f5" }, "big")}<div><span class="tag">glo creator</span><h2>${esc(me.name)}</h2><p>${esc(P.page.bio || "A line about you.")}</p><p class="words">${[...P.page.vibes, ...P.page.cats].map((v) => `<span>${cap(v)}</span>`).join("")}</p></div></div>`;
  const looksPart = () => `<div class="head"><h2>Your looks</h2>${look || P.page.looks.length >= 12 ? "" : btn("Add a look", "newlook", "", "small")}</div>
    ${look ? lookForm() : ""}
    ${P.page.looks.length ? `<div class="looks">${P.page.looks.filter((l) => l.id !== look?.id).map((l) => `<article class="look">${collage(l.items)}<div><h3>${esc(l.title)}</h3><p>${l.items.length} items, ${money(sum(l.items))}</p>${l.note ? `<p class="fine">${esc(l.note)}</p>` : ""}${l.paid ? `<span class="tag">Paid or gifted</span>` : ""}<div class="row">${btn("Edit", "editlook", l.id, "small")}${btn("Delete", "droplook", l.id, "small quiet")}</div></div></article>`).join("")}</div>` : look ? "" : `<p>Add at least one look before you show your page.</p>`}`;
  function lookForm() {
    return `<div class="lookform"><div class="field"><label for="ltitle">Name this look</label><input id="ltitle" maxlength="40" autocomplete="off" value="${esc(look.title)}"></div>
      <div class="field"><label for="lnote">A tip, if you like</label><input id="lnote" maxlength="140" autocomplete="off" value="${esc(look.note)}"></div>
      <h3>Pick 2 to 6 things</h3><p class="hint" id="lookcount" role="status">${look.items.length ? `${look.items.length} picked, ${money(sum(look.items))}` : "Nothing picked yet"}</p>
      <div class="strip pickstrip">${PRODUCTS.map((p) => `<button type="button" data-act="picklook" data-arg="${p.id}" aria-pressed="${look.items.includes(p.id)}">${lazy(p)}<span>${p.name}</span><small>${p.brand}, ${money(p.price)}</small></button>`).join("")}</div>
      <label class="check"><input id="lpaid" type="checkbox" ${look.paid ? "checked" : ""}><span>A brand paid me for this look, or gave me something in it</span></label><p class="hint">People will see “Paid or gifted” on it.</p>
      <p class="error" id="look-error" role="alert" hidden></p><div class="row">${btn("Keep this look", "keeplook")}${btn("Cancel", "closelook", "", "quiet")}</div></div>`;
  }
  function pageEditor() {
    const p = P.page;
    return `<h1>Your page</h1><p class="lead">This is what people see when they find you.</p>
      <div class="me"><div id="pagecard" class="stick">${card()}</div><div class="editor">
      <section id="looksbox">${looksPart()}</section>
      <form id="pageform" class="form">
        <div class="field lo-sensitive"><label for="pbio">About you, in one line</label><input id="pbio" name="bio" maxlength="120" autocomplete="off" value="${esc(p.bio)}"><p class="hint">No links or usernames. Your verified profile is already linked.</p></div>
        <fieldset><legend>Your vibe, up to 3</legend>${chips("vibes", VIBES, p.vibes)}</fieldset>
        <fieldset><legend>You post about</legend>${chips("cats", CATS, p.cats)}</fieldset>
        <fieldset><legend>You’re good for</legend>${chips("goals", GOALS, p.goals)}</fieldset>
        <details><summary>Help us match you with the right people</summary><p class="hint">Pick what your looks suit. These are the answers people give in their style quiz.</p>${QUIZ.groups.map((g) => `<fieldset><legend>${g.name}</legend>${chips("suits", [...new Set(g.ask.filter((q) => q.id !== "vibes").flatMap((q) => q.options))].filter((o) => !["not sure", "no idea yet"].includes(o)), p.suits)}</fieldset>`).join("")}</details>
        <details><summary>Change your drawing</summary>
          <fieldset><legend>Hair or scarf</legend><div class="chips">${HAIRS.map((h) => `<label><input type="radio" name="hair" value="${h}" ${p.look.hair === h ? "checked" : ""}><span>${HAIR_WORDS[h]}</span></label>`).join("")}</div></fieldset>
          <fieldset><legend>Hair or scarf color</legend>${colors("hc", HCS)}</fieldset><fieldset><legend>Skin tone</legend>${colors("skin", SKINS)}</fieldset><fieldset><legend>Top</legend>${colors("top", TOPS)}</fieldset><fieldset><legend>Card color</legend>${colors("bg", BGS)}</fieldset></details>
      </form></div></div>
      <div class="gamebar"><div><label class="check"><input id="plive" type="checkbox" ${P.live ? "checked" : ""}><span>Show my page to everyone</span></label><p class="fine" id="savestate" role="status">${dirty ? "Not saved yet" : me.live ? `<a href="#profile/${me.id}">See your page</a>` : "Hidden for now"}</p></div>${btn("Save", "savepage")}</div>`;
  }
  const changed = () => { dirty = true; const s = $("#savestate"); if (s) s.textContent = "Not saved yet"; };
  const drawLooks = () => { const at = $(".pickstrip")?.scrollLeft || 0; $("#looksbox").innerHTML = looksPart(); const s = $(".pickstrip"); if (s) s.scrollLeft = at; };

  function questionsPage() {
    if (!asked) { MEMBER.api("creator/questions").then((q) => { asked = q; if (on("questions")) render(); }).catch((e) => { asked = []; toast(e.message); }); return `<h1>Questions</h1><p>Loading.</p>`; }
    const open = asked.filter((q) => !q.answer), done = asked.filter((q) => q.answer);
    const box = (q) => `<li class="lo-sensitive"><p>${esc(q.body)}</p><form class="answerform" data-id="${q.id}"><label for="a-${q.id}">Your answer</label><textarea id="a-${q.id}" rows="3" maxlength="1000">${esc(typed[q.id] ?? q.answer ?? "")}</textarea><p class="error" id="a-${q.id}-error" role="alert" hidden></p><div class="row"><button class="btn small">${q.answer ? "Update answer" : "Send answer"}</button>${q.answer ? "" : btn("Pass to the glo team", "passon", q.id, "small quiet")}</div></form></li>`;
    return `<h1>Questions</h1><p class="lead">Many people on glo are teens. Keep answers about style and products.</p>
      <p class="banner">You won’t see who asked, and only they and the glo team see your answer. If a question worries you or feels too personal, pass it to the glo team.</p>
      ${open.length ? `<ul class="asked wide">${open.map(box).join("")}</ul>` : `<section class="empty">${icon("questions")}<h2>Nothing to answer</h2><p>${me.live ? "New questions show up here." : "People can ask once your page is showing."}</p></section>`}
      ${done.length ? `<section><h2>Answered</h2><ul class="asked wide">${done.map(box).join("")}</ul></section>` : ""}`;
  }

  /* ---------- Chat ---------- */
  const when = (d) => { const t = new Date(d), today = new Date().toDateString() === t.toDateString(); return t.toLocaleString("en-US", today ? { hour: "numeric", minute: "2-digit" } : { month: "short", day: "numeric", hour: "numeric", minute: "2-digit" }); };
  const bubbles = () => (talk.messages.length ? talk.messages.map((m) => `<li class="${m.mine ? "mine" : ""}">${avatar(m.look, "sm")}<div><p class="fine"><b>${m.mine ? "You" : esc(m.name)}</b> ${when(m.at)}</p><p class="bubble">${esc(m.body)}</p>${m.mine ? btn("Delete", "unsay", m.id, "text small") : m.reported ? `<span class="fine">Reported to the glo team</span>` : btn("Report", "reportsay", m.id, "text small")}</div></li>`).join("") : `<li class="quietroom"><p>Nobody has said anything yet. Say hi.</p></li>`);
  const chatPage = () => `<h1>Creators’ chat</h1><p class="lead">${talk ? `${talk.people} ${talk.people === 1 ? "creator" : "creators"} here. ` : ""}Members can’t see this. The glo team can.</p>
    <ul class="chat lo-sensitive" id="chatlist" aria-live="polite" aria-label="Messages">${talk ? bubbles() : "<li><p>Loading.</p></li>"}</ul>
    <form id="sayform" class="saybar"><label for="say" class="sr">Message</label><textarea id="say" class="lo-sensitive" rows="1" maxlength="500" placeholder="Write a message">${esc(note)}</textarea><button class="btn">Send</button></form>`;
  async function hear(d) {
    try {
      const was = talk && JSON.stringify(talk.messages), first = !talk; talk = d || (await MEMBER.api("creator/chat")); if (!approved()) return; me.lastChat = null;
      const last = talk.messages.at(-1); if (last && on("chat")) put(CHAT_SEEN, last.at); drawNav();
      if (!on("chat") || was === JSON.stringify(talk.messages)) return;
      const low = innerHeight + scrollY > document.documentElement.scrollHeight - 160;
      if (first) { $("#main .lead").textContent = `${talk.people} ${talk.people === 1 ? "creator" : "creators"} here. Members can’t see this. The glo team can.`; }
      $("#chatlist").innerHTML = bubbles(); if (first || low || d) scrollTo(0, document.documentElement.scrollHeight);
    } catch (e) { if (!talk && on("chat")) $("#chatlist").innerHTML = `<li><p>We couldn’t load the chat. We’ll keep trying.</p></li>`; if (d === undefined && /approved/.test(e.message)) load(); }
  }
  function listen() { clearInterval(chatTimer); if (!on("chat") || !approved()) return; hear(); chatTimer = setInterval(() => { if (!on("chat")) clearInterval(chatTimer); else if (!document.hidden) hear(); }, 5000); }

  const page = (a) => (!approved() ? outside() : a === "page" ? pageEditor() : a === "questions" ? questionsPage() : a === "chat" ? chatPage() : a === "deals" ? DEALS.page() : talks(a) ? TALKS.page("creator", a) : home());
  const talks = (a) => a === "messages" || /^(m|to)-/.test(a || "");
  // Called after the page is drawn.
  let where = "";
  function shown(a = "") {
    const now = `${a}${me?.status}`; if (now === where) return; where = now; // once for each page, not each redraw
    if (!me && ACCOUNT.user() && !failed) load(); else if (approved() && !a && me) MEMBER.api("creator").then(set).catch(() => {});
    if (a === "questions" && approved() && asked) MEMBER.api("creator/questions").then((q) => { if (JSON.stringify(q) !== JSON.stringify(asked)) { asked = q; if (on("questions") && !document.activeElement?.matches("textarea")) render(); } }).catch(() => {});
    if (a === "deals" && approved()) DEALS.shown(); if (talks(a) && approved()) TALKS.shown("creator", a);
    if (a === "chat" && approved()) { listen(); if (talk) scrollTo(0, document.documentElement.scrollHeight); }
  }

  /* ---------- Forms ---------- */
  const problem = (id, text) => { const e = $(id); if (e) { e.textContent = text; e.hidden = !text; } };
  document.addEventListener("submit", async (e) => {
    const f = e.target; if (!["applyform", "sayform"].includes(f.id) && !f.matches(".answerform")) return; e.preventDefault(); if (busy) return; busy = true;
    try {
      if (f.id === "applyform") {
        const d = await MEMBER.api("creator", "PUT", { name: $("#cname").value, about: $("#cabout").value, profiles: Object.fromEntries(Object.keys(SITES).map((s) => [s, $(`#h-${s}`).value])) });
        editing = false; document.activeElement?.blur(); me = d; render(true);
      } else if (f.id === "sayform") {
        const text = $("#say").value.trim(); if (!text) return;
        note = $("#say").value = ""; // cleared first, so the next message can be typed while this one sends
        const d = await MEMBER.api("creator/chat", "POST", { body: text }).catch((error) => { if (!note) { note = text; if ($("#say")) $("#say").value = text; } throw error; }); await hear(d);
      } else {
        const id = f.dataset.id; asked = await MEMBER.api("creator/questions", "POST", { id, answer: $("textarea", f).value }); delete typed[id]; count(); document.activeElement?.blur(); render(); toast("Answer sent");
      }
    } catch (err) { if (f.id === "applyform") problem("#apply-error", err.message); else if (f.id === "sayform") toast(err.message); else problem(`#a-${f.dataset.id}-error`, err.message); }
    finally { busy = false; }
  });
  const count = () => { me.open = asked.filter((q) => !q.answer).length; me.answered = asked.length - me.open; };
  document.addEventListener("input", (e) => {
    const t = e.target;
    if (t.closest("#applyform")) problem("#apply-error", "");
    if (t.id === "say") note = t.value;
    if (t.closest(".answerform")) typed[t.closest("form").dataset.id] = t.value;
    if (look && ["ltitle", "lnote", "lpaid"].includes(t.id)) { problem("#look-error", ""); if (t.id === "ltitle") look.title = t.value; else if (t.id === "lnote") look.note = t.value; else look.paid = t.checked; }
    if (t.id === "plive") { P.live = t.checked; changed(); }
    if (t.closest("#pageform")) {
      const d = new FormData($("#pageform")); if (t.name === "vibes" && d.getAll("vibes").length > 3) { t.checked = false; return toast("Pick up to 3"); } if (t.name === "suits" && d.getAll("suits").length > 20) { t.checked = false; return toast("Pick up to 20"); }
      Object.assign(P.page, { bio: d.get("bio"), vibes: d.getAll("vibes"), cats: d.getAll("cats"), goals: d.getAll("goals"), suits: d.getAll("suits") }); for (const k of ["hair", "hc", "skin", "top", "bg"]) P.page.look[k] = d.get(k) ?? P.page.look[k];
      $("#pagecard").innerHTML = card(); changed();
    }
  });
  document.addEventListener("keydown", (e) => { if (e.target.id === "say" && e.key === "Enter" && !e.shiftKey && !e.isComposing && matchMedia("(hover: hover)").matches) { e.preventDefault(); $("#sayform").requestSubmit(); } });

  return {
    load, page, shown, next, plan, meetEveryone, approved, adult: () => ACCOUNT.user()?.userMetadata?.age_group === "18plus", set letters(n) { if (approved()) { me.letters = n; drawNav(); } },
    fresh() { MEMBER.api("creator").then((d) => { if (approved()) { me.openDeals = d.openDeals; me.letters = d.letters; drawNav(); } }).catch(() => {}); }, id: () => (approved() ? me.id : null),
    clear() { me = P = look = asked = talk = null; failed = dirty = editing = false; note = where = ""; typed = {}; clearTimeout(timer); clearInterval(chatTimer); },
    tabs: () => [["studio", "Studio", 0], ["studio/page", "My page", 0], ["studio/questions", "Questions", me.open], ["studio/chat", "Chat", unread() ? "!" : 0], ["studio/deals", "Deals", me.openDeals], ["studio/messages", "Messages", me.letters, "mail"]],
    invite: () => (approved() ? "" : `<section class="brief invite"><div><h2>Are you a creator?</h2><p>With 10,000 followers or more, you can have your own page here and a private space with other creators.</p></div><a class="btn" href="#studio">${me && me.status !== "none" ? "See your application" : "Apply"}</a></section>`),
    actions: {
      studiojoin(kind) { plan(); location.hash = "welcome"; setTimeout(() => ACCOUNT.actions.entry(kind), 50); },
      studioagain() { failed = false; me = null; render(); load(); },
      studioedit() { editing = !editing; render(true); },
      async copycode() { try { await navigator.clipboard.writeText(me.code); toast("Code copied"); } catch { getSelection().selectAllChildren($("#thecode")); toast("Press copy on your keyboard"); } },
      async checkme() { if (busy) return; busy = true; try { const d = await MEMBER.api("creator/check", "POST", {}); me = null; set(d); scrollTo(0, 0); } catch (e) { toast(e.message); } finally { busy = false; } },
      newlook() { look = { id: crypto.randomUUID(), title: "", note: "", items: [], paid: false }; drawLooks(); $("#ltitle").focus(); },
      editlook(id) { look = JSON.parse(JSON.stringify(P.page.looks.find((l) => l.id === id))); drawLooks(); $("#ltitle").focus(); },
      closelook() { look = null; drawLooks(); $("#looksbox .btn")?.focus(); },
      picklook(id) {
        if (look.items.includes(id)) look.items = look.items.filter((x) => x !== id); else if (look.items.length >= 6) return toast("6 is the most in one look"); else look.items.push(id);
        drawLooks(); document.querySelector(`[data-act="picklook"][data-arg="${id}"]`)?.focus({ preventScroll: true });
      },
      keeplook() {
        look.title = look.title.trim(); if (!look.title || look.items.length < 2) return problem("#look-error", look.title ? "Pick at least 2 things." : "Give this look a name.");
        const i = P.page.looks.findIndex((l) => l.id === look.id); if (i < 0) P.page.looks.push(look); else P.page.looks[i] = look; look = null; changed(); drawLooks(); $("#looksbox .btn")?.focus(); toast("Look added. Save to finish.");
      },
      droplook(id) { P.page.looks = P.page.looks.filter((l) => l.id !== id); changed(); drawLooks(); toast("Look removed. Save to finish."); },
      async savepage() {
        if (look) return toast("Finish the look you’re making first"); if (busy) return; busy = true;
        try { me = await MEMBER.api("creator/page", "PUT", P); P = JSON.parse(JSON.stringify({ page: me.page, live: me.live })); dirty = false; await meetEveryone(); render(); toast(me.live ? "Saved. Your page is showing." : "Saved. Your page is hidden."); } catch (e) { toast(e.message); } finally { busy = false; }
      },
      async passon(id) { try { asked = await MEMBER.api("creator/questions", "POST", { id, pass: true }); delete typed[id]; count(); render(); toast("The glo team has it now"); } catch (e) { toast(e.message); } },
      async unsay(id) { try { await MEMBER.api(`creator/chat?id=${id}`, "DELETE"); await hear(); } catch (e) { toast(e.message); } },
      async reportsay(id) { try { await MEMBER.api("creator/chat", "POST", { report: id }); await hear(); toast("Reported. The glo team will look at it."); } catch (e) { toast(e.message); } },
    },
  };
})();
