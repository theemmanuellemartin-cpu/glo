// The Shop: every product on glo in one place, with search, categories and stores. Loaded before app.js.
// The products are in data.js. Brands' own products join them (see brands.js).
const SHOP = (() => {
  const KIND = { hair: "Hair", skincare: "Skincare", makeup: "Makeup", clothing: "Clothes and extras" };
  let find = "", store = "";
  const storeOf = (p) => p.store || p.brand, simple = (t) => t.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f’'.!]/g, "");
  const stores = () => [...new Set(PRODUCTS.flatMap((p) => [p.brand, storeOf(p)]))].sort((a, b) => a.localeCompare(b, "en", { sensitivity: "base" }));
  function found(cat) {
    const words = simple(find).split(/\s+/).filter(Boolean);
    return ranked().filter((p) => (!cat || p.cat === cat) && (!store || p.brand === store || storeOf(p) === store) && words.every((w) => simple(`${p.brand} ${storeOf(p)} ${p.name} ${p.cat} ${(p.for || []).join(" ")}`).includes(w)));
  }
  const cards = (list) => (list.length ? `<div class="products">${list.map((p) => productCard(p, true)).join("")}</div>` : `<section class="empty">${icon("search")}<h2>Nothing here yet</h2><p>Try another word, store or category.</p>${btn("Show everything", "shopall")}</section>`);
  const count = (n) => `${n} ${n === 1 ? "product" : "products"}`;
  function page(cat) {
    if (!KIND[cat]) cat = ""; if (store && !stores().includes(store)) store = ""; const list = found(cat);
    return `<h1>Shop</h1><p class="lead">Everything on glo, from ${stores().length} brands and stores. ${S.matched ? "The best fits for you come first." : ""}</p>
      <div class="shopbar"><div><label for="shopfind">Search</label><input id="shopfind" autocomplete="off" maxlength="40" value="${esc(find)}"></div>
        <div><label for="shopstore">Brand or store</label><select id="shopstore"><option value="">All of them</option>${stores().map((s) => `<option ${s === store ? "selected" : ""}>${s}</option>`).join("")}</select></div></div>
      <nav class="shopcats" aria-label="Categories">${[["", "All"], ...Object.entries(KIND)].map(([id, l]) => `<a href="#shop${id && `/${id}`}" ${cat === id ? 'aria-current="page"' : ""}>${l}</a>`).join("")}</nav>
      <p class="fine" id="shopcount" role="status">${count(list.length)}</p><div id="shoplist">${cards(list)}</div>
      <p class="fine">You buy each thing from its store. Prices change, so check there before you pay.</p>`;
  }
  // Only the list changes while someone types, so the box keeps its place.
  function update() { const list = found(route()[1]); $("#shoplist").innerHTML = cards(list); $("#shopcount").textContent = count(list.length); }
  document.addEventListener("input", (e) => {
    if (e.target.id === "shopfind") find = e.target.value; else if (e.target.id === "shopstore") store = e.target.value; else return;
    update();
  });
  return { page, stores, update, clear() { find = store = ""; }, actions: { shopall() { find = store = ""; if (route()[1]) location.hash = "shop"; else { render(); $("#shopfind").focus(); } } } };
})();
