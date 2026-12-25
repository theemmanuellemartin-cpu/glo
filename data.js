// Everything you can edit without touching the app: products, example people and looks.

// Real products. Prices are regular US prices seen in December 2026 and will change.
// "photo: true" shows products/<id>.webp, a cutout of the store's own photo. Most are cut out; ones with a scene behind them have rounded corners. Without it, "art" picks a drawing. "wear" is what the try-on shows. "for" lists the quiz answers it suits (see quiz.js). No brand here has approved glo.
// "url" is the ordinary store page. Links that earn glo a cut are added at /desk.
// "check: true" means the daily price check can read the price at "url". Other prices are updated by hand at /desk.
const PRODUCTS = [
  { id: "rhode-tint", brand: "rhode", name: "Peptide Lip Tint", price: 20, cat: "makeup", art: "tint", photo: true, c: "#cf8f86", wear: "lips", vibes: ["clean", "classic"], for: ["just starting", "a little", "lip color", "barely there", "every day"], url: "https://www.rhodeskin.com/products/peptide-lip-tint", check: true },
  { id: "rhode-blush", brand: "rhode", name: "Pocket Blush", price: 25, cat: "makeup", art: "stick", photo: true, c: "#e3a097", wear: "blush", vibes: ["clean", "glam"], for: ["a little", "blush", "dewy", "weekends"], url: "https://www.rhodeskin.com/products/pocket-blush-sprinkle", check: true },
  { id: "sf-balm", brand: "Summer Fridays", name: "Lip Butter Balm", price: 24, cat: "makeup", art: "tube", photo: true, c: "#e8b7a6", wear: "lips", vibes: ["clean", "cozy"], for: ["just starting", "soft lips", "lip color", "barely there", "every day", "one or two"], url: "https://www.sephora.com/product/summer-fridays-lip-butter-balm-P455936", store: "Sephora", check: true },
  { id: "rare-blush", brand: "Rare Beauty", name: "Soft Pinch Liquid Blush", price: 25, cat: "makeup", art: "drop", photo: true, c: "#dc8f92", wear: "blush", vibes: ["glam"], for: ["a full look", "blush", "bold", "special events"], url: "https://www.sephora.com/product/rare-beauty-by-selena-gomez-soft-pinch-liquid-blush-P97989778", store: "Sephora", check: true },
  { id: "elf-blush", brand: "e.l.f.", name: "Camo Liquid Blush", price: 8, cat: "makeup", art: "drop", photo: true, c: "#e59c8c", wear: "blush", vibes: ["glam", "classic", "clean"], for: ["just starting", "a little", "blush", "every day", "weekends"], url: "https://www.elfcosmetics.com/products/camo-liquid-blush" },
  { id: "elf-halo", brand: "e.l.f.", name: "Halo Glow Liquid Filter", price: 15, cat: "makeup", art: "bottle", photo: true, c: "#ecd2b8", wear: "glow", vibes: ["clean", "glam"], for: ["a full look", "glow", "dewy", "special events"], url: "https://www.elfcosmetics.com/halo-glow-liquid-filter/300211.html", check: true },
  { id: "elf-grip", brand: "e.l.f.", name: "Power Grip Primer", price: 11, cat: "makeup", art: "bottle", photo: true, c: "#d9e0dc", vibes: ["glam"], for: ["a full look", "makeup that lasts", "bold", "special events"], url: "https://www.elfcosmetics.com/products/power-grip-primer" },
  { id: "cerave", brand: "CeraVe", name: "Hydrating Facial Cleanser, 12 oz", price: 13.79, cat: "skincare", art: "pump", photo: true, c: "#dfe5e8", vibes: ["clean", "sporty", "cozy"], for: ["dry", "in between", "washing my face", "one or two", "three or more", "fragrance-free please"], url: "https://www.target.com/p/cerave-hydrating-facial-cleanser-for-normal-to-dry-skin-fragrance-free-12oz/-/A-13977968", store: "Target" },
  { id: "supergoop", brand: "Supergoop!", name: "Mini Unseen Sunscreen SPF 50", price: 19, cat: "skincare", art: "tube", photo: true, c: "#f0dca8", vibes: ["clean", "sporty", "classic"], for: ["sun protection", "one or two", "three or more", "sports"], url: "https://www.sephora.com/product/supergoop-mini-unseen-sunscreen-spf-50-invisible-sun-protection-for-face-P515111", store: "Sephora", check: true },
  { id: "kitsch", brand: "Kitsch", name: "Satin Heatless Curling Set", price: 18, cat: "hair", art: "curl", photo: true, c: "#e9c4c0", wear: "waves", vibes: ["cozy", "glam", "classic"], for: ["straight", "wavy", "heatless curls", "quick styles", "medium", "long", "I take my time", "at home"], url: "https://www.mykitsch.com/products/satin-heatless-curling-set", check: true },
  { id: "gisou", brand: "Gisou", name: "Mini Honey Infused Hair Oil", price: 25, cat: "hair", art: "oil", photo: true, c: "#e6bd7c", vibes: ["clean", "glam"], for: ["shine", "less frizz", "under 5 minutes", "about 15 minutes", "medium", "long", "a scent is fine"], url: "https://www.sephora.com/product/gisou-mini-honey-infused-hair-oil-P462353", store: "Sephora", check: true },
  { id: "uniqlo-tee", brand: "Uniqlo", name: "AIRism Cotton T-Shirt", price: 19.9, cat: "clothing", art: "tee", photo: true, c: "#fbf9f5", wear: "tee", vibes: ["clean", "classic", "street", "sporty"], for: ["tees", "relaxed", "neutrals", "school"], url: "https://www.uniqlo.com/us/en/products/E465755-000/00" },
  { id: "samba", brand: "adidas", name: "Samba OG", price: 100, cat: "clothing", art: "sneaker", photo: true, c: "#fbf9f5", wear: "sneakers", vibes: ["street", "sporty", "classic"], for: ["sneakers", "neutrals", "school", "sports"], url: "https://www.adidas.com/us/samba-og-shoes/B75806.html" },
  { id: "kitsch-clip", brand: "Kitsch", name: "Arched Claw Clip", price: 10, cat: "hair", art: "clip", photo: true, c: "#ecb9b6", vibes: ["clean", "cozy", "classic"], for: ["hair clips", "quick styles", "under 5 minutes", "medium", "long", "pinks", "school"], url: "https://www.mykitsch.com/products/recycled-plastic-large-arched-clip-soft-pink", check: true },
  { id: "pv-studs", brand: "Pura Vida", name: "Seashell Stud Earrings", price: 16, cat: "clothing", art: "studs", photo: true, c: "#d3d2cd", vibes: ["clean", "glam", "classic"], for: ["jewelry", "going out", "neutrals"], url: "https://www.puravidabracelets.com/products/seashell-stud-earrings", check: true },
  { id: "goodr", brand: "goodr", name: "It’s All Gravy Sunglasses", price: 30, cat: "clothing", art: "shades", photo: true, c: "#4fb4dc", vibes: ["sporty", "street"], for: ["sunglasses", "sun protection", "sports", "blues"], url: "https://goodr.com/products/its-all-gravy", check: true },
  { id: "herschel", brand: "Herschel", name: "Heritage Crossbody", price: 45, cat: "clothing", art: "bag", photo: true, c: "#4a484a", vibes: ["street", "classic", "sporty"], for: ["bags", "neutrals", "school", "going out"], url: "https://www.herschel.com/products/herschel-heritage-crossbody-twill", check: true },

  // Popular on TikTok and Pinterest, added December 23, 2026.
  { id: "comfrt-hoodie", brand: "Comfrt", name: "Pastel Hoodie", price: 39, cat: "clothing", art: "hoodie", photo: true, c: "#f3c3c4", wear: "hoodie", vibes: ["cozy", "street"], for: ["hoodies", "baggy", "relaxed", "pinks", "school", "at home"], url: "https://comfrt.com/products/pastel-collection", check: true },
  { id: "wf-hoodie", brand: "White Fox", name: "Offstage Hoodie", price: 69.99, cat: "clothing", art: "hoodie", photo: true, c: "#6f7d99", wear: "hoodie", vibes: ["cozy", "sporty", "street"], for: ["hoodies", "baggy", "relaxed", "blues", "school", "at home"], url: "https://www.whitefoxboutique.com/products/offstage-hoodie-ocean", check: true },
  { id: "pp-hoodie", brand: "Princess Polly", name: "Azelle Oversized Hoodie", price: 65, cat: "clothing", art: "hoodie", photo: true, c: "#d5d8dc", wear: "hoodie", vibes: ["cozy", "clean", "street"], for: ["hoodies", "baggy", "neutrals", "school", "weekends"], url: "https://us.princesspolly.com/products/azelle-oversized-hoodie-grey-marle", check: true },
  { id: "madhappy", brand: "Madhappy", name: "Classics Fleece Hoodie", price: 175, cat: "clothing", art: "hoodie", photo: true, c: "#e3cfe0", wear: "hoodie", vibes: ["cozy", "street", "sporty"], for: ["hoodies", "relaxed", "pinks", "at home"], url: "https://www.madhappy.com/products/classics-fleece-hoodie-lilac-mist", check: true },
  { id: "ed-zip", brand: "Edikted", name: "Diva Zip Up Hoodie", price: 44, cat: "clothing", art: "hoodie", photo: true, c: "#f3bfd9", vibes: ["cozy", "street", "glam"], for: ["hoodies", "relaxed", "pinks", "school", "going out"], url: "https://edikted.com/products/s25338_light-pink", check: true },
  { id: "parke-mock", brand: "Parke", name: "Varsity Mockneck Sweatshirt", price: 130, cat: "clothing", art: "hoodie", photo: true, c: "#f0cfcf", wear: "hoodie", vibes: ["classic", "cozy", "clean"], for: ["hoodies", "relaxed", "pinks", "school", "weekends"], url: "https://www.parkeofficial.com/products/parke-varsity-mockneck-rose", check: true },
  { id: "sunny-cardi", brand: "House of Sunny", name: "Peggy Cardigan", price: 102, cat: "clothing", art: "jacket", photo: true, c: "#a9cdea", vibes: ["glam", "cozy", "classic"], for: ["fitted", "blues", "going out", "weekends"], url: "https://www.houseofsunny.co.uk/products/womens-knitwear-pale-blue-peggy-fur-trim-cardigan", check: true },
  { id: "vs-pajama", brand: "Victoria’s Secret", name: "Signature Satin Long Pajama Set", price: 89.95, cat: "clothing", art: "jacket", photo: true, c: "#f8d3dc", vibes: ["cozy", "glam", "classic"], for: ["relaxed", "pinks", "at home", "weekends"], url: "https://www.victoriassecret.com/us/vs/sleepwear-and-lingerie-catalog/5000000279/-/a/generic-11254141-choice-7U81/signature-satin-long-pajama-set-print" },
  { id: "prada-symbole", brand: "Prada", name: "Symbole Sunglasses", price: 525, cat: "clothing", art: "shades", photo: true, c: "#1d1d20", vibes: ["glam", "classic"], for: ["sunglasses", "neutrals", "going out", "special events"], url: "https://www.prada.com/us/en/p/prada-symbole-sunglasses/SPRB17_E16K_FE08Z_C_054", check: true },
  { id: "ed-jeans", brand: "Edikted", name: "Raelynn Baggy Jeans", price: 55, cat: "clothing", art: "jeans", photo: true, c: "#4d6c93", wear: "jeans", fit: "baggy", vibes: ["street", "cozy"], for: ["jeans", "baggy", "blues", "school", "going out"], url: "https://edikted.com/products/s14091_blue-washed", check: true },
  { id: "pp-jeans", brand: "Princess Polly", name: "Maryjo Super Baggy Jeans", price: 85, cat: "clothing", art: "jeans", photo: true, c: "#8fabc6", wear: "jeans", fit: "baggy", vibes: ["street", "clean"], for: ["jeans", "baggy", "blues", "school", "weekends"], url: "https://us.princesspolly.com/products/maryjo-mid-rise-super-baggy-jeans-mid-blue-wash", check: true },
  { id: "pp-straight", brand: "Princess Polly", name: "Fawcett Straight Leg Jeans", price: 75, cat: "clothing", art: "jeans", photo: true, c: "#6687ad", wear: "jeans", fit: "straight", vibes: ["classic", "clean"], for: ["jeans", "fitted", "blues", "school", "going out"], url: "https://us.princesspolly.com/products/fawcett-jeans-dark-wash-denim" },
  { id: "ed-sweats", brand: "Edikted", name: "Basic Girl Wide Leg Sweatpants", price: 39, cat: "clothing", art: "jeans", photo: true, c: "#dfdcd6", vibes: ["cozy", "sporty", "clean"], for: ["baggy", "relaxed", "neutrals", "at home", "school"], url: "https://edikted.com/products/s22102_light-gray-melange", check: true },
  { id: "comfrt-pants", brand: "Comfrt", name: "Signature Sweatpants", price: 35, cat: "clothing", art: "jeans", photo: true, c: "#cfc3b0", vibes: ["cozy", "sporty"], for: ["relaxed", "neutrals", "at home", "sports"], url: "https://comfrt.com/products/signature-fit-sweatpants", check: true },
  { id: "skims-pant", brand: "SKIMS", name: "Cotton Fleece Straight Leg Pant", price: 88, cat: "clothing", art: "jeans", photo: true, c: "#2b2830", vibes: ["clean", "cozy", "classic"], for: ["relaxed", "neutrals", "at home", "weekends"], url: "https://www.skims.com/products/cotton-fleece-straight-leg-pant-onyx", check: true },
  { id: "alo-skirt", brand: "Alo", name: "Match Point Tennis Skirt", price: 78, cat: "clothing", art: "skirt", photo: true, c: "#f4f4f2", vibes: ["sporty", "clean"], for: ["fitted", "neutrals", "sports"], url: "https://www.aloyoga.com/products/w6240r-match-point-tennis-skirt-white", check: true },
  { id: "sm-sneaker", brand: "Steve Madden", name: "Campo Sneakers", price: 89.95, cat: "clothing", art: "sneaker", photo: true, c: "#3a3938", wear: "sneakers", vibes: ["street", "sporty"], for: ["sneakers", "neutrals", "school", "weekends"], url: "https://www.stevemadden.com/products/campo-black-white", check: true },
  { id: "sm-flat", brand: "Steve Madden", name: "Eleve Ballet Flats", price: 99.95, cat: "clothing", art: "sneaker", photo: true, c: "#2b2928", vibes: ["classic", "glam", "clean"], for: ["fitted", "neutrals", "going out", "special events"], url: "https://www.stevemadden.com/products/eleve-black-leather", check: true },
  { id: "sm-boot", brand: "Steve Madden", name: "Jones Suede Boots", price: 129.95, cat: "clothing", art: "sneaker", photo: true, c: "#4b362c", vibes: ["street", "classic", "glam"], for: ["neutrals", "going out", "weekends"], url: "https://www.stevemadden.com/products/jones-chocolate-brown-suede" },
  { id: "sm-bag", brand: "Steve Madden", name: "Theia Suede Bag", price: 108, cat: "clothing", art: "bag", photo: true, c: "#523039", vibes: ["classic", "glam"], for: ["bags", "neutrals", "going out"], url: "https://www.stevemadden.com/products/btheia-s-chocolate" },
  { id: "pp-bag", brand: "Princess Polly", name: "Zenia Shoulder Bag", price: 45, cat: "clothing", art: "bag", photo: true, c: "#22242b", vibes: ["street", "classic", "glam"], for: ["bags", "neutrals", "school", "going out"], url: "https://us.princesspolly.com/products/zenia-shoulder-bag-black", check: true },
  { id: "ed-tote", brand: "Edikted", name: "My Edikted Tote Bag", price: 14, cat: "clothing", art: "bag", photo: true, c: "#f2bcc4", vibes: ["cozy", "street"], for: ["bags", "pinks", "school"], url: "https://edikted.com/products/acc1431_pink", check: true },
  { id: "cotopaxi", brand: "Cotopaxi", name: "Kapai Hip Pack", price: 40, cat: "clothing", art: "bag", photo: true, c: "#5d3b52", vibes: ["sporty", "street"], for: ["bags", "sports", "weekends"], url: "https://www.cotopaxi.com/products/kapai-1-5l-hip-pack-del-dia", check: true },
  { id: "stanley", brand: "Stanley", name: "Quencher ProTour Tumbler, 30 oz", price: 45, cat: "clothing", art: "bag", photo: true, c: "#eac0c6", vibes: ["sporty", "cozy", "clean"], for: ["pinks", "school", "sports", "at home"], url: "https://www.stanley1913.com/products/quencher-protour-flip-straw-tumbler-30-oz-fall-refresh", check: true },
  { id: "quay", brand: "Quay", name: "After Hours Sunglasses", price: 75, cat: "clothing", art: "shades", photo: true, c: "#26262a", vibes: ["glam", "classic", "street"], for: ["sunglasses", "sun protection", "neutrals", "going out"], url: "https://www.quay.com/products/after-hours", check: true },
  { id: "lespecs", brand: "Le Specs", name: "Outta Love Sunglasses", price: 85, cat: "clothing", art: "shades", photo: true, c: "#d0913f", vibes: ["street", "glam"], for: ["sunglasses", "sun protection", "pinks", "weekends"], url: "https://www.lespecs.com/products/outta-love-toffee", check: true },
  { id: "gorjana", brand: "gorjana", name: "Parker Necklace", price: 82, cat: "clothing", art: "studs", photo: true, c: "#dfbf63", vibes: ["classic", "glam", "clean"], for: ["jewelry", "neutrals", "going out", "special events"], url: "https://www.gorjana.com/products/parker-necklace", check: true },
  { id: "studs", brand: "Studs", name: "Mini Chunky Huggie, one earring", price: 26, cat: "clothing", art: "studs", photo: true, c: "#e0bb5c", vibes: ["clean", "glam", "street"], for: ["jewelry", "neutrals", "every day", "going out"], url: "https://www.studs.com/products/mini-chunky-huggie-2", check: true },
  { id: "t28-jelly", brand: "Tower 28", name: "ShineOn Plumping Lip Jelly", price: 18, cat: "makeup", art: "tint", photo: true, c: "#b9604f", wear: "lips", vibes: ["clean", "glam"], for: ["a little", "lip color", "soft lips", "dewy", "every day"], url: "https://www.tower28beauty.com/products/shineon-plumping-lip-jelly", check: true },
  { id: "glossier-balm", brand: "Glossier", name: "Balm Dotcom", price: 16, cat: "makeup", art: "tube", photo: true, c: "#eab6bd", wear: "lips", vibes: ["clean", "cozy"], for: ["just starting", "soft lips", "barely there", "every day", "one or two"], url: "https://www.glossier.com/products/balm-dotcom", check: true },
  { id: "laneige-balm", brand: "Laneige", name: "Lip Glowy Balm", price: 19, cat: "makeup", art: "tube", photo: true, c: "#e889b5", wear: "lips", vibes: ["cozy", "clean", "glam"], for: ["just starting", "soft lips", "lip color", "every day", "a scent is fine"], url: "https://us.laneige.com/products/lip-glowy-balm", check: true },
  { id: "cocokind", brand: "cocokind", name: "Ceramide Lip Blur Balm", price: 12, cat: "makeup", art: "tube", photo: true, c: "#d8557b", wear: "lips", vibes: ["clean", "cozy"], for: ["just starting", "soft lips", "lip color", "fragrance-free please", "every day"], url: "https://cocokind.com/products/ceramide-lip-blur-balm", check: true },
  { id: "sacheu", brand: "SACHEU", name: "Lip Liner Stay-N", price: 14, cat: "makeup", art: "stick", photo: true, c: "#c0716a", wear: "lips", vibes: ["glam", "street"], for: ["a full look", "lip color", "makeup that lasts", "bold", "weekends"], url: "https://www.sacheu.com/products/lip-liner-stay-n-peel-off-lip-liner-tattoo", check: true },
  { id: "merit", brand: "MERIT", name: "Signature Lip Blush", price: 28, cat: "makeup", art: "tint", photo: true, c: "#a8403a", wear: "lips", vibes: ["classic", "clean"], for: ["a little", "lip color", "barely there", "going out", "special events"], url: "https://www.meritbeauty.com/products/signature-lip-blush", check: true },
  { id: "fwee", brand: "fwee", name: "Blurry Pudding Pot", price: 20, cat: "makeup", art: "tint", photo: true, c: "#a85e63", wear: "lips", vibes: ["clean", "glam", "cozy"], for: ["a little", "lip color", "blush", "every day"], url: "https://fwee.us/products/pudding-pot", check: true },
  { id: "colourpop", brand: "ColourPop", name: "Cherry Jelly Lip & Cheek", price: 10, cat: "makeup", art: "tint", photo: true, c: "#d81b60", wear: "blush", vibes: ["glam", "street"], for: ["just starting", "blush", "lip color", "bold", "weekends"], url: "https://colourpop.com/products/cherry-jelly-jelly-glow-lip-cheek-jelly", check: true },
  { id: "milk-jelly", brand: "Milk Makeup", name: "Cooling Water Jelly Tint", price: 26, cat: "makeup", art: "stick", photo: true, c: "#ee6a67", wear: "blush", vibes: ["clean", "street", "sporty"], for: ["a little", "blush", "lip color", "dewy", "makeup that lasts"], url: "https://milkmakeup.com/products/cooling-water-jelly-tint", check: true },
  { id: "t28-blush", brand: "Tower 28", name: "BeachPlease Cream Blush", price: 20, cat: "makeup", art: "drop", photo: true, c: "#dd7f72", wear: "blush", vibes: ["clean", "sporty"], for: ["just starting", "a little", "blush", "dewy", "every day", "fragrance-free please"], url: "https://www.tower28beauty.com/products/beachplease-luminous-tinted-balm-blush", check: true },
  { id: "glossier-paint", brand: "Glossier", name: "Cloud Paint", price: 24, cat: "makeup", art: "tube", photo: true, c: "#ea7f73", wear: "blush", vibes: ["clean", "classic"], for: ["just starting", "a little", "blush", "barely there", "dewy", "every day"], url: "https://www.glossier.com/products/cloud-paint" },
  { id: "judydoll", brand: "Judydoll", name: "Pretty Blush Powder", price: 10.99, cat: "makeup", art: "drop", photo: true, c: "#f2b3c2", wear: "blush", vibes: ["cozy", "glam"], for: ["just starting", "a little", "blush", "every day"], url: "https://judydoll.com/products/pretty-blush-powder", check: true },
  { id: "kosas", brand: "Kosas", name: "Blush is Life", price: 29, cat: "makeup", art: "drop", photo: true, c: "#e8808a", wear: "blush", vibes: ["glam", "clean"], for: ["a full look", "blush", "glow", "special events"], url: "https://kosas.com/products/blush-is-life", check: true },
  { id: "patrick", brand: "Patrick Ta", name: "Double-Take Crème & Powder Blush", price: 40, cat: "makeup", art: "drop", photo: true, c: "#dd8493", wear: "blush", vibes: ["glam"], for: ["a full look", "blush", "bold", "makeup that lasts", "special events"], url: "https://www.patrickta.com/products/creme-powder-blush-duos", check: true },
  { id: "tarte", brand: "Tarte", name: "Shape Tape Concealer", price: 32, cat: "makeup", art: "bottle", photo: true, c: "#dba67c", vibes: ["glam", "classic"], for: ["a full look", "makeup that lasts", "special events"], url: "https://tartecosmetics.com/products/shape-tape-concealer", check: true },
  { id: "tirtir", brand: "TIRTIR", name: "Mask Fit Red Cushion", price: 25, cat: "makeup", art: "bottle", photo: true, c: "#c4131f", vibes: ["glam"], for: ["a full look", "makeup that lasts", "special events"], url: "https://tirtir.global/products/mask-fit-red-cushion", check: true },
  { id: "milk", brand: "Milk Makeup", name: "Hydro Grip Primer", price: 38, cat: "makeup", art: "bottle", photo: true, c: "#a9dcc8", vibes: ["glam", "sporty"], for: ["a full look", "makeup that lasts", "dewy", "special events"], url: "https://milkmakeup.com/products/hydro-grip-hydrating-face-primer", check: true },
  { id: "judy-masc", brand: "Judydoll", name: "3D Curling Iron Mascara", price: 13.99, cat: "makeup", art: "stick", photo: true, c: "#3b3a3e", vibes: ["glam", "classic"], for: ["a little", "a full look", "makeup that lasts", "weekends"], url: "https://judydoll.com/products/3d-curling-eyelash-iron-mascara", check: true },
  { id: "laneige-mask", brand: "Laneige", name: "Lip Sleeping Mask", price: 25, cat: "skincare", art: "pump", photo: true, c: "#d9506b", vibes: ["cozy", "clean"], for: ["soft lips", "one or two", "three or more", "dry", "at home", "a scent is fine"], url: "https://us.laneige.com/products/lip-sleeping-mask", check: true },
  { id: "glow-dew", brand: "Glow Recipe", name: "Watermelon Glow Dew Drops", price: 36, cat: "skincare", art: "bottle", photo: true, c: "#edc3d0", vibes: ["clean", "glam"], for: ["dewy", "glow", "three or more", "in between", "a scent is fine"], url: "https://www.glowrecipe.com/products/watermelon-glow-niacinamide-dew-drops", check: true },
  { id: "sf-mask", brand: "Summer Fridays", name: "Jet Lag Mask", price: 49, cat: "skincare", art: "tube", photo: true, c: "#5077c4", vibes: ["clean", "cozy"], for: ["dry", "in between", "three or more", "at home"], url: "https://summerfridays.com/products/jet-lag-mask", check: true },
  { id: "bubble", brand: "Bubble", name: "Slam Dunk Moisturizer", price: 16, cat: "skincare", art: "pump", photo: true, c: "#6fd8c4", vibes: ["cozy", "sporty", "clean"], for: ["dry", "one or two", "three or more", "washing my face"], url: "https://hellobubble.com/products/slam-dunk-hydrating-moisturizer", check: true },
  { id: "byoma", brand: "BYOMA", name: "Hydrating Milky Toner", price: 14.99, cat: "skincare", art: "bottle", photo: true, c: "#f0744e", vibes: ["clean", "sporty"], for: ["dry", "in between", "three or more", "fragrance-free please"], url: "https://byoma.com/products/hydrating-milky-toner", check: true },
  { id: "cosrx", brand: "COSRX", name: "Acne Pimple Master Patch", price: 6, cat: "skincare", art: "pump", photo: true, c: "#e2dfd6", vibes: ["clean", "sporty"], for: ["oily", "in between", "one or two"], url: "https://www.cosrx.com/products/acne-pimple-master-patch", check: true },
  { id: "starface", brand: "Starface", name: "Hydro-Stars + Big Yellow", price: 14.99, cat: "skincare", art: "pump", photo: true, c: "#fbdc1c", vibes: ["street", "cozy", "sporty"], for: ["oily", "in between", "one or two", "school"], url: "https://starface.world/products/hydro-stars-big-yellow", check: true },
  { id: "boj", brand: "Beauty of Joseon", name: "Day Dew Sunscreen", price: 18, cat: "skincare", art: "tube", photo: true, c: "#ecc9c4", vibes: ["clean", "classic"], for: ["sun protection", "dry", "in between", "dewy", "one or two", "three or more"], url: "https://beautyofjoseon.com/products/day-dew-sunscreen", check: true },
  { id: "anua", brand: "Anua", name: "Heartleaf Pore Control Cleansing Oil", price: 22, cat: "skincare", art: "pump", photo: true, c: "#e6dfa6", vibes: ["clean", "cozy"], for: ["oily", "in between", "washing my face", "three or more"], url: "https://anua.com/products/heartleaf-pore-control-cleansing-oil-200ml", check: true },
  { id: "t28-sos", brand: "Tower 28", name: "SOS Daily Rescue Spray", price: 28, cat: "skincare", art: "bottle", photo: true, c: "#f0471f", vibes: ["sporty", "clean"], for: ["oily", "in between", "one or two", "three or more", "fragrance-free please", "sports"], url: "https://www.tower28beauty.com/products/sos-daily-facial-rescue-spray", check: true },
  { id: "touchland", brand: "Touchland", name: "Velvet Peach Hand Sanitizer", price: 10, cat: "skincare", art: "bottle", photo: true, c: "#f5a04a", vibes: ["clean", "sporty", "street"], for: ["a scent is fine", "school", "every day"], url: "https://www.touchland.com/products/velvet-peach-power-mist", check: true },
  { id: "sdj", brand: "Sol de Janeiro", name: "Cheirosa 68 Perfume Mist", price: 39, cat: "skincare", art: "bottle", photo: true, c: "#ee8f9d", vibes: ["glam", "cozy"], for: ["a scent is fine", "going out", "weekends"], url: "https://soldejaneiro.com/products/cheirosa-68-perfume-mist", check: true },
  { id: "phlur", brand: "PHLUR", name: "Vanilla Skin Body Mist", price: 39, cat: "skincare", art: "bottle", photo: true, c: "#b27b5b", vibes: ["classic", "cozy", "clean"], for: ["a scent is fine", "every day", "going out"], url: "https://www.phlur.com/products/vanilla-skin-body-mist" },
  { id: "saltair", brand: "Saltair", name: "Salt Water Vanilla Body Mist", price: 18, cat: "skincare", art: "bottle", photo: true, c: "#e2d2b0", vibes: ["cozy", "clean"], for: ["a scent is fine", "every day", "weekends"], url: "https://saltair.com/products/salt-water-vanilla-body-mist", check: true },
  { id: "rare-mist", brand: "Rare Beauty", name: "Find Comfort Fragrance Mist", price: 28, cat: "skincare", art: "bottle", photo: true, c: "#c08e8e", vibes: ["cozy", "glam"], for: ["a scent is fine", "at home", "special events"], url: "https://www.rarebeauty.com/products/find-comfort-body-hair-fragrance-mist", check: true },
  { id: "ouai", brand: "OUAI", name: "Hair Oil", price: 32, cat: "hair", art: "oil", photo: true, c: "#d9c878", vibes: ["glam", "clean", "classic"], for: ["shine", "less frizz", "wavy", "curly", "medium", "long", "under 5 minutes", "a scent is fine"], url: "https://theouai.com/products/hair-oil", check: true },
  { id: "ouai-wave", brand: "OUAI", name: "Wave Spray", price: 30, cat: "hair", art: "oil", photo: true, c: "#d8a354", vibes: ["street", "cozy", "sporty"], for: ["straight", "wavy", "quick styles", "under 5 minutes", "short", "medium", "long"], url: "https://theouai.com/products/wave-spray", check: true },
  { id: "mielle", brand: "Mielle", name: "Rosemary Mint Scalp & Hair Oil", price: 9.99, cat: "hair", art: "oil", photo: true, c: "#7a4a2c", vibes: ["classic", "cozy", "clean"], for: ["curly", "coily", "covered", "shine", "less frizz", "short", "medium", "long", "about 15 minutes"], url: "https://www.mielleorganics.com/products/rosemary-mint-oil", check: true },
  { id: "emijay", brand: "Emi Jay", name: "Big Effing Clip", price: 36, cat: "hair", art: "clip", photo: true, c: "#b3161d", vibes: ["glam", "street"], for: ["hair clips", "quick styles", "under 5 minutes", "medium", "long", "going out"], url: "https://emijay.com/products/big-effing-clip-hair-claw-in-cherry-kiss", check: true },
];

