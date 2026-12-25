// Level 2 extras: separate totes, questions for creators and price drops.
import { and, count, desc, eq, gt, sql } from "drizzle-orm";
import { db } from "../../db/index.js";
import { members, prices, questions, totes } from "../../db/schema.js";
import { contactIn, NO_CONTACT, publicCreators } from "../lib/creators.js";
import { fail, forUser, membership, ok } from "../lib/member.js";
import { CREATORS, productIds } from "../lib/shop.js";

const UUID = /^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$/;
const MAX_TOTES = 12, MAX_QUESTIONS_A_DAY = 5;

export default forUser(async (req, user) => {
  const url = new URL(req.url), what = url.pathname.split("/").pop(), id = url.searchParams.get("id") || "";
  // People can always see and delete questions they already sent.
  const own = what === "questions" && req.method !== "POST";
  if (!own && (await membership(user.id)).level < 2) return fail(403, "That’s part of Level 2.");
  if (req.method === "DELETE" && !UUID.test(id)) return fail(400, "Not found.");
  const body = ["PUT", "POST"].includes(req.method) ? await req.json().catch(() => ({})) : {};

  if (what === "totes") {
    if (req.method === "GET") return ok(await db.select({ id: totes.id, name: totes.name, items: totes.items }).from(totes).where(eq(totes.userId, user.id)).orderBy(totes.createdAt));
    if (req.method === "DELETE") { await db.delete(totes).where(and(eq(totes.id, id), eq(totes.userId, user.id))); await db.update(members).set({ toteDesigns: sql`${members.toteDesigns} - ${id}::text` }).where(eq(members.userId, user.id)); return ok({}); }
    if (req.method === "PUT") {
      const name = String(body.name ?? "").trim().slice(0, 24), items = productIds(body.items);
      if (!UUID.test(body.id) || !name) return fail(400, "Give the tote a name.");
      const saved = await db.update(totes).set({ name, items, updatedAt: new Date() }).where(and(eq(totes.id, body.id), eq(totes.userId, user.id))).returning({ id: totes.id });
      if (saved.length) return ok({});
      const [{ n }] = await db.select({ n: count() }).from(totes).where(eq(totes.userId, user.id));
      if (n >= MAX_TOTES) return fail(400, `You can have up to ${MAX_TOTES} totes.`);
      await db.insert(totes).values({ id: body.id, userId: user.id, name, items }).onConflictDoNothing();
      return ok({});
    }
  }
  if (what === "questions") {
    if (req.method === "GET") return ok(await db.select({ id: questions.id, creator: questions.creator, body: questions.body, answer: questions.answer }).from(questions).where(eq(questions.userId, user.id)).orderBy(desc(questions.createdAt)));
    if (req.method === "DELETE") { await db.delete(questions).where(and(eq(questions.id, id), eq(questions.userId, user.id))); return ok({}); }
    if (req.method === "POST") {
      const text = String(body.body ?? "").trim();
      if (![...CREATORS, ...(await publicCreators())].some((c) => c.id === body.creator)) return fail(400, "Choose a creator.");
      if (text.length < 5 || text.length > 300) return fail(400, "Write between 5 and 300 characters.");
      if (contactIn(text)) return fail(400, NO_CONTACT);
      const [{ n }] = await db.select({ n: count() }).from(questions).where(and(eq(questions.userId, user.id), gt(questions.createdAt, new Date(Date.now() - 86400_000))));
      if (n >= MAX_QUESTIONS_A_DAY) return fail(429, `You can send ${MAX_QUESTIONS_A_DAY} questions a day. Try again tomorrow.`);
      const [row] = await db.insert(questions).values({ userId: user.id, creator: body.creator, body: text }).returning({ id: questions.id, creator: questions.creator, body: questions.body, answer: questions.answer });
      return ok(row);
    }
  }
  if (what === "drops" && req.method === "GET") return ok(await db.select({ id: prices.productId, price: prices.price, changedAt: prices.changedAt, checkedAt: prices.checkedAt }).from(prices));
  return fail(404, "Not found.");
});

export const config = { path: ["/api/totes", "/api/questions", "/api/drops"], method: ["GET", "POST", "PUT", "DELETE"] };
