// The team's page at /desk: decide on creators and brands, answer questions, add links that earn a cut and update prices. Only members of the site's Netlify team can open it.
import { redirectToSignIn } from "@netlify/access";
import { verifyRequestOrigin } from "@netlify/identity";
import { desc, eq } from "drizzle-orm";
import { db } from "../../db/index.js";
import { prices, questions } from "../../db/schema.js";
import { brandAction, BRAND_NOTES, brandSections, shopProducts } from "../lib/desk-brands.js";
import { creatorAction, CREATOR_NOTES, creatorNames, creatorSections } from "../lib/desk-creators.js";
import { allLinks, linkFrom, removeLink, saveLink } from "../lib/links.js";
import { checkPrices, oldest, savePrice } from "../lib/prices.js";
import { PEOPLE, PRODUCTS } from "../lib/shop.js";
import { payments } from "../lib/stripe.js";

const UUID = /^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$/;
const esc = (s) => String(s).replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);
const day = (d) => d.toLocaleDateString("en-US", { month: "short", day: "numeric", timeZone: "UTC" });
const money = (n) => `$${n.toFixed(2)}`;
const HEADERS = { "content-type": "text/html; charset=utf-8", "cache-control": "private, no-store", "x-robots-tag": "noindex", "x-frame-options": "DENY" };
const back = (note) => new Response(null, { status: 303, headers: { location: `/desk?note=${note}`, "cache-control": "private, no-store" } });
const NOTES = { answered: "Answer sent.", deleted: "Question deleted.", price: "Price saved.", badprice: "That price looks wrong. Check it and try again.", empty: "Write an answer first.", link: "Link saved. glo now uses it and tells people it earns a cut.", nolink: "Link removed. glo uses the ordinary store link again.", badlink: "That link can’t be used. Copy the whole link, starting with https://.", plainlink: "That’s the ordinary store page, so it wouldn’t earn anything. Paste the link your affiliate program made.", ...CREATOR_NOTES, ...BRAND_NOTES };

async function save(req) {
  try { verifyRequestOrigin(req); } catch { return new Response("Forbidden", { status: 403, headers: { "cache-control": "private, no-store" } }); }
  const f = await req.formData(), id = String(f.get("id") || ""), action = f.get("do");
  if (action === "check") { const { found, missed } = await checkPrices(await oldest(8)); return back(`checked-${found}-${found + missed.length}`); }
  if (action === "price") {
    const p = PRODUCTS.find((x) => x.id === id), price = Math.round(Number(f.get("price")) * 100) / 100;
    if (!p || !(price > 0 && price < 1000)) return back("badprice");
    await savePrice(p, price, "desk"); return back("price");
  }
  if (action === "link" || action === "unlink") {
    const p = [...PRODUCTS, ...(await shopProducts())].find((x) => x.id === id); if (!p) return back("badlink");
    if (action === "unlink") { await removeLink(p); return back("nolink"); }
    const { url, problem } = linkFrom(f.get("link"), p); if (problem) return back(problem);
    await saveLink(p, url); return back("link");
  }
  if (!UUID.test(id)) return back("");
  const creator = await creatorAction(action, id); if (creator !== null) return back(creator);
  const brand = await brandAction(action, id); if (brand !== null) return back(brand);
  if (action === "delete") { await db.delete(questions).where(eq(questions.id, id)); return back("deleted"); }
  const answer = String(f.get("answer") || "").trim().slice(0, 1000); if (!answer) return back("empty");
  await db.update(questions).set({ answer, answeredAt: new Date() }).where(eq(questions.id, id)); return back("answered");
}

const questionCard = (names) => (q) => `<li><p class="fine">For ${esc(names.get(q.creator)?.name || PEOPLE.find((p) => p.id === q.creator)?.name || "someone who left")}, ${day(q.createdAt)}${q.passedOn ? ". <b>They passed this on to you.</b>" : ""}</p><p>${esc(q.body)}</p>
  <form method="post"><input type="hidden" name="id" value="${q.id}"><label for="a-${q.id}">Answer</label><textarea id="a-${q.id}" name="answer" maxlength="1000" rows="3">${esc(q.answer || "")}</textarea>
  <div class="row"><button class="btn small" name="do" value="answer">${q.answer ? "Update answer" : "Send answer"}</button><button class="btn small quiet" name="do" value="delete">Delete question</button></div></form></li>`;
const priceRow = (p, now) => `<tr><th scope="row">${esc(p.brand)} ${esc(p.name)}<br><a href="${esc(p.url)}" target="_blank" rel="noopener noreferrer">Open store</a></th><td>${money(p.price)}</td>
  <td>${now ? `${money(now.price)}${now.price < p.price ? " <b>Drop</b>" : ""}<br><span class="fine">${day(now.checkedAt)}, ${now.source === "store" ? "automatic" : "by hand"}</span>` : "Not checked"}</td>
  <td><form method="post" class="set"><input type="hidden" name="id" value="${p.id}"><input name="price" type="number" step="0.01" min="0.01" max="999" required aria-label="New price for ${esc(p.name)}"><button class="btn small quiet" name="do" value="price">Save</button></form></td></tr>`;

