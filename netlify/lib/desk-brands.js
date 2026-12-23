// The brands part of /desk: applications, products, deals and the messages between brands and creators.
import { and, desc, eq, inArray, isNotNull } from "drizzle-orm";
import { db } from "../../db/index.js";
import { brandProducts, brands, creators, dealApplications, deals, letters, talks } from "../../db/schema.js";
import { buttons, day, esc, link, list, sources } from "./desk-creators.js";

const BRAND = { approvebrand: [["waiting", "declined"], "approved"], declinebrand: [["waiting"], "declined"], removebrand: [["approved"], "removed"], returnbrand: [["removed"], "approved"] };
export const BRAND_NOTES = { approvebrand: "The brand is in.", declinebrand: "Brand turned down.", removebrand: "The brand is out. Its products, deals and messages are hidden.", returnbrand: "The brand is back.", passproduct: "Shoppers can see it now.", stopproduct: "Product taken down.", dropdeal: "Deal deleted.", keepdeal: "Report cleared.", dropletter: "Message deleted.", keepletter: "Report cleared." };

// "id" is a uuid. Product ids are the same with "b-" in front.
export async function brandAction(action, id) {
  if (Object.hasOwn(BRAND, action)) {
    const [from, status] = BRAND[action];
    return (await db.update(brands).set({ status, decidedBy: "team", decidedAt: new Date() }).where(and(eq(brands.id, id), inArray(brands.status, from))).returning({ id: brands.id })).length ? action : "";
  }
  if (action === "passproduct") {
    const [p] = await db.select().from(brandProducts).where(and(eq(brandProducts.id, `b-${id}`), inArray(brandProducts.status, ["waiting", "stopped", "fix"]))); if (!p) return "";
    await db.update(brandProducts).set({ status: "live", live: p.draft, reasons: [], ticket: null }).where(eq(brandProducts.id, p.id)); return action;
  }
  if (action === "stopproduct") { await db.update(brandProducts).set({ status: "stopped", live: null, ticket: null }).where(eq(brandProducts.id, `b-${id}`)); return action; }
  if (action === "dropdeal") { await db.delete(dealApplications).where(eq(dealApplications.dealId, id)); await db.delete(deals).where(eq(deals.id, id)); return action; }
  if (action === "keepdeal") { await db.update(deals).set({ reports: [] }).where(eq(deals.id, id)); return action; }
  if (action === "dropletter") { await db.delete(letters).where(eq(letters.id, id)); return action; }
  if (action === "keepletter") { await db.update(letters).set({ reported: false }).where(eq(letters.id, id)); return action; }
  return null;
}

const word = { yes: "Yes", no: "No", unsure: "Not sure" }, sure = { high: "Very", medium: "Fairly", low: "Not very" };
const report = (r, facts) => (r ? `<h4>What the agent found</h4><p>${esc(r.summary)}</p><dl class="facts">${[...facts.map(([l, k]) => [l, word[r[k]]]), ["How sure", sure[r.confidence]]].map(([l, v]) => `<div><dt>${l}</dt><dd>${v}</dd></div>`).join("")}</dl>${list("Reasons to say yes", r.strengths.map(esc))}${list("Things to know", r.concerns.map((c) => `${c.serious ? "<b>Look at this:</b> " : ""}${esc(c.note)}`))}${sources(r)}<p class="fine">Written by AI. It can be wrong, so check anything important.</p>` : "");
const brandReport = (r) => report(r, [["Real brand", "real"], ["Its own website", "official"], ["Suits glo", "fits"], ["Suits teens", "teenSafe"]]), productReport = (r) => report(r, [["Matches the link", "matches"], ["Theirs", "own"], ["Honest", "honest"], ["Suits teens", "teenSafe"]]);
const about = (b) => `<p>${link(`https://${b.site}`, b.site)}: ${b.found?.byEmail ? "their email is at this website, so it’s theirs" : b.found?.hasCode ? "code found, so it’s theirs" : b.found?.problem ? "the page didn’t load, so ownership isn’t confirmed" : "code not found"}</p><p class="said">“${esc(b.about)}”</p>`;
const uid = (p) => p.id.slice(2);