// More quiz answers, and who suits them. Added to each "for" list above, after the ones already there. People (below) can be listed too.
// Leave out anything you can't back up, such as what a product does for skin.
const ALSO_FOR = {
  "locs": "mielle", "braids or twists": "mielle", "extra long": "kitsch gisou kitsch-clip ouai emijay", "beachy waves": "kitsch ouai-wave", "scalp care": "mielle",
  "dry and frizzy": "gisou ouai mielle", "tangled": "gisou ouai", "still soft": "kitsch ouai-wave", "oily at the roots": "kitsch-clip emijay",
  "down": "gisou ouai ouai-wave kitsch mara", "ponytails": "ouai", "buns": "kitsch-clip emijay", "half up": "kitsch-clip emijay noa", "protective styles": "mielle zuri", "under a scarf or hat": "mielle",
  "most days": "ouai-wave", "a few times a week": "gisou ouai", "once a week": "mielle zuri", "less than once a week": "mielle", "no heat": "kitsch ouai-wave zuri", "now and then": "gisou ouai", "heat most days": "ouai", "claw clips": "kitsch-clip emijay noa",
  "everyday moisture": "bubble cerave byoma mara", "spots": "cosrx starface", "glowing skin": "glow-dew elf-halo boj mara", "vanilla": "phlur saltair", "fruity": "sdj touchland glow-dew", "honey": "gisou", "fresh and herbal": "mielle",
  "mornings": "supergoop boj glow-dew mara", "bedtime": "laneige-mask sf-mask anua", "morning and night": "cerave bubble byoma", "when I remember": "sf-balm glossier-balm noa",
  "light and watery": "byoma glow-dew", "rich and creamy": "sf-mask cerave", "milky": "byoma", "oils": "anua mielle ouai gisou", "face mists": "t28-sos",
  "outside a little": "supergoop boj", "outside a lot": "supergoop boj goodr stanley theo", "body mist": "sdj phlur saltair rare-mist", "lip masks": "laneige-mask", "face masks": "sf-mask", "hand care": "touchland",
  "bare skin": "supergoop glossier-balm", "a little coverage": "elf-halo mara", "more coverage": "tarte tirtir zuri", "primer": "elf-grip milk",
  "balm": "sf-balm glossier-balm laneige-balm cocokind mara", "lip tint": "rhode-tint merit fwee milk-jelly colourpop", "shiny lips": "t28-jelly rhode-tint laneige-balm", "lip liner": "sacheu zuri",
  "cream blush": "rhode-blush t28-blush patrick", "liquid blush": "rare-blush elf-blush zuri", "powder blush": "judydoll kosas patrick", "mascara": "judy-masc",
  "2 minutes": "rhode-tint sf-balm glossier-balm rhode-blush mara", "10 minutes": "rare-blush elf-blush judy-masc glossier-paint noa", "as long as it takes": "tarte tirtir patrick sacheu milk zuri",
  "fingers": "glossier-paint fwee rhode-blush t28-blush milk-jelly noa", "brushes": "judydoll kosas patrick zuri", "a sponge or puff": "tarte tirtir",
  "tanks": "mara theo", "cardigans": "sunny-cardi", "sweatpants": "ed-sweats comfrt-pants skims-pant noa", "skirts": "alo-skirt",
  "black": "quay pp-bag skims-pant sm-flat prada-symbole theo", "white": "uniqlo-tee alo-skirt samba mara", "browns": "sm-boot comfrt-pants lespecs", "reds": "emijay t28-sos tirtir", "purples": "madhappy cotopaxi sm-bag", "yellows": "starface",
  "ballet flats": "sm-flat", "boots": "sm-boot", "a tote": "ed-tote", "a crossbody": "herschel", "a shoulder bag": "pp-bag sm-bag", "a belt bag": "cotopaxi", "a water bottle": "stanley",
  "gold jewelry": "gorjana studs", "silver jewelry": "pv-studs", "love a logo": "parke-mock madhappy prada-symbole", "small logos only": "samba herschel", "no logos": "uniqlo-tee",
  "comfort": "vs-pajama comfrt-hoodie comfrt-pants wf-hoodie pp-hoodie ed-sweats skims-pant noa", "looking put together": "pp-straight sm-flat gorjana prada-symbole sm-bag mara", "standing out": "sunny-cardi emijay lespecs goodr zuri", "wearing it on repeat": "samba uniqlo-tee herschel theo",
  "hot most of the year": "uniqlo-tee alo-skirt supergoop boj goodr quay prada-symbole", "cold winters": "madhappy wf-hoodie pp-hoodie parke-mock comfrt-hoodie sunny-cardi sm-boot ed-sweats",
};

