// Checks one creator application in the background: reads the profiles, looks for the code, then sends the agent to do its research.
// creator.mjs starts it with a one-time ticket, so nobody else can.
import { and, eq } from "drizzle-orm";
import { db } from "../../db/index.js";
import { creators } from "../../db/schema.js";
import { investigate } from "../lib/agent.js";
import { approved, decide, hasCode, MIN_FOLLOWERS, recent, RESEARCH_A_DAY, RESEARCH_A_DAY_IN_ALL } from "../lib/creators.js";
import { tellTeam } from "../lib/notify.js";
import { readProfile } from "../lib/profiles.js";

const UUID = /^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$/;

async function check(row, finish) {
  const found = await Promise.all(row.profiles.map(readProfile)), proven = found.filter((f) => hasCode(f, row.code));
  // Every profile could be read and none has the code: ask them to add it, before spending any AI credits.
  if (!proven.length && found.every((f) => !f.problem || f.problem === "missing")) return finish({ status: "draft", found, report: null, reasons: [] });

  const everyone = await db.select({ checks: creators.checks }).from(creators), today = (list) => recent(list).filter((c) => c.ai).length;
  if (today(row.checks) >= RESEARCH_A_DAY || everyone.reduce((n, r) => n + today(r.checks), 0) >= RESEARCH_A_DAY_IN_ALL) return finish({ status: "waiting", found, report: null, reasons: ["Today’s limit for agent research was reached."] });
  await db.update(creators).set({ checks: row.checks.map((c, i) => (i === row.checks.length - 1 ? { ...c, ai: true } : c)) }).where(eq(creators.userId, row.userId));

  const report = await investigate(row, found, MIN_FOLLOWERS, proven).catch((error) => { console.error("The agent failed:", error.message); return null; });
  const taken = (await approved()).some((c) => c.userId !== row.userId && c.profiles.some((p) => row.profiles.some((q) => q.platform === p.platform && q.handle === p.handle)));
  const reasons = decide({ found, code: row.code, report, taken });
  return finish(reasons.length ? { status: "waiting", found, report, reasons } : { status: "approved", found, report, reasons, decidedBy: "agent", decidedAt: new Date() });
}

export default async (req) => {
  const ticket = String((await req.json().catch(() => ({}))).ticket); if (!UUID.test(ticket)) return;
  const [row] = await db.update(creators).set({ ticket: null }).where(and(eq(creators.ticket, ticket), eq(creators.status, "checking"))).returning(); if (!row) return;
  const finish = async (values) => (await db.update(creators).set(values).where(and(eq(creators.userId, row.userId), eq(creators.status, "checking"))).returning())[0];
  const done = await check(row, finish).catch((error) => { console.error("The check failed:", error.message); return finish({ status: "waiting", reasons: ["The automatic check didn’t finish."] }); });
  if (done?.status !== "waiting") return;
  await tellTeam(req, "creator-application", "A creator application needs your decision");
};

export const config = { path: "/api/creator-check", method: "POST", background: true };
