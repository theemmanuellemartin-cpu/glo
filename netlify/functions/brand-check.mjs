// Checks a brand's application, or one product, in the background. brand.mjs starts it with a one-time ticket, so nobody else can.
import { and, eq } from "drizzle-orm";
import { db } from "../../db/index.js";
import { brandProducts, brands } from "../../db/schema.js";
import { inspectProduct, investigateBrand } from "../lib/agent.js";
import { approvedBrands, decideBrand, decideProduct, PRODUCT_CHECKS_A_DAY_IN_ALL, spent, STUCK } from "../lib/brands.js";
import { recent, RESEARCH_A_DAY, RESEARCH_A_DAY_IN_ALL } from "../lib/creators.js";
import { tellTeam } from "../lib/notify.js";
import { readPage, readSite } from "../lib/sites.js";

const UUID = /^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$/;
const quiet = (error) => { console.error("The agent failed:", error.message); return null; };

async function checkBrand(row, finish) {
  const found = await readSite(row.site, row.code), confirmed = found.hasCode || row.checks.at(-1)?.email === true;
  const kept = { hasCode: found.hasCode, byEmail: row.checks.at(-1)?.email === true, title: found.title || "", problem: found.problem || null };
  // The website could be read and nothing shows it's theirs: ask them to add the code, before spending any AI credits.
  if (!confirmed && !found.problem) return finish({ status: "draft", found: kept, report: null, reasons: [] });
  const everyone = await db.select({ checks: brands.checks }).from(brands), today = (list) => recent(list).filter((c) => c.ai).length;
  if (today(row.checks) >= RESEARCH_A_DAY || everyone.reduce((n, r) => n + today(r.checks), 0) >= RESEARCH_A_DAY_IN_ALL) return finish({ status: "waiting", found: kept, report: null, reasons: ["Today’s limit for agent research was reached."] });
  await db.update(brands).set({ checks: row.checks.map((c, i) => (i === row.checks.length - 1 ? { ...c, ai: true } : c)) }).where(eq(brands.userId, row.userId));
  const report = await investigateBrand(row, found, confirmed).catch(quiet), taken = (await approvedBrands()).some((b) => b.userId !== row.userId && b.site === row.site);
  const reasons = decideBrand({ found, confirmed, report, taken, site: row.site });
  return finish(reasons.length ? { status: "waiting", found: kept, report, reasons } : { status: "approved", found: kept, report, reasons, decidedBy: "agent", decidedAt: new Date() });
}

async function checkProduct(row, finish) {
  const [brand] = await db.select().from(brands).where(and(eq(brands.userId, row.userId), eq(brands.status, "approved"))); if (!brand) return finish({ status: "waiting", reasons: ["This brand isn’t approved right now."] });
  const all = await db.select({ productChecks: brands.productChecks }).from(brands);
  if (all.reduce((n, b) => n + spent(b), 0) > PRODUCT_CHECKS_A_DAY_IN_ALL) return finish({ status: "waiting", reasons: ["Today’s limit for agent checks was reached."] });
  const product = row.draft, report = await inspectProduct(brand, { ...product, kindName: globalThis.GLO.KINDS[product.kind].name }, await readPage(product.url)).catch(quiet);
  const { status, reasons } = decideProduct({ product, brand, report });
  // Something clearly wrong with a change leaves the version that already passed in the shop.
  return finish({ status, reasons, report, ...(status === "live" ? { live: product } : {}) });
}

export default async (req) => {
  const body = await req.json().catch(() => ({})), ticket = String(body.product || body.ticket); if (!UUID.test(ticket)) return;
  const [table, check] = body.product ? [brandProducts, checkProduct] : [brands, checkBrand], key = body.product ? "id" : "userId";
  const next = crypto.randomUUID(); // the ticket is swapped, so it works once and a newer change isn't overwritten by an older check
  const [row] = await db.update(table).set({ ticket: next }).where(and(eq(table.ticket, ticket), eq(table.status, "checking"))).returning(); if (!row) return;
  const finish = async (values) => (await db.update(table).set({ ...values, ticket: null }).where(and(eq(table[key], row[key]), eq(table.ticket, next), eq(table.status, "checking"))).returning())[0];
  const done = await check(row, finish).catch((error) => { console.error("The check failed:", error.message); return finish({ status: "waiting", reasons: [STUCK] }); });
  if (done?.status === "waiting") await tellTeam(req, "brand-review", body.product ? "A brand’s product needs your decision" : "A brand application needs your decision");
};

export const config = { path: "/api/brand-check", method: "POST", background: true };
