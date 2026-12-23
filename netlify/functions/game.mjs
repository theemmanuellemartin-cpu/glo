// Saves someone's progress in the Tote Challenge, so stamps and shells are there on every device. Nobody else can see it.
import { eq } from "drizzle-orm";
import { db } from "../../db/index.js";
import { games } from "../../db/schema.js";
import { fail, forUser, ok } from "../lib/member.js";

const PARTS = ["at", "round", "stamps", "shells", "worn", "closet", "guess", "team", "swaps"];
const MAX_SIZE = 60_000; // characters; years of weekly looks fit in this

export default forUser(async (req, user) => {
  if (req.method === "GET") {
    const [row] = await db.select({ state: games.state }).from(games).where(eq(games.userId, user.id));
    return ok({ state: row?.state ?? null });
  }
  const text = await req.text(); if (text.length > MAX_SIZE) return fail(413, "That’s too much to save.");
  let sent; try { sent = JSON.parse(text)?.state; } catch { /* handled below */ }
  if (!sent || typeof sent !== "object" || Array.isArray(sent)) return fail(400, "Nothing to save.");
  const state = Object.fromEntries(PARTS.filter((k) => Object.hasOwn(sent, k)).map((k) => [k, sent[k]]));
  await db.insert(games).values({ userId: user.id, state }).onConflictDoUpdate({ target: games.userId, set: { state, updatedAt: new Date() } });
  return ok({});
});

export const config = { path: "/api/game", method: ["GET", "PUT"] };