// Shown on For you before someone has finished the style forms.
const FIRST_LOOK = ["rhode-tint", "comfrt-hoodie", "milk-jelly", "stanley", "kitsch", "laneige-mask", "ed-jeans", "sdj"];
// Products glo used to have. Saved baskets, totes and looks can still hold them, so their ids stay here and are never used again.
const RETIRED = ["hco-hoodie", "hco-jeans", "levis", "aerie-hoodie"];

// Shades for "Find your shades" (see shades.js). Read from each store in December 2026, so check them now and then: brands add and drop shades.
// Each line: name, what it looks like, color on screen, undertone, lightest and deepest skin it suits, how it wears, and the end of its store link if it has its own.
// Undertone: "w" warm, "c" cool, "n" neutral, or two together. Skin: 0 fair, 1 light, 2 medium, 3 tan, 4 brown, 5 deep. The undertones, skin ranges and wear are glo's own judgement, not the brands'.
const SHADE_LISTS = {
  "rhode-tint": { link: "https://www.rhodeskin.com/products/peptide-lip-tint-", unscented: ["ribbon", "toast", "raspberry-jelly", "pbj", "espresso"], list: [
    ["Ribbon", "sheer pink", "#f4a9b9", "cn", 0, 2, "soft", "ribbon"],
    ["Jelly Bean", "shimmery sheer pink", "#fdb5d7", "c", 0, 3, "soft", "jelly-bean"],
    ["Pretzel", "shimmery warm mauve", "#d49db1", "w", 0, 3, "soft", "pretzel"],
    ["Toast", "rose taupe", "#d5a29b", "nw", 0, 3, "soft", "toast"],
    ["Salty Tan", "soft mauve", "#c86b75", "cn", 1, 4, "soft", "salty-tan"],
    ["Raspberry Jelly", "crushed berry", "#ba4469", "c", 1, 5, "bold", "raspberry-jelly"],
    ["PB&J", "warm berry brown", "#783537", "wn", 2, 5, "bold", "pbj"],
    ["Espresso", "rich brown", "#683935", "wn", 3, 5, "soft", "espresso"]] },
  "rhode-blush": { link: "https://www.rhodeskin.com/products/pocket-blush-", list: [
    ["Piggy", "baby pink", "#dc7c93", "c", 0, 2, "soft", "piggy"],
    ["Sprinkle", "pearly warm pink", "#d95f7b", "w", 0, 3, "soft", "sprinkle"],
    ["Freckle", "neutral peach", "#cc5f4b", "n", 0, 3, "soft", "freckle"],
    ["Tan Line", "pinky tan", "#b05654", "nw", 1, 3, "soft", "tan-line"],
    ["Teacup", "raspberry pink", "#b83f59", "cn", 1, 5, "bold", "teacup"],
    ["Sleepy Girl", "soft mauve", "#ab4b4c", "cn", 1, 5, "soft", "sleepy-girl"],
    ["Toasted Teddy", "bronze terracotta", "#7c3c34", "w", 3, 5, "soft", "toasted-teddy"],
    ["Plum", "cool purple berry", "#7a2a4a", "c", 3, 5, "bold", "plum"],
    ["Date Cake", "warm red berry", "#8a2c41", "w", 2, 5, "bold", "date-cake"],
    ["Candy Apple", "pearly warm red", "#c81230", "w", 1, 5, "bold", "candy-apple"]] },
  "sf-balm": { list: [ // Vanilla and Sweet Mint are clear, so they suit everyone and aren't here
    ["Pink Sugar", "sheer pink", "#e76c72", "n", 0, 3, "soft"],
    ["Sugar Plum", "sheer plum", "#a85866", "c", 1, 5, "soft"],
    ["Brown Sugar", "sheer rosy brown", "#945965", "wn", 2, 5, "soft"],
    ["Vanilla Beige", "sheer beige", "#a87b76", "w", 0, 3, "soft"],
    ["Pink Guava", "sheer bright pink", "#f86889", "c", 0, 5, "bold"],
    ["Poppy", "sheer coral", "#e86759", "w", 0, 5, "bold"]] },
  "rare-blush": { list: [ // these descriptions are glo's, from the store's color samples
    ["Adore", "soft pink", "#ef9491", "n", 0, 3, "soft"],
    ["Bliss", "light nude pink", "#ed9892", "n", 0, 2, "soft"],
    ["Encourage", "soft rosy pink", "#d27d85", "n", 1, 3, "soft"],
    ["Happy", "fresh pink", "#f38389", "c", 0, 3, "soft"],
    ["Hope", "light cool pink", "#ea9098", "c", 0, 2, "soft"],
    ["Faith", "deep berry", "#903b5b", "c", 3, 5, "bold"],
    ["Believe", "soft mauve", "#bc6c75", "c", 1, 5, "soft"],
    ["Grace", "bright rose pink", "#d56b89", "c", 1, 4, "bold"],
    ["Lucky", "hot pink", "#fe588d", "c", 1, 5, "bold"],
    ["Spirited", "bright orchid", "#b66a8d", "c", 2, 5, "bold"],
    ["Grateful", "bright red", "#f74a46", "w", 2, 5, "bold"],
    ["Joy", "bright coral", "#fe765f", "w", 1, 4, "bold"],
    ["Love", "terracotta", "#ca5634", "w", 3, 5, "bold"],
    ["Resilience", "soft brick", "#ba5947", "w", 3, 5, "soft"],
    ["Virtue", "soft peach", "#e9866e", "w", 0, 3, "soft"],
    ["Worth", "warm rose", "#db7e76", "wn", 2, 4, "soft"]] },
  "elf-blush": { link: "https://www.elfcosmetics.com/products/camo-liquid-blush?Color=", list: [
    ["Pink Poppin’", "bubblegum pink", "#da769a", "c", 0, 3, "soft", "new+shade+-+Pink+Poppin%27+-+Bubblegum+Pink"],
    ["Malibu Thing", "peachy pink", "#e46f6d", "w", 0, 3, "soft", "Malibu+Thing+-+Peachy+Pink"],
    ["Ruby or Not", "red", "#cf1235", "n", 2, 5, "bold", "Ruby+or+Not+-+Red"],
    ["Berry Well", "cool berry", "#8a1327", "c", 3, 5, "bold", "Berry+Well+-+Cool+Berry"],
    ["Bold-Faced Lilac", "lavender lilac", "#d07b98", "c", 0, 3, "soft", "Bold-Faced+Lilac+-+Lavendar+lilac"],
    ["Bronze Bombshell", "warm terracotta", "#82382b", "w", 4, 5, "soft", "Bronze+Bombshell+-+Warm+Terracotta"],
    ["Cheeky Lychee", "neutral pink", "#e46461", "n", 0, 3, "soft", "Cheeky+Lychee+-+Neutral+Pink"],
    ["Comin’ In Hot Pink", "bright pink", "#d92a61", "c", 1, 5, "bold", "Comin%E2%80%99+In+Hot+Pink+-+Bright+Pink"],
    ["Copper Etiquette", "rosy copper", "#c95a49", "w", 3, 5, "soft", "Copper+Etiquette+-+Rosy+Copper"],
    ["Coral Crush", "bright coral", "#ea5e4f", "w", 1, 4, "bold", "Coral+Crush+-+Bright+Coral"],
    ["Dusty Rosé", "warm pink", "#c87161", "w", 1, 4, "soft", "Dusty+Ros%C3%A9+-+Warm+Pink"],
    ["Gorg Orange", "warm orange-red", "#d4301f", "w", 3, 5, "bold", "Gorg+Orange+-+Warm+Orange%2F+Red"],
    ["Peach Perfect", "peachy pink", "#ee9170", "w", 0, 2, "soft", "Peach+Perfect+-+Peachy+Pink"],
    ["Pinky Promise", "cool pink", "#ee4f52", "c", 0, 3, "soft", "Pinky+Promise+-+Cool+Pink"],
    ["Suave Mauve", "mauve", "#934749", "n", 2, 5, "soft", "Suave+Mauve+-+Mauve"]] },
  "elf-halo": { link: "https://www.elfcosmetics.com/products/halo-glow-liquid-filter?Color=", skinlike: true, list: [ // matched to the skin itself, like a foundation
    ["00 Fair Neutral", "", "#e5c4a5", "n", 0, 0, "", "00+Fair+Neutral"],
    ["0 Fair Neutral Warm", "", "#e4bc98", "w", 0, 0, "", "0+Fair+Neutral+Warm"],
    ["0.5 Fair Cool", "", "#e4c5a6", "c", 0, 0, "", "0.5+Fair+Cool"],
    ["1 Fair Neutral Peach", "", "#eac6ac", "w", 0, 1, "", "1+Fair+Neutral+Peach"],
    ["2 Fair/Light", "", "#dcc1a6", "n", 1, 1, "", "2+Fair%2FLight"],
    ["3 Light/Medium Cool", "", "#d6ad91", "c", 1, 2, "", "3+Light%2FMedium+Cool"],
    ["3.5 Medium Neutral Olive", "", "#c39b6a", "n", 2, 2, "", "3.5+Medium+Neutral+Olive"],
    ["4 Medium Neutral", "", "#be926d", "n", 2, 2, "", "4+Medium+Neutral"],
    ["5 Medium/Tan Warm", "", "#bf9668", "w", 2, 3, "", "5+Medium%2FTan+Warm"],
    ["5.5 Medium/Tan Neutral Warm", "", "#b07943", "n", 3, 3, "", "5.5+Medium%2FTan+Neutral+Warm"],
    ["6 Tan/Deep Warm", "", "#96613f", "w", 3, 4, "", "6+Tan%2FDeep+Warm"],
    ["6.5 Deep Warm", "", "#9e5c28", "w", 4, 4, "", "6.5+Deep+Warm"],
    ["7 Deep/Rich Cool", "", "#83543a", "c", 4, 5, "", "7+Deep%2FRich+Cool"],
    ["8 Rich Cool", "", "#6c3f2a", "c", 5, 5, "", "8+Rich+Cool"],
    ["8.5 Rich Neutral Warm", "", "#65371d", "wn", 5, 5, "", "8.5+Rich+Neutral+Warm"]] },
};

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
for (const [answer, ids] of Object.entries(ALSO_FOR)) for (const id of ids.split(" ")) [...PRODUCTS, ...PEOPLE].find((x) => x.id === id).for.push(answer);
for (const p of PRODUCTS) if (p.price <= 20) p.for.push("small treats"); else if (p.price >= 100) p.for.push("saving up for one thing");

