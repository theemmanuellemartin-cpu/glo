// Everything a brand does: applying, its details, its products and its deals. Messages are in talks.mjs.
import { and, count, desc, eq, inArray } from "drizzle-orm";
import { db } from "../../db/index.js";
import { brandProducts, brands, creators, dealApplications, deals } from "../../db/schema.js";
import { brandFor, cleanBrandPage, cleanProduct, emailProves, forCreators, isAdult, MAX_DEALS, MAX_PRODUCTS, needsCheck, plainName, PRODUCT_CHECKS_A_DAY, spent, STUCK, unread } from "../lib/brands.js";
import { cleanPage, contactIn, line, lines, newCode, NO_CONTACT, proof, recent, TRIES_A_DAY, WAIT_DAYS } from "../lib/creators.js";
import { fail, forUser, ok } from "../lib/member.js";
import { cleanSite } from "../lib/sites.js";

const UUID = /^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$/, KINDS_OF_DEAL = ["paid", "gifted", "ambassador"];
const again = (row) => new Date((row.decidedAt || row.createdAt).getTime() + WAIT_DAYS * 86400_000);
const ADULT = "Brand accounts are for people who are 18 or older.";

// What a brand sees about itself. The agent's report is only for the team.
async function mine(user, row) {
  const base = { oldEnough: isAdult(user), status: row?.status || "none" }; if (!row) return base;
  if (row.status === "approved") {
    const products = await db.select({ status: brandProducts.status, live: brandProducts.live }).from(brandProducts).where(eq(brandProducts.userId, user.id));
    const [{ open }] = await db.select({ open: count() }).from(deals).where(and(eq(deals.userId, user.id), eq(deals.open, true)));
    const [{ asking }] = await db.select({ asking: count() }).from(dealApplications).innerJoin(deals, and(eq(deals.id, dealApplications.dealId), eq(deals.userId, user.id))).innerJoin(creators, and(eq(creators.userId, dealApplications.creatorUserId), eq(creators.status, "approved"))).where(eq(dealApplications.status, "sent"));
    return { ...base, ...forCreators(row), page: cleanBrandPage(row.page), selling: products.filter((p) => p.live).length, fix: products.filter((p) => p.status === "fix").length, open, asking, letters: await unread(user.id, "brand") };
  }
  return { ...base, application: { name: row.name, site: row.site, about: row.about }, ...(row.status === "removed" ? {} : { code: row.code, emailProves: emailProves(user, row.site) }),
    ...(row.status === "declined" ? { again: again(row) } : {}), tries: Math.max(0, TRIES_A_DAY - recent(row.checks).length), notFound: row.status === "draft" && Boolean(row.found) };
}

async function apply(user, row, body) {
  if (!isAdult(user)) return fail(403, ADULT);
  if (row && !["draft", "waiting", "declined"].includes(row.status)) return fail(400, "You can’t change your application right now.");
  if (row?.status === "declined" && again(row) > new Date()) return fail(400, "You can’t apply again yet.");
  const name = plainName(body.name, 40), site = cleanSite(line(body.site, 300)), about = lines(body.about, 600);
  if (name.length < 2) return fail(400, "Add your brand’s name.");
  if (!site) return fail(400, "Add your brand’s own website, like yourbrand.com. Shops on sites like Etsy or Instagram can’t be used here.");
  if (about.length < 20) return fail(400, "Tell us a little more about what you sell.");
  const values = { status: "draft", name, site, about, found: null, report: null, reasons: [], decidedBy: null, decidedAt: null, ticket: null };
  const [saved] = await db.insert(brands).values({ ...values, userId: user.id, code: newCode() }).onConflictDoUpdate({ target: brands.userId, set: values, setWhere: inArray(brands.status, ["draft", "waiting", "declined"]) }).returning();
  return ok(await mine(user, saved || (await brandFor(user.id))));
}

// Starts brand-check.mjs with a one-time ticket. "confirmed" says whether the person's email is at the brand's website.
const start = (req, body) => fetch(new URL("/api/brand-check", req.url), { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(body), signal: AbortSignal.timeout(15_000) }).then((r) => r.ok || Promise.reject(new Error(r.status))).then(() => true, (error) => { console.error("The check didn’t start:", error.message); return false; });
async function startCheck(req, user, row) {
  if (!isAdult(user)) return fail(403, ADULT);
  if (!row || row.status !== "draft") return fail(400, "There’s nothing to check right now.");
  if (recent(row.checks).length >= TRIES_A_DAY) return fail(429, "That’s all the checks for today. Try again tomorrow.");
  const ticket = crypto.randomUUID();
  const [saved] = await db.update(brands).set({ status: "checking", ticket, checks: [...recent(row.checks), { at: new Date().toISOString(), email: emailProves(user, row.site) }] }).where(and(eq(brands.userId, user.id), eq(brands.status, "draft"))).returning();
  if (saved && !(await start(req, { ticket }))) {
    await db.update(brands).set({ status: "draft", ticket: null }).where(and(eq(brands.userId, user.id), eq(brands.ticket, ticket)));
    return fail(502, "The check didn’t start. Try again in a minute.");
  }
  return ok(await mine(user, await brandFor(user.id)));
}

