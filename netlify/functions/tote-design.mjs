// Saves how someone designed a tote. Level 1 has one design, called "base". Level 2 can also give each separate tote its own.
import { and, eq, sql } from "drizzle-orm";
import { db } from "../../db/index.js";
import { members, totes } from "../../db/schema.js";
import { fail, forUser, membership, ok } from "../lib/member.js";
import "../lib/shop.js";

const { cleanTote } = globalThis.GLO;
const UUID = /^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$/;

export default forUser(async (req, user) => {
  const { level } = await membership(user.id);
  if (level < 1) return fail(403, "Designing totes comes with Level 1 and Level 2.");
  const body = (await req.json().catch(() => null)) || {}, tote = body.tote;
  if (tote !== "base") {
    if (level < 2) return fail(403, "Separate totes are part of Level 2.");
    if (!UUID.test(tote)) return fail(400, "Not found.");
    const [own] = await db.select({ id: totes.id }).from(totes).where(and(eq(totes.id, tote), eq(totes.userId, user.id)));
    if (!own) return fail(404, "That tote is gone.");
  }
  // Adds this one design and leaves the others alone, even if two are saved at once.
  await db.update(members).set({ toteDesigns: sql`${members.toteDesigns} || ${JSON.stringify({ [tote]: cleanTote(body.design) })}::jsonb` }).where(eq(members.userId, user.id));
  return ok({});
});

export const config = { path: "/api/tote-design", method: "PUT" };
