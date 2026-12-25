// Joining, checking and managing a membership, and the one free try-on.
import { getUser } from "@netlify/identity";
import { and, eq, isNull } from "drizzle-orm";
import { db } from "../../db/index.js";
import { members } from "../../db/schema.js";
import { isCreator } from "../lib/creators.js";
import { fail, forUser, getRow, membership, ok, setRow } from "../lib/member.js";
import { customerFor, joinLink, manageLink, payments, PLANS } from "../lib/stripe.js";
import { productIds } from "../lib/shop.js";

const isAdult = (user) => user.userMetadata?.age_group === "18plus";
const site = (req) => new URL(req.url).origin;

const signedIn = forUser(async (req, user, context) => {
  const what = new URL(req.url).pathname.split("/").pop();
  if (req.method === "GET") {
    const { row, level, practice, creator } = await membership(user.id, { fresh: true });
    return ok({ payments: payments(), adult: isAdult(user), level, practice, creator, paying: payments() ? row.level : 0, freeTry: row.freeTry, designs: level > 0 ? row.toteDesigns : {}, ...(practice || !(creator ? payments() && row.level : level) ? {} : { status: row.status, renewsAt: row.renewsAt, ending: row.ending }) });
  }
  const body = await req.json().catch(() => ({}));

  if (what === "free-try") { // the first one saved is the one that counts
    const items = productIds(body.items); if (!items.length) return fail(400, "Nothing to try on.");
    await getRow(user.id);
    await db.update(members).set({ freeTry: items }).where(and(eq(members.userId, user.id), isNull(members.freeTry)));
    return ok({ freeTry: (await getRow(user.id)).freeTry });
  }
  if (what === "manage") {
    if (!payments()) { await getRow(user.id); await setRow(user.id, { practiceLevel: 0 }); return ok({ left: true }); }
    const row = await getRow(user.id); if (!row.stripeCustomerId) return fail(400, "There’s no paid membership on this account.");
    return ok({ url: await manageLink(row.stripeCustomerId, site(req)) });
  }
  if (what === "join") {
    const level = Number(body.level); if (!Object.hasOwn(PLANS, level)) return fail(400, "Choose Level 1 or Level 2.");
    if (await isCreator(user.id)) return fail(400, "You already have Level 2 for free as a creator.");
    const row = await getRow(user.id);
    if (!payments()) { await setRow(user.id, { practiceLevel: level }); return ok({ practice: true }); }
    if (!isAdult(user) && body.parent !== true) return fail(403, "A parent or guardian needs to do this part.");
    const customer = await customerFor(user, row.stripeCustomerId);
    if (customer !== row.stripeCustomerId) await setRow(user.id, { stripeCustomerId: customer, level: 0, checkedAt: null });
    return ok({ url: await joinLink(customer, level, { site: site(req), adult: isAdult(user) }) });
  }
  return fail(404, "Not found.");
});

export default async (req, context) => {
  // Guests can see whether payments are on yet.
  if (req.method === "GET" && !(await getUser())) return ok({ payments: payments(), guest: true, level: 0 });
  return signedIn(req, context);
};

export const config = { path: ["/api/membership", "/api/membership/join", "/api/membership/manage", "/api/free-try"], method: ["GET", "POST"] };
