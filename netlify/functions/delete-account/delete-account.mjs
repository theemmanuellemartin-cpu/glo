// Deletes the account of whoever is logged in, and nobody else's: membership, totes, questions, style answers, game, creator page and chat, brand, deals and messages, then the login.
import { admin } from "@netlify/identity";
import { eq } from "drizzle-orm";
import { db } from "../../../db/index.js";
import { creators, games, members, messages, questions, styles, totes } from "../../../db/schema.js";
import { forgetPerson } from "../../lib/brands.js";
import { forUser, getRow } from "../../lib/member.js";
import { forgetCustomer, payments } from "../../lib/stripe.js";

export default forUser(async (req, user) => {
  const { stripeCustomerId } = await getRow(user.id);
  if (stripeCustomerId) {
    // Stop here rather than delete the login of someone who would keep being charged.
    if (!payments()) throw new Error("This account has a Stripe customer, but no Stripe key is set");
    await forgetCustomer(stripeCustomerId);
  }
  const [creator] = await db.select({ id: creators.id }).from(creators).where(eq(creators.userId, user.id));
  if (creator) await db.delete(questions).where(eq(questions.creator, creator.id)); // nobody is left to answer these
  await forgetPerson(user.id);
  for (const table of [totes, questions, styles, games, messages, creators, members]) await db.delete(table).where(eq(table.userId, user.id));
  await admin.deleteUser(user.id);
  return new Response(null, { status: 204 });
});

export const config = { path: "/api/delete-account", method: "POST" };
