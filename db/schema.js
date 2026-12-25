// Everything glo saves about members. Change this, then run: npx drizzle-kit generate --name what_changed
import { boolean, index, integer, jsonb, numeric, pgTable, text, timestamp, uniqueIndex, uuid } from "drizzle-orm/pg-core";

const when = (name) => timestamp(name, { withTimezone: true });

// One row per account. Stripe decides the level; this is a copy, so pages don't wait on Stripe every time.
export const members = pgTable("members", {
  userId: text("user_id").primaryKey(),
  stripeCustomerId: text("stripe_customer_id"),
  level: integer().notNull().default(0),
  status: text(),
  renewsAt: when("renews_at"),
  ending: boolean().notNull().default(false),
  checkedAt: when("checked_at"),
  practiceLevel: integer("practice_level").notNull().default(0), // only used until a Stripe key is added
  freeTry: jsonb("free_try"), // the products in this account's one free try-on
  toteDesigns: jsonb("tote_designs").notNull().default({}), // { base: design, [tote id]: design }, checked by cleanTote in data.js
  createdAt: when("created_at").notNull().defaultNow(),
});

export const totes = pgTable("totes", {
  id: uuid().primaryKey(),
  userId: text("user_id").notNull(),
  name: text().notNull(),
  items: jsonb().notNull().default([]),
  createdAt: when("created_at").notNull().defaultNow(),
  updatedAt: when("updated_at").notNull().defaultNow(),
}, (t) => [index("totes_user_idx").on(t.userId)]);

export const questions = pgTable("questions", {
  id: uuid().primaryKey().defaultRandom(),
  userId: text("user_id").notNull(),
  creator: text().notNull(),
  body: text().notNull(),
  answer: text(),
  createdAt: when("created_at").notNull().defaultNow(),
  answeredAt: when("answered_at"),
  passedOn: boolean("passed_on").notNull().default(false), // the creator asked the glo team to take it
}, (t) => [index("questions_user_idx").on(t.userId), index("questions_creator_idx").on(t.creator)]);

// People who applied to be a creator. One row per account.
// status: draft (needs the code in their bio), checking, waiting (for the glo team), approved, declined, removed
export const creators = pgTable("creators", {
  userId: text("user_id").primaryKey(),
  id: uuid().notNull().unique().defaultRandom(), // the public one, in links and questions
  status: text().notNull().default("draft"),
  name: text().notNull(),
  about: text().notNull(),
  profiles: jsonb().notNull(), // [{ platform, handle }]
  code: text().notNull(),
  found: jsonb().notNull().default([]), // what the last check read on each profile
  report: jsonb(), // what the agent wrote
  reasons: jsonb().notNull().default([]), // why it's waiting for a person
  ticket: text(), // one-time password for the background check
  checks: jsonb().notNull().default([]), // when the last checks started
  page: jsonb().notNull().default({}),
  live: boolean().notNull().default(false),
  decidedBy: text("decided_by"), // "agent" or "team"
  decidedAt: when("decided_at"),
  createdAt: when("created_at").notNull().defaultNow(),
});

// The creators' group chat.
export const messages = pgTable("messages", {
  id: uuid().primaryKey().defaultRandom(),
  userId: text("user_id").notNull(),
  body: text().notNull(),
  reports: jsonb().notNull().default([]), // accounts that reported it
  createdAt: when("created_at").notNull().defaultNow(),
}, (t) => [index("messages_created_idx").on(t.createdAt)]);

// Answers to the four style forms, so people only fill them in once. The page (quiz.js) decides what's inside.
export const styles = pgTable("styles", {
  userId: text("user_id").primaryKey(),
  answers: jsonb().notNull(),
  updatedAt: when("updated_at").notNull().defaultNow(),
});

// The Tote Challenge: stamps, shells, looks and the clothes someone listed. The page (game.js) decides what's inside.
export const games = pgTable("games", {
  userId: text("user_id").primaryKey(),
  state: jsonb().notNull(),
  updatedAt: when("updated_at").notNull().defaultNow(),
});

// The latest price seen for each product. The usual price is in data.js.
export const prices = pgTable("prices", {
  productId: text("product_id").primaryKey(),
  price: numeric({ precision: 8, scale: 2, mode: "number" }).notNull(),
  source: text().notNull(), // "store" (checked automatically) or "desk" (typed in at /desk)
  changedAt: when("changed_at").notNull().defaultNow(),
  checkedAt: when("checked_at").notNull().defaultNow(),
});

