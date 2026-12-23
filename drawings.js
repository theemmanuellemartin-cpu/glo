// Original drawings, made in code. --c is the main color of each one.
const SYMBOLS = {
  tint: '<rect x="24" y="7" width="12" height="17" rx="3" fill="#fbf9f5"/><path d="M21 24h18l1 22a7 7 0 0 1-7 7h-6a7 7 0 0 1-7-7Z"/>',
  stick: '<path d="M22 22v-8c0-7 16-7 16 0v8Z"/><rect x="19" y="22" width="22" height="31" rx="6" fill="#fbf9f5"/><path d="M19 32h22" fill="none"/>',
  tube: '<path d="M17 8h26l-4 34H21Z"/><path d="M17 12h26" fill="none"/><rect x="22" y="42" width="16" height="11" rx="3" fill="#fbf9f5"/>',
  drop: '<rect x="25" y="6" width="10" height="21" rx="4" fill="#fbf9f5"/><path d="M22 27h16a4 4 0 0 1 4 4v18a4 4 0 0 1-4 4H22a4 4 0 0 1-4-4V31a4 4 0 0 1 4-4Z"/>',
  bottle: '<rect x="23" y="7" width="14" height="13" rx="3" fill="#fbf9f5"/><rect x="18" y="20" width="24" height="33" rx="6"/>',
  pump: '<path d="M30 17v-7H19" fill="none"/><rect x="24" y="16" width="12" height="7" rx="2" fill="#fbf9f5"/><rect x="15" y="23" width="30" height="31" rx="7"/><path d="M15 34h30v10H15Z" fill="#fbf9f5"/>',
  oil: '<path d="M26 14V8c0-4 8-4 8 0v6Z" fill="#fbf9f5"/><rect x="23" y="14" width="14" height="8" rx="2" fill="#fbf9f5"/><path d="M24 22h12c0 6 8 6 8 14v12a6 6 0 0 1-6 6H22a6 6 0 0 1-6-6V36c0-8 8-8 8-14Z"/>',
  curl: '<path d="M12 45C10 8 50 8 48 45c0 9-9 9-9 0 1-21-19-21-18 0 0 9-9 9-9 0Z"/><path d="M12 37h9M39 37h9M17 24l6 5M43 24l-6 5" fill="none"/>',
  tee: '<path d="M21 10 6 18l5 13 7-3v24h24V28l7 3 5-13-15-8c-3 6-15 6-18 0Z"/>',
  hoodie: '<path d="M20 13 9 19 5 47l8 2 4-15v19h26V34l4 15 8-2-4-28-11-6Z"/><path d="M20 13c0-11 20-11 20 0 0 5-6 9-10 9s-10-4-10-9ZM22 41h16l3 8H19Z"/><path d="M27 22v8M33 22v8" fill="none"/>',
  jeans: '<path d="M18 7h24l5 46H33l-3-29-3 29H13Z"/><path d="M17 13h26M30 7v12" fill="none"/>',
  clip: '<path d="M8 38C12 14 48 14 52 38l-5 9-5-7-5 8-7-8-7 8-5-8-5 7Z"/><path d="M15 33c6-10 24-10 30 0" fill="none"/>',
  studs: '<path d="M18 40c-9-3-13-10-11-16 3-9 19-9 22 0 2 6-2 13-11 16ZM42 48c-9-3-13-10-11-16 3-9 19-9 22 0 2 6-2 13-11 16Z"/><path d="M18 40V19M18 40l-7-15M18 40l7-15M42 48V27M42 48l-7-15M42 48l7-15" fill="none"/>',
  shades: '<path d="M5 23h50l-3 12c-2 9-17 9-19 0l-1-6h-4l-1 6c-2 9-17 9-19 0Z"/><path d="m13 28-2 6M39 28l-2 6" fill="none" stroke="#fbf9f5"/>',
  bag: '<path d="M15 28C15 0 45 0 45 28" fill="none"/><rect x="9" y="24" width="42" height="29" rx="7"/><path d="M9 34h42M26 34v6h8v-6" fill="none"/>',
  sneaker: '<path d="M6 24c5 3 10 2 13-3l14 10c5 4 12 3 18 6 3 2 4 4 3 8H6Z"/><path d="M6 41h48v4a3 3 0 0 1-3 3H9a3 3 0 0 1-3-3Z" fill="#e2c9a6"/><path d="m24 31 4-4M29 35l4-4" fill="none"/>',
};
document.getElementById("drawings").innerHTML = '<svg width="0" height="0" aria-hidden="true">' +
  Object.entries(SYMBOLS).map(([k, v]) => `<symbol id="${k}" viewBox="0 0 60 60">${v}</symbol>`).join("") + "</svg>";

const art = (p, cls = "") => `<svg class="art ${cls}" viewBox="0 0 60 60" style="--c:${p.c}" aria-hidden="true"><use href="#${p.art}"/></svg>`;

// The logo is drawn, not typed. The three letters sit close together on purpose.
const LOGO = (cls = "") => `<svg class="logo ${cls}" viewBox="0 0 254 216" role="img" aria-label="glo"><g fill="none" stroke="currentColor" stroke-width="21" stroke-linecap="round"><circle cx="58" cy="106" r="45"/><path d="M103 64v96c0 30-20 45-46 45-16 0-28-4-37-13M132 13v138"/><circle cx="198" cy="106" r="45" fill="var(--pink)"/></g></svg>`;

