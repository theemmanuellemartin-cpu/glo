// Memberships are Stripe subscriptions. With no STRIPE_SECRET_KEY, joining is practice only and nobody is charged.
import Stripe from "stripe";

export const PLANS = {
  1: { cents: 199, lookup: "glo_level_1_monthly_199", name: "glo Level 1: unlimited try-ons" },
  2: { cents: 499, lookup: "glo_level_2_monthly_499", name: "glo Level 2: the runway" },
};
export const payments = () => Boolean(process.env.STRIPE_SECRET_KEY);
let client;
const stripe = () => (client ||= new Stripe(process.env.STRIPE_SECRET_KEY, { httpClient: Stripe.createFetchHttpClient(), maxNetworkRetries: 1, timeout: 15000 }));
const missing = (error) => error?.code === "resource_missing";

// The two prices are made in Stripe the first time they're needed.
async function priceFor(level) {
  const plan = PLANS[level], find = async () => (await stripe().prices.list({ lookup_keys: [plan.lookup], active: true, limit: 1 })).data[0];
  const found = await find(); if (found) return found;
  try {
    return await stripe().prices.create({
      currency: "usd", unit_amount: plan.cents, recurring: { interval: "month" }, lookup_key: plan.lookup,
      metadata: { glo_level: String(level) }, product_data: { name: plan.name },
    });
  } catch (error) { const other = await find(); if (other) return other; throw error; } // two people joined at once
}

const LIVE = ["active", "trialing", "past_due"];
const levelOf = (sub) => Number(sub.items.data[0]?.price?.metadata?.glo_level) || 0;
async function currentSubscription(customer) {
  const { data } = await stripe().subscriptions.list({ customer, status: "all", limit: 20 });
  return data.filter((s) => LIVE.includes(s.status) && levelOf(s)).sort((a, b) => levelOf(b) - levelOf(a))[0];
}
export async function readSubscription(customer) {
  let sub;
  try { sub = await currentSubscription(customer); } catch (error) { if (!missing(error)) throw error; }
  if (!sub) return { level: 0, status: null, renewsAt: null, ending: false };
  const end = sub.items.data[0].current_period_end ?? sub.current_period_end;
  return { level: levelOf(sub), status: sub.status, renewsAt: end ? new Date(end * 1000) : null, ending: Boolean(sub.cancel_at_period_end || sub.cancel_at) };
}

// Finds the account's Stripe customer, or makes one. Test and live keys have separate customers.
export async function customerFor(user, saved) {
  if (saved) {
    try { const c = await stripe().customers.retrieve(saved); if (!c.deleted) return c.id; } catch (error) { if (!missing(error)) throw error; }
  }
  return (await stripe().customers.create({ email: user.email, metadata: { glo_user: user.id } })).id;
}

// Where to pay. Someone who already has a membership goes to Stripe's "confirm the change" page, so they never pay twice.
export async function joinLink(customer, level, { site, adult }) {
  const price = await priceFor(level), sub = await currentSubscription(customer);
  if (sub) {
    const session = await stripe().billingPortal.sessions.create({
      customer, configuration: await portalSettings("switch"), return_url: `${site}/?joined=1`,
      flow_data: {
        type: "subscription_update_confirm", after_completion: { type: "redirect", redirect: { return_url: `${site}/?joined=1` } },
        subscription_update_confirm: { subscription: sub.id, items: [{ id: sub.items.data[0].id, price: price.id, quantity: 1 }] },
      },
    });
    return session.url;
  }
  const open = await stripe().checkout.sessions.list({ customer, status: "open", limit: 10 });
  await Promise.all(open.data.map((s) => stripe().checkout.sessions.expire(s.id).catch(() => {}))); // only the newest link works
  const session = await stripe().checkout.sessions.create({
    mode: "subscription", customer, line_items: [{ price: price.id, quantity: 1 }],
    success_url: `${site}/?joined=1`, cancel_url: `${site}/#membership`,
    ...(adult ? {} : {
      custom_fields: [{ key: "adult", type: "text", label: { type: "custom", custom: "Parent or guardian’s full name" } }],
      custom_text: { submit: { message: "A parent or guardian must complete this payment. It renews every month until it’s canceled in glo." } },
    }),
  });
  return session.url;
}
export const manageLink = async (customer, site) => (await stripe().billingPortal.sessions.create({ customer, configuration: await portalSettings("manage"), return_url: `${site}/#membership` })).url;

// Stripe's own page for canceling and changing the card. "switch" also allows changing level.
async function portalSettings(kind) {
  const tag = `${kind}-1`, { data } = await stripe().billingPortal.configurations.list({ active: true, limit: 100 });
  const found = data.find((c) => c.metadata?.glo === tag); if (found) return found.id;
  const plans = kind === "switch" ? await Promise.all([1, 2].map(priceFor)) : [];
  const made = await stripe().billingPortal.configurations.create({
    metadata: { glo: tag }, business_profile: { headline: "Your glo membership" },
    features: {
      payment_method_update: { enabled: true }, invoice_history: { enabled: true }, subscription_cancel: { enabled: true, mode: "at_period_end" },
      ...(plans.length ? { subscription_update: { enabled: true, default_allowed_updates: ["price"], proration_behavior: "always_invoice", products: plans.map((p) => ({ product: typeof p.product === "string" ? p.product : p.product.id, prices: [p.id] })) } } : {}),
    },
  });
  return made.id;
}

// Used when an account is deleted. Removing the customer also ends their subscription straight away.
export async function forgetCustomer(id) {
  try { await stripe().customers.del(id); } catch (error) { if (!missing(error)) throw error; }
}
