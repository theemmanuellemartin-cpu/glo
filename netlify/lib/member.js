// Who is asking, and what their membership includes.
import { getUser, verifyRequestOrigin } from "@netlify/identity";
import { eq } from "drizzle-orm";
import { db } from "../../db/index.js";
import { members } from "../../db/schema.js";
import { isCreator } from "./creators.js";
import { payments, readSubscription } from "./stripe.js";

export const fail = (status, message) => Response.json({ message }, { status, headers: { "cache-control": "private, no-store" } });
export const ok = (data) => Response.json(data, { headers: { "cache-control": "private, no-store" } });

export async function getRow(userId) {
  const [row] = await db.select().from(members).where(eq(members.userId, userId));
  if (row) return row;
  await db.insert(members).values({ userId }).onConflictDoNothing();
  return (await db.select().from(members).where(eq(members.userId, userId)))[0];
}
export async function setRow(userId, values) {
  const [row] = await db.update(members).set(values).where(eq(members.userId, userId)).returning();
  return row;
}

// The membership as it stands. Asks Stripe again when the saved copy is over an hour old, or when "fresh" is set.
export async function membership(userId, { fresh = false } = {}) {
  let row = await getRow(userId);
  const creator = await isCreator(userId); // approved creators get Level 2 for free
  if (!payments()) return creator ? { row, level: 2, practice: false, creator } : { row, level: row.practiceLevel, practice: row.practiceLevel > 0, creator };
  if (row.stripeCustomerId && (fresh || !row.checkedAt || Date.now() - row.checkedAt > 3600_000)) {
    try {
      row = await setRow(userId, { ...(await readSubscription(row.stripeCustomerId)), checkedAt: new Date() });
    } catch (error) {
      console.error("Stripe could not be reached, using the saved membership:", error.message);
    }
  }
  return { row, level: creator ? 2 : row.level, practice: false, creator };
}

// Runs a handler for a logged-in account, and turns surprises into a plain message.
export const forUser = (handler) => async (req, context) => {
  try {
    if (req.method !== "GET") { try { verifyRequestOrigin(req); } catch { return fail(403, "That request didn’t come from glo."); } }
    const user = await getUser();
    if (!user) return fail(401, "Log in first.");
    return await handler(req, user, context);
  } catch (error) {
    console.error(`${req.method} ${new URL(req.url).pathname} failed:`, error.message);
    return fail(502, "That didn’t work. Try again in a minute.");
  }
};
