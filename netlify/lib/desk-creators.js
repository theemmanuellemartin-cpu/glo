// The creators part of /desk: applications to decide, who's in, and the group chat.
import { and, desc, eq, inArray } from "drizzle-orm";
import { db } from "../../db/index.js";
import { creators, messages } from "../../db/schema.js";
import { hasCode, proof } from "./creators.js";
import { PLATFORMS } from "./profiles.js";

export const esc = (s) => String(s).replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);
export const day = (d) => d.toLocaleDateString("en-US", { month: "short", day: "numeric", timeZone: "UTC" });
const many = (n) => n.toLocaleString("en-US");
export const list = (title, items) => (items.length ? `<h4>${title}</h4><ul class="notes">${items.map((x) => `<li>${x}</li>`).join("")}</ul>` : "");
export const link = (url, text) => `<a href="${esc(url)}" target="_blank" rel="noopener noreferrer nofollow">${esc(text)}</a>`;
const FROM = { approve: ["waiting", "declined"], decline: ["waiting"], remove: ["approved"], letback: ["removed"] };
export const CREATOR_NOTES = { approve: "They’re in. They’ll see it next time they open glo.", decline: "Application turned down.", remove: "They’re no longer a creator. Their page is hidden.", letback: "They’re a creator again.", removemessage: "Message deleted.", keepmessage: "Report cleared." };

// Returns the name of a note to show, or null when the action isn't one of these.
export async function creatorAction(action, id) {
  if (action === "removemessage") { await db.delete(messages).where(eq(messages.id, id)); return action; }
  if (action === "keepmessage") { await db.update(messages).set({ reports: [] }).where(eq(messages.id, id)); return action; }
  if (!Object.hasOwn(FROM, action)) return null;
  const status = { approve: "approved", decline: "declined", remove: "removed", letback: "approved" }[action];
  const done = await db.update(creators).set({ status, decidedBy: "team", decidedAt: new Date(), ...(status === "removed" ? { live: false } : {}) }).where(and(eq(creators.id, id), inArray(creators.status, FROM[action]))).returning({ id: creators.id });
  return done.length ? action : "";
}

const profileLine = (f, code) => `${link(PLATFORMS[f.platform].url(f.handle), `${PLATFORMS[f.platform].name} @${f.handle}`)}: ${f.problem ? { login: "needs a login, so glo couldn’t read it", missing: "no such account", private: "private", unreadable: "the page didn’t load" }[f.problem] : `${f.followers === null || f.followers === undefined ? "follower count hidden" : `${many(f.followers)} followers`}, ${hasCode(f, code) ? "code found, so it’s theirs" : "code not found"}`}`;
export const sources = (r) => (r.sources.length ? `<details><summary>Where it looked (${r.sources.length})</summary><ul class="notes">${r.sources.map((s) => `<li>${link(s, s.replace(/^https?:\/\/(www\.)?/, "").slice(0, 70))}</li>`).join("")}</ul></details>` : "");
function report(r) {
  if (!r) return "";
  const word = { yes: "Yes", no: "No", unsure: "Not sure" };
  return `<h4>What the agent found</h4><p>${esc(r.summary)}</p><dl class="facts"><div><dt>Big influencer</dt><dd>${word[r.influencer]}</dd></div><div><dt>Real followers</dt><dd>${word[r.followersReal]}</dd></div><div><dt>Suits teens</dt><dd>${word[r.teenSafe]}</dd></div><div><dt>How sure</dt><dd>${{ high: "Very", medium: "Fairly", low: "Not very" }[r.confidence]}</dd></div></dl>
    ${list("Audience", r.audience.map((a) => `${esc(a.platform)} @${esc(a.handle)}: ${a.followers ? many(a.followers) : "not found"}`))}${list("Reasons to say yes", r.strengths.map(esc))}${list("Things to know", r.concerns.map((c) => `${c.serious ? "<b>Look at this:</b> " : ""}${esc(c.note)}`))}
    ${sources(r)}<p class="fine">Written by AI. It can be wrong, so check anything important.</p>`;
}
export const buttons = (id, ...b) => `<form method="post"><input type="hidden" name="id" value="${id}"><div class="row">${b.map(([act, label, quiet]) => `<button class="btn small ${quiet ? "quiet" : ""}" name="do" value="${act}">${label}</button>`).join("")}</div></form>`;
const about = (c) => `<p class="said">“${esc(c.about)}”</p><h4>Their profiles</h4><ul class="notes">${(c.found.length ? c.found : c.profiles.map((p) => ({ ...p, problem: "unreadable" }))).map((f) => `<li>${profileLine(f, c.code)}</li>`).join("")}</ul>`;
const waiting = (c) => `<li><h3>${esc(c.name)}</h3><p class="fine">Applied ${day(c.createdAt)}. Their code is ${esc(c.code)}.</p>${list("Why it needs you", c.reasons.map(esc))}${about(c)}${report(c.report)}${buttons(c.id, ["approve", `Let ${esc(c.name)} in`], ["decline", "Turn down", true])}</li>`;
const member = (c) => { const p = proof(c); return `<li><h3>${esc(c.name)}</h3><p>${link(p.url, `${p.platform} @${p.handle}`)}${p.followers ? `, ${many(p.followers)} followers when checked` : ""}</p><p class="fine">Let in by ${c.decidedBy === "agent" ? "the agent" : "your team"} on ${day(c.decidedAt)}. ${c.live ? `<a href="/#profile/${c.id}">See their page</a>` : "Their page isn’t showing yet."}</p><details><summary>Application and report</summary>${about(c)}${report(c.report)}</details>${buttons(c.id, ["remove", "Remove as a creator", true])}</li>`; };

