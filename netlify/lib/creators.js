// The rules for creators: who gets in, what they can write, and what other people see.
import { randomInt } from "node:crypto";
import { and, eq } from "drizzle-orm";
import { db } from "../../db/index.js";
import { creators } from "../../db/schema.js";
import { PLATFORMS } from "./profiles.js";
import { productIds } from "./shop.js";
import "../../data.js";

const { VIBES, CATS, GOALS } = globalThis.GLO;
export const MIN_FOLLOWERS = 10_000;
export const WAIT_DAYS = 30; // before someone who was turned down can apply again
export const TRIES_A_DAY = 10;
export const RESEARCH_A_DAY = 3, RESEARCH_A_DAY_IN_ALL = 40; // each one costs AI credits, so there's a limit per person and one for the whole site
const STUCK_AFTER = 16 * 60_000; // a background check can run for 15 minutes

export async function creatorFor(userId) {
  const [row] = await db.select().from(creators).where(eq(creators.userId, userId)); if (!row) return null;
  const last = Date.parse(row.checks.at(-1)?.at || "");
  if (row.status === "checking" && !(Date.now() - last < STUCK_AFTER)) { // the check never finished
    const [saved] = await db.update(creators).set({ status: "waiting", ticket: null, reasons: ["The automatic check didn’t finish."] }).where(and(eq(creators.userId, userId), eq(creators.status, "checking"))).returning();
    return saved || (await db.select().from(creators).where(eq(creators.userId, userId)))[0];
  }
  return row;
}
export const recent = (checks) => checks.filter((c) => Date.now() - Date.parse(c.at) < 86400_000);
export const isCreator = async (userId) => (await db.select({ status: creators.status }).from(creators).where(eq(creators.userId, userId)))[0]?.status === "approved";
export const approved = () => db.select().from(creators).where(eq(creators.status, "approved"));
export const publicCreators = () => db.select().from(creators).where(and(eq(creators.status, "approved"), eq(creators.live, true))).orderBy(creators.decidedAt);

/* ---------- Deciding ---------- */
const LETTERS = "ACDEFGHJKLMNPQRTUVWXY34679"; // no letters that look alike
export const newCode = () => `GLO-${Array.from({ length: 6 }, () => LETTERS[randomInt(LETTERS.length)]).join("")}`;
export const hasCode = (f, code) => !f.problem && f.bio.toUpperCase().includes(code);
const big = (f) => f.followers !== null && f.followers >= MIN_FOLLOWERS;
const label = (f) => `${PLATFORMS[f.platform].name} @${f.handle}`;
// Returns the reasons a person has to decide. An empty list is a clear yes, and lets them in.
// The code and the follower count must be on the same profile, both read by profiles.js. The agent can only hold someone back.
export function decide({ found, code, report, taken = false }) {
  const why = [], proven = found.filter((f) => hasCode(f, code));
  if (!proven.some(big)) {
    for (const f of found) {
      if (f.problem === "login") why.push(`${label(f)} can’t be read without logging in. Open it and look for the code ${code} in the bio.`);
      else if (f.problem) why.push(`${label(f)} couldn’t be read (${{ missing: "no such account", private: "it’s private", unreadable: "the page didn’t load" }[f.problem]}).`);
      else if (!hasCode(f, code)) why.push(`${label(f)} doesn’t show the code, so it may not be theirs.`);
      else why.push(f.followers === null ? `${label(f)} hides its follower count.` : `${label(f)} has ${f.followers.toLocaleString("en-US")} followers, under your ${MIN_FOLLOWERS.toLocaleString("en-US")}.`);
    }
  }
  if (taken) why.push("Someone who is already a creator uses one of these profiles.");
  if (!report) return [...why, "The agent couldn’t finish its research."];
  if (report.influencer !== "yes") why.push(report.influencer === "no" ? "The agent doesn’t think they’re an influencer." : "The agent isn’t sure they’re an influencer.");
  if (report.followersReal !== "yes") why.push(report.followersReal === "no" ? "The followers may not be real." : "The agent couldn’t tell if the followers are real.");
  if (report.teenSafe !== "yes") why.push(report.teenSafe === "no" ? "Their content may not suit teens." : "The agent isn’t sure their content suits teens.");
  if (report.samePerson !== "yes") why.push("The profiles may not all belong to the same person.");
  if (report.concerns.some((c) => c.serious)) why.push("The agent listed something to look at first.");
  if (report.confidence !== "high" && !why.length) why.push("The agent wasn’t fully sure.");
  return why;
}