const LOOKS = [
  { id: "l1", by: "mara", title: "Soft school day", items: ["uniqlo-tee", "elf-halo", "rhode-tint"] },
  { id: "l2", by: "mara", title: "Two-step morning", items: ["cerave", "supergoop", "sf-balm"] },
  { id: "l3", by: "theo", title: "Baggy and easy", items: ["uniqlo-tee", "ed-jeans", "samba"] },
  { id: "l4", by: "theo", title: "Cold walk to class", items: ["wf-hoodie", "ed-jeans"] },
  { id: "l5", by: "zuri", title: "Picture day", items: ["kitsch", "rare-blush", "elf-halo", "rhode-tint"] },
  { id: "l6", by: "zuri", title: "Curls and blush", items: ["kitsch", "gisou", "rhode-blush"] },
  { id: "l7", by: "noa", title: "The under-$40 look", items: ["uniqlo-tee", "elf-blush", "elf-grip"] },
  { id: "l8", by: "noa", title: "Sunday reset", items: ["cerave", "kitsch"] },
  { id: "l9", by: "ivy", title: "Hoodie, obviously", items: ["comfrt-hoodie", "ed-jeans"] },
  { id: "l10", by: "sam", title: "Same jeans, all week", items: ["pp-straight", "uniqlo-tee"] },
  { id: "l11", by: "amina", title: "Just enough blush", items: ["elf-blush", "sf-balm", "elf-halo"] },
  { id: "l12", by: "mara", title: "Out the door in five", items: ["glossier-balm", "touchland", "stanley"] },
  { id: "l13", by: "noa", title: "Three colors, under $40", items: ["sacheu", "judydoll", "colourpop"] },
  { id: "l14", by: "zuri", title: "Dressed-up blush", items: ["patrick", "merit", "studs"] },
  { id: "l15", by: "ivy", title: "Pink, top to tote", items: ["ed-zip", "ed-tote"] },
  { id: "l16", by: "theo", title: "Big hoodie, bigger jeans", items: ["pp-hoodie", "pp-jeans"] },
];