export async function creatorSections() {
  const all = await db.select().from(creators).orderBy(desc(creators.createdAt)), of = (s) => all.filter((c) => c.status === s), open = of("waiting"), past = [...of("declined"), ...of("removed")];
  const chat = await db.select({ id: messages.id, body: messages.body, at: messages.createdAt, reports: messages.reports, name: creators.name }).from(messages).leftJoin(creators, eq(creators.userId, messages.userId)).orderBy(desc(messages.createdAt)).limit(200);
  const said = (m) => `<li><p class="fine">${esc(m.name || "Someone who left")}, ${day(m.at)}${m.reports.length ? `. <b>Reported ${m.reports.length === 1 ? "once" : `${m.reports.length} times`}</b>` : ""}</p><p class="said">${esc(m.body)}</p>${buttons(m.id, ["removemessage", "Delete message", true], ...(m.reports.length ? [["keepmessage", "It’s fine", true]] : []))}</li>`;
  const reported = chat.filter((m) => m.reports.length), quiet = chat.filter((m) => !m.reports.length);
  return `<section><h2>Creator applications (${open.length})</h2><p>The agent lets in clear yeses by itself. These need you.</p>${open.length ? `<ul>${open.map(waiting).join("")}</ul>` : "<p>None right now.</p>"}</section>
    ${reported.length ? `<section><h2>Reported chat messages (${reported.length})</h2><ul>${reported.map(said).join("")}</ul></section>` : ""}
    <section><h2>Creators (${of("approved").length})</h2>${of("approved").length ? `<ul>${of("approved").map(member).join("")}</ul>` : "<p>Nobody yet.</p>"}
    ${past.length ? `<details><summary>Turned down or removed (${past.length})</summary><ul>${past.map((c) => `<li><h3>${esc(c.name)}</h3><p class="fine">${c.status === "removed" ? "Removed" : "Turned down"} ${day(c.decidedAt)}.</p>${about(c)}${report(c.report)}${buttons(c.id, c.status === "removed" ? ["letback", "Let them back in", true] : ["approve", "Let them in after all", true])}</li>`).join("")}</ul></details>` : ""}
    ${quiet.length ? `<details><summary>Creators’ chat (latest ${quiet.length})</summary><ul>${quiet.map(said).join("")}</ul></details>` : ""}</section>`;
}
export const creatorNames = async () => new Map((await db.select({ id: creators.id, name: creators.name, status: creators.status }).from(creators)).map((c) => [c.id, c]));
