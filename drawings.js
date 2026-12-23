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
  jacket: '<path d="M21 9 8 16 4 47l9 2 3-18v23h28V31l3 18 9-2-4-31-13-7-9 7Z"/><path d="M30 16v38M21 9l4 12 5-5 5 5 4-12" fill="none"/><path d="M20 39h6M34 39h6" fill="none"/>',
  skirt: '<path d="M19 12h22l10 38H9Z"/><path d="M18 18h24M24 24l-4 26M36 24l4 26" fill="none"/>',
  shorts: '<path d="M16 12h28l5 32H33l-3-15-3 15H11Z"/><path d="M15 18h30M30 12v10" fill="none"/>',
  dress: '<path d="M22 6v7c0 4 16 4 16 0V6l5 2-2 18 9 28H10l9-28L17 8Z"/><path d="M19 26h22" fill="none"/>',
  scallop: '<path d="M30 53C14 47 5 34 8 23 13 6 47 6 52 23c3 11-6 24-22 30Z"/><path d="M30 53V11M30 53 20 13M30 53l10-40M30 53 11 21M30 53l19-32" fill="none"/><path d="M22 48h16l3 7H19Z"/>',
  cockle: '<path d="M30 54C10 42 4 29 9 19c4-9 17-9 21 1 4-10 17-10 21-1 5 10-1 23-21 35Z"/><path d="M30 20v34M14 21c1 11 8 22 16 33M46 21c-1 11-8 22-16 33M22 17c1 13 4 25 8 37M38 17c-1 13-4 25-8 37" fill="none"/>',
  sanddollar: '<circle cx="30" cy="30" r="23"/><g fill="#fbf9f5">' + [0, 72, 144, 216, 288].map((r) => `<ellipse cx="30" cy="19" rx="3.500" ry="7.500" transform="rotate(${r} 30 30)"/>`).join("") + '</g><circle cx="30" cy="30" r="1.500"/>',
  cowrie: '<ellipse cx="30" cy="30" rx="18" ry="24"/><path d="M31 11c-6 11-6 27 0 38" fill="none" stroke-width="2.200"/><path d="M28 17h-5M26.500 23h-5M26 30h-5M26.500 37h-5M28 43h-5M29 17h5M28 23h5M27 30h5M28 37h5M29 43h5" fill="none"/>',
  conch: '<path d="M30 4c3 4 5 7 6 11 11 2 18 9 16 18-2 11-14 12-20 24-3-11-18-13-21-23-2-9 5-16 13-19 1-4 3-7 6-11Z"/><path d="M24 15c4 3 8 3 12 0M13 25c10 7 26 7 37 0M32 33c-7 2-9 9-1 21M32 33c7 0 12-1 18-3" fill="none"/>',
  moonsnail: '<path d="M53 35c0 13-12 19-25 19C14 54 6 45 6 33 6 18 18 8 31 8c12 0 20 8 20 18"/><path d="M53 35c-1-8-9-12-16-9-8 3-9 12-3 16 7 4 15 0 19-7Z" fill="#fbf9f5"/><path d="M34 42C22 44 16 36 18 28c2-7 10-10 16-7 4 2 5 6 3 5M27 29c0-2 4-3 5 0" fill="none"/>',
  starfish: '<path d="M30 6c4 0 5 4 7 14 11-1 15 0 16 3 1 4-3 6-11 12 4 9 6 14 3 17-4 2-7-2-15-8-8 6-11 10-15 8-3-3-1-8 3-17C10 29 6 27 7 23c1-3 5-4 16-3 2-10 3-14 7-14Z"/><path d="M30 13v10M46 25l-9 4M40 45l-5-8M20 45l5-8M14 25l9 4" fill="none" stroke-dasharray="1 4"/>',
  pearl: '<path d="M7 25C9 5 51 5 53 25c-6-5-40-5-46 0Z"/><path d="M5 32c3 30 47 30 50 0-10 5-40 5-50 0Z"/><path d="M30 57 18 38M30 57l12-19M30 57V38" fill="none"/><circle cx="30" cy="29" r="8.500" fill="#fff"/><path d="M26 27c1-2 2-3 4-3" fill="none"/>',
  sneaker: '<path d="M6 24c5 3 10 2 13-3l14 10c5 4 12 3 18 6 3 2 4 4 3 8H6Z"/><path d="M6 41h48v4a3 3 0 0 1-3 3H9a3 3 0 0 1-3-3Z" fill="#e2c9a6"/><path d="m24 31 4-4M29 35l4-4" fill="none"/>',
};
document.getElementById("drawings").innerHTML = '<svg width="0" height="0" aria-hidden="true">' +
  Object.entries(SYMBOLS).map(([k, v]) => `<symbol id="${k}" viewBox="0 0 60 60">${v}</symbol>`).join("") + "</svg>";

// A product's photo if it has one, or else its drawing.
const art = (p, cls = "") => p.photo ? `<img class="art photo ${cls}" src="products/${p.id}.webp" width="480" height="480" alt="" decoding="sync">` : `<svg class="art ${cls}" viewBox="0 0 60 60" style="--c:${p.c}" aria-hidden="true"><use href="#${p.art}"/></svg>`;

