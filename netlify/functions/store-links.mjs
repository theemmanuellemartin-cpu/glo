// The links that earn glo a cut, for the page to use.
import { allLinks } from "../lib/links.js";

export default async () => Response.json(await allLinks(), { headers: { "cache-control": "public, max-age=0, must-revalidate" } });

export const config = { path: "/api/store-links", method: "GET" };
