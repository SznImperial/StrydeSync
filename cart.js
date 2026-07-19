/* StrydeSync cart system */
window.StrydeCart = (() => {
  const STORAGE_KEY = "stryde-cart-v1";
  let items = [];
  const listeners = new Set();

  function load() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      items = raw ? JSON.parse(raw) : [];
      if (!Array.isArray(items)) items = [];
    } catch (e) {
      console.warn("Cart storage read error", e);
      items = [];
    }
  }

  function save() {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(items));
    } catch (e) {
      console.warn("Cart storage save error", e);
    }
    emit();
  }

  function emit() {
    listeners.forEach((fn) => fn(getSnapshot()));
  }

  function getSnapshot() {
    const count = items.reduce((n, i) => n + i.qty, 0);
    const subtotal = items.reduce((n, i) => n + i.price * i.qty, 0);
    return { items: items.slice(), count, subtotal };
  }

  function lineKey(productId, size) {
    return `${productId}__${size}`;
  }

  const api = {
    init() {
      load();
      emit();
    },
    subscribe(fn) {
      listeners.add(fn);
      fn(getSnapshot());
      return () => listeners.delete(fn);
    },
    getSnapshot,
    add({ id, name, price, color, img, size, qty = 1 }) {
      const key = lineKey(id, size);
      const existing = items.find((i) => i.key === key);
      if (existing) {
        existing.qty += qty;
      } else {
        items.push({
          key,
          id,
          name,
          price,
          color,
          img,
          size,
          qty,
        });
      }
      save();
      return getSnapshot();
    },
    setQty(key, qty) {
      const item = items.find((i) => i.key === key);
      if (!item) return getSnapshot();
      item.qty = Math.max(1, Math.min(10, qty));
      save();
      return getSnapshot();
    },
    remove(key) {
      items = items.filter((i) => i.key !== key);
      save();
      return getSnapshot();
    },
    clear() {
      items = [];
      save();
      return getSnapshot();
    },
  };

  return api;
})();

window.StrydeCartUI = (() => {
  let open = false;

  const formatter = new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD', maximumFractionDigits: 0 });
  function money(n) {
    return formatter.format(n);
  }

  function renderItems(snap) {
    const wrap = document.getElementById("cartItems");
    const empty = document.getElementById("cartEmpty");
    const footer = document.getElementById("cartFooter");
    const sub = document.getElementById("cartSubtotal");
    const countEl = document.getElementById("cartCount");

    if (countEl) {
      countEl.textContent = String(snap.count);
      countEl.classList.toggle("has-items", snap.count > 0);
    }
    if (sub) sub.textContent = money(snap.subtotal);

    const isEmpty = snap.items.length === 0;
    if (empty) empty.hidden = !isEmpty;
    if (footer) footer.hidden = isEmpty;
    if (wrap) wrap.hidden = isEmpty;

    if (!wrap || isEmpty) {
      if (wrap) wrap.innerHTML = "";
      return;
    }

    wrap.innerHTML = snap.items
      .map(
        (item) => `
      <div class="cart-line" data-key="${item.key}">
        <div class="cart-line-img" style="--line-color:${item.color}">
          <img src="${item.img}" alt="${item.name}" />
        </div>
        <div class="cart-line-meta">
          <h4>${item.name}</h4>
          <span>Size ${item.size}</span>
          <div class="cart-line-row">
            <div class="qty mini" data-key="${item.key}">
              <button type="button" data-act="dec" aria-label="Decrease">−</button>
              <span>${item.qty}</span>
              <button type="button" data-act="inc" aria-label="Increase">+</button>
            </div>
            <strong>${money(item.price * item.qty)}</strong>
          </div>
        </div>
        <button class="cart-line-remove" data-remove="${item.key}" aria-label="Remove">×</button>
      </div>`
      )
      .join("");
  }

  function setOpen(v) {
    open = !!v;
    const drawer = document.getElementById("cartDrawer");
    if (!drawer) return;
    drawer.classList.toggle("open", open);
    drawer.setAttribute("aria-hidden", open ? "false" : "true");
    document.body.classList.toggle("cart-open", open);
    if (open) window.StrydeSound?.open();
    else window.StrydeSound?.close();
  }

  function init() {
    window.StrydeCart.init();
    window.StrydeCart.subscribe(renderItems);

    document.getElementById("cartOpen")?.addEventListener("click", () => {
      window.StrydeSound?.click();
      setOpen(true);
    });
    document.getElementById("cartClose")?.addEventListener("click", () => setOpen(false));
    document.getElementById("cartBackdrop")?.addEventListener("click", () => setOpen(false));
    document.getElementById("cartShop")?.addEventListener("click", () => {
      setOpen(false);
      document.getElementById("collection")?.scrollIntoView({ behavior: "smooth" });
    });

    document.getElementById("cartItems")?.addEventListener("click", (e) => {
      const remove = e.target.closest("[data-remove]");
      if (remove) {
        window.StrydeSound?.remove();
        window.StrydeCart.remove(remove.dataset.remove);
        window.showToast?.("Removed from bag");
        return;
      }
      const btn = e.target.closest("[data-act]");
      if (!btn) return;
      const qtyEl = btn.closest(".qty");
      const key = qtyEl?.dataset.key;
      if (!key) return;
      const snap = window.StrydeCart.getSnapshot();
      const item = snap.items.find((i) => i.key === key);
      if (!item) return;
      window.StrydeSound?.click();
      const next = btn.dataset.act === "inc" ? item.qty + 1 : item.qty - 1;
      if (next < 1) window.StrydeCart.remove(key);
      else window.StrydeCart.setQty(key, next);
    });

    document.getElementById("cartCheckout")?.addEventListener("click", () => {
      const snap = window.StrydeCart.getSnapshot();
      if (!snap.count) return;
      window.StrydeSound?.checkout();
      window.StrydeCart.clear();
      setOpen(false);
      window.StrydeProduct?.close?.();
      const success = document.getElementById("checkoutSuccess");
      if (success) {
        success.hidden = false;
        requestAnimationFrame(() => success.classList.add("show"));
      }
    });

    document.getElementById("checkoutDone")?.addEventListener("click", () => {
      const success = document.getElementById("checkoutSuccess");
      if (success) {
        success.classList.remove("show");
        setTimeout(() => {
          success.hidden = true;
        }, 300);
      }
      window.StrydeSound?.click();
    });

    document.getElementById("navShop")?.addEventListener("click", () => {
      window.StrydeSound?.click();
      document.getElementById("collection")?.scrollIntoView({ behavior: "smooth" });
    });

    window.addEventListener("keydown", (e) => {
      if (e.key === "Escape" && open) setOpen(false);
    });
  }

  return { init, open: () => setOpen(true), close: () => setOpen(false), isOpen: () => open };
})();