/* ---------- Products ---------- */
async function productList(userId) {
  const rows = await db.select().from(brandProducts).where(eq(brandProducts.userId, userId)).orderBy(brandProducts.createdAt);
  for (const r of rows) if (r.status === "checking" && Date.now() - r.sentAt > 16 * 60_000) { r.status = "waiting"; await db.update(brandProducts).set({ status: "waiting", ticket: null, reasons: [STUCK] }).where(and(eq(brandProducts.id, r.id), eq(brandProducts.status, "checking"))); }
  return rows.map((r) => ({ id: r.id, ...r.draft, status: r.status, showing: Boolean(r.live), fix: r.status === "fix" ? r.reasons.join(" ") : "" }));
}
async function saveProduct(req, user, row, body) {
  const { product, problem } = cleanProduct(body); if (problem) return fail(400, problem);
  const [old] = body.id ? await db.select().from(brandProducts).where(and(eq(brandProducts.id, String(body.id)), eq(brandProducts.userId, user.id))) : [];
  if (body.id && !old) return fail(404, "That product is gone.");
  if (old?.status === "stopped") return fail(400, "The glo team took this one down, so it can’t be changed.");
  if (!old) { const [{ n }] = await db.select({ n: count() }).from(brandProducts).where(eq(brandProducts.userId, user.id)); if (n >= MAX_PRODUCTS) return fail(400, `You can have up to ${MAX_PRODUCTS} products.`); }
  if (old && !needsCheck(product, old.live)) { await db.update(brandProducts).set({ draft: product, live: product, status: "live", reasons: [], ticket: null }).where(eq(brandProducts.id, old.id)); return ok(await productList(user.id)); }
  if (spent(row) >= PRODUCT_CHECKS_A_DAY) return fail(429, `The agent can check ${PRODUCT_CHECKS_A_DAY} products a day for each brand. Try again tomorrow.`);
  const ticket = crypto.randomUUID(), values = { draft: product, status: "checking", ticket, reasons: [], report: null, sentAt: new Date() };
  await db.update(brands).set({ productChecks: [...recent(row.productChecks), { at: new Date().toISOString() }] }).where(eq(brands.userId, user.id));
  // A changed product keeps its old version in the shop until the new one passes.
  if (old) await db.update(brandProducts).set(values).where(eq(brandProducts.id, old.id)); else await db.insert(brandProducts).values({ ...values, id: `b-${crypto.randomUUID()}`, userId: user.id });
  if (!(await start(req, { product: ticket }))) await db.update(brandProducts).set({ status: "fix", ticket: null, reasons: ["The check didn’t start. Save it again in a minute."] }).where(eq(brandProducts.ticket, ticket));
  return ok(await productList(user.id));
}

