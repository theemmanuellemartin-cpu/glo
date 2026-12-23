// The rules for brands: who gets in, what they can add, and who can write to whom.
import { and, eq, gt, inArray, isNull, ne, or } from "drizzle-orm";
import { db } from "../../db/index.js";
import { brandProducts, brands, creators, dealApplications, deals, letters, talks } from "../../db/schema.js";
import { line, recent } from "./creators.js";
import { bare, cleanLink, within } from "./sites.js";
import { PRODUCTS } from "./shop.js";

const { VIBES, CATS, KINDS } = globalThis.GLO;
export const MAX_PRODUCTS = 40, MAX_DEALS = 15;
export const PRODUCT_CHECKS_A_DAY = 15, PRODUCT_CHECKS_A_DAY_IN_ALL = 80; // each one costs AI credits
const STUCK_AFTER = 16 * 60_000; // a background check can run for 15 minutes
export const STUCK = "The automatic check didn’t finish.";

export async function brandFor(userId) {
  const [row] = await db.select().from(brands).where(eq(brands.userId, userId)); if (!row) return null;
  if (row.status === "checking" && !(Date.now() - Date.parse(row.checks.at(-1)?.at || "") < STUCK_AFTER)) {
    const [saved] = await db.update(brands).set({ status: "waiting", ticket: null, reasons: [STUCK] }).where(and(eq(brands.userId, userId), eq(brands.status, "checking"))).returning();
    return saved || (await db.select().from(brands).where(eq(brands.userId, userId)))[0];
  }
  return row;
}
// An email address at the brand's own website shows they work there. Accounts only log in once their email is confirmed.
export const emailProves = (user, site) => { const at = String(user.email || "").split("@")[1]; return Boolean(user.confirmedAt && at && bare(at) === site); };
export const isAdult = (user) => user.userMetadata?.age_group === "18plus";
// Names are shown in many places, so characters that mean something in a web page are swapped or dropped.
export const plainName = (s, max) => line(s, max).replace(/[<>]/g, "").replace(/'/g, "’").replace(/"/g, "”").trim();

/* ---------- Deciding ---------- */
const unsure = (answer, no, maybe) => (answer === "yes" ? [] : [answer === "no" ? no : maybe]);
// Returns the reasons a person has to decide. An empty list lets the brand in.
export function decideBrand({ found, confirmed, report, taken, site }) {
  const why = [];
  if (!confirmed) why.push(found.problem ? `glo couldn’t read ${site}, so it doesn’t know if they own it.` : `Nothing shows that they own ${site}.`);
  if (taken) why.push("Another brand on glo already uses this website.");
  if (!report) return [...why, "The agent couldn’t finish its research."];
  why.push(...unsure(report.real, "The agent doesn’t think this is a real brand.", "The agent isn’t sure this is a real brand."), ...unsure(report.official, "The website may be pretending to be another brand.", "The agent isn’t sure the website is the brand’s own."),
    ...unsure(report.fits, "It doesn’t sell hair, skincare, makeup or clothes.", "The agent isn’t sure what it sells."), ...unsure(report.teenSafe, "It may not suit teens.", "The agent isn’t sure it suits teens."));
  if (report.concerns.some((c) => c.serious)) why.push("The agent listed something to look at first.");
  if (report.confidence !== "high" && !why.length) why.push("The agent wasn’t fully sure.");
  return why;
}
const STORES = new Set([...PRODUCTS.map((p) => bare(new URL(p.url).hostname)), "ulta.com", "amazon.com", "walmart.com", "nordstrom.com", "macys.com", "kohls.com", "urbanoutfitters.com", "zappos.com", "asos.com", "revolve.com", "cvs.com", "walgreens.com", "footlocker.com", "pacsun.com"]);
// live: shoppers can see it. fix: back to the brand. waiting: a person decides.
export function decideProduct({ product, brand, report }) {
  if (!report) return { status: "waiting", reasons: ["The agent couldn’t finish its check."] };
  const all = [report.matches, report.own, report.honest, report.teenSafe], reasons = [];
  if (all.includes("no")) return { status: "fix", reasons: [report.message || "The agent couldn’t match this product to its link. Check the name, price and link."] };
  if (all.includes("unsure")) reasons.push("The agent wasn’t sure about this one.");
  if (report.concerns.some((c) => c.serious)) reasons.push("The agent listed something to look at first.");
  if (report.confidence === "low" && !reasons.length) reasons.push("The agent wasn’t fully sure.");
  const host = new URL(product.url).hostname; if (!within(host, brand.site) && !STORES.has(bare(host))) reasons.push(`The link goes to ${bare(host)}, which isn’t the brand’s website or a store glo knows.`);
  return reasons.length ? { status: "waiting", reasons } : { status: "live", reasons: [] };
}
export const spent = (row) => recent(row.productChecks).length;

/* ---------- What brands write ---------- */
const COLOR = /^#[0-9a-f]{6}$/i, tags = (list, max) => (Array.isArray(list) ? [...new Set(list.map((x) => line(x, 30)).filter((x) => /^[a-zA-Z0-9' ’-]{2,30}$/.test(x)))].slice(0, max) : []);
export const cleanBrandPage = (p) => ({ bio: line(p?.bio, 160), cats: CATS.filter((c) => p?.cats?.includes?.(c)), c: COLOR.test(p?.c) ? p.c : "#e8c3b6" });
export function cleanProduct(b) {
  const name = plainName(b?.name, 60), price = Math.round(Number(b?.price) * 100) / 100, url = cleanLink(b?.url), kind = Object.hasOwn(KINDS, String(b?.kind)) ? b.kind : null;
  if (!kind) return { problem: "Choose what kind of product it is." };
  if (name.length < 2) return { problem: "Add the product’s name." };
  if (!(price >= 0.5 && price <= 2000)) return { problem: "Add the price in US dollars." };
  if (!url) return { problem: "Paste the whole link to the product, starting with https://." };
  return { product: { name, price, url: url.href, kind, c: COLOR.test(b.c) ? b.c.toLowerCase() : "#e8c3b6", vibes: VIBES.filter((v) => b.vibes?.includes?.(v)).slice(0, 2), for: tags(b.for, 6) } };
}
// Color, matching and small price changes don't need another look from the agent.
export const needsCheck = (now, live) => !live || ["name", "url", "kind"].some((k) => now[k] !== live[k]) || now.price > live.price * 1.5 || now.price < live.price * 0.5;

/* ---------- What other people see ---------- */
export const approvedBrands = () => db.select().from(brands).where(eq(brands.status, "approved"));
export const publicProducts = async () => (await db.select({ id: brandProducts.id, live: brandProducts.live, by: brands.id, brand: brands.name }).from(brandProducts).innerJoin(brands, and(eq(brands.userId, brandProducts.userId), eq(brands.status, "approved"))).orderBy(brandProducts.createdAt)).filter((r) => r.live).map(({ live, ...r }) => ({ ...r, ...live }));
export const forCreators = (row) => ({ id: row.id, name: row.name, site: row.site, ...cleanBrandPage(row.page) });
export async function openDeals(userId) {
  const list = await db.select({ id: deals.id }).from(deals).innerJoin(brands, and(eq(brands.userId, deals.userId), eq(brands.status, "approved"))).leftJoin(dealApplications, and(eq(dealApplications.dealId, deals.id), eq(dealApplications.creatorUserId, userId))).where(and(eq(deals.open, true), ne(deals.userId, userId), isNull(dealApplications.id)));
  return list.length;
}
// How many conversations have something new. Conversations with someone who left or was removed don't count.
export async function unread(userId, side) {
  const [mine, seen] = side === "brand" ? [talks.brandUserId, talks.brandSeen] : [talks.creatorUserId, talks.creatorSeen];
  return (await db.selectDistinct({ id: talks.id }).from(talks).innerJoin(brands, and(eq(brands.userId, talks.brandUserId), eq(brands.status, "approved"))).innerJoin(creators, and(eq(creators.userId, talks.creatorUserId), eq(creators.status, "approved")))
    .innerJoin(letters, and(eq(letters.talkId, talks.id), ne(letters.side, side), or(isNull(seen), gt(letters.createdAt, seen)))).where(and(eq(mine, userId), isNull(talks.blockedBy)))).length;
}
// Paid work has to be clear to shoppers, so glo adds it to a creator's page by itself.
export async function partnersOf() {
  const rows = await db.select({ creator: dealApplications.creatorUserId, status: dealApplications.status, kind: deals.kind, by: brands.id, brand: brands.name, userId: brands.userId }).from(dealApplications).innerJoin(deals, eq(deals.id, dealApplications.dealId)).innerJoin(brands, eq(brands.userId, deals.userId)).where(inArray(dealApplications.status, ["accepted", "ended"]));
  const owners = new Map((await db.select({ id: brandProducts.id, userId: brandProducts.userId }).from(brandProducts)).map((p) => [p.id, p.userId]));
  return (creatorUserId) => {
    const mine = rows.filter((r) => r.creator === creatorUserId), paidBy = new Set(mine.map((r) => r.userId)), names = new Set(mine.map((r) => r.brand.toLowerCase()));
    return {
      ambassador: [...new Set(mine.filter((r) => r.kind === "ambassador" && r.status === "accepted").map((r) => r.brand))].slice(0, 6),
      pays: (item) => paidBy.has(owners.get(item)) || names.has(PRODUCTS.find((p) => p.id === item)?.brand.toLowerCase()),
    };
  };
}

/* ---------- Leaving ---------- */
export async function forgetTalks(where) {
  const ids = (await db.select({ id: talks.id }).from(talks).where(where)).map((t) => t.id); if (!ids.length) return;
  await db.delete(letters).where(inArray(letters.talkId, ids)); await db.delete(talks).where(inArray(talks.id, ids));
}
export async function forgetPerson(userId) {
  await forgetTalks(or(eq(talks.brandUserId, userId), eq(talks.creatorUserId, userId)));
  const mine = (await db.select({ id: deals.id }).from(deals).where(eq(deals.userId, userId))).map((d) => d.id);
  if (mine.length) await db.delete(dealApplications).where(inArray(dealApplications.dealId, mine));
  await db.delete(dealApplications).where(eq(dealApplications.creatorUserId, userId));
  for (const t of [deals, brandProducts, brands]) await db.delete(t).where(eq(t.userId, userId));
}