const POLLS = [
  { id: "p1", by: "ivy", q: "First day back. Which one?", a: ["comfrt-hoodie", "ed-jeans"], b: ["uniqlo-tee", "ed-jeans", "samba"], votes: { sam: "b", amina: "a" } },
  { id: "p2", by: "amina", q: "Cousin’s party makeup?", a: ["rare-blush", "rhode-tint"], b: ["elf-blush", "elf-halo", "sf-balm"], votes: { ivy: "b" } },
];

/* ---------- The Tote Challenge (game.js) ---------- */
// A look is a list of product ids from the top of this file and "own" pieces: own-<piece>-<color>, plus -t if it's thrifted.
// The pieces and colors people can choose from are OWN and OWN_COLORS. Own pieces always count as $0.
const OWN = { tee: "tee", hoodie: "hoodie", jacket: "jacket", dress: "dress", jeans: "jeans", skirt: "skirt", shorts: "shorts", sneaker: "shoes", bag: "bag", shades: "sunglasses", studs: "earrings", clip: "hair clip" };
const OWN_COLORS = { white: "#fbf9f5", black: "#57504a", gray: "#b9b6b2", navy: "#66718a", blue: "#a9b9c8", green: "#a9b18c", yellow: "#eccb86", tan: "#cdb193", brown: "#a9866a", red: "#cf7b74", pink: "#e9c0be", purple: "#bcaccb" };

