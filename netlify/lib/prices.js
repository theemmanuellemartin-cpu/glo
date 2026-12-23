// Finds today's prices. Some stores publish the price in their page for search engines; those have "check: true" in data.js.
// The rest can be typed in at /desk.
import { eq } from "drizzle-orm";
import { db } from "../../db/index.js";
import { prices } from "../../db/schema.js";
import { PRODUCTS } from "./shop.js";

export async function savePrice(product, price, source) {
  const now = new Date(), [old] = await db.select().from(prices).where(eq(prices.productId, product.id));
  const changedAt = old && old.price === price ? old.changedAt : now;
  await db.insert(prices).values({ productId: product.id, price, source, changedAt, checkedAt: now })
    .onConflictDoUpdate({ target: prices.productId, set: { price, source, changedAt, checkedAt: now } });
}
export function priceIn(html, usual) {
  for (const [, json] of html.matchAll(/<script[^>]*application\/ld\+json[^>]*>([\s\S]*?)<\/script>/gi)) {
    const currency = json.match(/"priceCurrency"\s*:\s*"([A-Z]{3})"/)?.[1];
    const price = Number(json.match(/"(?:price|lowPrice)"\s*:\s*"?(\d+(?:\.\d+)?)/)?.[1]);
    // A price far from the usual one is probably another size or currency, so it's skipped.
    if (price && (!currency || currency === "USD") && price >= usual * 0.35 && price <= usual * 1.6) return price;
  }
  return null;
}
const readable = () => PRODUCTS.filter((p) => p.check);
// A few products each hour, so every product is checked once a day.
export const dueAt = (hour) => readable().filter((_, i) => i % 24 === hour);
// The ones that haven't been checked for the longest.
export async function oldest(count) {
  const seen = new Map((await db.select().from(prices)).map((r) => [r.productId, r.checkedAt.getTime()]));
  return readable().sort((a, b) => (seen.get(a.id) || 0) - (seen.get(b.id) || 0)).slice(0, count);
}
// One page at a time. Many of these stores share one shop system, which blocks visitors that ask for dozens of pages at once.
export async function checkPrices(products) {
  const missed = [];
  for (const p of products) try {
    const page = await fetch(p.url, { headers: { "user-agent": "Mozilla/5.0 (compatible; price-check/1.0)", accept: "text/html" }, signal: AbortSignal.timeout(5000) });
    const price = page.ok ? priceIn(await page.text(), p.price) : null;
    if (!price) throw new Error(`${p.id}: no price found (${page.status})`);
    await savePrice(p, price, "store");
  } catch (e) { missed.push(e.message.startsWith(p.id) ? e.message : `${p.id}: ${e.message}`); }
  if (missed.length) console.warn("Prices not found:", missed.join("; "));
  return { found: products.length - missed.length, missed };
}
