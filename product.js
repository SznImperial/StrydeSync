/* StrydeSync product grid + PDP modal */
window.StrydeProduct = (() => {
  let active = null;
  let size = null;
  let qty = 1;
  let imageIndex = 0;

  const formatter = new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD', maximumFractionDigits: 0 });
  function money(n) {
    return formatter.format(n);
  }

  function renderGrid() {
    const grid = document.getElementById("collectionGrid");
    if (!grid || !window.StrydeCatalog) return;

    grid.innerHTML = window.StrydeCatalog.map((p) => {
      const badge = p.badge
        ? `<div class="product-badge${p.badgeClass ? " " + p.badgeClass : ""}">${p.badge}</div>`
        : "";
      return `
      <article class="product-card" data-id="${p.id}" data-color="${p.color}" data-cursor="VIEW">
        <div class="product-visual">
          <div class="product-glow"></div>
          <img src="${p.images[0]}" alt="${p.name}" loading="lazy" />
          ${badge}
        </div>
        <div class="product-info">
          <h3>${p.name}</h3>
          <p>${p.category}</p>
          <div class="product-footer">
            <span class="price">${money(p.price)}</span>
            <button class="add-btn" data-quick-add="${p.id}" data-magnetic aria-label="Quick add">+</button>
          </div>
        </div>
      </article>`;
    }).join("");
  }

  function openPDP(id) {
    const product = window.StrydeCatalog.get(id);
    if (!product) return;
    active = product;
    size = product.sizes[Math.floor(product.sizes.length / 2)] || product.sizes[0];
    qty = 1;
    imageIndex = 0;

    window.setAccent?.(product.color);
    window.StrydeSound?.open();
    window.StrydeShoe3D?.setColor(product.color);

    const pdp = document.getElementById("pdp");
    const safeSet = (id, prop, val) => { const el = document.getElementById(id); if (el) el[prop] = val; };
    safeSet("pdpTitle", "textContent", product.name);
    safeSet("pdpTag", "textContent", product.category);
    safeSet("pdpPrice", "textContent", money(product.price));
    safeSet("pdpDesc", "textContent", product.desc);
    safeSet("pdpQtyVal", "textContent", String(qty));
    safeSet("pdpImage", "src", product.images[0]);
    safeSet("pdpImage", "alt", product.name);

    const thumbs = document.getElementById("pdpThumbs");
    thumbs.innerHTML = product.images
      .map(
        (src, i) =>
          `<button class="pdp-thumb${i === 0 ? " active" : ""}" data-img="${i}" type="button">
            <img src="${src}" alt="" />
          </button>`
      )
      .join("");

    const colors = document.getElementById("pdpColors");
    // related color variants from catalog
    colors.innerHTML = window.StrydeCatalog.map(
      (p) =>
        `<button type="button" class="pdp-swatch${p.id === product.id ? " active" : ""}" data-color-id="${p.id}" style="--c:${p.color}" title="${p.name}" aria-label="${p.name}"></button>`
    ).join("");

    const sizes = document.getElementById("pdpSizes");
    sizes.innerHTML = product.sizes
      .map(
        (s) =>
          `<button type="button" class="pdp-size${s === size ? " active" : ""}" data-size="${s}">${s}</button>`
      )
      .join("");

    const specs = document.getElementById("pdpSpecs");
    specs.innerHTML = product.specs.map((s) => `<li>${s}</li>`).join("");

    pdp.classList.add("open");
    pdp.setAttribute("aria-hidden", "false");
    document.body.classList.add("pdp-open");

    if (typeof gsap !== "undefined") {
      gsap.fromTo(
        ".pdp-panel",
        { y: 40, opacity: 0, scale: 0.96 },
        { y: 0, opacity: 1, scale: 1, duration: 0.45, ease: "power3.out" }
      );
    }
  }

  function closePDP() {
    const pdp = document.getElementById("pdp");
    if (!pdp?.classList.contains("open")) return;
    window.StrydeSound?.close();
    pdp.classList.remove("open");
    pdp.setAttribute("aria-hidden", "true");
    document.body.classList.remove("pdp-open");
    active = null;
  }

  function addActiveToCart() {
    if (!active || size == null) {
      window.showToast?.("Select a size");
      return;
    }
    window.StrydeCart.add({
      id: active.id,
      name: active.name,
      price: active.price,
      color: active.color,
      img: active.images[0],
      size,
      qty,
    });
    window.StrydeSound?.addToCart();
    window.showToast?.(`${active.name} added · size ${size}`);
    window.StrydeCartUI?.open();
  }

  function quickAdd(id) {
    const product = window.StrydeCatalog.get(id);
    if (!product) return;
    const mid = product.sizes[Math.floor(product.sizes.length / 2)] || product.sizes[0];
    window.StrydeCart.add({
      id: product.id,
      name: product.name,
      price: product.price,
      color: product.color,
      img: product.images[0],
      size: mid,
      qty: 1,
    });
    window.setAccent?.(product.color);
    window.StrydeSound?.addToCart();
    window.showToast?.(`${product.name} added to bag`);
  }

  function init() {
    renderGrid();

    document.getElementById("collectionGrid")?.addEventListener("click", (e) => {
      const quick = e.target.closest("[data-quick-add]");
      if (quick) {
        e.stopPropagation();
        e.preventDefault();
        quickAdd(quick.dataset.quickAdd);
        return;
      }
      const card = e.target.closest(".product-card");
      if (card?.dataset.id) {
        window.StrydeSound?.click();
        openPDP(card.dataset.id);
      }
    });

    // Hero shoe cards open matching product
    document.querySelectorAll(".shoe-card").forEach((card) => {
      card.addEventListener("click", () => {
        const id =
          card.dataset.id ||
          window.StrydeCatalog.find((p) => p.name === card.dataset.name)?.id;
        if (id) {
          window.StrydeSound?.click();
          openPDP(id);
        }
      });
    });

    document.getElementById("pdpClose")?.addEventListener("click", closePDP);
    document.getElementById("pdpBackdrop")?.addEventListener("click", closePDP);

    document.getElementById("pdpThumbs")?.addEventListener("click", (e) => {
      const btn = e.target.closest("[data-img]");
      if (!btn || !active) return;
      imageIndex = Number(btn.dataset.img);
      document.getElementById("pdpImage").src = active.images[imageIndex];
      document.querySelectorAll(".pdp-thumb").forEach((t, i) => t.classList.toggle("active", i === imageIndex));
      window.StrydeSound?.hover();
    });

    document.getElementById("pdpColors")?.addEventListener("click", (e) => {
      const btn = e.target.closest("[data-color-id]");
      if (!btn) return;
      window.StrydeSound?.colorSync();
      openPDP(btn.dataset.colorId);
    });

    document.getElementById("pdpSizes")?.addEventListener("click", (e) => {
      const btn = e.target.closest("[data-size]");
      if (!btn) return;
      const raw = btn.dataset.size;
      size = raw.includes(".") ? parseFloat(raw) : parseInt(raw, 10);
      document.querySelectorAll(".pdp-size").forEach((s) => s.classList.toggle("active", s === btn));
      window.StrydeSound?.click();
    });

    document.getElementById("pdpQty")?.addEventListener("click", (e) => {
      const btn = e.target.closest("[data-qty]");
      if (!btn) return;
      qty = Math.max(1, Math.min(10, qty + Number(btn.dataset.qty)));
      document.getElementById("pdpQtyVal").textContent = String(qty);
      window.StrydeSound?.click();
    });

    document.getElementById("pdpAdd")?.addEventListener("click", addActiveToCart);

    window.addEventListener("keydown", (e) => {
      if (e.key === "Escape") closePDP();
    });
  }

  return { init, open: openPDP, close: closePDP, renderGrid };
})();
