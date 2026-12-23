// Brand deals, for approved creators only: seeing them, applying, and leaving.
import { and, count, desc, eq, gt, ne } from "drizzle-orm";
import { db } from "../../db/index.js";
import { brands, dealApplications, deals } from "../../db/schema.js";
import { approvedBrands, forCreators, publicProducts } from "../lib/brands.js";
import { contactIn, isCreator, lines, NO_CONTACT } from "../lib/creators.js";
import { fail, forUser, ok } from "../lib/member.js";
import { send } from "../lib/talks.js";

const UUID = /^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$/, A_DAY = 20;

async function everything(user) {
  const list = (await approvedBrands()).filter((b) => b.userId !== user.id), offers = await db.select().from(deals).where(ne(deals.userId, user.id)).orderBy(desc(deals.createdAt)), products = await publicProducts();
  const mine = await db.select({ deal: dealApplications.dealId, status: dealApplications.status }).from(dealApplications).where(eq(dealApplications.creatorUserId, user.id)), said = new Map(mine.map((m) => [m.deal, m.status]));
  return list.map((b) => ({ ...forCreators(b), products: products.filter((p) => p.by === b.id).map((p) => p.id),
    deals: offers.filter((d) => d.userId === b.userId && (d.open || said.has(d.id))).map((d) => ({ id: d.id, kind: d.kind, title: d.title, body: d.body, pay: d.pay, open: d.open, mine: said.get(d.id) || "", reported: d.reports.includes(user.id) })) }));
}

export default forUser(async (req, user) => {
  if (!(await isCreator(user.id))) return fail(403, "That’s only for approved creators.");
  if (req.method === "GET") return ok(await everything(user));
  const body = req.method === "POST" ? (await req.json().catch(() => null)) || {} : {}, id = String(body.report || body.deal || new URL(req.url).searchParams.get("deal") || "");
  const [found] = UUID.test(id) ? await db.select({ deal: deals }).from(deals).innerJoin(brands, and(eq(brands.userId, deals.userId), eq(brands.status, "approved"))).where(eq(deals.id, id)) : [], deal = found?.deal; if (!deal || deal.userId === user.id) return fail(404, "That deal is gone.");
  const own = and(eq(dealApplications.dealId, id), eq(dealApplications.creatorUserId, user.id));
  if (req.method === "DELETE") { // an application nobody answered disappears, and a deal that started is marked as ended
    await db.delete(dealApplications).where(and(own, eq(dealApplications.status, "sent")));
    await db.update(dealApplications).set({ status: "ended", decidedAt: new Date() }).where(and(own, eq(dealApplications.status, "accepted")));
    return ok(await everything(user));
  }
  if (body.report) { if (!deal.reports.includes(user.id)) await db.update(deals).set({ reports: [...deal.reports, user.id] }).where(eq(deals.id, id)); return ok(await everything(user)); }
  if (!deal.open) return fail(400, "This deal is closed.");
  const note = lines(body.note, 500); if (note.length < 10) return fail(400, "Tell the brand a little about why you’re a good fit.");
  if (contactIn(note)) return fail(400, NO_CONTACT);
  const [{ n }] = await db.select({ n: count() }).from(dealApplications).where(and(eq(dealApplications.creatorUserId, user.id), gt(dealApplications.createdAt, new Date(Date.now() - 86400_000))));
  if (n >= A_DAY) return fail(429, `You can apply to ${A_DAY} deals a day. Try again tomorrow.`);
  const [already] = await db.select({ id: dealApplications.id }).from(dealApplications).where(own); if (already) return fail(400, "You already applied to this one.");
  // The note also starts a conversation, so the brand can write back.
  const sent = await send({ side: "creator", me: user.id, them: deal.userId, body: `About “${deal.title}”: ${note}`, free: true }); if (sent.problem) return fail(400, sent.problem);
  await db.insert(dealApplications).values({ dealId: id, creatorUserId: user.id, note }).onConflictDoNothing();
  return ok(await everything(user));
});

export const config = { path: "/api/deals", method: ["GET", "POST", "DELETE"] };
