// Private messages between brands and creators. The glo team can read them at /desk.
import { and, desc, eq, inArray } from "drizzle-orm";
import { db } from "../../db/index.js";
import { brands, creators, dealApplications, deals, letters, talks } from "../../db/schema.js";
import { cleanBrandPage } from "../lib/brands.js";
import { cleanPage } from "../lib/creators.js";
import { fail, forUser, ok } from "../lib/member.js";
import { mineIs, other, send } from "../lib/talks.js";

const UUID = /^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$/, TABLE = { brand: brands, creator: creators };
const card = (side, row) => (side === "brand" ? { to: row.id, name: row.name, site: row.site, c: cleanBrandPage(row.page).c } : { to: row.id, name: row.name, look: cleanPage(row.page).look, live: row.live });
const blocked = (t, side) => (t.blockedBy ? (t.blockedBy === side ? "you" : "them") : "");

async function list(side, me) {
  const T = TABLE[other(side)], theirs = side === "brand" ? talks.creatorUserId : talks.brandUserId;
  const rows = await db.select({ t: talks, who: T }).from(talks).leftJoin(T, eq(T.userId, theirs)).where(eq(mineIs(side), me)); if (!rows.length) return [];
  const last = await db.selectDistinctOn([letters.talkId]).from(letters).where(inArray(letters.talkId, rows.map((r) => r.t.id))).orderBy(letters.talkId, desc(letters.createdAt)), by = new Map(last.map((l) => [l.talkId, l]));
  return rows.filter((r) => r.who && by.has(r.t.id)).map(({ t, who }) => { const l = by.get(t.id), seen = t[`${side}Seen`]; return { id: t.id, ...card(other(side), who), here: who.status === "approved", last: l.body.slice(0, 90), mine: l.side === side, at: l.createdAt, fresh: !t.blockedBy && l.side !== side && (!seen || l.createdAt > seen), blocked: blocked(t, side) }; }).sort((a, b) => b.at - a.at);
}
// One conversation. Opening it marks it as read.
async function read(side, me, t, who) {
  if (!t) return { ...card(other(side), who), id: null, here: who.status === "approved", blocked: "", letters: [] };
  const all = (await db.select().from(letters).where(eq(letters.talkId, t.id)).orderBy(desc(letters.createdAt)).limit(200)).reverse(), latest = all.filter((l) => l.side !== side).at(-1);
  if (latest && !(t[`${side}Seen`] >= latest.createdAt)) await db.update(talks).set({ [`${side}Seen`]: new Date() }).where(eq(talks.id, t.id));
  return { ...card(other(side), who), id: t.id, here: who.status === "approved", blocked: blocked(t, side), letters: all.map((l) => ({ id: l.id, mine: l.side === side, body: l.body, at: l.createdAt, reported: l.side !== side && l.reported })) };
}

export default forUser(async (req, user) => {
  const q = new URL(req.url).searchParams, body = req.method === "POST" ? (await req.json().catch(() => null)) || {} : {}, side = String(body.side || q.get("side"));
  if (!Object.hasOwn(TABLE, side)) return fail(400, "Not found.");
  const [self] = await db.select({ status: TABLE[side].status }).from(TABLE[side]).where(eq(TABLE[side].userId, user.id)); if (self?.status !== "approved") return fail(403, `That’s only for approved ${side}s.`);
  const T = TABLE[other(side)], id = String(body.id || q.get("id") || ""), to = String(body.to || q.get("to") || "");
  if (req.method === "GET" && !id && !to) return ok(await list(side, user.id));

  let t, who;
  if (UUID.test(id)) {
    [t] = await db.select().from(talks).where(and(eq(talks.id, id), eq(mineIs(side), user.id)));
    if (t) [who] = await db.select().from(T).where(eq(T.userId, side === "brand" ? t.creatorUserId : t.brandUserId));
  } else if (UUID.test(to)) {
    [who] = await db.select().from(T).where(and(eq(T.id, to), eq(T.status, "approved")));
    if (who?.userId === user.id) who = null;
    if (who) [t] = await db.select().from(talks).where(and(eq(mineIs(side), user.id), eq(side === "brand" ? talks.creatorUserId : talks.brandUserId, who.userId)));
    // Brands can only start with creators whose page is showing, or who applied to one of their deals.
    if (who && !t && side === "brand" && !who.live && !(await db.select({ id: deals.id }).from(deals).innerJoin(dealApplications, and(eq(dealApplications.dealId, deals.id), eq(dealApplications.creatorUserId, who.userId))).where(eq(deals.userId, user.id)).limit(1)).length) who = null;
  }
  if (!who) return fail(404, "That conversation is gone.");
  if (req.method === "GET") return ok(await read(side, user.id, t, who));

  if (body.report) {
    if (t && UUID.test(body.report)) await db.update(letters).set({ reported: true }).where(and(eq(letters.id, body.report), eq(letters.talkId, t.id), eq(letters.side, other(side))));
  } else if ("block" in body) {
    if (!t) return fail(400, "Not found.");
    if (body.block === true && !t.blockedBy) [t] = await db.update(talks).set({ blockedBy: side }).where(eq(talks.id, t.id)).returning();
    else if (body.block === false && t.blockedBy === side) [t] = await db.update(talks).set({ blockedBy: null }).where(eq(talks.id, t.id)).returning();
  } else {
    const sent = await send({ side, me: user.id, them: who.userId, body: body.body }); if (sent.problem) return fail(400, sent.problem); t = sent.talk;
  }
  return ok(await read(side, user.id, t, who));
});

export const config = { path: "/api/talks", method: ["GET", "POST"] };