/* ---------- Deals ---------- */
async function dealList(userId) {
  const list = await db.select().from(deals).where(eq(deals.userId, userId)).orderBy(desc(deals.createdAt)); if (!list.length) return [];
  const people = await db.select({ id: dealApplications.id, dealId: dealApplications.dealId, note: dealApplications.note, status: dealApplications.status, at: dealApplications.createdAt, who: creators }).from(dealApplications)
    .innerJoin(creators, and(eq(creators.userId, dealApplications.creatorUserId), eq(creators.status, "approved"))).where(inArray(dealApplications.dealId, list.map((d) => d.id))).orderBy(desc(dealApplications.createdAt));
  return list.map((d) => ({ id: d.id, kind: d.kind, title: d.title, body: d.body, pay: d.pay, open: d.open, people: people.filter((p) => p.dealId === d.id).map(({ who, dealId, ...p }) => ({ ...p, creator: who.id, name: who.name, look: cleanPage(who.page).look, proof: proof(who), live: who.live })) }));
}
async function saveDeal(user, body) {
  const kind = KINDS_OF_DEAL.includes(body.kind) ? body.kind : null, title = line(body.title, 60), text = lines(body.body, 800), pay = line(body.pay, 100), open = body.open !== false;
  if (!kind) return fail(400, "Choose what kind of deal it is.");
  if (title.length < 3) return fail(400, "Give the deal a name.");
  if (text.length < 20) return fail(400, "Say a little more about what the creator would do.");
  if (pay.length < 2) return fail(400, "Say what the creator gets.");
  if ([title, text, pay].some(contactIn)) return fail(400, NO_CONTACT);
  if (body.id) {
    const done = UUID.test(body.id) ? await db.update(deals).set({ kind, title, body: text, pay, open }).where(and(eq(deals.id, body.id), eq(deals.userId, user.id))).returning({ id: deals.id }) : [];
    return done.length ? ok(await dealList(user.id)) : fail(404, "That deal is gone.");
  }
  const [{ n }] = await db.select({ n: count() }).from(deals).where(eq(deals.userId, user.id)); if (n >= MAX_DEALS) return fail(400, `You can have up to ${MAX_DEALS} deals. Delete one you’ve finished with.`);
  await db.insert(deals).values({ userId: user.id, kind, title, body: text, pay, open }); return ok(await dealList(user.id));
}
async function dropDeal(user, id) {
  const [d] = UUID.test(id) ? await db.select().from(deals).where(and(eq(deals.id, id), eq(deals.userId, user.id))) : []; if (!d) return ok(await dealList(user.id));
  const [on] = await db.select({ id: dealApplications.id }).from(dealApplications).where(and(eq(dealApplications.dealId, id), inArray(dealApplications.status, ["accepted", "ended"]))).limit(1);
  if (on) return fail(400, "You worked with a creator on this one, so it stays on record. Close it instead.");
  await db.delete(dealApplications).where(eq(dealApplications.dealId, id)); await db.delete(deals).where(eq(deals.id, id)); return ok(await dealList(user.id));
}
async function answer(user, body) {
  const move = { accept: ["sent", "accepted"], decline: ["sent", "declined"], end: ["accepted", "ended"] }[Object.hasOwn({ accept: 1, decline: 1, end: 1 }, String(body.say)) ? body.say : ""]; if (!move || !UUID.test(body.id)) return fail(400, "Not found.");
  const own = (await db.select({ id: deals.id }).from(deals).where(eq(deals.userId, user.id))).map((d) => d.id);
  const done = own.length ? await db.update(dealApplications).set({ status: move[1], decidedAt: new Date() }).where(and(eq(dealApplications.id, body.id), eq(dealApplications.status, move[0]), inArray(dealApplications.dealId, own))).returning({ id: dealApplications.id }) : [];
  return done.length ? ok(await dealList(user.id)) : fail(400, "That application has changed. Refresh the page.");
}

export default forUser(async (req, user) => {
  const url = new URL(req.url), what = url.pathname.split("/")[3] || "", id = url.searchParams.get("id") || "", row = await brandFor(user.id);
  const body = ["PUT", "POST"].includes(req.method) ? (await req.json().catch(() => null)) || {} : {};
  if (!what && req.method === "GET") return ok(await mine(user, row));
  if (!what && req.method === "PUT") return apply(user, row, body);
  if (what === "check" && req.method === "POST") return startCheck(req, user, row);

  // Everything below is only for approved brands.
  if (row?.status !== "approved") return fail(403, "That’s only for approved brands.");
  if (what === "page" && req.method === "PUT") {
    const page = cleanBrandPage(body); if (contactIn(page.bio)) return fail(400, NO_CONTACT);
    const [saved] = await db.update(brands).set({ page }).where(and(eq(brands.userId, user.id), eq(brands.status, "approved"))).returning();
    return saved ? ok(await mine(user, saved)) : fail(403, "That’s only for approved brands.");
  }
  if (what === "products") {
    if (req.method === "GET") return ok(await productList(user.id));
    if (req.method === "PUT") return saveProduct(req, user, row, body);
    if (req.method === "DELETE") { await db.delete(brandProducts).where(and(eq(brandProducts.id, id), eq(brandProducts.userId, user.id))); return ok(await productList(user.id)); }
  }
  if (what === "deals") {
    if (req.method === "GET") return ok(await dealList(user.id));
    if (req.method === "PUT") return saveDeal(user, body);
    if (req.method === "DELETE") return dropDeal(user, id);
  }
  if (what === "answer" && req.method === "POST") return answer(user, body);
  return fail(404, "Not found.");
});

export const config = { path: ["/api/brand", "/api/brand/check", "/api/brand/page", "/api/brand/products", "/api/brand/deals", "/api/brand/answer"], method: ["GET", "PUT", "POST", "DELETE"] };
