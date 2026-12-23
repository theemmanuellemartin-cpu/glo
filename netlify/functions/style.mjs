// Saves someone's answers to the four style forms, and to "Find your shades", so they only fill them in once. Nobody else can see them.
import { eq } from "drizzle-orm";
import { db } from "../../db/index.js";
import { styles } from "../../db/schema.js";
import { fail, forUser, ok } from "../lib/member.js";

const GROUPS = ["hair", "skincare", "makeup", "outfit"];
const words = (x) => (Array.isArray(x) ? x.filter((w) => typeof w === "string" && w.length <= 40).slice(0, 20) : []);
const plain = (x) => x && typeof x === "object" && !Array.isArray(x);

// Skin tone, 0 to 5, and four short answers. The page checks them against its own questions when it loads them (shades.js).
const SHADE = ["veins", "jewelry", "cloth", "look"];
const shade = (x) => (plain(x) && Number.isInteger(x.skin) && x.skin >= 0 && x.skin <= 5 && SHADE.every((k) => typeof x[k] === "string" && x[k].length <= 40) ? { skin: x.skin, ...Object.fromEntries(SHADE.map((k) => [k, x[k]])) } : null);

export default forUser(async (req, user) => {
  if (req.method === "GET") {
    const [row] = await db.select({ answers: styles.answers }).from(styles).where(eq(styles.userId, user.id));
    return ok({ answers: row?.answers ?? null });
  }
  const text = await req.text(); if (text.length > 10_000) return fail(413, "That’s too much to save.");
  let sent; try { sent = JSON.parse(text)?.answers; } catch { /* handled below */ }
  if (!plain(sent)) return fail(400, "Nothing to save.");
  const quiz = Object.fromEntries(GROUPS.filter((g) => plain(sent.quiz?.[g])).map((g) => [g, Object.fromEntries(Object.entries(sent.quiz[g]).slice(0, 10).map(([k, v]) => [k.slice(0, 20), words(v)]))]));
  const answers = { quiz, lit: words(sent.lit).filter((g) => GROUPS.includes(g)), goal: String(sent.goal ?? "").slice(0, 40), budget: Number(sent.budget) || 60, vibes: words(sent.vibes), cats: words(sent.cats), shade: shade(sent.shade) };
  await db.insert(styles).values({ userId: user.id, answers }).onConflictDoUpdate({ target: styles.userId, set: { answers, updatedAt: new Date() } });
  return ok({});
});

export const config = { path: "/api/style", method: ["GET", "PUT"] };
