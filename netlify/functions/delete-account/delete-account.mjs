// Deletes the account of whoever is logged in, and nobody else's.
import { getUser, admin, verifyRequestOrigin } from "./identity.mjs";

export default async (req) => {
  try { verifyRequestOrigin(req); } catch { return new Response("Forbidden", { status: 403 }); }
  const user = await getUser();
  if (!user) return new Response("Log in first", { status: 401 });
  try {
    await admin.deleteUser(user.id);
    return new Response(null, { status: 204 });
  } catch (error) {
    console.error("Account deletion failed:", error.message);
    return new Response("Could not delete the account", { status: 502 });
  }
};

export const config = { path: "/api/delete-account", method: "POST" };