export async function brandSections() {
  const all = await db.select().from(brands).orderBy(desc(brands.createdAt)), of = (s) => all.filter((b) => b.status === s), name = new Map(all.map((b) => [b.userId, b.name])), open = of("waiting"), past = [...of("declined"), ...of("removed")];
  const products = await db.select().from(brandProducts).orderBy(desc(brandProducts.sentAt)), check = products.filter((p) => p.status === "waiting"), offers = await db.select().from(deals).orderBy(desc(deals.createdAt));
  const base = () => db.select({ id: letters.id, side: letters.side, body: letters.body, at: letters.createdAt, reported: letters.reported, brand: brands.name, creator: creators.name, talk: letters.talkId }).from(letters).innerJoin(talks, eq(talks.id, letters.talkId)).leftJoin(brands, eq(brands.userId, talks.brandUserId)).leftJoin(creators, eq(creators.userId, talks.creatorUserId)).orderBy(desc(letters.createdAt));
  const bad = await base().where(eq(letters.reported, true)), latest = await base().limit(200);
  const names = (l) => { const b = esc(l.brand || "A brand that left"), c = esc(l.creator || "a creator who left"); return l.side === "brand" ? `<b>${b}</b> to ${c}` : `<b>${c}</b> to ${b}`; };
  const letter = (l) => `<li><p class="fine">${names(l)}, ${day(l.at)}${l.reported ? ". <b>Reported</b>" : ""}</p><p class="said">${esc(l.body)}</p>${buttons(l.id, ["dropletter", "Delete message", true], ...(l.reported ? [["keepletter", "It’s fine", true]] : []))}</li>`;
  const deal = (d) => `<li><h3>${esc(d.title)}</h3><p class="fine">${esc(name.get(d.userId) || "")}, ${{ paid: "paid", gifted: "gifted", ambassador: "ambassador" }[d.kind]}${d.open ? "" : ", closed"}${d.reports.length ? `. <b>Reported ${d.reports.length === 1 ? "once" : `${d.reports.length} times`}</b>` : ""}</p><p class="said">${esc(d.body)}</p><p>They get: ${esc(d.pay)}</p>${buttons(d.id, ["dropdeal", "Delete deal", true], ...(d.reports.length ? [["keepdeal", "It’s fine", true]] : []))}</li>`;
  const item = (p, ...b) => `<li><h3>${esc(p.draft.name)}</h3><p>${esc(name.get(p.userId) || "")}, $${p.draft.price.toFixed(2)}. ${link(p.draft.url, "Open the link")}</p>${p.live && p.status !== "live" ? `<p class="fine">The version that passed before is still in the shop.</p>` : ""}${list("Why it needs you", p.reasons.map(esc))}${productReport(p.report)}${buttons(uid(p), ...b)}</li>`;
  const state = { live: "", checking: "being checked", fix: "sent back to the brand", waiting: "waiting for you", stopped: "taken down" };
  const shop = (b) => { const own = products.filter((p) => p.userId === b.userId); return own.length ? `<details><summary>Products (${own.length})</summary><ul>${own.map((p) => (p.status === "stopped" || p.status === "fix" ? item(p, ["passproduct", "Put it in the shop", true]) : `<li><h3>${esc((p.live || p.draft).name)}</h3><p>${link((p.live || p.draft).url, "Open the link")}${state[p.status] ? `. It’s ${state[p.status]}.` : ""}</p>${buttons(uid(p), ["stopproduct", "Take it down", true])}</li>`)).join("")}</ul></details>` : ""; };
  const section = (title, items, text = "") => (items.length ? `<section><h2>${title} (${items.length})</h2>${text}<ul>${items.join("")}</ul></section>` : "");
  const reportedDeals = offers.filter((d) => d.reports.length), otherDeals = offers.filter((d) => !d.reports.length);
  return `<section><h2>Brand applications (${open.length})</h2><p>The agent lets in clear yeses by itself. These need you.</p>${open.length ? `<ul>${open.map((b) => `<li><h3>${esc(b.name)}</h3><p class="fine">Applied ${day(b.createdAt)}. Their code is ${esc(b.code)}.</p>${list("Why it needs you", b.reasons.map(esc))}${about(b)}${brandReport(b.report)}${buttons(b.id, ["approvebrand", `Let ${esc(b.name)} in`], ["declinebrand", "Turn down", true])}</li>`).join("")}</ul>` : "<p>None right now.</p>"}</section>
    ${section("Brand products to check", check.map((p) => item(p, ["passproduct", "Put it in the shop"], ["stopproduct", "Turn down", true])), "<p>The agent wasn’t sure about these.</p>")}
    ${section("Reported brand messages", bad.map(letter))}${section("Reported deals", reportedDeals.map(deal))}
    <section><h2>Brands (${of("approved").length})</h2>${of("approved").length ? `<ul>${of("approved").map((b) => `<li><h3>${esc(b.name)}</h3><p>${link(`https://${b.site}`, b.site)}</p><p class="fine">Let in by ${b.decidedBy === "agent" ? "the agent" : "your team"} on ${day(b.decidedAt)}.</p>${shop(b)}<details><summary>Application and report</summary>${about(b)}${brandReport(b.report)}</details>${buttons(b.id, ["removebrand", "Remove this brand", true])}</li>`).join("")}</ul>` : "<p>Nobody yet.</p>"}
    ${past.length ? `<details><summary>Turned down or removed (${past.length})</summary><ul>${past.map((b) => `<li><h3>${esc(b.name)}</h3><p class="fine">${b.status === "removed" ? "Removed" : "Turned down"} ${day(b.decidedAt)}.</p>${about(b)}${brandReport(b.report)}${buttons(b.id, b.status === "removed" ? ["returnbrand", "Let them back in", true] : ["approvebrand", "Let them in after all", true])}</li>`).join("")}</ul></details>` : ""}
    ${otherDeals.length ? `<details><summary>Brand deals (${otherDeals.length})</summary><ul>${otherDeals.map(deal).join("")}</ul></details>` : ""}
    ${latest.length ? `<details><summary>Messages between brands and creators (latest ${latest.length})</summary><ul>${latest.map(letter).join("")}</ul></details>` : ""}</section>`;
}
// Products in the shop, in the same shape as the ones in data.js, for the links that earn a cut.
export const shopProducts = async () => (await db.select({ id: brandProducts.id, live: brandProducts.live, brand: brands.name }).from(brandProducts).innerJoin(brands, eq(brands.userId, brandProducts.userId)).where(and(isNotNull(brandProducts.live), eq(brands.status, "approved")))).map((r) => ({ id: r.id, brand: r.brand, ...r.live }));
