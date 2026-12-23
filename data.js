// Everything you can edit without touching the app: products, example people and looks.

// Real products. Prices are regular US prices seen in December 2026 and will change.
// "art" picks the drawing. "wear" is what the try-on shows. "for" lists the quiz answers it suits (see quiz.js). No brand here is a partner of glo.
const PRODUCTS = [
  { id: "rhode-tint", brand: "rhode", name: "Peptide Lip Tint", price: 20, cat: "makeup", art: "tint", c: "#cf8f86", wear: "lips", vibes: ["clean", "classic"], for: ["just starting", "a little", "lip color", "barely there", "every day"], url: "https://www.rhodeskin.com/collections/lips" },
  { id: "rhode-blush", brand: "rhode", name: "Pocket Blush", price: 25, cat: "makeup", art: "stick", c: "#e3a097", wear: "blush", vibes: ["clean", "glam"], for: ["a little", "blush", "dewy", "weekends"], url: "https://www.rhodeskin.com/products/pocket-blush-sprinkle" },
  { id: "sf-balm", brand: "Summer Fridays", name: "Lip Butter Balm", price: 24, cat: "makeup", art: "tube", c: "#e8b7a6", wear: "lips", vibes: ["clean", "cozy"], for: ["just starting", "soft lips", "lip color", "barely there", "every day", "one or two"], url: "https://www.sephora.com/product/summer-fridays-lip-butter-balm-P455936", store: "Sephora" },
  { id: "rare-blush", brand: "Rare Beauty", name: "Soft Pinch Liquid Blush", price: 25, cat: "makeup", art: "drop", c: "#dc8f92", wear: "blush", vibes: ["glam"], for: ["a full look", "blush", "bold", "special events"], url: "https://www.sephora.com/product/rare-beauty-by-selena-gomez-soft-pinch-liquid-blush-P97989778", store: "Sephora" },
  { id: "elf-blush", brand: "e.l.f.", name: "Camo Liquid Blush", price: 8, cat: "makeup", art: "drop", c: "#e59c8c", wear: "blush", vibes: ["glam", "classic", "clean"], for: ["just starting", "a little", "blush", "every day", "weekends"], url: "https://www.elfcosmetics.com/" },
  { id: "elf-halo", brand: "e.l.f.", name: "Halo Glow Liquid Filter", price: 15, cat: "makeup", art: "bottle", c: "#ecd2b8", wear: "glow", vibes: ["clean", "glam"], for: ["a full look", "glow", "dewy", "special events"], url: "https://www.elfcosmetics.com/halo-glow-liquid-filter/300211.html" },
  { id: "elf-grip", brand: "e.l.f.", name: "Power Grip Primer", price: 11, cat: "makeup", art: "bottle", c: "#d9e0dc", vibes: ["glam"], for: ["a full look", "makeup that lasts", "bold", "special events"], url: "https://www.elfcosmetics.com/" },
  { id: "cerave", brand: "CeraVe", name: "Hydrating Facial Cleanser, 12 oz", price: 13.79, cat: "skincare", art: "pump", c: "#dfe5e8", vibes: ["clean", "sporty", "cozy"], for: ["dry", "in between", "washing my face", "one or two", "three or more", "fragrance-free please"], url: "https://www.target.com/p/cerave-hydrating-facial-cleanser-for-normal-to-dry-skin-fragrance-free-12oz/-/A-13977968", store: "Target" },
  { id: "supergoop", brand: "Supergoop!", name: "Mini Unseen Sunscreen SPF 50", price: 19, cat: "skincare", art: "tube", c: "#f0dca8", vibes: ["clean", "sporty", "classic"], for: ["sun protection", "one or two", "three or more", "sports"], url: "https://www.sephora.com/product/supergoop-mini-unseen-sunscreen-spf-50-invisible-sun-protection-for-face-P515111", store: "Sephora" },
  { id: "kitsch", brand: "Kitsch", name: "Satin Heatless Curling Set", price: 18, cat: "hair", art: "curl", c: "#e9c4c0", wear: "waves", vibes: ["cozy", "glam", "classic"], for: ["straight", "wavy", "heatless curls", "quick styles", "medium", "long", "I take my time", "at home"], url: "https://www.mykitsch.com/collections/satin-heatless-curling-set" },
  { id: "gisou", brand: "Gisou", name: "Mini Honey Infused Hair Oil", price: 25, cat: "hair", art: "oil", c: "#e6bd7c", vibes: ["clean", "glam"], for: ["shine", "less frizz", "under 5 minutes", "about 15 minutes", "medium", "long", "a scent is fine"], url: "https://www.sephora.com/product/gisou-mini-honey-infused-hair-oil-P462353", store: "Sephora" },
  { id: "uniqlo-tee", brand: "Uniqlo", name: "AIRism Cotton T-Shirt", price: 19.9, cat: "clothing", art: "tee", c: "#fbf9f5", wear: "tee", vibes: ["clean", "classic", "street", "sporty"], for: ["tees", "relaxed", "neutrals", "school"], url: "https://www.uniqlo.com/us/en/women/tops/t-shirts" },
  { id: "hco-hoodie", brand: "Hollister", name: "Feel Good Oversized Hoodie", price: 44.95, cat: "clothing", art: "hoodie", c: "#e9c9c6", wear: "hoodie", vibes: ["cozy", "street"], for: ["hoodies", "baggy", "relaxed", "pinks", "school", "at home"], url: "https://www.hollisterco.com/shop/us/womens-sweatshirts-sweatshirts-and-sweatpants" },
  { id: "aerie-hoodie", brand: "OFFLINE by Aerie", name: "ChillUp Hoodie", price: 59.95, cat: "clothing", art: "hoodie", c: "#66718a", wear: "hoodie", vibes: ["sporty", "cozy"], for: ["hoodies", "relaxed", "blues", "sports", "at home"], url: "https://www.ae.com/us/en/p/aerie/tops/sweatshirts-hoodies/offline-by-aerie-chillup-hoodie/2164_2160_890" },
  { id: "hco-jeans", brand: "Hollister", name: "High-Rise Baggy Jeans", price: 49.95, cat: "clothing", art: "jeans", c: "#a9b9c8", wear: "jeans", fit: "baggy", vibes: ["street", "cozy", "clean"], for: ["jeans", "baggy", "blues", "school"], url: "https://www.hollisterco.com/shop/us/womens" },
  { id: "levis", brand: "Levi’s", name: "Ribcage Straight Ankle Jeans", price: 98, cat: "clothing", art: "jeans", c: "#6f84a0", wear: "jeans", fit: "straight", vibes: ["classic", "clean"], for: ["jeans", "fitted", "blues", "going out"], url: "https://www.levi.com/US/en_US/clothing/women/jeans/straight/ribcage-straight-ankle-womens-jeans/p/726930163" },
  { id: "samba", brand: "adidas", name: "Samba OG", price: 100, cat: "clothing", art: "sneaker", c: "#fbf9f5", wear: "sneakers", vibes: ["street", "sporty", "classic"], for: ["sneakers", "neutrals", "school", "sports"], url: "https://www.adidas.com/us/samba_og" },
  { id: "kitsch-clip", brand: "Kitsch", name: "Arched Claw Clip", price: 10, cat: "hair", art: "clip", c: "#ecb9b6", vibes: ["clean", "cozy", "classic"], for: ["hair clips", "quick styles", "under 5 minutes", "medium", "long", "pinks", "school"], url: "https://www.mykitsch.com/products/recycled-plastic-large-arched-clip-soft-pink" },
  { id: "pv-studs", brand: "Pura Vida", name: "Seashell Stud Earrings", price: 16, cat: "clothing", art: "studs", c: "#eccb86", vibes: ["clean", "glam", "classic"], for: ["jewelry", "going out", "neutrals"], url: "https://www.puravidabracelets.com/products/seashell-stud-earrings" },
  { id: "goodr", brand: "goodr", name: "It’s All Gravy Sunglasses", price: 30, cat: "clothing", art: "shades", c: "#a9866a", vibes: ["sporty", "street"], for: ["sunglasses", "sun protection", "sports", "neutrals"], url: "https://goodr.com/products/its-all-gravy" },
  { id: "herschel", brand: "Herschel", name: "Heritage Crossbody", price: 45, cat: "clothing", art: "bag", c: "#b9b39a", vibes: ["street", "classic", "sporty"], for: ["bags", "neutrals", "school", "going out"], url: "https://www.herschel.com/products/herschel-heritage-crossbody-twill" },
];