// One theme a week, in this order, then it starts again. Add more at the end.
// "must" is a piece every outfit needs. "ways" is how many outfits to make. "friends" holds the example friends' looks.
const CHALLENGES = [
  { id: "firstday", title: "First day back, under $40", budget: 40, about: "Walk in feeling like yourself.", art: "bag", c: "#e9c0be", friends: {
    ivy: [["own-hoodie-pink", "own-jeans-blue", "own-sneaker-white", "kitsch-clip"]], sam: [["uniqlo-tee", "own-jeans-navy", "own-sneaker-white"]], amina: [["own-dress-black", "own-jacket-tan-t", "elf-blush", "sf-balm"]] } },
  { id: "hoodie", title: "One hoodie, three ways", budget: 60, ways: 3, must: "hoodie", about: "Same hoodie, three different days.", art: "hoodie", c: "#e9c0be", friends: {
    ivy: [["own-hoodie-green", "own-jeans-blue", "own-sneaker-white"], ["own-hoodie-green", "own-skirt-black", "own-bag-tan"], ["own-hoodie-green", "own-shorts-gray", "own-shades-brown"]],
    sam: [["own-hoodie-navy", "own-jeans-black", "own-sneaker-white"], ["own-hoodie-navy", "own-jacket-tan", "own-jeans-blue"], ["own-hoodie-navy", "own-shorts-white", "goodr"]],
    amina: [["own-hoodie-gray-t", "own-skirt-pink", "rhode-tint"], ["own-hoodie-gray-t", "own-dress-white", "pv-studs"], ["own-hoodie-gray-t", "own-jeans-blue", "elf-blush"]] } },
  { id: "picture", title: "Picture day, under $50", budget: 50, about: "Pick what the photo should remember.", art: "studs", c: "#eccb86", friends: {
    ivy: [["own-tee-white", "own-jacket-pink-t", "own-jeans-blue", "kitsch-clip"]], sam: [["own-tee-navy", "own-jacket-brown", "own-jeans-black"]], amina: [["own-dress-purple", "pv-studs", "elf-blush", "sf-balm"]] } },
  { id: "closet", title: "Only what you already own", budget: 0, about: "No glo picks this week. Go through your closet.", art: "clip", c: "#a9b18c", friends: {
    ivy: [["own-hoodie-yellow", "own-skirt-brown-t", "own-sneaker-white"]], sam: [["own-tee-green", "own-jeans-blue", "own-jacket-navy-t", "own-sneaker-black"]], amina: [["own-dress-red", "own-jacket-black", "own-studs-yellow", "own-bag-brown"]] } },
  { id: "cozy", title: "Cozy, but going out, under $45", budget: 45, about: "Soft enough for the couch, good enough for dinner.", art: "tee", c: "#cdb193", friends: {
    ivy: [["comfrt-hoodie", "own-jeans-blue", "own-studs-yellow"]], sam: [["uniqlo-tee", "own-jacket-gray", "own-jeans-brown", "own-sneaker-white"]], amina: [["own-hoodie-tan", "own-skirt-black", "own-bag-black", "rhode-tint", "elf-blush"]] } },
  { id: "color", title: "One color, head to toe, under $30", budget: 30, about: "Choose a color and commit.", art: "dress", c: "#bcaccb", friends: {
    ivy: [["own-tee-pink", "own-skirt-pink-t", "own-sneaker-pink", "kitsch-clip"]], sam: [["own-tee-navy", "own-jeans-navy", "own-jacket-navy", "own-sneaker-navy"]], amina: [["own-dress-tan", "own-bag-tan", "own-jacket-brown", "elf-halo"]] } },
];

