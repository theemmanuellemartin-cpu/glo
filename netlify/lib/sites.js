// Reads a brand's website or product page. The address comes from a stranger, so only ordinary public websites are opened.
import { lookup } from "node:dns/promises";
import { BlockList, isIP } from "node:net";

const HEADERS = { "user-agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0 Safari/537.36", "accept-language": "en-US,en;q=0.9", accept: "text/html,text/plain" };
const MAX_BYTES = 1_500_000, HOST = /^(?=.{4,100}$)(?:[a-z0-9](?:[a-z0-9-]*[a-z0-9])?\.)+(?:[a-z]{2,}|xn--[a-z0-9-]+)$/;
// Sites that many people share, so owning a page or an email there proves nothing about the site.
const SHARED = /(^|\.)(gmail|googlemail|outlook|hotmail|live|msn|yahoo|ymail|icloud|me|mac|aol|proton|protonmail|pm|gmx|mail|zoho|yandex|hey|fastmail|duck|instagram|tiktok|youtube|facebook|x|twitter|pinterest|linktr|linkedin|amazon|etsy|ebay|walmart|target|sephora|ulta|depop|poshmark|google|myshopify|shopify|wixsite|squarespace|wordpress|blogspot|github|netlify|vercel)\.[a-z.]+$/;
// Two lists, because a rule for IPv4 addresses written the IPv6 way would match every IPv4 address.
const inside4 = new BlockList(), inside6 = new BlockList();
for (const [ip, bits] of [["0.0.0.0", 8], ["10.0.0.0", 8], ["100.64.0.0", 10], ["127.0.0.0", 8], ["169.254.0.0", 16], ["172.16.0.0", 12], ["192.0.0.0", 24], ["192.168.0.0", 16], ["198.18.0.0", 15], ["224.0.0.0", 3]]) inside4.addSubnet(ip, bits, "ipv4");
for (const [ip, bits] of [["::", 96], ["::ffff:0:0", 96], ["64:ff9b::", 96], ["fc00::", 7], ["fe80::", 10], ["ff00::", 8]]) inside6.addSubnet(ip, bits, "ipv6");
const isPublic = ({ address }) => !(isIP(address) === 6 ? inside6.check(address, "ipv6") : inside4.check(address, "ipv4"));

export const bare = (host) => host.toLowerCase().replace(/^www\./, "");
export const within = (host, site) => bare(host) === site || bare(host).endsWith(`.${site}`);
// Accepts "example.com" or a pasted link. Returns null when it isn't a website a brand could own.
export function cleanSite(text) {
  const t = String(text ?? "").trim(); if (!t) return null;
  try { const h = bare(new URL(/^[a-z]+:\/\//i.test(t) ? t : `https://${t}`).hostname); return HOST.test(h) && !SHARED.test(h) ? h : null; } catch { return null; }
}
export function cleanLink(text) {
  try { const u = new URL(String(text ?? "").trim()); return u.protocol === "https:" && !u.username && !u.password && !u.port && HOST.test(u.hostname) && u.href.length <= 1000 ? u : null; } catch { return null; }
}

async function open(address) {
  let url = address;
  for (let hop = 0; hop < 6; hop++) {
    const u = cleanLink(url); if (!u) throw new Error("not a public web address");
    if (!(await lookup(u.hostname, { all: true })).every(isPublic)) throw new Error("not a public web address");
    const r = await fetch(u, { headers: HEADERS, redirect: "manual", signal: AbortSignal.timeout(12_000) });
    const next = r.status >= 300 && r.status < 400 && r.headers.get("location"); if (next) { await r.body?.cancel(); url = new URL(next, u).href; continue; }
    if (!r.ok || !/text\/(html|plain)|xhtml/.test(r.headers.get("content-type") || "")) { await r.body?.cancel(); throw new Error(`status ${r.status}`); }
    const parts = []; let size = 0; for await (const part of r.body) { parts.push(part); size += part.length; if (size > MAX_BYTES) break; }
    return { url: u.href, host: u.hostname, html: Buffer.concat(parts).toString("utf8") };
  }
  throw new Error("too many redirects");
}
const NAMED = { amp: "&", lt: "<", gt: ">", quot: '"', apos: "'", nbsp: " " };
const words = (s, max) => String(s ?? "").replace(/<[^>]*>/g, " ").replace(/&(?:#(\d+)|#x([0-9a-f]+)|(\w+));/gi, (m, d, x, n) => { const c = d ? +d : x ? parseInt(x, 16) : 0; return n ? NAMED[n.toLowerCase()] ?? " " : c > 31 && c < 0x10ffff ? String.fromCodePoint(c) : " "; }).replace(/\s+/g, " ").trim().slice(0, max);
function outline(html) {
  const meta = html.match(/<meta[^>]+(?:name|property)=["'](?:og:)?description["'][^>]*>/i)?.[0].match(/content=(["'])(.*?)\1/is)?.[2];
  const body = html.replace(/<(script|style|noscript|svg|template)\b[\s\S]*?<\/\1>/gi, " ").replace(/<!--[\s\S]*?-->/g, " ").replace(/^[\s\S]*?<body[^>]*>/i, " ");
  return { title: words(html.match(/<title[^>]*>([\s\S]*?)<\/title>/i)?.[1], 200), description: words(meta, 400), text: words(body, 3500) };
}

// The brand's home page, and whether the code is on it or in a file called glo.txt.
export async function readSite(site, code) {
  const seen = async (path) => { for (const host of [site, `www.${site}`]) { try { return await open(`https://${host}${path}`); } catch (error) { console.warn(`${host}${path} not read:`, error.message); } } return null; };
  const [home, file] = await Promise.all([seen("/"), seen("/glo.txt")]);
  const has = (p) => Boolean(p && within(p.host, site) && p.html.toUpperCase().includes(code)); // a page they were sent on to doesn't count
  return { hasCode: has(home) || has(file), ...(home ? outline(home.html) : { problem: "unreadable" }) };
}
export async function readPage(link) {
  try {
    const p = await open(link);
    return { url: p.url, ...outline(p.html), prices: [...new Set([...p.html.matchAll(/"(?:price|lowPrice)"\s*:\s*"?(\d+(?:\.\d+)?)/g)].map((m) => Number(m[1])))].slice(0, 8) };
  } catch (error) { console.warn("Product page not read:", error.message); return { problem: "unreadable" }; }
}
