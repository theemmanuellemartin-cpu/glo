// Looks for price drops every hour, a few products at a time, so each one is checked once a day. Netlify only runs this on the live site.
import { checkPrices, dueAt } from "../lib/prices.js";

export default async () => { const { found } = await checkPrices(dueAt(new Date().getUTCHours())); console.log(`Prices found: ${found}`); };

export const config = { schedule: "0 * * * *" };