// The group works on one of these at a time, for four weeks each. "start" is what the example friends have added.
const TEAM_GOALS = [
  { id: "own", title: "10 outfits from clothes we already own", need: 10, start: { ivy: 2, sam: 3, amina: 2 }, rule: "Every piece has to be yours already." },
  { id: "thrift", title: "8 outfits with something thrifted", need: 8, start: { ivy: 2, sam: 1, amina: 3 }, rule: "At least one piece has to be thrifted." },
];

// Guess my pick. "pick" is what the example friend chose.
const GUESSES = [
  { by: "ivy", q: "Freezing morning, already late", a: ["own-dress-navy", "own-jacket-tan"], b: ["comfrt-hoodie", "own-jeans-blue"], pick: "b", why: "The hoodie. It’s always the hoodie." },
  { by: "sam", q: "New shoes or the old ones?", a: ["own-tee-white", "own-jeans-blue", "own-sneaker-white"], b: ["own-tee-white", "own-jeans-blue", "samba"], pick: "a", why: "Mine still work fine." },
  { by: "amina", q: "Movie night with cousins", a: ["own-hoodie-gray", "rare-blush"], b: ["own-tee-black", "own-shades-black"], pick: "a", why: "Comfy clothes, good blush. Done." },
  { by: "sam", q: "School photo", a: ["own-hoodie-yellow", "own-shorts-red"], b: ["own-tee-navy", "own-jacket-brown"], pick: "b", why: "I want to like it in ten years." },
  { by: "ivy", q: "Beach, but windy", a: ["own-dress-white", "own-studs-yellow"], b: ["own-shorts-gray", "own-hoodie-green", "goodr"], pick: "b", why: "You can swim and then be warm." },
  { by: "amina", q: "One thing for a party bag", a: ["rhode-tint"], b: ["elf-grip"], pick: "a", why: "Lip color fixes everything." },
];

