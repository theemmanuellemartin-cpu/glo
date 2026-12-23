// The products and people in data.js, for the server. That file is also loaded by the page, so there's one list to edit.
import "../../data.js";

export const { PRODUCTS, PEOPLE } = globalThis.GLO;
export const CREATORS = PEOPLE.filter((p) => p.kind === "creator");
// Ids that start with "b-" are products that brands added. The page leaves out any that are gone.
const BRAND_ID = /^b-[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$/;
export const productIds = (list) => (Array.isArray(list) ? [...new Set(list)].filter((id) => BRAND_ID.test(id) || PRODUCTS.some((p) => p.id === id)) : []);
