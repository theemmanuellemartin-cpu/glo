// Everything a creator does: applying, their page, answering questions and the group chat.
import { and, count, desc, eq, gt, inArray } from "drizzle-orm";
import { db } from "../../db/index.js";
import { creators, messages, questions } from "../../db/schema.js";
import { cleanPage, contactIn, creatorFor, forEveryone, line, lines, MIN_FOLLOWERS, newCode, NO_CONTACT, proof, recent, TRIES_A_DAY, WAIT_DAYS } from "../lib/creators.js";
import { openDeals, unread } from "../lib/brands.js";
import { fail, forUser, ok } from "../lib/member.js";
import { cleanHandle, PLATFORMS } from "../lib/profiles.js";

const UUID = /^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$/;
const oldEnough = (user) => ["13to17", "18plus"].includes(user.userMetadata?.age_group); // the sites creators post on start at 13 too
const again = (row) => new Date((row.decidedAt || row.createdAt).getTime() + WAIT_DAYS * 86400_000);

// What someone sees about their own application. The agent's report is only for the team.
async function mine(user, row) {
  const base = { oldEnough: oldEnough(user), minimum: MIN_FOLLOWERS, status: row?.status || "none" }; if (!row) return base;
  const application = { name: row.name, about: row.about, profiles: row.profiles };
  if (row.status === "approved") {
    const [{ n }] = await db.select({ n: count() }).from(questions).where(and(eq(questions.creator, row.id), eq(questions.passedOn, false)));
    const [{ done }] = await db.select({ done: count(questions.answer) }).from(questions).where(and(eq(questions.creator, row.id), eq(questions.passedOn, false)));
    const [last] = await db.select({ at: messages.createdAt, userId: messages.userId }).from(messages).orderBy(desc(messages.createdAt)).limit(1);
    return { ...base, ...forEveryone(row), page: cleanPage(row.page), live: row.live, open: n - done, answered: done, openDeals: await openDeals(user.id), letters: await unread(user.id, "creator"), lastChat: last && last.userId !== user.id ? last.at : null, proof: proof(row) };
  }
  return { ...base, application, ...(row.status === "removed" ? {} : { code: row.code }), ...(row.status === "declined" ? { again: again(row) } : {}),
    tries: Math.max(0, TRIES_A_DAY - recent(row.checks).length),
    checked: row.status === "draft" ? row.found.filter((f) => row.profiles.some((p) => p.platform === f.platform && p.handle === f.handle)).map((f) => ({ platform: f.platform, handle: f.handle, problem: f.problem || "nocode" })) : [] };
}

async function apply(user, row, body) {
  if (!oldEnough(user)) return fail(403, "Creators have to be 13 or older.");
  if (row && !["draft", "waiting", "declined"].includes(row.status)) return fail(400, "You can’t change your application right now.");
  if (row?.status === "declined" && again(row) > new Date()) return fail(400, "You can’t apply again yet.");
  const name = line(body.name, 40), about = lines(body.about, 600), profiles = [];
  if (name.length < 2) return fail(400, "Add the name people know you by.");
  if (contactIn(name)) return fail(400, "Use just your name, without links or usernames.");
  for (const platform of Object.keys(PLATFORMS)) {
    const text = line(body.profiles?.[platform], 200); if (!text) continue;
    const handle = cleanHandle(platform, text); if (!handle) return fail(400, `Check your ${PLATFORMS[platform].name} username. It should look like @yourname.`);
    profiles.push({ platform, handle });
  }
  if (!profiles.length) return fail(400, "Add at least one profile.");
  if (about.length < 20) return fail(400, "Tell us a little more about what you make.");
  const values = { status: "draft", name, about, profiles, found: [], report: null, reasons: [], decidedBy: null, decidedAt: null, ticket: null };
  const [saved] = await db.insert(creators).values({ ...values, userId: user.id, code: newCode() }).onConflictDoUpdate({ target: creators.userId, set: values, setWhere: inArray(creators.status, ["draft", "waiting", "declined"]) }).returning();
  return ok(await mine(user, saved || (await creatorFor(user.id))));
}

async function startCheck(req, user, row) {
  if (!oldEnough(user)) return fail(403, "Creators have to be 13 or older.");
  if (!row || row.status !== "draft") return fail(400, "There’s nothing to check right now.");
  if (recent(row.checks).length >= TRIES_A_DAY) return fail(429, "That’s all the checks for today. Try again tomorrow.");
  const ticket = crypto.randomUUID();
  const [saved] = await db.update(creators).set({ status: "checking", ticket, checks: [...recent(row.checks), { at: new Date().toISOString() }] }).where(and(eq(creators.userId, user.id), eq(creators.status, "draft"))).returning();
  if (saved) {
    const r = await fetch(new URL("/api/creator-check", req.url), { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ ticket }), signal: AbortSignal.timeout(15_000) }).catch((error) => ({ ok: false, status: error.message }));
    if (!r.ok) {
      console.error("The check didn’t start:", r.status);
      await db.update(creators).set({ status: "draft", ticket: null }).where(and(eq(creators.userId, user.id), eq(creators.ticket, ticket)));
      return fail(502, "The check didn’t start. Try again in a minute.");
    }
  }
  return ok(await mine(user, await creatorFor(user.id)));
}