const BADGES = {
  sun: '<circle cx="40" cy="40" r="13"/><path d="M40 14v6M40 60v6M14 40h6M60 40h6M22 22l4 4M54 54l4 4M58 22l-4 4M26 54l-4 4"/>',
  shell: '<path d="M40 60C24 56 16 44 18 34c4-16 40-16 44 0 2 10-6 22-22 26ZM40 60V23M40 60 27 26M40 60l13-34"/>',
  heart: '<path d="M40 60C25 50 18 43 18 34c0-13 18-15 22-3 4-12 22-10 22 3 0 9-7 16-22 26Z"/>',
  wave: '<path d="M14 34c9-10 17-10 26 0s17 10 26 0M14 48c9-10 17-10 26 0s17 10 26 0"/>',
};

function hairBack(s) {
  if (s === "long") return '<path d="M19 66C14 28 22 14 40 14s26 14 21 52Z"/>';
  if (s === "bob") return '<path d="M20 50C16 26 24 14 40 14s24 12 20 36Z"/>';
  if (s === "curly") return '<path d="M22 56c-9-1-10-11-5-15-5-6-1-14 5-15 0-9 10-14 18-11 8-3 18 2 18 11 6 1 10 9 5 15 5 4 4 14-5 15Z"/>';
  if (s === "bun") return '<circle cx="40" cy="12" r="8"/><path d="M25 38c-3-16 5-22 15-22s18 6 15 22Z"/>';
  if (s === "scarf") return '<path d="M18 70C16 30 22 13 40 13s24 17 22 57Z"/>';
  return '<path d="M25 36c-4-15 5-21 15-21s19 6 15 21Z"/>';
}
function avatar(l, cls = "") {
  if (l.badge) return `<svg class="avatar ${cls}" viewBox="0 0 80 80" aria-hidden="true"><circle cx="40" cy="40" r="40" fill="${l.bg}"/><g fill="none" stroke="#3b352f" stroke-width="3" stroke-linecap="round" stroke-linejoin="round">${BADGES[l.badge]}</g></svg>`;
  const scarf = l.hair === "scarf";
  return `<svg class="avatar ${cls}" viewBox="0 0 80 80" aria-hidden="true"><circle cx="40" cy="40" r="40" fill="${l.bg}"/>
  <g fill="${l.hc}">${hairBack(l.hair)}</g>
  <path d="M15 71c4-10 13-13 25-13s21 3 25 13a40 40 0 0 1-50 0Z" fill="${l.top}"/>
  ${scarf ? `<path d="M26 40c0 26 28 26 28 0v20c-8 8-20 8-28 0Z" fill="${l.hc}"/>` : `<path d="M35 48v11c0 5 10 5 10 0V48" fill="${l.skin}"/>`}
  <path d="M27 36c0-15 26-15 26 0 0 12-6 18-13 18s-13-6-13-18Z" fill="${l.skin}"/>
  ${scarf ? "" : `<path d="M26 37c0-18 28-18 28 0-4-3-7-6-8-10-5 5-13 6-16 5-2 1-3 3-4 5Z" fill="${l.hc}"/>`}
  <g fill="none" stroke="#3b352f" stroke-width="1.8" stroke-linecap="round"><path d="M35 39h.01M45 39h.01M37 46c2 1.800 4 1.800 6 0"/></g></svg>`;
}

// Tote: back handle, then items (HTML), then front.
const TOTE_BACK = '<svg class="tote-back" viewBox="0 0 400 420" aria-hidden="true"><path d="M125 210C125 78 275 78 275 210" fill="none" stroke="#c9bfb2" stroke-width="11"/></svg>';
const TOTE_FRONT = `<svg class="tote-front" viewBox="0 0 400 420" aria-hidden="true"><g stroke="#3b352f" stroke-width="2" stroke-linejoin="round">
  <path d="M34 205h332l-26 190a18 18 0 0 1-18 15H78a18 18 0 0 1-18-15Z" fill="#fbf9f5"/>
  <path d="M42 262h316l-6 44H48ZM54 350h292l-6 45a18 18 0 0 1-18 15H78a18 18 0 0 1-18-15Z" fill="#f3dad7"/>
  <path d="M112 268v-52C112 88 288 88 288 216v52h-14v-52c0-108-148-108-148 0v52Z" fill="#e8c3b6"/></g></svg>`;

const ICONS = {
  home: '<path d="m4 11 8-7 8 7v8a1 1 0 0 1-1 1h-5v-6h-4v6H5a1 1 0 0 1-1-1Z"/>',
  creators: '<path d="m12 4 2.300 4.900 5.200.7-3.800 3.700.9 5.300L12 16l-4.600 2.600.9-5.300-3.800-3.700 5.200-.7Z"/>',
  basket: '<path d="M4 10h16l-1.500 9a1.500 1.500 0 0 1-1.500 1H7a1.500 1.500 0 0 1-1.500-1ZM8 13V9a4 4 0 0 1 8 0v4"/>',
  friends: '<circle cx="9" cy="9" r="3.500"/><path d="M3 19c0-7 12-7 12 0M15.500 6a3 3 0 0 1 0 6M17 14.500c2.500.5 4 2 4 4.500"/>',
  me: '<circle cx="12" cy="8.500" r="4"/><path d="M4.500 20c0-8 15-8 15 0"/>',
  tryon: '<path d="M4 8h3.500L9 5.500h6L16.500 8H20v11H4Z"/><circle cx="12" cy="13" r="3.500"/>',
  back: '<path d="M19 12H5m6-6-6 6 6 6"/>',
};
const icon = (n) => `<svg class="icon" viewBox="0 0 24 24" aria-hidden="true">${ICONS[n]}</svg>`;
