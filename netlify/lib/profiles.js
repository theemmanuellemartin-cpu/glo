// Reads a public YouTube or TikTok profile: who it belongs to, how many followers it has and what its bio says.
// Each number comes from one exact place in the page that the account's owner can't write to.
// Instagram hides profiles from visitors who aren't logged in, so those are left to a person.
export const PLATFORMS = {
  youtube: { name: "YouTube", hosts: ["youtube.com"], url: (h) => `https://www.youtube.com/@${h}`, read: youtube, where: "channel description" },
  tiktok: { name: "TikTok", hosts: ["tiktok.com"], url: (h) => `https://www.tiktok.com/@${h}`, read: tiktok, where: "bio" },
  instagram: { name: "Instagram", hosts: ["instagram.com"], url: (h) => `https://www.instagram.com/${h}/`, read: null, where: "bio" },
};
const HANDLE = /^[a-z0-9](?:[a-z0-9._-]{0,38}[a-z0-9_-])?$|^_[a-z0-9._-]{1,39}$/;
const HEADERS = { "user-agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0 Safari/537.36", "accept-language": "en-US,en;q=0.9", accept: "text/html" };

// Accepts "@name", "name" or a pasted link. Returns null when it isn't a username.
export function cleanHandle(platform, text) {
  let h = String(text ?? "").trim();
  if (/[/:]/.test(h)) {
    try {
      const u = new URL(/^https?:\/\//i.test(h) ? h : `https://${h}`), host = u.hostname.replace(/^(www|m)\./, "");
      if (!PLATFORMS[platform].hosts.includes(host)) return null;
      h = u.pathname.split("/")[1] || "";
      if (platform !== "instagram" && !h.startsWith("@")) return null;
    } catch { return null; }
  }
  h = h.replace(/^@/, "").toLowerCase();
  return HANDLE.test(h) ? h : null;
}

async function page(url) {
  const r = await fetch(url, { headers: HEADERS, signal: AbortSignal.timeout(20_000) });
  return { status: r.status, html: r.ok ? await r.text() : "" };
}
const SIZES = { "": 1, k: 1e3, thousand: 1e3, m: 1e6, million: 1e6, b: 1e9, billion: 1e9 };
export function countIn(text) {
  const m = String(text ?? "").trim().match(/^([\d.,]+)\s?(k|m|b|thousand|million|billion)? subscribers?(?:, [\d.,]+\s?\w* videos?)?$/i);
  return m ? Math.round(Number(m[1].replace(/,/g, "")) * SIZES[(m[2] || "").toLowerCase()]) : null;
}

async function youtube(handle) {
  const { status, html } = await page(`https://www.youtube.com/@${encodeURIComponent(handle)}?hl=en&gl=US`);
  if (status === 404) return { problem: "missing" };
  const json = html.match(/var ytInitialData = (\{.*?\});<\/script>/s)?.[1]; if (!json) return { problem: "unreadable" };
  const d = JSON.parse(json), about = d.metadata?.channelMetadataRenderer;
  if (!about || about.vanityChannelUrl?.split("/@")[1]?.toLowerCase() !== handle) return { problem: "unreadable" };
  // The row under the channel's name, which YouTube fills in: "@handle", "12M subscribers", "308 videos".
  const rows = d.header?.pageHeaderRenderer?.content?.pageHeaderViewModel?.metadata?.contentMetadataViewModel?.metadataRows || [];
  const parts = rows.flatMap((r) => r.metadataParts || []);
  const followers = parts.map((p) => countIn(p.accessibilityLabel) ?? countIn(p.text?.content)).find((n) => n !== null) ?? null;
  return { title: about.title || "", bio: about.description || "", followers };
}

async function tiktok(handle) {
  const { status, html } = await page(`https://www.tiktok.com/@${encodeURIComponent(handle)}`);
  if (status === 404) return { problem: "missing" };
  const json = html.match(/<script id="__UNIVERSAL_DATA_FOR_REHYDRATION__"[^>]*>(.*?)<\/script>/s)?.[1]; if (!json) return { problem: "unreadable" };
  const d = JSON.parse(json).__DEFAULT_SCOPE__?.["webapp.user-detail"], u = d?.userInfo?.user, s = d?.userInfo?.stats;
  if (d?.statusCode === 10221) return { problem: "missing" };
  if (!u || u.uniqueId?.toLowerCase() !== handle) return { problem: "unreadable" };
  if (u.privateAccount) return { problem: "private" };
  return { title: u.nickname || "", bio: u.signature || "", followers: Number.isFinite(s?.followerCount) ? s.followerCount : null, verified: u.verified === true, videos: s?.videoCount, likes: s?.heart };
}

export async function readProfile({ platform, handle }) {
  const p = PLATFORMS[platform], base = { platform, handle };
  if (!p?.read) return { ...base, problem: "login" };
  try { return { ...base, ...(await p.read(handle)) }; }
  catch (error) { console.warn(`${p.name} profile not read:`, error.message); return { ...base, problem: "unreadable" }; }
}
