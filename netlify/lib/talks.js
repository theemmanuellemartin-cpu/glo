// Private messages between a brand and a creator: who can write, and how much.
import { and, desc, eq, gt } from "drizzle-orm";
import { db } from "../../db/index.js";
import { brands, creators, letters, talks } from "../../db/schema.js";
import { contactIn, lines, NO_CONTACT } from "./creators.js";

export const WAIT_FOR_REPLY = 3; // messages someone can send before the other side answers
const NEW_A_DAY = 15, A_MINUTE = 8;
export const other = (side) => (side === "brand" ? "creator" : "brand");
export const mineIs = (side) => (side === "brand" ? talks.brandUserId : talks.creatorUserId);
const active = async (table, userId) => (await db.select({ status: table.status }).from(table).where(eq(table.userId, userId)))[0]?.status === "approved";
export const bothIn = async (t) => (await active(brands, t.brandUserId)) && (await active(creators, t.creatorUserId));

// Sends one message, and starts the conversation if there isn't one. "me" and "them" are account ids. "free" is for deal applications.
export async function send({ side, me, them, body, free = false }) {
  const text = lines(body, 1000); if (!text) return { problem: "Write a message first." };
  if (contactIn(text)) return { problem: NO_CONTACT };
  if (me === them) return { problem: "That’s you." };
  const pair = side === "brand" ? { brandUserId: me, creatorUserId: them } : { brandUserId: them, creatorUserId: me };
  if (!(await bothIn(pair))) return { problem: "They’re not on glo any more." };
  const which = and(eq(talks.brandUserId, pair.brandUserId), eq(talks.creatorUserId, pair.creatorUserId));
  let [talk] = await db.select().from(talks).where(which);
  if (talk?.blockedBy) return { problem: talk.blockedBy === side ? "You blocked them. Unblock them to write." : "You can’t write to them right now." };
  if (!talk) {
    // Only conversations this side started count, so replies are never held up.
    const today = await db.select({ id: talks.id }).from(talks).where(and(eq(mineIs(side), me), gt(talks.createdAt, new Date(Date.now() - 86400_000)))); let started = 0;
    for (const t of today) { const [first] = await db.select({ side: letters.side }).from(letters).where(eq(letters.talkId, t.id)).orderBy(letters.createdAt).limit(1); if (first?.side === side) started++; }
    if (!free && started >= NEW_A_DAY) return { problem: `You can start ${NEW_A_DAY} conversations a day. Try again tomorrow.` };
    [talk] = await db.insert(talks).values(pair).onConflictDoNothing().returning(); if (!talk) [talk] = await db.select().from(talks).where(which);
  }
  const last = await db.select({ side: letters.side, at: letters.createdAt }).from(letters).where(eq(letters.talkId, talk.id)).orderBy(desc(letters.createdAt)).limit(A_MINUTE);
  if (last.length === A_MINUTE && last.every((l) => l.side === side && Date.now() - l.at < 60_000)) return { problem: "You’re sending messages quickly. Wait a minute." };
  if (!free && last.length >= WAIT_FOR_REPLY && last.slice(0, WAIT_FOR_REPLY).every((l) => l.side === side)) return { problem: "Wait for them to answer before you send more." };
  await db.insert(letters).values({ talkId: talk.id, side, body: text });
  return { talk };
}
