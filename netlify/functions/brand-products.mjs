// The products brands added that passed the check, for everyone to see.
import { publicProducts } from "../lib/brands.js";

export default async () => Response.json(await publicProducts(), { headers: { "cache-control": "public, max-age=0, must-revalidate" } });

export const config = { path: "/api/brand-products", method: "GET" };