const VIBES = ["clean", "cozy", "street", "glam", "classic", "sporty"];
const CATS = ["hair", "skincare", "makeup", "clothing"];
const GOALS = ["easy school looks", "simple skincare", "first makeup kit", "getting event ready", "refreshing my closet"];

// Made-up people. Swap in real creators only with their written permission.
// "spend" is the most a typical look from this person costs. "for" lists the quiz answers they suit.
const PEOPLE = [
  { id: "mara", kind: "creator", name: "Mara Vale", bio: "Five-minute mornings. Glowy skin, soft lips, good jeans.", vibes: ["clean", "classic"], cats: ["skincare", "makeup"], goals: ["easy school looks", "simple skincare"], spend: 80, for: ["under 5 minutes", "one or two", "barely there", "dewy", "every day", "relaxed", "neutrals", "school", "glow", "jeans"], look: { skin: "#e9c7ab", hair: "long", hc: "#6b4a36", top: "#fbf9f5", bg: "#f3dad7" } },
  { id: "theo", kind: "creator", name: "Theo Lin", bio: "Baggy fits and one pair of shoes worn with everything.", vibes: ["street", "sporty"], cats: ["clothing"], goals: ["refreshing my closet", "easy school looks"], spend: 200, for: ["short", "under 5 minutes", "baggy", "neutrals", "blues", "school", "sports", "jeans", "sneakers", "tees"], look: { skin: "#efd0b0", hair: "short", hc: "#2f2925", top: "#a9b9c8", bg: "#e4dfd7" } },
  { id: "zuri", kind: "creator", name: "Zuri Bell", bio: "Soft glam and heatless curls for big days and boring ones.", vibes: ["glam", "classic"], cats: ["hair", "makeup"], goals: ["getting event ready", "first makeup kit"], spend: 100, for: ["curly", "coily", "heatless curls", "I take my time", "a full look", "blush", "bold", "special events", "weekends", "going out", "pinks"], look: { skin: "#8f5f43", hair: "curly", hc: "#2b211d", top: "#dc8f92", bg: "#f0cfc6" } },
  { id: "noa", kind: "creator", name: "Noa Reyes", bio: "Everything I pick has to cost less than a week of lunches.", vibes: ["cozy", "clean"], cats: ["makeup", "skincare", "hair", "clothing"], goals: ["first makeup kit", "easy school looks", "simple skincare"], spend: 45, for: ["quick styles", "about 15 minutes", "washing my face", "just starting", "a little", "relaxed", "at home", "hoodies", "fitted", "hair clips"], look: { skin: "#c99870", hair: "bob", hc: "#40302a", top: "#e9c9c6", bg: "#ebe0d2" } },
  { id: "ivy", kind: "friend", name: "Ivy", bio: "Will always vote for the hoodie.", vibes: ["cozy", "street"], cats: ["clothing", "hair"], goals: ["easy school looks"], spend: 60, look: { skin: "#f0d3bd", hair: "bun", hc: "#a8673f", top: "#e8c3b6", bg: "#e4dfd7" } },
  { id: "sam", kind: "friend", name: "Sam", bio: "Trying to own fewer, better things.", vibes: ["classic", "sporty"], cats: ["clothing", "skincare"], goals: ["refreshing my closet"], spend: 120, look: { skin: "#a87350", hair: "short", hc: "#2b211d", top: "#66718a", bg: "#f3dad7" } },
  { id: "amina", kind: "friend", name: "Amina", bio: "Here for blush and honest opinions.", vibes: ["glam", "clean"], cats: ["makeup", "skincare"], goals: ["first makeup kit"], spend: 50, look: { skin: "#d2a27c", hair: "scarf", hc: "#d9a7a0", top: "#d9a7a0", bg: "#ebe0d2" } },
];