// Links that earn glo a cut, pasted in at /desk. A product without one uses the ordinary link in data.js.
export const storeLinks = pgTable("store_links", {
  productId: text("product_id").primaryKey(),
  url: text().notNull(),
  updatedAt: when("updated_at").notNull().defaultNow(),
});

/* ---------- Brands ---------- */
// One row per brand account. The statuses are the same as for creators.
export const brands = pgTable("brands", {
  userId: text("user_id").primaryKey(),
  id: uuid().notNull().unique().defaultRandom(), // the one other people see
  status: text().notNull().default("draft"),
  name: text().notNull(),
  site: text().notNull(), // their website, such as example.com
  about: text().notNull(),
  code: text().notNull(),
  found: jsonb(), // what the last check read on their website
  report: jsonb(),
  reasons: jsonb().notNull().default([]),
  ticket: text(),
  checks: jsonb().notNull().default([]),
  productChecks: jsonb("product_checks").notNull().default([]), // when the agent last looked at their products
  page: jsonb().notNull().default({}),
  decidedBy: text("decided_by"),
  decidedAt: when("decided_at"),
  createdAt: when("created_at").notNull().defaultNow(),
});

// Products that brands add. "draft" is what the brand saved last, and "live" is the version shoppers see.
// status: checking (the agent is looking), live, fix (sent back to the brand), waiting (for the glo team), stopped (by the glo team)
export const brandProducts = pgTable("brand_products", {
  id: text().primaryKey(), // "b-" and a uuid, so it never clashes with an id in data.js
  userId: text("user_id").notNull(),
  draft: jsonb().notNull(),
  live: jsonb(),
  status: text().notNull(),
  report: jsonb(),
  reasons: jsonb().notNull().default([]),
  ticket: text(),
  sentAt: when("sent_at").notNull().defaultNow(),
  createdAt: when("created_at").notNull().defaultNow(),
}, (t) => [index("brand_products_user_idx").on(t.userId)]);

// Brand deals and ambassador spots. Only approved creators see them.
export const deals = pgTable("deals", {
  id: uuid().primaryKey().defaultRandom(),
  userId: text("user_id").notNull(),
  kind: text().notNull(), // paid, gifted or ambassador
  title: text().notNull(),
  body: text().notNull(),
  pay: text().notNull(),
  open: boolean().notNull().default(true),
  reports: jsonb().notNull().default([]),
  createdAt: when("created_at").notNull().defaultNow(),
}, (t) => [index("deals_user_idx").on(t.userId)]);

// status: sent, accepted, declined, ended
export const dealApplications = pgTable("deal_applications", {
  id: uuid().primaryKey().defaultRandom(),
  dealId: uuid("deal_id").notNull(),
  creatorUserId: text("creator_user_id").notNull(),
  note: text().notNull(),
  status: text().notNull().default("sent"),
  createdAt: when("created_at").notNull().defaultNow(),
  decidedAt: when("decided_at"),
}, (t) => [uniqueIndex("deal_applications_one_each").on(t.dealId, t.creatorUserId), index("deal_applications_creator_idx").on(t.creatorUserId)]);

// Private messages between one brand and one creator.
export const talks = pgTable("talks", {
  id: uuid().primaryKey().defaultRandom(),
  brandUserId: text("brand_user_id").notNull(),
  creatorUserId: text("creator_user_id").notNull(),
  blockedBy: text("blocked_by"), // "brand" or "creator"
  brandSeen: when("brand_seen"),
  creatorSeen: when("creator_seen"),
  createdAt: when("created_at").notNull().defaultNow(),
}, (t) => [uniqueIndex("talks_one_each").on(t.brandUserId, t.creatorUserId), index("talks_creator_idx").on(t.creatorUserId)]);

export const letters = pgTable("letters", {
  id: uuid().primaryKey().defaultRandom(),
  talkId: uuid("talk_id").notNull(),
  side: text().notNull(), // who wrote it: "brand" or "creator"
  body: text().notNull(),
  reported: boolean().notNull().default(false),
  createdAt: when("created_at").notNull().defaultNow(),
}, (t) => [index("letters_talk_idx").on(t.talkId, t.createdAt)]);