/* ---------- What creators write ---------- */
export const line = (s, max) => String(s ?? "").replace(/[\s\u200b-\u200f\u2028-\u202e\u2066-\u2069]+/g, " ").trim().slice(0, max);
export const lines = (s, max) => String(s ?? "").replace(/[\u200b-\u200f\u202a-\u202e\u2066-\u2069]/g, "").replace(/\r\n?/g, "\n").replace(/\n{3,}/g, "\n\n").trim().slice(0, max);
// Members and some creators are teens, so nothing people write to each other, in questions, answers or the chat, can move the talk somewhere private.
export function contactIn(s) {
  const t = String(s);
  return /https?:|www\.|\b[a-z0-9-]+\.(com|net|org|me|gg|co|io|app|tv|link|ly)\b/i.test(t) || /\S+@\S+\.\S+/.test(t) || /(^|[\s(])@[\w.]{2,}/.test(t) || /(?:\+?\d[\s().-]*){7,}/.test(t)
    || /\b(dm|pm|text|call|message|add|snap|whats\s?app|telegram|discord|kik) (me|us)\b|\bmy (snap(chat)?|insta(gram)?|ig|tiktok|discord|whats\s?app|telegram|kik|number|phone|e-?mail)\b/i.test(t);
}
export const NO_CONTACT = "Leave out links, usernames, phone numbers and ways to talk outside glo.";

const LOOK = { skin: /^#[0-9a-f]{6}$/i, hc: /^#[0-9a-f]{6}$/i, top: /^#[0-9a-f]{6}$/i, bg: /^#[0-9a-f]{6}$/i, hair: /^(long|wavy|bangs|bob|curly|longcurls|afro|coils|puffs|locs|braids|cornrows|bun|ponytail|pigtails|short|fade|buzz|bald|scarf|headwrap|turban)$/ };
const some = (list, from, max = from.length) => (Array.isArray(list) ? from.filter((x) => list.includes(x)).slice(0, max) : []);
export function cleanPage(p) {
  const looks = (Array.isArray(p?.looks) ? p.looks : []).slice(0, 12).map((l) => ({ id: /^[0-9a-f-]{36}$/.test(l?.id) ? l.id : crypto.randomUUID(), title: line(l?.title, 40), note: line(l?.note, 140), items: productIds(l?.items).slice(0, 6), paid: l?.paid === true })).filter((l) => l.title && l.items.length > 1);
  return {
    bio: line(p?.bio, 120), vibes: some(p?.vibes, VIBES, 3), cats: some(p?.cats, CATS), goals: some(p?.goals, GOALS),
    suits: Array.isArray(p?.suits) ? [...new Set(p.suits.map((x) => line(x, 30)).filter((x) => /^[a-zA-Z0-9' ’-]{2,30}$/.test(x)))].slice(0, 20) : [],
    look: Object.fromEntries(Object.entries(LOOK).map(([k, ok]) => [k, ok.test(p?.look?.[k]) ? p.look[k] : { skin: "#d2a27c", hc: "#40302a", top: "#e8c3b6", bg: "#f3dad7", hair: "long" }[k]])), looks,
  };
}
// The profile shown with the page: the biggest one that was read and carried the code, or else the first one.
export function proof(row) {
  const best = row.found.filter((f) => hasCode(f, row.code) && f.followers).sort((a, b) => b.followers - a.followers)[0] || row.profiles[0];
  return { platform: PLATFORMS[best.platform].name, handle: best.handle, url: PLATFORMS[best.platform].url(best.handle), followers: best.followers || null };
}
export const forEveryone = (row) => ({ id: row.id, name: row.name, ...cleanPage(row.page), proof: proof(row) });
