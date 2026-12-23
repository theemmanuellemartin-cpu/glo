// The Tote Challenge, at #play: a weekly theme and budget, plus Guess my pick, team goals and style swaps.
// The themes, friends' looks and shells are in data.js. The other players are the example friends, so their votes are made up here.
// Progress is kept in S.game. With an account it's also saved on the server (netlify/functions/game.mjs).
const GAME = (() => {
  const DAY = 864e5, MAX_PIECES = 6, MAX_WORN = 3;
  const today = () => { const d = new Date(); return Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()) / DAY; };
  const weekOf = (day) => Math.floor((day - 4) / 7); // weeks start on Monday
  const FIRST = weekOf(Date.UTC(2026, 11, 21) / DAY), week = () => weekOf(today());
  const turn = (list, n) => list[((n % list.length) + list.length) % list.length];
  const theme = (w = week()) => turn(CHALLENGES, w - FIRST);
  const period = () => Math.floor((week() - FIRST) / 4), goal = () => turn(TEAM_GOALS, period());
  const ends = () => ["today", "tomorrow"][6 - ((today() - 4) % 7)] || "Sunday";

  /* ---------- Pieces: a glo pick, or something the player owns ---------- */
  function piece(id) {
    const p = prod(id); if (p) return { id, art: p.art, photo: p.photo, c: p.c, name: p.name, brand: p.brand, price: p.price };
    const [own, kind, color, extra] = String(id).split("-"); if (own !== "own" || !Object.hasOwn(OWN, kind) || !Object.hasOwn(OWN_COLORS, color) || (extra && extra !== "t")) return null;
    return { id, art: kind, c: OWN_COLORS[color], name: `${cap(color)} ${OWN[kind]}`, brand: extra ? "Thrifted" : "Already owned", price: 0, own: true, thrift: !!extra };
  }
  const cost = (looks) => Math.round([...new Set(looks.flat())].reduce((t, id) => t + piece(id).price, 0) * 100) / 100;
  const listed = (look) => look.map((id) => piece(id).name).join(" + ");
  const spread = (look) => `<div class="spread">${look.map((id) => art(piece(id))).join("")}</div>`;
  const spreads = (looks) => `<div class="spreads">${looks.map(spread).join("")}</div>`;
  const few = (n, one, many = one + "s") => `${n} ${n === 1 ? one : many}`;
  const allOwn = (look) => look.every((id) => piece(id).own), anyThrift = (look) => look.some((id) => piece(id).thrift);

  /* ---------- Progress ---------- */
  const blank = () => ({ at: 0, owner: null, round: { week: 0, looks: [[]], sent: false, vote: null, votes: null }, stamps: [], shells: [], worn: [], closet: [], guess: [], team: { goal: "", looks: [] }, swaps: {} });
  function G() { // starts a new round when the week changes
    const g = S.game, w = week(), t = `${period()}-${goal().id}`;
    if (g.round.week !== w) g.round = { week: w, looks: Array.from({ length: theme().ways || 1 }, () => []), sent: false, vote: null, votes: null };
    if (g.team.goal !== t) g.team = { goal: t, looks: [] };
    return g;
  }
  // Keeps only things that still exist, in case data.js changed since this was saved.
  function clean(g) {
    const b = blank(), list = (x) => (Array.isArray(x) ? x : []), look = (l) => [...new Set(list(l))].filter(piece).slice(0, 8), shells = (l) => [...new Set(list(l))].filter((id) => SHELLS.some((s) => s.id === id)), friend = (id) => person(id)?.kind === "friend";
    const r = g?.round || b.round, votes = r.votes && typeof r.votes === "object" ? Object.fromEntries(Object.entries(r.votes).filter(([k, v]) => [k, v].every((x) => x === "me" || friend(x)))) : null;
    return {
      at: Number(g?.at) || 0, owner: g?.owner || null, round: { week: Number(r.week) || 0, looks: list(r.looks).slice(0, 3).map(look), sent: r.sent === true, vote: votes && friend(r.vote) ? r.vote : null, votes: friend(r.vote) ? votes : null },
      stamps: list(g?.stamps).filter((s) => Number.isInteger(s?.week) && CHALLENGES.some((c) => c.id === s.id)).map((s) => ({ week: s.week, id: s.id, looks: list(s.looks).slice(0, 3).map(look), won: list(s.won).filter((x) => x === "me" || friend(x)) })).slice(-104),
      shells: shells(g?.shells), worn: shells(g?.worn).slice(0, MAX_WORN), closet: [...new Set(list(g?.closet))].filter((id) => piece(id)?.own).slice(0, 40),
      guess: list(g?.guess).filter((x) => x === "a" || x === "b").slice(0, GUESSES.length), team: { goal: String(g?.team?.goal || "").slice(0, 40), looks: list(g?.team?.looks).slice(0, 20).map((x) => ({ week: Number(x?.week) || null, look: look(x?.look) })).filter((x) => x.look.length) },
      swaps: Object.fromEntries(Object.entries(g?.swaps || {}).filter(([k]) => friend(k)).map(([k, v]) => [k, look(v)])),
    };
  }
  // Two copies of the same person's progress: the newest wins, but stamps and shells are never lost.
  function join(a, b) {
    const [top, other] = a.at >= b.at ? [a, b] : [b, a], weeks = new Set(top.stamps.map((s) => s.week));
    return { ...top, shells: [...new Set([...top.shells, ...other.shells])], stamps: [...top.stamps, ...other.stamps.filter((s) => !weeks.has(s.week))].sort((x, y) => x.week - y.week) };
  }
  let loaded = null, timer, dirty = false;
  async function load() {
    const u = ACCOUNT.user(); if (!u) { loaded = null; return; } if (loaded === u.id) return;
    try {
      const { state } = await MEMBER.api("game"); if (ACCOUNT.user()?.id !== u.id) return;
      const mine = clean(S.game), theirs = state && clean(state), before = JSON.stringify(state);
      if (mine.owner && mine.owner !== u.id) S.game = theirs || blank(); // someone else's leftovers
      else if (theirs) { const g = join(mine, theirs); if (!mine.owner) { g.closet = [...new Set([...theirs.closet, ...mine.closet])].slice(0, 40); if (!g.worn.length) g.worn = theirs.worn; } S.game = g; }
      S.game.owner = u.id; loaded = u.id; const { owner, ...now } = S.game; save();
      if (S.game.at && JSON.stringify(now) !== before) push();
      if (["play", "me", "basket"].includes(route()[0]) && !document.activeElement?.closest("#meform, #toteform")) render();
    } catch { /* the game still works, and this tries again next time the page loads */ }
  }
  function push() { dirty = true; clearTimeout(timer); timer = setTimeout(flush, 600); }
  async function flush() {
    clearTimeout(timer); if (!dirty || !loaded || loaded !== ACCOUNT.user()?.id) return; dirty = false;
    const { owner, ...state } = S.game; try { await MEMBER.api("game", "PUT", { state }); } catch { dirty = true; }
  }
  const changed = () => { S.game.at = Date.now(); save(); push(); };
  document.addEventListener("visibilitychange", () => { if (document.hidden) flush(); });

  // Gives out shells the first time. Returns a sentence about the new ones.
  function earn(...ids) {
    const g = G(), found = ids.filter((id) => id && !g.shells.includes(id));
    for (const id of found) { g.shells.push(id); if (g.worn.length < MAX_WORN) g.worn.push(id); }
    if (found.length) changed();
    return found.length ? ` You found a shell: ${found.map((id) => SHELLS.find((s) => s.id === id).name).join(", ")}.` : "";
  }

  /* ---------- The builder, shared by the challenge, team goals and style swaps ---------- */
  let way = 0, tab = "mine", color = "blue", thrift = false, team = [[]], swap = { who: null, looks: [[]] };
  // What's being built right now, and its rules.
  function job() {
    const [v, a] = route(); if (v !== "play") return null; const g = G();
    if (a === "team") return { kind: "team", looks: team, min: 3, send: "Add this outfit", noPicks: goal().id === "own" };
    if (a === "swap") return swap.who ? { kind: "swap", looks: swap.looks, min: 2, send: "Save my version" } : null;
    const t = theme(); return { kind: "week", looks: g.round.looks, min: 3, budget: t.budget, must: t.must, send: "Send it in", noPicks: t.budget === 0 };
  }
  // The first thing still missing, or "" when it's ready.
  function missing(j) {
    if (j.budget !== undefined && cost(j.looks) > j.budget) return `Take something out to get under ${money(j.budget)}`;
    for (const [i, look] of j.looks.entries()) {
      const where = j.looks.length > 1 ? ` to outfit ${i + 1}` : "";
      if (j.must && !look.some((id) => piece(id).art === j.must)) return `Start with the ${j.must} you’ll restyle`;
      if (look.length < j.min) return `Add ${few(j.min - look.length, "more piece")}${where}`;
    }
    const sets = j.looks.map((l) => [...l].sort().join()); if (new Set(sets).size < sets.length) return "Make each outfit different";
    if (j.kind === "team") { if (goal().id === "own" ? !allOwn(team[0]) : !anyThrift(team[0])) return goal().id === "own" ? "Use only things you own" : "Add something thrifted"; if (G().team.looks.some((x) => [...x.look].sort().join() === sets[0])) return "You’ve already added this one"; }
    if (j.kind === "swap") { const theirs = toteOf(swap.who).items, look = swap.looks[0]; if (!look.some((id) => theirs.includes(id))) return "Keep at least one of their pieces"; if (look.every((id) => theirs.includes(id))) return "Add something of your own"; }
    return "";
  }
  function pick(id) {
    const j = job(), p = piece(id), look = j.looks[way] || (way = 0, j.looks[0]);
    if (look.includes(id)) return drop(id);
    const all = j.must && p.art === j.must, old = (l) => (all ? l.filter((x) => piece(x).art !== j.must) : l), after = j.looks.map((l, i) => (all || i === way ? [...old(l), id] : l)); // the "must" piece goes in every outfit
    if (after[way].length > MAX_PIECES) return toast(`${MAX_PIECES} pieces is the most in one outfit`);
    if (j.budget !== undefined && p.price && cost(after) > j.budget) return toast(`That would go over ${money(j.budget)}`);
    after.forEach((l, i) => { j.looks[i] = l; });
    if (p.own && !G().closet.includes(id)) S.game.closet = [id, ...S.game.closet].slice(0, 40);
    changed(); redraw();
  }
  function drop(id) { const j = job(), all = j.must && piece(id).art === j.must; j.looks.forEach((l, i) => { if (all || i === way) j.looks[i] = l.filter((x) => x !== id); }); changed(); redraw(); if (document.activeElement?.id === "main") document.querySelector("[data-act=gdrop]")?.focus({ preventScroll: true }); }
  // Redraws without losing the place in lists that scroll sideways.
  function redraw() { const at = [...document.querySelectorAll("#main .strip")].map((e) => e.scrollLeft), y = scrollY; render(); document.querySelectorAll("#main .strip").forEach((e, i) => { e.scrollLeft = at[i] || 0; }); scrollTo(0, y); }

  function builder(j) {
    if (way >= j.looks.length) way = 0; const look = j.looks[way], spent = cost(j.looks), need = missing(j), t = j.noPicks ? "mine" : tab;
    const card = (id, extra = "") => { const p = piece(id), on = look.includes(id), over = !on && j.budget !== undefined && p.price > 0 && spent + (j.looks.flat().includes(id) ? 0 : p.price) > j.budget; return `<button type="button" class="${over ? "over" : ""}" data-act="gpick" data-arg="${id}" aria-pressed="${on}">${lazy(p)}<span>${extra}${p.name}</span><small>${p.own ? p.brand : over ? `${money(p.price)}, over budget` : money(p.price)}</small></button>`; };
    const closet = G().closet.filter((id) => goal().id !== "own" || j.kind !== "team" || piece(id).own), basket = S.basket.filter((id) => !look.includes(id));
    const picks = [...PRODUCTS].sort((a, b) => S.basket.includes(b.id) - S.basket.includes(a.id) || a.price - b.price);
    return `<div class="build"><div class="buildlook">
      ${j.looks.length > 1 ? `<div class="toggle" role="group" aria-label="Outfits">${j.looks.map((l, i) => `<button type="button" data-act="gway" data-arg="${i}" aria-pressed="${i === way}">Outfit ${i + 1}<span class="sr">, ${few(l.length, "piece")}</span></button>`).join("")}</div>` : ""}
      ${toteView(look.filter(piece), false, charms())}
      ${look.length ? `<ul class="pieces" aria-label="In this outfit">${look.map((id) => `<li><button type="button" data-act="gdrop" data-arg="${id}" aria-label="Take out ${esc(piece(id).name)}">${art(piece(id))}<span>${piece(id).name}</span>${icon("close")}</button></li>`).join("")}</ul>` : `<p class="center">Your tote is empty. Add pieces from the lists.</p>`}
    </div><div class="buildfrom">
      ${j.noPicks ? "" : `<div class="toggle" role="group" aria-label="Where from">${[["mine", "My clothes"], ["picks", "glo picks"]].map(([id, l]) => `<button type="button" data-act="gtab" data-arg="${id}" aria-pressed="${t === id}">${l}</button>`).join("")}</div>`}
      ${t === "mine" ? `<h3>Add something you own</h3><p class="hint">Choose a color, then tap the closest shape. It counts as $0.</p>
        <div class="dots" role="group" aria-label="Color">${Object.entries(OWN_COLORS).map(([n, c]) => `<button type="button" data-act="gcolor" data-arg="${n}" aria-pressed="${n === color}" aria-label="${cap(n)}" style="background:${c}"></button>`).join("")}</div>
        <button type="button" class="tick" data-act="gthrift" data-arg="" aria-pressed="${thrift}"><i></i>It’s thrifted or handed down</button>
        <div class="shapes">${Object.entries(OWN).map(([k, n]) => `<button type="button" data-act="gown" data-arg="${k}" aria-label="Add ${color} ${n}">${art({ art: k, c: OWN_COLORS[color] })}<span>${cap(n)}</span></button>`).join("")}</div>
        ${closet.length ? `<h3>Used before</h3><div class="strip">${closet.map((id) => card(id)).join("")}</div>${btn("Empty this list", "gempty", "", "text small")}` : ""}`
      : `<p class="hint">You don’t have to buy anything. Prices only count toward the budget.</p>${basket.length ? btn(`Use what’s in my ${MEMBER.tote() ? esc(MEMBER.tote().name) + " tote" : "basket"}`, "gfill", "", "small quiet") : ""}<div class="strip">${picks.map((p) => card(p.id)).join("")}</div>`}
    </div></div>
    <div class="gamebar"><div>${j.budget === undefined ? "" : `<p><b>${money(spent)}</b> of ${money(j.budget)}</p>${j.budget ? `<div class="meter"><i style="width:${Math.min(100, spent / j.budget * 100)}%"></i></div>` : ""}`}<p class="fine" id="gneed">${need || "Ready to go"}</p></div>${btn(j.send, "gsend", "", need ? "quiet" : "glowbtn")}</div>`;
  }

  /* ---------- Voting ---------- */
  function chance(text) { let h = 2166136261; for (const c of text) h = Math.imul(h ^ c.charCodeAt(0), 16777619); h ^= h >>> 15; h = Math.imul(h, 2246822507); return ((h ^ (h >>> 13)) >>> 0) / 4294967296; }
  const players = (t) => S.friends.filter((id) => t.friends[id]);
  const looksOf = (who, t, mine) => (who === "me" ? mine : t.friends[who]);
  const shuffled = (ids, w) => [...ids].sort((a, b) => chance(`${w}${a}board`) - chance(`${w}${b}board`));
  // The example friends each choose a look that isn't theirs. Complete outfits do a little better; the rest is luck.
  function friendVotes(who, t, w, mine) {
    const parts = (looks) => looks.reduce((n, l) => { const a = l.map((id) => piece(id).art), any = (...k) => k.some((x) => a.includes(x)); return n + (any("dress") || (any("tee", "hoodie", "jacket") && any("jeans", "skirt", "shorts")) ? 1 : 0) + (any("sneaker") ? .5 : 0) + (a.length > 3 ? .5 : 0); }, 0) / looks.length;
    const score = (voter, o) => parts(looksOf(o, t, mine)) + chance(`${w}${voter}${o}${looksOf(o, t, mine).flat().join()}`) * 2.5;
    return Object.fromEntries(who.filter((v) => v !== "me").map((v) => [v, who.filter((o) => o !== v).sort((a, b) => score(v, b) - score(v, a))[0]]).filter(([, o]) => o));
  }
  function winners(votes) { const n = {}; Object.values(votes).forEach((o) => { n[o] = (n[o] || 0) + 1; }); const top = Math.max(...Object.values(n)); return Object.keys(n).filter((o) => n[o] === top); }
  const names = (ids) => ids.map(nameOf).join(", ").replace(/, ([^,]*)$/, " and $1");
  const nameOf = (id) => (id === "me" ? "You" : person(id).name), faceOf = (id, cls = "") => avatar(id === "me" ? S.look : person(id).look, cls);

  function voting() {
    const g = G(), r = g.round, t = theme(), who = players(t), order = shuffled(["me", ...who], r.week), done = !!r.votes, won = done ? winners(r.votes) : [], shown = done ? order.filter((id) => id === "me" || r.votes[id] || Object.values(r.votes).includes(id)) : order;
    if (!who.length) return `<section><h2>Nobody to vote with yet</h2><p>Your look is in and you have your stamp. Add a friend to see their looks and vote.</p><a class="btn small" href="#friends">Add friends</a></section>`;
    const got = (id) => Object.entries(r.votes).filter(([, o]) => o === id).map(([v]) => v);
    return `<section><h2 id="votehead" tabindex="-1">${done ? (won.includes("me") ? (won.length > 1 ? "You tied for first" : "Your look won the week") : `${names(won)} won the week`) : "Vote for your favorite"}</h2>
      <p>${done ? "Now you can see who made what." : "No names until you’ve voted, so it’s about the outfit. You can’t vote for your own."}</p>
      <div class="entries">${shown.map((id, i) => { const looks = looksOf(id, t, r.looks), letter = "ABCDEFGH"[i], inner = `${spreads(looks)}<b>${done ? nameOf(id) : `Look ${letter}`}${won.includes(id) ? " <em>Featured</em>" : ""}${!done && id === "me" ? " <em>Yours</em>" : ""}</b><span>${looks.map(listed).join("<br>")}</span><span>${cost(looks) ? money(cost(looks)) : "$0, all owned"}</span>`;
        return done || id === "me" ? `<div class="entry2 ${won.includes(id) ? "won" : ""}">${inner}${done ? `<p class="voters">${got(id).map((v) => faceOf(v, "mini")).join("")}<span>${few(got(id).length, "vote")}</span></p>` : ""}</div>` : `<button type="button" class="entry2" data-act="gvote" data-arg="${id}" aria-label="Vote for look ${letter}: ${esc(looks.map(listed).join(", then "))}">${inner}<span class="votehere">Vote for ${letter}</span></button>`; }).join("")}</div>
      ${done ? "" : btn("Change my look", "gedit", "", "small quiet")}<p class="fine">Ivy, Sam and Amina are example friends, so their looks and votes are made up.${done ? " A new theme starts Monday." : ""}</p></section>`;
  }

  /* ---------- Shells, stamps and the board ---------- */
  const shellArt = (id, cls = "") => { const s = SHELLS.find((x) => x.id === id); return s ? art({ art: id, c: s.c }, cls) : ""; };
  const charms = () => S.game.worn.length ? `<div class="charms" aria-hidden="true">${S.game.worn.map((id) => shellArt(id)).join("")}</div>` : "";
  function shells() {
    const g = G(); return `<section><div class="head"><h2>Your shells</h2><p>${g.shells.length} of ${SHELLS.length}</p></div>
      <p>${g.shells.length ? `Tap up to ${MAX_WORN} to wear on your profile and tote.` : "Each one is for trying something new. They decorate your profile and tote."}</p>
      <ul class="shells">${SHELLS.map((s) => (g.shells.includes(s.id) ? `<li><button type="button" data-act="gwear" data-arg="${s.id}" aria-pressed="${g.worn.includes(s.id)}">${shellArt(s.id)}<b>${s.name}</b><span>${g.worn.includes(s.id) ? "Wearing it" : "Tap to wear"}</span></button></li>` : `<li class="unfound">${shellArt(s.id)}<b>${s.how}</b></li>`)).join("")}</ul></section>`;
  }
  const dateOf = (w) => new Date((w * 7 + 4) * DAY).toLocaleDateString("en-US", { month: "short", day: "numeric", timeZone: "UTC" });
  const stamp = (s) => { const c = CHALLENGES.find((x) => x.id === s.id); return `<li><div class="stamp" style="--c:${c.c}">${art({ art: c.art, c: "#fbf9f5" })}</div><b>${c.title.split(",")[0]}</b><span>${s.won.includes("me") ? "Featured" : `Week of ${dateOf(s.week)}`}</span></li>`; };
  const stamps = () => { const l = G().stamps; return l.length ? `<section><div class="head"><h2>Your stamps</h2><p>${l.length}</p></div><ul class="stamps">${[...l].reverse().slice(0, 12).map(stamp).join("")}</ul></section>` : ""; };
  function board() {
    const w = week(), rows = [];
    for (let i = 0; i < 4 && rows.length < 3; i++) {
      const at = w - i, mine = G().stamps.find((s) => s.week === at); if (!i && !mine?.won.length) continue; // this week isn't decided yet
      const t = mine ? CHALLENGES.find((c) => c.id === mine.id) : theme(at), who = players(t); let won = mine?.won || [];
      if (!won.length) { if (who.length < 2) continue; won = winners(friendVotes(who, t, at)); }
      const top = won.includes("me") ? "me" : won[0]; rows.push(`<article class="featured"><header>${faceOf(top, "sm")}<div><h3>${t.title}</h3><p>${names(won)}, week of ${dateOf(at)}</p></div></header>${spreads(looksOf(top, t, mine?.looks))}<p class="fine">${looksOf(top, t, mine?.looks).map(listed).join("<br>")}</p></article>`);
    }
    return rows.length ? `<section><h2>The board</h2><p>Featured looks from your friend group.</p><div class="featuredlist">${rows.join("")}</div></section>` : "";
  }

  /* ---------- Pages ---------- */
  const back = () => `<a class="back" href="#play">${icon("back")} Tote Challenge</a>`;
  const teamCount = () => S.friends.reduce((n, id) => n + (goal().start[id] || 0), 0) + G().team.looks.length;
  const toteOf = (id) => LOOKS.find((l) => l.by === id);
  function main() {
    const g = G(), t = theme(), r = g.round, step = !r.sent ? 0 : !r.votes ? 1 : 2, right = g.guess.filter((x, i) => x === GUESSES[i].pick).length;
    return `<h1>The Tote Challenge</h1>
      <section class="brief" style="--c:${t.c}"><div><p>This week, ends ${ends()}</p><h2>${t.title}</h2><p>${t.about} ${t.budget ? "Mix glo picks with clothes you own. Yours count as $0." : ""}</p></div>
        <ol class="steps">${["Fill a tote", "Vote", "See who won"].map((s, i) => `<li class="${i < step || step === 2 ? "done" : ""}" ${i === step ? 'aria-current="step"' : ""}>${s}</li>`).join("")}</ol></section>
      ${r.sent ? voting() : `<section class="buildwrap" aria-label="Fill your tote">${builder(job())}</section>`}
      <section><h2>More to play</h2><div class="minis">
        <a href="#play/guess">${art({ art: "moonsnail", c: "#b9c3cf" })}<b>Guess my pick</b><span>${g.guess.length === GUESSES.length ? `You got ${right} of ${GUESSES.length}` : g.guess.length ? `${GUESSES.length - g.guess.length} left` : "Which look did your friend choose?"}</span></a>
        <a href="#play/team">${art({ art: "starfish", c: "#e39a84" })}<b>Team goal</b><span>${Math.min(teamCount(), goal().need)} of ${goal().need}: ${goal().title.replace(/^\d+ /, "")}</span></a>
        <a href="#play/swap">${art({ art: "conch", c: "#eeb49f" })}<b>Style swap</b><span>Restyle a friend’s tote your way</span></a></div></section>
      ${stamps()}${shells()}${board()}
      <p class="fine">${ACCOUNT.user() ? "Your progress is saved to your account." : `Your progress lasts until you close this tab. <a href="#welcome">Log in or make an account</a> to keep it.`} Playing with real friends isn’t built yet, so these are examples.</p>`;
  }
  let shownGuess = null; // the round just answered, until "Next"
  function guessing() {
    const g = G(), i = shownGuess ?? g.guess.length, q = GUESSES[i], right = g.guess.filter((x, n) => x === GUESSES[n].pick).length, a = shownGuess === null ? null : g.guess[i];
    if (!q) return `${back()}<h1>Guess my pick</h1><section class="empty">${art({ art: "moonsnail", c: "#b9c3cf" }, "bigart")}<h2>You got ${right} of ${GUESSES.length}</h2><p>${right === GUESSES.length ? "You know them well." : "Try again and see if you remember."}</p>${btn("Play again", "gagain")}</section>`;
    const p = person(q.by);
    return `${back()}<h1>Guess my pick</h1><section class="guess"><header>${avatar(p.look)}<div><h2 id="guesshead" tabindex="-1">${a ? (a === q.pick ? "You were right" : `${p.name} chose the other one`) : `Which one did ${p.name} choose?`}</h2><p>${a ? `“${q.why}”` : q.q}</p></div></header>
      <div class="versus">${["a", "b"].map((s) => { const inner = `${spread(q[s])}<span class="side">${listed(q[s])}</span>${a && s === q.pick ? `<b class="picked">${p.name}’s pick</b>` : ""}`; return `<div>${a ? `<div class="opt" ${s === a ? 'aria-pressed="true"' : ""}>${inner}</div>` : `<button type="button" class="opt" data-act="gguess" data-arg="${s}">${inner}</button>`}</div>`; }).join("")}</div>
      <div class="row between"><p>${i + 1} of ${GUESSES.length}. ${few(right, "right guess", "right guesses")} so far.</p>${a ? btn(i + 1 < GUESSES.length ? "Next" : "See my score", "gnext") : ""}</div></section><p class="fine">These are example friends, so their picks are made up.</p>`;
  }
  function teamPage() {
    const g = G(), t = goal(), n = teamCount(), full = n >= t.need;
    return `${back()}<h1>Team goal</h1><section class="brief" style="--c:#f3dad7"><div><h2>${t.title}</h2><p>${full ? "Your group did it. A new goal starts soon." : t.rule}</p></div>
      <div><p class="total"><span>${full ? "Done" : `${t.need - n} to go`}</span><b>${Math.min(n, t.need)} of ${t.need}</b></p><div class="meter tall" role="img" aria-label="${n} of ${t.need} outfits"><i style="width:${Math.min(100, n / t.need * 100)}%"></i></div>
      <ul class="adders">${S.friends.filter((id) => t.start[id]).map((id) => `<li>${faceOf(id, "mini")}${person(id).name} ${t.start[id]}</li>`).join("")}<li>${faceOf("me", "mini")}You ${g.team.looks.length}</li></ul></div></section>
      ${full ? "" : `<section class="buildwrap"><h2>Add an outfit</h2>${builder(job())}</section>`}
      ${g.team.looks.length ? `<section><h2>Outfits you added</h2><div class="featuredlist">${g.team.looks.map((x) => `<article class="featured">${spread(x.look)}<p class="fine">${listed(x.look)}</p></article>`).join("")}</div></section>` : ""}
      <p class="fine">Weekly looks count here too when they fit. The numbers for your example friends are made up.</p>`;
  }
  function swapPage() {
    const g = G(), who = swap.who, friends = S.friends.filter(toteOf);
    if (!who) return `${back()}<h1>Style swap</h1><p class="lead">Take a friend’s tote and make it yours. Keep at least one of their pieces.</p>${friends.length ? `<section class="featuredlist">${friends.map((id) => `<article class="featured"><header>${faceOf(id, "sm")}<div><h3>${person(id).name}’s tote</h3><p>${toteOf(id).title}</p></div></header>${spread(toteOf(id).items)}${g.swaps[id] ? `<p><b>Your version</b></p>${spread(g.swaps[id])}<p class="fine">${listed(g.swaps[id])}</p>` : ""}${btn(g.swaps[id] ? "Restyle it again" : "Restyle this", "gswap", id, "small")}</article>`).join("")}</section>` : `<p class="banner">You don’t have any friends here yet. <a href="#friends">Add friends</a></p>`}`;
    return `${back()}<h1>Restyle ${person(who).name}’s tote</h1><p class="lead">${person(who).name} had: ${listed(toteOf(who).items)}.</p><section class="buildwrap" aria-label="Your version">${builder(job())}</section>${btn("Choose another tote", "gswapback", "", "text")}`;
  }
  const page = (a) => (a === "guess" ? guessing() : a === "team" ? teamPage() : a === "swap" ? swapPage() : main());
  const teaser = () => { const t = theme(), r = G().round; return `<section class="brief tease" style="--c:${t.c}"><div><p>This week’s Tote Challenge</p><h2>${t.title}</h2></div><a class="btn" href="#play">${!r.sent ? "Play" : !r.votes ? "Vote" : "See who won"}</a></section>`; };
  const go = (id) => { const el = $(id); el?.focus({ preventScroll: true }); el?.scrollIntoView({ block: "start" }); scrollBy(0, -16); };

  return {
    blank, clean, piece, load, flush, earn, page, charms, teaser, worn: () => S.game.worn.map((id) => shellArt(id)).join(""),
    clear() { loaded = null; dirty = false; clearTimeout(timer); way = 0; team = [[]]; swap = { who: null, looks: [[]] }; shownGuess = null; },
    actions: {
      gpick: pick, gdrop: drop, gway(i) { way = +i; redraw(); }, gtab(t) { tab = t; redraw(); }, gcolor(c) { color = c; redraw(); }, gthrift() { thrift = !thrift; redraw(); },
      gown(k) { const id = `own-${k}-${color}${thrift ? "-t" : ""}`, look = job().looks[way] || []; if (look.includes(id)) return toast("That’s already in this outfit"); pick(id); },
      gempty() { G().closet = []; changed(); redraw(); },
      gfill() {
        const j = job(), look = j.looks[way]; let n = 0;
        for (const id of S.basket) { if (look.includes(id) || look.length >= MAX_PIECES || (j.must && piece(id).art === j.must) || (j.budget !== undefined && cost([...j.looks, [id]]) > j.budget)) continue; look.push(id); n++; }
        if (n) { changed(); redraw(); } toast(n ? `${few(n, "piece")} added` : "Nothing in there fits the budget");
      },
      gsend() {
        const j = job(), need = missing(j); if (need) return toast(need);
        const g = G(), looks = j.looks.map((l) => [...l]), one = looks.flat(), extra = [anyThrift(one) && "sanddollar", looks.some(allOwn) && "cowrie"];
        if (j.kind === "week") {
          const r = g.round, first = !g.stamps.some((s) => s.week === r.week), t = goal();
          r.sent = true; g.stamps = [...g.stamps.filter((s) => s.week !== r.week), { week: r.week, id: theme().id, looks, won: [] }];
          g.team.looks = [...g.team.looks.filter((x) => x.week !== r.week), ...looks.filter((l) => (t.id === "own" ? allOwn(l) : anyThrift(l))).slice(0, 1).map((look) => ({ week: r.week, look }))];
          const found = earn("scallop", ...extra, teamCount() >= t.need && "starfish"); way = 0; changed(); render(); go("#votehead"); toast(`${first ? "You’re in, and you earned a stamp." : "Your new look is in."}${found}`);
        } else if (j.kind === "team") {
          g.team.looks.push({ week: null, look: looks[0] }); team = [[]]; const full = teamCount() >= goal().need, found = earn(...extra, full && "starfish"); changed(); render(true); toast(`${full ? "Your group reached the goal." : "Outfit added."}${found}`);
        } else { g.swaps[swap.who] = looks[0]; swap = { who: null, looks: [[]] }; const found = earn("conch", ...extra); changed(); render(true); toast(`Saved.${found}`); }
      },
      gedit() { G().round.sent = false; changed(); render(true); },
      gvote(id) {
        const g = G(), r = g.round, t = theme(); if (r.votes || !r.sent || !players(t).includes(id)) return;
        r.vote = id; r.votes = { me: id, ...friendVotes(["me", ...players(t)], t, r.week, r.looks) };
        const won = winners(r.votes), s = g.stamps.find((x) => x.week === r.week); if (s) s.won = won;
        const found = earn("cockle", won.includes("me") && "pearl"); changed(); render(); go("#votehead"); toast(`Vote counted.${found}`);
      },
      gwear(id) { const g = G(); if (g.worn.includes(id)) g.worn = g.worn.filter((x) => x !== id); else if (g.worn.length >= MAX_WORN) return toast(`You can wear ${MAX_WORN} at a time. Take one off first.`); else g.worn.push(id); changed(); redraw(); },
      gguess(s) { const g = G(), i = g.guess.length, q = GUESSES[i]; if (!q || shownGuess !== null) return; g.guess.push(s); shownGuess = i; const found = s === q.pick ? earn("moonsnail") : ""; changed(); render(); $("#guesshead").focus({ preventScroll: true }); if (found) toast(found.trim()); },
      gnext() { shownGuess = null; render(); $("#guesshead")?.focus({ preventScroll: true }); }, gagain() { G().guess = []; changed(); render(); },
      gswap(id) { swap = { who: id, looks: [[...toteOf(id).items]] }; way = 0; render(true); }, gswapback() { swap = { who: null, looks: [[]] }; render(true); },
    },
  };
})();