async function chat(req, user, body, id) {
  if (req.method === "DELETE") { if (UUID.test(id)) await db.delete(messages).where(and(eq(messages.id, id), eq(messages.userId, user.id))); return ok({}); }
  if (req.method === "POST" && body.report) {
    const [m] = UUID.test(body.report) ? await db.select().from(messages).where(eq(messages.id, body.report)) : []; if (!m) return fail(404, "That message is gone.");
    if (!m.reports.includes(user.id)) await db.update(messages).set({ reports: [...m.reports, user.id] }).where(eq(messages.id, m.id));
    return ok({});
  }
  if (req.method === "POST") {
    const text = lines(body.body, 500); if (!text) return fail(400, "Write a message first.");
    if (contactIn(text)) return fail(400, NO_CONTACT); // teens and adults share this chat
    const [{ n }] = await db.select({ n: count() }).from(messages).where(and(eq(messages.userId, user.id), gt(messages.createdAt, new Date(Date.now() - 60_000))));
    if (n >= 8) return fail(429, "You’re sending messages quickly. Wait a minute.");
    await db.insert(messages).values({ userId: user.id, body: text });
  }
  const list = await db.select({ id: messages.id, userId: messages.userId, body: messages.body, at: messages.createdAt, reports: messages.reports, name: creators.name, page: creators.page })
    .from(messages).innerJoin(creators, and(eq(creators.userId, messages.userId), eq(creators.status, "approved"))).orderBy(desc(messages.createdAt)).limit(100);
  const people = await db.select({ n: count() }).from(creators).where(eq(creators.status, "approved"));
  return ok({ people: people[0].n, messages: list.reverse().map((m) => ({ id: m.id, name: m.name, look: cleanPage(m.page).look, body: m.body, at: m.at, mine: m.userId === user.id, reported: m.reports.includes(user.id) })) });
}

export default forUser(async (req, user) => {
  const url = new URL(req.url), what = url.pathname.split("/")[3] || "", row = await creatorFor(user.id);
  const body = ["PUT", "POST"].includes(req.method) ? (await req.json().catch(() => null)) || {} : {};
  if (!what && req.method === "GET") return ok(await mine(user, row));
  if (!what && req.method === "PUT") return apply(user, row, body);
  if (what === "check" && req.method === "POST") return startCheck(req, user, row);

  // Everything below is only for approved creators.
  if (row?.status !== "approved") return fail(403, "That’s only for approved creators.");
  if (what === "page" && req.method === "PUT") {
    const page = cleanPage(body.page), live = body.live === true;
    if ([page.bio, ...page.looks.flatMap((l) => [l.title, l.note])].some(contactIn)) return fail(400, NO_CONTACT);
    if (live && (!page.bio || !page.looks.length)) return fail(400, "Add a line about you and at least one look first.");
    const [saved] = await db.update(creators).set({ page, live }).where(and(eq(creators.userId, user.id), eq(creators.status, "approved"))).returning();
    return saved ? ok(await mine(user, saved)) : fail(403, "That’s only for approved creators.");
  }
  if (what === "questions") {
    const own = and(eq(questions.creator, row.id), eq(questions.passedOn, false));
    if (req.method === "POST") {
      if (!UUID.test(body.id)) return fail(400, "Not found.");
      if (body.pass) await db.update(questions).set({ passedOn: true }).where(and(eq(questions.id, body.id), own));
      else {
        const answer = lines(body.answer, 1000); if (!answer) return fail(400, "Write an answer first.");
        if (contactIn(answer)) return fail(400, NO_CONTACT);
        await db.update(questions).set({ answer, answeredAt: new Date() }).where(and(eq(questions.id, body.id), own));
      }
    } else if (req.method !== "GET") return fail(404, "Not found.");
    // Nothing here says who asked.
    return ok(await db.select({ id: questions.id, body: questions.body, answer: questions.answer, at: questions.createdAt }).from(questions).where(own).orderBy(desc(questions.createdAt)).limit(200));
  }
  if (what === "chat") return chat(req, user, body, url.searchParams.get("id") || "");
  return fail(404, "Not found.");
});

export const config = { path: ["/api/creator", "/api/creator/check", "/api/creator/page", "/api/creator/questions", "/api/creator/chat"], method: ["GET", "PUT", "POST", "DELETE"] };
