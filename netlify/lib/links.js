// Links that earn glo a cut. The team pastes them in at /desk, and the page uses them in place of the ordinary store link.
import { eq } from "drizzle-orm";
import { db } from "../../db/index.js";
import { storeLinks } from "../../db/schema.js";

export async function allLinks() {
  const rows = await db.select({ id: storeLinks.productId, url: storeLinks.url }).from(storeLinks);
  return Object.fromEntries(rows.map((r) => [r.id, r.url]));
}
// An ordinary store link is refused, because the page would say glo earns a cut when it doesn't.
export function linkFrom(text, product) {
  const raw = String(text ?? "").trim(); let url;
  try { url = new URL(raw); } catch { return { problem: "badlink" }; }
  if (raw.length > 2000 || url.protocol !== "https:" || url.username || url.password || !/\.[a-z]{2,}$/i.test(url.hostname)) return { problem: "badlink" };
  const usual = new URL(product.url), trim = (u) => u.hostname.replace(/^www\./, "") + u.pathname.replace(/\/$/, "");
  if (trim(url) === trim(usual) && !url.search) return { problem: "plainlink" };
  return { url: url.href };
}
export const saveLink = (product, url) => db.insert(storeLinks).values({ productId: product.id, url }).onConflictDoUpdate({ target: storeLinks.productId, set: { url, updatedAt: new Date() } });
export const removeLink = (product) => db.delete(storeLinks).where(eq(storeLinks.productId, product.id));
