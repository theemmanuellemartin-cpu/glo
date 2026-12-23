// The approved creators that everyone can see.
import { partnersOf } from "../lib/brands.js";
import { forEveryone, publicCreators } from "../lib/creators.js";

export default async () => {
  const partners = await partnersOf();
  const list = (await publicCreators()).map((row) => {
    const { ambassador, pays } = partners(row.userId), page = forEveryone(row);
    return { ...page, ambassador, looks: page.looks.map((l) => ({ ...l, paid: l.paid || l.items.some(pays) })) }; // a look with a partner's product is always labeled
  });
  return Response.json(list, { headers: { "cache-control": "public, max-age=0, must-revalidate" } });
};

export const config = { path: "/api/creators", method: "GET" };