// The logo is drawn, not typed. The three letters sit close together on purpose, and the tail of the g ends in a spark.
const LOGO = (cls = "") => `<svg class="logo ${cls}" viewBox="-10 0 264 252" role="img" aria-label="glo"><g fill="none" stroke="currentColor" stroke-width="21" stroke-linecap="round" stroke-linejoin="round"><circle cx="58" cy="106" r="45"/><path d="M103 64v100c0 28-13 44-35 47M132 13v138"/><circle cx="198" cy="106" r="45" fill="var(--pink)"/><path d="M74 199.500C65 201.500 58 203.500 46 206v12c10 2 18 3.300 26 3.400Z" fill="currentColor" stroke="none"/><path d="M40.300 178c4 22 11 29 33 33-22 4-29 11-33 33-4-22-11-29-33-33 22-4 29-11 33-33Z" fill="var(--pink)" stroke-width="12"/></g></svg>`;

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
  shop: '<path d="M5 10v9a1 1 0 0 0 1 1h12a1 1 0 0 0 1-1v-9M3.500 9 5.500 4h13l2 5a2.800 2.800 0 0 1-5.600 0 2.900 2.900 0 0 1-5.800 0 2.800 2.800 0 0 1-5.600 0ZM10 20v-5h4v5"/>',
  search: '<circle cx="11" cy="11" r="6.500"/><path d="m16 16 4.500 4.500"/>',
  basket: '<path d="M4 10h16l-1.500 9a1.500 1.500 0 0 1-1.500 1H7a1.500 1.500 0 0 1-1.500-1ZM8 13V9a4 4 0 0 1 8 0v4"/>',
  friends: '<circle cx="9" cy="9" r="3.500"/><path d="M3 19c0-7 12-7 12 0M15.500 6a3 3 0 0 1 0 6M17 14.500c2.500.5 4 2 4 4.500"/>',
  me: '<circle cx="12" cy="8.500" r="4"/><path d="M4.500 20c0-8 15-8 15 0"/>',
  tryon: '<path d="M4 8h3.500L9 5.500h6L16.500 8H20v11H4Z"/><circle cx="12" cy="13" r="3.500"/>',
  membership: '<path d="M4 7h16v3.500a1.500 1.500 0 0 0 0 3V17H4v-3.500a1.500 1.500 0 0 0 0-3Z"/><path d="M14.500 7v2M14.500 11v2M14.500 15v2"/>',
  drops: '<path d="M12.500 4H20v7.500l-8 8a1.500 1.500 0 0 1-2 0L4.500 14a1.500 1.500 0 0 1 0-2Z"/><path d="M12 9.500v5.500m-2.500-2.300L12 15l2.500-2.300M16.800 7.200h.01"/>',
  shades: '<circle cx="9" cy="9" r="5"/><circle cx="15" cy="9" r="5"/><circle cx="12" cy="14.5" r="5"/>',
  lock: '<rect x="5" y="11" width="14" height="9" rx="2.500"/><path d="M8 11V8a4 4 0 0 1 8 0v3"/>',
  plus: '<path d="M12 5v14M5 12h14"/>',
  play: '<path d="M12 21C5.500 18.500 2.500 13.500 3.500 9.500 5.500 3 18.500 3 20.500 9.500c1 4-2 9-8.500 11.500ZM12 21V5M12 21 7.500 5.700M12 21l4.500-15.300"/>',
  studio: '<path d="M4 20c3 0 5-1 5-3.500a2.500 2.500 0 0 0-5 0c0 1.500-.5 2.500-1.500 3ZM8 14.500 18 4.500a1.800 1.800 0 0 1 2.500 2.500l-10 10"/>',
  questions: '<path d="M4 5h16v11h-8l-4.500 4V16H4Z"/><path d="M10 9c0-2.500 4-2.500 4 0 0 1.300-2 1.300-2 2.700M12 13.700h.01"/>',
  chat: '<path d="M3 5h12v8H8l-3 3v-3H3Z"/><path d="M18 9h3v8h-2v3l-3-3H9.500v-1.500"/>',
  brands: '<path d="M4 10 5.500 4.500h13L20 10M5 10v9.500h14V10M4 10a2.700 2.700 0 0 0 5.300 0 2.700 2.700 0 0 0 5.400 0A2.700 2.700 0 0 0 20 10ZM10 19.500V15h4v4.500"/>',
  deals: '<path d="M4 8h16v11H4ZM9 8V5h6v3M4 12.500h16M12 11.500v2.500"/>',
  mail: '<path d="M4 6h16v12H4ZM4.500 7l7.500 6 7.500-6"/>',
  close: '<path d="M7 7l10 10M17 7 7 17"/>',
  back: '<path d="M19 12H5m6-6-6 6 6 6"/>',
};
// The same picture, but only fetched when it’s about to be seen. For long lists.
const lazy = (p) => art(p).replace("<img", '<img loading="lazy"');
const icon = (n) => `<svg class="icon" viewBox="0 0 24 24" aria-hidden="true">${ICONS[n]}</svg>`;
