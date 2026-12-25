// Real accounts, using Netlify Identity. Loaded before app.js, which draws the pages.
// Saved per account: email, password (held by Netlify, never readable), nickname and age group. Style answers are saved by quiz.js.
// The date of birth only works out the age group. It is never sent or saved.
const ACCOUNT = (() => {
  // Below this age the account uses a parent's email, and the parent has to approve it.
  // Some places set the age higher than 13. Check before-launch.md before launching there.
  const PARENT_AGE = 13;
  const MIN_PASSWORD = 8;
  let user = null, notice = "", ready = false;

  const today = () => { const d = new Date(); return new Date(d - d.getTimezoneOffset() * 60000).toISOString().slice(0, 10); };
  function ageFrom(dob) {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(dob) || dob > today()) return null;
    const [y, m, d] = dob.split("-").map(Number), [ty, tm, td] = today().split("-").map(Number);
    const age = ty - y - (tm < m || (tm === m && td < d) ? 1 : 0);
    return age <= 120 ? age : null;
  }
  const groupFor = (age) => (age < 13 ? "under13" : age < 18 ? "13to17" : "18plus");

  /* ---------- Forms on the first page ---------- */
  const field = (id, label, attrs, hint = "") => `<div class="entryfield lo-sensitive"><label for="${id}" id="${id}-label">${label}</label><input id="${id}" ${attrs} required aria-describedby="${id}-hint ${id}-error"><p class="hint" id="${id}-hint" ${hint ? "" : "hidden"}>${hint}</p><p class="error" id="${id}-error" hidden></p></div>`;
  const submit = (label) => `<p class="error" id="entry-error" role="alert" hidden></p><button class="btn wide">${label}</button>`;
  const EMAIL = 'type="email" inputmode="email" autocomplete="email" maxlength="254"';
  const NEWPASS = `type="password" autocomplete="new-password" minlength="${MIN_PASSWORD}" maxlength="72"`;
  const FORMS = {
    create: () => `<h2>Create an account</h2>
      ${field("dob", "Date of birth", `type="date" autocomplete="bday" min="1900-01-01" max="${today()}"`, "Used to work out your age group. We don’t save the date.")}
      ${field("nick", "Nickname", 'maxlength="20" autocomplete="off"', "Not your full name.")}
      ${field("mail", "Email", EMAIL)}
      ${field("pass", "Create a password", NEWPASS, `At least ${MIN_PASSWORD} characters. Don’t reuse one from another site.`)}
      ${submit("Create account")}<p><a href="#privacy" target="_blank">What we save, and how to delete it</a></p>${btn("I already have an account", "entry", "login", "text")}`,
    login: () => `<h2>Log in</h2>
      ${field("mail", "Email", EMAIL, "If a parent approved your account, use their email.")}
      ${field("pass", "Password", 'type="password" autocomplete="current-password"')}
      ${submit("Log in")}${btn("Forgot your password?", "entry", "forgot", "text")}`,
    forgot: () => `<h2>Reset your password</h2>${field("mail", "Email", EMAIL, "We’ll send a link to choose a new one.")}${submit("Send the link")}`,
    newpass: () => `<h2>Choose a new password</h2>${field("pass", "New password", NEWPASS, `At least ${MIN_PASSWORD} characters.`)}${submit("Save password")}`,
  };
  const start = () => `${notice ? `<p class="banner" role="status">${notice}</p>` : ""}${user
    ? `${btn(`Continue as ${esc(user.name || "you")}`, "guest")}${btn("Log out", "logout", "", "quiet")}`
    : `${btn("Create an account", "entry", "create")}${btn("Log in", "entry", "login", "quiet")}${btn("Continue as guest", "guest", "", "text")}`}`;

  function show(kind) {
    notice = "";
    $("#entry").innerHTML = `<form id="entryform" novalidate data-kind="${kind}">${FORMS[kind]()}${kind === "newpass" ? "" : btn("Back", "entryback", "", "text")}</form>`;
    $("#entryform input").focus();
  }
  function message(title, text) {
    $("#entry").innerHTML = `<div id="entrymsg" tabindex="-1"><h2>${title}</h2><p class="lo-sensitive">${text}</p>${btn("Back", "entryback", "", "text")}</div>`;
    $("#entrymsg").focus();
  }
  const needsParent = () => { const age = ageFrom($("#dob").value); return age !== null && age < PARENT_AGE; };
  // Never keep an address typed as the child's own once we know a parent's is needed.
  function parentMode() {
    const f = $("#entryform"), on = needsParent(); if (on === (f.dataset.parent === "yes")) return;
    f.dataset.parent = on ? "yes" : ""; $("#mail").value = ""; showError($("#mail"), "");
    $("#mail-label").textContent = on ? "Parent or guardian’s email" : "Email";
    $("#mail").autocomplete = on ? "off" : "email";
    $("#mail-hint").textContent = on ? "Ask them first. We’ll email them a link, and your account won’t work until they approve it." : "";
    $("#mail-hint").hidden = !on;
  }

  /* ---------- Sending ---------- */
  function explain(e, kind) {
    const j = e?.cause?.json || {}, text = [e?.message, j.msg, j.error_description].join(" "), status = e?.status || e?.cause?.status;
    if (/not confirmed/i.test(text)) return "This account isn’t confirmed yet. Open the link in the email we sent, then log in.";
    if (/already (been )?registered/i.test(text)) return "That email already has an account. Log in, or reset the password.";
    if (status === 429 || /rate limit/i.test(text)) return "Too many tries. Check your inbox for an earlier email, or try again in 15 minutes.";
    if (/password/i.test(text) && kind !== "login") return "That password wasn’t accepted. Try a longer one.";
    if (kind === "login" && (status === 400 || status === 401 || /invalid|no user found/i.test(text))) return "That email and password don’t match an account.";
    return "That didn’t work. Check your connection and try again.";
  }
  function check(kind) {
    const v = (id) => $(`#${id}`)?.value ?? "", tell = (id, bad, text) => { if ($(`#${id}`)) showError($(`#${id}`), bad ? text : ""); };
    tell("dob", ageFrom(v("dob")) === null, "Enter your date of birth.");
    tell("nick", !v("nick").trim(), "Enter a nickname.");
    tell("mail", !/^\S+@\S+\.[^.\s@]{2,}$/.test(v("mail").trim()), "Check the email address. It should look like name@example.com.");
    tell("pass", kind === "login" ? !v("pass") : v("pass").length < MIN_PASSWORD, kind === "login" ? "Enter your password." : `Use at least ${MIN_PASSWORD} characters.`);
    const bad = $('#entryform [aria-invalid="true"]'); if (bad) bad.focus();
    return !bad;
  }
  async function enter(u) {
    user = u; notice = ""; S.name = u.name || S.name; S.joined = true; MEMBER.clear(); DESIGN.clear(); GAME.clear(); STUDIO.clear(); BRANDS.clear(); DEALS.clear(); TALKS.clear(); QUIZ.clear(); SHADES.clear(); save();
    await QUIZ.load(); // so we know whether the style forms are done
    location.hash = STUDIO.next(onward()); MEMBER.load();
  }
  async function send(f) {
    const kind = f.dataset.kind, button = $("button.wide", f), box = $("#entry-error");
    if (button.disabled || !check(kind)) return;
    box.hidden = true; button.disabled = true;
    const email = $("#mail")?.value.trim(), password = $("#pass")?.value, here = () => document.contains(f);
    try {
      if (kind === "create") {
        const parent = needsParent();
        const u = await Identity.signup(email, password, { full_name: $("#nick").value.trim(), age_group: groupFor(ageFrom($("#dob").value)), guardian: parent });
        if (!here()) return;
        if (u.confirmedAt) return await enter(u);
        message(parent ? "Ask your parent to check their email" : "Check your email", parent
          ? `We sent a link to ${esc(email)}. Once they open it, log in with their email and the password you just made.`
          : `We sent a link to ${esc(email)}. Open it to finish making your account. If it isn’t there in a few minutes, look in spam.`);
      }
      if (kind === "login") { await enter(await Identity.login(email, password)); }
      if (kind === "forgot") { await Identity.requestPasswordRecovery(email).catch((e) => { if ((e.status || e.cause?.status) !== 404) throw e; }); if (here()) message("Check your email", `If ${esc(email)} has an account, a link is on its way.`); }
      if (kind === "newpass") { await Identity.updateUser({ password }); await enter(await Identity.getUser()); toast("Password saved"); }
    } catch (e) {
      if (here()) { box.textContent = explain(e, kind); box.hidden = false; }
    } finally { button.disabled = false; }
  }

  /* ---------- Coming back: emailed links and people already logged in ---------- */
  async function resume() {
    const linked = /^#(confirmation|recovery|email_change|invite)_token=/.test(location.hash);
    try {
      const r = await Identity.handleAuthCallback();
      if (r?.type === "recovery") { user = r.user; render(); return show("newpass"); }
      if (r?.type === "confirmation") {
        if (r.user?.userMetadata?.guardian) { // a parent opened this, so don't leave them logged in as their child
          await Identity.logout().catch(() => {});
          notice = "Thank you. The account is approved. Your child can now log in with your email and their password."; MEMBER.load(); return render();
        }
        await enter(r.user); return toast("Your account is ready");
      }
      user = await Identity.getUser();
      if (user && !S.name) S.name = user.name || "";
    } catch {
      if (linked) { history.replaceState(null, "", location.pathname); notice = "That link has expired or was already used. Try logging in, or ask for a new password."; }
    }
    // Don't redraw over something the visitor has started filling in.
    MEMBER.load(); QUIZ.load();
    if ((user || notice) && !$("#entryform") && ["welcome", "me"].includes(route()[0]) && !document.activeElement?.closest("#meform")) render();
  }
  async function logout(gone) {
    if (!gone) await Promise.all([MEMBER.flush(), GAME.flush(), QUIZ.flush()]);
    await Identity.logout().catch(() => {});
    user = null; MEMBER.clear(); DESIGN.clear(); GAME.clear(); STUDIO.clear(); BRANDS.clear(); DEALS.clear(); TALKS.clear(); QUIZ.clear(); SHADES.clear(); S = fresh(); save(); MEMBER.load();
    if (route()[0] === "welcome") render(true); else location.hash = "welcome";
    toast("You’re logged out");
  }
  async function remove() {
    try {
      const r = await fetch("/api/delete-account", { method: "POST" });
      if (!r.ok) throw new Error(r.status);
      await logout(true); toast("Your account is deleted");
    } catch { toast("Your account wasn’t deleted. Log in again and retry."); }
  }
  const settings = () => (user ? `<section class="account"><h2>Your account</h2><p class="lo-sensitive">Logged in with ${esc(user.email)}.</p><div class="row" id="accountrow">${btn("Log out", "logout", "", "small")}${btn("Delete my account", "askdelete", "", "small quiet")}</div></section>` : "");

  // Why something didn't load, and the button that helps. "back" is the page to return to after logging in: studio or brands.
  const trouble = (e, again, back = "") => (e.status === 401
    ? `<p>Your login ran out. Log in again to carry on.</p>${btn("Log in again", "relogin", back, "small")}`
    : `<p>${esc(e.status ? e.message : "Check your connection and try again.")}</p>${btn("Try again", again, "", "small")}`);
  async function relogin(back) { if (back) STUDIO.plan(back); await logout(true); setTimeout(() => show("login"), 50); }

  document.addEventListener("input", (e) => { if (e.target.closest("#entryform")) { showError(e.target, ""); if (e.target.id === "dob") parentMode(); } });
  document.addEventListener("submit", (e) => { if (e.target.id === "entryform") { e.preventDefault(); send(e.target); } });

  return {
    start, settings, trouble, user: () => user, ready: () => { if (!ready) { ready = true; resume(); } },
    actions: {
      entry: show, entryback() { render(); }, logout: () => logout(), relogin, delete: remove,
      askdelete() { $("#accountrow").innerHTML = `<p>This removes your account, style answers, totes, questions and game progress for good, and ends any membership right away.${STUDIO.approved() ? " Your creator page, answers waiting to be read and chat messages go too." : ""}${BRANDS.approved() ? " Your brand, its products and its deals go too." : ""}${STUDIO.approved() || BRANDS.approved() ? " So do your messages with brands or creators." : ""}</p>${btn("Yes, delete it", "delete", "", "small")}${btn("Keep it", "keepaccount", "", "small quiet")}`; $("#accountrow button").focus(); },
      keepaccount() { render(); },
    },
  };
})();