// Each one is found once, the first time you do something.
const SHELLS = [
  { id: "scallop", name: "Scallop", how: "Send in a look", c: "#e9c0be" }, { id: "cockle", name: "Cockle", how: "Vote on someone’s look", c: "#e8c3a0" },
  { id: "sanddollar", name: "Sand dollar", how: "Use a thrifted piece", c: "#e6dac6" }, { id: "cowrie", name: "Cowrie", how: "Make a look you already own", c: "#cda98a" },
  { id: "moonsnail", name: "Moon snail", how: "Guess a friend’s pick", c: "#b9c3cf" }, { id: "conch", name: "Conch", how: "Restyle a friend’s tote", c: "#eeb49f" },
  { id: "starfish", name: "Starfish", how: "Reach a team goal", c: "#e39a84" }, { id: "pearl", name: "Pearl", how: "Get featured on the board", c: "#c9bfd6" },
];

// What a brand can add. Each kind picks the drawing, the shopping group and what the try-on shows.
const KINDS = {
  tint: { name: "Lip tint or lipstick", cat: "makeup", art: "tint", wear: "lips" },
  balm: { name: "Lip balm or gloss", cat: "makeup", art: "tube", wear: "lips" },
  stick: { name: "Blush stick", cat: "makeup", art: "stick", wear: "blush" },
  blush: { name: "Liquid or cream blush", cat: "makeup", art: "drop", wear: "blush" },
  glow: { name: "Highlighter or glow", cat: "makeup", art: "bottle", wear: "glow" },
  base: { name: "Primer or foundation", cat: "makeup", art: "bottle" },
  wash: { name: "Cleanser or lotion", cat: "skincare", art: "pump" },
  cream: { name: "Cream or sunscreen", cat: "skincare", art: "tube" },
  curls: { name: "Heatless curlers", cat: "hair", art: "curl", wear: "waves" },
  oil: { name: "Hair oil or serum", cat: "hair", art: "oil" },
  clip: { name: "Hair clip", cat: "hair", art: "clip" },
  tee: { name: "T-shirt or top", cat: "clothing", art: "tee", wear: "tee" },
  hoodie: { name: "Hoodie or sweatshirt", cat: "clothing", art: "hoodie", wear: "hoodie" },
  jacket: { name: "Jacket", cat: "clothing", art: "jacket" },
  dress: { name: "Dress", cat: "clothing", art: "dress" },
  jeans: { name: "Straight jeans or pants", cat: "clothing", art: "jeans", wear: "jeans", fit: "straight" },
  baggy: { name: "Baggy jeans or pants", cat: "clothing", art: "jeans", wear: "jeans", fit: "baggy" },
  skirt: { name: "Skirt", cat: "clothing", art: "skirt" },
  shorts: { name: "Shorts", cat: "clothing", art: "shorts" },
  shoes: { name: "Sneakers or shoes", cat: "clothing", art: "sneaker", wear: "sneakers" },
  bag: { name: "Bag", cat: "clothing", art: "bag" },
  jewelry: { name: "Jewelry", cat: "clothing", art: "studs" },
  shades: { name: "Sunglasses", cat: "clothing", art: "shades" },
};

// Designing a tote (design.js). The first tote is the original.
const TOTE_PATTERNS = ["stripes", "plain", "checks", "dots", "hearts", "stars"];
const TOTE_COLORS = [["#fbf9f5", "Shell"], ["#ebe0d2", "Sand"], ["#f3dad7", "Light pink"], ["#e8c3b6", "Blush"], ["#dc8f92", "Rose"], ["#fff0b8", "Butter"], ["#b9c8ad", "Sage"], ["#dfe5e8", "Mist"], ["#a9b9c8", "Denim"], ["#66718a", "Blue"]];
const TOTE = { pattern: "stripes", body: "#fbf9f5", accent: "#f3dad7", handle: "#e8c3b6", letters: "" };
// Keeps only choices from the lists above. The result goes into the page as it is, so nothing else may get through.
function cleanTote(d) {
  const color = (part) => (TOTE_COLORS.some(([c]) => c === d?.[part]) ? d[part] : TOTE[part]);
  return { pattern: TOTE_PATTERNS.includes(d?.pattern) ? d.pattern : TOTE.pattern, body: color("body"), accent: color("accent"), handle: color("handle"), letters: typeof d?.letters === "string" ? d.letters.toUpperCase().replace(/[^A-Z]/g, "").slice(0, 3) : "" };
}

globalThis.GLO = { PRODUCTS, PEOPLE, VIBES, CATS, GOALS, KINDS, cleanTote }; // the server reads this file too: see netlify/lib/shop.js