const LOOKS = [
  { id: "l1", by: "mara", title: "Soft school day", items: ["uniqlo-tee", "elf-halo", "rhode-tint"] },
  { id: "l2", by: "mara", title: "Two-step morning", items: ["cerave", "supergoop", "sf-balm"] },
  { id: "l3", by: "theo", title: "Baggy and easy", items: ["uniqlo-tee", "hco-jeans", "samba"] },
  { id: "l4", by: "theo", title: "Cold walk to class", items: ["aerie-hoodie", "hco-jeans"] },
  { id: "l5", by: "zuri", title: "Picture day", items: ["kitsch", "rare-blush", "elf-halo", "rhode-tint"] },
  { id: "l6", by: "zuri", title: "Curls and blush", items: ["kitsch", "gisou", "rhode-blush"] },
  { id: "l7", by: "noa", title: "The under-$40 look", items: ["uniqlo-tee", "elf-blush", "elf-grip"] },
  { id: "l8", by: "noa", title: "Sunday reset", items: ["cerave", "kitsch"] },
  { id: "l9", by: "ivy", title: "Hoodie, obviously", items: ["hco-hoodie", "hco-jeans"] },
  { id: "l10", by: "sam", title: "Same jeans, all week", items: ["levis", "uniqlo-tee"] },
  { id: "l11", by: "amina", title: "Just enough blush", items: ["elf-blush", "sf-balm", "elf-halo"] },
];

const POLLS = [
  { id: "p1", by: "ivy", q: "First day back. Which one?", a: ["hco-hoodie", "hco-jeans"], b: ["uniqlo-tee", "hco-jeans", "samba"], votes: { sam: "b", amina: "a" } },
  { id: "p2", by: "amina", q: "Cousin’s party makeup?", a: ["rare-blush", "rhode-tint"], b: ["elf-blush", "elf-halo", "sf-balm"], votes: { ivy: "b" } },
];