const linkRow = (p, url) => `<li><h3>${esc(p.name)}</h3><p>${esc((p.store || p.brand).replace(/\.$/, ""))}. ${url ? `<b>Earns a cut.</b> <a href="${esc(url)}" target="_blank" rel="noopener">Test the link</a>` : `Ordinary link. <a href="${esc(p.url)}" target="_blank" rel="noopener noreferrer">Open the store page</a>`}</p>
  <form method="post"><input type="hidden" name="id" value="${p.id}"><label for="l-${p.id}">Your link<span class="sr"> for ${esc(p.name)}</span></label><input id="l-${p.id}" name="link" type="url" maxlength="2000" autocomplete="off" placeholder="https://" value="${esc(url || "")}"><div class="row"><button class="btn small" name="do" value="link">Save link</button>${url ? `<button class="btn small quiet" name="do" value="unlink">Remove link</button>` : ""}</div></form></li>`;

export default async (req, context) => {
  if (!context.user) return redirectToSignIn({ redirectPath: "/desk" });
  if (req.method === "POST") return save(req);
  const asked = await db.select().from(questions).orderBy(desc(questions.createdAt)).limit(200);
  const known = new Map((await db.select().from(prices)).map((r) => [r.productId, r]));
  const links = await allLinks(), everything = [...PRODUCTS, ...(await shopProducts())], byStore = [...everything].sort((a, b) => (a.store || a.brand).localeCompare(b.store || b.brand)), earning = everything.filter((p) => links[p.id]).length;
  const note = new URL(req.url).searchParams.get("note") || "", checked = note.match(/^checked-(\d+)-(\d+)$/);
  const text = checked ? `Found ${checked[1]} of ${checked[2]} prices.` : NOTES[note] || "";
  // Real creators answer their own questions, unless they pass one on.
  const names = await creatorNames(), theirs = (q) => !q.passedOn && names.get(q.creator)?.status === "approved", card = questionCard(names);
  const open = asked.filter((q) => !q.answer && !theirs(q)), sent = asked.filter((q) => !q.answer && theirs(q)), done = asked.filter((q) => q.answer);
  return new Response(`<!DOCTYPE html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>glo desk</title><link rel="icon" href="/icons/icon-1.svg"><link rel="stylesheet" href="/styles.css">
<style>main{max-width:860px;margin:auto;padding:28px 20px 80px}main>section{margin-top:44px}h4{margin:16px 0 4px;font-size:1rem;font-weight:600}.said{white-space:pre-wrap;overflow-wrap:anywhere}.facts{display:flex;flex-wrap:wrap;gap:10px 28px;margin-top:12px}.facts dt{font-size:.9rem;font-weight:400;color:var(--soft)}.facts dd{font-weight:600}details{margin-top:14px}summary{min-height:44px;padding:10px 0;cursor:pointer;font-weight:500}.said{margin-top:10px}main .notes li{margin-top:6px;padding:0 0 0 18px;border-radius:0;background:linear-gradient(var(--ink),var(--ink)) 0 .75em/9px 1.5px no-repeat;overflow-wrap:anywhere}li{margin-top:14px;padding:18px 20px;border-radius:22px;background:var(--shell)}form{margin-top:12px}textarea{margin-bottom:10px}.wrap{overflow-x:auto}table{width:100%;margin-top:14px;border-collapse:collapse}th,td{padding:12px 10px 12px 0;border-bottom:1px solid var(--line);text-align:left;vertical-align:top;font-weight:400}input[name=link]{display:block;width:100%;min-height:48px;margin:6px 0 10px;padding:0 16px;border:1.5px solid var(--edge);border-radius:16px;background:var(--sand);font:inherit}.set{display:flex;gap:6px;margin:0}.set input[name=price]{width:96px;min-height:44px;padding:0 12px;border:1.5px solid var(--edge);border-radius:99px;font:inherit}</style></head>
<body><main><h1>glo desk</h1><p>Only your Netlify team can see this page.</p>${text ? `<p class="banner" role="status">${text}</p>` : ""}
<p class="banner">${payments() ? "Stripe is connected. Memberships are charged for real, unless this copy of the site uses a test key." : "Payments are off. Memberships are practice only until STRIPE_SECRET_KEY is set."}</p>
${await creatorSections()}
${await brandSections()}
<section><h2>Questions to answer (${open.length})</h2>${open.length ? `<ul>${open.map(card).join("")}</ul>` : "<p>None right now.</p>"}${sent.length ? `<details><summary>Waiting for a creator to answer (${sent.length})</summary><ul>${sent.map(card).join("")}</ul></details>` : ""}</section>
<section><h2>Links that earn a cut (${earning} of ${everything.length})</h2><p>Join a store’s affiliate program, make a link to the product there, then paste it here. Without your link, people can still buy, but glo earns nothing. The program shows your sales and pays you.</p><details><summary>Add or change links</summary><ul>${byStore.map((p) => linkRow(p, links[p.id])).join("")}</ul></details></section>
<section><h2>Prices</h2><p>A price below the usual one shows members a drop. The usual price is in data.js. Store prices are checked by themselves once a day.</p><form method="post"><button class="btn small" name="do" value="check">Check the 8 oldest prices now</button></form>
<div class="wrap"><table><thead><tr><th scope="col">Product</th><th scope="col">Usual</th><th scope="col">Now</th><th scope="col">Set by hand</th></tr></thead><tbody>${PRODUCTS.map((p) => priceRow(p, known.get(p.id))).join("")}</tbody></table></div></section>
${done.length ? `<section><h2>Answered</h2><ul>${done.map(card).join("")}</ul></section>` : ""}</main></body></html>`, { headers: HEADERS });
};

export const config = { path: "/desk", method: ["GET", "POST"] };
